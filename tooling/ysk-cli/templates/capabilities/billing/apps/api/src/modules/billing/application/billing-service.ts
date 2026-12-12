import type { CheckoutCommand, SubscriptionDto } from '@ysk-kit/contracts';
import { BILLING_PLANS, orgRoleCan } from '@ysk-kit/contracts';
import { AppError } from '@ysk-kit/domain-kernel';
import type { IOrganizationRepository } from '../../organizations/domain/organization-repository';
import type { IBillingPort } from '../domain/billing-port';
import type { StripeWebhookEvent } from '../domain/stripe-webhook-event';
import type { ISubscriptionRepository } from '../domain/subscription-repository';
import type { IProcessedWebhookRepository } from '../domain/webhook-event-repository';

const PERIOD_MS = 1000 * 60 * 60 * 24 * 30;

const freeSub = (): SubscriptionDto => ({
  planCode: 'free',
  status: 'active',
  currentPeriodEnd: null,
  seatCount: 1,
});

const toDto = (row: {
  planCode: SubscriptionDto['planCode'];
  status: SubscriptionDto['status'];
  currentPeriodEnd: Date | null;
  seatCount: number;
}): SubscriptionDto => ({
  planCode: row.planCode,
  status: row.status,
  currentPeriodEnd: row.currentPeriodEnd ? row.currentPeriodEnd.toISOString() : null,
  seatCount: row.seatCount,
});

const originOf = (raw: string): string | null => {
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
};

export const createBillingService = (opts: {
  subscriptions: ISubscriptionRepository;
  billing: IBillingPort;
  orgs: IOrganizationRepository;
  webhookEvents: IProcessedWebhookRepository;
  now?: () => Date;
  allowedReturnOrigins?: readonly string[];
}) => {
  const now = () => opts.now?.() ?? new Date();
  const allowedOrigins = new Set(opts.allowedReturnOrigins ?? []);

  const assertReturnUrl = (raw: string): void => {
    if (allowedOrigins.size === 0) return;
    const origin = originOf(raw);
    if (!origin || !allowedOrigins.has(origin)) {
      throw new AppError('VALIDATION_FAILED', 'Return URL origin is not allowed');
    }
  };

  const requireBiller = async (userId: string, organizationId: string) => {
    const org = await opts.orgs.findById(organizationId);
    if (!org) throw new AppError('NOT_FOUND');
    const membership = await opts.orgs.findMembership(organizationId, userId);
    if (!membership || !orgRoleCan(membership.role, 'org.billing')) {
      throw new AppError('FORBIDDEN');
    }
    return org;
  };

  const activate = async (
    organizationId: string,
    planCode: SubscriptionDto['planCode'],
    customerId?: string,
    seatCount = 1,
  ) => {
    if (planCode === 'free') return;
    const org = await opts.orgs.findById(organizationId);
    if (!org) throw new AppError('NOT_FOUND');
    await opts.subscriptions.upsert({
      organizationId,
      planCode,
      status: 'active',
      currentPeriodEnd: new Date(now().getTime() + PERIOD_MS),
      seatCount,
    });
    if (customerId) await opts.orgs.setStripeCustomerId(organizationId, customerId);
  };

  return {
    plans: () => BILLING_PLANS,
    subscription: async (userId: string, organizationId: string): Promise<SubscriptionDto> => {
      await requireBiller(userId, organizationId);
      const row = await opts.subscriptions.findByOrganizationId(organizationId);
      return row ? toDto(row) : freeSub();
    },
    invoices: async (userId: string, organizationId: string) => {
      const org = await requireBiller(userId, organizationId);
      if (!org.stripeCustomerId) return [];
      return opts.billing.listInvoices({ customerId: org.stripeCustomerId });
    },
    invoicePdf: async (userId: string, organizationId: string, invoiceId: string) => {
      const org = await requireBiller(userId, organizationId);
      if (!org.stripeCustomerId) return null;
      return opts.billing.getInvoicePdf({
        customerId: org.stripeCustomerId,
        invoiceId,
      });
    },
    activate,
    portal: async (userId: string, organizationId: string, returnUrl: string) => {
      assertReturnUrl(returnUrl);
      const org = await requireBiller(userId, organizationId);
      const customerId = org.stripeCustomerId;
      if (opts.billing.requiresCustomer && !customerId) {
        throw new AppError('CONFLICT', 'Complete checkout first');
      }
      return opts.billing.portal({
        returnUrl,
        customerId: customerId ?? 'cus_stub',
      });
    },
    checkout: async (userId: string, body: CheckoutCommand) => {
      if (body.planCode === 'free') throw new AppError('VALIDATION_FAILED', 'Cannot checkout free');
      assertReturnUrl(body.successUrl);
      assertReturnUrl(body.cancelUrl);
      await requireBiller(userId, body.organizationId);
      const members = await opts.orgs.listMembers(body.organizationId);
      if (body.seatCount < members.length) {
        throw new AppError('VALIDATION_FAILED', 'seatCount below member count');
      }
      const org = await opts.orgs.findById(body.organizationId);
      const result = await opts.billing.checkout({
        organizationId: body.organizationId,
        planCode: body.planCode,
        successUrl: body.successUrl,
        cancelUrl: body.cancelUrl,
        seatCount: body.seatCount,
        ...(org?.stripeCustomerId ? { customerId: org.stripeCustomerId } : {}),
      });
      if (!result.pending) {
        await opts.subscriptions.upsert({
          organizationId: body.organizationId,
          planCode: body.planCode,
          status: 'active',
          currentPeriodEnd: new Date(now().getTime() + PERIOD_MS),
          seatCount: body.seatCount,
        });
      }
      return { url: result.url };
    },
    handleStripeEvent: async (event: StripeWebhookEvent) => {
      if (!event.id) throw new AppError('VALIDATION_FAILED', 'Stripe event id required');
      const organizationId = event.data.object.metadata?.organizationId;
      const eventCreatedAt = new Date((Number.isFinite(event.created) ? event.created : 0) * 1000);
      const claim = await opts.webhookEvents.tryClaim({
        provider: 'stripe',
        eventId: event.id,
        eventType: event.type,
        eventCreatedAt,
        ...(organizationId ? { organizationId } : {}),
      });
      if (claim === 'duplicate') return { received: true as const };

      try {
        if (organizationId) {
          const latest = await opts.webhookEvents.maxEventCreatedAt(
            'stripe',
            organizationId,
            event.id,
          );
          if (latest && eventCreatedAt < latest) return { received: true as const };
        }
        if (event.type === 'checkout.session.completed') {
          const paid =
            !event.data.object.payment_status ||
            event.data.object.payment_status === 'paid' ||
            event.data.object.payment_status === 'no_payment_required';
          if (!paid) return { received: true as const };
          const planCode = event.data.object.metadata?.planCode;
          const seatRaw = Number(event.data.object.metadata?.seatCount ?? '1');
          const seatCount = Number.isFinite(seatRaw) && seatRaw >= 1 ? Math.floor(seatRaw) : 1;
          if (organizationId && (planCode === 'pro' || planCode === 'free')) {
            const customer = event.data.object.customer;
            await activate(
              organizationId,
              planCode,
              typeof customer === 'string' ? customer : undefined,
              seatCount,
            );
          }
        }
        if (
          event.type === 'customer.subscription.deleted' ||
          (event.type === 'customer.subscription.updated' &&
            (event.data.object.status === 'canceled' ||
              event.data.object.status === 'unpaid' ||
              event.data.object.status === 'incomplete_expired'))
        ) {
          let orgId = organizationId;
          if (!orgId && event.data.object.customer) {
            const org = await opts.orgs.findByStripeCustomerId(event.data.object.customer);
            orgId = org?.id;
          }
          if (orgId) {
            const row = await opts.subscriptions.findByOrganizationId(orgId);
            if (row) {
              await opts.subscriptions.upsert({
                organizationId: orgId,
                planCode: row.planCode,
                status: 'canceled',
                currentPeriodEnd: row.currentPeriodEnd,
                seatCount: row.seatCount,
              });
            }
          }
        }
        return { received: true as const };
      } catch (error) {
        if (
          error instanceof AppError &&
          (error.code === 'NOT_FOUND' || error.code === 'VALIDATION_FAILED')
        ) {
          return { received: true as const };
        }
        await opts.webhookEvents.release('stripe', event.id);
        throw error;
      }
    },
    cancel: async (userId: string, organizationId: string) => {
      const org = await requireBiller(userId, organizationId);
      const row = await opts.subscriptions.findByOrganizationId(organizationId);
      if (row) {
        await opts.subscriptions.upsert({
          organizationId,
          planCode: row.planCode,
          status: 'canceled',
          currentPeriodEnd: row.currentPeriodEnd,
          seatCount: row.seatCount,
        });
      }
      if (org.stripeCustomerId && opts.billing.cancelCustomerSubscriptions) {
        await opts.billing.cancelCustomerSubscriptions(org.stripeCustomerId);
      }
      return { canceled: true as const };
    },
  };
};

export type BillingService = ReturnType<typeof createBillingService>;

import { describe, expect, it } from 'vitest';
import { createMemoryOrganizationRepository } from '../../organizations/infra/memory-organization-repository';
import { createLogBilling } from '../infra/log-billing';
import { createMemorySubscriptionRepository } from '../infra/memory-subscription-repository';
import { createMemoryWebhookEventRepository } from '../infra/memory-webhook-event-repository';
import { createBillingService } from './billing-service';

describe('createBillingService webhooks', () => {
  it('activates once and skips a replay plus a stale event', async () => {
    const orgs = createMemoryOrganizationRepository();
    const subscriptions = createMemorySubscriptionRepository();
    const service = createBillingService({
      subscriptions,
      billing: createLogBilling(),
      orgs,
      webhookEvents: createMemoryWebhookEventRepository(),
    });
    const owner = await orgs.createWithOwner({ name: 'Pay', ownerUserId: 'user-1' });
    await service.handleStripeEvent({
      id: 'evt_new',
      type: 'checkout.session.completed',
      created: 100,
      data: {
        object: {
          customer: 'cus_1',
          metadata: { organizationId: owner.id, planCode: 'pro', seatCount: '4' },
        },
      },
    });
    await service.handleStripeEvent({
      id: 'evt_new',
      type: 'checkout.session.completed',
      created: 100,
      data: {
        object: {
          customer: 'cus_1',
          metadata: { organizationId: owner.id, planCode: 'pro', seatCount: '4' },
        },
      },
    });
    await service.handleStripeEvent({
      id: 'evt_old',
      type: 'checkout.session.completed',
      created: 50,
      data: {
        object: {
          customer: 'cus_1',
          metadata: { organizationId: owner.id, planCode: 'pro', seatCount: '1' },
        },
      },
    });
    const row = await subscriptions.findByOrganizationId(owner.id);
    expect(row?.seatCount).toBe(4);
    expect(row?.status).toBe('active');
  });

  it('does not activate unpaid checkout sessions', async () => {
    const orgs = createMemoryOrganizationRepository();
    const subscriptions = createMemorySubscriptionRepository();
    const service = createBillingService({
      subscriptions,
      billing: createLogBilling(),
      orgs,
      webhookEvents: createMemoryWebhookEventRepository(),
    });
    const owner = await orgs.createWithOwner({ name: 'Unpaid', ownerUserId: 'user-2' });
    await service.handleStripeEvent({
      id: 'evt_unpaid',
      type: 'checkout.session.completed',
      created: 200,
      data: {
        object: {
          customer: 'cus_2',
          payment_status: 'unpaid',
          metadata: { organizationId: owner.id, planCode: 'pro', seatCount: '1' },
        },
      },
    });
    expect(await subscriptions.findByOrganizationId(owner.id)).toBeNull();
  });

  it('cancels on customer.subscription.deleted', async () => {
    const orgs = createMemoryOrganizationRepository();
    const subscriptions = createMemorySubscriptionRepository();
    const service = createBillingService({
      subscriptions,
      billing: createLogBilling(),
      orgs,
      webhookEvents: createMemoryWebhookEventRepository(),
    });
    const owner = await orgs.createWithOwner({ name: 'Cancel', ownerUserId: 'user-3' });
    await orgs.setStripeCustomerId(owner.id, 'cus_3');
    await service.handleStripeEvent({
      id: 'evt_pay',
      type: 'checkout.session.completed',
      created: 300,
      data: {
        object: {
          customer: 'cus_3',
          metadata: { organizationId: owner.id, planCode: 'pro', seatCount: '1' },
        },
      },
    });
    await service.handleStripeEvent({
      id: 'evt_del',
      type: 'customer.subscription.deleted',
      created: 301,
      data: { object: { customer: 'cus_3', status: 'canceled' } },
    });
    const row = await subscriptions.findByOrganizationId(owner.id);
    expect(row?.status).toBe('canceled');
  });

  it('rejects checkout return URLs outside the allowlist', async () => {
    const orgs = createMemoryOrganizationRepository();
    const service = createBillingService({
      subscriptions: createMemorySubscriptionRepository(),
      billing: createLogBilling(),
      orgs,
      webhookEvents: createMemoryWebhookEventRepository(),
      allowedReturnOrigins: ['http://localhost:5173'],
    });
    const owner = await orgs.createWithOwner({ name: 'Urls', ownerUserId: 'user-4' });
    await expect(
      service.checkout('user-4', {
        organizationId: owner.id,
        planCode: 'pro',
        successUrl: 'https://evil.example/ok',
        cancelUrl: 'http://localhost:5173/no',
        seatCount: 1,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});

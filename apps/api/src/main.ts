import type { Server as HttpServer } from 'node:http';
import { apiListenHost, rateLimitFromEnv, trustProxyEnabled } from '@ysk-kit/config';
import {
  createHttpErrorCounter,
  createMetricsRegistry,
  startOtelFromEnv,
} from '@ysk-kit/observability';
import { attachSocketIoRealtime } from '@ysk-kit/realtime';
import { createApp } from './app';
import { createFastifyApp } from './app-fastify';
import { createComposition } from './composition';
import { registerWorkers } from './workers';

const start = async () => {
  const composition = await createComposition();
  const otel = startOtelFromEnv(composition.env);
  const rateLimit = rateLimitFromEnv(composition.env);
  const rateLimitRedis = await (async () => {
    if (!rateLimit || !composition.env.REDIS_URL) return undefined;
    const { default: IORedis } = await import('ioredis');
    return new IORedis(composition.env.REDIS_URL, { maxRetriesPerRequest: 1 });
  })();
  const metrics = createMetricsRegistry();
  const input = {
    authService: composition.authService,
    userService: composition.userService,
    fileService: composition.fileService,
    notificationService: composition.notificationService,
    llmService: composition.llmService,
    deviceService: composition.deviceService,
    organizationService: composition.organizationService,
    apiKeyService: composition.apiKeyService,
    billingService: composition.billingService,
    audit: composition.audit,
    storage: composition.storage,
    logger: composition.logger,
    corsOrigins: composition.corsOrigins,
    jwtSecret: composition.env.JWT_SECRET,
    resolveApiKey: (token: string) => composition.apiKeyService.resolveToken(token),
    lookupSession: composition.lookupSession,
    pingReady: composition.pingReady,
    metrics,
    ...(composition.env.METRICS_TOKEN ? { metricsToken: composition.env.METRICS_TOKEN } : {}),
    ...(trustProxyEnabled(composition.env) ? { trustProxy: true } : {}),
    recordHttpError: createHttpErrorCounter(metrics),
    allowLocalUpload: composition.env.NODE_ENV !== 'production',
    ...(composition.env.STRIPE_WEBHOOK_SECRET
      ? { stripeWebhookSecret: composition.env.STRIPE_WEBHOOK_SECRET }
      : {}),
    ...(composition.queue.bullBoardQueues
      ? { bullmqQueues: composition.queue.bullBoardQueues() }
      : {}),
    ...(composition.env.NODE_ENV === 'production' ? { production: true } : {}),
    ...(rateLimit
      ? { rateLimit: rateLimitRedis ? { ...rateLimit, redis: rateLimitRedis } : rateLimit }
      : {}),
  };

  let server: HttpServer;
  if (composition.env.HTTP_ADAPTER === 'fastify') {
    const app = await createFastifyApp(input);
    const host = apiListenHost(composition.env);
    await app.listen({ port: composition.env.API_PORT, host });
    server = app.server;
    composition.logger.info(`ysk-kit api (fastify) http://localhost:${composition.env.API_PORT}`);
  } else {
    const app = createApp(input);
    const host = apiListenHost(composition.env);
    server = app.listen(composition.env.API_PORT, host, () => {
      composition.logger.info(`ysk-kit api http://localhost:${composition.env.API_PORT}`);
    });
  }

  const realtime = attachSocketIoRealtime(server, {
    jwtSecret: composition.env.JWT_SECRET,
    corsOrigins: composition.corsOrigins,
    lookupSession: composition.lookupSession,
    ...(composition.env.REDIS_URL ? { redisUrl: composition.env.REDIS_URL } : {}),
  });

  if (composition.env.NODE_ENV === 'development' && composition.env.RUN_WORKERS !== '0') {
    registerWorkers({
      queue: composition.queue,
      mail: composition.mail,
      notifications: composition.notifications,
      realtime,
      devices: composition.devices,
      push: composition.push,
      logger: composition.logger,
    });
    composition.logger.info('in-process workers started');
  }

  const shutdown = async () => {
    await otel.shutdown();
    await rateLimitRedis?.quit();
    await composition.queue.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => {
    void shutdown();
  });
};

void start();

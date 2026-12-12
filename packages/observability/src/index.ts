export { createHttpErrorCounter, type HttpErrorLabels } from './http-errors.js';
export { withJobSpan } from './job-span.js';
export { pinoOtelMixin } from './pino-otel-mixin.js';
export { getTracer, type OtelEnv, type OtelHandle, startOtelFromEnv } from './tracing.js';

import type { Express } from 'express';
import { collectDefaultMetrics, Registry } from 'prom-client';

export type { Registry };

export const createMetricsRegistry = (): Registry => {
  const register = new Registry();
  collectDefaultMetrics({ register });
  return register;
};

export const mountMetrics = (
  app: Express,
  register: Registry,
  opts?: { production?: boolean; token?: string },
): void => {
  app.get('/metrics', async (req, res, next) => {
    try {
      if (opts?.production) {
        const expected = opts.token;
        const header = req.headers.authorization;
        if (!expected || header !== `Bearer ${expected}`) {
          res.status(401).type('text/plain').send('unauthorized');
          return;
        }
      }
      res.setHeader('content-type', register.contentType);
      res.status(200).send(await register.metrics());
    } catch (error) {
      next(error);
    }
  });
};

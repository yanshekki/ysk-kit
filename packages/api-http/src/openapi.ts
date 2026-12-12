import { z } from 'zod';
import { type ContractRoute, type ContractRouter, flattenContract } from './flatten.js';

const stripDraftMeta = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(stripDraftMeta);
  if (node && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (k === '$schema') continue;
      out[k] = stripDraftMeta(v);
    }
    return out;
  }
  return node;
};

const toJsonSchema = (schema: z.ZodType): Record<string, unknown> => {
  try {
    return stripDraftMeta(z.toJSONSchema(schema)) as Record<string, unknown>;
  } catch {
    return { type: 'object' };
  }
};

const PUBLIC_PATHS = new Set([
  '/health',
  '/ready',
  '/v1/auth/login',
  '/v1/auth/register',
  '/v1/auth/refresh',
  '/v1/auth/forgot',
  '/v1/auth/reset',
  '/v1/auth/otp/request',
  '/v1/auth/otp/verify',
  '/v1/auth/admin/otp/request',
  '/v1/auth/admin/otp/verify',
  '/v1/billing/webhook',
  '/v1/billing/plans',
]);

const STATUS_DESCRIPTIONS: Record<string, string> = {
  '200': 'OK',
  '201': 'Created',
  '202': 'Accepted',
  '204': 'No Content',
  '400': 'Bad Request',
  '401': 'Unauthenticated',
  '403': 'Forbidden',
  '404': 'Not Found',
  '409': 'Conflict',
  '422': 'Validation Error',
  '429': 'Rate Limited',
  '500': 'Internal Error',
  '503': 'Service Unavailable',
};

const buildParameters = (route: ContractRoute): Record<string, unknown>[] => {
  const params: Record<string, unknown>[] = [];
  const pathNames = [...route.path.matchAll(/:([A-Za-z0-9_]+)/g)].map((m) => m[1]).filter(Boolean);
  const pathSchema = route.pathParams ? toJsonSchema(route.pathParams) : undefined;
  const pathProps = (pathSchema?.properties ?? {}) as Record<string, unknown>;

  for (const name of pathNames) {
    if (!name) continue;
    params.push({
      in: 'path',
      name,
      required: true,
      schema: pathProps[name] ?? { type: 'string' },
    });
  }

  if (route.query) {
    const qSchema = toJsonSchema(route.query);
    const props = qSchema.properties as Record<string, unknown> | undefined;
    const reqSet = new Set(Array.isArray(qSchema.required) ? (qSchema.required as string[]) : []);
    if (props && Object.keys(props).length > 0) {
      for (const [name, propSchema] of Object.entries(props)) {
        params.push({
          in: 'query',
          name,
          required: reqSet.has(name),
          schema: propSchema,
        });
      }
    } else {
      params.push({
        in: 'query',
        name: 'query',
        required: false,
        schema: qSchema,
      });
    }
  }

  return params;
};

const buildResponses = (route: ContractRoute): Record<string, unknown> => {
  const entries = route.responses ? Object.entries(route.responses) : [];
  if (entries.length === 0) {
    return { '200': { description: 'OK' } };
  }
  const out: Record<string, unknown> = {};
  for (const [code, schema] of entries) {
    out[String(code)] = {
      description: STATUS_DESCRIPTIONS[String(code)] ?? 'Response',
      content: {
        'application/json': {
          schema: toJsonSchema(schema),
        },
      },
    };
  }
  return out;
};

export type OpenApiDocument = {
  openapi: string;
  info: { title: string; version: string };
  components: {
    securitySchemes: Record<string, Record<string, unknown>>;
  };
  paths: Record<string, Record<string, unknown>>;
};

export const buildOpenApiDocument = (
  contract: ContractRouter,
  opts?: { title?: string; version?: string },
): OpenApiDocument => {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const { key, route } of flattenContract(contract)) {
    const path = route.path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
    const method = route.method.toLowerCase();
    const operation: Record<string, unknown> = {
      operationId: key,
      ...(route.summary ? { summary: route.summary } : {}),
      ...(route.description ? { description: route.description } : {}),
      ...(PUBLIC_PATHS.has(route.path) ? {} : { security: [{ BearerAuth: [] }] }),
      responses: buildResponses(route),
    };
    const parameters = buildParameters(route);
    if (parameters.length > 0) {
      operation.parameters = parameters;
    }
    if (route.body) {
      operation.requestBody = {
        required: true,
        content: { 'application/json': { schema: toJsonSchema(route.body) } },
      };
    }
    paths[path] ??= {};
    paths[path][method] = operation;
  }
  return {
    openapi: '3.1.0',
    info: {
      title: opts?.title ?? 'YSK Kit API',
      version: opts?.version ?? '1.7.1',
    },
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    paths,
  };
};

export const scalarDocsHtml = (specUrl = '/openapi.json'): string => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>YSK Kit API</title>
</head>
<body>
  <script id="api-reference" data-url="${specUrl}"></script>
  <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.32.10"></script>
</body>
</html>`;

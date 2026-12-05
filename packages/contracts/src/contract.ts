import type { z } from 'zod';

export type ContractHttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ContractRouteDef = {
  method: ContractHttpMethod;
  path: string;
  pathParams?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
  responses: Record<number, z.ZodType>;
  summary?: string;
  description?: string;
};

export type ContractRouterInput = {
  [key: string]: ContractRouteDef | ContractRouterInput;
};

type SuccessStatus = 200 | 201 | 202 | 204;

// biome-ignore lint/complexity/noBannedTypes: empty object identity for intersection inference
type EmptyInput = {};

export type InferRouteData<TResponses> =
  TResponses extends Record<number, unknown>
    ? {
        [K in keyof TResponses & SuccessStatus]: TResponses[K] extends z.ZodType<infer Out>
          ? Out extends { ok: true; data: infer D }
            ? D
            : Out
          : unknown;
      }[keyof TResponses & SuccessStatus]
    : unknown;

type PathParamsPart<TRoute> = 'pathParams' extends keyof TRoute
  ? NonNullable<TRoute['pathParams']> extends z.ZodType
    ? { params: z.input<NonNullable<TRoute['pathParams']>> }
    : EmptyInput
  : EmptyInput;

type QueryPart<TRoute> = 'query' extends keyof TRoute
  ? NonNullable<TRoute['query']> extends z.ZodType
    ? EmptyInput extends z.input<NonNullable<TRoute['query']>>
      ? { query?: z.input<NonNullable<TRoute['query']>> }
      : { query: z.input<NonNullable<TRoute['query']>> }
    : EmptyInput
  : EmptyInput;

type BodyPart<TRoute> = 'body' extends keyof TRoute
  ? NonNullable<TRoute['body']> extends z.ZodType
    ? undefined extends z.input<TRoute['body'] & z.ZodType>
      ? { body?: z.input<NonNullable<TRoute['body']>> }
      : { body: z.input<NonNullable<TRoute['body']>> }
    : EmptyInput
  : EmptyInput;

export type RouteCallInput<TRoute extends ContractRouteDef> = PathParamsPart<TRoute> &
  QueryPart<TRoute> &
  BodyPart<TRoute>;

export type ContractRouteCaller<TRoute extends ContractRouteDef> =
  EmptyInput extends RouteCallInput<TRoute>
    ? (input?: RouteCallInput<TRoute>) => Promise<InferRouteData<TRoute['responses']>>
    : (input: RouteCallInput<TRoute>) => Promise<InferRouteData<TRoute['responses']>>;

/**
 * Zero-dependency in-tree contract builder (ADR 0001 v2 exit).
 * Preserves literal method, path, and Zod schema types for adapters, OpenAPI, and typed SDKs.
 */
export const defineContract = () => ({
  router: <const T extends ContractRouterInput>(routes: T): T => routes,
});

/** Backward-compatible alias for `defineContract`. */
export const initContract = defineContract;

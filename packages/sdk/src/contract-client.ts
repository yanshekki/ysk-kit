import type {
  ContractRouteCaller,
  ContractRouteDef,
  ContractRouterInput,
  InferRouteData,
  RouteCallInput,
} from '@ysk-kit/contracts';
import type { HttpClient } from './http.js';

export type { ContractRouteCaller, InferRouteData, RouteCallInput };

export type TypedContractClient<TRouter extends ContractRouterInput> = {
  [K in keyof TRouter]: TRouter[K] extends ContractRouteDef
    ? ContractRouteCaller<TRouter[K]>
    : TRouter[K] extends ContractRouterInput
      ? TypedContractClient<TRouter[K]>
      : never;
};

const isRouteDef = (node: unknown): node is ContractRouteDef =>
  Boolean(
    node &&
      typeof node === 'object' &&
      'method' in node &&
      'path' in node &&
      typeof (node as ContractRouteDef).method === 'string' &&
      typeof (node as ContractRouteDef).path === 'string',
  );

const buildUrl = (
  template: string,
  params?: Record<string, unknown>,
  query?: Record<string, unknown>,
): string => {
  const path = template.replace(/:([A-Za-z0-9_]+)/g, (_, key: string) => {
    const val = params?.[key];
    if (val === undefined || val === null) {
      throw new Error(`Missing path parameter: ${key}`);
    }
    return encodeURIComponent(String(val));
  });
  if (!query) return path;
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null) continue;
    search.set(k, String(v));
  }
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
};

const createRouteCaller = (http: HttpClient, route: ContractRouteDef) => {
  return async (input?: {
    params?: Record<string, unknown>;
    query?: Record<string, unknown>;
    body?: unknown;
  }): Promise<unknown> => {
    const url = buildUrl(route.path, input?.params, input?.query);
    const hasBody = input && 'body' in input && input.body !== undefined;
    return http.request(url, {
      method: route.method,
      ...(hasBody ? { body: JSON.stringify(input.body) } : {}),
    });
  };
};

export const createContractClient = <TRouter extends ContractRouterInput>(
  http: HttpClient,
  router: TRouter,
): TypedContractClient<TRouter> => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(router)) {
    if (isRouteDef(value)) {
      out[key] = createRouteCaller(http, value);
    } else if (value && typeof value === 'object') {
      out[key] = createContractClient(http, value as ContractRouterInput);
    }
  }
  return out as TypedContractClient<TRouter>;
};

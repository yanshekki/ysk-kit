export const RPC_CHAINS = [
  'eth',
  'avax',
  'near',
  'ada',
  'btc',
  'cosmos',
  'sui',
  'aptos',
  'dot',
  'sol',
] as const;

export type RpcChainId = (typeof RPC_CHAINS)[number];

export const RPC_AUTH_MODES = ['headers', 'path'] as const;

export type RpcAuthMode = (typeof RPC_AUTH_MODES)[number];

export const RPC_ERROR_CODES = [
  'RPC_HTTP_ERROR',
  'RPC_PROTOCOL_ERROR',
  'RPC_RESPONSE_ERROR',
  'RPC_TIMEOUT',
  'RPC_NETWORK_ERROR',
  'RPC_BATCH_INCOMPLETE',
  'RPC_NOT_CONFIGURED',
  'RPC_INVALID_URL',
] as const;

export type RpcErrorCode = (typeof RPC_ERROR_CODES)[number];

export type RpcParams = readonly unknown[] | Readonly<Record<string, unknown>>;

export interface RpcBatchItem {
  readonly method: string;
  readonly params?: RpcParams;
}

export interface RpcCallOptions {
  readonly path?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
}

export interface Eip1193RequestArgs {
  readonly method: string;
  readonly params?: RpcParams;
}

export interface Eip1193Provider {
  request(args: Eip1193RequestArgs): Promise<unknown>;
}

export interface RpcErrorInit {
  readonly endpoint?: string;
  readonly httpStatus?: number;
  readonly rpcCode?: number;
  readonly data?: unknown;
  readonly cause?: unknown;
}

export class RpcError extends Error {
  readonly code: RpcErrorCode;
  readonly endpoint?: string;
  readonly httpStatus?: number;
  readonly rpcCode?: number;
  readonly data?: unknown;

  constructor(code: RpcErrorCode, message: string, init?: RpcErrorInit) {
    super(message, init?.cause !== undefined ? { cause: init.cause } : undefined);
    this.name = 'RpcError';
    this.code = code;
    if (init?.endpoint !== undefined) this.endpoint = redactRpcUrl(init.endpoint);
    if (init?.httpStatus !== undefined) this.httpStatus = init.httpStatus;
    if (init?.rpcCode !== undefined) this.rpcCode = init.rpcCode;
    if (init?.data !== undefined) this.data = init.data;
  }
}

export interface IRpcClientPort {
  readonly chain?: RpcChainId;
  call<T = unknown>(method: string, params?: RpcParams, opts?: RpcCallOptions): Promise<T>;
  batch<T extends readonly unknown[] = readonly unknown[]>(
    items: readonly RpcBatchItem[],
    opts?: RpcCallOptions,
  ): Promise<T>;
  getJson<T = unknown>(path: string, opts?: RpcCallOptions): Promise<T>;
  postJson<T = unknown>(path: string, body: unknown, opts?: RpcCallOptions): Promise<T>;
  httpUrl(path?: string): string;
  wsUrl(path?: string): string | null;
  asEip1193Provider(): Eip1193Provider;
}

export interface RpcEndpointConfig {
  readonly url: string;
  readonly wsUrl?: string;
  readonly apiKey?: string;
  readonly authMode?: RpcAuthMode;
  readonly headers?: Readonly<Record<string, string>>;
}

export interface RpcClientConfig {
  readonly chain?: RpcChainId;
  readonly url?: string;
  readonly wsUrl?: string;
  readonly apiKey?: string;
  readonly authMode?: RpcAuthMode;
  readonly endpoints?: readonly (string | RpcEndpointConfig)[];
  readonly headers?: Readonly<Record<string, string>>;
  readonly timeoutMs?: number;
  readonly maxRetries?: number;
  readonly retryBaseDelayMs?: number;
  readonly fetchImpl?: typeof fetch;
  readonly sleep?: (ms: number) => Promise<void>;
}

interface NormalizedEndpoint {
  readonly url: string;
  readonly wsUrl?: string;
  readonly apiKey?: string;
  readonly authMode: RpcAuthMode;
  readonly headers: Readonly<Record<string, string>>;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_BASE_DELAY_MS = 150;

const BLOCKED_RPC_HOSTS = new Set([
  '169.254.169.254',
  'metadata.google.internal',
  'metadata.google.com',
  'metadata.goog',
]);

const redactRpcUrl = (url: string): string => url.replace(/\/k\/[^/?#]+/gi, '/k/[redacted]');

const assertSafeSubpath = (subpath?: string): void => {
  if (!subpath) return;
  if (subpath.includes('://') || subpath.startsWith('//') || subpath.includes('\\')) {
    throw new RpcError('RPC_INVALID_URL', 'RPC path must be a relative path');
  }
};

const assertSafeRpcUrl = (raw: string, kind: 'http' | 'ws'): void => {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new RpcError('RPC_INVALID_URL', 'Invalid RPC endpoint URL');
  }
  const protocol = parsed.protocol;
  const httpOk = protocol === 'http:' || protocol === 'https:';
  const wsOk = protocol === 'ws:' || protocol === 'wss:' || httpOk;
  if (kind === 'http' && !httpOk) {
    throw new RpcError('RPC_INVALID_URL', `Unsupported RPC URL scheme: ${protocol}`);
  }
  if (kind === 'ws' && !wsOk) {
    throw new RpcError('RPC_INVALID_URL', `Unsupported RPC URL scheme: ${protocol}`);
  }
  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_RPC_HOSTS.has(host) || host.endsWith('.metadata.google.internal')) {
    throw new RpcError('RPC_INVALID_URL', 'RPC endpoint host is not allowed');
  }
};

const NON_RETRYABLE_RPC_CODES = new Set([
  -32600, // Invalid Request
  -32601, // Method not found
  -32602, // Invalid params
  -32700, // Parse error
  3, // EVM execution reverted
]);

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const trimSlashes = (value: string): string => value.replace(/\/+$/, '');

const normalizeSubpath = (subpath?: string): string => {
  if (!subpath || subpath === '/') return '';
  return subpath.startsWith('/') ? subpath : `/${subpath}`;
};

const hasKeyPathPrefix = (pathname: string): boolean => /^\/k\/[^/]+(\/|$)/.test(pathname);

const buildHttpEndpointUrl = (ep: NormalizedEndpoint, subpath?: string): string => {
  const parsed = new URL(ep.url);
  const cleanBase = trimSlashes(parsed.pathname);
  const extra = normalizeSubpath(subpath);
  if (ep.authMode === 'path' && ep.apiKey && !hasKeyPathPrefix(cleanBase)) {
    const encodedKey = encodeURIComponent(ep.apiKey);
    parsed.pathname = `${cleanBase}/k/${encodedKey}${extra}` || '/';
    return parsed.toString();
  }
  const combined = `${cleanBase}${extra}`;
  parsed.pathname = combined || '/';
  return trimSlashes(parsed.toString());
};

const buildWsEndpointUrl = (ep: NormalizedEndpoint, subpath = '/ws'): string | null => {
  const rawBase = ep.wsUrl ?? ep.url;
  let parsed: URL;
  try {
    parsed = new URL(rawBase);
  } catch {
    return null;
  }
  if (parsed.protocol === 'https:') parsed.protocol = 'wss:';
  else if (parsed.protocol === 'http:') parsed.protocol = 'ws:';
  else if (parsed.protocol !== 'wss:' && parsed.protocol !== 'ws:') return null;

  const cleanBase = trimSlashes(parsed.pathname);
  const extra = ep.wsUrl
    ? normalizeSubpath(subpath === '/ws' ? '' : subpath)
    : normalizeSubpath(subpath);
  if (ep.apiKey && !hasKeyPathPrefix(cleanBase)) {
    const encodedKey = encodeURIComponent(ep.apiKey);
    if (ep.wsUrl && cleanBase.endsWith('/ws')) {
      const prefix = cleanBase.slice(0, -3);
      parsed.pathname = `${prefix}/k/${encodedKey}/ws${extra}`;
    } else {
      parsed.pathname = `${cleanBase}/k/${encodedKey}${extra || '/ws'}`;
    }
    return trimSlashes(parsed.toString());
  }
  parsed.pathname = `${cleanBase}${extra}` || '/';
  return trimSlashes(parsed.toString());
};

const buildAuthHeaders = (
  ep: NormalizedEndpoint,
  callHeaders?: Readonly<Record<string, string>>,
  withJsonContentType = true,
): Record<string, string> => {
  const headers: Record<string, string> = {
    accept: 'application/json',
    ...ep.headers,
  };
  if (withJsonContentType) {
    headers['content-type'] = 'application/json';
  }
  if (ep.apiKey && ep.authMode === 'headers') {
    headers['x-ysk-rpc-key'] = ep.apiKey;
    if (!headers.authorization && !headers.Authorization) {
      headers.authorization = `Bearer ${ep.apiKey}`;
    }
  }
  if (callHeaders) {
    for (const [k, v] of Object.entries(callHeaders)) {
      headers[k] = v;
    }
  }
  return headers;
};

const isRetryableError = (err: RpcError): boolean => {
  if (err.code === 'RPC_TIMEOUT' || err.code === 'RPC_NETWORK_ERROR') return true;
  if (err.code === 'RPC_HTTP_ERROR') {
    const status = err.httpStatus ?? 0;
    return status === 408 || status === 425 || status === 429 || status >= 500;
  }
  if (err.code === 'RPC_RESPONSE_ERROR' && err.rpcCode !== undefined) {
    if (NON_RETRYABLE_RPC_CODES.has(err.rpcCode)) return false;
    // -32005 (limit exceeded) or -32603 (transient upstream internal error) can fail over
    return err.rpcCode === -32005 || err.rpcCode === -32603;
  }
  return false;
};

const normalizeEndpoints = (config: RpcClientConfig): NormalizedEndpoint[] => {
  const baseHeaders = config.headers ?? {};
  const defaultMode: RpcAuthMode = config.authMode ?? 'headers';
  const list: NormalizedEndpoint[] = [];

  if (config.endpoints && config.endpoints.length > 0) {
    for (const entry of config.endpoints) {
      if (typeof entry === 'string') {
        const trimmed = entry.trim();
        if (!trimmed) continue;
        assertSafeRpcUrl(trimmed, 'http');
        if (config.wsUrl) assertSafeRpcUrl(config.wsUrl, 'ws');
        list.push({
          url: trimmed,
          ...(config.wsUrl ? { wsUrl: config.wsUrl } : {}),
          ...(config.apiKey ? { apiKey: config.apiKey } : {}),
          authMode: defaultMode,
          headers: baseHeaders,
        });
      } else {
        const trimmed = entry.url.trim();
        if (!trimmed) continue;
        assertSafeRpcUrl(trimmed, 'http');
        const ws = entry.wsUrl ?? config.wsUrl;
        if (ws) assertSafeRpcUrl(ws, 'ws');
        const key = entry.apiKey ?? config.apiKey;
        list.push({
          url: trimmed,
          ...(ws ? { wsUrl: ws } : {}),
          ...(key ? { apiKey: key } : {}),
          authMode: entry.authMode ?? defaultMode,
          headers: { ...baseHeaders, ...(entry.headers ?? {}) },
        });
      }
    }
  } else if (config.url && config.url.trim().length > 0) {
    assertSafeRpcUrl(config.url.trim(), 'http');
    if (config.wsUrl) assertSafeRpcUrl(config.wsUrl.trim(), 'ws');
    list.push({
      url: config.url.trim(),
      ...(config.wsUrl ? { wsUrl: config.wsUrl.trim() } : {}),
      ...(config.apiKey ? { apiKey: config.apiKey.trim() } : {}),
      authMode: defaultMode,
      headers: baseHeaders,
    });
  }

  return list;
};

interface JsonRpcEnvelope {
  readonly jsonrpc?: string;
  readonly id?: number | string | null;
  readonly result?: unknown;
  readonly error?: {
    readonly code?: number;
    readonly message?: string;
    readonly data?: unknown;
  };
}

export const createUnconfiguredRpcClient = (chain?: RpcChainId): IRpcClientPort => {
  const fail = (): never => {
    const hint = chain ? `RPC_${chain.toUpperCase()}_HTTP_URL or RPC_HTTP_URL` : 'RPC_HTTP_URL';
    throw new RpcError(
      'RPC_NOT_CONFIGURED',
      `Blockchain RPC client is not configured (set ${hint})`,
    );
  };
  return {
    ...(chain ? { chain } : {}),
    call: async () => fail(),
    batch: async () => fail(),
    getJson: async () => fail(),
    postJson: async () => fail(),
    httpUrl: () => fail(),
    wsUrl: () => null,
    asEip1193Provider: () => ({
      request: async () => fail(),
    }),
  };
};

export const createRpcClient = (config: RpcClientConfig): IRpcClientPort => {
  const endpoints = normalizeEndpoints(config);
  if (endpoints.length === 0) {
    return createUnconfiguredRpcClient(config.chain);
  }

  const fetchFn = config.fetchImpl ?? globalThis.fetch;
  const timeoutDefault = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = Math.max(0, config.maxRetries ?? DEFAULT_MAX_RETRIES);
  const baseDelay = Math.max(0, config.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS);
  const sleep = config.sleep ?? defaultSleep;
  let nextId = 1;

  const executeWithFailover = async <T>(
    runOnEndpoint: (ep: NormalizedEndpoint) => Promise<T>,
  ): Promise<T> => {
    let lastError: RpcError | undefined;
    const totalAttempts = Math.max(endpoints.length, maxRetries + 1);

    for (let attempt = 0; attempt < totalAttempts; attempt += 1) {
      const ep = endpoints[attempt % endpoints.length];
      if (!ep) break;
      try {
        return await runOnEndpoint(ep);
      } catch (raw) {
        const rpcErr =
          raw instanceof RpcError
            ? raw
            : new RpcError('RPC_NETWORK_ERROR', raw instanceof Error ? raw.message : String(raw), {
                endpoint: ep.url,
                cause: raw,
              });
        lastError = rpcErr;
        const hasMoreAttempts = attempt + 1 < totalAttempts;
        if (!hasMoreAttempts || !isRetryableError(rpcErr)) {
          throw rpcErr;
        }
        // Switch immediately to a standby endpoint on first failover; backoff when wrapping around
        const wrappedAround = attempt + 1 >= endpoints.length;
        if (wrappedAround && baseDelay > 0) {
          const exp = attempt + 1 - endpoints.length;
          await sleep(baseDelay * 2 ** exp);
        }
      }
    }

    throw lastError ?? new RpcError('RPC_NETWORK_ERROR', 'All configured RPC endpoints failed');
  };

  const fetchJson = async (
    ep: NormalizedEndpoint,
    method: 'GET' | 'POST',
    subpath: string | undefined,
    body: unknown | undefined,
    opts?: RpcCallOptions,
  ): Promise<{ readonly targetUrl: string; readonly parsed: unknown }> => {
    assertSafeSubpath(subpath);
    const targetUrl = buildHttpEndpointUrl(ep, subpath);
    const timeoutMs = opts?.timeoutMs ?? timeoutDefault;
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    const onCallerAbort = () => controller.abort();
    opts?.signal?.addEventListener('abort', onCallerAbort, { once: true });

    try {
      const init: RequestInit = {
        method,
        headers: buildAuthHeaders(ep, opts?.headers, method === 'POST'),
        signal: controller.signal,
        redirect: 'error',
      };
      if (method === 'POST' && body !== undefined) {
        init.body = JSON.stringify(body);
      }
      const res = await fetchFn(targetUrl, init);
      const rawText = await res.text();
      if (!res.ok) {
        throw new RpcError('RPC_HTTP_ERROR', `RPC endpoint HTTP ${res.status}`, {
          endpoint: targetUrl,
          httpStatus: res.status,
          ...(rawText ? { data: rawText.slice(0, 512) } : {}),
        });
      }
      try {
        return { targetUrl, parsed: JSON.parse(rawText) as unknown };
      } catch (parseErr) {
        throw new RpcError('RPC_PROTOCOL_ERROR', 'RPC endpoint returned non-JSON body', {
          endpoint: targetUrl,
          cause: parseErr,
        });
      }
    } catch (err) {
      if (err instanceof RpcError) throw err;
      if (timedOut) {
        throw new RpcError('RPC_TIMEOUT', `RPC request timed out after ${timeoutMs}ms`, {
          endpoint: targetUrl,
          cause: err,
        });
      }
      throw new RpcError('RPC_NETWORK_ERROR', err instanceof Error ? err.message : String(err), {
        endpoint: targetUrl,
        cause: err,
      });
    } finally {
      clearTimeout(timer);
      opts?.signal?.removeEventListener('abort', onCallerAbort);
    }
  };

  const port: IRpcClientPort = {
    ...(config.chain ? { chain: config.chain } : {}),

    call: async <T = unknown>(
      method: string,
      params?: RpcParams,
      opts?: RpcCallOptions,
    ): Promise<T> => {
      const id = nextId;
      nextId += 1;
      const payload =
        params !== undefined
          ? { jsonrpc: '2.0', id, method, params }
          : { jsonrpc: '2.0', id, method, params: [] };

      return executeWithFailover(async (ep) => {
        const { targetUrl, parsed } = await fetchJson(ep, 'POST', opts?.path, payload, opts);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new RpcError('RPC_PROTOCOL_ERROR', 'Invalid JSON-RPC 2.0 response envelope', {
            endpoint: targetUrl,
            data: parsed,
          });
        }
        const env = parsed as JsonRpcEnvelope;
        if (env.error) {
          throw new RpcError(
            'RPC_RESPONSE_ERROR',
            env.error.message ?? `JSON-RPC error (${method})`,
            {
              endpoint: targetUrl,
              ...(typeof env.error.code === 'number' ? { rpcCode: env.error.code } : {}),
              ...(env.error.data !== undefined ? { data: env.error.data } : {}),
            },
          );
        }
        if (!('result' in env)) {
          throw new RpcError(
            'RPC_PROTOCOL_ERROR',
            `JSON-RPC response missing result field (${method})`,
            { endpoint: targetUrl, data: parsed },
          );
        }
        return env.result as T;
      });
    },

    batch: async <T extends readonly unknown[] = readonly unknown[]>(
      items: readonly RpcBatchItem[],
      opts?: RpcCallOptions,
    ): Promise<T> => {
      if (items.length === 0) return [] as unknown as T;
      const startId = nextId;
      nextId += items.length;
      const payload = items.map((item, index) => ({
        jsonrpc: '2.0',
        id: startId + index,
        method: item.method,
        params: item.params ?? [],
      }));

      return executeWithFailover(async (ep) => {
        const { targetUrl, parsed } = await fetchJson(ep, 'POST', opts?.path, payload, opts);
        if (!Array.isArray(parsed)) {
          throw new RpcError(
            'RPC_PROTOCOL_ERROR',
            'Expected JSON-RPC 2.0 array response for batch request',
            { endpoint: targetUrl, data: parsed },
          );
        }
        const byId = new Map<number | string, JsonRpcEnvelope>();
        for (const rawItem of parsed) {
          if (rawItem && typeof rawItem === 'object') {
            const env = rawItem as JsonRpcEnvelope;
            if (typeof env.id === 'number' || typeof env.id === 'string') {
              byId.set(env.id, env);
            }
          }
        }

        const results: unknown[] = [];
        for (let index = 0; index < items.length; index += 1) {
          const expectedId = startId + index;
          const reqItem = items[index];
          const env = byId.get(expectedId);
          if (!env) {
            throw new RpcError(
              'RPC_BATCH_INCOMPLETE',
              `Missing JSON-RPC batch response for id=${expectedId} (${reqItem?.method ?? 'unknown'})`,
              { endpoint: targetUrl },
            );
          }
          if (env.error) {
            throw new RpcError(
              'RPC_RESPONSE_ERROR',
              env.error.message ?? `JSON-RPC batch error (${reqItem?.method ?? 'unknown'})`,
              {
                endpoint: targetUrl,
                ...(typeof env.error.code === 'number' ? { rpcCode: env.error.code } : {}),
                ...(env.error.data !== undefined ? { data: env.error.data } : {}),
              },
            );
          }
          results.push(env.result);
        }
        return results as unknown as T;
      });
    },

    getJson: async <T = unknown>(path: string, opts?: RpcCallOptions): Promise<T> =>
      executeWithFailover(async (ep) => {
        const { parsed } = await fetchJson(ep, 'GET', path, undefined, opts);
        return parsed as T;
      }),

    postJson: async <T = unknown>(path: string, body: unknown, opts?: RpcCallOptions): Promise<T> =>
      executeWithFailover(async (ep) => {
        const { parsed } = await fetchJson(ep, 'POST', path, body, opts);
        return parsed as T;
      }),

    httpUrl: (path?: string): string => {
      const primary = endpoints[0];
      if (!primary) {
        throw new RpcError('RPC_NOT_CONFIGURED', 'No primary RPC endpoint configured');
      }
      return buildHttpEndpointUrl(primary, path);
    },

    wsUrl: (path?: string): string | null => {
      const primary = endpoints[0];
      if (!primary) return null;
      return buildWsEndpointUrl(primary, path);
    },

    asEip1193Provider: (): Eip1193Provider => ({
      request: ({ method, params }) => port.call(method, params),
    }),
  };

  return port;
};

type EnvRecord = Readonly<Record<string, string | undefined>>;

const defaultEnvSource = (): EnvRecord => {
  const proc = (globalThis as { process?: { env?: EnvRecord } }).process;
  return proc?.env ?? {};
};

export interface CreateRpcFromEnvOptions {
  readonly chain?: RpcChainId;
  readonly authMode?: RpcAuthMode;
  readonly timeoutMs?: number;
  readonly maxRetries?: number;
  readonly fetchImpl?: typeof fetch;
}

export const createRpcClientFromEnv = (
  source: EnvRecord = defaultEnvSource(),
  opts?: CreateRpcFromEnvOptions,
): IRpcClientPort => {
  const prefix = opts?.chain ? `RPC_${opts.chain.toUpperCase()}_` : undefined;
  const pick = (suffix: string): string | undefined => {
    if (prefix) {
      const scoped = source[`${prefix}${suffix}`]?.trim();
      if (scoped) return scoped;
    }
    const globalVal = source[`RPC_${suffix}`]?.trim();
    return globalVal || undefined;
  };

  const primaryUrl = pick('HTTP_URL');
  if (!primaryUrl) {
    return createUnconfiguredRpcClient(opts?.chain);
  }
  const wsUrl = pick('WS_URL');
  const apiKey = pick('API_KEY');
  const fallbacksRaw = pick('FALLBACK_URLS');
  const fallbackUrls = fallbacksRaw
    ? fallbacksRaw
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    : [];

  return createRpcClient({
    ...(opts?.chain ? { chain: opts.chain } : {}),
    endpoints: [primaryUrl, ...fallbackUrls],
    ...(wsUrl ? { wsUrl } : {}),
    ...(apiKey ? { apiKey } : {}),
    ...(opts?.authMode ? { authMode: opts.authMode } : {}),
    ...(opts?.timeoutMs !== undefined ? { timeoutMs: opts.timeoutMs } : {}),
    ...(opts?.maxRetries !== undefined ? { maxRetries: opts.maxRetries } : {}),
    ...(opts?.fetchImpl ? { fetchImpl: opts.fetchImpl } : {}),
  });
};

export type MemoryJsonValue =
  | string
  | number
  | boolean
  | null
  | readonly unknown[]
  | Readonly<Record<string, unknown>>;

export type MemoryRpcMethodHandler =
  | MemoryJsonValue
  | ((params: RpcParams | undefined) => unknown | Promise<unknown>);

export interface MemoryRestRequest {
  readonly method: 'GET' | 'POST';
  readonly path: string;
  readonly body?: unknown;
}

export type MemoryRestHandler =
  | MemoryJsonValue
  | ((req: MemoryRestRequest) => unknown | Promise<unknown>);

export interface RecordedRpcCall {
  readonly kind: 'rpc' | 'rest-get' | 'rest-post';
  readonly target: string;
  readonly payload?: unknown;
}

export interface MemoryRpcConfig {
  readonly chain?: RpcChainId;
  readonly baseUrl?: string;
  readonly wsBaseUrl?: string;
  readonly methods?: Readonly<Record<string, MemoryRpcMethodHandler>>;
  readonly restRoutes?: Readonly<Record<string, MemoryRestHandler>>;
}

export interface MemoryRpcClient extends IRpcClientPort {
  readonly calls: RecordedRpcCall[];
  setMethod(method: string, handler: MemoryRpcMethodHandler): void;
  setRestRoute(routeKey: string, handler: MemoryRestHandler): void;
}

export const createMemoryRpcClient = (config?: MemoryRpcConfig): MemoryRpcClient => {
  const methods = new Map<string, MemoryRpcMethodHandler>(Object.entries(config?.methods ?? {}));
  const restRoutes = new Map<string, MemoryRestHandler>(Object.entries(config?.restRoutes ?? {}));
  const calls: RecordedRpcCall[] = [];
  const baseHttp = trimSlashes(config?.baseUrl ?? 'http://memory.rpc.local');
  const baseWs = trimSlashes(config?.wsBaseUrl ?? 'ws://memory.rpc.local/ws');

  const invokeMethod = async (method: string, params?: RpcParams): Promise<unknown> => {
    calls.push({
      kind: 'rpc',
      target: method,
      ...(params !== undefined ? { payload: params } : {}),
    });
    if (!methods.has(method)) {
      throw new RpcError('RPC_RESPONSE_ERROR', `Method not found: ${method}`, {
        endpoint: baseHttp,
        rpcCode: -32601,
      });
    }
    const handler = methods.get(method);
    if (typeof handler === 'function') {
      return await (handler as (p: RpcParams | undefined) => unknown | Promise<unknown>)(params);
    }
    return handler;
  };

  const invokeRest = async (
    method: 'GET' | 'POST',
    rawPath: string,
    body?: unknown,
  ): Promise<unknown> => {
    const cleanPath = normalizeSubpath(rawPath) || '/';
    calls.push({
      kind: method === 'GET' ? 'rest-get' : 'rest-post',
      target: cleanPath,
      ...(body !== undefined ? { payload: body } : {}),
    });
    const keyed = `${method} ${cleanPath}`;
    const handler = restRoutes.has(keyed) ? restRoutes.get(keyed) : restRoutes.get(cleanPath);
    if (handler === undefined && !restRoutes.has(keyed) && !restRoutes.has(cleanPath)) {
      throw new RpcError('RPC_HTTP_ERROR', `No in-memory REST route for ${keyed}`, {
        endpoint: `${baseHttp}${cleanPath}`,
        httpStatus: 404,
      });
    }
    if (typeof handler === 'function') {
      return await (handler as (r: MemoryRestRequest) => unknown | Promise<unknown>)({
        method,
        path: cleanPath,
        ...(body !== undefined ? { body } : {}),
      });
    }
    return handler;
  };

  const client: MemoryRpcClient = {
    ...(config?.chain ? { chain: config.chain } : {}),
    calls,
    setMethod: (method, handler) => {
      methods.set(method, handler);
    },
    setRestRoute: (routeKey, handler) => {
      restRoutes.set(routeKey, handler);
    },
    call: async <T = unknown>(method: string, params?: RpcParams): Promise<T> =>
      (await invokeMethod(method, params)) as T,
    batch: async <T extends readonly unknown[] = readonly unknown[]>(
      items: readonly RpcBatchItem[],
    ): Promise<T> => {
      const out: unknown[] = [];
      for (const item of items) {
        out.push(await invokeMethod(item.method, item.params));
      }
      return out as unknown as T;
    },
    getJson: async <T = unknown>(path: string): Promise<T> => (await invokeRest('GET', path)) as T,
    postJson: async <T = unknown>(path: string, body: unknown): Promise<T> =>
      (await invokeRest('POST', path, body)) as T,
    httpUrl: (path?: string) => `${baseHttp}${normalizeSubpath(path)}`,
    wsUrl: (path?: string) =>
      path && path !== '/ws'
        ? `${trimSlashes(baseWs.replace(/\/ws$/, ''))}${normalizeSubpath(path)}`
        : baseWs,
    asEip1193Provider: () => ({
      request: ({ method, params }) => client.call(method, params),
    }),
  };

  return client;
};

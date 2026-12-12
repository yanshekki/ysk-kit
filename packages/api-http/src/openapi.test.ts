import { appContract } from '@ysk-kit/contracts';
import { describe, expect, it } from 'vitest';
import { buildOpenApiDocument, scalarDocsHtml } from './openapi.js';

describe('buildOpenApiDocument', () => {
  it('emits full-fidelity OpenAPI 3.1 paths, response envelopes, params, and security', () => {
    const spec = buildOpenApiDocument(appContract);
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.components.securitySchemes.BearerAuth).toEqual({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });

    const healthGet = spec.paths['/health']?.get as Record<string, unknown>;
    expect(healthGet).toBeDefined();
    expect(healthGet.security).toBeUndefined();
    const health200 = (healthGet.responses as Record<string, Record<string, unknown>>)['200'];
    expect(health200?.content).toBeDefined();

    const usersList = spec.paths['/v1/users']?.get as Record<string, unknown>;
    expect(usersList.security).toEqual([{ BearerAuth: [] }]);
    const queryParams = usersList.parameters as { in: string; name: string }[];
    expect(queryParams.some((p) => p.in === 'query' && p.name === 'cursor')).toBe(true);
    expect(queryParams.some((p) => p.in === 'query' && p.name === 'limit')).toBe(true);

    const suspendPost = spec.paths['/v1/users/{id}/suspend']?.post as Record<string, unknown>;
    expect(suspendPost).toBeDefined();
    const pathParams = suspendPost.parameters as { in: string; name: string; required: boolean }[];
    expect(pathParams).toContainEqual(
      expect.objectContaining({ in: 'path', name: 'id', required: true }),
    );
    const suspendResponses = suspendPost.responses as Record<string, unknown>;
    expect(suspendResponses['200']).toBeDefined();
    expect(suspendResponses['404']).toBeDefined();

    expect(spec.paths['/v1/auth/login']).toBeDefined();
    const loginPost = spec.paths['/v1/auth/login']?.post as Record<string, unknown>;
    expect(loginPost.security).toBeUndefined();
    const forgotPost = spec.paths['/v1/auth/forgot']?.post as Record<string, unknown>;
    expect(forgotPost.security).toBeUndefined();
    const otpPost = spec.paths['/v1/auth/otp/request']?.post as Record<string, unknown>;
    expect(otpPost.security).toBeUndefined();
    expect(scalarDocsHtml()).toContain('api-reference');
    expect(scalarDocsHtml()).toContain('@scalar/api-reference@1.32.10');
    expect(scalarDocsHtml()).toContain('/openapi.json');
  });
});

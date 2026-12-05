import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ContractHttpMethod } from '@ysk-kit/contracts';
import { insertBeforeMatch } from './patch-text.js';

export type AddRouteOptions = {
  method?: ContractHttpMethod;
  path?: string;
};

const pascalCase = (name: string): string =>
  name
    .split('-')
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join('');

const camelCase = (name: string): string => {
  const p = pascalCase(name);
  return `${p.charAt(0).toLowerCase()}${p.slice(1)}`;
};

export const addRoute = (
  root: string,
  moduleName: string,
  actionName: string,
  opts?: AddRouteOptions,
): string[] => {
  if (!/^[a-z][a-z0-9-]*$/.test(moduleName)) {
    throw new Error('module name must be kebab-case');
  }
  if (!/^[a-z][a-zA-Z0-9]*$/.test(actionName)) {
    throw new Error('route action must be camelCase (e.g. archive)');
  }

  const method: ContractHttpMethod = opts?.method ?? 'POST';
  const pascal = pascalCase(moduleName);
  const camel = camelCase(moduleName);
  const routePath = opts?.path ?? `/v1/${moduleName}/:id/${actionName}`;
  const hasIdParam = routePath.includes(':id');
  const status = method === 'POST' && !hasIdParam ? 201 : 200;
  const logs: string[] = [];

  // 1. Contract
  const contractFile = join(root, `packages/contracts/src/api/${moduleName}.ts`);
  if (!existsSync(contractFile)) {
    throw new Error(`contract missing: packages/contracts/src/api/${moduleName}.ts`);
  }
  let contractSrc = readFileSync(contractFile, 'utf8');
  if (!contractSrc.includes(`  ${actionName}: {`)) {
    const paramLine = hasIdParam ? '\n    pathParams: z.object({ id: z.string().uuid() }),' : '';
    const bodyLine =
      method === 'POST' || method === 'PATCH' || method === 'PUT'
        ? '\n    body: z.object({}).optional(),'
        : '';
    const snippet = `\n  ${actionName}: {
    method: '${method}',
    path: '${routePath}',${paramLine}${bodyLine}
    responses: { ${status}: OkSchema(z.object({ ok: z.boolean() })), 401: ErrSchema, 404: ErrSchema },
    summary: '${pascal} ${actionName}',
  },`;
    contractSrc = insertBeforeMatch(contractSrc, '\n});', snippet);
    writeFileSync(contractFile, contractSrc);
    logs.push(`patched packages/contracts/src/api/${moduleName}.ts (${actionName})`);
  }

  // 2. Application service stub
  const serviceFile = join(
    root,
    `apps/api/src/modules/${moduleName}/application/${moduleName}-service.ts`,
  );
  if (existsSync(serviceFile)) {
    let serviceSrc = readFileSync(serviceFile, 'utf8');
    if (!serviceSrc.includes(`${actionName}:`)) {
      const sig = hasIdParam
        ? `  ${actionName}: async (_authorId: string, _id: string) => ({ ok: true }),`
        : `  ${actionName}: async (_authorId: string) => ({ ok: true }),`;
      serviceSrc = insertBeforeMatch(serviceSrc, '\n});', `\n${sig}`);
      writeFileSync(serviceFile, serviceSrc);
      logs.push(`patched apps/api/src/modules/${moduleName}/application/${moduleName}-service.ts`);
    }
  }

  // 3. HTTP Handler stub
  const routerFile = join(root, `apps/api/src/modules/${moduleName}/infra/${moduleName}-router.ts`);
  if (existsSync(routerFile)) {
    let routerSrc = readFileSync(routerFile, 'utf8');
    if (!routerSrc.includes(`  ${actionName}: {`)) {
      const callExpr = hasIdParam
        ? `await service.${actionName}(auth.sub, (params as { id: string }).id)`
        : `await service.${actionName}(auth.sub)`;
      const handlerSnippet = `\n  ${actionName}: {
    auth: 'required',
    handle: async ({ ${hasIdParam ? 'params, ' : ''}auth }) => {
      if (!auth) throw new AppError('UNAUTHENTICATED');
      return {
        status: ${status},
        body: { ok: true, data: ${callExpr} },
      };
    },
  },`;
      routerSrc = insertBeforeMatch(routerSrc, '\n});', handlerSnippet);
      writeFileSync(routerFile, routerSrc);
      logs.push(`patched apps/api/src/modules/${moduleName}/infra/${moduleName}-router.ts`);
    }
  }

  // 4. SDK resource method
  const sdkFile = join(root, `packages/sdk/src/resources/${moduleName}.ts`);
  if (existsSync(sdkFile)) {
    let sdkSrc = readFileSync(sdkFile, 'utf8');
    if (!sdkSrc.includes(`${actionName}:`)) {
      const idInterpolation = ['$', '{encodeURIComponent(id)}'].join('');
      const sdkUrl = hasIdParam
        ? `\`${routePath.replace(':id', idInterpolation)}\``
        : `'${routePath}'`;
      const sdkMethod = hasIdParam
        ? `  ${actionName}: (id: string) =>\n    http.request<{ ok: boolean }>(${sdkUrl}, { method: '${method}' }),`
        : `  ${actionName}: () =>\n    http.request<{ ok: boolean }>(${sdkUrl}, { method: '${method}' }),`;
      sdkSrc = insertBeforeMatch(sdkSrc, '\n});', `\n${sdkMethod}`);
      writeFileSync(sdkFile, sdkSrc);
      logs.push(`patched packages/sdk/src/resources/${moduleName}.ts (${camel}.${actionName})`);
    }
  }

  return logs;
};

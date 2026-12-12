export type ParsedField = {
  name: string;
  kind: 'string' | 'int' | 'number' | 'boolean' | 'enum';
  enumValues?: string[];
  enumConstName?: string;
};

const pascalCase = (s: string): string =>
  s
    .split(/[-_]/)
    .filter(Boolean)
    .map((p) => `${p.charAt(0).toUpperCase()}${p.slice(1)}`)
    .join('');

export const parseModuleFields = (modulePascal: string, raw?: string): ParsedField[] => {
  if (!raw || raw.trim().length === 0) {
    return [
      { name: 'title', kind: 'string' },
      { name: 'body', kind: 'string' },
    ];
  }
  const fields: ParsedField[] = [];
  for (const part of raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const colon = part.indexOf(':');
    const name = (colon >= 0 ? part.slice(0, colon) : part).trim();
    const spec = (colon >= 0 ? part.slice(colon + 1) : 'string').trim();
    if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(name)) {
      throw new Error(`invalid field name: ${name}`);
    }
    const enumMatch = /^enum\(([A-Z0-9_|]+)\)$/i.exec(spec);
    if (enumMatch?.[1]) {
      const enumValues = enumMatch[1]
        .split('|')
        .map((v) => v.trim().toUpperCase())
        .filter(Boolean);
      if (enumValues.length === 0) throw new Error(`empty enum for ${name}`);
      fields.push({
        name,
        kind: 'enum',
        enumValues,
        enumConstName: `${modulePascal}${pascalCase(name)}`,
      });
    } else if (spec === 'int' || spec === 'integer') {
      fields.push({ name, kind: 'int' });
    } else if (spec === 'number' || spec === 'float') {
      fields.push({ name, kind: 'number' });
    } else if (spec === 'bool' || spec === 'boolean') {
      fields.push({ name, kind: 'boolean' });
    } else if (spec === 'string' || spec === 'text') {
      fields.push({ name, kind: 'string' });
    } else {
      throw new Error(`unsupported field type for ${name}: ${spec}`);
    }
  }
  return fields;
};

const zodTypeFor = (f: ParsedField, isCreate = false): string => {
  if (f.kind === 'int') return 'z.number().int()';
  if (f.kind === 'number') return 'z.number()';
  if (f.kind === 'boolean') return isCreate ? 'z.boolean().default(false)' : 'z.boolean()';
  if (f.kind === 'enum' && f.enumConstName) {
    const first = f.enumValues?.[0] ?? 'DEFAULT';
    return isCreate
      ? `z.enum(Object.values(${f.enumConstName}) as [string, ...string[]]).default('${first}')`
      : `${f.enumConstName}Schema`;
  }
  if (f.name === 'body') {
    return isCreate ? "z.string().max(8000).default('')" : 'z.string().max(8000)';
  }
  return 'z.string().min(1).max(200)';
};

const tsTypeFor = (f: ParsedField): string => {
  if (f.kind === 'int' || f.kind === 'number') return 'number';
  if (f.kind === 'boolean') return 'boolean';
  if (f.kind === 'enum' && f.enumConstName) return f.enumConstName;
  return 'string';
};

const prismaTypeFor = (f: ParsedField): string => {
  if (f.kind === 'int') return 'Int';
  if (f.kind === 'number') return 'Float';
  if (f.kind === 'boolean') return 'Boolean @default(false)';
  if (f.kind === 'enum' && f.enumConstName)
    return `${f.enumConstName} @default(${f.enumValues?.[0] ?? 'ACTIVE'})`;
  if (f.name === 'body') return 'String @db.Text';
  return 'String';
};

const defaultTestValue = (f: ParsedField): string => {
  if (f.kind === 'int') return '42';
  if (f.kind === 'number') return '19.5';
  if (f.kind === 'boolean') return 'true';
  if (f.kind === 'enum') return `'${f.enumValues?.[0] ?? 'OPEN'}'`;
  return `'sample-${f.name}'`;
};

export type RichSliceOptions = {
  kebab: string;
  pascal: string;
  camel: string;
  crud: boolean;
  orgScoped: boolean;
  fields: ParsedField[];
};

export const renderRichModuleSlice = (opts: RichSliceOptions): Record<string, string> => {
  const { kebab, pascal, camel, crud, orgScoped, fields } = opts;

  const enumDecls = fields
    .filter((f) => f.kind === 'enum' && f.enumConstName && f.enumValues)
    .map((f) => {
      const entries = (f.enumValues ?? []).map((v) => `  ${v}: '${v}',`).join('\n');
      const lits = (f.enumValues ?? []).map((v) => `'${v}'`).join(', ');
      return `export const ${f.enumConstName} = {\n${entries}\n} as const;\nexport type ${f.enumConstName} = (typeof ${f.enumConstName})[keyof typeof ${f.enumConstName}];\nexport const ${f.enumConstName}Schema = z.enum([${lits}]);\n`;
    })
    .join('\n');

  const dtoFields = [
    '  id: z.string().uuid(),',
    ...fields.map((f) => `  ${f.name}: ${zodTypeFor(f, false)},`),
    '  authorId: z.string().uuid(),',
    ...(orgScoped ? ['  organizationId: z.string().uuid(),'] : []),
    '  createdAt: z.iso.datetime(),',
    '  updatedAt: z.iso.datetime(),',
  ].join('\n');

  const createFields = [
    ...(orgScoped ? ['  organizationId: z.string().uuid(),'] : []),
    ...fields.map((f) => {
      if (f.kind === 'enum' && f.enumConstName) {
        return `  ${f.name}: ${f.enumConstName}Schema.default('${f.enumValues?.[0] ?? 'OPEN'}'),`;
      }
      return `  ${f.name}: ${zodTypeFor(f, true)},`;
    }),
  ].join('\n');

  const updateFields = fields
    .map((f) => {
      if (f.kind === 'enum' && f.enumConstName) {
        return `  ${f.name}: ${f.enumConstName}Schema.optional(),`;
      }
      return `  ${f.name}: ${zodTypeFor(f, false)}.optional(),`;
    })
    .join('\n');

  const dtoTs = `import { z } from 'zod';
import { PageQuerySchema, PaginatedSchema } from './user.js';

${enumDecls}export const ${pascal}DtoSchema = z.object({
${dtoFields}
});
export type ${pascal}Dto = z.infer<typeof ${pascal}DtoSchema>;

export const Paginated${pascal}Schema = PaginatedSchema(${pascal}DtoSchema);
export type Paginated${pascal} = z.infer<typeof Paginated${pascal}Schema>;

export const List${pascal}QuerySchema = ${
    orgScoped
      ? 'PageQuerySchema.extend({ organizationId: z.string().uuid().optional() })'
      : 'PageQuerySchema'
  };
export type List${pascal}Query = z.infer<typeof List${pascal}QuerySchema>;

export const Create${pascal}CommandSchema = z.object({
${createFields}
});
export type Create${pascal}Command = z.infer<typeof Create${pascal}CommandSchema>;
${
  crud
    ? `\nexport const Update${pascal}CommandSchema = z.object({\n${updateFields}\n});\nexport type Update${pascal}Command = z.infer<typeof Update${pascal}CommandSchema>;\n`
    : ''
}`;

  const crudApiRoutes = crud
    ? `,
  get: {
    method: 'GET',
    path: '/v1/${kebab}/:id',
    pathParams: z.object({ id: z.string().uuid() }),
    responses: { 200: OkSchema(${pascal}DtoSchema), 401: ErrSchema, 404: ErrSchema },
    summary: 'Get a ${kebab} row by id',
  },
  update: {
    method: 'PATCH',
    path: '/v1/${kebab}/:id',
    pathParams: z.object({ id: z.string().uuid() }),
    body: Update${pascal}CommandSchema,
    responses: {
      200: OkSchema(${pascal}DtoSchema),
      401: ErrSchema,
      403: ErrSchema,
      404: ErrSchema,
      422: ErrSchema,
    },
    summary: 'Update a ${kebab} row',
  },
  remove: {
    method: 'DELETE',
    path: '/v1/${kebab}/:id',
    pathParams: z.object({ id: z.string().uuid() }),
    responses: {
      200: OkSchema(z.object({ id: z.string().uuid() })),
      401: ErrSchema,
      403: ErrSchema,
      404: ErrSchema,
    },
    summary: 'Delete a ${kebab} row',
  }`
    : '';

  const apiTs = `import { z } from 'zod';
import { defineContract } from '../contract.js';
import {
  Create${pascal}CommandSchema,
  List${pascal}QuerySchema,
  Paginated${pascal}Schema,
  ${crud ? `Update${pascal}CommandSchema,\n  ` : ''}${pascal}DtoSchema,
} from '../dto/${kebab}.js';
import { ErrSchema, OkSchema } from '../errors/envelope.js';

const c = defineContract();

export const ${camel}Contract = c.router({
  list: {
    method: 'GET',
    path: '/v1/${kebab}',
    query: List${pascal}QuerySchema,
    responses: { 200: OkSchema(Paginated${pascal}Schema), 401: ErrSchema },
    summary: 'List ${kebab}',
  },
  create: {
    method: 'POST',
    path: '/v1/${kebab}',
    body: Create${pascal}CommandSchema,
    responses: {
      201: OkSchema(${pascal}DtoSchema),
      401: ErrSchema,
      422: ErrSchema,
    },
    summary: 'Create a ${kebab} row',
  }${crudApiRoutes},
});
`;

  const enumTypeImports = fields
    .filter((f) => f.kind === 'enum' && f.enumConstName)
    .map((f) => `type ${f.enumConstName}`)
    .join(', ');

  const domainRepoTs = `import type {
  Create${pascal}Command,
  List${pascal}Query,
  Paginated${pascal},
  ${crud ? `Update${pascal}Command,\n  ` : ''}${enumTypeImports ? `${enumTypeImports},\n  ` : ''}${pascal}Dto,
} from '@ysk-kit/contracts';

export type ${pascal}Record = {
  id: string;
${fields.map((f) => `  ${f.name}: ${tsTypeFor(f)};`).join('\n')}
  authorId: string;
${orgScoped ? '  organizationId: string;\n' : ''}  createdAt: Date;
  updatedAt: Date;
};

export interface I${pascal}Repository {
  create(authorId: string, input: Create${pascal}Command): Promise<${pascal}Dto>;
  listForAuthor(authorId: string, query: List${pascal}Query): Promise<Paginated${pascal}>;${
    crud
      ? `
  findById(id: string): Promise<${pascal}Dto | null>;
  update(id: string, input: Update${pascal}Command): Promise<${pascal}Dto>;
  remove(id: string): Promise<void>;`
      : ''
  }
}
`;

  const membershipType = orgScoped
    ? `

export type OrgMembershipPort = {
  isMember(organizationId: string, userId: string): Promise<boolean>;
};
`
    : '';

  const membershipImport =
    orgScoped || crud ? "import { AppError } from '@ysk-kit/domain-kernel';\n" : '';

  const membershipCtor = orgScoped
    ? `(repo: I${pascal}Repository, membership: OrgMembershipPort)`
    : `(repo: I${pascal}Repository)`;

  const assertMember = orgScoped
    ? `
  const assertMember = async (organizationId: string, userId: string) => {
    if (!(await membership.isMember(organizationId, userId))) {
      throw new AppError('FORBIDDEN', 'Not a member of this organization', 403);
    }
  };
`
    : '';

  const serviceTs = `import type {
  Create${pascal}Command,
  List${pascal}Query,
  ${crud ? `Update${pascal}Command,` : ''}
} from '@ysk-kit/contracts';
${membershipImport}import type { I${pascal}Repository } from '../domain/${kebab}-repository';
${membershipType}
export const create${pascal}Service = ${membershipCtor} => {${assertMember}
  return {
  list: async (authorId: string, query: List${pascal}Query) => {
    ${orgScoped ? 'if (query.organizationId) await assertMember(query.organizationId, authorId);' : ''}
    return repo.listForAuthor(authorId, query);
  },
  create: async (authorId: string, input: Create${pascal}Command) => {
    ${orgScoped ? 'await assertMember(input.organizationId, authorId);' : ''}
    return repo.create(authorId, input);
  },${
    crud
      ? `
  get: async (authorId: string, id: string) => {
    const row = await repo.findById(id);
    if (!row || row.authorId !== authorId) throw new AppError('NOT_FOUND', '${pascal} not found', 404);
    ${orgScoped ? 'await assertMember(row.organizationId, authorId);' : ''}
    return row;
  },
  update: async (authorId: string, id: string, input: Update${pascal}Command) => {
    const row = await repo.findById(id);
    if (!row) throw new AppError('NOT_FOUND', '${pascal} not found', 404);
    if (row.authorId !== authorId) throw new AppError('FORBIDDEN', 'Not owner', 403);
    ${orgScoped ? 'await assertMember(row.organizationId, authorId);' : ''}
    return repo.update(id, input);
  },
  remove: async (authorId: string, id: string) => {
    const row = await repo.findById(id);
    if (!row) throw new AppError('NOT_FOUND', '${pascal} not found', 404);
    if (row.authorId !== authorId) throw new AppError('FORBIDDEN', 'Not owner', 403);
    ${orgScoped ? 'await assertMember(row.organizationId, authorId);' : ''}
    await repo.remove(id);
    return { id };
  },`
      : ''
  }
};
};

export type ${pascal}Service = ReturnType<typeof create${pascal}Service>;
`;

  const toDtoBody = [
    '  id: row.id,',
    ...fields.map((f) => `  ${f.name}: row.${f.name},`),
    '  authorId: row.authorId,',
    ...(orgScoped ? ['  organizationId: row.organizationId,'] : []),
    '  createdAt: row.createdAt.toISOString(),',
    '  updatedAt: row.updatedAt.toISOString(),',
  ].join('\n');

  const createRowAssign = [
    '        id: randomUUID(),',
    ...fields.map((f) => `        ${f.name}: input.${f.name},`),
    '        authorId,',
    ...(orgScoped ? ['        organizationId: input.organizationId,'] : []),
    '        createdAt: now,',
    '        updatedAt: now,',
  ].join('\n');

  const updateRowPatch = fields
    .map((f) => `      if (input.${f.name} !== undefined) existing.${f.name} = input.${f.name};`)
    .join('\n');

  const memoryRepoTs = `import { randomUUID } from 'node:crypto';
import { parsePageQuery, slicePage } from '@ysk-kit/application';
import type { ${pascal}Dto } from '@ysk-kit/contracts';
import { AppError } from '@ysk-kit/domain-kernel';
import type { I${pascal}Repository, ${pascal}Record } from '../domain/${kebab}-repository';

const toDto = (row: ${pascal}Record): ${pascal}Dto => ({
${toDtoBody}
});

export const createMemory${pascal}Repository = (): I${pascal}Repository => {
  const rows: ${pascal}Record[] = [];
  return {
    async create(authorId, input) {
      const now = new Date();
      const record: ${pascal}Record = {
${createRowAssign}
      };
      rows.unshift(record);
      return toDto(record);
    },
    async listForAuthor(authorId, query) {
      const { cursor, limit } = parsePageQuery(query);
      const mine = rows.filter(
        (r) =>
          r.authorId === authorId${
            orgScoped
              ? ' && (!query.organizationId || r.organizationId === query.organizationId)'
              : ''
          },
      );
      const start = cursor ? mine.findIndex((r) => r.id === cursor) + 1 : 0;
      return slicePage(mine.slice(start, start + limit + 1).map(toDto), limit);
    },${
      crud
        ? `
    async findById(id) {
      const found = rows.find((r) => r.id === id);
      return found ? toDto(found) : null;
    },
    async update(id, input) {
      const existing = rows.find((r) => r.id === id);
      if (!existing) throw new AppError('NOT_FOUND', '${pascal} not found', 404);
${updateRowPatch}
      existing.updatedAt = new Date();
      return toDto(existing);
    },
    async remove(id) {
      const idx = rows.findIndex((r) => r.id === id);
      if (idx >= 0) rows.splice(idx, 1);
    },`
        : ''
    }
  };
};
`;

  const prismaCreateData = [
    ...fields.map((f) => `          ${f.name}: input.${f.name},`),
    '          authorId,',
    ...(orgScoped ? ['          organizationId: input.organizationId,'] : []),
  ].join('\n');

  const prismaUpdateData = fields
    .map(
      (f) => `          ...(input.${f.name} !== undefined ? { ${f.name}: input.${f.name} } : {}),`,
    )
    .join('\n');

  const prismaRepoTs = `import { parsePageQuery, slicePage } from '@ysk-kit/application';
import type { ${pascal}Dto } from '@ysk-kit/contracts';
import type { PrismaClient } from '../../../infra/create-prisma';
import type { I${pascal}Repository, ${pascal}Record } from '../domain/${kebab}-repository';

const toDto = (row: ${pascal}Record): ${pascal}Dto => ({
${toDtoBody}
});

// Generated before prisma migrate; cast keeps typecheck green until the model exists in client.
type ModelDelegate = {
  create(args: { data: Record<string, unknown> }): Promise<${pascal}Record>;
  findMany(args: Record<string, unknown>): Promise<${pascal}Record[]>;
  findUnique(args: { where: { id: string } }): Promise<${pascal}Record | null>;
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<${pascal}Record>;
  delete(args: { where: { id: string } }): Promise<${pascal}Record>;
};

export const createPrisma${pascal}Repository = (prisma: PrismaClient): I${pascal}Repository => {
  const table = () => (prisma as unknown as Record<string, ModelDelegate>).${camel} as ModelDelegate;
  return {
    async create(authorId, input) {
      const row = await table().create({
        data: {
${prismaCreateData}
        },
      });
      return toDto(row);
    },
    async listForAuthor(authorId, query) {
      const { cursor, limit } = parsePageQuery(query);
      const rows = await table().findMany({
        where: {
          authorId,
          ${orgScoped ? '...(query.organizationId ? { organizationId: query.organizationId } : {}),' : ''}
        },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });
      return slicePage(rows.map(toDto), limit);
    },${
      crud
        ? `
    async findById(id) {
      const row = await table().findUnique({ where: { id } });
      return row ? toDto(row) : null;
    },
    async update(id, input) {
      const row = await table().update({
        where: { id },
        data: {
${prismaUpdateData}
        },
      });
      return toDto(row);
    },
    async remove(id) {
      await table().delete({ where: { id } });
    },`
        : ''
    }
  };
};
`;

  const routerTs = `import { type HttpHandler, mountContract } from '@ysk-kit/api-express';
import {
  appContract,
  type Create${pascal}Command,
  type List${pascal}Query,
  ${crud ? `type Update${pascal}Command,` : ''}
} from '@ysk-kit/contracts';
import { AppError } from '@ysk-kit/domain-kernel';
import type { Express } from 'express';
import type { ${pascal}Service } from '../application/${kebab}-service';

export const ${camel}Handlers = (service: ${pascal}Service): Record<string, HttpHandler> => ({
  list: {
    auth: 'required',
    handle: async ({ query, auth }) => {
      if (!auth) throw new AppError('UNAUTHENTICATED');
      return {
        status: 200,
        body: { ok: true, data: await service.list(auth.sub, query as List${pascal}Query) },
      };
    },
  },
  create: {
    auth: 'required',
    handle: async ({ body, auth }) => {
      if (!auth) throw new AppError('UNAUTHENTICATED');
      return {
        status: 201,
        body: { ok: true, data: await service.create(auth.sub, body as Create${pascal}Command) },
      };
    },
  },${
    crud
      ? `
  get: {
    auth: 'required',
    handle: async ({ params, auth }) => {
      if (!auth) throw new AppError('UNAUTHENTICATED');
      const id = (params as { id: string }).id;
      return {
        status: 200,
        body: { ok: true, data: await service.get(auth.sub, id) },
      };
    },
  },
  update: {
    auth: 'required',
    handle: async ({ params, body, auth }) => {
      if (!auth) throw new AppError('UNAUTHENTICATED');
      const id = (params as { id: string }).id;
      return {
        status: 200,
        body: { ok: true, data: await service.update(auth.sub, id, body as Update${pascal}Command) },
      };
    },
  },
  remove: {
    auth: 'required',
    handle: async ({ params, auth }) => {
      if (!auth) throw new AppError('UNAUTHENTICATED');
      const id = (params as { id: string }).id;
      return {
        status: 200,
        body: { ok: true, data: await service.remove(auth.sub, id) },
      };
    },
  },`
      : ''
  }
});

export const register${pascal}Routes = (app: Express, service: ${pascal}Service): void => {
  mountContract(app, appContract.${camel}, ${camel}Handlers(service));
};
`;

  const sdkTs = `import type {
  Create${pascal}Command,
  List${pascal}Query,
  Paginated${pascal},
  ${crud ? `Update${pascal}Command,\n  ` : ''}${pascal}Dto,
} from '@ysk-kit/contracts';
import type { HttpClient } from '../http.js';

const toQuery = (query?: List${pascal}Query): string => {
  const params = new URLSearchParams();
  if (query?.cursor) params.set('cursor', query.cursor);
  if (query?.limit) params.set('limit', String(query.limit));
  ${orgScoped ? "if (query?.organizationId) params.set('organizationId', query.organizationId);\n  " : ''}const encoded = params.toString();
  return encoded.length > 0 ? \`?\${encoded}\` : '';
};

export const ${camel}Resource = (http: HttpClient) => ({
  list: (query?: List${pascal}Query) =>
    http.request<Paginated${pascal}>(\`/v1/${kebab}\${toQuery(query)}\`),
  create: (body: Create${pascal}Command) =>
    http.request<${pascal}Dto>('/v1/${kebab}', { method: 'POST', body: JSON.stringify(body) }),${
      crud
        ? `
  get: (id: string) =>
    http.request<${pascal}Dto>(\`/v1/${kebab}/\${encodeURIComponent(id)}\`),
  update: (id: string, body: Update${pascal}Command) =>
    http.request<${pascal}Dto>(\`/v1/${kebab}/\${encodeURIComponent(id)}\`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  remove: (id: string) =>
    http.request<{ id: string }>(\`/v1/${kebab}/\${encodeURIComponent(id)}\`, {
      method: 'DELETE',
    }),`
        : ''
    }
});
`;

  const webHooksTs = `import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Create${pascal}Command,
  List${pascal}Query,
  Paginated${pascal},
  ${crud ? `Update${pascal}Command,\n  ` : ''}${pascal}Dto,
} from '@ysk-kit/contracts';

export const ${camel}QueryKey = ['${kebab}'] as const;

export type ${pascal}ClientResource = {
  list: (query?: List${pascal}Query) => Promise<Paginated${pascal}>;
  create: (body: Create${pascal}Command) => Promise<${pascal}Dto>;${
    crud
      ? `
  get: (id: string) => Promise<${pascal}Dto>;
  update: (id: string, body: Update${pascal}Command) => Promise<${pascal}Dto>;
  remove: (id: string) => Promise<{ id: string }>;`
      : ''
  }
};

export const create${pascal}Hooks = (resource: ${pascal}ClientResource) => ({
  useList: (query?: List${pascal}Query) =>
    useQuery({
      queryKey: [...${camel}QueryKey, query],
      queryFn: () => resource.list(query),
    }),
  useCreate: () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (body: Create${pascal}Command) => resource.create(body),
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: ${camel}QueryKey });
      },
    });
  },${
    crud
      ? `
  useGet: (id: string) =>
    useQuery({
      queryKey: [...${camel}QueryKey, id],
      queryFn: () => resource.get(id),
      enabled: Boolean(id),
    }),
  useUpdate: () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (args: { id: string; body: Update${pascal}Command }) =>
        resource.update(args.id, args.body),
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: ${camel}QueryKey });
      },
    });
  },
  useRemove: () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => resource.remove(id),
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: ${camel}QueryKey });
      },
    });
  },`
      : ''
  }
});
`;

  const prismaEnums = fields
    .filter((f) => f.kind === 'enum' && f.enumConstName && f.enumValues)
    .map(
      (f) =>
        `enum ${f.enumConstName} {\n${(f.enumValues ?? []).map((v) => `  ${v}`).join('\n')}\n}\n`,
    )
    .join('\n');

  const prismaModel = `${prismaEnums}model ${pascal} {
  id             String   @id @default(uuid())
${fields.map((f) => `  ${f.name.padEnd(14)} ${prismaTypeFor(f)}`).join('\n')}
  authorId       String
${orgScoped ? '  organizationId String\n' : ''}  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
${orgScoped ? '\n  @@index([organizationId])' : ''}
  @@index([authorId])
}
`;

  const sampleCreateFields = [
    ...(orgScoped ? ["      organizationId: '00000000-0000-0000-0000-000000000099',"] : []),
    ...fields.map((f) => `      ${f.name}: ${defaultTestValue(f)},`),
  ].join('\n');

  const firstField = fields[0] ?? { name: 'title', kind: 'string' as const };
  const updateSample =
    firstField.kind === 'int'
      ? `{ ${firstField.name}: 99 }`
      : firstField.kind === 'number'
        ? `{ ${firstField.name}: 99.5 }`
        : firstField.kind === 'boolean'
          ? `{ ${firstField.name}: false }`
          : firstField.kind === 'enum'
            ? `{ ${firstField.name}: '${firstField.enumValues?.[firstField.enumValues.length - 1] ?? 'OPEN'}' }`
            : `{ ${firstField.name}: 'updated-value' }`;

  const serviceTestTs = `import { describe, expect, it } from 'vitest';
import { create${pascal}Service } from '../application/${kebab}-service';
import { createMemory${pascal}Repository } from './memory-${kebab}-repository';

const AUTHOR_A = '00000000-0000-0000-0000-000000000001';
const AUTHOR_B = '00000000-0000-0000-0000-000000000002';
${
  orgScoped
    ? `const allow = { isMember: async () => true };
const deny = { isMember: async () => false };
`
    : ''
}
describe('${pascal}Service', () => {
  it('creates and lists rows isolated by author${orgScoped ? ' and organization' : ''}', async () => {
    const service = create${pascal}Service(createMemory${pascal}Repository()${orgScoped ? ', allow' : ''});
    const created = await service.create(AUTHOR_A, {
${sampleCreateFields}
    });
    expect(created.id).toBeDefined();
    const mine = await service.list(AUTHOR_A, { limit: 20 });
    expect(mine.items).toHaveLength(1);
    const other = await service.list(AUTHOR_B, { limit: 20 });
    expect(other.items).toHaveLength(0);
  });${
    crud
      ? `

  it('supports get, update, delete, and blocks cross-author mutation', async () => {
    const service = create${pascal}Service(createMemory${pascal}Repository()${orgScoped ? ', allow' : ''});
    const created = await service.create(AUTHOR_A, {
${sampleCreateFields}
    });
    const fetched = await service.get(AUTHOR_A, created.id);
    expect(fetched.id).toBe(created.id);
    await expect(service.update(AUTHOR_B, created.id, ${updateSample})).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    const updated = await service.update(AUTHOR_A, created.id, ${updateSample});
    expect(updated.id).toBe(created.id);
    await service.remove(AUTHOR_A, created.id);
    await expect(service.get(AUTHOR_A, created.id)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });${
    orgScoped
      ? `

  it('forbids create when the actor is not an organization member', async () => {
    const service = create${pascal}Service(createMemory${pascal}Repository(), deny);
    await expect(
      service.create(AUTHOR_A, {
${sampleCreateFields}
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });`
      : ''
  }`
      : ''
  }
});
`;

  const displayField = fields.find((f) => f.kind === 'string')?.name ?? fields[0]?.name ?? 'id';

  const webPageTsx = `import { EmptyState, ErrorBanner, PageHeader, Spinner } from '@ysk-kit/ui';
import type { ${pascal}Dto } from '@ysk-kit/contracts';

export type ${pascal}PageProps = {
  items: ${pascal}Dto[];
  isLoading: boolean;
  errorMessage?: string;
};

export function ${pascal}Page({ items, isLoading, errorMessage }: ${pascal}PageProps) {
  return (
    <div className="space-y-4">
      <PageHeader title="${pascal}" />
      {errorMessage ? <ErrorBanner message={errorMessage} /> : null}
      {isLoading ? <Spinner /> : null}
      {!isLoading && items.length === 0 ? (
        <EmptyState title="No ${kebab} yet" description="Create your first ${kebab} entry." />
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
          {items.map((item) => (
            <li key={item.id} className="px-4 py-3 text-sm text-zinc-900">
              {String(item.${displayField})}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
`;

  return {
    dtoTs,
    apiTs,
    domainRepoTs,
    serviceTs,
    memoryRepoTs,
    prismaRepoTs,
    routerTs,
    sdkTs,
    webHooksTs,
    prismaModel,
    serviceTestTs,
    webPageTsx,
  };
};

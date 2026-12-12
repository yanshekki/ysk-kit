import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { generateRustContracts } from './generate-rust-contracts.js';
import type { ParsedField } from './module-crud-templates.js';

const toSnake = (kebab: string): string => kebab.replace(/-/g, '_');

const writeNew = (path: string, content: string, logs: string[]): void => {
  if (existsSync(path)) {
    logs.push(`exists ${path}`);
    return;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content.endsWith('\n') ? content : `${content}\n`);
  logs.push(`created ${path}`);
};

const patchMarker = (path: string, marker: string, insertion: string, logs: string[]): void => {
  if (!existsSync(path)) return;
  const src = readFileSync(path, 'utf8');
  if (src.includes(insertion.trim())) return;
  if (!src.includes(marker)) return;
  writeFileSync(path, src.replace(marker, `${insertion}\n${marker}`));
  logs.push(`patched ${path}`);
};

const rustFieldType = (f: ParsedField): string => {
  if (f.kind === 'int') return 'i64';
  if (f.kind === 'number') return 'f64';
  if (f.kind === 'boolean') return 'bool';
  if (f.kind === 'enum' && f.enumConstName) return `ysk_contracts::generated::${f.enumConstName}`;
  return 'String';
};

const sqlColType = (f: ParsedField, db: string): string => {
  if (f.kind === 'int') return db === 'sqlite' ? 'INTEGER NOT NULL' : 'BIGINT NOT NULL';
  if (f.kind === 'number') return 'DOUBLE PRECISION NOT NULL';
  if (f.kind === 'boolean') return 'BOOLEAN NOT NULL DEFAULT FALSE';
  return db === 'sqlite' ? 'TEXT NOT NULL' : 'VARCHAR(255) NOT NULL';
};

export const addRustBackendModule = (
  root: string,
  opts: {
    kebab: string;
    pascal: string;
    crud: boolean;
    orgScoped: boolean;
    sqlx: boolean;
    db: string;
    fields: ParsedField[];
  },
  logs: string[],
): void => {
  const { kebab, pascal, crud, orgScoped, sqlx, db, fields } = opts;
  const snake = toSnake(kebab);

  // 1. Sync contracts -> crates/contracts/src/generated.rs
  const generatedPath = generateRustContracts(root);
  logs.push(`synced ${generatedPath}`);

  // 2. Domain crate slice
  const recordFields = [
    '    pub id: String,',
    ...fields.map((f) => `    pub ${toSnake(f.name)}: ${rustFieldType(f)},`),
    '    pub author_id: String,',
    ...(orgScoped ? ['    pub organization_id: String,'] : []),
    '    pub created_at: String,',
    '    pub updated_at: String,',
  ].join('\n');

  const toDtoFields = [
    '            id: self.id.clone(),',
    ...fields.map((f) =>
      f.kind === 'string'
        ? `            ${toSnake(f.name)}: self.${toSnake(f.name)}.clone(),`
        : `            ${toSnake(f.name)}: self.${toSnake(f.name)},`,
    ),
    '            author_id: self.author_id.clone(),',
    ...(orgScoped ? ['            organization_id: self.organization_id.clone(),'] : []),
    '            created_at: self.created_at.clone(),',
    '            updated_at: self.updated_at.clone(),',
  ].join('\n');

  const domainRs = `use ysk_contracts::generated::{Create${pascal}Command, ${crud ? `Update${pascal}Command, ` : ''}${pascal}Dto};
use ysk_contracts::{PageQuery, Paginated};
use crate::AppError;

#[derive(Debug, Clone)]
pub struct ${pascal}Record {
${recordFields}
}

impl ${pascal}Record {
    pub fn to_dto(&self) -> ${pascal}Dto {
        ${pascal}Dto {
${toDtoFields}
        }
    }
}

pub trait ${pascal}Repository: Send + Sync {
    async fn create(&self, author_id: &str, cmd: Create${pascal}Command) -> Result<${pascal}Dto, AppError>;
    async fn list_for_author(&self, author_id: &str, query: &PageQuery) -> Result<Paginated<${pascal}Dto>, AppError>;${
      orgScoped
        ? `
    async fn is_org_member(&self, organization_id: &str, user_id: &str) -> Result<bool, AppError>;`
        : ''
    }${
      crud
        ? `
    async fn find_by_id(&self, id: &str) -> Result<Option<${pascal}Dto>, AppError>;
    async fn update(&self, id: &str, cmd: Update${pascal}Command) -> Result<${pascal}Dto, AppError>;
    async fn remove(&self, id: &str) -> Result<(), AppError>;`
        : ''
    }
}
`;

  writeNew(join(root, `crates/domain/src/${snake}.rs`), domainRs, logs);
  patchMarker(
    join(root, 'crates/domain/src/lib.rs'),
    '// ysk-kit:rust-domain-mods',
    `pub mod ${snake};`,
    logs,
  );

  // 3. Application crate slice
  const appRs = `use std::sync::Arc;
use ysk_contracts::generated::{Create${pascal}Command, ${crud ? `Update${pascal}Command, ` : ''}${pascal}Dto};
use ysk_contracts::{PageQuery, Paginated};
use ysk_domain::${snake}::${pascal}Repository;
use ysk_domain::AppError;

pub struct ${pascal}Service<R> {
    repo: Arc<R>,
}

impl<R> Clone for ${pascal}Service<R> {
    fn clone(&self) -> Self {
        Self { repo: Arc::clone(&self.repo) }
    }
}

impl<R: ${pascal}Repository> ${pascal}Service<R> {
    pub fn new(repo: Arc<R>) -> Self {
        Self { repo }
    }

    pub async fn list(&self, author_id: &str, query: PageQuery) -> Result<Paginated<${pascal}Dto>, AppError> {
        self.repo.list_for_author(author_id, &query).await
    }

    pub async fn create(&self, author_id: &str, cmd: Create${pascal}Command) -> Result<${pascal}Dto, AppError> {
        ${
          orgScoped
            ? `if !self.repo.is_org_member(&cmd.organization_id, author_id).await? {
            return Err(AppError::forbidden("Not a member of this organization"));
        }
        `
            : ''
        }self.repo.create(author_id, cmd).await
    }${
      crud
        ? `

    pub async fn get(&self, author_id: &str, id: &str) -> Result<${pascal}Dto, AppError> {
        let row = self.repo.find_by_id(id).await?.ok_or_else(|| AppError::not_found("${pascal} not found"))?;
        if row.author_id != author_id {
            return Err(AppError::not_found("${pascal} not found"));
        }
        Ok(row)
    }

    pub async fn update(&self, author_id: &str, id: &str, cmd: Update${pascal}Command) -> Result<${pascal}Dto, AppError> {
        let row = self.repo.find_by_id(id).await?.ok_or_else(|| AppError::not_found("${pascal} not found"))?;
        if row.author_id != author_id {
            return Err(AppError::forbidden("Not owner"));
        }
        self.repo.update(id, cmd).await
    }

    pub async fn remove(&self, author_id: &str, id: &str) -> Result<String, AppError> {
        let row = self.repo.find_by_id(id).await?.ok_or_else(|| AppError::not_found("${pascal} not found"))?;
        if row.author_id != author_id {
            return Err(AppError::forbidden("Not owner"));
        }
        self.repo.remove(id).await?;
        Ok(id.to_string())
    }`
        : ''
    }
}
`;

  writeNew(join(root, `crates/application/src/${snake}.rs`), appRs, logs);
  patchMarker(
    join(root, 'crates/application/src/lib.rs'),
    '// ysk-kit:rust-application-mods',
    `pub mod ${snake};`,
    logs,
  );

  // 4. Infra in-memory adapter
  const assignCreate = [
    '            id: uuid::Uuid::new_v4().to_string(),',
    ...fields.map((f) => `            ${toSnake(f.name)}: cmd.${toSnake(f.name)},`),
    '            author_id: author_id.to_string(),',
    ...(orgScoped ? ['            organization_id: cmd.organization_id,'] : []),
    '            created_at: now.clone(),',
    '            updated_at: now,',
  ].join('\n');

  const patchUpdate = fields
    .map(
      (f) =>
        `        if let Some(val) = cmd.${toSnake(f.name)} {\n            existing.${toSnake(f.name)} = val;\n        }`,
    )
    .join('\n');

  const infraRs = `use std::sync::RwLock;
use ysk_contracts::generated::{Create${pascal}Command, ${crud ? `Update${pascal}Command, ` : ''}${pascal}Dto};
use ysk_contracts::{PageQuery, Paginated};
use ysk_domain::${snake}::{${pascal}Record, ${pascal}Repository};
use ysk_domain::AppError;

#[derive(Default)]
pub struct Memory${pascal}Repository {
    rows: RwLock<Vec<${pascal}Record>>,
}

impl Memory${pascal}Repository {
    pub fn new() -> Self {
        Self { rows: RwLock::new(Vec::new()) }
    }
}

impl ${pascal}Repository for Memory${pascal}Repository {
    async fn create(&self, author_id: &str, cmd: Create${pascal}Command) -> Result<${pascal}Dto, AppError> {
        let now = "2026-12-05T00:00:00.000Z".to_string();
        let rec = ${pascal}Record {
${assignCreate}
        };
        let dto = rec.to_dto();
        let mut guard = self.rows.write().map_err(|_| AppError::internal("Lock poisoned"))?;
        guard.insert(0, rec);
        Ok(dto)
    }

    async fn list_for_author(&self, author_id: &str, query: &PageQuery) -> Result<Paginated<${pascal}Dto>, AppError> {
        let guard = self.rows.read().map_err(|_| AppError::internal("Lock poisoned"))?;
        let limit = query.limit.unwrap_or(20).clamp(1, 100);
        let items: Vec<${pascal}Dto> = guard
            .iter()
            .filter(|r| r.author_id == author_id)
            .take(limit)
            .map(${pascal}Record::to_dto)
            .collect();
        Ok(Paginated { items, next_cursor: None })
    }${
      orgScoped
        ? `

    async fn is_org_member(&self, organization_id: &str, user_id: &str) -> Result<bool, AppError> {
        let guard = self.rows.read().map_err(|_| AppError::internal("Lock poisoned"))?;
        if guard.iter().any(|r| r.organization_id == organization_id && r.author_id == user_id) {
            return Ok(true);
        }
        Ok(!guard.iter().any(|r| r.organization_id == organization_id))
    }`
        : ''
    }${
      crud
        ? `

    async fn find_by_id(&self, id: &str) -> Result<Option<${pascal}Dto>, AppError> {
        let guard = self.rows.read().map_err(|_| AppError::internal("Lock poisoned"))?;
        Ok(guard.iter().find(|r| r.id == id).map(${pascal}Record::to_dto))
    }

    async fn update(&self, id: &str, cmd: Update${pascal}Command) -> Result<${pascal}Dto, AppError> {
        let mut guard = self.rows.write().map_err(|_| AppError::internal("Lock poisoned"))?;
        let existing = guard
            .iter_mut()
            .find(|r| r.id == id)
            .ok_or_else(|| AppError::not_found("${pascal} not found"))?;
${patchUpdate}
        Ok(existing.to_dto())
    }

    async fn remove(&self, id: &str) -> Result<(), AppError> {
        let mut guard = self.rows.write().map_err(|_| AppError::internal("Lock poisoned"))?;
        guard.retain(|r| r.id != id);
        Ok(())
    }`
        : ''
    }
}
`;

  writeNew(join(root, `crates/infra/src/memory_${snake}.rs`), infraRs, logs);
  patchMarker(
    join(root, 'crates/infra/src/lib.rs'),
    '// ysk-kit:rust-infra-mods',
    `pub mod memory_${snake};`,
    logs,
  );

  // 5. Axum HTTP Handlers + in-memory test
  const apiModRs = `use axum::extract::{${crud ? 'Path, ' : ''}Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::IntoResponse;
use axum::routing::get;
use axum::{Json, Router};
use ysk_contracts::generated::{Create${pascal}Command${crud ? `, Update${pascal}Command` : ''}};
use ysk_contracts::{ApiOk, PageQuery};

use crate::{req_id_from, AppState, EnvelopeError};

fn bearer(headers: &HeaderMap) -> Option<&str> {
    headers.get("authorization").and_then(|v| v.to_str().ok())
}

async fn list_${snake}(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<PageQuery>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let claims = state
        .auth_service
        .verify_bearer(bearer(&headers))
        .map_err(|err| EnvelopeError { err, request_id: request_id.clone() })?;
    let page = state
        .${snake}_service
        .list(&claims.sub, query)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::OK, Json(ApiOk::new(page))))
}

async fn create_${snake}(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(cmd): Json<Create${pascal}Command>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let claims = state
        .auth_service
        .verify_bearer(bearer(&headers))
        .map_err(|err| EnvelopeError { err, request_id: request_id.clone() })?;
    let dto = state
        .${snake}_service
        .create(&claims.sub, cmd)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::CREATED, Json(ApiOk::new(dto))))
}
${
  crud
    ? `
async fn get_${snake}(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let claims = state
        .auth_service
        .verify_bearer(bearer(&headers))
        .map_err(|err| EnvelopeError { err, request_id: request_id.clone() })?;
    let dto = state
        .${snake}_service
        .get(&claims.sub, &id)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::OK, Json(ApiOk::new(dto))))
}

async fn update_${snake}(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(cmd): Json<Update${pascal}Command>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let claims = state
        .auth_service
        .verify_bearer(bearer(&headers))
        .map_err(|err| EnvelopeError { err, request_id: request_id.clone() })?;
    let dto = state
        .${snake}_service
        .update(&claims.sub, &id, cmd)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::OK, Json(ApiOk::new(dto))))
}

async fn remove_${snake}(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let claims = state
        .auth_service
        .verify_bearer(bearer(&headers))
        .map_err(|err| EnvelopeError { err, request_id: request_id.clone() })?;
    let deleted = state
        .${snake}_service
        .remove(&claims.sub, &id)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::OK, Json(ApiOk::new(serde_json::json!({ "id": deleted })))))
}
`
    : ''
}
pub fn register(router: Router<AppState>) -> Router<AppState> {
    router.route("/v1/${kebab}", get(list_${snake}).post(create_${snake}))${
      crud
        ? `.route("/v1/${kebab}/{id}", get(get_${snake}).patch(update_${snake}).delete(remove_${snake}))`
        : ''
    }
}
`;

  writeNew(join(root, `crates/api/src/modules/${snake}.rs`), apiModRs, logs);
  patchMarker(
    join(root, 'crates/api/src/modules/mod.rs'),
    '// ysk-kit:rust-api-mods',
    `pub mod ${snake};`,
    logs,
  );
  patchMarker(
    join(root, 'crates/api/src/lib.rs'),
    '// ysk-kit:rust-state-fields',
    `    pub ${snake}_service: ysk_application::${snake}::${pascal}Service<ysk_infra::memory_${snake}::Memory${pascal}Repository>,`,
    logs,
  );
  patchMarker(
    join(root, 'crates/api/src/lib.rs'),
    '// ysk-kit:rust-state-init',
    `            ${snake}_service: ysk_application::${snake}::${pascal}Service::new(Arc::new(ysk_infra::memory_${snake}::Memory${pascal}Repository::new())),`,
    logs,
  );
  patchMarker(
    join(root, 'crates/api/src/lib.rs'),
    '// ysk-kit:rust-routes',
    `    let router = crate::modules::${snake}::register(router);`,
    logs,
  );

  // 6. SQLx migration if requested
  if (sqlx) {
    const cols = [
      '  id VARCHAR(36) PRIMARY KEY NOT NULL',
      ...fields.map((f) => `  ${toSnake(f.name)} ${sqlColType(f, db)}`),
      '  author_id VARCHAR(36) NOT NULL',
      ...(orgScoped ? ['  organization_id VARCHAR(36) NOT NULL'] : []),
      '  created_at VARCHAR(64) NOT NULL',
      '  updated_at VARCHAR(64) NOT NULL',
    ].join(',\n');
    const sql = `CREATE TABLE IF NOT EXISTS ${snake} (\n${cols}\n);\n`;
    writeNew(join(root, `crates/infra/migrations/${db}/0002_${snake}.sql`), sql, logs);
  }
};

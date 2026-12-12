pub mod modules;

use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::sync::Arc;

use axum::extract::{Path, Query, State};
use axum::http::{HeaderMap, HeaderValue, Method, StatusCode};
use axum::response::{Html, IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use tower_http::cors::{AllowOrigin, Any, CorsLayer};
use ysk_application::{AuthService, UserService};
use ysk_contracts::{
    ApiErr, ApiOk, CreateUserCommand, HealthData, LoginPasswordCommand, PageQuery, ReadyData,
    RegisterCommand, UserRole, UserStatus,
};
use ysk_domain::{AppError, PasswordPort, UserRecord};
use ysk_infra::{
    Argon2PasswordAdapter, HmacJwtAdapter, MemoryJobQueue, MemoryUserRepository,
};

pub type DefaultAuthService =
    AuthService<MemoryUserRepository, Argon2PasswordAdapter, HmacJwtAdapter, MemoryJobQueue>;
pub type DefaultUserService = UserService<MemoryUserRepository>;

#[derive(Clone)]
pub struct AppState {
    pub auth_service: DefaultAuthService,
    pub user_service: DefaultUserService,
    // ysk-kit:rust-state-fields
}

pub fn listen_addr(port: u16, node_env: &str, api_host: Option<&str>) -> SocketAddr {
    let default = if node_env == "production" {
        Ipv4Addr::LOCALHOST
    } else {
        Ipv4Addr::UNSPECIFIED
    };
    let ip = api_host
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .and_then(|value| value.parse::<IpAddr>().ok())
        .unwrap_or(IpAddr::V4(default));
    SocketAddr::new(ip, port)
}

pub fn assert_production_jwt(secret: &str, node_env: &str) -> Result<(), AppError> {
    if node_env == "production"
        && (secret.len() < 32 || secret == "change-me-in-dev-only")
    {
        return Err(AppError::internal(
            "production JWT_SECRET must be at least 32 characters and must not be a development default",
        ));
    }
    Ok(())
}

fn cors_layer() -> CorsLayer {
    let mut origins: Vec<HeaderValue> = Vec::new();
    for key in ["WEB_PUBLIC_URL", "ADMIN_PUBLIC_URL"] {
        if let Ok(url) = std::env::var(key) {
            let trimmed = url.trim();
            if let Ok(value) = HeaderValue::from_str(trimmed) {
                origins.push(value);
            }
        }
    }
    if origins.is_empty() {
        origins.push(HeaderValue::from_static("http://localhost:5173"));
        origins.push(HeaderValue::from_static("http://localhost:5174"));
    }
    CorsLayer::new()
        .allow_origin(AllowOrigin::list(origins))
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers(Any)
}

impl AppState {
    pub fn in_memory(jwt_secret: &str) -> Result<Self, AppError> {
        Self::in_memory_with_opts(jwt_secret, true)
    }

    pub fn in_memory_with_opts(jwt_secret: &str, seed_admin: bool) -> Result<Self, AppError> {
        let passwords = Arc::new(Argon2PasswordAdapter);
        let seed = if seed_admin {
            let admin_hash = passwords.hash("ysk-admin-dev")?;
            vec![UserRecord {
                id: "00000000-0000-0000-0000-000000000001".to_string(),
                email: Some("admin@ysk.hk".to_string()),
                phone: None,
                display_name: "Admin".to_string(),
                role: UserRole::ADMIN,
                status: UserStatus::ACTIVE,
                password_hash: Some(admin_hash),
                created_at: "2026-12-05T00:00:00.000Z".to_string(),
            }]
        } else {
            Vec::new()
        };
        let users = Arc::new(MemoryUserRepository::with_seed(seed));
        let tokens = Arc::new(HmacJwtAdapter::new(jwt_secret.as_bytes().to_vec(), 900));
        let jobs = Arc::new(MemoryJobQueue::new());
        Ok(Self {
            auth_service: AuthService::new(
                Arc::clone(&users),
                passwords,
                tokens,
                jobs,
            ),
            user_service: UserService::new(users),
            // ysk-kit:rust-state-init
        })
    }
}

pub struct EnvelopeError {
    pub err: AppError,
    pub request_id: String,
}

impl IntoResponse for EnvelopeError {
    fn into_response(self) -> Response {
        let status = StatusCode::from_u16(self.err.status).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
        if status.is_server_error() {
            tracing::error!(
                requestId = %self.request_id,
                code = ?self.err.code,
                "internal api error: {}",
                self.err.message
            );
        }
        let body = ApiErr::new(self.err.code, self.err.message, Some(self.request_id));
        (status, Json(body)).into_response()
    }
}

pub fn req_id_from(headers: &HeaderMap) -> String {
    headers
        .get("x-request-id")
        .and_then(|v| v.to_str().ok())
        .map(ToOwned::to_owned)
        .unwrap_or_else(|| uuid::Uuid::new_v4().to_string())
}

fn auth_header(headers: &HeaderMap) -> Option<&str> {
    headers.get("authorization").and_then(|v| v.to_str().ok())
}

async fn get_health() -> impl IntoResponse {
    (StatusCode::OK, Json(ApiOk::new(HealthData { status: "ok".to_string() })))
}

async fn get_ready() -> impl IntoResponse {
    (StatusCode::OK, Json(ApiOk::new(ReadyData { status: "ready".to_string() })))
}

async fn get_docs() -> Html<&'static str> {
    Html(
        "<!doctype html><html><head><meta charset=\"utf-8\" /><title>YSK Kit Rust API</title></head><body><script id=\"api-reference\" data-url=\"/openapi.json\"></script><script src=\"https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.32.10\"></script></body></html>",
    )
}

async fn get_openapi() -> impl IntoResponse {
    let doc = serde_json::json!({
        "openapi": "3.1.0",
        "info": { "title": "YSK Kit Rust API", "version": "1.7.0" },
        "paths": {
            "/health": { "get": { "operationId": "health.get" } },
            "/ready": { "get": { "operationId": "health.ready" } },
            "/v1/auth/register": { "post": { "operationId": "auth.register" } },
            "/v1/auth/login": { "post": { "operationId": "auth.login" } },
            "/v1/me": { "get": { "operationId": "auth.me" } },
            "/v1/users": { "get": { "operationId": "users.list" }, "post": { "operationId": "users.create" } }
        }
    });
    (StatusCode::OK, Json(doc))
}

async fn get_metrics(headers: HeaderMap) -> impl IntoResponse {
    let node_env = std::env::var("NODE_ENV").unwrap_or_else(|_| "development".to_string());
    if node_env == "production" {
        let expected = std::env::var("METRICS_TOKEN").ok();
        let provided = headers
            .get("authorization")
            .and_then(|v| v.to_str().ok())
            .map(ToOwned::to_owned);
        match (expected, provided) {
            (Some(token), Some(header)) if header == format!("Bearer {token}") => {}
            _ => {
                return (StatusCode::UNAUTHORIZED, "unauthorized").into_response();
            }
        }
    }
    (StatusCode::OK, "# TYPE ysk_http_up gauge\nysk_http_up 1\n").into_response()
}

async fn post_register(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(cmd): Json<RegisterCommand>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let pair = state
        .auth_service
        .register(cmd)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::CREATED, Json(ApiOk::new(pair))))
}

async fn post_login(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(cmd): Json<LoginPasswordCommand>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let pair = state
        .auth_service
        .login(cmd)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::OK, Json(ApiOk::new(pair))))
}

async fn get_me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let claims = state
        .auth_service
        .verify_bearer(auth_header(&headers))
        .map_err(|err| EnvelopeError { err, request_id: request_id.clone() })?;
    let me = state
        .auth_service
        .me(&claims)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::OK, Json(ApiOk::new(me))))
}

async fn get_users(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<PageQuery>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let claims = state
        .auth_service
        .verify_bearer(auth_header(&headers))
        .map_err(|err| EnvelopeError { err, request_id: request_id.clone() })?;
    if claims.role != UserRole::ADMIN && claims.role != UserRole::OPS {
        return Err(EnvelopeError {
            err: AppError::forbidden("Insufficient permissions to list users"),
            request_id,
        });
    }
    let page = state
        .user_service
        .list(query)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::OK, Json(ApiOk::new(page))))
}

async fn post_users(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(cmd): Json<CreateUserCommand>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let claims = state
        .auth_service
        .verify_bearer(auth_header(&headers))
        .map_err(|err| EnvelopeError { err, request_id: request_id.clone() })?;
    let created = state
        .user_service
        .create(&claims, cmd)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::CREATED, Json(ApiOk::new(created))))
}

async fn post_suspend_user(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, EnvelopeError> {
    let request_id = req_id_from(&headers);
    let claims = state
        .auth_service
        .verify_bearer(auth_header(&headers))
        .map_err(|err| EnvelopeError { err, request_id: request_id.clone() })?;
    let suspended = state
        .user_service
        .suspend(&claims, &id)
        .await
        .map_err(|err| EnvelopeError { err, request_id })?;
    Ok((StatusCode::OK, Json(ApiOk::new(suspended))))
}

pub fn build_router(state: AppState) -> Router {
    let cors = cors_layer();
    let router = Router::new()
        .route("/health", get(get_health))
        .route("/ready", get(get_ready))
        .route("/docs", get(get_docs))
        .route("/openapi.json", get(get_openapi))
        .route("/metrics", get(get_metrics))
        .route("/v1/auth/register", post(post_register))
        .route("/v1/auth/login", post(post_login))
        .route("/v1/me", get(get_me))
        .route("/v1/users", get(get_users).post(post_users))
        .route("/v1/users/{id}/suspend", post(post_suspend_user));
    // ysk-kit:rust-routes
    router.layer(cors).with_state(state)
}

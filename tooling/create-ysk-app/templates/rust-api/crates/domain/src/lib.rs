#![allow(async_fn_in_trait)]

use serde::{Deserialize, Serialize};
use ysk_contracts::{ErrorCode, PageQuery, Paginated, UserDto, UserRole, UserStatus};

// ysk-kit:rust-domain-mods

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AppError {
    pub code: ErrorCode,
    pub message: String,
    pub status: u16,
}

impl AppError {
    pub fn validation(msg: impl Into<String>) -> Self {
        Self { code: ErrorCode::ValidationError, message: msg.into(), status: 422 }
    }
    pub fn unauthenticated(msg: impl Into<String>) -> Self {
        Self { code: ErrorCode::Unauthenticated, message: msg.into(), status: 401 }
    }
    pub fn forbidden(msg: impl Into<String>) -> Self {
        Self { code: ErrorCode::Forbidden, message: msg.into(), status: 403 }
    }
    pub fn not_found(msg: impl Into<String>) -> Self {
        Self { code: ErrorCode::NotFound, message: msg.into(), status: 404 }
    }
    pub fn conflict(msg: impl Into<String>) -> Self {
        Self { code: ErrorCode::Conflict, message: msg.into(), status: 409 }
    }
    pub fn internal(msg: impl Into<String>) -> Self {
        Self { code: ErrorCode::Internal, message: msg.into(), status: 500 }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AuthClaims {
    pub sub: String,
    pub role: UserRole,
    pub exp: u64,
}

#[derive(Debug, Clone)]
pub struct UserRecord {
    pub id: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub display_name: String,
    pub role: UserRole,
    pub status: UserStatus,
    pub password_hash: Option<String>,
    pub created_at: String,
}

impl UserRecord {
    pub fn to_dto(&self) -> UserDto {
        UserDto {
            id: self.id.clone(),
            email: self.email.clone(),
            phone: self.phone.clone(),
            display_name: self.display_name.clone(),
            role: self.role,
            status: self.status,
            created_at: self.created_at.clone(),
        }
    }
}

pub trait UserRepository: Send + Sync {
    async fn find_by_id(&self, id: &str) -> Result<Option<UserRecord>, AppError>;
    async fn find_by_email(&self, email: &str) -> Result<Option<UserRecord>, AppError>;
    async fn create(&self, record: UserRecord) -> Result<UserRecord, AppError>;
    async fn list(&self, query: &PageQuery) -> Result<Paginated<UserDto>, AppError>;
    async fn update_status(&self, id: &str, status: UserStatus) -> Result<UserRecord, AppError>;
}

pub trait PasswordPort: Send + Sync {
    fn hash(&self, plain: &str) -> Result<String, AppError>;
    fn verify(&self, plain: &str, hash: &str) -> Result<bool, AppError>;
}

pub trait TokenPort: Send + Sync {
    fn sign_access(&self, user_id: &str, role: UserRole) -> Result<(String, u64), AppError>;
    fn sign_refresh(&self, user_id: &str) -> Result<String, AppError>;
    fn verify_access(&self, token: &str) -> Result<AuthClaims, AppError>;
}

pub trait CryptoPort: Send + Sync {
    fn encrypt(&self, plaintext: &[u8]) -> Result<String, AppError>;
    fn decrypt(&self, blob: &str) -> Result<Vec<u8>, AppError>;
}

pub trait JobQueuePort: Send + Sync {
    async fn enqueue(&self, job_name: &str, payload_json: &str) -> Result<(), AppError>;
}

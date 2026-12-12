use std::sync::RwLock;
use std::time::{SystemTime, UNIX_EPOCH};

use aes_gcm::aead::{Aead, KeyInit};
use aes_gcm::{Aes256Gcm, Nonce};
use argon2::password_hash::rand_core::OsRng;
use argon2::password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString};
use argon2::Argon2;
use base64::engine::general_purpose::{STANDARD, URL_SAFE_NO_PAD};
use base64::Engine;
use hmac::{Hmac, Mac};
use sha2::Sha256;
use ysk_contracts::{PageQuery, Paginated, UserDto, UserRole, UserStatus};
use ysk_domain::{
    AppError, AuthClaims, CryptoPort, JobQueuePort, PasswordPort, TokenPort, UserRecord,
    UserRepository,
};

// ysk-kit:rust-infra-mods

type HmacSha256 = Hmac<Sha256>;

#[derive(Default)]
pub struct MemoryUserRepository {
    rows: RwLock<Vec<UserRecord>>,
}

impl MemoryUserRepository {
    pub fn new() -> Self {
        Self { rows: RwLock::new(Vec::new()) }
    }

    pub fn with_seed(seed: Vec<UserRecord>) -> Self {
        Self { rows: RwLock::new(seed) }
    }
}

impl UserRepository for MemoryUserRepository {
    async fn find_by_id(&self, id: &str) -> Result<Option<UserRecord>, AppError> {
        let guard = self.rows.read().map_err(|_| AppError::internal("Lock poisoned"))?;
        Ok(guard.iter().find(|u| u.id == id).cloned())
    }

    async fn find_by_email(&self, email: &str) -> Result<Option<UserRecord>, AppError> {
        let guard = self.rows.read().map_err(|_| AppError::internal("Lock poisoned"))?;
        Ok(guard.iter().find(|u| u.email.as_deref() == Some(email)).cloned())
    }

    async fn create(&self, record: UserRecord) -> Result<UserRecord, AppError> {
        let mut guard = self.rows.write().map_err(|_| AppError::internal("Lock poisoned"))?;
        guard.insert(0, record.clone());
        Ok(record)
    }

    async fn list(&self, query: &PageQuery) -> Result<Paginated<UserDto>, AppError> {
        let guard = self.rows.read().map_err(|_| AppError::internal("Lock poisoned"))?;
        let limit = query.limit.unwrap_or(20).clamp(1, 100);
        let start = match query.cursor.as_deref() {
            Some(cursor) => guard
                .iter()
                .position(|r| r.id == cursor)
                .map(|idx| idx + 1)
                .unwrap_or(0),
            None => 0,
        };
        let slice: Vec<UserDto> = guard.iter().skip(start).take(limit + 1).map(UserRecord::to_dto).collect();
        let has_more = slice.len() > limit;
        let items: Vec<UserDto> = slice.into_iter().take(limit).collect();
        let next_cursor = if has_more { items.last().map(|u| u.id.clone()) } else { None };
        Ok(Paginated { items, next_cursor })
    }

    async fn update_status(&self, id: &str, status: UserStatus) -> Result<UserRecord, AppError> {
        let mut guard = self.rows.write().map_err(|_| AppError::internal("Lock poisoned"))?;
        let user = guard
            .iter_mut()
            .find(|u| u.id == id)
            .ok_or_else(|| AppError::not_found("User not found"))?;
        user.status = status;
        Ok(user.clone())
    }
}

#[derive(Default)]
pub struct Argon2PasswordAdapter;

impl PasswordPort for Argon2PasswordAdapter {
    fn hash(&self, plain: &str) -> Result<String, AppError> {
        let salt = SaltString::generate(&mut OsRng);
        Argon2::default()
            .hash_password(plain.as_bytes(), &salt)
            .map(|h| h.to_string())
            .map_err(|_| AppError::internal("Password hash failed"))
    }

    fn verify(&self, plain: &str, hash: &str) -> Result<bool, AppError> {
        let parsed = PasswordHash::new(hash).map_err(|_| AppError::internal("Invalid password hash"))?;
        Ok(Argon2::default().verify_password(plain.as_bytes(), &parsed).is_ok())
    }
}

pub struct HmacJwtAdapter {
    secret: Vec<u8>,
    access_ttl_secs: u64,
}

impl HmacJwtAdapter {
    pub fn new(secret: impl Into<Vec<u8>>, access_ttl_secs: u64) -> Self {
        Self { secret: secret.into(), access_ttl_secs }
    }

    fn sign_hs256(&self, payload_json: &[u8]) -> Result<String, AppError> {
        let header = URL_SAFE_NO_PAD.encode(br#"{"alg":"HS256","typ":"JWT"}"#);
        let payload = URL_SAFE_NO_PAD.encode(payload_json);
        let signing_input = format!("{header}.{payload}");
        let mut mac = <HmacSha256 as Mac>::new_from_slice(&self.secret)
            .map_err(|_| AppError::internal("Invalid JWT secret"))?;
        mac.update(signing_input.as_bytes());
        let sig = URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes());
        Ok(format!("{signing_input}.{sig}"))
    }
}

impl TokenPort for HmacJwtAdapter {
    fn sign_access(&self, user_id: &str, role: UserRole) -> Result<(String, u64), AppError> {
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_err(|_| AppError::internal("Clock error"))?
            .as_secs();
        let claims = AuthClaims {
            sub: user_id.to_string(),
            role,
            exp: now + self.access_ttl_secs,
        };
        let bytes = serde_json::to_vec(&claims).map_err(|_| AppError::internal("Serialize error"))?;
        Ok((self.sign_hs256(&bytes)?, self.access_ttl_secs))
    }

    fn sign_refresh(&self, user_id: &str) -> Result<String, AppError> {
        let payload = serde_json::json!({ "sub": user_id, "kind": "refresh", "jti": uuid::Uuid::new_v4().to_string() });
        let bytes = serde_json::to_vec(&payload).map_err(|_| AppError::internal("Serialize error"))?;
        self.sign_hs256(&bytes)
    }

    fn verify_access(&self, token: &str) -> Result<AuthClaims, AppError> {
        let parts: Vec<&str> = token.split('.').collect();
        if parts.len() != 3 {
            return Err(AppError::unauthenticated("Malformed JWT"));
        }
        let header_bytes = URL_SAFE_NO_PAD
            .decode(parts[0])
            .map_err(|_| AppError::unauthenticated("Invalid header encoding"))?;
        let header: serde_json::Value = serde_json::from_slice(&header_bytes)
            .map_err(|_| AppError::unauthenticated("Invalid JWT header"))?;
        if header.get("alg").and_then(|v| v.as_str()) != Some("HS256") {
            return Err(AppError::unauthenticated("Unsupported JWT algorithm"));
        }
        let signing_input = format!("{}.{}", parts[0], parts[1]);
        let sig = URL_SAFE_NO_PAD
            .decode(parts[2])
            .map_err(|_| AppError::unauthenticated("Invalid signature encoding"))?;
        let mut mac = <HmacSha256 as Mac>::new_from_slice(&self.secret)
            .map_err(|_| AppError::internal("Invalid JWT secret"))?;
        mac.update(signing_input.as_bytes());
        mac.verify_slice(&sig)
            .map_err(|_| AppError::unauthenticated("Invalid token signature"))?;
        let payload_bytes = URL_SAFE_NO_PAD
            .decode(parts[1])
            .map_err(|_| AppError::unauthenticated("Invalid claims encoding"))?;
        let claims: AuthClaims = serde_json::from_slice(&payload_bytes)
            .map_err(|_| AppError::unauthenticated("Invalid JWT claims"))?;
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_err(|_| AppError::internal("Clock error"))?
            .as_secs();
        if claims.exp <= now {
            return Err(AppError::unauthenticated("Token expired"));
        }
        Ok(claims)
    }
}

pub struct AesGcmCryptoAdapter {
    key: [u8; 32],
}

impl AesGcmCryptoAdapter {
    pub fn from_bytes(key: [u8; 32]) -> Self {
        Self { key }
    }
}

impl CryptoPort for AesGcmCryptoAdapter {
    fn encrypt(&self, plaintext: &[u8]) -> Result<String, AppError> {
        let cipher = Aes256Gcm::new_from_slice(&self.key)
            .map_err(|_| AppError::internal("Invalid AES key"))?;
        let mut nonce_bytes = [0u8; 12];
        getrandom::getrandom(&mut nonce_bytes).map_err(|_| AppError::internal("RNG error"))?;
        let ct = cipher
            .encrypt(Nonce::from_slice(&nonce_bytes), plaintext)
            .map_err(|_| AppError::internal("Encrypt failed"))?;
        let mut combined = Vec::with_capacity(12 + ct.len());
        combined.extend_from_slice(&nonce_bytes);
        combined.extend_from_slice(&ct);
        Ok(STANDARD.encode(combined))
    }

    fn decrypt(&self, blob: &str) -> Result<Vec<u8>, AppError> {
        let bytes = STANDARD.decode(blob).map_err(|_| AppError::validation("Invalid ciphertext"))?;
        if bytes.len() < 28 {
            return Err(AppError::validation("Ciphertext too short"));
        }
        let cipher = Aes256Gcm::new_from_slice(&self.key)
            .map_err(|_| AppError::internal("Invalid AES key"))?;
        let (nonce, ct) = bytes.split_at(12);
        cipher
            .decrypt(Nonce::from_slice(nonce), ct)
            .map_err(|_| AppError::validation("Decrypt failed"))
    }
}

#[derive(Default)]
pub struct MemoryJobQueue {
    jobs: RwLock<Vec<(String, String)>>,
}

impl MemoryJobQueue {
    pub fn new() -> Self {
        Self { jobs: RwLock::new(Vec::new()) }
    }

    pub fn count(&self) -> usize {
        self.jobs.read().map(|g| g.len()).unwrap_or(0)
    }
}

impl JobQueuePort for MemoryJobQueue {
    async fn enqueue(&self, job_name: &str, payload_json: &str) -> Result<(), AppError> {
        let mut guard = self.jobs.write().map_err(|_| AppError::internal("Lock poisoned"))?;
        guard.push((job_name.to_string(), payload_json.to_string()));
        Ok(())
    }
}

#[cfg(feature = "sqlx-sqlite")]
pub mod sqlx_sqlite_repo {
    use sqlx::Row;
    use sqlx::SqlitePool;
    use ysk_contracts::{PageQuery, Paginated, UserDto, UserRole, UserStatus};
    use ysk_domain::{AppError, UserRecord, UserRepository};

    pub struct SqliteUserRepository {
        pool: SqlitePool,
    }

    impl SqliteUserRepository {
        pub fn new(pool: SqlitePool) -> Self {
            Self { pool }
        }
    }

    fn parse_role(s: &str) -> UserRole {
        match s {
            "ADMIN" => UserRole::ADMIN,
            "OPS" => UserRole::OPS,
            _ => UserRole::USER,
        }
    }

    fn parse_status(s: &str) -> UserStatus {
        match s {
            "INVITED" => UserStatus::INVITED,
            "SUSPENDED" => UserStatus::SUSPENDED,
            "DELETED" => UserStatus::DELETED,
            _ => UserStatus::ACTIVE,
        }
    }

    impl UserRepository for SqliteUserRepository {
        async fn find_by_id(&self, id: &str) -> Result<Option<UserRecord>, AppError> {
            let row = sqlx::query(
                "SELECT id, email, phone, display_name, role, status, password_hash, created_at FROM User WHERE id = ?",
            )
            .bind(id)
            .fetch_optional(&self.pool)
            .await
            .map_err(|e| AppError::internal(e.to_string()))?;

            Ok(row.map(|r| UserRecord {
                id: r.get("id"),
                email: r.get("email"),
                phone: r.get("phone"),
                display_name: r.get("display_name"),
                role: parse_role(r.get::<&str, _>("role")),
                status: parse_status(r.get::<&str, _>("status")),
                password_hash: r.get("password_hash"),
                created_at: r.get("created_at"),
            }))
        }

        async fn find_by_email(&self, email: &str) -> Result<Option<UserRecord>, AppError> {
            let row = sqlx::query(
                "SELECT id, email, phone, display_name, role, status, password_hash, created_at FROM User WHERE email = ?",
            )
            .bind(email)
            .fetch_optional(&self.pool)
            .await
            .map_err(|e| AppError::internal(e.to_string()))?;

            Ok(row.map(|r| UserRecord {
                id: r.get("id"),
                email: r.get("email"),
                phone: r.get("phone"),
                display_name: r.get("display_name"),
                role: parse_role(r.get::<&str, _>("role")),
                status: parse_status(r.get::<&str, _>("status")),
                password_hash: r.get("password_hash"),
                created_at: r.get("created_at"),
            }))
        }

        async fn create(&self, record: UserRecord) -> Result<UserRecord, AppError> {
            let role = match record.role {
                UserRole::ADMIN => "ADMIN",
                UserRole::OPS => "OPS",
                UserRole::USER => "USER",
            };
            let status = match record.status {
                UserStatus::ACTIVE => "ACTIVE",
                UserStatus::INVITED => "INVITED",
                UserStatus::SUSPENDED => "SUSPENDED",
                UserStatus::DELETED => "DELETED",
            };
            sqlx::query(
                "INSERT INTO User (id, email, phone, display_name, role, status, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            )
            .bind(&record.id)
            .bind(&record.email)
            .bind(&record.phone)
            .bind(&record.display_name)
            .bind(role)
            .bind(status)
            .bind(&record.password_hash)
            .bind(&record.created_at)
            .execute(&self.pool)
            .await
            .map_err(|e| AppError::internal(e.to_string()))?;
            Ok(record)
        }

        async fn list(&self, query: &PageQuery) -> Result<Paginated<UserDto>, AppError> {
            let limit = query.limit.unwrap_or(20).clamp(1, 100) as i64;
            let rows = sqlx::query(
                "SELECT id, email, phone, display_name, role, status, password_hash, created_at FROM User ORDER BY created_at DESC LIMIT ?",
            )
            .bind(limit)
            .fetch_all(&self.pool)
            .await
            .map_err(|e| AppError::internal(e.to_string()))?;

            let items = rows
                .into_iter()
                .map(|r| UserDto {
                    id: r.get("id"),
                    email: r.get("email"),
                    phone: r.get("phone"),
                    display_name: r.get("display_name"),
                    role: parse_role(r.get::<&str, _>("role")),
                    status: parse_status(r.get::<&str, _>("status")),
                    created_at: r.get("created_at"),
                })
                .collect();
            Ok(Paginated { items, next_cursor: None })
        }

        async fn update_status(&self, id: &str, status: UserStatus) -> Result<UserRecord, AppError> {
            let s = match status {
                UserStatus::ACTIVE => "ACTIVE",
                UserStatus::INVITED => "INVITED",
                UserStatus::SUSPENDED => "SUSPENDED",
                UserStatus::DELETED => "DELETED",
            };
            sqlx::query("UPDATE User SET status = ? WHERE id = ?")
                .bind(s)
                .bind(id)
                .execute(&self.pool)
                .await
                .map_err(|e| AppError::internal(e.to_string()))?;
            self.find_by_id(id)
                .await?
                .ok_or_else(|| AppError::not_found("User not found"))
        }
    }
}

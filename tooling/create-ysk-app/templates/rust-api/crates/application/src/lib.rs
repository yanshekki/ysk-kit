use std::sync::Arc;
use uuid::Uuid;
use ysk_contracts::{
    CreateUserCommand, LoginPasswordCommand, PageQuery, Paginated, RegisterCommand, TokenPairDto,
    UserDto, UserRole, UserStatus,
};
use ysk_domain::{AppError, AuthClaims, JobQueuePort, PasswordPort, TokenPort, UserRecord, UserRepository};

// ysk-kit:rust-application-mods

pub struct AuthService<U, P, T, J> {
    users: Arc<U>,
    passwords: Arc<P>,
    tokens: Arc<T>,
    jobs: Arc<J>,
}

impl<U, P, T, J> Clone for AuthService<U, P, T, J> {
    fn clone(&self) -> Self {
        Self {
            users: Arc::clone(&self.users),
            passwords: Arc::clone(&self.passwords),
            tokens: Arc::clone(&self.tokens),
            jobs: Arc::clone(&self.jobs),
        }
    }
}

impl<U, P, T, J> AuthService<U, P, T, J>
where
    U: UserRepository,
    P: PasswordPort,
    T: TokenPort,
    J: JobQueuePort,
{
    pub fn new(users: Arc<U>, passwords: Arc<P>, tokens: Arc<T>, jobs: Arc<J>) -> Self {
        Self { users, passwords, tokens, jobs }
    }

    pub async fn register(&self, cmd: RegisterCommand) -> Result<TokenPairDto, AppError> {
        if !cmd.email.contains('@') || cmd.password.len() < 8 || cmd.display_name.trim().is_empty() {
            return Err(AppError::validation("Invalid email, password (min 8), or displayName"));
        }
        let normalized = cmd.email.trim().to_lowercase();
        if self.users.find_by_email(&normalized).await?.is_some() {
            return Err(AppError::conflict("Email already registered"));
        }
        let hash = self.passwords.hash(&cmd.password)?;
        let record = UserRecord {
            id: Uuid::new_v4().to_string(),
            email: Some(normalized.clone()),
            phone: None,
            display_name: cmd.display_name.trim().to_string(),
            role: UserRole::USER,
            status: UserStatus::ACTIVE,
            password_hash: Some(hash),
            created_at: "2026-12-05T00:00:00.000Z".to_string(),
        };
        let saved = self.users.create(record).await?;
        let _ = self.jobs.enqueue("email.send", &format!("{{\"to\":\"{normalized}\"}}")).await;
        self.issue_pair(&saved)
    }

    pub async fn login(&self, cmd: LoginPasswordCommand) -> Result<TokenPairDto, AppError> {
        let normalized = cmd.email.trim().to_lowercase();
        let user = self
            .users
            .find_by_email(&normalized)
            .await?
            .ok_or_else(|| AppError::unauthenticated("Invalid email or password"))?;
        if user.status == UserStatus::SUSPENDED || user.status == UserStatus::DELETED {
            return Err(AppError::forbidden("Account is not active"));
        }
        let hash = user
            .password_hash
            .as_deref()
            .ok_or_else(|| AppError::unauthenticated("Invalid email or password"))?;
        if !self.passwords.verify(&cmd.password, hash)? {
            return Err(AppError::unauthenticated("Invalid email or password"));
        }
        self.issue_pair(&user)
    }

    pub async fn me(&self, claims: &AuthClaims) -> Result<UserDto, AppError> {
        let user = self
            .users
            .find_by_id(&claims.sub)
            .await?
            .ok_or_else(|| AppError::unauthenticated("User not found"))?;
        Ok(user.to_dto())
    }

    pub fn verify_bearer(&self, header: Option<&str>) -> Result<AuthClaims, AppError> {
        let raw = header.ok_or_else(|| AppError::unauthenticated("Missing Authorization header"))?;
        let token = raw
            .strip_prefix("Bearer ")
            .or_else(|| raw.strip_prefix("bearer "))
            .ok_or_else(|| AppError::unauthenticated("Expected Bearer token"))?;
        self.tokens.verify_access(token.trim())
    }

    fn issue_pair(&self, user: &UserRecord) -> Result<TokenPairDto, AppError> {
        let (access_token, expires_in) = self.tokens.sign_access(&user.id, user.role)?;
        let refresh_token = self.tokens.sign_refresh(&user.id)?;
        Ok(TokenPairDto {
            access_token,
            refresh_token,
            expires_in,
            user: user.to_dto(),
        })
    }
}

pub struct UserService<U> {
    users: Arc<U>,
}

impl<U> Clone for UserService<U> {
    fn clone(&self) -> Self {
        Self { users: Arc::clone(&self.users) }
    }
}

impl<U: UserRepository> UserService<U> {
    pub fn new(users: Arc<U>) -> Self {
        Self { users }
    }

    pub async fn list(&self, query: PageQuery) -> Result<Paginated<UserDto>, AppError> {
        self.users.list(&query).await
    }

    fn can_assign_role(actor: UserRole, target: UserRole) -> bool {
        fn rank(role: UserRole) -> u8 {
            match role {
                UserRole::USER => 0,
                UserRole::OPS => 1,
                UserRole::ADMIN => 2,
            }
        }
        rank(actor) >= rank(target)
    }

    pub async fn create(
        &self,
        actor: &AuthClaims,
        cmd: CreateUserCommand,
    ) -> Result<UserDto, AppError> {
        if actor.role != UserRole::ADMIN && actor.role != UserRole::OPS {
            return Err(AppError::forbidden("Insufficient permissions to create users"));
        }
        let assigned = cmd.role.unwrap_or(UserRole::USER);
        if !Self::can_assign_role(actor.role, assigned) {
            return Err(AppError::forbidden("Cannot assign a higher role"));
        }
        let normalized = cmd.email.trim().to_lowercase();
        if !normalized.contains('@') || cmd.display_name.trim().is_empty() {
            return Err(AppError::validation("Invalid email or displayName"));
        }
        if self.users.find_by_email(&normalized).await?.is_some() {
            return Err(AppError::conflict("Email already exists"));
        }
        let record = UserRecord {
            id: Uuid::new_v4().to_string(),
            email: Some(normalized),
            phone: None,
            display_name: cmd.display_name.trim().to_string(),
            role: assigned,
            status: UserStatus::INVITED,
            password_hash: None,
            created_at: "2026-12-05T00:00:00.000Z".to_string(),
        };
        Ok(self.users.create(record).await?.to_dto())
    }

    pub async fn suspend(&self, actor: &AuthClaims, user_id: &str) -> Result<UserDto, AppError> {
        if actor.role != UserRole::ADMIN {
            return Err(AppError::forbidden("Insufficient permissions to suspend users"));
        }
        let updated = self.users.update_status(user_id, UserStatus::SUSPENDED).await?;
        Ok(updated.to_dto())
    }
}

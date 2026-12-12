use tracing_subscriber::EnvFilter;
use ysk_api::{build_router, listen_addr, AppState};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt()
        .json()
        .with_env_filter(EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")))
        .init();

    let port: u16 = std::env::var("API_PORT")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(3001);
    let node_env = std::env::var("NODE_ENV").unwrap_or_else(|_| "development".to_string());
    let jwt_secret = match std::env::var("JWT_SECRET") {
        Ok(value) => value,
        Err(_) if node_env == "production" => {
            return Err("JWT_SECRET is required in production".into());
        }
        Err(_) => "change-me-in-dev-only".to_string(),
    };
    ysk_api::assert_production_jwt(&jwt_secret, &node_env)
        .map_err(|e| std::io::Error::other(e.message))?;
    let seed_admin = node_env != "production";

    let state = AppState::in_memory_with_opts(&jwt_secret, seed_admin)
        .map_err(|e| std::io::Error::other(e.message))?;
    let app = build_router(state);

    let api_host = std::env::var("API_HOST").ok();
    let addr = listen_addr(port, &node_env, api_host.as_deref());
    tracing::info!(%addr, "ysk-api (rust) listening");
    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;
    Ok(())
}

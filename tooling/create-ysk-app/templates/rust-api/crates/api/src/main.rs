use std::net::SocketAddr;

use tracing_subscriber::EnvFilter;
use ysk_api::{build_router, AppState};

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
    let jwt_secret = std::env::var("JWT_SECRET").unwrap_or_else(|_| "change-me-in-dev-only".to_string());

    let state = AppState::in_memory(&jwt_secret)
        .map_err(|e| std::io::Error::other(e.message))?;
    let app = build_router(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!(%addr, "ysk-api (rust) listening");
    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;
    Ok(())
}

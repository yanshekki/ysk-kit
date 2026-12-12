use std::net::{Ipv4Addr, SocketAddr};

use axum::body::{to_bytes, Body};
use axum::http::{Request, StatusCode};
use tower::ServiceExt;
use ysk_api::{build_router, listen_addr, AppState};

#[test]
fn listen_addr_defaults_unspecified_including_production() {
    assert_eq!(
        listen_addr(3001, "development", None),
        SocketAddr::from((Ipv4Addr::UNSPECIFIED, 3001))
    );
    assert_eq!(
        listen_addr(3001, "production", None),
        SocketAddr::from((Ipv4Addr::UNSPECIFIED, 3001))
    );
    assert_eq!(
        listen_addr(3001, "production", Some("127.0.0.1")),
        SocketAddr::from((Ipv4Addr::LOCALHOST, 3001))
    );
    assert_eq!(
        listen_addr(3001, "production", Some("0.0.0.0")),
        SocketAddr::from((Ipv4Addr::UNSPECIFIED, 3001))
    );
}

#[tokio::test]
async fn serves_health_openapi_and_auth_envelopes_in_memory() {
    let state = AppState::in_memory("test-jwt-secret-key-32-chars-minimum").expect("state");
    let app = build_router(state);

    // 1. GET /health -> { ok: true, data: { status: "ok" } }
    let res = app
        .clone()
        .oneshot(Request::builder().uri("/health").body(Body::empty()).expect("req"))
        .await
        .expect("res");
    assert_eq!(res.status(), StatusCode::OK);
    let body: serde_json::Value =
        serde_json::from_slice(&to_bytes(res.into_body(), 65536).await.expect("bytes"))
            .expect("json");
    assert_eq!(body["ok"], true);
    assert_eq!(body["data"]["status"], "ok");

    // 2. GET /v1/me unauthenticated -> 401 { ok: false, error: { code: "UNAUTHENTICATED" } }
    let unauth = app
        .clone()
        .oneshot(Request::builder().uri("/v1/me").body(Body::empty()).expect("req"))
        .await
        .expect("res");
    assert_eq!(unauth.status(), StatusCode::UNAUTHORIZED);
    let err_json: serde_json::Value =
        serde_json::from_slice(&to_bytes(unauth.into_body(), 65536).await.expect("bytes"))
            .expect("json");
    assert_eq!(err_json["ok"], false);
    assert_eq!(err_json["error"]["code"], "UNAUTHENTICATED");

    // 3. POST /v1/auth/register -> 201 + Bearer /v1/me -> 200
    let reg_payload = serde_json::json!({
        "email": "alice@ysk.hk",
        "password": "password123",
        "displayName": "Alice"
    });
    let reg = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/v1/auth/register")
                .header("content-type", "application/json")
                .body(Body::from(reg_payload.to_string()))
                .expect("req"),
        )
        .await
        .expect("res");
    assert_eq!(reg.status(), StatusCode::CREATED);
    let reg_json: serde_json::Value =
        serde_json::from_slice(&to_bytes(reg.into_body(), 65536).await.expect("bytes"))
            .expect("json");
    assert_eq!(reg_json["ok"], true);
    let token = reg_json["data"]["accessToken"].as_str().expect("token");

    let me = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/v1/me")
                .header("authorization", format!("Bearer {token}"))
                .body(Body::empty())
                .expect("req"),
        )
        .await
        .expect("res");
    assert_eq!(me.status(), StatusCode::OK);
    let me_json: serde_json::Value =
        serde_json::from_slice(&to_bytes(me.into_body(), 65536).await.expect("bytes"))
            .expect("json");
    assert_eq!(me_json["data"]["email"], "alice@ysk.hk");

    // 4. Non-admin POST /v1/users and GET /v1/users -> 403 FORBIDDEN
    let forbidden = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/v1/users")
                .header("authorization", format!("Bearer {token}"))
                .header("content-type", "application/json")
                .body(Body::from(
                    serde_json::json!({ "email": "bob@ysk.hk", "displayName": "Bob" }).to_string(),
                ))
                .expect("req"),
        )
        .await
        .expect("res");
    assert_eq!(forbidden.status(), StatusCode::FORBIDDEN);

    let list_forbidden = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/v1/users")
                .header("authorization", format!("Bearer {token}"))
                .body(Body::empty())
                .expect("req"),
        )
        .await
        .expect("res");
    assert_eq!(list_forbidden.status(), StatusCode::FORBIDDEN);
}

use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::{IntoResponse, Response},
    routing::{delete, get, post, put},
    Json, Router,
};
use chrono::NaiveDate;
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::{postgres::PgConnectOptions, PgPool};
use std::time::Instant;

mod garments;

type Result<T> = std::result::Result<T, Error>;

struct Error(StatusCode, &'static str);

impl IntoResponse for Error {
    fn into_response(self) -> Response {
        (self.0, Json(json!({"error": self.1}))).into_response()
    }
}

impl From<sqlx::Error> for Error {
    fn from(err: sqlx::Error) -> Self {
        if let Some(db) = err.as_database_error() {
            if db.is_foreign_key_violation() {
                return Error(
                    StatusCode::CONFLICT,
                    "單品或造型仍在使用中，請先解除關聯，或重新整理資料。",
                );
            }
            if db.is_check_violation()
                || db.is_unique_violation()
                || db.code().as_deref() == Some("22001")
            {
                return Error(
                    StatusCode::BAD_REQUEST,
                    "請確認名稱、分類與日期是否正確，未來日期不能標記為已穿。",
                );
            }
        }
        eprintln!("{err}");
        Error(StatusCode::SERVICE_UNAVAILABLE, "資料庫暫時無法使用")
    }
}

async fn ping(State(pool): State<PgPool>) -> Result<Json<Value>> {
    let start = Instant::now();
    let count: i64 = sqlx::query_scalar("SELECT count(*) FROM garments")
        .fetch_one(&pool)
        .await?;
    Ok(Json(
        json!({"status":"ok", "db":"postgresql", "items":count, "latency_ms":start.elapsed().as_millis()}),
    ))
}

async fn wardrobe(State(pool): State<PgPool>) -> Result<Json<Value>> {
    // One snapshot. Uploaded image bytes are served separately, not in this list.
    let data = sqlx::query_scalar(include_str!("wardrobe.sql"))
        .fetch_one(&pool)
        .await?;
    Ok(Json(data))
}

#[derive(Deserialize)]
struct Look {
    name: String,
    items: Vec<i32>,
}

async fn save_look(State(pool): State<PgPool>, Json(look): Json<Look>) -> Result<Json<Value>> {
    if !(1..=6).contains(&look.items.len()) {
        return Err(Error(StatusCode::BAD_REQUEST, "請選擇一至六件單品"));
    }
    let mut tx = pool.begin().await?;
    let id: i32 = sqlx::query_scalar("INSERT INTO looks (name) VALUES ($1) RETURNING id")
        .bind(look.name.trim())
        .fetch_one(&mut *tx)
        .await?;
    let n = sqlx::query(
        "INSERT INTO look_items (look_id, garment_id, category)
                         SELECT $1, id, category FROM garments WHERE id = ANY($2)",
    )
    .bind(id)
    .bind(&look.items)
    .execute(&mut *tx)
    .await?
    .rows_affected();
    if n != look.items.len() as u64 {
        return Err(Error(StatusCode::BAD_REQUEST, "有重複或已移除的單品"));
    }
    tx.commit().await?;
    Ok(Json(json!({"id":id})))
}

async fn remove_look(State(pool): State<PgPool>, Path(id): Path<i32>) -> Result<StatusCode> {
    sqlx::query("DELETE FROM looks WHERE id=$1")
        .bind(id)
        .execute(&pool)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
struct Plan {
    look_id: i32,
    worn: bool,
}

async fn schedule(
    State(pool): State<PgPool>,
    Path(day): Path<NaiveDate>,
    Json(plan): Json<Plan>,
) -> Result<StatusCode> {
    sqlx::query(
        "INSERT INTO calendar (day, look_id, worn) VALUES ($1, $2, $3)
                 ON CONFLICT (day) DO UPDATE SET look_id=EXCLUDED.look_id, worn=EXCLUDED.worn",
    )
    .bind(day)
    .bind(plan.look_id)
    .bind(plan.worn)
    .execute(&pool)
    .await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn unschedule(State(pool): State<PgPool>, Path(day): Path<NaiveDate>) -> Result<StatusCode> {
    sqlx::query("DELETE FROM calendar WHERE day=$1")
        .bind(day)
        .execute(&pool)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[tokio::main]
async fn main() -> std::result::Result<(), Box<dyn std::error::Error>> {
    // PgConnectOptions uses the same PG* environment variables as psycopg.
    let pool = PgPool::connect_with(PgConnectOptions::new()).await?;
    let app = Router::new()
        .route(
            "/api/health",
            get(|| async { Json(json!({"status":"ok", "service":"rust-axum"})) }),
        )
        .route("/api/db-ping", get(ping))
        .route("/api/wardrobe", get(wardrobe))
        .route("/api/items", post(garments::create))
        .route(
            "/api/items/:id",
            put(garments::update).delete(garments::remove),
        )
        .route("/api/items/:id/photo", get(garments::photo))
        .route("/api/looks", post(save_look))
        .route("/api/looks/:id", delete(remove_look))
        .route("/api/calendar/:day", put(schedule).delete(unschedule))
        .with_state(pool);
    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000").await?;
    axum::serve(listener, app).await?;
    Ok(())
}

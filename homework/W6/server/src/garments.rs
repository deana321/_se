use crate::{Error, Result};
use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::PgPool;

#[derive(Deserialize)]
pub struct Item {
    name: String,
    category: String,
    color: String,
    season: String,
    photo: Option<String>,
}

fn jpeg(data: &str) -> Result<Vec<u8>> {
    let bytes = STANDARD
        .decode(data)
        .map_err(|_| Error(StatusCode::BAD_REQUEST, "圖片資料有誤"))?;
    if bytes.len() > 1_000_000
        || !bytes.starts_with(&[0xff, 0xd8, 0xff])
        || !bytes.ends_with(&[0xff, 0xd9])
    {
        return Err(Error(
            StatusCode::BAD_REQUEST,
            "請提供 1 MB 以內的 JPEG 圖片",
        ));
    }
    Ok(bytes)
}

pub async fn create(State(pool): State<PgPool>, Json(item): Json<Item>) -> Result<Json<Value>> {
    let photo = jpeg(item.photo.as_deref().unwrap_or_default())?;
    let id: i32 = sqlx::query_scalar("INSERT INTO garments (name,category,color,season,photo) VALUES ($1,$2,$3,$4,$5) RETURNING id")
        .bind(item.name.trim()).bind(item.category).bind(item.color).bind(item.season).bind(photo)
        .fetch_one(&pool).await?;
    Ok(Json(json!({"id":id})))
}

pub async fn update(
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
    Json(item): Json<Item>,
) -> Result<StatusCode> {
    let photo = item.photo.as_deref().map(jpeg).transpose()?;
    let result = sqlx::query(
        "UPDATE garments SET name=$1, category=$2, color=$3, season=$4,
        photo=COALESCE($5,photo), catalog=CASE WHEN $5 IS NULL THEN catalog END,
        revision=revision+1 WHERE id=$6",
    )
    .bind(item.name.trim())
    .bind(item.category)
    .bind(item.color)
    .bind(item.season)
    .bind(photo)
    .bind(id)
    .execute(&pool)
    .await?;
    if result.rows_affected() == 0 {
        return Err(Error(StatusCode::NOT_FOUND, "找不到這件單品"));
    }
    Ok(StatusCode::NO_CONTENT)
}

pub async fn remove(State(pool): State<PgPool>, Path(id): Path<i32>) -> Result<StatusCode> {
    sqlx::query("DELETE FROM garments WHERE id=$1")
        .bind(id)
        .execute(&pool)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn photo(State(pool): State<PgPool>, Path(id): Path<i32>) -> Result<impl IntoResponse> {
    let bytes: Vec<u8> =
        sqlx::query_scalar("SELECT photo FROM garments WHERE id=$1 AND photo IS NOT NULL")
            .bind(id)
            .fetch_optional(&pool)
            .await?
            .ok_or(Error(StatusCode::NOT_FOUND, "找不到照片"))?;
    Ok((
        [
            ("content-type", "image/jpeg"),
            ("x-content-type-options", "nosniff"),
            ("cache-control", "private, no-cache"),
        ],
        bytes,
    ))
}

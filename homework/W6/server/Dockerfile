# ---- build ----
FROM rust:1.89-slim AS builder
WORKDIR /app
RUN apt-get update && apt-get install -y pkg-config libssl-dev && rm -rf /var/lib/apt/lists/*
COPY Cargo.toml Cargo.lock ./
COPY src ./src
COPY migrations ./migrations
RUN cargo build --release

# ---- run ----
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates wget && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=builder /app/target/release/sololife-server /app/sololife-server
COPY --from=builder /app/migrations /app/migrations
# reports 目錄讓 /api/test-reports 有路徑可讀，沒有檔案就回 null
RUN mkdir -p reports
ENV PORT=3000
EXPOSE 3000
CMD ["/app/sololife-server"]

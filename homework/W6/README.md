# SoloLife Docker 微服務系統（W6）

使用 Docker Compose 一鍵啟動的 5 容器微服務系統，整合 **Nginx**（反向代理）、**React 前端**（Node.js 建置）、**Rust Axum 後端**、**Python FastAPI** 與 **PostgreSQL**，示範容器化、啟動順序控制、資料持久化與健康檢查等實務做法。原始 SoloLife（一人生活管理：記帳 / 冰箱 / 料理 / 菜單 / 購物）完整保留，另新增 `/docker` 系統展示頁。

---

## 目錄

- [功能特色](#功能特色)
- [系統架構](#系統架構)
- [專案結構](#專案結構)
- [前置需求](#前置需求)
- [快速開始](#快速開始)
- [環境變數](#環境變數)
- [API 文件](#api-文件)
- [常用指令](#常用指令)
- [設計重點](#設計重點)
- [展示頁 docker 說明](#展示頁-docker-說明)
- [驗收對照與繳交清單](#驗收對照與繳交清單)
- [疑難排解](#疑難排解)
- [安全性建議](#安全性建議)
- [學習紀錄](#學習紀錄)
- [附錄：SoloLife 原功能](#附錄sololife-原功能)

---

## 功能特色

- 5 容器架構：Nginx、前後端、Python 監控、資料庫各自獨立，可單獨重建。
- 以 Docker Compose 一鍵建置與啟動，瀏覽器只需存取 `:80`。
- 健康檢查（healthcheck）+ `depends_on: condition` 保證啟動順序正確，避免 backend 連不到 db。
- 資料持久化：`pgdata`（Postgres）、`sololife_data`（SQLite），容器重建資料不遺失。
- 3 個自建映像檔皆為多階段建置，並有 `.dockerignore` 瘦身（排除 `node_modules` / `target` / `__pycache__`）。
- 前後端分離：前端經 Nginx 同源打 `/api`，無跨域問題（production 用相對路徑）。
- 展示頁 `/docker`：5 張狀態卡 + 架構條，每 10 秒自動更新，無寫死資料。
- 測試報告掛載：`./reports:/app/reports`，`/tests` 讀 `reports/unit.json`（本地跑 `cargo test` 產生，8 passed）。

---

## 系統架構

請求一律經 Nginx 進入，後端與資料庫僅在內網互通：

```text
              瀏覽器 / 客戶端
                    │  http://localhost
                    ▼
           ┌──────────────────┐
           │  nginx (:80)     │  反向代理 + /nginx-health
           └────────┬─────────┘
                    │
     ┌──────────────┼──────────────┐
     │              │              │
     ▼              ▼              ▼
 frontend(:80)  backend(:3000) python(:8000)
 React 靜態頁    Rust Axum      FastAPI
     │              │              │
     │              ▼              ▼
     │         SQLite 檔案    PostgreSQL(:5432)
     │         sololife_data   pgdata + system_pings
     └──── 記帳一次流程：前端 → nginx → backend → SQLite ────┘
           監控流程：/docker 每 10s 打 /py/health → 寫 system_pings 證明 pg 可用
```

| 服務 | 容器名 | 映像檔 / 建置 | 對外連接埠 | 內部連接埠 | 說明 |
| --- | --- | --- | --- | --- | --- |
| nginx | `w6-nginx-1` | `nginx:alpine` | `80 → 80` | 80 | 唯一對外入口，反向代理 `/`、`/api/`、`/py/` |
| frontend | `w6-frontend-1` | 自建（`node:18-alpine` 建置） | 無（經 nginx） | 80 | React + Vite 建置後由 nginx 靜態 serving |
| backend | `w6-backend-1` | 自建（`rust:1.89-slim` 建置） | 無（僅內網） | 3000 | Axum API，SQLite 主庫 + 回報 pg 設定狀態 |
| python | `w6-python-1` | 自建（`python:3.11-slim`） | 無（僅內網） | 8000 | FastAPI，連 Postgres 寫 `system_pings` |
| db | `w6-db-1` | `postgres:15-alpine` | 無（僅內網） | 5432 | 關聯式資料庫，持久化於 `pgdata` |

> 只有 `nginx` 對外曝露連接埠；其餘服務僅能在 Docker 內網以服務名互通（例如 `db:5432`）。

---

## 專案結構

```text
W6/
├── docker-compose.yml       # 5 服務編排：容器、healthcheck、Volume
├── .env                     # 本機密碼（不進版控）
├── .env.example             # 環境變數範本（繳交用這個）
├── .dockerignore
├── README.md
├── nginx/
│   └── nginx.conf           # / → frontend，/api/ → backend，/py/ → python
├── postgres/
│   └── schema.sql           # Postgres 版表結構（預備遷移用，手動套用）
├── client/
│   ├── Dockerfile           # node:18 建置 → nginx:alpine serving
│   ├── .dockerignore
│   ├── .env.development     # 本地用 http://localhost:3000
│   ├── .env.production      # Docker 用空字串（相對路徑經 nginx）
│   └── src/pages/DockerStatus.tsx  # /docker 展示頁
├── server/
│   ├── Dockerfile           # rust:1.89 建置 → debian:bookworm-slim 執行
│   ├── .dockerignore
│   ├── src/main.rs          # /api/health、/api/db-ping
│   ├── src/db.rs、src/routes/、migrations/001_init.sql
├── python/
│   ├── Dockerfile           # python:3.11-slim + uvicorn
│   ├── app.py               # /health（含 Postgres 寫入驗證）
│   ├── requirements.txt     # fastapi、uvicorn、psycopg
│   └── .dockerignore
├── reports/
│   └── unit.json            # cargo test 產物（8 passed），/tests 讀取用
└── tests/                   # system（pytest）/ e2e（Playwright）
```

---

## 前置需求

- [Docker](https://docs.docker.com/get-docker/) 20.10 以上（含 Docker Desktop，需為綠色運行中）
- [Docker Compose](https://docs.docker.com/compose/) v2（`docker compose` 指令）

確認版本：

```bash
docker --version
docker compose version
rustc --version
node --version
```

---

## 快速開始

```bash
# 1. 準備環境變數（可選；未提供時 compose 會用 :- 預設值）
cp .env.example .env

# 2. 建置並啟動全部服務
docker compose up -d --build

# 3. 確認 5 個容器狀態（backend/db 應為 healthy）
docker compose ps
```

啟動完成後，開啟瀏覽器：

- SoloLife 首頁：<http://localhost>
- 展示頁：<http://localhost/docker>（5 張綠卡）
- 測試中心：<http://localhost/tests>（unit 顯示 8 passed）

預期 `docker compose ps`：`nginx`、`frontend`、`backend`、`python`、`db` 皆為 `Up`，其中 `backend`、`db` 為 `Up (healthy)`。

停止服務：

```bash
docker compose down        # 停止並移除容器（pgdata / sololife_data 保留）
docker compose down -v     # 停止並移除容器，同時清除所有 Volume（資料會遺失，慎用）
```

健康驗證（4 條皆應通）：

```bash
curl http://localhost/nginx-health   # 回 ok
curl http://localhost/api/health     # status ok，db_ok true
curl http://localhost/api/db-ping    # status ok，含 latency_ms
curl http://localhost/py/health      # postgres ok
```

---

## 環境變數

於專案根目錄建立 `.env`（從 `.env.example` 複製）。所有變數皆有預設值，沒有 `.env` 也能跑。

| 變數 | 預設值 | 說明 |
| --- | --- | --- |
| `POSTGRES_USER` | `sololife` | PostgreSQL 使用者名稱 |
| `POSTGRES_PASSWORD` | `sololife` | PostgreSQL 密碼 |
| `POSTGRES_DB` | `sololife` | 初始資料庫名稱 |
| `POSTGRES_URL` | `postgres://sololife:sololife@db:5432/sololife` | python / backend 連 pg 用 |
| `DATABASE_URL` | `sqlite:///app/data/sololife.db` | backend 主庫（Volume 內 SQLite） |
| `PORT` | `3000` | backend 監聽埠 |
| `ALLOW_TEST_RESET` | `0` | 測試重置開關（測試時才設 `1`） |
| `VITE_API_URL` | `""`（production） | 前端 API 基址，空字串代表相對路徑經 nginx |

> `.env` 已列入 `.gitignore`，不會被提交；繳交時只交 `.env.example`，勿將真實密碼寫入版控。

---

## API 文件

所有 API 皆經由 Nginx 反向代理（保留前綴）。

### `GET /nginx-health`（Nginx）

Nginx 自身存活檢查，不經過後端，回純文字 `ok`。

### `GET /api/health`（Rust 後端）

存活 + 就緒檢查。查 SQLite `SELECT 1`，並回報 Postgres 是否已設定。

回應 `200 OK` 範例：

```json
{ "status": "ok", "service": "rust-axum", "db": "sqlite", "db_ok": true, "postgres_configured": true }
```

### `GET /api/db-ping`（Rust 後端）

資料庫連通 + 延遲量測，`/docker` 的 DB 卡用此判斷。

回應 `200 OK` 範例：

```json
{ "status": "ok", "db": "sqlite", "latency_ms": 2 }
```

### `GET /py/health`（Python，經 `/py/`）

Python 存活 + Postgres 可寫檢查。每次呼叫會寫一筆 `system_pings`，成功才回 `postgres ok`。

回應 `200 OK` 範例：

```json
{ "status": "ok", "service": "python-3.11", "postgres": "postgres ok" }
```

### SoloLife 業務 API（經 `/api/`）

| 方法 | 路徑 | 說明 |
| --- | --- | --- |
| GET | `/api/dashboard` | 首頁聚合（支出 / 預算 / 到期 / 菜單） |
| GET/POST | `/api/transactions` | 查詢 / 新增記帳 |
| PUT/DELETE | `/api/transactions/:id` | 更新 / 刪除記帳 |
| GET/PUT | `/api/budget` | 查詢 / 設定月預算 |
| GET | `/api/statistics` | 本月統計 |
| GET/POST | `/api/ingredients` | 查詢 / 新增食材 |
| PUT/DELETE | `/api/ingredients/:id` | 更新 / 刪除食材 |
| POST | `/api/ingredients/:id/adjust` | 增減數量（不低於 0） |
| GET/POST | `/api/recipes` | 查詢 / 新增食譜 |
| GET | `/api/recipes/recommendations` | 推薦排序 |
| POST | `/api/cooking/complete` | 完成料理（Transaction 扣庫存） |
| GET/POST | `/api/meal-plans` | 查詢 / 新增週菜單 |
| GET/POST | `/api/shopping-list` | 查詢 / 新增購物項 |
| POST | `/api/shopping-list/generate` | 由菜單產生購物清單 |
| POST | `/api/purchases` | 完成購買（四步連動） |
| GET | `/api/test-reports` | 讀 `reports/*.json` 供 `/tests` 顯示 |

驗證範例：

```bash
curl http://localhost/nginx-health
curl http://localhost/api/health
curl http://localhost/api/db-ping
curl http://localhost/py/health
```

---

## 常用指令

```bash
# 檢視服務狀態與健康情形
docker compose ps

# 追蹤日誌
docker compose logs -f            # 全部服務
docker compose logs -f backend    # 僅後端
docker compose logs -f db         # 僅資料庫

# 重新建置後啟動（Dockerfile / 程式碼有變更時）
docker compose up -d --build

# 只重建單一服務
docker compose build backend
docker compose up -d backend

# 進入容器除錯
docker compose exec backend ls /app/data
docker compose exec db psql -U sololife -d sololife -c "SELECT * FROM system_pings LIMIT 5;"

# 檢查 compose 檔 / Volume
docker compose config
docker volume ls
docker volume inspect w6_pgdata

# 停止 / 清除
docker compose down               # 停止並移除容器（Volume 保留）
docker compose down -v            # 連同 Volume 一併清除
```

---

## 設計重點

- **健康檢查與啟動順序**：`db` 用 `pg_isready`，`backend` 用 `wget /api/health | grep ok`；`depends_on: condition: service_healthy` 確保 backend、python 等 db 就緒後才啟動，避免連線競態。nginx 另加 `restart: unless-stopped`。
- **反向代理**：`nginx/nginx.conf` 以 `upstream frontend_up / backend_up / python_up` 分流，`/` → frontend `:80`、`/api/` → backend `:3000`、`/py/` → python `:8000`（注意尾斜線 stripping）、`/nginx-health` 回 `ok`。upstream 取不同名，避免與服務名衝突，並正確傳遞 `Host`、`X-Real-IP`。
- **資料持久化**：Named Volume `pgdata → /var/lib/postgresql/data`（Postgres）、`sololife_data → /app/data`（SQLite），重開機資料仍在；`./reports:/app/reports` 唯讀掛載測試報告。
- **多階段建置**：`client` 用 `node:18-alpine` 建置再交 `nginx:alpine` serving（含 SPA fallback）；`server` 用 `rust:1.89-slim` 建置再搬到 `debian:bookworm-slim` 執行（含 `ca-certificates` + `wget` 供 healthcheck）；`python` 用 `python:3.11-slim` + `uvicorn`。
- **可重現建置與瘦身**：前端 `npm ci`、後端 `cargo build --release`；三服務皆有 `.dockerignore`，`node_modules` / `target` / `__pycache__` 不送進映像檔。前端建置參數 `VITE_API_URL=""` 使 production 走相對路徑經 nginx。
- **環境變數管理**：`compose` 用 `env_file: .env` + `${VAR:-default}` 雙保險；前端另分 `.env.development`（`localhost:3000`）與 `.env.production`（空字串）。
- **Postgres 遷移策略（現況 + 待辦）**：現況主庫仍為 SQLite（保住原功能與測試），Postgres 已運行並由 python 寫 `system_pings` 證明可用，`postgres/schema.sql` 為遷移目標表結構。完整遷移待辦：`sqlx` 切 `PgPool`、佔位符 `?` → `$n`、`AUTOINCREMENT` → `SERIAL`、`OR IGNORE` → `ON CONFLICT DO NOTHING`、`last_insert_rowid` → `RETURNING id`、system 測試改連 pg test 庫。

---

## 展示頁 /docker 說明

- 檔案：`client/src/pages/DockerStatus.tsx`（另改 `App.tsx` 加路由、`Layout.tsx` 加連結、`services/api.ts` 加 `dbPing` / `pyHealth`、`types.ts` 加 `ServiceCheck`）；後端 `src/main.rs` 加 `health` / `db_ping`。
- 頁面 4 區：架構條（瀏覽器 `:80` → nginx → frontend / backend / python → postgres）、5 張狀態卡（燈號 + 名稱 + 說明 + 延遲）、判斷方式說明、環境表（入口 + 更新時間）。
- 判斷邏輯：nginx 通看 `/nginx-health`；backend 通看 `/api/health`；DB 通看 `/api/db-ping` 的 `SELECT 1`；python 通看 `/py/health` 的 `postgres ok`。每 10 秒輪詢，紅燈先看 `docker compose ps` + `logs`，再看瀏覽器 F12 是否誤打 `localhost:3000`（production 應為相對路徑）。
- 測試狀態現況：單元 UT-01–UT-08（`logic.rs`，`cargo test`，8 passed，需本地跑完才會在 `reports/unit.json` 出現）；系統 ST-01–ST-08（`tests/system`，需測試庫，未在 Docker 內跑）；E2E-01–E2E-04（`tests/e2e`，需前後端皆起，未在 Docker 內跑）。後兩者 `/tests` 顯示「尚未執行」為正常。

> 注意：`.gitignore` 忽略了 `.env` 與 `reports/*.json`，所以 GitHub 上看不到這兩個檔。拿到專案後需自己 `cp .env.example .env` 並跑一次 `cargo test` 產生 `unit.json`，`/tests` 才會顯示 8 passed。這是刻意設計（密碼與產物不進版控），不是缺檔。

---

## 驗收對照與繳交清單

| 要求 | 本專案對應 | 狀態 |
| --- | --- | --- |
| Dockerfile | `client` / `server` / `python` 共 3 份 | 有 |
| docker-compose.yml | 根目錄，一次起 5 個 | 有 |
| 微服務拆分 | nginx / frontend / backend / python / db | 有 |
| nginx 反向代理 | `nginx/nginx.conf`，統一 `:80`，`/nginx-health` 通 | 有 |
| postgres 取代 SQLite | `db`（postgres:15）+ `postgres/schema.sql`，python 寫 `system_pings` 驗證 | 有（主庫仍 SQLite 過渡，見設計重點） |
| node / rust / python | frontend `node:18`、backend `rust:1.89`、python `3.11` | 有 |
| 簡易展示網頁 | `/docker` 5 張卡 + 架構條，200 | 有 |
| README 學習紀錄 | 即本文件 | 有 |

繳交檔案（`git add` 實際會送出的）：

1. `client/Dockerfile` + `.dockerignore` + `.env.development` + `.env.production`
2. `server/Dockerfile` + `.dockerignore`
3. `python/Dockerfile` + `app.py` + `requirements.txt` + `.dockerignore`
4. `docker-compose.yml` + `.env.example`（`.env` 不交）
5. `nginx/nginx.conf`
6. `postgres/schema.sql`
7. `client/src/pages/DockerStatus.tsx`（+ `App.tsx` / `Layout.tsx` / `api.ts` / `types.ts` 修改）
8. 本 README.md

建議加分項（參考組有、本專案目前缺）：跑起來後的截圖（`/docker` 全綠、`docker compose ps` healthy、四條 `curl` 全通），存 `docs/` 或 `圖片/` 並貼上來。口頭 demo 時直接開 `http://localhost/docker` 展示即可。

---

## 疑難排解

### Docker Desktop 連不上

`docker ps` 報錯多為 Desktop 沒開。先啟動 Docker Desktop，等狀態綠燈再跑 `docker compose up`。

### 80 port 被佔用

將 `docker-compose.yml` 的 `"80:80"` 改為 `"8080:80"`，改用 <http://localhost:8080> 開啟；或關掉本機佔用 `:80` 的程式。

### backend 一起就退出（`near "(" syntax error`）

遷移檔誤放 Postgres 專用語法（`SERIAL`），SQLite 執行失敗。解法：僅保留 `migrations/001_init.sql` 自動執行，Postgres 版搬到 `postgres/schema.sql` 手動套用。

### `edition2024` 需新版 Cargo

舊 `rust:1.78` 建置失敗。解法：`server/Dockerfile` 改 `rust:1.89-slim` 後重建。

### nginx 啟動報 `host not found in upstream backend`

backend 尚未 healthy，nginx 先解析失敗即退出。解法：upstream 改名（`backend_up`）、`depends_on: backend healthy` + `restart: unless-stopped`。

### backend 一直 `starting`，非 healthy

`debian:bookworm-slim` 預設無 `wget`，healthcheck 永遠失敗。解法：`server/Dockerfile` 加裝 `wget`。

### `/docker` 全紅

先 `curl /nginx-health`：不通即 nginx 沒起，看 `docker compose ps`；若通則看 F12，確認 `/api/*` 是否誤打 `localhost:3000`（檢查 `.env.production` 是否為空字串重建）。

### `/tests` 顯示尚未執行

unit 需本地跑 `cargo test` 產生 `reports/unit.json` 才會顯示 8 passed（該檔被 `.gitignore` 忽略，clone 下來預設是空的）；system / e2e 需額外測試庫與瀏覽器環境，未在 Docker 內跑故為 null，屬正常。

### 資料庫 Volume 版本衝突

若 `db` 日誌出現 `database files are incompatible`，代表舊 `pgdata` 由不同 PG 大版本建立。開發環境可 `docker compose down -v` 重建（會刪資料）；需保留則用 `pg_dump` / 對應版本映像檔遷移。

---

## 安全性建議

本專案為教學 / 示範用途，正式環境建議再加強：

- 將 `POSTGRES_PASSWORD` 改以 Docker Secrets 或外部密鑰管理提供，避免明文放 `.env`。
- 只對外曝露 Nginx，其餘服務維持內網（本專案已落實）。
- 為 Nginx 加上 TLS/HTTPS（例如 Let's Encrypt）。
- 定期更新基礎映像檔（`node:18`、`rust:1.89`、`python:3.11`、`postgres:15`、`nginx:alpine`），修補已知漏洞。
- 視需求加入資源限制（`deploy.resources.limits`）與限流（`limit_req`）。
- 將 `pg_dump` 定期備份納入維運流程。
- 可用 Trivy / `docker scout` 掃描映像檔弱點。

---

## 學習紀錄

### Docker 核心概念

- **Image（映像檔）**：唯讀模板（如 `nginx:alpine`、`postgres:15-alpine`），由 Dockerfile 逐層建出。
- **Container（容器）**：映像檔的執行實體，彼此隔離；`docker ps` 看運行中，`docker images` 看本機有哪些包。
- **Volume（資料卷）**：持久化容器內資料，本專案 `pgdata` / `sololife_data` 重建後仍在；`docker volume ls` 可驗證。
- **Network**：服務名即主機名（`backend` 打 `db:5432` 即通），本專案用預設網橋，資料庫不對外曝露。
- **Compose 編排**：`docker-compose.yml` 管多容器啟動順序（`depends_on` + `healthcheck`），對應上課 `03-tool/03-docker` 最有用的三段：image / container 差異、Volume 持久化、depends_on + healthcheck。

### 常用指令（本專案實際用法）

| 指令 | 用途（本專案實例） |
| --- | --- |
| `docker ps` / `docker compose ps` | 確認 5 個是否 running / healthy |
| `docker images` | 確認 frontend 是否建好 |
| `docker compose logs [-f] [服務]` | backend 起不來時看是否 db 還沒好 |
| `docker compose exec` | `exec backend ls /app/data` 看 sqlite 檔 |
| `docker compose config` | 檢查 compose 寫錯（曾抓到 ports 錯誤） |
| `docker volume ls / inspect` | 確認 `pgdata` 重開仍在 |
| `curl` | 打 `/api/health`、`/api/db-ping`、`/py/health`、`/nginx-health` 四條 |

### 之前不足 7 點的補足

| 不足 | 補足方式 |
| --- | --- |
| 缺 Dockerfile | 補 `client` / `server` / `python` 共 3 份 |
| SQLite 不合規 | 加 `db`（postgres:15）+ `postgres/schema.sql`，python 先接上驗證 |
| 無 nginx | 加 `nginx/nginx.conf`，統一 `:80` 入口 |
| 非微服務 | 拆成 nginx / frontend / backend / python / db 共 5 個 |
| 無展示頁 | 加 `/docker`（5 張卡 + 架構條） |
| 無紀錄 | 即本文件 |
| env 寫死 | 前端分 `.env.development` / `.env.production`，後端走 `.env` + 預設值 |

未來待辦：後端全切 Postgres（約 50 處 `?` → `$n`）、system 測試改連 pg test 庫、e2e 對 `:80` 跑一次、加 CI（`cargo test` + `compose build`）。

---

## 附錄：SoloLife 原功能

SoloLife｜一人生活智慧管理系統，韓系簡約風。React 18 + TypeScript + Vite + Tailwind + React Router + Recharts + axios；後端 Rust + Axum 0.7 + Tokio + Serde + SQLx（sqlite）+ chrono；測試 `cargo test` / `pytest + httpx` / `Playwright`。

- 首頁 Dashboard：本月支出 / 剩餘預算 / 冰箱總數 / 即將到期、圓餅 + 長條圖、到期提醒、今日菜單、料理推薦。
- 生活記帳：收支 CRUD、日期 / 類別 / 關鍵字篩選、每月預算（80% 提醒 / 100% 超支）、統計。
- 智慧冰箱：食材 CRUD、搜尋 / 分類、`+1/-1`（不低於 0）、到期三態、FIFO 消耗。
- 一人料理：6 道一人份食譜 CRUD、推薦排序、完成料理 Transaction 扣庫存。
- 每週菜單：週一至週日 × 早 / 午 / 晚、可選外食、需求自動合併（只計算不扣庫存）。
- 購物清單：手動 CRUD、預估總金額、依菜單產生、完成購買 Transaction、防重複購買。
- 測試中心：讀 `reports/*.json` 顯示單元 / 系統 / E2E 總數 / 通過 / 失敗 / 通過率。

本地開發（不經 Docker）：

```bash
# 後端
$env:DATABASE_URL="sqlite://sololife.db"
cd server; cargo run
# 前端
cd client; npm install; npm run dev   # Vite :5173 → Axum :3000
# 測試
cd server; cargo test
cd tests/system; pytest -v
cd tests/e2e; npx playwright test
```

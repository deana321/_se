# FORME｜一人穿搭管理系統（W6 Docker 微服務版）

FORME 是一套韓系簡約風的個人穿搭管理網頁，以 Docker Compose 一鍵啟動 5 容器微服務架構（Nginx / React / Rust / Python / PostgreSQL）。從上傳自己的衣物、在工作台搭配造型、收藏到造型簿、排入穿搭日曆，到統計常穿單品與顏色，全部在瀏覽器完成。

## 線上展示版

<https://deana321.github.io/_se/homework/W6/>

GitHub Pages 只提供靜態網頁，此展示版以前端搭配瀏覽器 `localStorage` 模擬後端 API（內建 35 件目錄單品、2 套造型與日曆範例），任何人開啟網址即可直接操作；資料存在各自的瀏覽器，不會互相影響。完整 5 容器版本請下載專案後依下方「快速開始」啟動 Docker。

---

## 網頁功能

### 穿搭工作台（`/`）
- 以分類（上衣 / 下身 / 外套 / 鞋履 / 包款 / 配件）瀏覽衣櫃單品，可依顏色、季節、關鍵字搜尋篩選。
- 點選單品即可放上穿搭畫布（每個分類最多一件），可即時預覽、放大檢視、單獨取下。
- 為造型命名並「儲存造型」，或一鍵清空重新搭配；分類切換時自動保留已選單品。

### 我的衣櫃（`/wardrobe`）
- 檢視全部衣櫃單品（共 N 件），以格狀列表呈現分類、顏色、季節。
- 「新增單品」上傳照片（JPG / PNG / WebP，前端自動壓縮轉 JPEG）、設定名稱、分類、季節、顏色。
- 點擊單品可編輯或刪除；已被造型使用的單品會提示需先解除關聯。

### 造型簿（`/looks`）
- 收藏所有已儲存的造型，以完整穿搭預覽方式呈現。
- 可「以此重新搭配」帶回工作台修改，或「加入日曆」安排到指定日期。
- 可刪除造型；若已排入日曆會提示先移除紀錄。

### 穿搭日曆（`/calendar`）
- 月曆檢視每日穿搭安排，標示「○ 預計穿」與「● 已穿」。
- 點選日期可安排造型、改為預計穿 / 已穿、或移除紀錄；未來日期不可標記為已穿。
- 每天限一套造型；只有按下「已穿」才會計入統計。

### 穿搭統計（`/stats`）
- 彙整數據：已穿天數、穿過單品數、尚未穿過件數、衣櫃使用率。
- 「最常穿的單品」排行（前 6 名）與「常用配色」長條圖（每穿一件該顏色累計一次）。
- 列出「尚未穿過的單品」，點擊即可編輯。

### Docker 系統狀態（`/docker`）
- 即時檢查 5 個服務（Nginx / Frontend / Rust / Python / PostgreSQL）連線狀態與延遲，每 10 秒自動更新。
- 顯示請求路徑與資料庫單品數量，可手動「重新檢查」，用於確認微服務是否正常。

---

## 微服務架構

```text
瀏覽器
  │  http://localhost (:80)
  ▼
Nginx ──┬─ /          → frontend（React 靜態頁，Nginx serving）
        ├─ /api/      → backend（Rust Axum API，:3000）
        └─ /py/       → python（FastAPI 穿搭統計，:8000）
                        │
            Rust / Python → PostgreSQL（:5432）→ forme_pgdata 資料卷
```

| 服務 | 技術 | 說明 |
| --- | --- | --- |
| nginx | `nginx:alpine` | 唯一對外入口，反向代理 `/`、`/api/`、`/py/` |
| frontend | React 18 + TypeScript + Vite + React Router | 穿搭管理介面 |
| backend | Rust + Axum + SQLx | 衣櫃、造型、日曆 CRUD、照片存取、健康檢查 |
| python | Python 3.11 + FastAPI + psycopg | 從 PostgreSQL 計算穿搭統計 |
| db | PostgreSQL 16 | 持久化衣櫃資料，初始化於 `postgres/*.sql` |

---

## 快速開始

前置需求：Docker Desktop 已啟動（含 `docker compose`）。

```bash
# 建置並啟動全部服務
docker compose up -d --build

# 確認容器狀態（backend / db / python / frontend 應為 healthy）
docker compose ps
```

開啟瀏覽器：<http://localhost>

停止服務：

```bash
docker compose down        # 保留 Volume 資料
docker compose down -v     # 同時清除資料（慎用）
```

---

## API 一覽（皆經 Nginx 反向代理）

| 方法 | 路徑 | 說明 |
| --- | --- | --- |
| GET | `/nginx-health` | Nginx 存活檢查 |
| GET | `/api/health` | Rust 後端健康檢查 |
| GET | `/api/db-ping` | 資料庫連通與單品數量 |
| GET | `/api/wardrobe` | 取得衣櫃快照（單品、造型、日曆） |
| POST | `/api/items` | 新增單品（含照片） |
| PUT / DELETE | `/api/items/:id` | 更新 / 刪除單品 |
| GET | `/api/items/:id/photo` | 取得單品照片 |
| POST | `/api/looks` | 儲存造型（1–6 件單品） |
| DELETE | `/api/looks/:id` | 刪除造型 |
| PUT / DELETE | `/api/calendar/:day` | 安排 / 移除當日穿搭 |
| GET | `/py/health` | Python 服務健康檢查 |
| GET | `/py/stats` | 穿搭統計（天數、顏色、排行、未穿單品） |
| GET | `/frontend-health` | 前端靜態頁檢查（回傳含 FORME） |

---

## 專案結構

```text
W6/
├── docker-compose.yml       # 5 服務編排、healthcheck、Volume
├── .env / .env.example      # 環境變數（資料庫密碼、Port）
├── nginx/nginx.conf         # 反向代理設定
├── postgres/                # schema.sql、02_catalog.sql（初始資料）
├── client/                  # React 前端（Vite）
│   └── src/
│       ├── pages/           # Studio、Lookbook、Calendar、Insights、DockerStatus
│       ├── components/      # shared、ItemEditor
│       ├── services/api.ts  # API 呼叫與照片前處理
│       └── types.ts         # 分類、色票、型別
├── server/                  # Rust Axum 後端
│   └── src/main.rs、garments.rs、wardrobe.sql
├── python/                  # FastAPI 統計服務
│   └── app.py
├── tests/                   # system（pytest）、e2e（Playwright）
└── reports/                 # 測試報告（/tests 讀取）
```

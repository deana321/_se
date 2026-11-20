# SoloLife Docker 版

這個資料夾用 Docker 一次啟動 5 個服務。
展示頁：http://localhost/docker
compose 檔位置：`docker-compose.yml`
測試頁：http://localhost/tests

## 0. 這份文件在說什麼

這份文件用簡單的話說明 Docker 做了什麼。
每一章都用 SoloLife 當例子。
你照著做，就可以啟動整個系統。

## 1. 怎麼跑起來

前提：電腦有裝 Docker Desktop，而且已經按開，狀態是綠色。

步驟只有 3 步：

1. `docker compose up -d --build`
2. 開 http://localhost 看 SoloLife，開 http://localhost/docker 看 5 張綠卡
3. `docker compose down` 關掉。`docker compose down -v` 會連資料一起清掉，要小心。

驗證方法：跑 `docker compose ps`，5 個都要是 running 或 healthy。
如果有一個是 exited，去看 `docker compose logs 服務名`。

快速檢查 4 條，打開都該通：
`curl http://localhost/nginx-health` 回 ok。
`curl http://localhost/api/health` 回 status ok。
`curl http://localhost/api/db-ping` 回 status ok。
`curl http://localhost/py/health` 裡面有 postgres ok。

檔案放哪：
`docker-compose.yml` 在根目錄。`nginx/nginx.conf` 管轉發。`postgres/schema.sql` 是 postgres 表。
`client/Dockerfile`、`server/Dockerfile`、`python/Dockerfile` 各管一個服務。
`reports/unit.json` 是跑完 cargo test 生出來的，已經在裡面，/tests 看得到 8 passed。

## 2. 系統是什麼，裡面有誰

SoloLife 是一個給一個人住的人用的網站。
功能有 6 區：首頁、記帳、冰箱、料理、菜單、購物、測試中心。
例子：記一筆 100 元支出，會走前端 → nginx → 後端 → 資料庫。

5 個服務說明：

| 服務 | 用的 image | 做什麼 | 怎麼證明活著 |
|---|---|---|---|
| nginx | nginx:alpine | 收 :80 的要求，分給對的人 | 開 http://localhost/nginx-health 回 ok |
| frontend | 自己建，node:18 建好 | 顯示網頁 | 能看到首頁 |
| backend | 自己建，rust:1.89 建好 | 處理記帳、冰箱，Rust 寫的 | GET /api/health 回 ok |
| python | 自己建，python:3.11 | 回傳自己正常，會寫資料庫 | GET /py/health 回 ok |
| db | postgres:15-alpine | 存資料的資料庫 | python 回 postgres ok |

瀏覽器只碰 :80。其他 port 只在內部用。

系統架構：

瀏覽器 :80
→ nginx :80
→ / 給 frontend :80
→ /api/ 給 backend :3000
→ /py/ 給 python :8000
→ db postgres :5432

記帳一次經過的地方：
前端按儲存 → nginx 收 → backend 寫 SQLite → 回 ok → 前端更新。
python 每 10 秒被 /docker 問一次，問的時候寫一筆 system_pings 到 postgres，證明 postgres 能用。

檔案和資料放在哪：
sololife_data 放 sqlite 檔。pgdata 放 postgres 資料。reports 放 unit.json，後端讀這個給 /tests 看。
client/.env.development 是本地用，打 localhost:3000。client/.env.production 是 Docker 用，空字串走相對路徑。根目錄 .env 是密碼和網址，compose 用 env_file 讀。

## 3. Dockerfile 在做什麼

Dockerfile 是寫下做成一個 image 的步驟。

`client/Dockerfile`：
用 node:18，把網頁建好。再換 nginx 放檔案。
這樣最後的檔案很小。重點：建的時候把 VITE_API_URL 設成空字串，這樣會用相對路徑打 /api，nginx 才收得到。

`server/Dockerfile`：
用 rust:1.89 跑 cargo build --release。再搬到乾淨的 debian 跑。
有裝 ca-certificates。有開 reports 資料夾。

`python/Dockerfile`：
用 python:3.11-slim。裝 fastapi、uvicorn、psycopg。跑 app.py。
只做一件事：GET /health 回 ok，GET /health 會連 postgres 寫一筆 system_pings。

共同點：每份都有寫 WORKDIR、EXPOSE、CMD。
瘦身：3 個目錄都有 .dockerignore，node_modules、target、__pycache__ 不會送進 image。

完整目錄長這樣：
W6/docker-compose.yml
W6/.env、W6/.env.example
W6/nginx/nginx.conf
W6/postgres/schema.sql
W6/client/Dockerfile、.dockerignore、.env.development、.env.production、src/pages/DockerStatus.tsx
W6/server/Dockerfile、.dockerignore、src/main.rs、src/db.rs、src/routes/、migrations/001_init.sql
W6/python/Dockerfile、app.py、requirements.txt、.dockerignore
W6/reports/unit.json
W6/README.md

建置指令：
docker compose build 全部建。docker compose build backend 只建後端。
docker compose up -d 建完直接起。docker compose down 關。docker compose logs -f 看 log。
docker exec -it w6-backend-1 ls /app/data 看 sqlite 檔。docker exec -it w6-db-1 psql -U sololife 進 postgres。
docker volume ls 看 pgdata 和 sololife_data。docker volume inspect 看存在哪。

## 4. docker-compose.yml 在做什麼

這個檔案管 5 個服務怎麼一起啟動。也管網路和存資料的地方。

services 是服務清單。volumes 是存資料的地方。networks 沒有特別寫，就用內建的。

3 個重點：

1. depends_on 加 healthcheck：backend 要等 db 健康才啟動。不然 backend 一啟動就連不到資料庫，會直接關掉。
2. volumes pgdata：postgres 的資料放在這裡。重開電腦，昨天記的帳還在。sololife_data 放 sqlite 檔。
3. 密碼放 .env：POSTGRES_USER、POSTGRES_PASSWORD、POSTGRES_DB 寫在 .env，compose 用 env_file 讀入。沒有 .env 也能跑，會用預設值 sololife。不要把真的密碼交出去，交 .env.example 就好。

`nginx/nginx.conf`：
`/` 去 frontend_up:80。`/api/` 去 backend_up:3000。`/py/` 去 python_up:8000。`/nginx-health` 回 ok。
upstream 取不同名，避免和服務名搞混。nginx 等 backend healthy 才起，另加 restart，掛掉會自己重起。

5 個服務詳細設定：

| 服務 | image | 對外 port | 內部 port | volume | healthcheck | 啟動順序 |
|---|---|---|---|---|---|---|
| db | postgres:15-alpine | 無 | 5432 | pgdata:/var/lib/postgresql/data | pg_isready | 最先 |
| backend | 自己建 w6-backend | 無 | 3000 | sololife_data:/app/data，./reports:/app/reports | wget /api/health 含 ok | 等 db healthy |
| frontend | 自己建 w6-frontend | 無，經 nginx | 80 | 無 | 無 | 等 backend |
| python | 自己建 w6-python | 無 | 8000 | 無 | 無 | 等 db healthy |
| nginx | nginx:alpine | 80:80 | 80 | ./nginx/nginx.conf 只讀掛入 | 無，靠 restart | 等 backend healthy |

網路用內建 default。服務名就是主機名，backend 打 db:5432 就通。

環境變數都在 .env，compose 用 env_file 讀：
DATABASE_URL 是 sqlite 路徑。POSTGRES_URL 是 python 和 backend 讀的。POSTGRES_USER、POSTGRES_PASSWORD、POSTGRES_DB 預設都是 sololife。PORT 是 3000。ALLOW_TEST_RESET 是 0，測試才開 1。
沒有 .env 也能跑，會用 :- 預設值。交作業交 .env.example，不要交真的 .env。

## 5. postgres 從 SQLite 換過來改了什麼

現在的作法：主資料還在 SQLite，檔案放在 volume。這樣原來的功能和測試都不會壞。
postgres 已經在跑，python 會寫入 system_pings 證明 postgres 能用。
`postgres/schema.sql` 是準備好的 postgres 表，可以手動套用。

完整換過去要改的地方：

1. `Cargo.toml`：sqlx 把 sqlite 改成 postgres。
2. `db.rs`：SqlitePool 改成 PgPool，create_if_missing 拿掉，改連 POSTGRES_URL。
3. SQL 語法：AUTOINCREMENT 改 SERIAL。? 改 $1 $2。OR IGNORE 改 ON CONFLICT DO NOTHING。substr(date,1,7) 改 substring(date from 1 for 7)。
4. last_insert_rowid 改成 RETURNING id，再用 fetch_one 拿回來。
5. 動態 SQL 像 plans 的 date >= ? 要照順序編 $1 $2。
6. 本地還能用 sqlite，Docker 內用 postgres:// 開頭的網址，兩邊分開。
7. system 測試現在用 sqlite test.db，要改連 postgres test 庫，不然會測錯庫。

目前狀態：主庫 SQLite，postgres 由 python 證明。/api/health 回 db sqlite、db_ok true、postgres_configured true。/py/health 回 postgres ok。/docker 的 postgres 卡就是看這行。

## 6. 我學 Docker 記錄了什麼

1. docker ps：看現在有誰在跑。我用來看 5 個是不是都在。
2. docker images：看電腦裡有哪些包。我用來看 frontend 建好了沒。
3. docker compose logs：看出錯訊息。backend 起不來時，我用這個看到是 db 還沒好。
4. docker compose exec：進去容器裡看。用來看 sqlite 檔有沒有在 /app/data。
5. docker compose config：檢查 compose 寫錯沒。我用來抓過 ports 寫錯。
6. docker volume ls：看 pgdata 在不在。重開還在就是 volume 有用。
7. curl：打 API 看通不通。我用 curl http://localhost/api/health、/api/db-ping、/py/health、/nginx-health 四條。

build 很慢時，我用 logs 看卡在哪一層。port 被佔用時，把 compose 的 ports 改掉，或把本機的程式關掉。

上課 03-tool/03-docker 最有用的是三段：image 和 container 的差、volume 為什麼重開還在、compose 的 depends_on 和 healthcheck。

這次真的遇到的 4 個錯：

1. backend 建不起來，說 edition2024 需要新版 Cargo。
原因：Docker 用 rust:1.78，太舊。解法：改成 rust:1.89，重建就過。

2. backend 起來馬上關掉，說 near "(" syntax error，migration 2 失敗。
原因：002_pg.sql 放在 migrations，SQLite 也去跑，SERIAL 跑不動。解法：搬到 postgres/schema.sql，不自動跑。

3. nginx 起來馬上關掉，說 host not found in upstream backend。
原因：backend 還沒好，nginx 先去找，找不到就停。解法：upstream 改名，compose 加 depends_on backend healthy，加 restart。

4. backend 一直 starting，不是 healthy。
原因：healthcheck 用 wget，debian 沒裝。解法：Dockerfile 加裝 wget。

之前不足 7 點，現在怎麼解：

1. 缺 Dockerfile：補 3 個。
2. SQLite 不合：加 postgres 服務，加 postgres/schema.sql，python 先接上。
3. 無 nginx：加 nginx.conf，統一 :80。
4. 非微服務：拆成 5 個。
5. 無展示頁：加 /docker。
6. 無紀錄：就是這份文件。
7. env 寫死：改成相對路徑加 .env。前端加 .env.development 和 .env.production，本地用 localhost:3000，Docker 用空字串走 nginx。

## 7. 展示頁 /docker 說明

檔案是 `client/src/pages/DockerStatus.tsx`。有改 `App.tsx` 加路由，`Layout.tsx` 加連結，`api.ts` 加 3 個函式，`types.ts` 加型別。

頁面有 4 區：

1. 架構條：瀏覽器 :80 → nginx → frontend/backend/python → postgres。
2. 5 張卡：每張有燈、名稱、說明、延遲。
3. 判斷方式：nginx 通看 /api 有沒有回。backend 通看 /api/health。DB 通看 /api/db-ping 做 SELECT 1。python 通看 /py/health。
4. 環境表：顯示經由哪裡進入，更新時間。

10 秒自動更新一次。紅燈就去看 logs。資料都是打 API 拿到的，沒有寫死的。

前端改了 5 個檔：
App.tsx 加 Route /docker。Layout.tsx 加連結，用 Container 圖示。services/api.ts 加 dbPing 和 pyHealth，baseURL 沒設就用 localhost:3000，設空字串就用相對路徑。types.ts 加 ServiceCheck。新增 pages/DockerStatus.tsx，裡面有 StatusDot、ServiceCard、ArchBar，直接寫在同一檔。

後端改了 1 個檔：
src/main.rs 加 health 回 JSON，加 db_ping 做 SELECT 1。原來的 test_reports 和 test_reset 沒動。

測試案例現在的狀態：
單元 UT-01 到 UT-08 在 logic.rs，cargo test 8 passed，reports/unit.json 已生出。
系統 ST-01 到 ST-08 在 tests/system，要開測試庫跑，Docker 內還沒跑，所以 /tests 的 system 顯示尚未執行。
E2E-01 到 E2E-04 在 tests/e2e，要前後端都起再跑 playwright，Docker 內還沒跑，所以顯示尚未執行。

## 8. 驗收對照和故障排除

要求都有做到：

| 要求 | 在哪 | 狀態 |
|---|---|---|
| Dockerfile | 3 個，client/server/python 各一 | 有 |
| docker-compose.yml | 根目錄，一次起 5 個 | 有 |
| 微服務 | nginx、frontend、backend、python、db | 有 |
| nginx | nginx/nginx.conf，統一 :80 | 有，/nginx-health 通 |
| postgres | db 服務，python 寫 system_pings 證明 | 有，/py/health 顯示 postgres ok |
| node、rust、python | frontend 用 node 18，backend 用 rust 1.89，python 用 3.11 | 有 |
| 簡易網頁 | /docker 5 張卡 | 有，200 |
| README 記錄 | 就是這份 | 有 |

常見問題：

1. docker ps 說連不上。Docker Desktop 沒開，先開，等綠色。
2. 80 port 被佔用。把 compose 的 "80:80" 改成 "8080:80"，用 http://localhost:8080 開。
3. backend 一直 restarting。跑 docker compose logs backend，看是不是 db 還沒好，等 30 秒再看。
4. /docker 全紅。先看 /nginx-health 通不通，不通就是 nginx 沒起，先看 docker compose ps。
5. /tests 顯示尚未執行。system 和 e2e 還沒跑，unit 已經有 8 passed，是正常的。
6. curl /py/health 說 postgres fail。看 POSTGRES_URL 有沒有設對，db 有沒有 healthy，先跑 docker compose logs db。
7. 前端 /docker 200 但卡全紅。看瀏覽器 F12，/api/health 是不是打到 localhost:3000，production 該是相對路徑，檢查 .env.production 是不是空字串重建的。

未來要做的事：
1. 後端全轉 postgres，50 處問號改 $n。
2. system 測試改連 postgres test 庫，e2e 對 docker 的 :80 跑一次。
3. 加 CI，每次 push 跑 cargo test 和 compose build。
4. postgres 密碼改隨機，.env 不要進 git，已經有忽略，繼續保持。

## 9. 檔案清單

繳交的檔案：

1. `client/Dockerfile` 加 `client/.dockerignore` 加 `.env.development` 加 `.env.production`
2. `server/Dockerfile` 加 `server/.dockerignore`
3. `python/Dockerfile` 加 `python/app.py` 加 `python/requirements.txt` 加 `python/.dockerignore`
4. `docker-compose.yml` 加 `.env` 加 `.env.example`
5. `nginx/nginx.conf`
6. `postgres/schema.sql`
7. `client/src/pages/DockerStatus.tsx`
8. `reports/unit.json`
9. 這份 README.md

---

以下保留原 SoloLife 說明。

# SoloLife｜一人生活智慧管理系統

韓系簡約風。獨居者生活管理。React + Rust(Axum) + SQLite。單元/系統/E2E 三種自動化測試。

## 1. 專案介紹

SoloLife 整合生活記帳、智慧冰箱、一人料理、每週菜單、智慧購物清單、採購記帳連動與測試中心。
所有資料存於 SQLite。前端一律經 RESTful API 存取後端，不用假資料。
Docker 版加了 postgres 和 python，展示頁在 /docker。

## 2. 功能介紹

- 首頁 Dashboard：本月支出/剩餘預算/冰箱總數/即將到期、支出圓餅加每日長條、到期提醒、今日菜單、料理推薦
- 生活記帳：收支 CRUD、日期/類別/關鍵字篩選、每月預算（80% 提醒/100% 超支）、統計
- 智慧冰箱：食材 CRUD、搜尋/分類、+1/-1 增減（不低於 0）、到期三態、FIFO 消耗
- 一人料理：6 道一人份食譜、CRUD、推薦排序、完成料理 Transaction 扣庫存
- 每週菜單：週一到週日 x 早/午/晚、可選外食、需求自動合併、只計算不扣庫存
- 購物清單：手動 CRUD、預估總金額、依菜單自動產生、完成購買 Transaction、防重複購買
- 測試中心：讀取 reports/*.json 顯示單元/系統/E2E 總數/通過/失敗/通過率
- 容器系統：/docker 顯示 5 個服務狀態

## 3. 使用技術

- 前端：React 18 + TypeScript + Vite + Tailwind + React Router + Lucide + Recharts + axios
- 後端：Rust + Axum 0.7 + Tokio + Serde + SQLx(sqlite) + chrono + tower-http(cors)
- DB：SQLite（001_init.sql 自動遷移）加 postgres:15（postgres/schema.sql，python 先用）
- 測試：cargo test｜pytest + httpx｜Playwright + TypeScript

## 4. 系統架構

瀏覽器 :80 → nginx → frontend :80 / backend :3000 / python :8000 → postgres :5432
本地開發：Vite :5173 → Axum :3000 → sololife.db

## 5. 安裝環境

- Node.js 18 以上、Python 3.10 以上、Rust、Docker Desktop
- 驗證：rustc --version、node --version、python --version、docker --version

## 6. 啟動方法

Docker：`docker compose up -d --build`，開 http://localhost
本地後端：`$env:DATABASE_URL="sqlite://sololife.db"`，`cd server; cargo run`
本地前端：`cd client; npm install; npm run dev`

## 7. 資料庫說明

- 首次 cargo run 會跑 migrations/001_init.sql，建表加 6 道食譜
- Docker 內 sqlite 檔在 volume sololife_data，postgres 資料在 pgdata
- postgres/schema.sql 是 postgres 版，手動用 psql 套用

## 8. API 說明

| 方法 | 路徑 | 說明 |
|---|---|---|
| GET | /api/health | 狀態，含 db_ok |
| GET | /api/db-ping | SELECT 1，含延遲 |
| GET/POST | /api/transactions | 查詢/新增 |
| PUT/DELETE | /api/transactions/:id | 更新/刪除 |
| GET/PUT | /api/budget | 查詢/設定月預算 |
| GET | /api/statistics | 本月統計 |
| GET | /api/dashboard | 首頁聚合 |
| GET/POST | /api/ingredients | 查詢/新增 |
| PUT/DELETE | /api/ingredients/:id | 更新/刪除 |
| POST | /api/ingredients/:id/adjust | 增減 |
| GET/POST | /api/recipes | 查詢/新增 |
| GET | /api/recipes/recommendations | 推薦 |
| POST | /api/cooking/complete | 完成扣庫存 |
| GET/POST | /api/meal-plans | 查詢/新增 |
| GET/POST | /api/shopping-list | 查詢/新增 |
| POST | /api/shopping-list/generate | 菜單產生購物 |
| POST | /api/purchases | 完成購買四步 |
| GET | /api/test-reports | 讀 reports |
| GET | /py/health | python 狀態，經 nginx /py/ |

## 9. 測試執行

`cd server; cargo test`
`cd tests/system; pytest -v`
`cd tests/e2e; npx playwright test`

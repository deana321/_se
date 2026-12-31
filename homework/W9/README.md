# Life Atelier ✧ 個人生活設計室

> 韓系 Y2K × 古早味電腦桌面 × 電子手帳 —— 一個可以真正上線的個人手帳網站。

Life Atelier 是一台「只屬於一位主人」的粉紫色復古小電腦：訪客可以打開公開桌面逛逛、看看 6 款手帳表紙；主人登入後，則能擁有自己的私人桌面、書櫃、日曆、照片保險箱與資源回收筒。

- **只有一位管理員，不開放註冊**
- **公開區免登入**，私人手帳與照片一律需要密碼
- **前後端一體部署**：React 前端 + Cloudflare Workers API + D1 資料庫 + R2 檔案儲存

---

## 線上體驗

部署完成後，任何人都可以透過網址開啟：

**https://life-atelier.sphenoid-machine.workers.dev**

> 公開桌面可以直接瀏覽；「My Diary」與 `/desk` 私人桌面需要主人帳密，不對外開放。
> 目前線上展示站使用 Cloudflare 暫存帳號部署；登入、書櫃、日曆等功能已可使用，照片上傳（R2）需將帳號認領後建立 bucket 並重新部署。

### 展示用管理員帳密

- 帳號：`admin`
- 密碼：`AtelierW9-2026!`

> 僅供作業展示使用，請勿在站內填入真實個人隱私資料。

---

## 網頁功能介紹

### 🖥 公開桌面（免登入）

一打開網站，就是一台完整的 Y2K 復古電腦：螢幕外框、開機指示燈、跑馬燈、桌布、鍵盤、貼紙與訪客計數器。

| 功能 | 說明 |
|---|---|
| **復古視窗系統** | 桌面圖示點兩下就能開窗；視窗可拖曳移動、最小化、最大化、關閉，底部工作列可切換視窗 |
| **CRT 螢幕效果** | 掃描線、閃爍與暗角效果，按螢幕下方的電源鍵可開關 |
| **Welcome** | 歡迎視窗，快速帶你認識這個小世界 |
| **About** | 本站介紹與配備一覽 |
| **My Diary 🔒** | 私人日記入口；訪客只會看到「需要密碼」的閘門，按下後前往登入頁 |
| **Templates** | 6 款手帳表紙預覽：Daily Diary、Weekly Journal、Monthly Memories、Photo Diary、Travel Journal、Special Moments，每款都有不同紙張與版面 |
| **Gallery** | 試作品展示資料夾；主人的私人照片日記不會出現在這裡 |

### 📔 私人桌面（登入後）

登入後會進入 `/desk`，這是只屬於主人的復古電腦桌面。桌面圖示可以用滑鼠或手指拖曳搬移，位置、桌布與主題會自動存到雲端。

#### My Journals — 我的書櫃
- **封面／清單雙模式**：書櫃可切換封面書卡或清單檢視
- **搜尋、分類、收藏**：可依書名搜尋、依 6 種分類篩選、按 ★ 只看收藏
- **建立精靈**：3 步驟建立手帳 —— 選表紙 → 選紙（素色紙／花色圖案紙共 17 款）→ 輸入書名與分類
- **書本管理**：開啟閱讀、改名、複製整本手帳、加入最愛、移至回收筒
- **封面設定**：可從上傳的照片中挑一張當手帳封面

#### 📖 手帳閱讀器
- **單頁閱讀**：以 800 × 1130 標準頁面座標等比縮放顯示
- **換頁操作**：上頁／下頁按鈕、頁數顯示、輸入頁碼直接跳頁
- **換紙**：可單獨更換某一頁的紙張花色，不改動文字與照片位置
- **換封面**：從我的照片中選擇或移除封面
- 支援文字、照片（拍立得／底片邊框）、便條、貼紙等頁面元素渲染

#### 📅 My Calendar — 生活日曆
- 月曆檢視，可切換上／下個月
- 有紀錄的日期會標上小紅點
- 點選日期可查看當天對應的手帳紀錄

#### 📸 My Photos — 照片保險箱
- 上傳 PNG / JPG / WebP 圖片（單檔上限 8MB）
- 照片儲存在私有 R2 bucket，只能透過登入後的 Worker API 讀取
- 照片可作為手帳封面，享受「鎖在保險箱」的隱私保護

#### ✨ My Stickers — 點陣貼紙包
- 展示內建像素風貼紙（日記、相機、星星、愛心等）
- 顯示雲端素材分類（Girly、Retro Y2K、Dreamy、Photo Deco、Journal、Sparkle）

#### ⚙️ Settings — 桌面設定
- 4 種桌布：粉紫漸層、格子布、紫夜、牛奶白
- 2 種視窗主題：深粉、薰衣草
- 變更後防抖自動儲存至雲端，右上角顯示「已儲存 ✓」

#### 🗑️ Recycle Bin — 資源回收筒
- 刪除的手帳會先進入回收筒，可**還原**
- 也可選擇**永久刪除**（會再次確認，刪除後無法復原）

### 🔐 帳號與安全機制
- **單一管理員**：不開放註冊，密碼至少 10 碼
- **密碼雜湊**：使用 PBKDF2-SHA256 儲存，不存明文
- **Session 安全**：HttpOnly Cookie + 後端資料庫驗證 + CSRF Token
- **登入頻率限制**：10 分鐘內失敗 10 次會鎖定 15 分鐘
- **私有檔案保護**：R2 bucket 不公開，所有圖片都需登入並經 `/api/files/:id` 讀取
- **一次性初始化**：透過 `ADMIN_SETUP_TOKEN` 建立第一位管理員，建立後不可重複覆蓋

---

## 使用技術

| 層 | 技術 |
|---|---|
| 前端 | React 19、TypeScript、Vite 6、Tailwind CSS 3、React Router 7 |
| 後端 | Cloudflare Workers + TypeScript REST API |
| 資料庫 | Cloudflare D1（手帳、頁面、模板、設定、Session 等 metadata） |
| 檔案儲存 | Cloudflare R2（照片／封面本體，私有讀取） |
| 工具 | Wrangler 4、@cloudflare/vite-plugin、Konva（編輯器預留） |

---

## 專案結構

```text
W9/
├─ src/                    # React 前端
│  ├─ pages/               # 公開桌面、登入頁、私人桌面
│  ├─ components/          # 復古視窗、桌面圖示、貼紙、閱讀器、私人視窗
│  └─ lib/                 # API client 與模板資料工具
├─ worker/                 # Cloudflare Workers API 與認證邏輯
├─ shared/                 # 前後端共用型別與頁面內容驗證
├─ migrations/             # D1 資料庫 migration（0001～0003）
├─ scripts/                # 管理員初始化 SQL
├─ public/                 # 靜態資源（favicon 等）
├─ wrangler.jsonc          # Workers / D1 / R2 綁定設定
└─ vite.config.ts          # Vite + Cloudflare 外掛設定
```

---

## 本機執行

環境需求：Node.js 20 以上。

```powershell
npm install

# 套用本機 D1 migration
npm run db:migrate:local

# 啟動開發伺服器（含本機模擬的 Worker、D1、R2）
npm run dev
# 開啟 http://localhost:5173
```

> `/api/*` 會由同一個 Vite dev server 轉進 Worker，請用 `npm run dev`，不要只用 `vite preview`。

---

## 上傳 GitHub

```powershell
git init
git add .
git commit -m "feat: Life Atelier 個人生活設計室"
gh repo create W9 --public --source=. --push
```

`.gitignore` 已排除 `node_modules/`、`dist/`、`.wrangler/` 與 `.dev.vars*`，請勿把密碼、Token、`SESSION_SECRET` 上傳到 GitHub。

---

## 部署到 Cloudflare Workers

以下步驟會把完整功能（含登入、D1、R2）部署到免費方案可用的 Cloudflare Workers。

### 1. 登入 Cloudflare

```powershell
npx wrangler login
```

### 2. 建立 D1 資料庫

```powershell
npm run db:create
# 將回傳的 database_id 填入 wrangler.jsonc 的 d1_databases[0].database_id
```

### 3. 建立 R2 bucket

```powershell
npm run r2:create
# bucket 名稱需為 life-atelier-files，且保持私人（不可開公開讀取）
```

### 4. 套用遠端 migration

```powershell
npm run db:migrate:remote
```

### 5. 設定機密環境變數

```powershell
npx wrangler secret put ADMIN_SETUP_TOKEN   # 一次性初始化 Token（自行產生）
npx wrangler secret put SESSION_SECRET      # Session 簽名密鑰（32 字元以上隨機字串）
```

### 6. 建置並部署

```powershell
npm run deploy
# 等同 npm run build && wrangler deploy
```

部署後可驗證：

```powershell
curl https://life-atelier.<你的子網域>.workers.dev/api/health
curl https://life-atelier.<你的子網域>.workers.dev/api/templates
```

### 7. 初始化管理員（只需做一次）

```powershell
curl -X POST https://life-atelier.<你的子網域>.workers.dev/api/auth/setup `
  -H "content-type: application/json" `
  -d '{"username":"admin","password":"<至少10碼的密碼>","setupToken":"<ADMIN_SETUP_TOKEN>"}'
```

完成後即可從首頁的 **My Diary** 或 `/login` 登入私人桌面。若管理員已存在，API 會回傳 `409`，不會被覆蓋。

---

## 常見問題

| 問題 | 解法 |
|---|---|
| 本機 `/api/*` 回 404 | 確認使用 `npm run dev`，而非單獨執行 `vite preview` |
| 部署時 `database_id` 錯誤 | 先執行 `npm run db:create`，把 ID 填回 `wrangler.jsonc` |
| R2 圖片讀不到 | 確認 bucket 名稱為 `life-atelier-files`，且透過 `/api/files/:id` 讀取 |
| 登入回 429 | 10 分鐘內失敗 10 次會鎖 15 分鐘，可查 D1 的 `login_attempts` 表 |
| 手機上視窗太小 | 手機版會自動全螢幕顯示視窗並支援觸控拖曳 |
| 忘記管理員密碼 | 目前無線上重設功能，需重建 D1 資料或重新執行初始化流程 |

---

## 開發進度與已知限制

目前版本為 **V3**，已完成公開桌面、登入系統、私人桌面、模板書櫃、閱讀器、日曆、照片上傳、回收筒與桌面設定。

尚未完成（規劃中）：

- **V4**：Konva 手帳編輯器（打字、插入照片／貼紙、Undo/Redo、自動儲存）＋雙頁翻頁動畫
- **V5**：素材上傳與收藏、日曆寫入紀錄日期、便利貼與桌面小工具
- **V6**：歷史版本、全站 ZIP 備份／還原
- **V7**：PNG／PDF／A4／IG 尺寸輸出與完整測試

> 因此目前閱讀器是「可看、可換紙、可換封面、可跳頁」，但尚未提供直接在頁面上打字或插入貼紙的編輯器。

# 日子手帳 · diary-month-grid × Life Atelier

## 專案介紹

`W10` 資料夾包含兩部分內容：

- **月曆小工具（已實作）**：復古像素風月曆與日記小工具，可查看月份、在日期上記錄小記，並將月曆匯出成 PNG 圖片。對應 `src/`、`demo/`、`demo-dist/`、`tests/`、`dist/`。
- **手機照片手帳規劃（Life Atelier）**：以手機為主要操作裝置的生活照片手帳規劃、手機介面概念圖與整合需求，對應 `給W10/`。實際網頁程式可由下方的月曆展示頁延伸整合。

手機照片手帳的願景：使用者可以將不同日期拍攝的生活照片整理成手帳頁面，加入文字、貼紙與天氣資訊，之後再從日曆快速找回想回顧的頁面。網站採用韓系 Y2K 粉紫漸層、像素視窗、拍立得相框與紙張質感，讓整理照片不只是檔案管理，也像是在製作一本真正的生活手帳。

## 月曆小工具（已實作）

### 線上展示

將此專案上傳至 GitHub 後，可使用 GitHub Pages 公開展示網站，讓任何人直接透過瀏覽器開啟。

部署完成後，網站網址通常會是：

```text
https://你的GitHub帳號.github.io/你的Repository名稱/
```

### 網頁功能

- 顯示完整月曆，包含上個月與下個月的跨月日期。
- 支援週日或週一作為每週第一天。
- 可使用「上一個月」、「下一個月」與「今天」切換月份。
- 可選擇年份與月份，快速跳到指定日期。
- 自動標記今天的日期。
- 點選任一天新增、編輯或刪除日期小記。
- 小記與使用者偏好會儲存在瀏覽器的 `localStorage`，不會上傳到伺服器。
- 提供薰衣草、蜜桃粉、薄荷綠、晴空藍與奶油黃五種主題配色。
- 可將目前月曆與小記摘要下載為 PNG 圖片。
- 可查看目前月曆對應的 TypeScript 程式碼或 JSON 資料並複製。
- 支援桌面與手機版面配置。
- 提供最小化、最大化與使用說明視窗，呈現復古桌面作業系統風格。

### 使用方式

1. 開啟線上展示網站。
2. 點選月份標題，選擇想查看的年份與月份。
3. 點選月曆中的日期，輸入小記後按「儲存小記」。
4. 使用右側設定切換每週開始日或主題配色。
5. 按「下載 PNG」將目前月曆匯出成圖片。

### 本機執行

需求：Node.js 22.12 以上或 Node.js 24。

```sh
npm ci
npm run dev
```

接著開啟 <http://127.0.0.1:5210/>。

### 建置與測試

```sh
# 編譯月曆函式庫
npm run build

# 執行測試
npm test

# 建立可部署的靜態展示網站
npm run build:demo
```

`npm run build:demo` 會將網站輸出到 `demo-dist/` 資料夾。由於 Vite 已設定相對路徑，建置結果可直接放在 GitHub Pages 的子路徑中使用。

### GitHub Pages 部署

#### 方法一：直接發布 `demo-dist/`

如果只需要公開目前已建置的網站，可以將 `demo-dist/` 設定為 GitHub Pages 的發布來源：

1. 將專案推送到 GitHub repository。
2. 在本機執行 `npm run build:demo`。
3. 將更新後的 `demo-dist/` 一起提交並推送。
4. 開啟 repository 的 **Settings > Pages**。
5. 在 **Build and deployment** 選擇 **Deploy from a branch**。
6. 選擇包含網站檔案的 branch 與資料夾後按 **Save**。

#### 方法二：發布 repository 根目錄

若希望 GitHub Pages 直接從 branch 的根目錄提供網站，可將 `demo-dist/` 內的檔案複製到發布資料夾，並確認 `index.html` 位於發布來源的最上層。每次修改原始碼後，都要重新執行：

```sh
npm run build:demo
```

## 手機照片手帳（Life Atelier 規劃）

`給W10/` 內含功能規劃與手機介面概念圖，尚未包含可直接執行的前端程式碼。詳細開發需求請見 [`給W10/手帳整合規劃.md`](https://github.com/deana321/_se/blob/main/homework/W10/給W10/手帳整合規劃.md)。

### 網站功能

- **照片整理**：從手機一次選取多張照片，依拍攝日期分組。
- **手動補日期**：沒有拍攝日期的圖片可以手動指定日期。
- **手帳管理**：建立不同主題的手帳，例如「週末散步」。
- **版面模板**：使用 Photo Diary 等模板製作照片頁面。
- **照片排版**：將照片放入相框，並拖曳、縮放或旋轉位置。
- **文字與貼紙**：加入手寫感文字、像素貼紙與紙膠帶裝飾。
- **天氣小卡**：依紀錄日期與地點加入歷史天氣及氣溫。
- **自動儲存**：保存照片位置、角度、文字與貼紙等編輯內容。
- **日曆回顧**：點選日曆日期，直接開啟該日期對應的手帳頁。
- **匯出分享**：將單頁匯出為 PNG，或匯出整本手帳為 PDF。
- **私人資料**：手帳內容預設只在自己的帳號中使用，也可以只分享選定的單頁成品。

### 使用流程

1. 開啟 `My Journals`，新增一本手帳並選擇頁面模板。
2. 在 `My Photos` 依拍攝日期選取照片，沒有日期的照片可手動補上。
3. 將照片放入頁面，加入標題、文字、貼紙與天氣小卡。
4. 設定這一頁的「紀錄日」，等待顯示「已儲存」。
5. 下次從 `My Calendar` 點選日期，即可回到指定的手帳頁繼續編輯或翻閱。
6. 預覽完成的頁面後，可以下載 PNG 或使用手機分享功能。

### 手機操作概念圖

![手機操作流程：依日期選照片、編輯手帳頁、從日曆找回頁面](https://raw.githubusercontent.com/deana321/_se/main/homework/W10/給W10/mobile-flow.svg)

### 技術規劃

- 前端：React、TypeScript、Vite、Tailwind CSS
- 觸控排版：Konva
- 照片拍攝日期：瀏覽器 File API、exifr
- 天氣資料：[Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api)
- 像素貼紙：[Iconify Pixelarticons](https://iconify.design/)
- 手機分享：Web Share API
- 雲端儲存規劃：Cloudflare Workers、D1、R2

### GitHub 線上發布

GitHub Pages 只能直接發布已完成建置的靜態網站；目前 Life Atelier 部分僅為規劃文件，不能單獨作為可操作的網頁發布。完成前端程式後，可依下列方式發布：

1. 將前端專案推送到 GitHub repository。
2. 執行 `npm install` 安裝相依套件。
3. 執行 `npm run build` 產生 `dist` 建置資料夾。
4. 在 repository 的 **Settings → Pages** 將發布來源設定為 GitHub Actions。
5. 使用 GitHub Actions 將 `dist` 部署到 GitHub Pages。

發布後即可透過 `https://<GitHub帳號>.github.io/<repository名稱>/` 開啟網站。

### 目前進度

- [x] 完成照片手帳需求規劃
- [x] 完成手機操作流程概念圖
- [ ] 完成照片批次匯入與日期分組
- [ ] 完成手帳頁編輯與儲存
- [ ] 完成日曆與手帳頁連結
- [ ] 完成 PNG、PDF 匯出與手機分享
- [ ] 部署至 GitHub Pages

## 專案結構

```text
src/             月曆函式庫核心程式
demo/            互動展示頁原始碼
demo-dist/       Vite 建置後的靜態網站
tests/           月曆邏輯測試
dist/            TypeScript 函式庫編譯結果
給W10/           手機照片手帳（Life Atelier）整合規劃與概念圖
```

## 技術

- TypeScript
- Vite
- HTML、CSS、原生 DOM API
- Browser `localStorage`
- MIT License

## 注意事項

小記只會儲存在目前瀏覽器與目前網站來源的 `localStorage` 中。清除瀏覽器網站資料、換瀏覽器或換裝置後，小記不會同步過去。

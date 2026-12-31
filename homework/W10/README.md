# 日子手帳 · diary-month-grid

一個可在瀏覽器中使用的復古像素風月曆與日記小工具。使用者可以查看月份、在日期上記錄小記，並將月曆匯出成 PNG 圖片。

## 線上展示

將此專案上傳至 GitHub 後，可使用 GitHub Pages 公開展示網站，讓任何人直接透過瀏覽器開啟。

部署完成後，網站網址通常會是：

```text
https://你的GitHub帳號.github.io/你的Repository名稱/
```

## 網頁功能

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

## 使用方式

1. 開啟線上展示網站。
2. 點選月份標題，選擇想查看的年份與月份。
3. 點選月曆中的日期，輸入小記後按「儲存小記」。
4. 使用右側設定切換每週開始日或主題配色。
5. 按「下載 PNG」將目前月曆匯出成圖片。

## 本機執行

需求：Node.js 22.12 以上或 Node.js 24。

```sh
npm ci
npm run dev
```

接著開啟 <http://127.0.0.1:5210/>。

## 建置與測試

```sh
# 編譯月曆函式庫
npm run build

# 執行測試
npm test

# 建立可部署的靜態展示網站
npm run build:demo
```

`npm run build:demo` 會將網站輸出到 `demo-dist/` 資料夾。由於 Vite 已設定相對路徑，建置結果可直接放在 GitHub Pages 的子路徑中使用。

## GitHub Pages 部署

### 方法一：直接發布 `demo-dist/`

如果只需要公開目前已建置的網站，可以將 `demo-dist/` 設定為 GitHub Pages 的發布來源：

1. 將專案推送到 GitHub repository。
2. 在本機執行 `npm run build:demo`。
3. 將更新後的 `demo-dist/` 一起提交並推送。
4. 開啟 repository 的 **Settings > Pages**。
5. 在 **Build and deployment** 選擇 **Deploy from a branch**。
6. 選擇包含網站檔案的 branch 與資料夾後按 **Save**。

### 方法二：發布 repository 根目錄

若希望 GitHub Pages 直接從 branch 的根目錄提供網站，可將 `demo-dist/` 內的檔案複製到發布資料夾，並確認 `index.html` 位於發布來源的最上層。每次修改原始碼後，都要重新執行：

```sh
npm run build:demo
```

## 專案結構

```text
src/             月曆函式庫核心程式
demo/            互動展示頁原始碼
demo-dist/       Vite 建置後的靜態網站
tests/           月曆邏輯測試
dist/            TypeScript 函式庫編譯結果
```

## 技術

- TypeScript
- Vite
- HTML、CSS、原生 DOM API
- Browser `localStorage`
- MIT License

## 注意事項

小記只會儲存在目前瀏覽器與目前網站來源的 `localStorage` 中。清除瀏覽器網站資料、換瀏覽器或換裝置後，小記不會同步過去。

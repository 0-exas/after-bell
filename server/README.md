# 遊戲天堂本機伺服器

直接雙擊根目錄的 `index.html` 即可看首頁與六款介紹。要驗收資料庫連線，在專案根目錄開啟 PowerShell，使用 Node.js 20 以上版本。本案實測使用 Node.js 22.16.0。

```powershell
Set-Location server
npm.cmd ci
npm.cmd test
npm.cmd start
```

首次安裝或鎖定檔變動後才需執行 `npm.cmd ci`。啟動後開啟 [首頁](http://127.0.0.1:8765/) 或 [遊戲資料](http://127.0.0.1:8765/api/games)。按 Ctrl+C 停止。若舊預覽工具已佔用 8765，可先設定 `$env:PORT = '8766'`。

## 資料與部署範圍

- Express 預設只在本機 127.0.0.1 監聽，在 Render 上自動改用 0.0.0.0。可用環境變數 `HOST` 和 `PORT` 調整。只公開 `index.html`、角色播放器與 `dist/`，「後台」連不到。勿直接將整個專案根目錄設為公開目錄。
- 遊戲清單由 NeDB 的維護分支 `@seald-io/nedb` 存在 `server/data/games.db`。空庫才從 `dist/games.js` 寫入六筆，重啟保留已有資料。更改本機清單不會自動覆蓋已建好的資料庫。資料庫與依賴資料夾不提交至 Git。
- 首頁使用 Vue 3 顯示清單。網頁透過 `GET /api/games` 讀取資料，縮圖按遊戲代號對應本機圖像。直接開檔、請求失敗、逾時或資料格式錯誤時顯示本機清單。工作室只在本機開檔使用，伺服器沒有寫入分鏡的介面。
- 部署到可執行 Node.js 的環境時，保留 `index.html`、`dist/`、`設計素材/Presario 電腦角色/角色播放器.js`、`server/` 的程式及套件清單和鎖定檔。從 `server/` 安裝並啟動。使用單一服務程序並為 `server/data/` 配置持久儲存與備份，避免重新部署時遺失資料。純靜態空間只能使用本機清單。

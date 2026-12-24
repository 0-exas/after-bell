# After Bell｜遊戲天堂

放學鐘響後的電腦課。按下舊電腦的開機鍵，往下捲會重溫 2005 到 2012 年的小遊戲時代，最後從六片光碟挑一片放進主機，直接在螢幕裡玩。

六款遊戲是小朋友下樓梯、黃金礦工、冰塔跳躍、踩地雷、皮卡丘打排球、狂扁小朋友。畫面與程式都重新製作，沒有使用原作的檔案。

建議用電腦版 Chrome 或 Edge 開啟，並允許聲音。

## 使用技術

- **前端**　HTML、CSS、JavaScript，Three.js 顯示立體電腦與光碟，GSAP 控制捲動，Vue 顯示遊戲目錄
- **後端**　Node.js 與 Express 提供網頁，NeDB 存放六款遊戲的資料，網頁從 `GET /api/games` 讀取
- **模型**　舊電腦用 Blender 製作

## 資料夾

| 位置 | 內容 |
| --- | --- |
| `index.html` | 網頁入口 |
| `dist/` | 網頁的程式、樣式、字型、遊戲與音樂 |
| `設計素材/` | 立體電腦的模型與播放程式 |
| `server/` | Node.js 伺服器與測試 |

## 在自己的電腦執行

需要 Node.js 20 以上，本專案以 22.16.0 測試。

```
npm ci --prefix server
npm start --prefix server
```

接著開啟 <http://127.0.0.1:8765/>。只想看網頁也可以直接雙擊 `index.html`。

## 部署到 Render

| 欄位 | 填入 |
| --- | --- |
| Language | Node |
| Root Directory | 留空 |
| Build Command | `npm ci --prefix server` |
| Start Command | `npm start --prefix server` |

不需要設定環境變數。資料庫會在啟動時依 `dist/games.js` 自動建立，網站只讀取、不寫入，所以伺服器重新啟動不會遺失內容。

## 素材與授權

- 背景音樂（首頁的 Soft Interface 與六款遊戲各一首）由作者以 Google Gemini 生成，遊戲音樂另經剪接與調音，六款光碟封面插圖以 AI 生成。
- [Three.js](https://threejs.org/)（MIT）、[Vue](https://vuejs.org/)（MIT）、[GSAP](https://gsap.com/)（GSAP Standard License）、[React Bits](https://reactbits.dev/)（MIT＋Commons Clause）。
- 踩地雷規則引擎出自 [1cto/minesweeper](https://github.com/1cto/minesweeper)（MIT）。`dist/遊戲/下樓梯` 收錄 [iPel/NS-SHAFT](https://github.com/iPel/NS-SHAFT)（Apache-2.0）。
- 字型 Chiron GoRound TC、Chiron Hei HK、Rubik、Instrument Serif 等採 SIL OFL 1.1。
- 授權全文放在各自的資料夾。六款遊戲的原作名稱與權利屬原作者，本站為課堂作品，與原作者沒有合作關係。

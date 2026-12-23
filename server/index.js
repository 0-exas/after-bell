'use strict';
const path = require('node:path');
const express = require('express');
const Datastore = require('@seald-io/nedb');
const games = require('../dist/games.js');
const root = path.resolve(__dirname, '..');

async function createApp(dataDir = path.join(__dirname, 'data')) {
  const db = new Datastore({ filename: path.join(dataDir, 'games.db') });
  await db.loadDatabaseAsync();
  await db.ensureIndexAsync({ fieldName: 'key', unique: true });
  if (await db.countAsync({}) === 0) {
    await db.insertAsync(games.map((game, order) => ({ ...game, order })));
  }

  const app = express();
  app.disable('x-powered-by');
  app.get('/api/games', async (req, res) => {
    const items = await db.findAsync({}, { _id: 0, order: 0 }).sort({ order: 1 });
    res.set('Cache-Control', 'no-store').json(items);
  });
  // 只對外提供觀眾版需要的檔案。「後台」、原始模型、工作文件和資料庫都留在伺服器。
  app.use('/dist', express.static(path.join(root, 'dist'), { index: false }));
  for (const file of [
    'index.html', '設計素材/Presario 電腦角色/角色播放器.js', '設計素材/Presario 電腦角色/角色播放器-手機.js'
  ]) {
    const route = '/' + file.split('/').map(encodeURIComponent).join('/');
    app.get(file === 'index.html' ? ['/', route] : route, (req, res) => res.sendFile(file, { root }));
  }
  app.use((error, req, res, next) => {
    console.error(error);
    res.sendStatus(error.status || 500);
  });
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8765);
  // 自己的電腦只開給本機。Render 會自動帶 RENDER 這個變數，那時才開放外部連線。
  const host = process.env.HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1');
  const fail = error => { console.error('伺服器沒有啟動：', error.message); process.exit(1); };
  // Express 5 啟動失敗也會呼叫這個函式，要先看有沒有錯，否則會誤報成功。
  createApp().then(app => app.listen(port, host, error => {
    if (error) return fail(error);
    console.log(`遊戲天堂 http://${host}:${port}/`);
  })).catch(fail);
}
module.exports = createApp;

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const createApp = require('./index');
const games = require('../dist/games');

test('首次建檔、重啟、API 及公開範圍', async t => {
  const data = await fs.mkdtemp(path.join(os.tmpdir(), 'meadow-db-'));
  t.after(() => fs.rm(data, { recursive: true, force: true }));
  for (let run = 0; run < 2; run++) {
    const app = await createApp(data);
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const get = file => fetch('http://127.0.0.1:' + server.address().port + '/' + file);
    try {
      assert.deepEqual(await (await get('api/games')).json(), games);
      assert.ok((await fs.stat(path.join(data, 'games.db'))).size > 0);
      for (const file of ['', 'dist/games.js', 'dist/螢幕草丘.js', 'dist/六盒環繞/盒內/gold-紙雕.js', '設計素材/Presario 電腦角色/角色播放器.js', '設計素材/Presario 電腦角色/角色播放器-手機.js']) {
        const response = await get(file);
        assert.equal(response.status, 200, file);
        await response.body.cancel();
      }
      for (const file of ['server/data/games.db', 'server/index.js', '.git/config', '後台/工作室.html', '後台/工作室/載入.js', '專案文件/過程.md', '設計素材/Presario 電腦角色/Presario 5000.blend']) {
        assert.equal((await get(file)).status, 404, file);
      }
    } finally {
      await new Promise(resolve => server.close(resolve));
    }
  }
});

test('連接埠被佔用時要報錯，不能說已啟動', async () => {
  const busy = require('node:net').createServer();
  await new Promise(resolve => busy.listen(0, '127.0.0.1', resolve));
  try {
    const run = require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, 'index.js')], {
      env: { ...process.env, HOST: '127.0.0.1', PORT: String(busy.address().port) }, encoding: 'utf8', timeout: 20000
    });
    assert.equal(run.status, 1);
    assert.doesNotMatch(run.stdout, /http:/);
  } finally {
    await new Promise(resolve => busy.close(resolve));
  }
});

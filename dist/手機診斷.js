// 手機逐項診斷。只有網址加 ?check=2 才會載入，數字只顯示在畫面上，不會傳出去。
// 用法：開網頁、按電源開機，之後手機不要碰，約兩分鐘後表格出現「完成」再截圖。
// 做法：停在三個位置小幅來回捲，每次只關掉一樣東西，看每格少花幾毫秒。省得越多，那一樣越值得減輕。
(() => {
  const Q = window.Quality, spots = [10, 40, 80], HOLD = 2100, SETTLE = 350, only = new URLSearchParams(location.search).get('spots');
  if (only) spots.splice(0, 9, ...only.split(',').map(Number));
  Q.hold = true;
  // 每格真正在算的時間：把所有逐格工作的耗時加總。
  let work = 0;
  const next = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = f => next(now => { const a = performance.now(); try { f(now); } finally { work += performance.now() - a; } });
  // 停住某張畫布：不再送出任何繪製，畫面留在最後一格。
  const mute = new Set(), still = new Set(), GL = WebGL2RenderingContext.prototype;
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'clear', 'blitFramebuffer', 'generateMipmap', 'bufferSubData', 'texSubImage2D']) {
    const run = GL[name], data = /Sub/.test(name);
    GL[name] = function (...a) { if (mute.has(this.canvas) || data && still.has(this.canvas)) return; return run.apply(this, a); };
  }
  const $ = id => document.getElementById(id), all = () => ['meadow', 'neon-field', 'blue-rays', 'light-flow', 'hill-actor', 'memory-title', 'disc-title', 'ending'].map($).filter(Boolean);
  let actor, image, noFlare = false;
  (window.MeadowActorExtensions ||= []).push(ctx => {
    const r = actor = ctx.renderer, aim = r.setRenderTarget, render = r.render;
    r.setRenderTarget = function (t, ...a) { if (t?.samples > 1 && t.stencilBuffer) image = t; return aim.call(this, t, ...a); };
    r.render = function (o, ...a) { if (noFlare && o.material?.uniforms?.uStreakScale) return; return render.call(this, o, ...a); };
  });
  const freeze = (...ids) => () => { const c = ids.map($).filter(Boolean); c.forEach(x => mute.add(x)); return () => c.forEach(x => mute.delete(x)); };
  const level = (density, wall) => () => { const old = [Q.density, Q.wall]; [Q.density, Q.wall] = [density, wall]; dispatchEvent(new Event('qualitychange')); return () => { [Q.density, Q.wall] = old; dispatchEvent(new Event('qualitychange')); }; };
  const style = css => () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); return () => s.remove(); };
  const plain = () => () => {};
  // 把某個物件的一個值固定住，別人改了也沒用，放開後照常。
  const pin = (owner, key, value) => { const old = owner[key]; Object.defineProperty(owner, key, { configurable: true, enumerable: true, get: () => value, set() {} }); return () => { delete owner[key]; owner[key] = old; }; };
  let noFilm = false;
  const paint2d = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (...a) { if (noFilm && this.canvas === window.Home?.windowCanvas) return; return paint2d.apply(this, a); };
  const tests = [
    ['基準', plain],
    ['字符牆 停住', freeze('neon-field')],
    ['字符牆 改回214畫法', () => { Q.whole = true; return () => { Q.whole = false; }; }],
    ['光束 停住', freeze('blue-rays')],
    ['電腦 停住', freeze('hill-actor')],
    ['電腦 不更新影子', () => { const s = actor.shadowMap, r = s.render; s.render = () => {}; return () => { s.render = r; }; }],
    ['電腦 不做反鋸齒', () => { if (!image) return () => {}; const n = image.samples; image.samples = 0; image.dispose(); return () => { image.samples = n; image.dispose(); }; }],
    ['電腦 不做星芒', () => { noFlare = true; return () => { noFlare = false; }; }],
    ['電腦 不更新透光', () => pin(actor, 'reuseOpaque', true)],
    ['螢幕草丘 停住', () => { noFilm = true; const free = pin(Home, 'windowRevision', Home.windowRevision); return () => { free(); noFilm = false; }; }],
    ['基準', plain],
    ['電腦 不搬資料', () => { still.add($('hill-actor')); return () => still.clear(); }],
    ['大標片名 停住', freeze('memory-title', 'disc-title')],
    ['底層夜色 停住', freeze('meadow')],
    ['玻璃按鈕 不模糊', style('*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}')],
    ['解析度 降到1', level(1, .6)],
    ['全部畫布 停住', () => { const c = all(); c.forEach(x => mute.add(x)); return () => mute.clear(); }],
    ['全部畫布 藏起', () => { const c = all(), off = style('canvas{visibility:hidden!important}')(); c.forEach(x => mute.add(x)); return () => { mute.clear(); off(); }; }],
    ['基準', plain]
  ];
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;z-index:99;left:8px;top:64px;margin:0;padding:8px 10px;border-radius:8px;background:#020618f2;color:#dfe9ff;font:10.5px/1.45 Menlo,Consolas,monospace;white-space:pre;pointer-events:none';
  box.textContent = `第 ${Q.version} 版 逐項診斷\n請按電源開機，之後不要碰畫面`;
  addEventListener('DOMContentLoaded', () => document.body.append(box));
  if (document.body) document.body.append(box);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // 量一段：回傳去掉最快與最慢 5% 後的每格平均，與其中真正在算的部分。
  const measure = at => new Promise(done => {
    const gaps = [], y = HomeScroll.length() * at / 100, sway = innerHeight * .22;
    let begin = 0, last = 0, busy = 0;
    next(function run(now) {
      begin ||= now;
      if (now - begin > SETTLE) { if (last) { gaps.push(now - last); busy += work; } last = now; }
      work = 0;
      if (now - begin > HOLD) {
        const s = gaps.sort((a, b) => a - b), cut = Math.floor(s.length * .05), mid = s.slice(cut, s.length - cut);
        return done({ gap: mid.reduce((a, b) => a + b, 0) / mid.length, busy: busy / gaps.length });
      }
      HomeScroll.jump(y + sway * Math.sin((now - begin - SETTLE) / (HOLD - SETTLE) * Math.PI * 2));
      next(run);
    });
  });
  (async () => {
    while (!window.MeadowScore?.active || !window.HomeScroll || !actor || HomeScroll.length() < innerHeight * 2) await wait(300);
    for (let n = 4; n; n--) { box.textContent = `第 ${Q.version} 版 逐項診斷\n${n} 秒後開始，約兩分鐘，請不要碰畫面`; await wait(1000); }
    // 和使用者實測時自動降到的那一級相同，三次比較才對得起來。
    level(Math.min(Q.density, 1.25), Math.min(Q.wall, .7))();
    const out = spots.map(() => []);
    const wide = s => s + '　'.repeat(Math.max(0, 11 - [...s].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 1 : .5), 0))) + (([...s].filter(c => c.charCodeAt(0) < 256).length % 2) ? ' ' : '');
    const show = end => {
      const base = out.map(o => { const b = tests.map((t, i) => t[0] === '基準' && o[i]).filter(Boolean); return b.length && { gap: b.reduce((n, x) => n + x.gap, 0) / b.length, busy: b.reduce((n, x) => n + x.busy, 0) / b.length, off: Math.max(...b.map(x => x.gap)) - Math.min(...b.map(x => x.gap)) }; });
      const line = (name, f) => wide(name) + out.map((o, i) => (f(o, i) ?? '·').toString().padStart(6)).join('');
      box.textContent = `第 ${Q.version} 版 逐項診斷　${end ? '完成，請截圖' : '進行中，不要碰畫面'}\n` + line('捲動位置', (o, i) => spots[i] + '%') + '\n' +
        line('每格毫秒', (o, i) => base[i] && base[i].gap.toFixed(0)) + '\n' + line('其中在算', (o, i) => base[i] && base[i].busy.toFixed(0)) + '\n' + line('量測誤差', (o, i) => base[i] && '±' + (base[i].off / 2).toFixed(0)) +
        '\n關掉後每格省下（毫秒）\n' + tests.map((t, k) => t[0] === '基準' ? '' : line(t[0], (o, i) => o[k] && base[i] && (base[i].gap - o[k].gap).toFixed(1)) + '\n').join('') +
        `解析度 ${Q.density}　牆 ${Q.wall}　畫布 ${$('hill-actor').width}×${$('hill-actor').height}\n${/OS [\d_]+/.exec(navigator.userAgent)?.[0] || ''} ${/(CriOS|Version|Chrome)\/[\d.]+/.exec(navigator.userAgent)?.[0] || ''}`;
    };
    for (let i = 0; i < spots.length; i++) for (let k = 0; k < tests.length; k++) {
      let undo = () => {};
      try { undo = tests[k][1](); out[i][k] = await measure(spots[i]); } catch (e) { console.error(tests[k][0], e); } finally { undo(); }
      // 還原後先正常畫幾格，下一項才不會接到沒畫好的畫面。
      Q.again = true; await wait(150);
      show(false);
    }
    show(true);
    window.PhoneReport = out;
  })();
})();

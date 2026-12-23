// 手機實測面板。只有網址加 ?check=1 才會載入，數字只顯示在畫面上，不會傳出去。
// 用法：開機後從頁首慢慢捲到底，再截圖。每一行是一段的「中位／較慢的 5%」毫秒數，16 約每秒 60 格，33 約每秒 30 格。
(() => {
  const box = document.createElement('pre'), parts = Array.from({ length: 10 }, () => []), rest = [];
  box.style.cssText = 'position:fixed;z-index:99;right:8px;top:120px;margin:0;padding:8px 10px;border-radius:8px;background:#020618d9;color:#dfe9ff;font:11px/1.5 Consolas,monospace;pointer-events:none';
  box.textContent = `第 ${Quality.version} 版\n開機後開始量`;
  if (document.body) document.body.append(box); else addEventListener('DOMContentLoaded', () => document.body.append(box));
  let last = 0, shown = 0, spot = 0, moved = 0;
  const say = d => { if (d.length < 12) return d.length ? ` 只有 ${d.length} 格` : '  —'; const s = [...d].sort((a, b) => a - b); return s[s.length >> 1].toFixed(0).padStart(3) + ' /' + s[Math.floor(s.length * .95)].toFixed(0).padStart(4); };
  requestAnimationFrame(function run(now) {
    requestAnimationFrame(run);
    const gap = now - last; last = now;
    if (!window.MeadowScore?.active || document.hidden || gap > 1000) return;
    const t = MeadowScore.time;
    if (Math.abs(t - spot) > .001) { spot = t; moved = now; }
    // 正在捲的時候記到所在段落，停著的另外算。
    const list = now - moved < 150 ? parts[Math.min(9, Math.floor(t / 10))] : rest;
    list.push(gap); if (list.length > 900) list.shift();
    if (now - shown < 500) return; shown = now;
    const actor = document.getElementById('hill-actor');
    box.textContent = `第 ${Quality.version} 版\n捲動時（毫秒）\n` + parts.map((d, i) => String(i * 10).padStart(3) + '% ' + say(d)).join('\n') +
      '\n停著 ' + say(rest) + `\n解析度 ${Quality.density}　牆 ${Quality.wall}\n畫布 ${actor.width}×${actor.height}`;
  });
})();

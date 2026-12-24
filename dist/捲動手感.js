// 捲動手感試調。只有網址加 ?feel 才會載入，數值只記在這台裝置。
// 用法：拉三條拉桿，馬上大力甩看看。滿意後按「複製」，把數字貼給 agent 寫進 dist/首頁捲動.js 開頭的 FEEL。
(() => {
  const F = HomeScroll.feel, KEY = 'after-bell-feel', origin = { ...F };
  const rows = [['soft', '阻尼', .05, 1, .01, '秒'], ['speed', '速度上限', .4, 5, .1, '螢幕／秒'], ['carry', '放手後最多滑', .5, 6, .1, '螢幕']];
  try { const saved = JSON.parse(localStorage.getItem(KEY)); for (const [k, , a, b] of rows) if (saved?.[k] >= a && saved[k] <= b) F[k] = saved[k]; } catch {}
  const box = document.createElement('div');
  box.dataset.backstage = '';
  box.style.cssText = 'position:fixed;z-index:99;left:12px;top:96px;width:min(250px,calc(100vw - 24px));padding:12px 14px;border-radius:14px;background:#06103ae6;color:#eaf1ff;font:14px/1.5 var(--ui-font,sans-serif);touch-action:manipulation';
  const lines = rows.map(([k, name, min, max, step, unit]) => {
    const label = document.createElement('label'), out = document.createElement('span'), bar = Object.assign(document.createElement('input'), { type: 'range', min, max, step });
    label.style.cssText = 'display:block;margin-bottom:8px'; bar.style.cssText = 'display:block;width:100%;height:30px;accent-color:#ffc46b';
    const show = () => { bar.value = F[k]; out.textContent = `${name}　${F[k]} ${unit}`; };
    bar.oninput = () => { F[k] = +bar.value; show(); try { localStorage.setItem(KEY, JSON.stringify(F)); } catch {} };
    label.append(out, bar); show(); return { label, show };
  });
  const button = (text, run) => { const b = Object.assign(document.createElement('button'), { textContent: text, onclick: () => run(b) }); b.style.cssText = 'font:inherit;color:inherit;background:#ffffff1f;border:0;border-radius:9px;padding:8px 14px;margin-right:8px'; return b; };
  const text = () => rows.map(([k, name, , , , unit]) => `${name} ${F[k]} ${unit}`).join('，');
  box.append(...lines.map(l => l.label),
    button('複製', async b => { try { await navigator.clipboard.writeText(text()); b.textContent = '已複製'; } catch { prompt('長按複製', text()); } setTimeout(() => b.textContent = '複製', 1500); }),
    button('還原', () => { Object.assign(F, origin); try { localStorage.removeItem(KEY); } catch {} lines.forEach(l => l.show()); }));
  document.body.append(box);
})();

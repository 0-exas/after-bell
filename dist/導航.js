// 整頁的跳轉。頁首「先去選片」、結尾「再玩一下」與「回到開頭」、左上商標都走這裡。
// 白話說：一次跳過好幾幕時，新畫面從剛才按的那個字像開窗一樣擴開，和切換正午主題是同一個動作，不會整頁硬切。
const PAGE_TURN = {
  open: 820,        // 開窗要多久（毫秒）
  land: 84,         // 先去選片會先落在第幾 %，光碟這時正要就位
  stop: 90          // 再順著滑到第幾 % 停下
};
(() => {
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)');
  let busy = false;
  // 換場的動作在瀏覽器拍下舊畫面之後執行。這段期間畫格會停住，change 裡不能等下一格。瀏覽器不支援或減少動態時直接換。
  async function openFrom(el, change, after) {
    if (busy) return;
    if (!document.startViewTransition || calm.matches) { change(); after?.(); return; }
    busy = true;
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const turn = document.startViewTransition(change);
    try {
      await turn.ready; after?.();
      root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: PAGE_TURN.open, easing: 'cubic-bezier(.6,0,.15,1)', pseudoElement: '::view-transition-new(root)' });
      await turn.finished;
    } catch { } finally { busy = false; }
  }
  const at = p => HomeScroll.length() * p / 100;
  function discs(el, byKey) {
    openFrom(el, () => HomeScroll.jump(at(PAGE_TURN.land)), () => {
      // 剛落地時平滑捲動還在對位，這時下的指令會被它蓋掉。隔幾格再往下滑。
      setTimeout(() => HomeScroll.glide(at(PAGE_TURN.stop)), 160);
      if (byKey) setTimeout(() => document.getElementById('unseal')?.focus({ preventScroll: true }), 1500);
    });
  }
  const top = el => { if (scrollY > 1) openFrom(el, HomeScroll.backToTop); };
  window.PageTurn = { openFrom, discs, top, get busy() { return busy; } };
  document.getElementById('to-discs').onclick = e => discs(e.currentTarget, !e.detail);
  document.getElementById('home-top').onclick = e => top(e.currentTarget);
})();

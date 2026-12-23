// 試作：手機的層次與味道。只有網址加 ?look=a、b 或 c 才會載入，觀眾平常看不到。
// a 景深：遠牆失焦，電腦前後各浮著一層失焦的圓角方塊光斑，捲動時近的走得快、遠的走得慢。
// b 底片：立體畫面再軟一級，用會跳動的細顆粒與四角壓暗收住。
// c 兩者合用。
// 光斑和顆粒只畫一次，之後整張移動，不必每格重畫。
const LOOK = {
  near: { count: 9, size: [26, 74], alpha: .17, speed: .55 },   // 電腦前面：顆數、大小（像素）、濃淡、跟著捲動走多快
  far: { count: 34, size: [3, 11], alpha: .42, speed: .16 },    // 電腦後面
  grain: .085,                                                  // 底片顆粒的濃淡
  corner: .5                                                    // 四角壓暗
};
(() => {
  const look = window.Quality?.look, stage = document.getElementById('score-stage');
  if (!look || !stage) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tall = 1.6;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const css = document.createElement('style');
  css.textContent = `.look{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.look-tile{position:absolute;left:0;top:0;width:100%;will-change:transform}
.look-film{z-index:33}.look-film::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 78% 68% at 50% 46%,#02061800 55%,rgb(2 6 24/${LOOK.corner}))}
.look-film i{position:absolute;inset:-128px;opacity:${LOOK.grain};background:var(--grain) 0 0/128px 128px;${calm ? '' : 'animation:look-grain .8s steps(1) infinite;'}will-change:transform}
@keyframes look-grain{0%{transform:translate(0,0)}12.5%{transform:translate(-61px,37px)}25%{transform:translate(43px,-82px)}37.5%{transform:translate(-97px,-29px)}50%{transform:translate(78px,64px)}62.5%{transform:translate(-22px,101px)}75%{transform:translate(109px,-51px)}87.5%{transform:translate(-84px,-113px)}}`;
  document.head.append(css);
  // 失焦的圓角方塊：和開機顯影、鍵帽同一種形狀。邊緣比中心略亮，是鏡頭失焦的樣子。
  function bokeh(g, x, y, s, a, warm) {
    const rgb = warm ? '255,196,112' : rnd() < .5 ? '142,184,255' : '176,150,255', r = s * .3, soft = s * .16;
    g.save(); g.translate(x, y); g.rotate((rnd() - .5) * .9);
    g.shadowColor = `rgba(${rgb},${a})`; g.shadowBlur = soft * 2;
    g.fillStyle = `rgba(${rgb},${a * .5})`; g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, r); g.fill();
    g.shadowBlur = soft; g.lineWidth = Math.max(1, s * .05); g.strokeStyle = `rgba(${rgb},${a * .55})`; g.stroke();
    g.restore();
  }
  function layer(z, set, edges) {
    const box = document.createElement('div'), W = innerWidth, H = Math.round(innerHeight * tall), tiles = [];
    box.className = 'look'; box.style.zIndex = z;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    for (let i = 0; i < set.count; i++) {
      const s = set.size[0] + (set.size[1] - set.size[0]) * rnd() ** 1.6;
      // 前景只放在左右兩側，中間留給電腦和文字。
      const x = edges ? (i % 2 ? W * (.9 + .16 * rnd()) : W * (.1 - .16 * rnd())) : W * rnd();
      const y = s + (H - 2 * s) * (edges ? (i + .2 + .6 * rnd()) / set.count : rnd());
      bokeh(g, x, y, s, set.alpha * (.55 + .45 * rnd()), !edges && rnd() < .3); // 暖色只給遠處的小顆，大顆壓在深藍上會發濁
    }
    const copy = document.createElement('canvas'); copy.width = W; copy.height = H; copy.getContext('2d').drawImage(c, 0, 0);
    for (const t of [c, copy]) { t.className = 'look-tile'; t.style.height = H + 'px'; box.append(t); tiles.push(t); }
    stage.append(box);
    return now => {
      const y = -((window.HomeScroll?.top?.() ?? scrollY) * set.speed + (calm ? 0 : now * .004 * (edges ? 2 : 1)));
      const at = (y % H + H) % H;
      tiles[0].style.transform = `translate3d(0,${at.toFixed(1)}px,0)`; tiles[1].style.transform = `translate3d(0,${(at - H).toFixed(1)}px,0)`;
      // 結尾是白天的草丘，光斑在那之前淡掉。片頭時也不出現。
      const t = window.MeadowScore?.time ?? 0, show = window.MeadowScore?.active && !document.body.classList.contains('in-game') ? Math.max(0, Math.min(1, (96 - t) / 3)) : 0;
      if (box.show !== show) { box.show = show; box.style.opacity = show; box.style.visibility = show ? '' : 'hidden'; }
    };
  }
  const moves = [];
  if (look !== 'b') moves.push(layer(28, LOOK.far, false), layer(31, LOOK.near, true));
  if (look !== 'a') {
    const n = document.createElement('canvas'); n.width = n.height = 128; const g = n.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 * rnd(); }
    g.putImageData(d, 0, 0); css.textContent += `:root{--grain:url(${n.toDataURL()})}`;
    const film = document.createElement('div'); film.className = 'look look-film'; film.append(document.createElement('i')); stage.append(film);
  }
  if (moves.length) requestAnimationFrame(function run(now) { requestAnimationFrame(run); for (const m of moves) m(now); });
})();

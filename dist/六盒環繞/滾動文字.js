// 往下捲時的兩段文案。一次只讓一句當主角，出現和離開都由捲動控制，停得住也倒得回。
// 字怎麼動跟著內容走：方塊往下掉的字逐個落下，消行時那一行字跟著真的消掉，按左鍵的字往左挪一格，重畫的字一格一格補上。
// 構想來自 React Bits 的 Scroll Float 與 Scroll Reveal（MIT＋Commons Clause），依本站的捲動時間軸重寫。
(() => {
  // in／out 是這段讀到幾成時出現、離開。鍵盤段的「幾成」在工作室「電腦課文案」那一軌調快慢。
  const LESSON = {
    label: 'Compaq Presario 鍵盤，米白色 PS/2',
    scenes: [
      { out: [41, 47], lines: [
        { text: '很多人的電腦課，', in: [2, 12] },
        { text: '最後十分鐘', size: 'giant', in: [7, 21] },
        { text: '才真正開始。', in: [17, 27] }] },
      { out: [94, 96.5], lines: [
        { text: '方塊往下掉，', size: 'wide', move: 'drop', in: [47, 58] },
        { text: '排滿一行就消失。', size: 'row', move: 'drop', in: [60, 76], clears: true }] },
      { out: null, lines: [
        { text: '這個遊戲', in: [95, 97.2] },
        { text: '1984 年', size: 'number', move: 'drop', in: [95.6, 99] },
        { text: '在莫斯科寫成。', in: [97, 99.4] },
        { text: '眼前這台電腦，要再等十六年。', in: [97.8, 100] }] }
    ]
  };
  const TOWER = {
    label: 'Compaq Presario 5000，2000 年 6 月發表',
    scenes: [
      { out: [62, 67], lines: [
        { text: '眼看方塊就要落地，', in: [3, 14] },
        { text: '你往左按了一下。', size: 'step', in: [11, 24], push: [34, 37.5] },
        { text: '它跟上了。', in: [42, 52] }] },
      { out: null, lines: [
        { text: '那時電腦算力不寬裕。', in: [66, 75] },
        { text: '有些遊戲只重畫', in: [70, 79] },
        { text: '變動的那幾格，', size: 'cells', move: 'redraw', in: [76, 90] },
        { text: '省下來的，都留給你的手。', in: [88, 98] }] }
    ]
  };
  const score = window.MeadowScore, stage = document.getElementById('score-stage');
  if (!score || !stage) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const unit = x => Math.min(1, Math.max(0, x)), part = ([a, b], x) => unit((x - a) / (b - a));
  const rise = x => 1 - (1 - x) ** 3, sink = x => x * x * x, smooth = x => x * x * (3 - 2 * x);
  // 落下後越過一點再彈回定位。
  const settle = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
  const make = (tag, cls, parent) => { const el = document.createElement(tag); el.className = cls; parent?.append(el); return el; };

  function section(id, text) {
    const box = make('div', 'story', null); box.id = id; box.hidden = true;
    // 螢幕報讀唸完整文字，畫面上拆開的字不重複唸。
    make('p', 'story-read', box).textContent = text.label + '。' + text.scenes.flatMap(s => s.lines.map(l => l.text)).join('');
    const label = make('div', 'story-label', box); label.setAttribute('aria-hidden', 'true');
    make('span', '', label).textContent = text.label;
    const scenes = text.scenes.map(s => {
      const el = make('div', 'story-scene', box); el.setAttribute('aria-hidden', 'true'); el.hidden = true;
      const lines = s.lines.map(l => {
        const line = make('div', 'story-line ' + (l.size || ''), el), run = make('div', 'story-run', line);
        const chars = [...l.text].filter(c => c !== ' ').map(c => {
          const cell = make('span', /[0-9]/.test(c) ? 'digit' : /[，。：]/.test(c) ? 'mark' : '', run), glyph = make('b', '', cell);
          glyph.textContent = c; return { cell, glyph };
        });
        return { ...l, line, run, chars, was: '' };
      });
      return { ...s, el, lines };
    });
    stage.append(box);

    function drawLine(l, amount, gone, wipe, first, fall) {
      const calm = still.matches, n = l.chars.length;
      let p = part(l.in, amount); if (calm) p = +(p > 0);
      if (calm) gone = +(gone >= 1);
      const push = l.push ? (calm ? +(amount >= l.push[0]) : rise(part(l.push, amount))) : 1;
      const state = [p, gone, push, wipe, fall].map(x => x.toFixed(4)).join();
      if (state === l.was) return; l.was = state;
      const cut = gone > 0 || p < 1 && !l.move;
      l.line.classList.toggle('cut', cut);
      l.line.style.visibility = p > 0 && gone < 1 ? 'visible' : 'hidden';
      let y = gone > 0 ? -112 * sink(gone) : l.move ? 0 : 112 * (1 - rise(p));
      l.run.style.transform = `translate3d(${((1 - push) * 1).toFixed(3)}em,${y.toFixed(2)}%,0)`;
      l.line.style.transform = fall ? `translate3d(0,${fall.toFixed(1)}px,0)` : '';
      if (!l.move) return;
      l.chars.forEach(({ cell, glyph }, i) => {
        const span = .46, q = unit((p - i / Math.max(1, n - 1) * (1 - span)) / span);
        let show = 1, block = 0, move = '';
        if (l.move === 'drop') {
          const s = settle(q), far = l.size === 'number' ? .4 : 1; show = smooth(unit(q * 2.2));
          if (q < 1) move = `translate3d(0,${(-.6 * far * (1 - s)).toFixed(3)}em,0) scale(${(1 - .22 * (1 - q)).toFixed(3)},${(1 + .6 * far * (1 - q) ** 2).toFixed(3)})`;
        } else { show = +(q > .45); block = q <= 0 || q >= 1 ? 0 : q < .45 ? smooth(q / .45) : 1 - smooth((q - .45) / .55); }
        // 消行：這一行先從缺口往兩端填成實心方塊，再照同樣順序一格一格收掉，和鍵盤上的方塊同一刻。
        if (l.clears && wipe > 0) {
          const C = window.LessonBlocks.CLEAR, far = Math.abs(i / (n - 1) - first) / Math.max(first, 1 - first);
          const full = unit((wipe - .2 * far) / .1), hit = C.hit + (C.crack - C.hit) * far;
          block = calm ? 0 : wipe < hit ? smooth(full) : 1 - smooth(unit((wipe - hit) / .09));
          if (calm ? wipe >= C.hit : full >= 1) show = 0;
        }
        glyph.style.opacity = show; glyph.style.transform = move;
        cell.style.setProperty('--block', block.toFixed(3));
      });
    }
    function draw(amount) {
      label.style.setProperty('--draw', still.matches ? 1 : rise(unit(amount / 12)));
      const blocks = window.LessonBlocks;
      for (const s of scenes) {
        const gone = s.out ? part(s.out, amount) : 0, on = amount >= s.lines[0].in[0] && gone < 1;
        if (s.el.hidden === on) s.el.hidden = !on;
        if (!on) { s.lines.forEach(l => l.was = ''); continue; }
        const row = s.lines.findIndex(l => l.clears), wipe = row >= 0 && blocks?.clears?.length ? unit(blocks.clearAt(0)) : 0;
        s.lines.forEach((l, i) => {
          // 底下那行消掉以後，上面的字掉下來補位。
          let fall = 0;
          if (wipe > .74 && i === row - 1 && !still.matches) {
            const below = s.lines[row].line, d = below.offsetTop + below.offsetHeight - l.line.offsetTop - l.line.offsetHeight;
            const u = unit((wipe - .76) / .2); fall = d * (u < .7 ? (u / .7) ** 2 : 1 - .05 * Math.sin((u - .7) / .3 * Math.PI));
          }
          drawLine(l, amount, smooth(unit(gone * 1.5 - i * .5 / s.lines.length)), l.clears ? wipe : 0, (blocks?.clears?.[0]?.center ?? 0) / 10, fall);
        });
      }
    }
    return { box, draw };
  }
  const first = section('lesson-copy', LESSON), next = section('tower-copy', TOWER);
  // 第一次顯示時才載入字型、量每個字，捲到這裡會頓一下。趁載入畫面先看不見地排過一次。
  function rehearse() {
    for (const { box } of [first, next]) {
      if (!box.hidden) continue;
      const parts = [box, ...box.querySelectorAll('.story-scene')].filter(el => el.hidden);
      box.style.visibility = 'hidden'; for (const el of parts) el.hidden = false;
      void box.offsetHeight;
      for (const el of parts) el.hidden = true; box.style.visibility = '';
    }
  }
  requestAnimationFrame(() => { rehearse(); document.fonts?.ready.then(rehearse); });
  const mark = (label, fallback) => score.document?.marks?.find(m => m.label === label)?.t ?? fallback;
  // 這段讀完之後，文字跟著頁面往上捲走。
  function show({ box, draw }, percent, arrive, leave, reveal, amount) {
    const page = 100 / (score.document?.length || 20), offset = (Math.min(leave, percent) - percent) / page;
    const hidden = reveal <= 0 || percent < arrive || offset < -1.05;
    if (box.hidden !== hidden) box.hidden = hidden;
    if (hidden) return;
    box.style.transform = offset ? `translate3d(0,${(offset * innerHeight).toFixed(1)}px,0)` : '';
    box.style.setProperty('--copy-y', box.offsetTop + offset * innerHeight + 'px');
    draw(amount);
  }
  score.register({
    id: 'lesson-copy', kind: 'effect', name: '電腦課文案',
    seek({ amount }, { percent, reveal }) {
      show(first, percent, score.turn.copy, mark('消行裂解', 37), reveal, amount);
      const arrival = mark('主機', 51);
      show(next, percent, arrival - .8, arrival + 12.6, reveal, Math.min(100, Math.max(0, 100 * (percent - arrival + .8) / 11.3)));
    },
    reset() { first.box.hidden = next.box.hidden = true; }
  });
})();

// 固定的 3D 舞台留在外層。只有捲動距離與目錄交給 ScrollSmoother。
(() => {
  'use strict';
  const wrapper = document.getElementById('story-wrapper');
  const distance = document.getElementById('story-distance');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const { gsap, ScrollTrigger, ScrollSmoother } = window;
  if (gsap && ScrollTrigger && ScrollSmoother) gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
  let trigger, smoother, depth, screens = 0;
  const length = () => Math.max(1, Math.round(screens * innerHeight));
  const update = () => dispatchEvent(new Event('scorechange'));

  function layout() {
    distance.style.height = length() + 'px';
    trigger?.refresh();
  }
  function start(count) {
    screens = count;
    wrapper.hidden = false;
    layout();
    if (!gsap || !ScrollTrigger) return;
    if (!reduced.matches && !touch.matches && ScrollTrigger.isTouch !== 1 && ScrollSmoother) {
      smoother = ScrollSmoother.create({
        wrapper, content: '#story-content', smooth: 1.05, smoothTouch: 0,
        onFocusIn: (_, event) => wrapper.contains(event.target)
      });
    }
    // 各層沿同一個百分比往返，回到草丘原位時沒有偏移。
    if (!reduced.matches) {
      depth = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
        .to('#mast', { yPercent: -6, duration: .18 }, 0)
        .to('#memory-title', { yPercent: -4, duration: .30 }, 0)
        .to('#meadow', { scale: 1.026, yPercent: -.9, duration: .43 }, 0)
        .to('#hill-actor', { yPercent: 1.2, duration: .55 }, 0)
        .to('#hill-actor', { yPercent: 0, duration: .45 }, .55);
    }
    trigger = ScrollTrigger.create({
      id: 'meadow', start: 0, end: length, animation: depth, scrub: true,
      onUpdate: update
    });
    ScrollTrigger.refresh();
  }
  function stop() {
    trigger?.kill();
    depth?.revert();
    smoother?.kill();
    trigger = smoother = depth = null;
    wrapper.hidden = true;
    screens = 0;
  }
  function changeMode() {
    if (!screens) return;
    const count = screens, y = scrollY;
    stop();
    start(count);
    if (smoother) smoother.scrollTop(y);
    else window.scrollTo(0, y);
    update();
  }
  for (const query of [reduced, touch]) query.addEventListener('change', changeMode);
  function backToTop() {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('hill-actor').focus({ preventScroll: true });
  }
  window.HomeScroll = {
    start, stop, layout, length, backToTop,
    progress: () => trigger ? trigger.progress : Math.min(1, scrollY / length()),
    jump(y) {
      if (smoother) smoother.scrollTop(y);
      else window.scrollTo({ top: y, behavior: 'instant' });
    },
    glide(y) {
      if (smoother) smoother.scrollTo(y, true);
      else window.scrollTo({ top: y, behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  };
})();

(() => {
  const controls = 'button, #panel footer a, #panel summary, .detail-actions a';
  const hover = matchMedia('(prefers-reduced-motion:no-preference)');
  let active;
  function release() {
    if (!active) return;
    for (const prop of ['--glass-x','--glass-y','--glass-rx','--glass-ry']) active.style.removeProperty(prop);
    active.removeAttribute('data-glass-hover');
    active = null;
  }
  document.addEventListener('pointermove', event => {
    const target = hover.matches && event.pointerType !== 'touch' && event.target.closest(controls);
    if (target !== active) release();
    if (!target) return;
    active = target;
    const box = target.getBoundingClientRect();
    const x = Math.max(-1,Math.min(1,(event.clientX-box.left)/box.width*2-1));
    const y = Math.max(-1,Math.min(1,(event.clientY-box.top)/box.height*2-1));
    target.style.setProperty('--glass-x',(50+34*x)+'%');
    target.style.setProperty('--glass-y',(50+34*y)+'%');
    target.style.setProperty('--glass-rx',(-5*y)+'deg');
    target.style.setProperty('--glass-ry',(6*x)+'deg');
    target.toggleAttribute('data-glass-hover',true);
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',release);
  hover.addEventListener('change',release);
  window.addEventListener('blur',release);

})();

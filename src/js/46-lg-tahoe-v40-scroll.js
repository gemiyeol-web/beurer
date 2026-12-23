
(function () {
  if (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline: scroll()')) return;
  const sync = () => document.documentElement.classList.toggle('tahoe-scrolled', (window.scrollY || 0) > 12);
  window.addEventListener('scroll', sync, { passive: true });
  sync();
})();

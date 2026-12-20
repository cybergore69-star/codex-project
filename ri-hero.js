(() => {
  const hero = document.querySelector('.ri-hero');
  const video = document.querySelector('#ri-video');
  const toggle = document.querySelector('#ri-motion-toggle');
  if (!hero || !video || !toggle) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:680px)');
  let userPaused = motion.matches;
  let heroVisible = true;
  video.muted = true;
  video.defaultMuted = true;
  function updateButton() {
    const paused = video.paused;
    toggle.querySelector('.ri-motion-icon').textContent = paused ? '▶' : 'Ⅱ';
    toggle.querySelector('.ri-motion-label').textContent = paused ? 'Play motion' : 'Pause motion';
    toggle.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
  }
  function syncPlayback() {
    if (userPaused || !heroVisible || document.hidden) video.pause();
    else video.play().catch(updateButton);
    updateButton();
  }
  video.addEventListener('play', updateButton);
  video.addEventListener('pause', updateButton);
  video.addEventListener('error', () => { video.hidden = true; toggle.hidden = true; });
  toggle.addEventListener('click', () => {
    userPaused = !video.paused;
    if (video.paused) userPaused = false;
    syncPlayback();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      syncPlayback();
    }, {threshold: .05}).observe(hero);
  }
  document.addEventListener('visibilitychange', syncPlayback);
  function preferenceChanged(e) {
    userPaused = e.matches;
    syncPlayback();
    applyParallax();
  }
  if (motion.addEventListener) motion.addEventListener('change', preferenceChanged);
  else motion.addListener(preferenceChanged);
  let scheduled = false;
  function applyParallax() {
    scheduled = false;
    const offset = mobile.matches || motion.matches || userPaused ? 0 : Math.min(120, Math.max(0, -hero.getBoundingClientRect().top) * .15);
    hero.style.setProperty('--ri-parallax', offset + 'px');
  }
  function queueParallax() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(applyParallax); }
  }
  window.addEventListener('scroll',queueParallax,{passive:true});
  window.addEventListener('resize',queueParallax,{passive:true});
  toggle.addEventListener('click',applyParallax);
  syncPlayback();
  applyParallax();
})();

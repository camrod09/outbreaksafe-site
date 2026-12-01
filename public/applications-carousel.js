(() => {
  'use strict';

  const root = document.querySelector('.os-applications');
  if (!root) return;
  const track = root.querySelector('.os-applications__track');
  if (!track) return;
  const cards = Array.from(track.querySelectorAll('.os-applications__card'));
  const prev = root.querySelector('[data-app-prev]');
  const next = root.querySelector('[data-app-next]');
  const count = root.querySelector('.os-applications__count');
  if (cards.length < 2 || !prev || !next || !count) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const INTERVAL_MS = 3600;
  const MANUAL_PAUSE_MS = 4500;
  let active = 0;
  let scheduled = false;
  let inView = false;
  let timer = null;
  let resumeAfter = 0;

  function refresh() {
    const mid = track.getBoundingClientRect().left + track.clientWidth / 2;
    let nearest = 0, distance = Infinity;
    cards.forEach((card, i) => {
      const rect = card.getBoundingClientRect();
      const d = Math.abs(rect.left + rect.width / 2 - mid);
      if (d < distance) { nearest = i; distance = d; }
    });
    active = nearest;
    cards.forEach((card, i) => {
      card.classList.toggle('is-active', i === active);
      if (i === active) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
    });
    count.textContent = String(active + 1).padStart(2, '0') + ' / ' +
      String(cards.length).padStart(2, '0');
    prev.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  function go(i) {
    const card = cards[Math.max(0, Math.min(cards.length - 1, i))];
    const r = card.getBoundingClientRect();
    const t = track.getBoundingClientRect();
    track.scrollTo({
      left: track.scrollLeft + r.left + r.width / 2 - t.left - track.clientWidth / 2,
      behavior: reduced.matches ? 'instant' : 'smooth'
    });
  }

  function stop() {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
  }

  function canAutoplay() {
    return inView && !document.hidden && !reduced.matches;
  }

  function scheduleNext() {
    stop();
    if (!canAutoplay()) return;
    const delay = Math.max(INTERVAL_MS, resumeAfter - Date.now());
    timer = window.setTimeout(() => {
      timer = null;
      if (!canAutoplay()) return;
      refresh();
      // Wrap back to the start so the carousel continues indefinitely.
      go(active + 1 >= cards.length ? 0 : active + 1);
      scheduleNext();
    }, delay);
  }

  function manualGo(i) {
    resumeAfter = Date.now() + MANUAL_PAUSE_MS;
    go(i);
    scheduleNext();
  }

  track.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; refresh(); });
  }, { passive: true });
  cards.forEach((card, i) => card.addEventListener('click', () => manualGo(i)));
  prev.addEventListener('click', () => manualGo(active - 1));
  next.addEventListener('click', () => manualGo(active + 1));
  track.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    manualGo(active + (e.key === 'ArrowRight' ? 1 : -1));
  });
  track.addEventListener('pointerdown', () => {
    resumeAfter = Date.now() + MANUAL_PAUSE_MS;
    scheduleNext();
  }, { passive: true });
  window.addEventListener('resize', refresh, { passive: true });
  document.addEventListener('visibilitychange', scheduleNext);
  reduced.addEventListener?.('change', scheduleNext);

  refresh();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      inView = entries.some(entry => entry.target === root &&
        entry.isIntersecting && entry.intersectionRatio >= .2);
      scheduleNext();
    }, { threshold: [0, .2, .6] });
    observer.observe(root);
  } else {
    inView = true;
    scheduleNext();
  }
})();

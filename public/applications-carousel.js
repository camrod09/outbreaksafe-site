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
  const INTERVAL_MS = 2800;
  let active = 0;
  let timer = null;
  let inView = false;
  let userInteracting = false;
  let lastManual = 0;

  function showState() {
    cards.forEach((card, i) => {
      card.classList.toggle('is-active', i === active);
      if (i === active) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
    });
    count.textContent = String(active + 1).padStart(2, '0') +
      ' / ' + String(cards.length).padStart(2, '0');
    prev.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  function go(index, manual = false) {
    active = (index + cards.length) % cards.length;
    showState();
    const card = cards[active];
    // Offset-based positioning avoids imprecise rect measurements mid-animation.
    const left = track.scrollLeft + card.getBoundingClientRect().left + card.getBoundingClientRect().width / 2 - track.getBoundingClientRect().left - track.clientWidth / 2;
    track.scrollTo({
      left,
      behavior: reduced.matches ? 'instant' : 'smooth'
    });
    if (manual) {
      lastManual = Date.now();
      schedule();
    }
  }

  function syncFromScroll() {
    let nearest = active;
    let distance = Infinity;
    const center = track.getBoundingClientRect().left + track.clientWidth / 2;
    cards.forEach((card, i) => {
      const d = Math.abs(card.getBoundingClientRect().left + card.getBoundingClientRect().width / 2 - center);
      if (d < distance) { distance = d; nearest = i; }
    });
    if (nearest !== active) {
      active = nearest;
      showState();
    }
  }

  function schedule() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    if (!inView || document.hidden || reduced.matches || userInteracting) return;
    const elapsed = Date.now() - lastManual;
    timer = setTimeout(() => {
      timer = null;
      if (!inView || document.hidden || reduced.matches || userInteracting) return;
      go(active + 1);
      schedule();
    }, Math.max(INTERVAL_MS, 3800 - elapsed));
  }

  let scrollFrame = null;
  track.addEventListener('scroll', () => {
    if (scrollFrame !== null) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = null;
      syncFromScroll();
    });
  }, { passive: true });

  cards.forEach((card, i) => card.addEventListener('click', () => go(i, true)));
  prev.addEventListener('click', () => go(active - 1, true));
  next.addEventListener('click', () => go(active + 1, true));
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go(active + (event.key === 'ArrowRight' ? 1 : -1), true);
  });
  track.addEventListener('pointerdown', () => {
    userInteracting = true;
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }, { passive: true });
  const resume = () => {
    if (!userInteracting) return;
    userInteracting = false;
    lastManual = Date.now();
    schedule();
  };
  window.addEventListener('pointerup', resume, { passive: true });
  window.addEventListener('pointercancel', resume, { passive: true });
  track.addEventListener('touchend', resume, { passive: true });
  window.addEventListener('resize', () => {
    go(active);
  }, { passive: true });
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener?.('change', schedule);

  showState();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      inView = entries.some(entry => entry.target === root && entry.isIntersecting);
      schedule();
    }, { threshold: 0, rootMargin: '60px 0px 60px 0px' });
    observer.observe(root);
  } else {
    inView = true;
    schedule();
  }
})();

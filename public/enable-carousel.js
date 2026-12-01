(() => {
  'use strict';

  const root = document.querySelector('.os-enable');
  if (!root) return;

  const slides = Array.from(root.querySelectorAll('.os-enable__slide'));
  const dots = Array.from(root.querySelectorAll('.os-enable__dot'));
  const stage = root.querySelector('.os-enable__stage');
  if (slides.length !== 3 || dots.length !== slides.length || !stage) return;

  const READ_TIME_MS = 4000;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let timer = null;
  let inView = false;
  let dragX = null;
  let dragY = null;
  let suppressTapUntil = 0;

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === current;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
      slide.inert = !active;
    });
    dots.forEach((dot, i) => {
      dot.setAttribute('aria-current', String(i === current));
    });
  }

  function stop() {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  }

  function canAutoplay() {
    // Keyboard focus on the stage should not permanently freeze the carousel.
    // Only pause for an actual control focus, hidden tab, or reduced motion.
    const focusedControl = dots.includes(document.activeElement);
    return inView && !document.hidden && !reduceMotion.matches && !focusedControl;
  }

  function scheduleNext() {
    stop();
    if (!canAutoplay()) return;
    timer = window.setTimeout(() => {
      timer = null;
      show(current + 1);
      scheduleNext();
    }, READ_TIME_MS);
  }

  function select(index) {
    show(index);
    scheduleNext();
  }

  dots.forEach((dot, i) => dot.addEventListener('click', () => select(i)));

  stage.tabIndex = 0;
  stage.setAttribute('aria-label', 'Tap to see the next sensing card, or swipe horizontally');
  stage.addEventListener('pointerdown', event => {
    if (event.target.closest('button')) return;
    dragX = event.clientX;
    dragY = event.clientY;
  });
  stage.addEventListener('pointerup', event => {
    if (dragX === null) return;
    const dx = event.clientX - dragX;
    const dy = event.clientY - dragY;
    dragX = null;
    dragY = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      suppressTapUntil = performance.now() + 450;
      select(current + (dx < 0 ? 1 : -1));
    } else if (Math.abs(dx) > 12 || Math.abs(dy) > 12) {
      suppressTapUntil = performance.now() + 450;
    }
  });
  stage.addEventListener('pointercancel', () => {
    dragX = null;
    dragY = null;
    suppressTapUntil = performance.now() + 450;
  });
  stage.addEventListener('click', event => {
    if (event.target.closest('button') || performance.now() < suppressTapUntil) return;
    select(current + 1);
  });
  stage.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' ||
        event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  root.addEventListener('focusin', scheduleNext);
  root.addEventListener('focusout', () => window.requestAnimationFrame(scheduleNext));
  document.addEventListener('visibilitychange', scheduleNext);
  reduceMotion.addEventListener?.('change', scheduleNext);

  show(0);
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

(() => {
  const root = document.querySelector('.os-applications');
  if (!root) return;
  const track = root.querySelector('.os-applications__track');
  const cards = Array.from(track.querySelectorAll('.os-applications__card'));
  const prev = root.querySelector('[data-app-prev]'), next = root.querySelector('[data-app-next]');
  const count = root.querySelector('.os-applications__count');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0, scheduled = false;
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
    count.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(cards.length).padStart(2, '0');
    prev.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }
  function go(i) {
    const card = cards[Math.max(0, Math.min(cards.length - 1, i))];
    const r = card.getBoundingClientRect(), t = track.getBoundingClientRect();
    track.scrollTo({left: track.scrollLeft + r.left + r.width/2 - t.left - track.clientWidth/2, behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  track.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; refresh(); });
  }, {passive:true});
  cards.forEach((card, i) => card.addEventListener('click', () => go(i)));
  prev.addEventListener('click', () => go(active - 1));
  next.addEventListener('click', () => go(active + 1));
  track.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); go(active + (e.key === 'ArrowRight' ? 1 : -1));
  });
  window.addEventListener('resize', refresh, {passive:true});
  refresh();
})();
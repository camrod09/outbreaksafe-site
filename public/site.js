(() => {
  const root = document.documentElement;
  const reduceMotion = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The HTML was exported after Webflow/GSAP had already applied many inline
  // styles.  Own the motion state here instead of relying on those snapshots.
  root.classList.add('motion-ready');

  // Detach the navigation from the hero: fixed elements inside the exported
  // hero can be clipped or transformed by their ancestors on mobile.
  const nav = document.querySelector('.hero .container-nav');
  if (nav) {
    nav.classList.add('os-sticky-nav', 'os-nav-dark');
    document.body.appendChild(nav);
  }
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  const revealTargets = [
    ...document.querySelectorAll('.animation-up-0-1'),
    ...document.querySelectorAll('.gsap_split_word'),
  ];
  document.querySelectorAll('.gsap_split_word').forEach((word, index) => {
    word.style.setProperty('--motion-index', String(index % 8));
  });

  const show = (element) => {
    element.classList.add('motion-visible');
  };

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach(show);
  } else {
    const reveal = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          show(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });

    revealTargets.forEach((element) => reveal.observe(element));
  }
  // Section-to-section navigation on the homepage. Long sections remain
  // fully readable: move by a viewport until their lower edge is reached.
  if (nav && document.querySelector('.main-wrap > .hero.section')) {
    const main = document.querySelector('.main-wrap');
    const sections = Array.from(main.children).filter(el =>
      el.matches('.section, .team-circles, .footer, .os-partners-strip') &&
      getComputedStyle(el).display !== 'none' &&
      el.getBoundingClientRect().height > 30
    );
    // Mobile and touch-first devices use the browser's native, free scrolling.
    // Keep desktop's section snapping and the nav/hero scroll synchronisation.
    const nativeMobileScroll = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    let animating = false, lastAction = 0, wheelDelta = 0, touchY = null, touchX = null;

    // One wheel gesture starts a single, continuous page journey. Rotate the
    // WebGL sculpture in sync with actual scrolling, not four stationary beats.
    const heroFrame = document.querySelector('.hero .premium-hero-frame');
    const sendHeroStep = value => {
      if (!heroFrame?.contentWindow) return;
      heroFrame.contentWindow.postMessage(
        {type:'outbreaksafe:hero-scroll',progress:Math.max(0,Math.min(1,value))},
        location.origin
      );
    };
    const top = el => el.getBoundingClientRect().top + window.scrollY;
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const syncHeroFromScroll = () => {
      if (sections.length < 2) return;
      const start = top(sections[0]), finish = top(sections[1]);
      sendHeroStep(clamp((window.scrollY - start) / Math.max(1, finish - start), 0, 1));
    };
    heroFrame?.addEventListener('load', syncHeroFromScroll);
    const activeSection = () => {
      const y = window.scrollY + Math.min(window.innerHeight * .28, 180);
      let current = 0;
      for (let i = 0; i < sections.length; i++) {
        if (top(sections[i]) <= y) current = i;
      }
      return current;
    };
    const updateNav = () => {
      // Sample the section directly beneath the fixed header, not the centre
      // of the viewport, so the logo changes as soon as a new colour reaches it.
      const atHeader = window.scrollY + (nav.offsetHeight || 76) + 8;
      let sectionIndex = 0;
      for (let i = 0; i < sections.length; i++) {
        if (top(sections[i]) <= atHeader) sectionIndex = i;
      }
      const current = sections[sectionIndex];
      if (!current) return;
      const light = current.matches('.team-circles, .os-partners-strip') ||
        (current.matches('.section') && current.querySelector('.os-enable'));
      nav.classList.toggle('os-nav-light', Boolean(light));
      nav.classList.toggle('os-nav-dark', !light);
    };
    const heroJourney = direction => {
      if (nativeMobileScroll.matches || animating || sections.length < 2) return;
      const startY = window.scrollY;
      const destination = direction > 0 ? top(sections[1]) : top(sections[0]);
      const delta = destination - startY;
      if (Math.abs(delta) < 3) return;
      if (reduceMotion) {
        window.scrollTo(0, destination);
        syncHeroFromScroll();
        updateNav();
        lastAction = performance.now();
        return;
      }

      // The hero remains in the viewport while the page *gradually* travels
      // towards the next section. Its rotation follows every scroll frame.
      animating = true;
      lastAction = performance.now();
      const started = performance.now();
      const duration = reduceMotion ? 0 : 580;
      const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2;
      const tick = now => {
        const t = clamp((now - started) / duration, 0, 1);
        const y = startY + delta * ease(t);
        window.scrollTo(0, y);
        syncHeroFromScroll();
        updateNav();
        if (t < 1) {
          requestAnimationFrame(tick);
        } else {
          window.scrollTo(0, destination);
          syncHeroFromScroll();
          updateNav();
          animating = false;
          lastAction = performance.now();
        }
      };
      requestAnimationFrame(tick);
    };
    const move = direction => {
      if (nativeMobileScroll.matches || animating) return;
      const y = window.scrollY, vh = window.innerHeight, i = activeSection();
      // The slower cinematic hero journey is triggered only going down.
      // Upward movement uses the standard, quicker section navigation.
      if (i === 0 && direction > 0 && sections[1]) {
        heroJourney(1);
        return;
      }
      const section = sections[i];
      if (!section) return;
      const start = top(section), end = start + section.offsetHeight;
      let destination;
      if (direction > 0) {
        // Longer-than-screen sections are traversed in screen-sized steps.
        destination = end - y > vh * 1.30
          ? Math.min(y + vh * .86, end - vh * .70)
          : (sections[i + 1] ? top(sections[i + 1]) : end);
      } else {
        destination = y - start > vh * .28
          ? Math.max(start, y - vh * .86)
          : (sections[i - 1]
            ? Math.max(top(sections[i - 1]), top(sections[i]) - vh)
            : 0);
      }
      const max = Math.max(0, document.documentElement.scrollHeight - vh);
      destination = clamp(destination, 0, max);
      if (Math.abs(destination - y) < 3) return;
      if (reduceMotion) {
        window.scrollTo(0, destination);
        updateNav();
        return;
      }
      animating = true;
      lastAction = performance.now();
      const startY = y, delta = destination - startY, startTime = performance.now();
      const duration = clamp(Math.abs(delta) * .48, 580, 1050);
      const ease = t => t < .5 ? 4*t*t*t : 1-Math.pow(-2*t+2, 3)/2;
      const tick = now => {
        const t = clamp((now - startTime) / duration, 0, 1);
        window.scrollTo(0, startY + delta * ease(t));
        updateNav();
        if (t < 1) requestAnimationFrame(tick);
        else { animating = false; lastAction = performance.now(); }
      };
      requestAnimationFrame(tick);
    };
    updateNav();
    syncHeroFromScroll();
    window.addEventListener('scroll', () => {
      updateNav();
      syncHeroFromScroll();
    }, {passive:true});
    window.addEventListener('resize', () => {
      updateNav();
      syncHeroFromScroll();
    }, {passive:true});

    const ignored = target => Boolean(target?.closest(
      'input, textarea, select, button, [contenteditable], .os-enable__stage, .nav-content, [data-lenis-prevent]'
    ));
    window.addEventListener('wheel', event => {
      if (nativeMobileScroll.matches || event.ctrlKey || event.metaKey || ignored(event.target)) return;
      event.preventDefault();
      if (animating || performance.now() - lastAction < 210) return;
      wheelDelta += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
      if (Math.abs(wheelDelta) < 24) return;
      const dir = Math.sign(wheelDelta);
      wheelDelta = 0;
      move(dir);
    }, {passive:false});

    // Scroll gestures originating over the full-screen hero iframe.
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin ||
         event.source!==heroFrame?.contentWindow ||
         event.data?.type!=='outbreaksafe:hero-wheel' || nativeMobileScroll.matches)return;
      if(animating||performance.now()-lastAction<210)return;
      const delta=Number(event.data.deltaY);
      if(Number.isFinite(delta)&&Math.abs(delta)>8)move(Math.sign(delta));
    });
    // Mobile swipe events occur inside the iframe rather than on the parent.
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin ||
         event.source!==heroFrame?.contentWindow ||
         event.data?.type!=='outbreaksafe:hero-swipe' || nativeMobileScroll.matches)return;
      if(animating)return;
      const dy=Number(event.data.deltaY);
      if(Number.isFinite(dy)&&Math.abs(dy)>48)move(Math.sign(dy));
    });
    // Swipe vertically on phones to ease to the next section. Horizontal
    // carousel swipes and interactions keep their normal behaviour.
    document.addEventListener('touchstart', event => {
      if (nativeMobileScroll.matches || event.touches.length !== 1 || ignored(event.target)) { touchY = null; return; }
      touchY = event.touches[0].clientY;
      touchX = event.touches[0].clientX;
    }, {passive:true});
    document.addEventListener('touchmove', event => {
      if (nativeMobileScroll.matches || touchY === null || event.touches.length !== 1) return;
      const dy = event.touches[0].clientY - touchY;
      const dx = event.touches[0].clientX - touchX;
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.2) event.preventDefault();
    }, {passive:false});
    document.addEventListener('touchend', event => {
      if (nativeMobileScroll.matches || touchY === null || !event.changedTouches.length) return;
      const dy = event.changedTouches[0].clientY - touchY;
      const dx = event.changedTouches[0].clientX - touchX;
      touchY = null;
      if (Math.abs(dy) > 48 && Math.abs(dy) > Math.abs(dx) * 1.2) move(dy < 0 ? 1 : -1);
    }, {passive:true});
    document.addEventListener('touchcancel', () => { touchY = null; }, {passive:true});
  }

})();

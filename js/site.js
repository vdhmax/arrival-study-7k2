/* GOINCHI — design study. Motion layer. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: 'expo.out', duration: 1.2 });
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ── Hero video source by screen ───────── */
  const heroVideo = $('.hero__video');
  if (heroVideo) {
    heroVideo.src = innerWidth < 760 ? 'media/hero-sm.mp4' : 'media/hero.mp4';
    heroVideo.play().catch(() => {});
  }

  /* ── Smooth scroll ─────────────────────── */
  let lenis = null;
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else (typeof target === 'string' ? $(target) : target)?.scrollIntoView();
  };
  const lock = (on) => {
    document.body.classList.toggle('is-locked', on);
    if (lenis) on ? lenis.stop() : lenis.start();
  };

  /* ── Lazy video: load near view, play in view ── */
  const loadVideo = (v) => { if (v.dataset.src && !v.src) { v.src = v.dataset.src; v.load(); } };
  const lazy = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { loadVideo(e.target); lazy.unobserve(e.target); }
  }), { rootMargin: '120% 60%' });
  const player = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { loadVideo(v); v.play().catch(() => {}); } else v.pause();
  }), { threshold: 0.2 });
  $$('video[data-src]').forEach((v) => {
    if (v.hasAttribute('data-film-video')) return;
    lazy.observe(v);
    if (!v.closest('[data-story]')) player.observe(v);
  });

  /* ── Loader + hero intro ───────────────── */
  const intro = () => {
    const tl = gsap.timeline({ onComplete: () => { $('.loader')?.remove(); } });
    document.body.classList.remove('is-loading');
    if (lenis) lenis.start();
    if (reduced) { gsap.set('.loader', { display: 'none' }); document.body.classList.add('is-ready'); return; }
    tl.to('.loader__mark', { scale: 0.8, opacity: 0, duration: 0.6, ease: 'power3.in' })
      .to('.loader__row, .loader__bar', { opacity: 0, duration: 0.4 }, '<')
      .to('.loader', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.3, ease: 'expo.inOut' }, '-=0.15')
      .from('.hero__video', { scale: 1.35, duration: 2.6, ease: 'expo.out' }, '-=1.1')
      .from('[data-hero-line]', { yPercent: 112, duration: 1.5, stagger: 0.1 }, '-=2.1')
      .from('[data-hero-fade]', { opacity: 0, y: 24, duration: 1.2, stagger: 0.08 }, '-=1.2')
      .call(() => document.body.classList.add('is-ready'), null, '<');
  };
  const boot = () => {
    const count = $('[data-count]');
    const state = { v: 0 };
    if (reduced) { intro(); return; }
    gsap.set('.loader', { clipPath: 'inset(0% 0% 0% 0%)' });
    gsap.from('.loader__mark', { opacity: 0, scale: 1.15, duration: 1 });
    gsap.to(state, {
      v: 100, duration: 1.7, ease: 'power2.inOut',
      onUpdate: () => {
        if (count) count.textContent = String(Math.round(state.v)).padStart(3, '0');
        gsap.set('.loader__bar i', { scaleX: state.v / 100 });
      },
      onComplete: intro,
    });
  };

  /* ── Nav: hide on scroll down ──────────── */
  const nav = $('[data-nav]');
  let menuOpen = false;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      if (menuOpen) return;
      nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 300);
    },
  });

  /* ── Nav colour follows the section under it ── */
  let navTheme = '';
  const readTheme = () => {
    if (menuOpen) return;
    const els = document.elementsFromPoint(innerWidth / 2, 46);
    let t = 'dark';
    for (const el of els) {
      if (el.closest('.nav, .menu, .loader, .cursor')) continue;
      const host = el.closest('[data-navtheme], [data-theme]');
      if (host) { t = host.dataset.navtheme || host.dataset.theme; break; }
    }
    t = t === 'dark' ? 'dark' : 'light';
    if (t !== navTheme) { navTheme = t; nav.classList.toggle('nav--ink', t === 'light'); }
  };
  gsap.ticker.add(readTheme);

  /* ── Menu ──────────────────────────────── */
  const menu = $('#menu');
  const toggle = $('[data-menu-toggle]');
  const label = $('.nav__menu-label');
  const menuTl = gsap.timeline({ paused: true, defaults: { ease: 'expo.inOut' }, onReverseComplete: () => { menu.classList.remove('is-open'); } })
    .to('.menu__bg', { clipPath: 'inset(0% 0% 0% 0%)', duration: reduced ? 0.01 : 1 })
    .from('.menu__list a', { yPercent: 110, duration: reduced ? 0.01 : 1, stagger: 0.06, ease: 'expo.out' }, '-=0.45')
    .from('.menu__aside > *', { opacity: 0, y: 20, duration: reduced ? 0.01 : 0.9, stagger: 0.06, ease: 'expo.out' }, '<0.1');
  const setMenu = (open) => {
    menuOpen = open;
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? label.dataset.close : label.dataset.open;
    menu.setAttribute('aria-hidden', String(!open));
    menu.inert = !open;
    nav.classList.remove('is-hidden');
    if (open) { nav.classList.remove('nav--ink'); navTheme = 'dark'; }
    lock(open);
    if (open) { menu.classList.add('is-open'); menuTl.timeScale(1).play(); }
    else menuTl.timeScale(1.6).reverse();
  };
  toggle.addEventListener('click', () => setMenu(!menuOpen));

  /* ── Anchor links ──────────────────────── */
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2 || !$(id)) return;
    e.preventDefault();
    if (menuOpen) setMenu(false);
    scrollTo(id === '#top' ? 0 : id);
  }));

  /* ── Film modal ────────────────────────── */
  const film = $('#film');
  const filmVideo = $('[data-film-video]');
  let lastFocus = null;
  const openFilm = () => {
    lastFocus = document.activeElement;
    film.hidden = false;
    loadVideo(filmVideo);
    lock(true);
    gsap.fromTo(film, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' });
    gsap.fromTo('.film__frame', { scale: 0.92, y: 30 }, { scale: 1, y: 0, duration: 1.1 });
    filmVideo.play().catch(() => {});
    $('[data-film-close]').focus();
  };
  const closeFilm = () => {
    filmVideo.pause();
    gsap.to(film, { opacity: 0, duration: 0.4, ease: 'power2.in', onComplete: () => { film.hidden = true; lock(false); lastFocus?.focus(); } });
  };
  $$('[data-film-open]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openFilm(); }));
  $('[data-film-close]').addEventListener('click', closeFilm);
  film.addEventListener('click', (e) => { if (e.target === film) closeFilm(); });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!film.hidden) closeFilm(); else if (menuOpen) setMenu(false);
  });

  /* ── Cursor badge over the origin scene ── */
  const cursor = $('.cursor');
  const originPin = $('.origin__pin');
  if (fine && !reduced && cursor && originPin) {
    const xTo = gsap.quickTo(cursor, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(cursor, 'y', { duration: 0.5, ease: 'power3' });
    addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
    const show = (on) => gsap.to(cursor, { scale: on ? 1 : 0, duration: 0.5, ease: on ? 'back.out(1.6)' : 'power3.in' });
    originPin.addEventListener('pointerenter', () => show(true));
    originPin.addEventListener('pointerleave', () => show(false));
    originPin.addEventListener('click', openFilm);
    originPin.style.cursor = 'none';
    const btn = $('.play', originPin);
    btn.addEventListener('pointerenter', () => show(false));
    btn.addEventListener('pointerleave', () => show(true));
    btn.style.cursor = 'pointer';
  }

  if (reduced) {
    $$('.fields').forEach((f) => f.classList.add('is-native'));
    boot();
    return;
  }

  /* ════════ Scroll choreography (motion allowed) ════════ */
  const build = () => {

    /* Hero exit */
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      .to('[data-hero-media]', { clipPath: 'inset(0% 3% 14% 3% round 18px)', ease: 'none' }, 0)
      .to('.hero__video', { yPercent: 14, ease: 'none' }, 0)
      .to('.hero__content', { yPercent: -18, opacity: 0, ease: 'none' }, 0);
    gsap.set('[data-hero-media]', { clipPath: 'inset(0% 0% 0% 0% round 0px)' });

    /* Generic line reveals */
    $$('[data-lines]').forEach((el) => {
      if (el.closest('[data-origin]')) return;
      SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'split-l', autoSplit: true,
        onSplit: (self) => gsap.from(self.lines, {
          yPercent: 112, duration: 1.4, stagger: 0.1,
          scrollTrigger: { trigger: el, start: 'top 86%', once: true },
        }),
      });
    });

    /* Generic fades */
    $$('[data-reveal]').forEach((el) => {
      if (el.closest('[data-origin]')) return;
      gsap.from(el, { opacity: 0, y: 36, duration: 1.3, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* Manifesto word fill */
    $$('[data-fill]').forEach((el) => {
      const split = SplitText.create(el, { type: 'words', wordsClass: 'w' });
      gsap.to(split.words, {
        opacity: 1, ease: 'none', stagger: 0.12,
        scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 48%', scrub: 0.4 },
      });
    });

    /* Swirl: world ⇄ family */
    const swirl = $('[data-swirl]');
    if (swirl) {
      const tiles = $$('.tile', swirl);
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: swirl, start: 'top 75%', end: 'bottom bottom', scrub: 0.6 } });
      tiles.forEach((t, i) => {
        const d = parseFloat(t.dataset.depth || 1);
        const r = t.getBoundingClientRect();
        const cx = innerWidth / 2 - (r.left + r.width / 2);
        const cy = innerHeight / 2 - (r.top - swirl.getBoundingClientRect().top + r.height / 2);
        tl.fromTo(t, { x: cx * 0.92, y: cy * 0.92, scale: 0.25, opacity: 0, rotate: (i % 2 ? 1 : -1) * 6 },
          { x: 0, y: 0, scale: 1, opacity: 1, rotate: 0, duration: 0.34, ease: 'power3.out' }, 0.02 + i * 0.012);
        tl.to(t, { y: -Math.sign(cy || 1) * 46 * d, x: -cx * 0.08 * d, duration: 0.3 }, 0.38);
        tl.to(t, { x: -cx * 0.75 * d, y: -cy * 0.75 * d - 60, scale: 1.25, opacity: 0, duration: 0.24, ease: 'power2.in' }, 0.76);
      });
      tl.fromTo('.swirl__state.is-a', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.14, ease: 'power2.out' }, 0.06)
        .to('.swirl__state.is-a', { opacity: 0, y: -50, duration: 0.08, ease: 'power2.in' }, 0.44)
        .fromTo('.swirl__mark', { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.2, ease: 'power2.inOut' }, 0.44)
        .fromTo('.swirl__state.is-b', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.54)
        .fromTo('.swirl__meter b', { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
      tl.eventCallback('onUpdate', () => { swirl.dataset.navtheme = tl.progress() > 0.56 ? 'light' : 'dark'; });
    }

    /* Origin: window opens to full bleed */
    const origin = $('[data-origin]');
    if (origin) {
      const h2 = $('h2', origin);
      const split = SplitText.create(h2, { type: 'lines', mask: 'lines' });
      const reveal = gsap.timeline({ paused: true })
        .from(split.lines, { yPercent: 112, duration: 1.4, stagger: 0.1 })
        .from($$('[data-reveal]', origin), { opacity: 0, y: 30, duration: 1.1, stagger: 0.1 }, 0.25)
        .from('.origin__foot', { borderColor: 'rgba(244,241,234,0)', duration: 1 }, 0.3);
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: origin, start: 'top 60%', end: 'bottom bottom', scrub: 0.5,
          onUpdate: (s) => { s.progress > 0.42 ? reveal.play() : s.progress < 0.3 && reveal.reverse(); },
        },
      })
        .fromTo('[data-origin-media]', { clipPath: 'inset(24% 34% 24% 34% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 0.5, ease: 'power2.inOut' }, 0)
        .fromTo('[data-origin-media] img', { scale: 1.35 }, { scale: 1.04, duration: 1 }, 0)
        .fromTo('.origin__shade', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.3);
    }

    /* Founders parallax */
    $$('[data-parallax] img').forEach((img) => {
      gsap.fromTo(img, { yPercent: -13 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* Story: four scenes */
    const story = $('[data-story]');
    if (story) {
      const scenes = $$('[data-scene]', story);
      const texts = $$('[data-scene-text]', story);
      const bars = $$('.story__bars b', story);
      const num = $('[data-scene-num]', story);
      const n = scenes.length;
      let active = 0;
      const playScene = (i) => scenes.forEach((s, k) => {
        const v = $('video', s); if (!v) return;
        if (k === i) { loadVideo(v); v.play().catch(() => {}); } else v.pause();
      });
      const setText = (i) => {
        if (i === active) return;
        const from = texts[active], to = texts[i], dir = i > active ? 1 : -1;
        gsap.killTweensOf([from, to]);
        gsap.to(from, { opacity: 0, y: -30 * dir, duration: 0.35, ease: 'power2.in', onComplete: () => from.classList.remove('is-active') });
        to.classList.add('is-active');
        gsap.fromTo(to, { opacity: 0, y: 50 * dir }, { opacity: 1, y: 0, duration: 1.1, delay: 0.25 });
        active = i; num.textContent = i + 1; playScene(i);
      };
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: story, start: 'top top', end: 'bottom bottom', scrub: 0.5,
          onUpdate: (s) => {
            const p = s.progress;
            bars.forEach((b, i) => gsap.set(b, { scaleX: clamp((p - i / n) * n) }));
            setText(Math.min(n - 1, Math.floor(clamp(p + 0.03, 0, 0.999) * n)));
          },
          onToggle: (s) => { s.isActive ? playScene(active) : scenes.forEach((x) => $('video', x)?.pause()); },
        },
      });
      scenes.forEach((s, i) => {
        const media = s.firstElementChild;
        if (i > 0) {
          tl.fromTo(s, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.11, ease: 'power2.inOut' }, i / n - 0.07);
          tl.fromTo(media, { scale: 1.3 }, { scale: 1.06, duration: 0.3 }, i / n - 0.07);
          tl.to(scenes[i - 1].firstElementChild, { yPercent: -10, duration: 0.11 }, i / n - 0.07);
        } else tl.fromTo(media, { scale: 1.16 }, { scale: 1.04, duration: 0.25 }, 0);
      });
      tl.to({}, { duration: 0.01 }, 0.99);
      ScrollTrigger.create({ trigger: story, start: 'top 80%', once: true, onEnter: () => loadVideo($('video', scenes[0])) });
    }

    /* Marquee */
    const track = $('.marquee__track');
    if (track) {
      const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 26, repeat: -1 });
      ScrollTrigger.create({
        trigger: '.marquee', start: 'top bottom', end: 'bottom top',
        onUpdate: (s) => { gsap.to(loop, { timeScale: 1 + Math.min(6, Math.abs(s.getVelocity()) / 350), duration: 0.3, overwrite: true }); },
        onToggle: (s) => s.isActive ? loop.play() : loop.pause(),
      });
    }

    /* Fields: horizontal journey */
    const fields = $('[data-fields]');
    if (fields) {
      const ftrack = $('[data-fields-track]', fields);
      const cards = $$('[data-field]', fields);
      const navs = $$('.fields__nav span', fields);
      const fnum = $('[data-field-num]', fields);
      const bar = $('[data-fields-bar]', fields);
      const dist = () => Math.max(0, ftrack.scrollWidth - innerWidth);
      let cur = -1;
      const setField = (i) => {
        if (i === cur) return; cur = i;
        fnum.textContent = String(Math.max(1, i + 1)).padStart(2, '0');
        navs.forEach((s, k) => s.classList.toggle('is-on', k === i));
        const tint = i >= 0 ? getComputedStyle(cards[i]).getPropertyValue('--tint') : '#dff46e';
        gsap.to(bar, { backgroundColor: tint.trim() || '#dff46e', duration: 0.5 });
        gsap.to(fnum, { color: tint.trim() || '#dff46e', duration: 0.5 });
      };
      const move = gsap.to(ftrack, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: fields, pin: '.fields__pin', start: 'top top', end: () => '+=' + dist() * 1.15,
          scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: (s) => {
            gsap.set(bar, { scaleX: s.progress });
            const mid = innerWidth / 2; let best = -1, bd = 1e9;
            cards.forEach((c, i) => { const r = c.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - mid); if (d < bd && r.left < mid) { bd = d; best = i; } });
            setField(best);
          },
        },
      });
      cards.forEach((c) => {
        gsap.fromTo($('.field__media > *', c), { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: move, start: 'left right', end: 'right left', scrub: true } });
        gsap.from($$('h3, .field__line', c), { yPercent: 40, opacity: 0, duration: 1.2, stagger: 0.08, scrollTrigger: { trigger: c, containerAnimation: move, start: 'left 78%', toggleActions: 'play none none reverse' } });
      });
    }

    /* Stack cards */
    const stack = $$('[data-card]');
    stack.forEach((card, i) => {
      const inner = $('.card__inner', card);
      const next = stack[i + 1];
      if (next) gsap.to(inner, { scale: 0.9, filter: 'brightness(0.6)', ease: 'none', scrollTrigger: { trigger: next, start: 'top 85%', end: 'top top', scrub: true } });
      gsap.fromTo($('.card__media video', card), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } });
      const h = $('h3', card);
      SplitText.create(h, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: (self) => gsap.from(self.lines, { yPercent: 112, duration: 1.4, stagger: 0.1, scrollTrigger: { trigger: card, start: 'top 45%', once: true } }) });
    });

    /* Invitation count */
    const cu = $('[data-countup]');
    if (cu) {
      const o = { v: 0 }; const end = +cu.dataset.countup;
      cu.textContent = '0';
      gsap.to(o, { v: end, duration: 2.6, ease: 'expo.out', onUpdate: () => { cu.textContent = Math.round(o.v); }, scrollTrigger: { trigger: cu, start: 'top 88%', once: true } });
      gsap.fromTo('.invite__num', { yPercent: 14 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: '.invite__figure', start: 'top bottom', end: 'bottom top', scrub: true } });
    }

    /* Footer wordmark */
    gsap.fromTo('.foot__word img', { yPercent: 70 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  };

  const fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2500))]).then(() => {
    build();
    boot();
  });
  addEventListener('load', () => ScrollTrigger.refresh());
})();

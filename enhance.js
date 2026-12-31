/* =============================================
   THE TABOR MARKET — enhance.js
   Smooth scroll + scroll choreography.

   Lenis ........ smooth scrolling (darkroomengineering/lenis, MIT)
   GSAP ......... ScrollTrigger + SplitText (gsap.com, free)
   React Bits ... Spotlight card, Decrypted text and Scroll Velocity
                  ideas, re-written in plain JS (DavidHDev/react-bits)
   Everything here is progressive: if a library fails to load, or the
   visitor prefers reduced motion, the page still works and every
   element is visible.
   ============================================= */
(function () {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const root  = document.documentElement;

  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE    = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const HAS_GSAP = !!(window.gsap && window.ScrollTrigger);
  const HAS_LENIS = typeof window.Lenis === 'function';

  const REVEAL_SELECTOR = [
    '.trade-item', '.why-list li', '.social-card', '.section-heading', '.why-quote',
    '.zone-card', '.faction', '.survival-text', '.hl-figure', '.partner-card',
    '.section-label', '.faction-block', '.join-cta-block'
  ].join(', ');

  /* ── 0. Reveal targets get their hidden start state from CSS (.reveal) ── */
  const revealTargets = $$(REVEAL_SELECTOR);
  revealTargets.forEach(el => el.classList.add('reveal'));

  function showAll() { revealTargets.forEach(el => el.classList.add('visible')); }

  if (REDUCED) {
    showAll();
  } else if (!HAS_GSAP) {
    // Fallback: plain IntersectionObserver reveal (no libraries needed)
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }), { threshold: 0.12 });
      revealTargets.forEach(el => io.observe(el));
    } else showAll();
  }

  /* ── 1. LENIS smooth scroll (desktop wheel; touch stays native) ── */
  let lenis = null;
  if (HAS_LENIS && !REDUCED) {
    try {
      lenis = new Lenis({
        lerp: 0.1,
        wheelMultiplier: 1,
        smoothWheel: true,
        anchors: { offset: -72 }        // in-page links glide, clear of the fixed nav
      });
      root.classList.add('lenis-on');
      window.__lenis = lenis;

      if (HAS_GSAP) {
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
      } else {
        const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
        requestAnimationFrame(raf);
      }

      // The ban-appeal modal scrolls on its own and must lock the page behind it.
      const overlay = $('#appealModalOverlay');
      const modal = $('.appeal-modal');
      if (modal) modal.setAttribute('data-lenis-prevent', '');
      if (overlay) {
        const sync = () => (overlay.hidden ? lenis.start() : lenis.stop());
        new MutationObserver(sync).observe(overlay, { attributes: true, attributeFilter: ['hidden'] });
        sync();
      }
    } catch (err) { console.warn('[TTM] Lenis failed, using native scroll', err); lenis = null; }
  }

  /* One scroll subscription for everything lightweight (nav, progress bar). */
  const scrollSubs = [];
  const currentY = () => (lenis ? lenis.scroll : window.scrollY);
  function onScroll(fn) { scrollSubs.push(fn); }
  if (lenis) lenis.on('scroll', () => scrollSubs.forEach(f => f(currentY())));
  else window.addEventListener('scroll', () => scrollSubs.forEach(f => f(currentY())), { passive: true });

  /* ── 2. Scroll progress bar ── */
  (function progressBar() {
    const bar = $('.scroll-progress span');
    if (!bar) return;
    let ticking = false;
    const paint = y => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';
      ticking = false;
    };
    onScroll(y => { if (!ticking) { ticking = true; requestAnimationFrame(() => paint(y)); } });
    paint(currentY());
  })();

  /* ── 3. Nav: shrink after the hero starts, hide on scroll down, show on scroll up ── */
  (function navBehaviour() {
    const nav = $('.nav');
    if (!nav) return;
    let last = currentY();
    onScroll(y => {
      nav.classList.toggle('nav--scrolled', y > 80);
      const overlay = $('#appealModalOverlay');
      const modalOpen = overlay && !overlay.hidden;
      if (!modalOpen && y > last + 6 && y > 240) nav.classList.add('nav--hidden');
      else if (y < last - 4 || y <= 240) nav.classList.remove('nav--hidden');
      last = y;
    });
  })();

  /* ── 4. Headline scramble on hover (React Bits "Decrypted Text", structure-safe) ── */
  (function scrambleHeadings() {
    if (REDUCED || !FINE) return;
    const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
    $$('.section-heading, .hero-headline, .zone-name, .trade-item h3').forEach(el => {
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
      let running = false;

      el.addEventListener('pointerenter', () => {
        if (running) return;
        // Walk text nodes so <br> and other markup survive the effect.
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const nodes = [];
        let n;
        while ((n = walker.nextNode())) if (n.nodeValue.trim()) nodes.push({ node: n, orig: n.nodeValue });
        if (!nodes.length) return;

        running = true;
        let frame = 0;
        const timer = setInterval(() => {
          frame++;
          let seen = 0;
          const reveal = frame * 1.6;
          nodes.forEach(({ node, orig }) => {
            node.nodeValue = Array.from(orig).map(ch => {
              if (/\s/.test(ch)) return ch;
              return (seen++ < reveal) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
            }).join('');
          });
          if (frame > 14) {
            nodes.forEach(({ node, orig }) => { node.nodeValue = orig; });
            clearInterval(timer);
            running = false;
          }
        }, 38);
      });
    });
  })();

  /* ── 5. Spotlight cards (React Bits "Spotlight Card") ── */
  (function spotlightCards() {
    if (!FINE) return;
    $$('.trade-item, .zone-card, .social-card, .partner-card, .faction-block').forEach(card => {
      card.classList.add('spot');
      const glow = document.createElement('span'); glow.className = 'spot-glow'; glow.setAttribute('aria-hidden', 'true');
      const edge = document.createElement('span'); edge.className = 'spot-edge'; edge.setAttribute('aria-hidden', 'true');
      card.prepend(glow); card.append(edge);

      let raf = 0, px = 0, py = 0;
      const paint = () => {
        raf = 0;
        card.style.setProperty('--mx', px + 'px');
        card.style.setProperty('--my', py + 'px');
      };
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        px = e.clientX - r.left; py = e.clientY - r.top;
        if (!raf) raf = requestAnimationFrame(paint);
      }, { passive: true });
      card.addEventListener('pointerenter', () => card.classList.add('spot--on'));
      card.addEventListener('pointerleave', () => card.classList.remove('spot--on'));
      card.addEventListener('focusin', e => {
        if (!e.target.matches(':focus-visible')) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', r.width / 2 + 'px');
        card.style.setProperty('--my', r.height / 2 + 'px');
        card.classList.add('spot--on');
      });
      card.addEventListener('focusout', () => card.classList.remove('spot--on'));
    });
  })();

  /* ── 6. Lore banner: velocity-driven marquee (React Bits "Scroll Velocity") ── */
  let loreTween = null;
  (function loreMarquee() {
    const banner = $('.lore-banner');
    const text = banner && $('.lore-text', banner);
    if (!banner || !text || REDUCED) { if (banner) banner.classList.add('lore-banner--static'); return; }

    const track = document.createElement('div');
    track.className = 'lore-track';
    const clone = text.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    text.parentNode.insertBefore(track, text);
    track.append(text, clone);
    banner.classList.add('lore-banner--marquee');

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'lore-toggle';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-label', 'Pause scrolling lore text');
    toggle.textContent = 'Pause';
    banner.append(toggle);

    let paused = false, hovering = false, boost = 0;

    if (HAS_GSAP) {
      const build = () => {
        const prog = loreTween ? loreTween.progress() : 0;
        if (loreTween) loreTween.kill();
        const w = text.offsetWidth || 3000;
        loreTween = gsap.to(track, { xPercent: -50, duration: w / 55, ease: 'none', repeat: -1 });
        loreTween.progress(prog);
      };
      build();
      window.addEventListener('resize', () => { clearTimeout(build._t); build._t = setTimeout(build, 200); });

      if (lenis) lenis.on('scroll', e => { boost = clamp(Math.abs(e.velocity) / 7, 0, 5); });
      gsap.ticker.add(() => {
        boost *= 0.93;
        const target = (paused || hovering) ? 0 : 1 + boost;
        loreTween.timeScale(loreTween.timeScale() + (target - loreTween.timeScale()) * 0.12);
      });
      ScrollTrigger.create({
        trigger: banner, start: 'top bottom', end: 'bottom top',
        onToggle: s => { if (!paused) s.isActive ? loreTween.resume() : loreTween.pause(); }
      });
    } else {
      // CSS-only fallback
      track.style.animation = 'lore-scroll 70s linear infinite';
    }

    if (FINE) {
      banner.addEventListener('pointerenter', () => { hovering = true; });
      banner.addEventListener('pointerleave', () => { hovering = false; });
    }
    toggle.addEventListener('click', () => {
      paused = !paused;
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', paused ? 'Resume scrolling lore text' : 'Pause scrolling lore text');
      toggle.textContent = paused ? 'Play' : 'Pause';
      if (!HAS_GSAP) track.style.animationPlayState = paused ? 'paused' : 'running';
    });
  })();

  /* ── 7. GSAP choreography ── */
  if (HAS_GSAP && !REDUCED) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    root.classList.add('gsap-ready');

    // 7a. Hero headline: characters rise in, then the split is removed so the
    //     glitch layers and hover scramble keep working on plain text.
    (function heroIntro() {
      const h = $('.hero-headline');
      if (!h || !window.SplitText) return;
      try {
        const split = SplitText.create(h, { type: 'chars', charsClass: 'hl-char' });
        gsap.from(split.chars, {
          autoAlpha: 0, yPercent: 55, rotateX: -80, transformOrigin: '50% 100% -20',
          duration: 0.8, ease: 'power3.out', stagger: 0.035, delay: 0.55,
          onComplete: () => split.revert()
        });
      } catch (err) { console.warn('[TTM] SplitText skipped', err); }
    })();

    // 7b. Hero depth on scroll: fog drifts slower, copy fades as you leave.
    (function heroScroll() {
      const hero = $('.hero');
      if (!hero) return;
      const fog = $('#fog');
      const inner = $('.hero-inner');
      if (fog) gsap.to(fog, { yPercent: 18, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      if (inner) gsap.to(inner, { opacity: 0.1, ease: 'none',
        scrollTrigger: { trigger: hero, start: '35% top', end: 'bottom top', scrub: true } });
    })();

    // 7c. Scroll reveal, batched so siblings stagger together.
    ScrollTrigger.batch(revealTargets, {
      start: 'top 90%',
      once: true,
      onEnter: batch => {
        gsap.to(batch, {
          opacity: 1, x: 0, y: 0, scale: 1,
          duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true,
          onComplete() {
            batch.forEach(el => { el.classList.add('visible'); gsap.set(el, { clearProps: 'opacity,transform,visibility' }); });
          }
        });
      }
    });

    // 7d. Join banner: slow settle as it crosses the screen.
    (function bannerSettle() {
      const b = $('.section-join-banner');
      if (!b) return;
      gsap.fromTo(b, { scale: 1.07, yPercent: -3 }, { scale: 1, yPercent: 3, ease: 'none',
        scrollTrigger: { trigger: b, start: 'top bottom', end: 'bottom top', scrub: true } });
    })();

    // 7e. Hairline figures drift a touch against the scroll for depth.
    $$('.hl-figure').forEach(fig => {
      gsap.fromTo(fig.querySelector('.hl-stage'), { yPercent: 4 }, { yPercent: -4, ease: 'none',
        scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Layout moves once fonts and media land; recompute trigger positions.
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('ttm:figures-ready', refresh);
  }
})();

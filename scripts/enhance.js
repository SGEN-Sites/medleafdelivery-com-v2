/*! enhance.js: MedLeaf Delivery, ENHANCE-ONLY layer.
 * Interaction, motion and responsiveness only. Every word, image, link and heading stays as the live page has
 * it; this file only adds small UI labels (Prev/Next, Read more, Copied ✓, day tabs, Close, the city search and
 * the deal countdown, the hero video's pause button) and behaviour. Styles: styles/overrides.css. Motion is scoped
 * under html.ml-fx, which this file sets; the hero bento's layout under html.ml-js, which the head script sets before
 * the first paint (so it holds even if this file never runs). With JS off or ?fx=off the page is the untouched static
 * copy. Needs site.js (window.ML). */
(function () {
  'use strict';
  var d = document, html = d.documentElement, ML = window.ML;
  if (!ML || html.getAttribute('data-fx') === 'off') return;
  html.classList.add('ml-fx');
  var $ = ML.$, $$ = ML.$$, on = ML.on;
  var inner = $('main main') || $('main');
  var sections = inner ? Array.prototype.slice.call(inner.children) : [];
  var hero = sections[0];
  function byHeading(re) {
    for (var i = 0; i < sections.length; i++) { var h = sections[i].querySelector('h1,h2'); if (h && re.test(h.textContent.replace(/\s+/g, ' '))) return sections[i]; }
    return null;
  }
  function el(tag, cls, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  var SVG = {
    pause: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.6v12.8a1 1 0 0 0 1.53.85l10.2-6.4a1 1 0 0 0 0-1.7L9.53 4.75A1 1 0 0 0 8 5.6z"/></svg>',
    left: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
  };
  var smooth = function () { return ML.reduced() ? 'auto' : 'smooth'; };
  var wide = function () { return window.matchMedia && matchMedia('(min-width: 1024px)').matches; };

  // ------------------------------------------------------------------------------------- press ripple (shared)
  ML.ripple = function (host, e, tone) {
    if (ML.reduced()) return;
    var r = host.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
    var x = e && e.clientX ? e.clientX - r.left : r.width / 2, y = e && e.clientY ? e.clientY - r.top : r.height / 2;
    var sp = el('span', 'ml-ui ml-ripple' + (tone ? ' ml-ripple-' + tone : ''));
    sp.setAttribute('aria-hidden', 'true');
    sp.style.width = sp.style.height = s + 'px';
    sp.style.left = (x - s / 2) + 'px';
    sp.style.top = (y - s / 2) + 'px';
    host.appendChild(sp);
    setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 700);
  };
  function pressable(a, tone) {
    if (!a || a.classList.contains('ml-press')) return;
    a.classList.add('ml-press', 'ml-ripple-host');
    on(a, 'pointerdown', function (e) { if (e.button === 0) ML.ripple(a, e, tone); });
    on(a, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') ML.ripple(a, null, tone); });
  }

  // ------------------------------------------------------------------------------------- site-wide scroll reveal
  // The live page's framer-motion entrances (opacity 0 + offset) were turned into data-ml-reveal by the build,
  // so without JS everything is simply visible. Here, only elements BELOW the fold at load are held back, and
  // never hidden: they start at opacity .4 and 16 px, and finish in 380 ms when ~15% is on screen, siblings
  // 50 ms apart. The hero is never held back (it is the largest paint). If the observer is missing nothing is
  // held back; a scroll check and beforeprint release anything the observer did not.
  function reveal() {
    if (!('IntersectionObserver' in window)) return;
    var vh = window.innerHeight, pending = [];
    $$('[data-ml-reveal]').forEach(function (n) {
      if (hero && hero.contains(n)) return;
      // a wrapper laid out with display: contents (the compact deal cards, 768 px and up) has no box to fade or
      // to observe: its children take its reveal
      var kind = n.getAttribute('data-ml-reveal');
      (getComputedStyle(n).display === 'contents' ? [].slice.call(n.children) : [n]).forEach(function (m) {
        var r = m.getBoundingClientRect();
        if (r.top < vh * 0.92 && r.bottom > 0) return;
        if (m !== n && !m.hasAttribute('data-ml-reveal')) m.setAttribute('data-ml-reveal', kind);
        m.classList.add('ml-rv');
        pending.push(m);
      });
    });
    if (!pending.length) return;
    function show(n, delay) {
      if (!n.classList.contains('ml-rv') || n.classList.contains('ml-in')) return;
      n.style.transitionDelay = (delay || 0) + 'ms';
      n.classList.add('ml-in');
      io.unobserve(n);
      setTimeout(function () { n.style.transitionDelay = ''; n.classList.remove('ml-rv', 'ml-in'); }, 380 + (delay || 0) + 80);
    }
    var io = new IntersectionObserver(function (entries) {
      var count = new Map();
      entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; })
        .sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; })
        .forEach(function (n) { var k = count.get(n.parentNode) || 0; count.set(n.parentNode, k + 1); show(n, Math.min(k, 5) * 50); });
    }, { threshold: 0.15 });
    pending.forEach(function (n) { io.observe(n); });
    var sweep = function () {
      var h = window.innerHeight;
      pending.forEach(function (n) { if (n.classList.contains('ml-rv') && !n.classList.contains('ml-in')) { var r = n.getBoundingClientRect(); if (r.top < h * 0.85 && r.bottom > h * 0.15) show(n, 0); } });
    };
    var t = null;
    on(window, 'scroll', function () { clearTimeout(t); t = setTimeout(sweep, 300); }, { passive: true });
    on(window, 'beforeprint', function () { pending.forEach(function (n) { show(n, 0); }); });
    ML.revealAll = function () { pending.forEach(function (n) { show(n, 0); }); };
  }

  // ------------------------------------------------------------------------------------- header
  // Sticky as before; once the hero has scrolled away it gains depth: a light backdrop blur, a soft shadow and
  // the brand's pink-to-blue hairline. Order Now: lime glow on hover, press scale and ripple.
  function header() {
    var h = $('body > header');
    if (!h) return;
    if (hero && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { h.classList.toggle('ml-header-solid', !es[0].isIntersecting); }, { rootMargin: '-' + (h.offsetHeight || 64) + 'px 0px 0px 0px' });
      io.observe(hero);
    }
    $$('a', h).forEach(function (a) { if (/^\s*Order Now\s*$/.test(a.textContent)) { a.classList.add('ml-order'); pressable(a); } });
    // the mobile menu's own Order Now (built from a template when the menu opens)
    on(d, 'ml:modal', function () { $$('[data-ml-portal="mobile-menu"] a').forEach(function (a) { if (/^\s*Order Now\s*$/.test(a.textContent)) { a.classList.add('ml-order'); pressable(a); } }); });
  }

  // ------------------------------------------------------------------------------------- hero
  // ------------------------------------------------------------------------- hero video: pause / play
  // The live background video loops with no way to stop it. Moving content that starts on its own and runs past
  // 5 s needs a pause control (WCAG 2.2.2): one 44 px button at the hero's top right (overrides.css says why), after
  // the hero's content in the tab order, shown only while the video plays (site.js). The choice holds for the visit.
  function heroVideoButton() {
    if (!hero || !$('template[data-ml-hero-video]', hero)) return;
    var btn = el('button', 'ml-ui ml-vid-btn');
    btn.type = 'button';
    btn.hidden = true;
    hero.appendChild(btn);
    var paint = function () {
      var paused = !!ML.heroVideoPaused;
      btn.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
      btn.innerHTML = paused ? SVG.play : SVG.pause;
    };
    var sync = function () { btn.hidden = !ML.heroVideo; paint(); };
    on(btn, 'click', function () {
      ML.heroVideoPaused = !ML.heroVideoPaused;
      var v = ML.heroVideo;
      if (v) { if (ML.heroVideoPaused) v.pause(); else { var p = v.play(); if (p && p.catch) p.catch(function () { /* the photo stays */ }); } }
      paint();
    });
    on(d, 'ml:herovideo', sync);
    sync();
  }

  function heroFx() {
    if (!hero) return;
    // 3D tilt with a light reflection, desktop pointers only, never with reduced motion. Not on the bento card (the
    // build's .ml-bento): there each tile lifts on its own (overrides.css 1b).
    var card = $('.max-w-2xl > div', hero);
    if (card && ML.finePointer() && !$('.ml-bento', card)) {
      card.classList.add('ml-tilt');
      var glare = el('span', 'ml-ui ml-glare');
      glare.setAttribute('aria-hidden', 'true');
      card.appendChild(glare);
      var tx = 0, ty = 0, cx = 0, cy = 0, run = false, mx = 50, my = 50;
      var loop = function () {
        cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
        card.style.transform = 'perspective(1100px) rotateX(' + cy.toFixed(3) + 'deg) rotateY(' + cx.toFixed(3) + 'deg)';
        card.style.setProperty('--ml-gx', mx.toFixed(1) + '%');
        card.style.setProperty('--ml-gy', my.toFixed(1) + '%');
        if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.01) requestAnimationFrame(loop); else { run = false; if (!tx && !ty) card.style.transform = ''; }
      };
      var kick = function () { if (!run) { run = true; requestAnimationFrame(loop); } };
      on(card, 'pointermove', function (e) {
        if (ML.reduced() || !wide() || e.pointerType !== 'mouse') return;
        var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        tx = (px - 0.5) * 7; ty = (0.5 - py) * 5; mx = px * 100; my = py * 100;
        card.classList.add('ml-tilting');
        kick();
      });
      on(card, 'pointerleave', function () { tx = 0; ty = 0; card.classList.remove('ml-tilting'); kick(); });
    }
    // the 4.9 rating pill goes to the reviews
    var reviews = sections[2];
    var stars = $$('span', hero).filter(function (s) { return /verified reviews/.test(s.textContent); })[0];
    var pill = stars && stars.parentElement;
    if (pill && reviews) {
      var rating = $$('span', pill).filter(function (s) { return /^\d\.\d$/.test(s.textContent.trim()); })[0];
      var total = $('span.font-semibold', stars);
      pill.classList.add('ml-pill-link');
      pill.setAttribute('role', 'link');
      pill.tabIndex = 0;
      pill.setAttribute('aria-label', (rating ? rating.textContent.trim() + ' rating, ' : '') + (total ? total.textContent.trim() + ' ' : '') + 'verified reviews: read the reviews');
      var go = function () {
        reviews.scrollIntoView({ behavior: smooth(), block: 'start' });
        var sc = $('[data-ml-carousel]', reviews);
        if (sc) setTimeout(function () { sc.focus({ preventScroll: true }); }, ML.reduced() ? 0 : 450);
      };
      on(pill, 'click', go);
      on(pill, 'keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    }
    pressable($('a[aria-label="Shop everyday cannabis deals"]', hero));
  }

  // ------------------------------------------------------------------------------------- trust ticker
  // The CSS marquee becomes a JS one so it can pause (hover, focus, tap) and be dragged or swiped with
  // momentum; same speed as the live (one set every 30 s). Reduced motion: a static wrapping row.
  function ticker() {
    var wrap = sections[1], track = wrap && $('.animate-marquee', wrap);
    if (!track) return;
    var items = Array.prototype.slice.call(track.children), half = Math.floor(items.length / 2);
    items.slice(half).forEach(function (n) { n.setAttribute('aria-hidden', 'true'); n.classList.add('ml-dup'); });
    wrap.classList.add('ml-ticker');
    var x = 0, w = 0, v = 0, speed = 0, paused = false, hover = false, dragging = false, visible = true, raf = 0, last = 0;
    var sx = 0, sp = 0, lx = 0, lt = 0, moved = 0;
    function measure() { w = track.offsetWidth / 2; speed = w / 30; }
    function frame(t) {
      raf = 0;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      if (!dragging) {
        if (Math.abs(v) > 8) { x += v * dt; v *= Math.pow(0.05, dt); } else { v = 0; if (!paused && !hover) x -= speed * dt; }
      }
      if (w) { while (x <= -w) x += w; while (x > 0) x -= w; }
      track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      if (visible && !html.classList.contains('ml-rm')) raf = requestAnimationFrame(frame); else last = 0;
    }
    function start() { if (!raf && visible && !html.classList.contains('ml-rm')) raf = requestAnimationFrame(frame); }
    function mode() {
      var rm = html.classList.contains('ml-rm');
      wrap.classList.toggle('ml-ticker-static', rm);
      track.classList.toggle('ml-ticker-js', !rm);
      if (rm) { track.style.transform = ''; } else { measure(); start(); }
    }
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Highlights');
    wrap.tabIndex = 0;
    on(wrap, 'pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    on(wrap, 'pointerleave', function (e) { if (e.pointerType === 'mouse') hover = false; last = 0; });
    on(wrap, 'focusin', function () { paused = true; v = 0; wrap.classList.add('ml-paused'); });
    on(wrap, 'focusout', function () { paused = false; wrap.classList.remove('ml-paused'); });
    on(wrap, 'pointerdown', function (e) {
      if (html.classList.contains('ml-rm')) return;
      dragging = true; moved = 0; sx = lx = e.clientX; sp = x; lt = performance.now(); v = 0;
      try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      wrap.classList.add('ml-dragging');
    });
    on(wrap, 'pointermove', function (e) {
      if (!dragging) return;
      var now = performance.now(), dx = e.clientX - lx;
      moved = Math.max(moved, Math.abs(e.clientX - sx));
      x = sp + (e.clientX - sx);
      if (now > lt) v = 0.8 * (dx / ((now - lt) / 1000)) + 0.2 * v;
      lx = e.clientX; lt = now;
      start();
    });
    var end = function (e) {
      if (!dragging) return;
      dragging = false;
      wrap.classList.remove('ml-dragging');
      if (performance.now() - lt > 80) v = 0;
      // a tap (no drag) on touch toggles the pause
      if (moved < 6 && e && e.pointerType !== 'mouse') { paused = !paused; wrap.classList.toggle('ml-paused', paused); v = 0; }
      start();
    };
    on(wrap, 'pointerup', end);
    on(wrap, 'pointercancel', end);
    var onScreen = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; visible = onScreen && !d.hidden; if (visible) start(); }).observe(wrap);
    on(d, 'visibilitychange', function () { visible = onScreen && !d.hidden; if (visible) start(); });
    on(window, 'resize', ML.raf(measure));
    on(d, 'ml:rm', mode);
    if (window.matchMedia) { var mq = matchMedia('(prefers-reduced-motion: reduce)'); var f = function () { setTimeout(mode, 0); }; if (mq.addEventListener) mq.addEventListener('change', f); else if (mq.addListener) mq.addListener(f); }
    mode();
  }

  // ------------------------------------------------------------------------------------- Google reviews: marquee wall
  // Concept A, "Marquee Wall" (the operator's pick). The 22 live cards become two rows, cards 1-11 and 12-22 (so the
  // reading order stays 1..22), drifting in opposite directions, each card with its full text. overrides.css lays the
  // two rows out before the first paint (html.ml-js), so building them here moves nothing.
  // The seamless loop needs a copy of each row in front of it: the copies are aria-hidden and inert, carry no ids and
  // no headings, and draw their words with CSS (content: attr()), so the page text, its headings and find-in-page still
  // hold each review once. Controls: Pause/Play, Previous and Next (44 px, icon buttons with names). The drift eases to
  // a stop under the mouse (that row), while keyboard focus is in the carousel (Play overrides that), off screen and in
  // a hidden tab. Rows drag and swipe (a vertical swipe still scrolls the page), side-swipe on a trackpad, and follow the
  // arrow, Home and End keys on the region. Reduced motion (html.ml-rm, OS or the widget's Stop Animations): no drift;
  // each row is a plain sideways scroller with snap, and Previous/Next jump at once.
  function reviewsCarousel() {
    var sec = sections[2], sc = sec && $('[class*="overflow-x-auto"]', sec);
    if (!sc) return;
    var cards = Array.prototype.slice.call(sc.children), n = cards.length, half = Math.ceil(n / 2);
    if (n < 4) return;
    var host = sc.parentElement;
    var isRM = function () { return html.classList.contains('ml-rm'); };
    var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
    sc.id = sc.id || 'ml-reviews';
    sc.setAttribute('data-ml-carousel', '');
    sc.setAttribute('role', 'region');
    sc.setAttribute('aria-roledescription', 'carousel');
    sc.setAttribute('aria-label', 'Google reviews');
    sc.tabIndex = 0;
    sec.classList.add('ml-reviews', 'ml-mq');
    cards.forEach(function (c, i) { c.classList.add('ml-mq-card'); c.setAttribute('role', 'group'); c.setAttribute('aria-roledescription', 'slide'); c.setAttribute('aria-label', (i + 1) + ' of ' + n); });

    // a decorative copy of a card: hidden from assistive tech and from the keyboard, no ids, no heading, and its words
    // drawn by CSS (each text node becomes an empty span whose ::before shows it), so no review is in the DOM twice
    function ghost(card) {
      var g = card.cloneNode(true), texts = [], w = d.createTreeWalker(g, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) texts.push(w.currentNode);
      texts.forEach(function (t) {
        if (!t.data.trim()) return;
        var s = el('span', 'ml-mq-t');
        s.setAttribute('data-ml-t', t.data);
        t.parentNode.replaceChild(s, t);
      });
      $$('h1,h2,h3,h4,h5,h6', g).forEach(function (h) { var x = el('div', h.className); while (h.firstChild) x.appendChild(h.firstChild); h.parentNode.replaceChild(x, h); });
      [g].concat($$('[id]', g)).forEach(function (x) { x.removeAttribute('id'); });
      ['role', 'aria-roledescription', 'aria-label'].forEach(function (a) { g.removeAttribute(a); });
      g.classList.remove('ml-mq-card', 'is-hot');
      g.classList.add('ml-mq-dup');
      g.setAttribute('aria-hidden', 'true');
      g.setAttribute('inert', '');
      return g;
    }
    // row k: [copies][originals]; offset = how far the track is moved left (the track's transform is -offset)
    var rows = [cards.slice(0, half), cards.slice(half)].map(function (list, k) {
      var row = el('div', 'ml-mq-row'), track = el('div', 'ml-mq-track'), dups = list.map(ghost);
      dups.concat(list).forEach(function (c) { track.appendChild(c); });
      row.appendChild(track);
      return { el: row, track: track, n: list.length, items: dups.concat(list), sets: 2, dir: k ? -1 : 1, phase: k ? 0.5 : 0,
        offset: 0, v: 0, fling: false, hover: false, drag: null, glide: null, hot: null, pos0: 0, step: 0, setW: 0, viewW: 0, sl: 0 };
    });
    rows.forEach(function (r) { sc.appendChild(r.el); });
    sc.classList.add('ml-mq-on');

    // Pause/Play, Previous, Next: in the strip overrides.css keeps free above the rows
    var head = el('div', 'ml-ui ml-mq-head');
    var bPause = el('button', 'ml-ui ml-mq-btn ml-mq-pause'), bPrev = el('button', 'ml-ui ml-mq-btn ml-mq-prev'), bNext = el('button', 'ml-ui ml-mq-btn ml-mq-next');
    [bPause, bPrev, bNext].forEach(function (b) { b.type = 'button'; b.setAttribute('aria-controls', sc.id); head.appendChild(b); });
    bPrev.setAttribute('aria-label', 'Previous reviews'); bPrev.innerHTML = SVG.left;
    bNext.setAttribute('aria-label', 'Next reviews'); bNext.innerHTML = SVG.right;
    host.insertBefore(head, sc);

    var paused = false, held = false, freed = false, inView = false, pre = false, wasRM = isRM();
    var gut = 0, raf = 0, last = 0, boost = 0, boostT = 0;
    function paintPause() {
      bPause.setAttribute('aria-label', paused ? 'Play reviews' : 'Pause reviews');
      bPause.innerHTML = paused ? SVG.play : SVG.pause;
      bPause.classList.toggle('is-paused', paused);
    }
    function measure() {
      gut = head.getBoundingClientRect().left - sc.getBoundingClientRect().left;
      rows.forEach(function (r) {
        var a = r.items[r.n];
        r.viewW = r.el.clientWidth;
        r.step = r.items[r.n + 1].offsetLeft - a.offsetLeft;
        if (isRM()) return;
        r.pos0 = r.items[0].offsetLeft;
        r.setW = a.offsetLeft - r.pos0;
        // very wide (or zoomed-out) windows: one more copy behind the originals until a row always fills the window
        while (r.setW > 0 && r.sets < 6 && r.sets * r.setW < r.setW + r.viewW + r.step) {
          r.items.slice(r.n, 2 * r.n).forEach(function (c) { var g = ghost(c); r.track.appendChild(g); r.items.push(g); });
          r.sets++;
        }
      });
    }
    function wrap(r) { if (!r.setW) return 0; var b = r.offset; r.offset = ((r.offset % r.setW) + r.setW) % r.setW; return r.offset - b; }
    function apply(r) { r.track.style.transform = 'translate3d(' + (-r.offset).toFixed(2) + 'px,0,0)'; }
    // the first original card on the content gutter (the controls' left edge); phase 0.5 staggers row 2 by half a card
    function home(r, phase) { return r.setW + r.pos0 + (phase == null ? r.phase : phase) * r.step - gut; }
    function snap(r, x) { var k = Math.round((x + gut - r.pos0 - r.phase * r.step) / r.step); return r.pos0 + (k + r.phase) * r.step - gut; }
    function near(r, x) { return r.setW ? x + Math.round((r.offset - x) / r.setW) * r.setW : x; }
    function base() { return innerWidth < 640 ? 24 : 32; } // px per second
    function autoOn() { return !isRM() && !paused && !held && inView && !d.hidden; }
    function kick() { if (raf || isRM()) return; last = 0; raf = requestAnimationFrame(frame); }
    function frame(now) {
      raf = 0;
      if (isRM()) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60, busy = false, auto = autoOn(), away = !inView || d.hidden;
      last = now;
      boostT *= Math.exp(-dt / 0.2);
      boost += (boostT - boost) * (1 - Math.exp(-dt / 0.12));
      if (Math.abs(boost) < 0.003 && Math.abs(boostT) < 0.003) { boost = 0; boostT = 0; }
      rows.forEach(function (r) {
        if (r.drag) { busy = true; return; }
        // off screen or in a hidden tab: a glide ends where it was going, a fling stops, and no more frames run
        if (away) { if (r.glide) { r.offset = r.glide.to; r.glide = null; wrap(r); apply(r); } r.v = 0; r.fling = false; return; }
        if (r.glide) {
          if (r.glide.t0 == null) r.glide.t0 = now;
          var t = Math.min(1, (now - r.glide.t0) / r.glide.dur);
          r.offset = r.glide.from + (r.glide.to - r.glide.from) * easeOut(t);
          var sh = wrap(r);
          r.glide.from += sh; r.glide.to += sh;
          if (t >= 1) r.glide = null;
          apply(r); busy = true; return;
        }
        // the row under the mouse eases to a soft stop; Pause and keyboard focus settle within about half a second
        var target = auto && !r.hover ? base() * r.dir * (1 + boost) : 0, stop = target === 0 && (paused || held);
        if (stop) r.fling = false;
        var tau = stop ? 0.14 : r.fling ? 0.6 : 0.32;
        r.v += (target - r.v) * (1 - Math.exp(-dt / tau));
        if (r.fling && Math.abs(r.v - target) < 6) r.fling = false;
        if (target === 0 && Math.abs(r.v) < 0.6) r.v = 0;
        if (r.v !== 0) { r.offset += r.v * dt; wrap(r); apply(r); busy = true; }
      });
      if (busy || auto) raf = requestAnimationFrame(frame); else last = 0;
    }
    function glideTo(r, to, dur) {
      r.v = 0; r.fling = false;
      to = near(r, to);
      r.glide = { from: r.offset, to: to, t0: null, dur: dur || Math.min(900, Math.max(420, 380 + Math.abs(to - r.offset) * 0.12)) };
      kick();
    }
    // Previous / Next: both rows one card along their own direction, snapped to card edges; reduced motion: the rows
    // scroll one card at once (from either end, round to the other end)
    function stepAll(sign) {
      rows.forEach(function (r) {
        if (isRM()) {
          var max = r.el.scrollWidth - r.el.clientWidth, x = r.el.scrollLeft;
          r.el.scrollTo({ left: sign > 0 ? (x >= max - 2 ? 0 : x + r.step) : (x <= 2 ? max : x - r.step), behavior: 'auto' });
          return;
        }
        glideTo(r, snap(r, (r.glide ? r.glide.to : r.offset) + sign * r.dir * r.step));
      });
    }
    // Home / End: each row's first / last review on the gutter
    function edge(first) {
      rows.forEach(function (r) {
        if (isRM()) { r.el.scrollTo({ left: first ? 0 : r.el.scrollWidth, behavior: 'auto' }); return; }
        glideTo(r, home(r, 0) + (first ? 0 : (r.n - 1) * r.step));
      });
    }
    on(bPause, 'click', function () { paused = !paused; if (!paused) { held = false; freed = true; } paintPause(); kick(); });
    on(bPrev, 'click', function () { stepAll(-1); });
    on(bNext, 'click', function () { stepAll(1); });
    on(sc, 'keydown', function (e) {
      if (e.target !== sc || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); stepAll(e.key === 'ArrowRight' ? 1 : -1); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); edge(e.key === 'Home'); }
    });
    // keyboard focus in the carousel (focus the browser rings: :focus-visible) holds the drift until focus leaves the
    // carousel; Play overrides that until then. A click or a tap that focuses a button does not hold it (for the mouse
    // the hover hold does that)
    var kb = function (t) { try { return t.matches(':focus-visible'); } catch (err) { return true; } };
    on(sec, 'focusin', function (e) { if (!held && !freed && kb(e.target)) { held = true; kick(); } });
    on(sec, 'focusout', function (e) { if (e.relatedTarget && sec.contains(e.relatedTarget)) return; freed = false; if (held) { held = false; kick(); } });

    // the card under the mouse lifts and a soft light follows the pointer. By geometry, because the copies are inert
    // (they never receive the pointer)
    function setHot(r, it) { if (r.hot === it) return; if (r.hot) r.hot.classList.remove('is-hot'); r.hot = it; if (it) it.classList.add('is-hot'); }
    function hotAt(r, e) {
      if (isRM() || r.drag || !r.step || !ML.finePointer()) return;
      var rr = r.el.getBoundingClientRect(), x = e.clientX - rr.left + r.offset - r.pos0, k = Math.floor(x / r.step), it = r.items[k];
      if (!it || x - k * r.step > it.offsetWidth) { setHot(r, null); return; }
      setHot(r, it);
      it.firstElementChild.style.setProperty('--ml-sx', (x - k * r.step).toFixed(0) + 'px');
      it.firstElementChild.style.setProperty('--ml-sy', (e.clientY - rr.top - 10).toFixed(0) + 'px');
    }
    rows.forEach(function (r) {
      on(r.el, 'pointerenter', function (e) { if (e.pointerType === 'mouse') { r.hover = true; kick(); } });
      on(r.el, 'pointerleave', function (e) { if (e.pointerType === 'mouse') { r.hover = false; setHot(r, null); kick(); } });
      // drag / swipe to scrub; a release flings with inertia, then blends back into the drift. Reduced motion: the
      // mouse drags the scroller (touch scrolls it natively)
      on(r.el, 'pointerdown', function (e) {
        if (e.button !== 0) return;
        if (isRM()) { if (e.pointerType === 'mouse') r.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, s0: r.el.scrollLeft, moved: false, rm: true }; return; }
        r.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, o0: r.offset, lx: e.clientX, lt: e.timeStamp, vx: 0, moved: false };
      });
      on(r.el, 'pointermove', function (e) {
        var g = r.drag;
        if (!g || g.id !== e.pointerId) { if (e.pointerType === 'mouse') hotAt(r, e); return; }
        var dx = e.clientX - g.x0, dy = Math.abs(e.clientY - g.y0);
        if (!g.moved) {
          // a mostly vertical move is not a drag (and lets go of the row)
          if (Math.abs(dx) < 6) { if (dy > 10) { r.drag = null; kick(); } return; }
          if (dy > Math.abs(dx)) { r.drag = null; kick(); return; }
          g.moved = true; r.glide = null; r.v = 0; r.fling = false;
          try { r.el.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
          r.el.classList.add('is-drag');
          setHot(r, null);
          kick();
        }
        if (g.rm) { r.el.scrollLeft = g.s0 - dx; return; }
        var dtt = Math.max(1, e.timeStamp - g.lt);
        g.vx = 0.75 * ((e.clientX - g.lx) / dtt) + 0.25 * g.vx;
        g.lx = e.clientX; g.lt = e.timeStamp;
        r.offset = g.o0 - dx;
        g.o0 += wrap(r);
        apply(r);
      });
      var endDrag = function (e) {
        var g = r.drag;
        if (!g || g.id !== e.pointerId) return;
        r.drag = null;
        r.el.classList.remove('is-drag');
        if (g.rm) return;
        if (g.moved && e.type === 'pointerup' && e.timeStamp - g.lt < 90) { r.v = Math.max(-2600, Math.min(2600, -g.vx * 1000)); r.fling = true; }
        kick();
      };
      // on the window: a press released outside the row (no capture yet) still lets go of it
      on(window, 'pointerup', endDrag, true);
      on(window, 'pointercancel', endDrag, true);
      // reduced motion: remember where the visitor scrolled the row (kept if motion comes back)
      on(r.el, 'scroll', function () { if (isRM()) r.sl = r.el.scrollLeft; }, { passive: true });
      // a sideways trackpad swipe scrubs the row; a vertical wheel still scrolls the page
      on(r.el, 'wheel', function (e) {
        if (isRM() || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        r.glide = null; r.v = 0; r.fling = false;
        r.offset += e.deltaX * (e.deltaMode === 1 ? 16 : 1);
        wrap(r); apply(r); kick();
      }, { passive: false });
    });
    // page scroll nudges the drift: faster while scrolling down, briefly reversed while scrolling up
    var lastY = window.scrollY, lastT = 0;
    on(window, 'scroll', function (e) {
      var t = e.timeStamp, y = window.scrollY, v = lastT ? (y - lastY) / Math.max(16, t - lastT) : 0;
      lastY = y; lastT = t;
      if (!autoOn()) return;
      boostT = Math.max(-3, Math.min(3, v * 1.5));
      kick();
    }, { passive: true });

    // reduced motion switched on or off while the page is open (OS setting, or the widget's Stop Animations): keep
    // the same first review in view
    function mode() {
      var rm = isRM();
      if (rm === wasRM) return;
      wasRM = rm;
      if (rm) {
        cancelAnimationFrame(raf); raf = 0;
        pre = false; sec.classList.remove('ml-mq-pre');
        var idx = rows.map(function (r) { return r.step ? ((Math.round((r.offset + gut - r.pos0) / r.step) % r.n) + r.n) % r.n : 0; });
        rows.forEach(function (r, k) { r.glide = null; r.drag = null; r.v = 0; r.el.classList.remove('is-drag'); setHot(r, null); r.el.scrollLeft = idx[k] * r.step; r.sl = r.el.scrollLeft; });
      } else {
        // (the row has stopped being a scroller by now: its last scroll position was kept in r.sl)
        var sl = rows.map(function (r) { return r.sl; });
        measure();
        rows.forEach(function (r, k) { r.el.scrollLeft = 0; r.offset = home(r, 0) + sl[k]; wrap(r); apply(r); });
        kick();
      }
      paintPause();
    }
    on(d, 'ml:rm', mode);

    // start: the rows where the first paint put them (first cards on the gutter). Not yet seen: they wait a little
    // aside (row 1 to the right, row 2 to the left, at 0.4) and glide in, staggered, the first time they come into view
    paintPause();
    measure();
    var sr = sc.getBoundingClientRect();
    if (!isRM()) {
      pre = !(sr.bottom > 0 && sr.top < innerHeight) && 'IntersectionObserver' in window;
      if (pre) sec.classList.add('ml-mq-pre');
      rows.forEach(function (r) { r.offset = pre ? home(r) - r.dir * 90 : home(r, 0); wrap(r); apply(r); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        inView = es[es.length - 1].isIntersecting;
        if (inView && pre) {
          pre = false;
          sec.classList.remove('ml-mq-pre');
          if (!isRM()) rows.forEach(function (r) { glideTo(r, home(r), 1100); });
        }
        kick();
      }).observe(sc);
    } else inView = true;
    on(d, 'visibilitychange', kick);
    // a new width (rotation, resize): measure again and keep each row where it was, counted in cards
    var remeasure = ML.raf(function () {
      if (isRM()) { measure(); return; }
      var keep = rows.map(function (r) { return r.setW && r.step ? (r.offset - home(r, 0)) / r.step : 0; });
      measure();
      rows.forEach(function (r, k) { r.glide = null; r.offset = home(r, 0) + keep[k] * r.step; wrap(r); apply(r); });
    });
    var lastW = sc.clientWidth;
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (sc.clientWidth !== lastW) { lastW = sc.clientWidth; remeasure(); } }).observe(sc);
    else on(window, 'resize', remeasure);
    kick();
  }

  // ------------------------------------------------------------------------------------- deals
  // Countdown chips (Pacific time) on Today's Deal and on the Everyday card, and the same Everyday countdown in the
  // hero's deal tile; after the end they say "Deal ended" and the card stays. "View All Weekly Deals" opens the
  // weekly panel the build put in the HTML (Mon-Sun tabs, today's tab selected, accessible tabs pattern) instead of
  // leaving the page.
  var MONTHS = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
  function fmtLeft(ms) {
    if (ms <= 0) return 'Deal ended';
    var m = Math.floor(ms / 60000), h = Math.floor(m / 60), dd = Math.floor(h / 24);
    if (dd >= 2) return 'Ends in ' + dd + 'd ' + (h % 24) + 'h';
    if (h >= 1) return 'Ends in ' + h + 'h ' + (m % 60) + 'm';
    return 'Ends in ' + Math.max(1, m) + 'm';
  }
  // `host`: an empty placeholder whose line is already reserved (the hero's .ml-bento-cd); the chip goes inside it.
  // Without it the chip joins the badge in a new row.
  function chip(badge, endsAt, host) {
    if (host ? host.firstChild : (!badge || badge.parentNode.classList.contains('ml-chiprow'))) return;
    var row = host;
    if (!host) {
      row = el('div', 'ml-ui-wrap ml-chiprow');
      badge.parentNode.insertBefore(row, badge);
      row.appendChild(badge);
    }
    var c = el('span', 'ml-ui ml-chip');
    var dot = el('span', 'ml-chip-dot');
    dot.setAttribute('aria-hidden', 'true');
    var txt = el('span', 'ml-chip-text');
    c.appendChild(dot); c.appendChild(txt);
    row.appendChild(c);
    if (host) host.hidden = false;
    var tick = function () {
      if (!d.contains(c)) { clearInterval(iv); return; }
      var ms = endsAt() - Date.now();
      txt.textContent = fmtLeft(ms);
      c.classList.toggle('is-ended', ms <= 0);
      c.classList.toggle('is-soon', ms > 0 && ms < 3600000);
    };
    var iv = setInterval(tick, 30000);
    tick();
  }
  function everydayEnd(text) {
    var m = /([A-Z]{3})\s*(\d{1,2})\s*[–—-]\s*(?:([A-Z]{3})\s*)?(\d{1,2})/i.exec(text || '');
    if (!m) return null;
    var mon = MONTHS[(m[3] || m[1]).toUpperCase()], day = +m[4];
    if (!mon) return null;
    return function () {
      var p = ML.pt(), t = ML.ptInstant(p.y, mon, day + 1, 0, 0, 0);
      if (t - Date.now() > 183 * 864e5) t = ML.ptInstant(p.y - 1, mon, day + 1, 0, 0, 0);
      return t;
    };
  }
  function dealCardFx(outer, bannerLink) {
    if (!outer || outer.classList.contains('ml-deal-card')) return;
    outer.classList.add('ml-deal-card');
    // the sweep sits under the card's inner panel, so it only shows in the 2 px gradient border
    var panel = outer.lastElementChild, sweep = el('span', 'ml-ui ml-sweep');
    sweep.setAttribute('aria-hidden', 'true');
    if (panel) outer.insertBefore(sweep, panel);
    if (bannerLink) { bannerLink.classList.add('ml-deal-banner'); bannerLink.parentElement.classList.add('ml-deal-banner-box'); }
    $$('a', outer).forEach(function (a) { if (/Shop|Deal/.test(a.textContent) && a.className.indexOf('bg-[#a8fc18]') >= 0) pressable(a); });
  }
  function deals() {
    var sec = byHeading(/Daily Deals/);
    if (!sec) return;
    var region = $('[role="region"][aria-label="Today\'s featured deal"]', sec);
    var todayCard = function () {
      var card = region && $('[data-ml-deal-card]', region);
      if (!card) return;
      var badge = $$('div', card).filter(function (n) { return /^\s*Today's Deal\s*$/.test(n.textContent) && /rounded-full/.test(n.className); })[0];
      chip(badge, function () { return ML.ptEndOfDay(); });
      dealCardFx(card.querySelector('[class*="p-[2px]"]'), card.querySelector('a[aria-label^="View "]'));
    };
    todayCard();
    on(d, 'ml:dealchange', todayCard);
    var everyH2 = $$('h2', sec).filter(function (h) { return /Everyday Deals/.test(h.textContent); })[0];
    if (everyH2) {
      var col = everyH2.parentElement, badge = col && $$('div', col).filter(function (n) { return /^[A-Z]{3}\s*\d/.test(n.textContent.trim()) && /rounded-full/.test(n.className); })[0];
      var ends = badge && (badge.closest('[data-deal-ends]') ? function () { return Date.parse(badge.closest('[data-deal-ends]').getAttribute('data-deal-ends')); } : everydayEnd(badge.textContent));
      if (badge && ends) chip(badge, ends);
      // the hero's deal is this Everyday deal: same end, so both chips say the same thing
      var heroCd = hero && $('.ml-bento-cd', hero);
      if (heroCd && ends) chip(null, ends, heroCd);
      dealCardFx(everyH2.closest('[class*="p-[2px]"]'), $('a[aria-label="View storewide offer"]', sec));
    }
    weekly(sec);
  }
  function weekly(sec) {
    var toggle = $('[data-ml-weekly-toggle]', sec), panel = d.getElementById('ml-weekly');
    if (!toggle || !panel) return;
    var tabs = $$('[role="tab"]', panel), panels = $$('[role="tabpanel"]', panel);
    toggle.setAttribute('role', 'button');
    toggle.setAttribute('aria-expanded', 'false');
    function select(i, focus) {
      tabs.forEach(function (t, j) { var s = i === j; t.setAttribute('aria-selected', String(s)); t.tabIndex = s ? 0 : -1; if (panels[j]) panels[j].hidden = !s; });
      if (focus) tabs[i].focus();
    }
    var today = ML.pt().weekday, ti = 0;
    tabs.forEach(function (t, i) {
      if (t.id === 'ml-wk-tab-' + today) { ti = i; t.setAttribute('aria-current', 'date'); t.classList.add('ml-wk-today'); }
      on(t, 'click', function () { select(i); });
      on(t, 'keydown', function (e) {
        var j = null, k = tabs.length;
        if (e.key === 'ArrowRight') j = (i + 1) % k; else if (e.key === 'ArrowLeft') j = (i - 1 + k) % k; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = k - 1;
        if (j !== null) { e.preventDefault(); select(j, true); }
      });
    });
    select(ti);
    var timer = null;
    function open() {
      clearTimeout(timer);
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      panel.getBoundingClientRect();
      panel.classList.add('ml-open');
      var sel = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
      if (sel) sel.focus({ preventScroll: true });
      var r = panel.getBoundingClientRect();
      if (r.bottom > window.innerHeight || r.top < 0) panel.scrollIntoView({ behavior: smooth(), block: 'nearest' });
    }
    function close(back) {
      toggle.setAttribute('aria-expanded', 'false');
      panel.classList.remove('ml-open');
      timer = setTimeout(function () { panel.hidden = true; }, ML.reduced() ? 0 : 220);
      if (back) toggle.focus();
    }
    on(toggle, 'click', function (e) {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (toggle.getAttribute('aria-expanded') === 'true') close(false); else open();
    });
    on(toggle, 'keydown', function (e) { if (e.key === ' ') { e.preventDefault(); toggle.click(); } });
    on($('[data-ml-close-weekly]', panel), 'click', function () { close(true); });
    on(panel, 'keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); close(true); } });
  }

  // ------------------------------------------------------------------------------------- shop by category
  // Hover/focus: the photo zooms, a lime "Shop {Category} →" label slides up, a soft spotlight follows the
  // pointer (and the live's gentle tilt). Press: a ripple and a brief loading shimmer while the shop opens.
  // The cards are the panels of a curved wall (concaveWall below): the press effects belong to the centred panel,
  // whose link opens the shop; a click on a side panel turns the wall instead.
  function categories() {
    var sec = byHeading(/Shop by Category/);
    if (!sec) return;
    var wall = null;
    $$('a[href]', sec).forEach(function (a) {
      var h3 = $('h3', a), tile = a.firstElementChild, visual = $('.overflow-hidden.rounded-3xl', a);
      if (!h3 || !tile || !visual) return;
      a.classList.add('ml-cat');
      var label = el('span', 'ml-ui ml-cat-label', 'Shop ' + h3.textContent.trim() + ' →');
      label.setAttribute('aria-hidden', 'true');
      var text = h3.parentElement, img = $('img', a);
      text.classList.add('ml-cat-text');
      text.appendChild(label);
      if (img && img.closest('picture')) img.closest('picture').parentElement.classList.add('ml-cat-photo');
      var spot = el('span', 'ml-ui ml-spot'), shimmer = el('span', 'ml-ui ml-shimmer');
      spot.setAttribute('aria-hidden', 'true'); shimmer.setAttribute('aria-hidden', 'true');
      visual.appendChild(spot); visual.appendChild(shimmer);
      visual.classList.add('ml-ripple-host');
      on(a, 'pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = a.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        a.style.setProperty('--ml-sx', (px * 100).toFixed(1) + '%');
        a.style.setProperty('--ml-sy', (py * 100).toFixed(1) + '%');
        if (!ML.reduced() && wide()) tile.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * 6).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 6).toFixed(2) + 'deg)';
      });
      on(a, 'pointerleave', function () { tile.style.transform = ''; });
      on(a, 'pointerdown', function (e) { if (e.button === 0 && (!wall || wall.centred(a))) ML.ripple(visual, e, 'lime'); });
      on(a, 'click', function (e) {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        a.classList.add('ml-loading');
        setTimeout(function () { a.classList.remove('ml-loading'); }, 1600);
      });
    });
    on(window, 'pageshow', function () { $$('.ml-cat.ml-loading').forEach(function (a) { a.classList.remove('ml-loading'); }); });
    wall = concaveWall(sec);
  }

  // ------------------------------------------------------------------------- shop by category: the concave wall
  // Behaviour after the React Bits Pro Concave Carousel (re-implemented; no code used), on the real cards: the six
  // panels hang on a wall that bends around the viewer. overrides.css paints the still wall before the first paint;
  // this turns it. A slow drift (0.16 panels/s) that stops on hover over the wall, while focus is inside (the
  // Pause/Play button excepted, so it can restart the drift), off screen, in a hidden tab, and with the Pause button
  // (or Space, focus inside). Drag / flick (with inertia) / horizontal or shift+wheel settle on a panel like a dial
  // with detents; Prev / Next and the arrow keys step one panel; a click or tap on a side panel turns the wall to it
  // (that click does not follow the link); the centred panel's link works as before; keyboard focus on a link turns
  // its panel to the centre. Reduced motion (html.ml-rm): no drift, no animated turn: input jumps. After any input the
  // drift waits 2.5 s (touch screens have no hover to hold it). The loop runs only while something moves.
  function concaveWall(sec) {
    var stage = $('.grid.auto-rows-fr', sec);
    if (!stage || !window.requestAnimationFrame) return null;
    var panels = Array.prototype.slice.call(stage.children).filter(function (p) { return p.hasAttribute('data-ml-reveal') && $('a[href]', p); });
    var n = panels.length;
    // the stylesheet lays the wall out; without it (not loaded) the live grid stays as it is
    if (n < 4 || getComputedStyle(stage).position !== 'relative' || getComputedStyle(panels[0]).position !== 'absolute') return null;
    var links = panels.map(function (p) { return $('a[href]', p); });
    var names = links.map(function (a) { var h = $('h3', a); return h ? h.textContent.replace(/\s+/g, ' ').trim() : ''; });
    var STEP = 24, K = 1 / (2 * Math.tan(STEP * Math.PI / 360)), DIM = 0.35, DRIFT = 0.16, INERTIA = 0.5, OMEGA = 11, IDLE = 2500;
    var pos = 0, vel = 0, target = null, spring = false, s0 = 0, v0 = 0, t0 = 0, R = 0, unit = 1;
    var paused = false, hover = false, focusIn = false, onScreen = !('IntersectionObserver' in window);
    var raf = 0, last = 0, moving = false, idleUntil = 0, idleTimer = 0, drag = null, dragEnd = -1e9, downAt = -1e9, wheeling = false, wheelTimer = 0;
    var seen = panels.map(function () { return {}; });
    var rm = function () { return html.classList.contains('ml-rm'); };
    var now = function () { return performance.now(); };

    stage.id = stage.id || 'ml-cat-wall';
    stage.classList.add('ml-cw');
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-roledescription', 'carousel');
    stage.setAttribute('aria-label', 'Shop by category');
    panels.forEach(function (p, i) {
      // a panel, not a scroll reveal: reveal() ran first and may have held it back
      p.classList.remove('ml-rv', 'ml-in');
      p.style.transitionDelay = '';
      p.classList.add('ml-cw-panel');
      p.setAttribute('role', 'group');
      p.setAttribute('aria-roledescription', 'slide');
      p.setAttribute('aria-label', (i + 1) + ' of ' + n + ': ' + names[i]);
    });
    var bar = el('div', 'ml-ui-wrap ml-cw-ctrls');
    var prev = el('button', 'ml-ui ml-cw-btn ml-cw-prev'), play = el('button', 'ml-ui ml-cw-btn ml-cw-play'), next = el('button', 'ml-ui ml-cw-btn ml-cw-next');
    prev.type = play.type = next.type = 'button';
    prev.innerHTML = SVG.left;
    next.innerHTML = SVG.right;
    prev.setAttribute('aria-label', 'Previous category');
    next.setAttribute('aria-label', 'Next category');
    [prev, play, next].forEach(function (b) { b.setAttribute('aria-controls', stage.id); bar.appendChild(b); });
    stage.appendChild(bar);
    var live = el('p', 'ml-ui ml-vh');
    live.setAttribute('aria-live', 'polite');
    stage.appendChild(live);

    function paintPlay() {
      play.hidden = rm();
      play.setAttribute('aria-label', paused ? 'Play carousel' : 'Pause carousel');
      play.innerHTML = paused ? SVG.play : SVG.pause;
    }
    function measure() {
      var w = panels[0].offsetWidth || 1, gap = parseFloat(getComputedStyle(stage).getPropertyValue('--ml-cw-gap')) || 16;
      R = (w + gap) * K;
      unit = w + gap;
    }
    // shortest signed distance of panel i from the centre on the ring, the wall being at `at`
    function offset(i, at) { var o = (i - at) % n; if (o < 0) o += n; return o > n / 2 ? o - n : o; }
    function render() {
      for (var i = 0; i < n; i++) {
        var o = offset(i, pos), a = Math.abs(o);
        var op = a >= 3 ? 0 : a > 2 ? DIM * (3 - a) : 1 - (1 - DIM) * (a / 2) * (a / 2);
        panels[i].style.transform = 'translateZ(' + R.toFixed(2) + 'px) rotateY(' + (-o * STEP).toFixed(3) + 'deg) translateZ(' + (-R).toFixed(2) + 'px)';
        var s = seen[i], opS = op.toFixed(3), off = a > 2.5;
        if (s.op !== opS) { s.op = opS; links[i].style.opacity = opS; }
        if (s.off !== off) { s.off = off; panels[i].style.pointerEvents = off ? 'none' : 'auto'; panels[i].classList.toggle('ml-cw-off', off); }
      }
    }
    // the panel the wall is at (or turning to)
    function centreIndex() { var p = spring ? target : pos; return ((Math.round(p) % n) + n) % n; }
    // the detent that brings panel i to the centre by the shorter way round from where the wall is now (mid-turn too:
    // the panel clicked or focused is where it is seen, not where an unfinished turn would have put it)
    function targetFor(i) { return Math.round(pos + offset(i, pos)); }
    function drifting() {
      return !rm() && !paused && !hover && !focusIn && onScreen && !d.hidden && !drag && !wheeling && !spring && now() >= idleUntil;
    }
    function setMoving(m) { if (m !== moving) { moving = m; stage.classList.toggle('ml-cw-moving', m); } }
    function frame(t) {
      raf = 0;
      var dt = last ? Math.min(0.05, Math.max(0, t - last) / 1000) : 0;
      last = t;
      if (spring) {
        // critically damped spring toward the detent, from where the wall is and how fast it was going
        var tt = Math.max(0, (now() - t0) / 1000), e = Math.exp(-OMEGA * tt);
        pos = target + (s0 + (v0 + OMEGA * s0) * tt) * e;
        vel = (v0 - OMEGA * (v0 + OMEGA * s0) * tt) * e;
        if (Math.abs(pos - target) < 5e-4 && Math.abs(vel) < 5e-3) { pos = target; vel = 0; spring = false; target = null; }
      } else if (drifting()) {
        pos += DRIFT * dt;
      }
      if (!drag && !wheeling && (pos >= n || pos < 0)) { var k = Math.floor(pos / n) * n; pos -= k; if (spring) target -= k; }
      render();
      if (spring || (drag && drag.on) || wheeling || drifting()) { setMoving(true); raf = requestAnimationFrame(frame); }
      else { last = 0; setMoving(false); }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    // user input: the drift waits IDLE ms before it carries on
    function touched() {
      idleUntil = now() + IDLE;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(kick, IDLE + 40);
    }
    var sayT = 0, clearT = 0;
    function announce(t) {
      var i = ((Math.round(t) % n) + n) % n;
      clearTimeout(sayT); clearTimeout(clearT);
      sayT = setTimeout(function () {
        live.textContent = names[i] + ', ' + (i + 1) + ' of ' + n;
        clearT = setTimeout(function () { live.textContent = ''; }, 6000);
      }, 250);
    }
    function turnTo(t, say) {
      if (rm()) { spring = false; target = null; vel = 0; pos = ((t % n) + n) % n; render(); }
      else { s0 = pos - t; v0 = vel; t0 = now(); target = t; spring = true; kick(); }
      if (say) announce(t);
    }
    function step(dir) { touched(); turnTo((spring ? target : Math.round(pos)) + dir, true); }
    function setPaused(p) {
      paused = p;
      paintPlay();
      if (p) { if (!spring && Math.abs(Math.round(pos) - pos) > 1e-3) turnTo(Math.round(pos), false); }
      else { idleUntil = 0; kick(); }
    }

    on(prev, 'click', function () { step(-1); });
    on(next, 'click', function () { step(1); });
    on(play, 'click', function () { setPaused(!paused); });
    on(stage, 'keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var onLink = links.indexOf(e.target) >= 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        step(e.key === 'ArrowRight' ? 1 : -1);
        if (onLink) links[centreIndex()].focus({ preventScroll: true });
      } else if ((e.key === ' ' || e.key === 'Spacebar') && !e.target.closest('button') && !rm()) {
        e.preventDefault();
        setPaused(!paused);
      }
    });
    // a click on a side panel turns the wall to it instead of opening its link (modified clicks keep their meaning)
    on(stage, 'click', function (e) {
      if (now() - dragEnd < 400) { e.preventDefault(); e.stopPropagation(); return; }
      var a = e.target.closest && e.target.closest('a[href]'), i = links.indexOf(a);
      if (i < 0 || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (i === centreIndex()) return;
      e.preventDefault();
      e.stopPropagation();
      touched();
      turnTo(targetFor(i), true);
    }, true);
    function syncFocus() { var a = d.activeElement, f = !!a && a !== play && stage.contains(a); if (f !== focusIn) { focusIn = f; kick(); } }
    on(stage, 'focusin', function (e) {
      syncFocus();
      var i = links.indexOf(e.target);
      // keyboard (or script) focus centres its panel; focus that comes with a press is left to the click
      if (i < 0 || now() - downAt < 600) return;
      // a link not in view yet (Tab or the arrow keys pressed faster than the wall turns, or focus from a screen
      // reader) is brought at once to the neighbour's place and turned from there: the focused link is never off
      // screen or faded out
      var o = offset(i, pos);
      if (!rm() && Math.abs(o) > 1) { pos += o > 0 ? o - 1 : o + 1; vel = 0; render(); }
      if (spring || Math.abs(offset(i, pos)) > 1e-3) turnTo(targetFor(i), false);
    });
    on(stage, 'focusout', function () { setTimeout(syncFocus, 0); });
    on(stage, 'pointerover', function (e) { if (e.pointerType !== 'mouse') return; var h = !e.target.closest('.ml-cw-ctrls'); if (h !== hover) { hover = h; kick(); } });
    on(stage, 'pointerleave', function (e) { if (e.pointerType !== 'mouse') return; hover = false; kick(); });
    on(stage, 'dragstart', function (e) { e.preventDefault(); });
    on(stage, 'pointerdown', function (e) {
      downAt = now();
      if (drag || e.button !== 0 || e.target.closest('.ml-cw-ctrls')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p0: pos, on: false, samples: [] };
    });
    on(stage, 'pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }  // a vertical gesture: the page's
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        drag.on = true; drag.x = e.clientX; dx = 0;
        spring = false; target = null; vel = 0; drag.p0 = pos;
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
        stage.classList.add('ml-cw-dragging');
        kick();
      }
      pos = drag.p0 - dx / unit;
      var t = now();
      drag.samples.push([t, pos]);
      while (drag.samples.length > 2 && t - drag.samples[0][0] > 100) drag.samples.shift();
    });
    function endDrag(e, cancel) {
      if (!drag || e.pointerId !== drag.id) return;
      var g = drag;
      drag = null;
      if (!g.on) return;
      stage.classList.remove('ml-cw-dragging');
      try { stage.releasePointerCapture(g.id); } catch (err) { /* already released */ }
      dragEnd = now();
      var v = 0, s = g.samples;
      if (!cancel && s.length > 1 && dragEnd - s[s.length - 1][0] < 90) {
        var span = (s[s.length - 1][0] - s[0][0]) / 1000;
        if (span > 0) v = (s[s.length - 1][1] - s[0][1]) / span;
      }
      v = Math.max(-6, Math.min(6, v));
      touched();
      vel = rm() ? 0 : v;
      var base = Math.round(pos), t = Math.round(pos + (rm() ? 0 : v * INERTIA));
      turnTo(Math.max(base - Math.floor(n / 2), Math.min(base + Math.floor(n / 2), t)), true);
    }
    on(stage, 'pointerup', function (e) { endDrag(e, false); });
    on(stage, 'pointercancel', function (e) { endDrag(e, true); });
    // horizontal wheel / trackpad swipe, or shift + wheel; a vertical wheel always scrolls the page
    on(stage, 'wheel', function (e) {
      var dx = e.deltaX;
      if (e.shiftKey && !dx) dx = e.deltaY;
      else if (Math.abs(dx) <= Math.abs(e.deltaY)) return;
      if (!dx) return;
      e.preventDefault();
      if (spring) { spring = false; target = null; vel = 0; }
      wheeling = true;
      pos += dx * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? unit : 1) / unit;
      touched();
      if (rm()) render(); else kick();
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(function () { wheeling = false; turnTo(Math.round(pos), true); }, 160);
    }, { passive: false });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; kick(); }).observe(stage);
    on(d, 'visibilitychange', kick);
    on(d, 'ml:rm', function () {
      // reduced motion switched on (the OS setting or the widget's Stop Animations) mid-turn or mid-drift: the wall
      // stops at once on the panel it was turning to, or the nearest one, so a panel is centred and flat
      if (rm() && !drag && (spring || Math.abs(Math.round(pos) - pos) > 1e-3)) {
        pos = (((spring ? target : Math.round(pos)) % n) + n) % n; spring = false; target = null; vel = 0; render();
      }
      paintPlay();
      kick();
    });
    on(window, 'resize', ML.raf(function () { measure(); render(); }));
    measure();
    paintPlay();
    render();
    kick();
    // read-only state for the QA scripts
    ML.catWall = { state: function () { return { pos: pos, target: target, centre: centreIndex(), paused: paused, hover: hover, focusIn: focusIn, onScreen: onScreen, drifting: drifting(), running: !!raf, moving: moving }; } };
    return { centred: function (a) { return links.indexOf(a) === centreIndex(); } };
  }

  // ------------------------------------------------------------------------------------- shop by strain
  // Flip cards: hover flips on desktop (as the live), tap flips on touch, Enter/Space flips from the keyboard,
  // and focusing the Order Now on the back turns the card. Phones: the four cards become a snap swipe row.
  function strains() {
    var sec = byHeading(/Shop by Strain/);
    if (!sec) return;
    var grid = null;
    $$('.preserve-3d', sec).forEach(function (flip) {
      var card = flip.closest('.perspective-1000');
      if (!card) return;
      grid = grid || card.parentElement.parentElement;
      var name = ($('h3', flip) || { textContent: 'Strain' }).textContent.trim();
      card.classList.add('ml-flip');
      card.tabIndex = 0;
      card.setAttribute('role', 'group');
      card.setAttribute('aria-roledescription', 'flip card');
      card.setAttribute('aria-label', name);
      var last = 'mouse';
      var toggle = function () { card.classList.toggle('ml-flipped'); };
      on(card, 'pointerdown', function (e) { last = e.pointerType; });
      on(card, 'click', function (e) { if (e.target.closest('a,button')) return; if (last !== 'mouse' || !ML.finePointer()) toggle(); });
      on(card, 'keydown', function (e) { if (e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(); } });
      $$('a', flip).forEach(function (a) { pressable($('button', a) || a); });
    });
    if (grid) grid.classList.add('ml-strain-row');
  }

  // ------------------------------------------------------------------------------------- premium brands
  // A logo marquee (the operator's request, 2026-12-08: no cards, just the logos, scrolling). The row's layout is CSS
  // from the first paint (overrides.css, "brands marquee"); here the five live logo links move into a track between
  // copies of them, so the row loops seamlessly and the track is at least twice the window at any width. The copies
  // are pictures only (aria-hidden, no link or img inside, so the page's links and images stay exactly the live ones);
  // a click on a copy opens its live link. 45 px/s, transform only. It eases to a stop under the mouse, while keyboard
  // focus is inside (the focused logo slides fully into view, clear of the edge fades) and after a tap on a touch
  // screen: a tap on the moving row only stops it, then a tap on a logo opens it; a tap between logos, or scrolling the
  // row off the screen, restarts it. Drag or swipe with momentum, as the ticker. Stopped offscreen and in a hidden tab. Reduced motion (the OS setting or
  // the widget's Stop Animations): no movement, the CSS shows the five live logos in a static centred row.
  function brands() {
    var sec = byHeading(/Premium Brands/), view = sec && $('.grid.lg\\:grid-cols-5', sec);
    if (!view) return;
    sec.classList.add('ml-brands');
    var items = Array.prototype.slice.call(view.children), n = items.length;
    var links = items.map(function (it) { return $('a[href]', it); });
    if (!n || links.some(function (a) { return !a; })) return;
    var SPEED = 45;
    // the site-wide reveal would hold each logo at opacity .4 until it is on screen; in a moving row they come in from
    // the side, so they simply show
    items.forEach(function (it) { if (it.classList.contains('ml-rv')) { it.classList.remove('ml-rv', 'ml-in'); if (!it.className) it.removeAttribute('class'); } });
    // where the first logo sits in the centred first-paint row: the running track starts exactly there
    view.scrollLeft = 0;
    var x0 = items[0].getBoundingClientRect().left - view.getBoundingClientRect().left;
    var track = el('div', 'ml-ui ml-bm-track');
    view.appendChild(track);
    items.forEach(function (it) { track.appendChild(it); });
    view.classList.add('ml-bm');
    var sets = [], P = 0, W = 0, V = 0, X = 0, fade = 0, filled = false;
    var hover = false, focused = false, paused = false, dragging = false, visible = true, onScreen = true;
    var raf = 0, last = 0, cur = 0, v = 0, goal = null;
    var vr = view.getBoundingClientRect();
    if (vr.top < window.innerHeight + 600 && vr.bottom > -600) filled = true;
    function fill(set) {
      set.forEach(function (c, i) { var im = $('img', links[i]), u = im && (im.currentSrc || im.src); if (u) c.firstChild.style.backgroundImage = 'url("' + u.replace(/"/g, '%22') + '")'; });
    }
    function addSet() {
      var set = items.map(function (it, i) {
        var c = el('div', 'ml-ui ml-bm-dup');
        c.setAttribute('aria-hidden', 'true');
        c.setAttribute('data-ml-bm', String(i));
        c.appendChild(el('span', 'ml-bm-ghost'));
        track.appendChild(c);
        return c;
      });
      if (filled) fill(set);
      sets.push(set);
    }
    // W: one set (five logos and their gaps); V: the window. Each side gets at least a window plus a set of copies, so
    // the live logos can be brought anywhere in the window with the row still covered (flex `order` puts P sets before
    // them; the DOM keeps them first, so the tab order is the live one)
    function measure() {
      V = view.clientWidth;
      fade = parseFloat(getComputedStyle(view).getPropertyValue('--ml-bm-fade')) || 0;
      var a = items[0].getBoundingClientRect(), b = items[n - 1].getBoundingClientRect();
      W = b.right - a.left + (parseFloat(getComputedStyle(track).columnGap) || 0);
      if (!(W > 0)) { W = 0; return; }
      var need = Math.ceil(Math.max(V, window.innerWidth) / W) + 1;
      while (sets.length < 2 * need) addSet();
      P = Math.floor(sets.length / 2);
      track.style.setProperty('--ml-bm-p', String(P));
      sets.forEach(function (set, j) { var o = String(j < P ? j : j + 1); set.forEach(function (c) { c.style.order = o; }); });
    }
    function running() { return !html.classList.contains('ml-rm'); }
    function still() { return hover || focused || paused; }
    function normalize() { if (W) { var lo = -P * W; while (X < lo) X += W; while (X >= lo + W) X -= W; } }
    function bounds() { if (W) X = Math.min(0, Math.max(V - (sets.length + 1) * W, X)); }
    function paint() { track.style.transform = 'translate3d(' + X.toFixed(2) + 'px,0,0)'; }
    function frame(t) {
      raf = 0;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      if (goal !== null) {
        X += (goal - X) * (1 - Math.exp(-dt / 0.09));
        if (Math.abs(goal - X) < 0.5) { X = goal; goal = null; }
      } else if (!dragging) {
        cur += ((still() ? 0 : SPEED) - cur) * (1 - Math.exp(-dt / 0.12));
        if (still() && cur < 0.5) cur = 0;
        if (Math.abs(v) > 8) { X += v * dt; v *= Math.pow(0.05, dt); } else v = 0;
        X -= cur * dt;
      }
      if (focused && goal === null) bounds(); else if (!focused) normalize();
      paint();
      if ((dragging || goal !== null || v || cur || !still()) && visible && running()) raf = requestAnimationFrame(frame); else last = 0;
    }
    function start() { if (!raf && visible && running() && W) raf = requestAnimationFrame(frame); }
    // keyboard focus on a logo: the copy of it nearest the clear middle becomes the live link (the track jumps by whole
    // sets, which looks the same), then the row eases until the logo is fully in view, clear of the edge fades
    function showLogo(i) {
      if (!W || !running()) return;
      var o = items[i].getBoundingClientRect().left - items[0].getBoundingClientRect().left, iw = items[i].offsetWidth;
      var lo = fade + 8, hi = V - fade - 8 - iw;
      if (hi < lo) lo = hi = (V - iw) / 2;
      var pos = X + P * W + o, best = pos, bestD = Infinity;
      for (var k = -P; k <= sets.length - P; k++) {
        var p = pos + k * W, dd = p < lo ? lo - p : (p > hi ? p - hi : 0);
        if (dd < bestD) { bestD = dd; best = p; }
      }
      X += best - pos;
      goal = X + (Math.min(hi, Math.max(lo, best)) - best);
      // a logo wholly outside the window is shown at once (as the browser's own focus scrolling does)
      if (best + iw <= 0 || best >= V) { X = goal; goal = null; }
      v = 0; cur = 0;
      paint();
      start();
    }
    // a tap stops the row (and lights the logo it landed on) or restarts it
    function hold(p, item) {
      paused = p;
      view.classList.toggle('ml-bm-paused', p);
      $$('.ml-bm-held', track).forEach(function (h) { h.classList.remove('ml-bm-held'); if (!h.className) h.removeAttribute('class'); });
      if (p && item) item.classList.add('ml-bm-held');
      start();
    }
    function mode() {
      var run = running();
      view.classList.toggle('ml-bm-run', run);
      if (run) { measure(); normalize(); paint(); start(); return; }
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0; goal = null; v = 0; down = null; dragging = false;
      view.classList.remove('ml-bm-dragging');
      track.style.transform = '';
    }
    // only where a mouse can hover: after a tap, a phone keeps a "mouse" position, and a row scrolled under it gets a
    // mouse pointerenter that never ends
    var canHover = window.matchMedia ? matchMedia('(any-hover: hover)') : null;
    on(view, 'pointerenter', function (e) { if (e.pointerType === 'mouse' && (!canHover || canHover.matches)) { hover = true; start(); } });
    on(view, 'pointerleave', function (e) { if (e.pointerType === 'mouse') { hover = false; start(); } });
    on(view, 'focusin', function (e) {
      var kb = true;
      try { kb = e.target.matches(':focus-visible'); } catch (err) { /* no :focus-visible: treat it as keyboard focus */ }
      if (!kb) return;
      focused = true;
      if (view.scrollLeft) view.scrollLeft = 0;
      var i = links.indexOf(e.target);
      if (i >= 0) showLogo(i); else start();
    });
    on(view, 'focusout', function (e) { if (!e.relatedTarget || !view.contains(e.relatedTarget)) { focused = false; goal = null; start(); } });
    // drag / swipe: a press only becomes a drag after 6 px sideways, so a plain click or tap still reaches the link
    var down = null, sx = 0, sX = 0, lx = 0, lt = 0, ptype = '', downAt = 0, swallow = false, fwd = false;
    on(view, 'pointerdown', function (e) {
      ptype = e.pointerType; downAt = performance.now();
      if (!running() || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      down = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    on(view, 'pointermove', function (e) {
      if (!down || e.pointerId !== down.id) return;
      if (!dragging) {
        var dx = e.clientX - down.x;
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - down.y)) return;
        dragging = true; goal = null; v = 0; sx = lx = e.clientX; sX = X; lt = performance.now();
        try { view.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
        view.classList.add('ml-bm-dragging');
      }
      var now = performance.now();
      X = sX + (e.clientX - sx);
      if (now > lt) v = Math.max(-2000, Math.min(2000, 0.8 * ((e.clientX - lx) / ((now - lt) / 1000)) + 0.2 * v));
      lx = e.clientX; lt = now;
      start();
    });
    function lift(e, cancel) {
      if (!down || e.pointerId !== down.id) return;
      down = null;
      if (!dragging) return;
      dragging = false;
      view.classList.remove('ml-bm-dragging');
      if (cancel || performance.now() - lt > 80) v = 0;
      // the click that follows a drag must not open a link
      if (!cancel) { swallow = true; setTimeout(function () { swallow = false; }, 0); }
      start();
    }
    on(view, 'pointerup', function (e) { lift(e, false); });
    on(view, 'pointercancel', function (e) { lift(e, true); });
    on(view, 'dragstart', function (e) { e.preventDefault(); });
    on(view, 'click', function (e) {
      if (fwd) return;
      if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); return; }
      var t = e.target, dup = t.closest ? t.closest('.ml-bm-dup') : null, item = dup || (t.closest ? t.closest('[data-ml-reveal]') : null);
      var pt = e.pointerType != null ? e.pointerType : (e.detail && performance.now() - downAt < 1500 ? ptype : '');
      if ((pt === 'touch' || pt === 'pen') && running()) {
        if (!paused) { e.preventDefault(); e.stopPropagation(); hold(true, item); return; }
        if (!item) { hold(false); return; }
      }
      if (dup) {
        e.preventDefault(); e.stopPropagation();
        fwd = true;
        try { links[+dup.getAttribute('data-ml-bm')].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, button: 0, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey })); } finally { fwd = false; }
      }
    }, true);
    // a middle click on a copy opens its live link in a new tab, as on the live logo
    on(view, 'auxclick', function (e) {
      var dup = e.button === 1 && e.target.closest ? e.target.closest('.ml-bm-dup') : null;
      if (!dup) return;
      e.preventDefault();
      window.open(links[+dup.getAttribute('data-ml-bm')].href, '_blank', 'noopener,noreferrer');
    });
    if ('IntersectionObserver' in window) {
      // offscreen it stops; a tap's stop ends there too, so the row runs again when the visitor comes back to it
      new IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; visible = onScreen && !d.hidden; if (!onScreen && paused) hold(false); if (visible) start(); }).observe(view);
      // the copies' pictures load with the live (lazy) logos: once the row is near the screen
      var near = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { near.disconnect(); filled = true; sets.forEach(fill); } }, { rootMargin: '600px 0px' });
      near.observe(view);
    } else filled = true;
    on(d, 'visibilitychange', function () { visible = onScreen && !d.hidden; if (visible) start(); });
    on(window, 'resize', ML.raf(function () { if (!running()) return; measure(); if (focused) bounds(); else normalize(); paint(); start(); }));
    on(d, 'ml:rm', mode);
    if (window.matchMedia) { var mq = matchMedia('(prefers-reduced-motion: reduce)'); var f = function () { setTimeout(mode, 0); }; if (mq.addEventListener) mq.addEventListener('change', f); else if (mq.addListener) mq.addListener(f); }
    if (running()) { view.classList.add('ml-bm-run'); measure(); X = x0 - P * W; normalize(); paint(); start(); } else mode();
  }

  // ------------------------------------------------------------------------------------- how it works
  // Layout option 1, "Sticky Rail". The heading is a sticky left column (1024 px and up; above the steps on smaller
  // screens) and the three steps run down a vertical progress rail as rows; the rail ends at "Order Now". The fill's
  // head follows a reading line at 60% of the viewport: a row lights up when the fill reaches its icon, the latest one
  // is the current step, and Order Now lights when the fill arrives. Each step is focusable and clickable: it becomes
  // the current step and the rail moves to it. The layout itself is CSS under html.ml-js (overrides.css), in place
  // before the first paint. Reduced motion and Stop Animations: the rail is full and every row lit, nothing moves; only
  // the current-step outline fades. Step 3 cannot stay hidden: the reveal never starts from 0, and every row lights.
  function howItWorks() {
    var sec = byHeading(/How It\s*Works/i);
    if (!sec) return;
    var ol = $('ol', sec);
    if (!ol) return;
    sec.classList.add('ml-how', 'ml-how-rail');
    var steps = Array.prototype.slice.call(ol.children);
    var bar = $('[style*="scaleY("]', sec), dot = bar && bar.nextElementSibling, rail = bar && bar.parentNode;
    var icons = steps.map(function (li) { return li.firstElementChild; });
    var rings = icons.map(function (ic) { return ic && ic.firstElementChild; });
    var pinned = -1, pinAt = 0, near = true;
    // the rail's box (from the first icon's centre down to Order Now); the list's when the rail is not laid out
    function box() { return (rail && rail.offsetParent ? rail : ol).getBoundingClientRect(); }
    // where each icon's centre sits along the rail (0 = top, 1 = bottom)
    function marks(r) {
      return icons.map(function (ic) { var b = ic.getBoundingClientRect(); return r.height ? (b.top + b.height / 2 - r.top) / r.height : 0; });
    }
    // unclamped, so a row stays dark until the reading line actually reaches its icon
    function progress(r) { return (window.innerHeight * 0.6 - r.top) / Math.max(1, r.height); }
    function paint(p, current, m) {
      var still = ML.reduced(), f = Math.max(0, Math.min(1, p));
      if (bar) bar.style.transform = 'scaleY(' + f.toFixed(4) + ')';
      if (dot) dot.style.transform = 'translateY(' + (f * 100).toFixed(2) + '%)';
      steps.forEach(function (li, i) {
        var lit = p >= m[i] - 0.001;
        if (icons[i]) icons[i].style.transform = lit || still ? 'none' : 'scale(0.86)';
        if (rings[i]) rings[i].style.opacity = lit ? '1' : '0';
        li.classList.toggle('ml-step-lit', lit);
        li.classList.toggle('ml-step-current', i === current);
        if (i === current) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      sec.classList.toggle('ml-how-done', p >= 0.999);
    }
    function update() {
      if (pinned >= 0 || !near) return;
      var r = box(), m = marks(r);
      if (ML.reduced()) { paint(1, -1, m); return; }
      var p = progress(r), cur = -1;
      m.forEach(function (v, i) { if (p >= v - 0.001) cur = i; });
      paint(p, cur, m);
    }
    function pin(i) {
      var m = marks(box());
      pinned = i; pinAt = window.scrollY;
      sec.classList.add('ml-how-pinned');
      paint(ML.reduced() ? 1 : m[i], i, m);
    }
    function unpin() { pinned = -1; sec.classList.remove('ml-how-pinned'); update(); }
    steps.forEach(function (li, i) {
      li.tabIndex = 0;
      li.classList.add('ml-step');
      on(li, 'click', function () { pin(i); });
      on(li, 'focus', function () { pin(i); });
      on(li, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pin(i); } });
    });
    // only measured while the section is near the viewport
    if ('IntersectionObserver' in window) {
      near = false;
      new IntersectionObserver(function (es) { near = es[es.length - 1].isIntersecting; if (near) update(); }, { rootMargin: '200px 0px' }).observe(sec);
    }
    on(window, 'scroll', ML.raf(function () {
      if (pinned >= 0 && Math.abs(window.scrollY - pinAt) > 120 && !ol.contains(d.activeElement)) unpin();
      else update();
    }), { passive: true });
    on(window, 'resize', ML.raf(update));
    on(d, 'ml:rm', function () { if (pinned >= 0) pin(pinned); else update(); });
    update();
    pressable($$('a', sec).filter(function (a) { return /Order Now/.test(a.textContent); })[0]);
  }

  // ------------------------------------------------------------------------------------- app section
  // APPFIRST20 copies on tap/click/Enter with an animated "Copied ✓". Phones and tablets show only the
  // visitor's own store badge (iOS: App Store, Android: Google Play); desktops show both. Links stay.
  function appSection() {
    var sec = d.getElementById('app');
    if (!sec) return;
    var code = $$('span', sec).filter(function (s) { return s.textContent.trim() === 'APPFIRST20'; })[0];
    var box = code && code.parentElement;
    if (box) {
      box.classList.add('ml-copy');
      box.setAttribute('role', 'button');
      box.tabIndex = 0;
      box.setAttribute('aria-label', 'Copy code APPFIRST20');
      // the visible tip sits in the box (whose children a button role makes presentational), so screen readers
      // hear it from a separate status region next to the box
      var tip = el('span', 'ml-ui ml-copied');
      tip.setAttribute('aria-hidden', 'true');
      box.appendChild(tip);
      var said = el('span', 'ml-ui ml-vh');
      said.setAttribute('role', 'status');
      box.parentNode.insertBefore(said, box.nextSibling);
      var t = null;
      var done = function () {
        tip.textContent = 'Copied ✓';
        said.textContent = '';
        setTimeout(function () { said.textContent = 'Copied ✓'; }, 30);
        box.classList.remove('is-copied');
        sec.classList.remove('ml-app-copied');
        box.getBoundingClientRect();
        box.classList.add('is-copied');
        sec.classList.add('ml-app-copied'); // the phone's code chip lights up too
        clearTimeout(t);
        t = setTimeout(function () { box.classList.remove('is-copied'); sec.classList.remove('ml-app-copied'); tip.textContent = ''; said.textContent = ''; }, 1900);
      };
      var fallback = function () {
        var ta = el('textarea');
        ta.value = 'APPFIRST20';
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
        d.body.appendChild(ta);
        ta.select();
        try { if (d.execCommand('copy')) done(); } catch (e) { /* nothing to copy with */ }
        d.body.removeChild(ta);
        box.focus({ preventScroll: true });
      };
      var copy = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('APPFIRST20').then(done, fallback); else fallback();
      };
      on(box, 'click', copy);
      on(box, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy(); } });
    }
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var android = /Android/i.test(ua);
    if (ios || android) {
      $$('a[href]', sec).forEach(function (a) {
        if (!$('img', a)) return;
        var apple = /apps\.apple\.com/.test(a.href), play = /play\.google\.com/.test(a.href);
        if ((ios && play) || (android && apple)) a.classList.add('ml-other-platform');
      });
    }
    ML.guard('fx:app-phone', function () { appPhone(sec, code, ios, android); });
  }

  // ------------------------------------------------------------------------------------- app section: the phone
  // A CSS-drawn phone (the idea of React Bits Pro "Device", rebuilt; no code copied) in the cell overrides.css keeps
  // for it from the first paint (html.ml-js), so nothing moves when it lands. Its screen is a mini app screen made only
  // of this section's own words (eyebrow, offer, code, feature names) and the page's own images (the header logo, the
  // visitor's store badge). The whole phone is decorative: aria-hidden, nothing focusable; the real code box and badge
  // links stay outside it. It rises in and wakes its screen when it first shows, then sways once (all done within
  // 5 s); it turns up to 10deg toward a mouse over the section, lifts on hover, and can be dragged to spin (it springs
  // back; touch: sideways drags, vertical swipes still scroll). Offscreen it does nothing. Reduced motion or Stop
  // Animations: a still phone.
  function appPhone(sec, code, ios, android) {
    var box = sec.querySelector('.container');
    if (!box || box.parentNode !== sec || !code || $('.ml-phone-stage', box)) return;
    var copy = box.children[0], feats = $('ul[aria-label="App features"]', box), store = box.children[3];
    if (!copy || !feats) return;
    var words = function (n) { return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; };
    var add = function (parent, tag, cls, text) { var n = el(tag, cls, text); parent.appendChild(n); return n; };
    var offer = $$('p', copy).filter(function (p) { return $('span', p) && /\bOFF\b/.test(p.textContent); })[0];
    var big = offer ? words($('span', offer)) : '', all = words(offer);
    var rest = big && all.indexOf(big) === 0 ? all.slice(big.length).trim() : '';
    var logo = $('body > header img[src*="logo"]');
    var shelf = $$('a[href] img', store || sec).filter(function (im) {
      var href = im.parentNode.href || '';
      return ios ? /apps\.apple\.com/.test(href) : android ? /play\.google\.com/.test(href) : /apps\.apple\.com|play\.google\.com/.test(href);
    });

    var stage = el('div', 'ml-ui ml-phone-stage');
    stage.setAttribute('aria-hidden', 'true');
    var shadow = add(add(stage, 'div', 'ml-phone-floor'), 'div', 'ml-phone-shadow');
    var tilt = add(add(stage, 'div', 'ml-phone-rise'), 'div', 'ml-phone-tilt');
    add(tilt, 'div', 'ml-phone-face ml-phone-back');
    for (var s = 0; s < 3; s++) add(tilt, 'div', 'ml-phone-slice');
    var screen = add(add(add(tilt, 'div', 'ml-phone-face ml-phone-front'), 'div', 'ml-phone-bezel'), 'div', 'ml-ps-screen');
    var app = add(screen, 'div', 'ml-ps-app'), k = 0;
    var item = function (n) { n.classList.add('ml-ps-in'); n.style.setProperty('--i', String(k++)); return n; };
    // the screen's words and pictures are drawn by CSS (attr(data-t) in ::after, background images): the layer adds no
    // text and no <img> to the page, so its words and images stay exactly the live ones (the phone is aria-hidden too)
    var say = function (parent, tag, cls, text) { var n = add(parent, tag, cls ? cls + ' ml-ps-t' : 'ml-ps-t'); n.setAttribute('data-t', text); return n; };
    // a picture: the page image's resolved address (img.src) in --ml-pic; one copied from a lazy image (the store
    // badges) is painted only once the phone is near (.is-near), so it loads when that image would
    var pic = function (parent, cls, from) {
      var im = add(parent, 'span', (cls ? cls + ' ' : '') + 'ml-ps-pic' + (from.getAttribute('loading') === 'lazy' ? ' ml-ps-lazy' : ''));
      im.style.setProperty('--ml-pic', 'url("' + from.src.replace(/["\\]/g, '\\$&') + '")');
      var w = +from.getAttribute('width'), h = +from.getAttribute('height');
      if (w && h) im.style.aspectRatio = w + ' / ' + h;
      return im;
    };
    if (logo) item(pic(app, 'ml-ps-logo', logo));
    var card = item(add(app, 'div', 'ml-ps-card'));
    say(card, 'div', 'ml-ps-eyebrow', words($('p', copy)));
    if (big) say(card, 'div', 'ml-ps-big', big);
    if (rest) say(card, 'div', 'ml-ps-sub', rest);
    var chip = add(card, 'div', 'ml-ps-code');
    if (code.previousElementSibling) say(chip, 'span', null, words(code.previousElementSibling));
    say(chip, 'span', null, words(code));
    var terms = $$('p', code.parentNode.parentNode).filter(function (p) { return /minimum/i.test(p.textContent); })[0];
    if (terms) say(card, 'div', 'ml-ps-terms', words(terms));
    var list = add(app, 'div', 'ml-ps-list');
    $$('li > p:first-child', feats).forEach(function (p) { item(say(list, 'div', 'ml-ps-row', words(p))); });
    if (shelf.length) {
      var row = item(add(app, 'div', 'ml-ps-badges'));
      shelf.forEach(function (im) { pic(row, null, im); });
    }
    add(screen, 'div', 'ml-ps-island');
    var glare = add(screen, 'div', 'ml-ps-glare');
    add(screen, 'div', 'ml-ps-wake');
    add(screen, 'div', 'ml-ps-home');
    box.appendChild(stage);
    function near() { stage.classList.add('is-near'); }
    if ('IntersectionObserver' in window) {
      var nio = new IntersectionObserver(function (es) {
        if (es.some(function (en) { return en.isIntersecting; })) { nio.disconnect(); near(); }
      }, { rootMargin: '1250px 0px' });
      nio.observe(stage);
    } else near();
    on(window, 'beforeprint', near);

    // ---- motion: one spring per axis (x = rotateX, y = rotateY, l = hover lift), run only while something moves
    var REST_X = 3, REST_Y = -9, MAX = 10, SWAY = 3.4;
    var cur = { x: REST_X, y: REST_Y, l: 0 }, vel = { x: 0, y: 0, l: 0 }, tgt = { x: REST_X, y: REST_Y, l: 0 };
    var mode = 'rest', raf = 0, last = 0, t0 = 0, seen = false, visible = !('IntersectionObserver' in window);
    var ptr = null, over = false, grab = null, home = REST_Y, rect = null;
    var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
    var now = function () { return window.performance && performance.now ? performance.now() : Date.now(); };
    var mouse = function (e) { return e.pointerType === 'mouse' || e.pointerType === 'pen'; };
    function paint() {
      var ry = ((cur.y % 360) + 540) % 360 - 180, rad = ry * Math.PI / 180, side = Math.abs(Math.cos(rad));
      tilt.style.transform = 'translate3d(0,' + (-0.7 * cur.l).toFixed(3) + 'em,' + (1.4 * cur.l).toFixed(3) + 'em) rotateX(' + cur.x.toFixed(2) + 'deg) rotateY(' + cur.y.toFixed(2) + 'deg)';
      glare.style.transform = 'translate3d(' + (-1.4 * ry).toFixed(2) + '%,' + (1.6 * cur.x).toFixed(2) + '%,0)';
      glare.style.opacity = (0.55 + 0.45 * Math.min(1, (Math.abs(cur.x) + Math.abs(ry)) / 16)).toFixed(3);
      shadow.style.transform = 'translate3d(' + (1.2 * Math.sin(rad)).toFixed(3) + 'em,0,0) scale(' + ((0.6 + 0.4 * side) * (1 + 0.14 * cur.l)).toFixed(3) + ',' + (1 + 0.3 * cur.l).toFixed(3) + ')';
      shadow.style.opacity = (1 - 0.45 * cur.l).toFixed(3);
    }
    function frame(ts) {
      raf = 0;
      if (!visible || ML.reduced()) { last = 0; return; }
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 1 / 60, kk = 170, cc = 24;
      last = ts;
      if (grab) { kk = 900; cc = 60; } // dragging: follow the pointer closely
      else if (mode === 'track' && ptr) {
        if (!rect) rect = stage.getBoundingClientRect();
        tgt.y = clamp((ptr.x - (rect.left + rect.width / 2)) / Math.max(280, rect.width * 1.6), -1, 1) * MAX;
        tgt.x = clamp((rect.top + rect.height * 0.47 - ptr.y) / Math.max(280, rect.height * 0.9), -1, 1) * MAX;
        tgt.l = over ? 1 : 0;
      } else if (mode === 'sway') {
        var sw = (ts - t0) / 1000, env = sw <= 0 ? 0 : Math.sin(Math.PI * Math.min(1, sw / SWAY));
        tgt.y = REST_Y + 7 * env * Math.sin(2 * Math.PI * sw / SWAY);
        tgt.x = REST_X + 2.5 * env * Math.sin(4 * Math.PI * sw / SWAY);
        tgt.l = 0;
        if (sw >= SWAY) { mode = 'rest'; tgt.x = REST_X; tgt.y = REST_Y; }
      } else if (mode === 'spring') { tgt.x = REST_X; tgt.y = home; tgt.l = 0; kk = 70; cc = 8; }
      else { tgt.x = REST_X; tgt.y = REST_Y; tgt.l = 0; }
      for (var n = Math.ceil(dt / 0.008), h = dt / n, i = 0; i < n; i++) {
        vel.x += (kk * (tgt.x - cur.x) - cc * vel.x) * h; cur.x += vel.x * h;
        vel.y += (kk * (tgt.y - cur.y) - cc * vel.y) * h; cur.y += vel.y * h;
        vel.l += (170 * (tgt.l - cur.l) - 26 * vel.l) * h; cur.l += vel.l * h;
      }
      var calm = Math.abs(tgt.x - cur.x) + Math.abs(tgt.y - cur.y) + Math.abs(tgt.l - cur.l) < 0.02 && Math.abs(vel.x) + Math.abs(vel.y) + Math.abs(vel.l) < 0.05;
      if (calm && mode === 'spring') { cur.y += REST_Y - home; tgt.y = home = REST_Y; mode = ptr ? 'track' : 'rest'; }
      paint();
      if (grab || mode === 'sway' || !calm) raf = requestAnimationFrame(frame); else last = 0;
    }
    function kick() { if (!raf && visible && seen && !ML.reduced()) raf = requestAnimationFrame(frame); }
    function halt() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }
    function wake() {
      if (seen) return;
      seen = true;
      stage.classList.add('is-in');
      if (ML.reduced()) return;
      mode = 'sway'; t0 = now() + 700; // after the rise: one slow sway, all motion over within 5 s of appearing
      kick();
    }
    if (ML.reduced()) wake();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          visible = en.isIntersecting;
          if (visible && en.intersectionRatio >= 0.3) wake();
          if (visible) kick(); else halt();
        });
      }, { threshold: [0, 0.3, 0.6] }).observe(stage);
    } else wake();
    on(window, 'beforeprint', wake);
    on(window, 'scroll', function () { rect = null; }, { passive: true });
    on(window, 'resize', function () { rect = null; });
    on(d, 'ml:rm', function () {
      if (!ML.reduced()) { kick(); return; }
      halt(); grab = null; ptr = null; over = false; mode = 'rest'; home = REST_Y;
      cur.x = tgt.x = REST_X; cur.y = tgt.y = REST_Y; cur.l = tgt.l = 0; vel.x = vel.y = vel.l = 0;
      [tilt, glare, shadow].forEach(function (n) { n.style.transform = ''; n.style.opacity = ''; });
      stage.classList.remove('is-drag');
      wake();
    });
    // a mouse anywhere over the section: the phone turns toward it; over the phone itself it lifts
    on(sec, 'pointermove', function (e) {
      if (!mouse(e) || grab || !seen) return;
      ptr = { x: e.clientX, y: e.clientY };
      if (mode !== 'spring') mode = 'track';
      kick();
    }, { passive: true });
    on(sec, 'pointerleave', function (e) {
      if (!mouse(e)) return;
      ptr = null; over = false;
      if (mode === 'track') { mode = 'sway'; t0 = now(); }
      kick();
    });
    on(stage, 'pointerenter', function (e) { if (mouse(e)) { over = true; kick(); } });
    on(stage, 'pointerleave', function (e) { if (mouse(e)) { over = false; kick(); } });
    // drag to spin; on release it springs back to face front (the nearest whole turn, so a throw can spin it round)
    on(stage, 'pointerdown', function (e) {
      if (ML.reduced() || !seen || grab || (e.pointerType === 'mouse' && e.button !== 0)) return;
      grab = { id: e.pointerId, x: e.clientX, y: e.clientY, y0: cur.y, x0: cur.x, lx: e.clientX, lt: now(), v: 0 };
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* no capture: the drag ends on leave */ }
      stage.classList.add('is-drag');
      if (e.pointerType === 'mouse') e.preventDefault();
      kick();
    });
    on(stage, 'pointermove', function (e) {
      if (!grab || e.pointerId !== grab.id) return;
      var per = 200 / Math.max(120, stage.offsetWidth), t = now();
      grab.v = 0.65 * grab.v + 0.35 * ((e.clientX - grab.lx) * per * 1000 / Math.max(8, t - grab.lt));
      grab.lx = e.clientX; grab.lt = t;
      tgt.y = grab.y0 + (e.clientX - grab.x) * per;
      tgt.x = clamp(grab.x0 - (e.clientY - grab.y) * 0.25, -MAX, MAX);
      tgt.l = 0;
      kick();
    });
    var drop = function (e) {
      if (!grab || (e && e.pointerId !== grab.id)) return;
      var v = now() - grab.lt > 90 ? 0 : clamp(grab.v, -1400, 1400); // held still before letting go: no throw
      grab = null;
      stage.classList.remove('is-drag');
      vel.y = v;
      home = REST_Y + 360 * Math.round((cur.y + v * 0.18 - REST_Y) / 360);
      mode = 'spring';
      kick();
    };
    on(stage, 'pointerup', drop);
    on(stage, 'pointercancel', drop);
    on(stage, 'lostpointercapture', drop);
  }

  // ------------------------------------------------------------------------------------- cities
  // A live city search under the heading: it filters and highlights the cards and the map's pins together, and says
  // "✓ We deliver here" or offers "Coming soon, join the waitlist" (opens the waitlist for that city on the page).
  // Hidden cards are only hidden; every card stays in the HTML. Phone numbers on the cards were already tel: links.
  // The search sits in the heading's block, in room the CSS keeps for it before the first paint (no shift). The
  // map, the cards' locators and the Coming Soon lenses: citiesMap() below.
  function cities() {
    var sec = $('section[aria-labelledby="cities-heading"]');
    if (!sec) return;
    var grids = $$('.grid', sec);
    if (grids.length < 2) return;
    var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
    var list = [];
    Array.prototype.forEach.call(grids[0].children, function (c) { var a = $('a[href*="/weed-delivery/"]', c); if (a) list.push({ el: c, name: a.textContent.trim(), kind: 'active' }); });
    Array.prototype.forEach.call(grids[1].children, function (c) { var h = $('h3', c); if (h) list.push({ el: c, name: h.textContent.trim(), kind: 'soon' }); });
    list.forEach(function (x) { x.key = norm(x.name); x.el.classList.add('ml-city'); });
    var box = el('div', 'ml-ui ml-city-search');
    box.innerHTML = '<label class="ml-vh" for="ml-city-q">Search your city</label>' +
      '<div class="ml-city-field">' + SVG.search + '<input id="ml-city-q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="Search your city" aria-describedby="ml-city-status"></div>' +
      '<div id="ml-city-status" class="ml-city-status" role="status" aria-live="polite"></div>';
    var headBlock = $('#cities-heading', sec).parentElement;
    headBlock.appendChild(box);
    var input = $('input', box), status = $('#ml-city-status', box);
    var map = null;
    ML.guard('fx:cities-map', function () { map = citiesMap(sec, list); });
    function render() {
      var q = norm(input.value);
      status.textContent = '';
      status.className = 'ml-city-status';
      if (!q) { list.forEach(function (x) { x.el.classList.remove('ml-city-out', 'ml-city-hit'); }); sec.classList.remove('ml-city-filtering'); if (map) map.filter(null); return; }
      // best match first: exact, then starts-with, then a word that starts with it, then (3+ letters) contains
      var ranked = list.map(function (x) {
        var s = x.key === q ? 0 : x.key.indexOf(q) === 0 ? 1 : x.key.split(' ').some(function (w) { return w.indexOf(q) === 0; }) ? 2 : (q.length > 2 && x.key.indexOf(q) >= 0) ? 3 : 9;
        return { x: x, s: s };
      }).filter(function (o) { return o.s < 9; }).sort(function (a, b) { return a.s - b.s; });
      var hits = ranked.map(function (o) { return o.x; });
      if (!hits.length) {
        list.forEach(function (x) { x.el.classList.remove('ml-city-out', 'ml-city-hit'); });
        sec.classList.remove('ml-city-filtering');
        if (map) map.filter(null);
        status.textContent = 'No match';
        status.classList.add('is-none');
        return;
      }
      sec.classList.add('ml-city-filtering');
      list.forEach(function (x) { var hit = hits.indexOf(x) >= 0; x.el.classList.toggle('ml-city-out', !hit); x.el.classList.toggle('ml-city-hit', hit); });
      if (map) map.filter(hits);
      var best = hits[0];
      if (best.kind === 'active') { status.textContent = '✓ We deliver here'; status.classList.add('is-yes'); }
      else {
        var target = best;
        var b = el('button', 'ml-city-join', 'Coming soon, join the waitlist');
        b.type = 'button';
        on(b, 'click', function () { if (ML.openWaitlist) ML.openWaitlist(b, target ? target.name : null); });
        status.appendChild(b);
        status.classList.add('is-soon');
      }
    }
    on(input, 'input', render);
    on(input, 'search', render);
    on(input, 'keydown', function (e) { if (e.key === 'Escape' && input.value) { e.preventDefault(); input.value = ''; render(); } });
  }

  // ------------------------------------------------------------------------------------- cities: map
  // The map beside the cards (above them on phones), an inline SVG drawn here. Every place is pinned at its real
  // position: the approximate public coordinates of its centre (below, rounded), projected equirectangularly in km
  // (east-west scaled by cos 33.07°). The coastline is a smooth curve through approximate points on the shore by the
  // coastal places, the Pacific to the west; San Diego Bay and Mission Bay sit on it. Lime pins: we deliver here;
  // pink rings: coming soon. Each delivering card gets a locator (its pin on the same outline), each Coming Soon city
  // a lens centred on it. All of it is decoration (aria-hidden, nothing focusable): every city, link and button stays
  // in the lists, and the lists drive it. Hovering or focusing a card lights its pin, hovering or tapping a pin
  // lights its card, the search dims the pins it filters out. The CSS keeps the map's room before the first paint.
  var CITY_GEO = {
    'Oceanside': [33.1959, -117.3795], 'Carlsbad': [33.1581, -117.3506], 'Encinitas': [33.0370, -117.2920],
    'Solana Beach': [32.9912, -117.2712], 'Del Mar': [32.9595, -117.2653], 'San Marcos': [33.1434, -117.1661],
    'Vista': [33.2000, -117.2425], 'Escondido': [33.1192, -117.0864], 'Poway': [32.9628, -117.0359],
    'Fallbrook': [33.3764, -117.2511], 'Bonsall': [33.2889, -117.2256], 'Temecula': [33.4936, -117.1484],
    'Murrieta': [33.5539, -117.2139],
    'La Jolla': [32.8328, -117.2713], 'Pacific Beach': [32.7978, -117.2400], 'Ocean Beach': [32.7495, -117.2470],
    'Mission Beach': [32.7710, -117.2522], 'North Park': [32.7480, -117.1300], 'Hillcrest': [32.7480, -117.1640],
    'University Heights': [32.7536, -117.1450], 'Normal Heights': [32.7622, -117.1156], 'Downtown': [32.7157, -117.1611],
    'Little Italy': [32.7240, -117.1690], 'Gaslamp Quarter': [32.7114, -117.1600], 'East Village': [32.7115, -117.1520],
    'Chula Vista': [32.6401, -117.0842], 'National City': [32.6781, -117.0992], 'Imperial Beach': [32.5839, -117.1131],
    'Coronado': [32.6859, -117.1831]
  };
  // the shore, north to south (approximate): Orange County beyond the top edge, the coastal cities, La Jolla, Point
  // Loma, North Island and Coronado, Imperial Beach, on past the border
  var GEO_COAST = [
    [33.75, -118.12], [33.63, -117.95], [33.585, -117.86], [33.54, -117.785], [33.46, -117.71], [33.42, -117.625],
    [33.37, -117.565], [33.30, -117.48], [33.24, -117.425], [33.207, -117.399], [33.193, -117.3865], [33.16, -117.354],
    [33.10, -117.32], [33.0477, -117.2985], [33.015, -117.283], [32.9915, -117.274], [32.959, -117.269], [32.933, -117.262],
    [32.90, -117.2545], [32.8665, -117.2547], [32.857, -117.258], [32.8504, -117.2717], [32.8474, -117.2783],
    [32.8306, -117.281], [32.815, -117.2738], [32.8051, -117.263], [32.7965, -117.2569], [32.770, -117.253],
    [32.757, -117.2525], [32.749, -117.255], [32.725, -117.256], [32.70, -117.2545], [32.675, -117.2455],
    [32.665, -117.2405], [32.674, -117.226], [32.683, -117.205], [32.686, -117.190], [32.680, -117.178],
    [32.665, -117.165], [32.640, -117.150], [32.610, -117.140], [32.580, -117.1335], [32.534, -117.1236],
    [32.48, -117.117], [32.40, -117.085], [32.30, -117.04]
  ];
  // the bays, closed; their first and last points lie out at sea, so the mouth stays open
  var GEO_SD_BAY = [
    [32.658, -117.240], [32.676, -117.2375], [32.700, -117.233], [32.716, -117.226], [32.7235, -117.207],
    [32.725, -117.190], [32.716, -117.1735], [32.700, -117.156], [32.680, -117.127], [32.652, -117.113],
    [32.624, -117.104], [32.604, -117.106], [32.600, -117.118], [32.620, -117.128], [32.645, -117.138],
    [32.664, -117.152], [32.678, -117.168], [32.697, -117.172], [32.704, -117.190], [32.703, -117.210],
    [32.692, -117.223], [32.664, -117.228]
  ];
  var GEO_MISSION_BAY = [
    [32.7605, -117.2575], [32.7605, -117.2455], [32.7700, -117.2445], [32.7840, -117.2395], [32.7925, -117.2290],
    [32.7930, -117.2130], [32.7830, -117.2040], [32.7690, -117.2060], [32.7610, -117.2180], [32.7575, -117.2330],
    [32.7545, -117.2465], [32.7545, -117.2575]
  ];
  // the frame every pin fits in (km from its top left): 33.585 N to 32.555 N, 117.52 W to 117.00 W
  var GEO_N = 33.585, GEO_W = -117.52, GEO_KX = 93.28, GEO_KY = 110.95, GEO_FW = 48.51, GEO_FH = 114.28;
  var GEO_SEA = '#d9ebfe', LOC_RATIO = 0.6, LOC_PAD = 8, LENS_KM = 14;
  function geoXY(ll) { return [(ll[1] - GEO_W) * GEO_KX, (GEO_N - ll[0]) * GEO_KY]; }
  function geoPct(v) { return (v * 100).toFixed(3) + '%'; }
  function geoR(v) { return Math.round(v * 100) / 100; }
  // a smooth curve through every point: centripetal Catmull-Rom, written as cubic Béziers (no loops, no cusps)
  function geoPath(pts, closed) {
    var n = pts.length;
    var at = function (i) {
      if (closed) return pts[(i % n + n) % n];
      if (i < 0) return [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]];
      if (i >= n) return [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]];
      return pts[i];
    };
    var len = function (p, q) { var dx = q[0] - p[0], dy = q[1] - p[1]; return Math.max(1e-6, Math.sqrt(Math.sqrt(dx * dx + dy * dy))); };
    var out = 'M' + geoR(pts[0][0]) + ' ' + geoR(pts[0][1]);
    for (var i = 0; i < (closed ? n : n - 1); i++) {
      var p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      var a = len(p0, p1), b = len(p1, p2), c = len(p2, p3), c1 = [], c2 = [];
      for (var j = 0; j < 2; j++) {
        c1[j] = (a * a * p2[j] - b * b * p0[j] + (2 * a * a + 3 * a * b + b * b) * p1[j]) / (3 * a * (a + b));
        c2[j] = (c * c * p1[j] - b * b * p3[j] + (2 * c * c + 3 * c * b + b * b) * p2[j]) / (3 * c * (c + b));
      }
      out += 'C' + geoR(c1[0]) + ' ' + geoR(c1[1]) + ' ' + geoR(c2[0]) + ' ' + geoR(c2[1]) + ' ' + geoR(p2[0]) + ' ' + geoR(p2[1]);
    }
    return closed ? out + 'Z' : out;
  }
  // the frame grown to a box's width / height, the extra width mostly to the west (more sea, room for the key)
  function geoFrame(ratio) {
    var w, h;
    if (ratio >= GEO_FW / GEO_FH) { w = GEO_FH * ratio; return { x: -(w - GEO_FW) * 0.62, y: 0, w: w, h: GEO_FH }; }
    h = GEO_FW / ratio;
    return { x: 0, y: -(h - GEO_FH) / 2, w: GEO_FW, h: h };
  }
  function coastLon(lat) {
    for (var i = 1; i < GEO_COAST.length; i++) {
      var p = GEO_COAST[i - 1], q = GEO_COAST[i];
      if (p[0] >= lat && q[0] <= lat) return p[1] + (q[1] - p[1]) * (p[0] - lat) / (p[0] - q[0]);
    }
    return GEO_COAST[0][1];
  }
  function citiesMap(sec, list) {
    var C = sec.firstElementChild;
    var items = list.filter(function (x) { return !!CITY_GEO[x.name]; });
    if (!C || !items.length) return null;
    items.forEach(function (x) { x.xy = geoXY(CITY_GEO[x.name]); });
    var coast = geoPath(GEO_COAST.map(geoXY), false);
    var first = geoXY(GEO_COAST[0]), last = geoXY(GEO_COAST[GEO_COAST.length - 1]);
    var bays = geoPath(GEO_SD_BAY.map(geoXY), true) + geoPath(GEO_MISSION_BAY.map(geoXY), true);
    var line = ' fill="none" stroke="#3b82f6" stroke-opacity=".55" vector-effect="non-scaling-stroke"';
    var sea = '<rect x="-400" y="-400" width="900" height="900" fill="' + GEO_SEA + '"/>';
    var dot = function (x, r) { return '<circle cx="' + geoR(x.xy[0]) + '" cy="' + geoR(x.xy[1]) + '" r="' + r + '"/>'; };
    // the drawing every map shares: land, its texture, the shore and the bays, the Coming Soon places as dots
    var defs = el('div', 'ml-ui ml-geo-defs');
    defs.setAttribute('aria-hidden', 'true');
    defs.innerHTML = '<svg width="0" height="0" focusable="false"><defs>' +
      '<path id="ml-geo-land" d="' + coast + 'L' + geoR(last[0]) + ' 220L300 220L300 -140L' + geoR(first[0]) + ' -140Z"/>' +
      '<clipPath id="ml-geo-clip"><use href="#ml-geo-land"/></clipPath>' +
      '<pattern id="ml-geo-dots" width="2.5" height="2.5" patternUnits="userSpaceOnUse"><circle cx="1.25" cy="1.25" r=".22" fill="#d1d5db"/></pattern>' +
      '<g id="ml-geo-water"><path d="' + coast + '"' + line + '/><path d="' + bays + '" fill="' + GEO_SEA + '"/><path d="' + bays + '"' + line + ' clip-path="url(#ml-geo-clip)"/></g>' +
      '<g id="ml-geo-soon" fill="#ec4899" fill-opacity=".55">' + items.filter(function (x) { return x.kind === 'soon'; }).map(function (x) { return dot(x, 0.38); }).join('') + '</g>' +
      '</defs></svg>';
    sec.appendChild(defs);
    // the map: sea and its swell, land with a dot texture, a soft lime glow under each delivering city, the shore
    var box = el('div', 'ml-ui ml-cmap');
    box.setAttribute('aria-hidden', 'true');
    var swell = function (dx, o) { return '<path d="' + coast + '" transform="translate(' + dx + ' 0)" fill="none" stroke="#93c5fd" stroke-opacity="' + o + '" vector-effect="non-scaling-stroke"/>'; };
    box.innerHTML = '<svg class="ml-cmap-svg" viewBox="0 0 ' + GEO_FW + ' ' + GEO_FH + '" preserveAspectRatio="xMidYMid meet" focusable="false">' +
      '<defs><radialGradient id="ml-cmap-glow"><stop offset="0" stop-color="#a8fc18" stop-opacity=".5"/><stop offset="1" stop-color="#a8fc18" stop-opacity="0"/></radialGradient></defs>' +
      sea + swell(-1.6, '.9') + swell(-3.6, '.5') +
      '<use href="#ml-geo-land" fill="#fff"/>' +
      '<rect x="-400" y="-400" width="900" height="900" fill="url(#ml-geo-dots)" clip-path="url(#ml-geo-clip)"/>' +
      '<g fill="url(#ml-cmap-glow)" clip-path="url(#ml-geo-clip)">' + items.filter(function (x) { return x.kind === 'active'; }).map(function (x) { return dot(x, 6.5); }).join('') + '</g>' +
      '<use href="#ml-geo-water" stroke-width="1.5"/>' +
      '</svg><div class="ml-cmap-pins"></div>' +
      // the labels are drawn by CSS (attr(data-t) in ::after): the layer adds no text to the page (the map is aria-hidden)
      '<span class="ml-cmap-sea" data-t="Pacific&#10;Ocean"></span>' +
      '<span class="ml-cmap-n" data-t="N"><svg viewBox="0 0 12 14" width="12" height="14" focusable="false"><path d="M6 0 11 13 6 10 1 13z" fill="currentColor"/></svg></span>' +
      '<span class="ml-cmap-key"><span data-t="We deliver here"><i class="ml-key-yes"></i></span><span data-t="Coming soon"><i class="ml-key-soon"></i></span></span>' +
      '<span class="ml-cmap-tip"></span>';
    var svg = $('svg', box), pins = $('.ml-cmap-pins', box), tip = $('.ml-cmap-tip', box), seaLabel = $('.ml-cmap-sea', box);
    // the pins (north first, for the first ping), and each card's own visual: a locator (the whole outline, a margin
    // round it, land tinted lime) or a lens (14 km round the place, land tinted pink, its neighbours as dots)
    var north = items.slice().sort(function (a, b) { return a.xy[1] - b.xy[1]; });
    var locH = GEO_FH + 2 * LOC_PAD, locW = locH * LOC_RATIO, locX = -(locW - GEO_FW) * 0.7, locY = -LOC_PAD;
    var land = function (fill) { return sea + '<use href="#ml-geo-land" fill="' + fill + '"/>'; };
    items.forEach(function (x) {
      x.pin = el('span', 'ml-pin ml-pin-' + x.kind);
      x.pin.style.setProperty('--ml-d', north.indexOf(x) * 45 + 'ms');
      pins.appendChild(x.pin);
      var v = el('span', 'ml-ui ' + (x.kind === 'active' ? 'ml-loc' : 'ml-lens'));
      v.setAttribute('aria-hidden', 'true');
      if (x.kind === 'active') {
        v.innerHTML = '<svg viewBox="' + [locX, locY, locW, locH].map(geoR).join(' ') + '" preserveAspectRatio="xMidYMid meet" focusable="false">' + land('#f4fde6') + '<use href="#ml-geo-water" stroke-width="1"/></svg>' +
          '<i class="ml-loc-pin" style="left:' + geoPct((x.xy[0] - locX) / locW) + ';top:' + geoPct((x.xy[1] - locY) / locH) + '"></i>';
      } else {
        v.innerHTML = '<svg viewBox="' + geoR(x.xy[0] - LENS_KM / 2) + ' ' + geoR(x.xy[1] - LENS_KM / 2) + ' ' + LENS_KM + ' ' + LENS_KM + '" focusable="false">' + land('#fdf2f8') + '<use href="#ml-geo-soon"/><use href="#ml-geo-water" stroke-width="1.25"/></svg><i class="ml-lens-pin"></i>';
      }
      x.el.appendChild(v);
    });
    C.appendChild(box);
    C.classList.add('ml-cmap-on');
    // below 1024 px the search's status line is a row of its own: while it is empty, the key sits there (not on the map)
    var search = $('.ml-city-search', sec);
    if (search) {
      var key = el('div', 'ml-ui ml-city-key');
      key.setAttribute('aria-hidden', 'true');
      key.innerHTML = $('.ml-cmap-key', box).innerHTML;
      search.appendChild(key);
    }

    // geometry: the frame grown to the box (portrait beside the cards, landscape on phones), pins placed in %
    function layout() {
      var W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      var f = geoFrame(W / H);
      svg.setAttribute('viewBox', [f.x, f.y, f.w, f.h].map(geoR).join(' '));
      items.forEach(function (x) {
        var fx = (x.xy[0] - f.x) / f.w, fy = (x.xy[1] - f.y) / f.h;
        x.px = fx * W; x.py = fy * H;
        x.pin.style.left = geoPct(fx); x.pin.style.top = geoPct(fy);
      });
      // "Pacific Ocean": halfway between the west edge and the shore, off Torrey Pines
      var s = geoXY([32.93, coastLon(32.93)]);
      seaLabel.style.left = geoPct(((f.x + s[0]) / 2 - f.x) / f.w);
      seaLabel.style.top = geoPct((s[1] - f.y) / f.h);
      if (active) tipAt(active);
    }

    // what is lit: a pin hovered or tapped on the map, else a card hovered, else a card with focus, else the search's
    // best match. The lit pin grows and shows its name; its card gets .ml-city-on.
    var slot = { map: null, hover: null, focus: null, search: null }, active = null;
    function tipAt(x) {
      tip.textContent = x.name;
      tip.classList.toggle('is-soon', x.kind === 'soon');
      tip.classList.toggle('is-below', x.py < 44);
      var W = box.clientWidth, half = tip.offsetWidth / 2 + 6;
      tip.style.left = Math.max(half, Math.min(W - half, x.px)).toFixed(1) + 'px';
      tip.style.top = x.py.toFixed(1) + 'px';
    }
    function sync() {
      var next = slot.map || slot.hover || slot.focus || slot.search || null;
      if (next === active) return;
      if (active) { active.pin.classList.remove('is-on'); active.el.classList.remove('ml-city-on'); }
      active = next;
      if (!active) { tip.classList.remove('is-on'); return; }
      active.pin.classList.add('is-on');
      active.el.classList.add('ml-city-on');
      tipAt(active);
      tip.classList.add('is-on');
    }
    items.forEach(function (x) {
      on(x.el, 'pointerenter', function (e) { if (e.pointerType === 'mouse') { slot.hover = x; sync(); } });
      on(x.el, 'pointerleave', function () { if (slot.hover === x) { slot.hover = null; sync(); } });
      on(x.el, 'focusin', function () { slot.focus = x; sync(); });
      on(x.el, 'focusout', function (e) { if (slot.focus === x && !(e.relatedTarget && x.el.contains(e.relatedTarget))) { slot.focus = null; sync(); } });
    });
    // the pin nearest the pointer within R px (pins can sit close together: Downtown and the Gaslamp are 0.5 km apart)
    function near(e, R) {
      var r = box.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, best = null, bd = R * R;
      items.forEach(function (x) { if (x.out) return; var dx = x.px - mx, dy = x.py - my, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = x; } });
      return best;
    }
    on(box, 'pointermove', function (e) { if (e.pointerType !== 'mouse') return; var x = near(e, 22); if (x !== slot.map) { slot.map = x; sync(); } });
    on(box, 'pointerleave', function (e) { if (e.pointerType === 'mouse' && slot.map) { slot.map = null; sync(); } });
    // touch and pen: a tap lights the nearest pin and its card, a second tap or a tap elsewhere puts it out
    on(box, 'pointerup', function (e) { if (e.pointerType === 'mouse') return; var x = near(e, 30); slot.map = x && x !== slot.map ? x : null; sync(); });
    on(d, 'pointerdown', function (e) { if (slot.map && e.pointerType !== 'mouse' && !box.contains(e.target)) { slot.map = null; sync(); } }, { passive: true });

    layout();
    if ('ResizeObserver' in window) new ResizeObserver(ML.raf(layout)).observe(box);
    else on(window, 'resize', ML.raf(layout));
    // the first time the map is in view, a ping runs over the pins from north to south (motion only, see the CSS)
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        box.classList.add('is-live');
        setTimeout(function () { box.classList.remove('is-live'); }, items.length * 45 + 1300);
      }, { threshold: 0.35 });
      io.observe(box);
    }
    return {
      // the search: hits stay lit, the rest dim; the best match shows its name
      filter: function (hits) {
        items.forEach(function (x) {
          var hit = !!hits && hits.indexOf(x) >= 0;
          x.out = !!hits && !hit;
          x.pin.classList.toggle('is-out', x.out);
          x.pin.classList.toggle('is-hit', hit);
        });
        box.classList.toggle('is-filtering', !!hits);
        ['map', 'hover', 'focus'].forEach(function (k) { if (slot[k] && slot[k].out) slot[k] = null; });
        slot.search = hits && hits[0] && hits[0].pin ? hits[0] : null;
        sync();
      }
    };
  }

  // ------------------------------------------------------------------------------------- stay in the loop
  // The split (texts left, card right, from 1024 px), the compact rows and their arrows are CSS, in place before the
  // first paint (overrides.css). Here the rows, the live tel:, sms: and mailto: links, get their hover, focus and press
  // states, and from 640 px a copy button each, beside the row and never inside the link.
  function contact() {
    var sec = byHeading(/Stay in the Loop/);
    if (!sec) return;
    sec.classList.add('ml-loop');
    var links = $$('a[href^="tel:"],a[href^="sms:"],a[href^="mailto:"]', sec);
    links.forEach(function (a) { a.classList.add('ml-contact'); pressable(a); });
    contactCopy(links);
  }

  // A button after each row, in the 44 px column the CSS keeps free from 640 px (hidden on phones, where a tap on the
  // row calls, texts or writes). It copies the row's visible number or address; "Copied ✓" pops up beside it, the icon
  // turns into a check, and a status line next to the rows tells screen readers. Native buttons: Enter and Space work.
  function contactCopy(links) {
    var rows = links.length ? links[0].parentElement : null;
    if (!rows || links.some(function (a) { return a.parentElement !== rows; })) return;
    var said = el('span', 'ml-ui ml-vh');
    said.setAttribute('role', 'status');
    rows.parentNode.insertBefore(said, rows.nextSibling);
    var ICONS = '<svg class="ml-loop-cp" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>' +
      '<svg class="ml-loop-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
    var current = null, t = null;
    function reset(b) { b.classList.remove('is-copied'); $('.ml-loop-tip', b).textContent = 'Copy'; }
    links.forEach(function (a) {
      var ps = $$('p', a), value = ps.length ? ps[ps.length - 1].textContent.trim() : '';
      if (!value) return;
      var b = el('button', 'ml-ui ml-loop-copy');
      b.type = 'button';
      b.setAttribute('aria-label', 'Copy ' + value);
      b.innerHTML = ICONS;
      var tip = el('span', 'ml-loop-tip', 'Copy');
      tip.setAttribute('aria-hidden', 'true');
      b.appendChild(tip);
      rows.insertBefore(b, a.nextSibling);
      var done = function () {
        if (current && current !== b) reset(current);
        current = b;
        tip.textContent = 'Copied ✓';
        said.textContent = '';
        setTimeout(function () { said.textContent = 'Copied ✓'; }, 30);
        b.classList.remove('is-copied');
        b.getBoundingClientRect();
        b.classList.add('is-copied');
        clearTimeout(t);
        t = setTimeout(function () { reset(b); said.textContent = ''; current = null; }, 1900);
      };
      var fallback = function () {
        var ta = el('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
        d.body.appendChild(ta);
        ta.select();
        try { if (d.execCommand('copy')) done(); } catch (e) { /* nothing to copy with */ }
        d.body.removeChild(ta);
        b.focus({ preventScroll: true });
      };
      on(b, 'click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value).then(done, fallback); else fallback();
      });
    });
  }

  // ------------------------------------------------------------------------------------- floating SMS button
  // It rises above any button or link it would cover (e.g. How It Works' Order Now) and clears the footer;
  // if it cannot clear something without climbing into the top part of the screen, it steps aside.
  function smsClearance() {
    var box = ML.sms, footer = $('body > footer');
    if (!box) return;
    var a = $('a', box), lift = 0;
    // buttons and links (and the cards that act like them), not the large focusable regions (carousel, ticker, tab panels)
    var INTERACTIVE = 'a[href],button,[role="button"],[role="link"],[role="tab"],input,select,textarea,summary,.ml-flip,.ml-step,.ml-dock';
    // strips that move by themselves (the logo and review marquees, the category wall, the deals ticker): one of their
    // links can slide under the button between two checks, so while motion is on a strip under it counts as one
    // blocker as a whole, and the button rises above the strip or steps aside
    var MOVING = '.ml-bm, .ml-mq-row, .ml-cw, .ml-ticker .animate-marquee';
    function blockers(rect, up) {
      var found = [], xs = [rect.left + 4, rect.left + rect.width / 2, rect.right - 4], ys = [rect.top + 4 - up, rect.top + rect.height / 2 - up, rect.bottom - 4 - up];
      var still = d.documentElement.classList.contains('ml-rm');
      xs.forEach(function (x) {
        ys.forEach(function (y) {
          if (y < 0) return;
          (d.elementsFromPoint ? d.elementsFromPoint(x, y) : []).forEach(function (n) {
            if (box.contains(n) || n.closest('[data-accessibility-widget],[data-ml-portal]')) return;
            var hit = (!still && n.closest(MOVING)) || n.closest(INTERACTIVE);
            if (hit && found.indexOf(hit) < 0 && !box.contains(hit) && hit !== d.body) found.push(hit);
          });
        });
      });
      return found;
    }
    function set(v, hide) {
      if (v !== lift) { lift = v; box.style.setProperty('--ml-lift', v + 'px'); }
      box.classList.toggle('ml-sms-aside', !!hide);
      if (hide) a.setAttribute('tabindex', '-1'); else if (box.classList.contains('ml-sms-in')) a.removeAttribute('tabindex');
    }
    var lastRun = 0, trail = null;
    var check = function () {
      var now = performance.now();
      clearTimeout(trail);
      if (now - lastRun < 90) { trail = setTimeout(check, 100); return; }
      lastRun = now;
      measure();
    };
    var measure = ML.raf(function () {
      if (!box.classList.contains('ml-sms-in')) { set(0, false); return; }
      var r = box.getBoundingClientRect(), base = { left: r.left, right: r.right, width: r.width, height: r.height, top: r.top + lift, bottom: r.bottom + lift };
      var vh = window.innerHeight, maxUp = vh * 0.45, need = 0;
      if (footer) { var f = footer.getBoundingClientRect(); if (f.top < base.bottom + 12) need = base.bottom + 12 - f.top; }
      // each pass climbs above the highest control under it; compact rows of links (the city pills, the reviews'
      // buttons) can take several passes, and a position is only kept once a pass finds it clear
      var clear = false;
      for (var k = 0; k < 8; k++) {
        var bl = blockers(base, need);
        if (!bl.length) { clear = true; break; }
        var top = Math.min.apply(null, bl.map(function (n) { return n.getBoundingClientRect().top; }));
        need = Math.max(need + 8, base.bottom + 12 - top);
        if (need > maxUp) break;
      }
      if (!clear || need > maxUp) set(0, true); else set(Math.round(need), false);
    });
    on(window, 'scroll', check, { passive: true });
    on(window, 'resize', check);
    on(d, 'ml:modal', check);
    on(d, 'ml:dock', check);
    on(d, 'click', function () { setTimeout(check, 260); });
    check();
  }

  // ------------------------------------------------------------------------------------- bottom order bar
  // A floating order bar (user request 2026-12-08, after a reference bar). It slides up once the hero CTA has scrolled
  // out of view (an IntersectionObserver under the sticky header; the hero section if the CTA is missing), slides away
  // when the visitor is back at it, and stays near the footer (the page end keeps room for it: overrides.css). Every
  // fact on it is the page's own: the hours from the cities section's "Available ..." pill (open or closed now, Pacific
  // time, refreshed each minute while it shows), the delivery time from How It Works' intro line, the header's Order
  // Now link and the page's tel: link; a part whose source is missing or unreadable is left out. Close hides it for the
  // session (sessionStorage) and, if focus was in it, moves focus to <main>. It comes after the footer in the tab order
  // and, hidden, is visibility: hidden. While it shows, the text-us button rises above it (smsClearance re-checks on
  // 'ml:dock', fired after it shows and after it has hidden) and so does the accessibility widget's trigger.
  function dock() {
    var KEY = 'ml-dock-closed', head = $('body > header'), closed = false;
    var order = head && $$('a[href]', head).filter(function (a) { return /^\s*Order Now\s*$/.test(a.textContent); })[0];
    var anchor = $('a[aria-label="Shop everyday cannabis deals"]');
    if (!anchor || !anchor.getClientRects().length) anchor = hero; // no CTA, or not laid out: the hero section
    try { closed = sessionStorage.getItem(KEY) === '1'; } catch (e) { /* no storage: it shows */ }
    if (closed || !order || !anchor) { html.classList.add('ml-dock-off'); return; }
    var DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    var ICON = {
      bag: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
      arrow: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
      phone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
      x: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
    };
    // "Available Mon - Sun, 8am - 9:30pm": the days (from..to), the times in minutes and the pill's own words for them
    var H = (function () {
      var sec = $('section[aria-labelledby="cities-heading"]');
      var p = sec && $$('p', sec).filter(function (n) { return /^\s*Available\s/.test(n.textContent); })[0];
      var T = '((\\d{1,2})(?::(\\d{2}))? ?([ap])\\.?m\\.?)';
      var m = p && new RegExp('^Available ([a-z]{3})[a-z]*\\.? ?[-\\u2013\\u2014] ?([a-z]{3})[a-z]*\\.?,? ' + T + ' ?[-\\u2013\\u2014] ?' + T + '$', 'i').exec(p.textContent.replace(/\s+/g, ' ').trim());
      if (!m) return null;
      var mins = function (h, mi, ap) { return (h % 12 + (/p/i.test(ap) ? 12 : 0)) * 60 + (+mi || 0); };
      var o = { from: DAYS.indexOf(m[1].toLowerCase()), to: DAYS.indexOf(m[2].toLowerCase()), open: mins(+m[4], m[5], m[6]), close: mins(+m[8], m[9], m[10]), opens: m[3].replace(/ /g, ''), closes: m[7].replace(/ /g, '') };
      return o.from < 0 || o.to < 0 || o.open === o.close ? null : o;
    })();
    // How It Works: "Order in minutes, delivered in 90-120 minutes." -> "delivered in 90-120 minutes": the page's own words and
    // case (it follows "until 9:30pm" / "opens 8am" in the status line, which are lowercase too)
    var E = '', how = byHeading(/How It\s*Works/i);
    (how ? $$('p', how) : []).some(function (n) {
      var m = new RegExp('\\bdelivered in \\d+ ?[-\\u2013] ?\\d+ minutes\\b', 'i').exec(n.textContent.replace(/\s+/g, ' '));
      if (m) E = m[0];
      return !!m;
    });
    // the page's tel: link and the number as the page writes it
    var tel = $$('a[href^="tel:"]').filter(function (a) { return !a.closest('.ml-ui'); })[0], num = '';
    if (tel) {
      var tm = /\(?\d{3}\)?[ .-]?\d{3}[ .-]\d{4}/.exec(tel.textContent), dg = tel.getAttribute('href').replace(/\D/g, '').slice(-10);
      num = tm ? tm[0] : dg.length === 10 ? '(' + dg.slice(0, 3) + ') ' + dg.slice(3, 6) + '-' + dg.slice(6) : '';
    }
    function status() {
      var p = ML.pt(), day = DAYS.indexOf(p.weekday.slice(0, 3)), t = p.h * 60 + p.m;
      var inDays = function (x) { x = (x + 7) % 7; return H.from <= H.to ? x >= H.from && x <= H.to : x >= H.from || x <= H.to; };
      var open = H.open < H.close ? inDays(day) && t >= H.open && t < H.close : (inDays(day) && t >= H.open) || (inDays(day - 1) && t < H.close);
      if (open) return { open: true, state: 'Open now', detail: 'until ' + H.closes };
      var k = inDays(day) && t < H.open ? 0 : 1;
      while (k < 7 && !inDays(day + k)) k++;
      var dn = DAYS[(day + k) % 7];
      return { open: false, state: 'Closed', detail: 'opens ' + (k > 1 ? dn.charAt(0).toUpperCase() + dn.slice(1) + ' ' : '') + H.opens };
    }

    var bar = el('aside', 'ml-ui ml-dock');
    bar.setAttribute('aria-label', 'Order bar');
    bar.innerHTML = '<div class="ml-dock-panel"><span class="ml-dock-tile" aria-hidden="true">' + ICON.bag + '</span>' +
      '<div class="ml-dock-text"><p class="ml-dock-title">Order cannabis online for <span class="ml-dock-hl"><span class="ml-dock-grad">delivery</span></span></p><p class="ml-dock-status"></p></div>' +
      '<div class="ml-dock-actions"><a class="ml-dock-order ml-order">Order Now' + ICON.arrow + '</a></div></div>';
    var acts = $('.ml-dock-actions', bar), go = $('.ml-dock-order', bar), row = $('.ml-dock-status', bar);
    go.setAttribute('href', order.getAttribute('href'));
    pressable(go);
    if (tel && num) {
      var call = el('a', 'ml-dock-call');
      call.setAttribute('href', tel.getAttribute('href'));
      call.setAttribute('aria-label', 'Call ' + num);
      call.innerHTML = ICON.phone;
      call.appendChild(el('span', 'ml-dock-call-text', 'Call ' + num));
      acts.appendChild(call);
      pressable(call);
    }
    var x = el('button', 'ml-dock-close');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close the order bar');
    x.innerHTML = ICON.x;
    acts.appendChild(x);
    var hrs = null, stateEl = null, detailEl = null;
    if (H) {
      hrs = el('span', 'ml-dock-hours');
      hrs.innerHTML = '<span class="ml-dock-now"><span class="ml-dock-dot" aria-hidden="true"></span><span class="ml-dock-state"></span></span> <span class="ml-dock-detail"></span>';
      stateEl = $('.ml-dock-state', hrs);
      detailEl = $('.ml-dock-detail', hrs);
      row.appendChild(hrs);
    } else bar.classList.add('ml-dock-nohours');
    if (H && E) {
      var sep = el('span', 'ml-dock-sep', String.fromCharCode(183)); // a middle dot
      sep.setAttribute('aria-hidden', 'true');
      row.appendChild(sep);
      row.appendChild(el('span', 'ml-vh', ', '));
    }
    if (E) row.appendChild(el('span', 'ml-dock-eta', E));
    if (!H && !E) row.parentNode.removeChild(row);
    function render() {
      if (!H) return;
      var s = status();
      if (stateEl.textContent !== s.state) stateEl.textContent = s.state;
      if (detailEl.textContent !== s.detail) detailEl.textContent = s.detail;
      hrs.classList.toggle('ml-dock-open', s.open);
      hrs.classList.toggle('ml-dock-closed', !s.open);
    }
    render();
    d.body.appendChild(bar);
    // ML.modal makes the page inert, but only what is there when it opens: a modal that came first (the age gate on a
    // first visit) would leave the bar out, so it follows the modal stack itself
    var inertSync = function () { bar.inert = !!(ML.modals && ML.modals.length); };
    inertSync();
    on(d, 'ml:modal', inertSync);

    var shown = false, past = false, tick = null, done = null, pulsed = false, widget = null;
    // the widget trigger's lift: its untranslated box (the widget root) clears the bar's footprint by 12 px
    function lift() {
      var root = $('[data-accessibility-widget]'), v = 0;
      if (!root || !$('[data-ml-a11y-open]', root)) return; // not mounted yet, or its panel is open (the trigger is out)
      if (shown) {
        var b = bar.getBoundingClientRect(), r = root.getBoundingClientRect();
        if (r.right > b.left - 8 && r.left < b.right + 8 && r.bottom + 12 > b.top) v = Math.ceil(r.bottom + 12 - b.top);
      }
      root.style.setProperty('--ml-dock-lift', v + 'px');
    }
    function minute() { clearTimeout(tick); tick = setTimeout(function () { render(); minute(); }, 60000 - Date.now() % 60000 + 50); }
    // keyboard focus that the page has just scrolled to the bottom edge (the very move that takes the CTA out of view)
    // would end up behind the rising bar: bring it clear (scroll-padding-bottom applies from here on)
    var focusAt = -1e9, duck = false;
    // keyboard focus on something taller than the room between the header and the bar (the reviews wall at 390 x 844:
    // 715 px of 688) cannot be scrolled clear of it: the bar steps down until the focus moves on. Measured a frame after
    // the focus moved, once the page has scrolled to it
    function fit() {
      var a = d.activeElement, kb = false, was = duck;
      if (a && a !== d.body && !bar.contains(a)) { try { kb = a.matches(':focus-visible'); } catch (e) { /* no :focus-visible: leave it */ } }
      duck = kb && a.getBoundingClientRect().height > innerHeight - (parseFloat(getComputedStyle(html).scrollPaddingTop) || 0) - (parseFloat(getComputedStyle(d.body).paddingBottom) || 0);
      if (duck !== was) sync();
    }
    on(d, 'focusin', function () { focusAt = performance.now(); requestAnimationFrame(fit); });
    on(d, 'focusout', function (e) { if (!e.relatedTarget) requestAnimationFrame(fit); });
    function clearFocus() {
      var a = d.activeElement, kb = false;
      if (!a || a === d.body || bar.contains(a) || performance.now() - focusAt > 1500) return;
      try { kb = a.matches(':focus-visible'); } catch (e) { /* no :focus-visible: leave it */ }
      if (!kb) return;
      var r = a.getBoundingClientRect(), b = bar.getBoundingClientRect();
      if (r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right) a.scrollIntoView({ block: 'nearest' });
    }
    function sync() {
      var want = past && !closed && !duck;
      if (want === shown || (!want && bar.contains(d.activeElement))) return; // never hidden from under keyboard focus
      shown = want;
      clearTimeout(done);
      if (shown) {
        render();
        minute();
        if (!pulsed && hrs && hrs.classList.contains('ml-dock-open')) { pulsed = true; bar.classList.add('ml-dock-pulse'); }
        bar.classList.add('ml-dock-in');
        html.classList.add('ml-dock-on');
        clearFocus();
        lift();
        d.dispatchEvent(new CustomEvent('ml:dock', { detail: { shown: true } }));
      } else {
        clearTimeout(tick);
        bar.classList.remove('ml-dock-in');
        html.classList.remove('ml-dock-on');
        // once the slide has ended (visibility: hidden from then on) the trigger and the text-us button come back down
        done = setTimeout(function () {
          lift();
          d.dispatchEvent(new CustomEvent('ml:dock', { detail: { shown: false } }));
          if (closed && bar.parentNode) { bar.parentNode.removeChild(bar); if (mo) mo.disconnect(); }
        }, ML.reduced() ? 300 : 420);
      }
    }
    // the observed area runs from the header's bottom edge down past the page end, so "the CTA is out of view above"
    // is the only way out of it: a jump straight from below the fold to past the CTA (a short screen, an in-page link,
    // End) still crosses the edge
    var io = null, headH = -1;
    function watch() {
      var h = head ? head.offsetHeight : 0;
      if (h === headH) return;
      headH = h;
      if (io) io.disconnect();
      io = new IntersectionObserver(function (es) {
        var e = es[es.length - 1];
        past = !e.isIntersecting && e.boundingClientRect.bottom <= (e.rootBounds ? e.rootBounds.top : headH) + 1;
        sync();
      }, { rootMargin: '-' + h + 'px 0px 1000000px 0px' });
      io.observe(anchor);
    }
    if ('IntersectionObserver' in window) watch();
    else on(window, 'scroll', ML.raf(function () { past = anchor.getBoundingClientRect().bottom <= (head ? head.offsetHeight : 0); sync(); }), { passive: true });
    on(window, 'resize', ML.raf(function () { if (io) watch(); lift(); }));
    on(bar, 'focusout', function (e) { if (!bar.contains(e.relatedTarget)) setTimeout(sync, 0); });
    // the widget mounts on idle and takes its trigger out while its panel is open: re-measure when either happens
    var mo = 'MutationObserver' in window ? new MutationObserver(function () {
      var r = $('[data-accessibility-widget]');
      if (r && r !== widget) { widget = r; mo.observe(r, { childList: true }); }
      lift();
    }) : null;
    if (mo) mo.observe(d.body, { childList: true });
    on(x, 'click', function () {
      closed = true;
      try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* no storage: closed for this page view */ }
      if (io) { io.disconnect(); io = null; }
      if (bar.contains(d.activeElement)) {
        var m = $('main');
        if (m) {
          if (!m.hasAttribute('tabindex')) { m.setAttribute('tabindex', '-1'); m.setAttribute('data-ml-dock-focus', ''); }
          try { m.focus({ preventScroll: true }); } catch (e) { m.focus(); }
        }
        if (bar.contains(d.activeElement)) d.activeElement.blur();
      }
      sync();
    });
  }

  // ------------------------------------------------------------------------------------- tap targets
  // On touch screens a link or button smaller than 44 x 44 px gets an invisible ::after that brings its hit area to
  // 44 px, only where that larger area would not reach a neighbouring control (the footer's dense city list keeps
  // its own size) and only on single-line elements whose pseudo-elements are free. Nothing visible changes.
  function tapTargets() {
    var mq = window.matchMedia && matchMedia('(pointer: coarse)');
    if (!mq) return;
    var SEL = 'a[href],button,[role="button"],[role="link"],summary';
    var applied = [];
    function reset() {
      applied.forEach(function (e) { e.classList.remove('ml-hit', 'ml-hit-rel'); ['--ml-ht', '--ml-hb', '--ml-hl', '--ml-hr'].forEach(function (k) { e.style.removeProperty(k); }); });
      applied = [];
    }
    // the sticky header sits on its own layer (its page position depends on the scroll): header controls only
    // constrain header controls, page controls only page controls
    function related(a, b) { return a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e) || a.hdr !== b.hdr; }
    // how far `it` may grow toward each side: up to the nearest control there, less what that control still needs
    // on this side when it has to grow too
    function room(items, it, axis, lo, hi) {
      var before = Infinity, after = Infinity;
      items.forEach(function (o) {
        if (related(o, it)) return;
        if (axis === 'y' ? (o.r <= lo || o.l >= hi) : (o.b <= lo || o.t >= hi)) return;
        // a neighbour that still has to grow keeps what it needs on our side (at most half the gap)
        var need = !o.done ? (axis === 'y' ? o.ny : o.nx) : 0;
        var take = function (gap) { return need > 0.5 ? gap - Math.min(gap / 2, Math.ceil(need / 2)) - 0.5 : gap - 1; };
        var gapB = axis === 'y' ? it.t - o.b : it.l - o.r, gapA = axis === 'y' ? o.t - it.b : o.l - it.r;
        if (gapB >= 0) before = Math.min(before, take(gapB));
        else if (gapA >= 0) after = Math.min(after, take(gapA));
      });
      return [Math.max(0, before), Math.max(0, after)];
    }
    function split(need, a, b) { var x = Math.min(a, Math.max(need / 2, need - b)); return [x, Math.min(b, need - x)]; }
    function run() {
      reset();
      if (!mq.matches) return;
      var sx = window.scrollX, sy = window.scrollY;
      var items = $$(SEL).filter(function (e) {
        if (e.closest('[data-accessibility-widget],[data-ml-portal],.ml-sms,.ml-dock')) return false;
        var r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
      }).map(function (e) {
        var r = e.getBoundingClientRect();
        var lines = Array.prototype.filter.call(e.getClientRects(), function (q) { return q.width > 1 && q.height > 1; });
        return { e: e, hdr: !!e.closest('body > header'), l: r.left + sx, t: r.top + sy, r: r.right + sx, b: r.bottom + sy, nx: Math.max(0, 44 - r.width), ny: Math.max(0, 44 - r.height), multi: lines.some(function (q) { return Math.abs(q.top - lines[0].top) > 2; }), done: false };
      });
      items.forEach(function (it) {
        var skip = (it.nx <= 0.5 && it.ny <= 0.5) || it.multi || getComputedStyle(it.e, '::after').content !== 'none' || getComputedStyle(it.e, '::before').content !== 'none' || getComputedStyle(it.e).overflow !== 'visible';
        if (skip) { it.done = true; return; }
        var v = room(items, it, 'y', it.l - it.nx / 2, it.r + it.nx / 2), ud = split(it.ny, v[0], v[1]);
        var h = room(items, it, 'x', it.t - ud[0], it.b + ud[1]), lr = split(it.nx, h[0], h[1]);
        it.t -= ud[0]; it.b += ud[1]; it.l -= lr[0]; it.r += lr[1]; it.done = true;
        if (ud[0] + ud[1] + lr[0] + lr[1] < 0.5) return;
        it.e.classList.add('ml-hit');
        if (getComputedStyle(it.e).position === 'static') it.e.classList.add('ml-hit-rel');
        it.e.style.setProperty('--ml-ht', ud[0].toFixed(1) + 'px');
        it.e.style.setProperty('--ml-hb', ud[1].toFixed(1) + 'px');
        it.e.style.setProperty('--ml-hl', lr[0].toFixed(1) + 'px');
        it.e.style.setProperty('--ml-hr', lr[1].toFixed(1) + 'px');
        applied.push(it.e);
      });
    }
    var t = null;
    var soon = function () { clearTimeout(t); t = setTimeout(run, 250); };
    run();
    on(window, 'resize', soon);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(soon);
    if ('ResizeObserver' in window) new ResizeObserver(soon).observe(d.body);
    if (mq.addEventListener) mq.addEventListener('change', soon); else if (mq.addListener) mq.addListener(soon);
  }

  // ------------------------------------------------------------------------------------- boot
  ML.guard('fx:reveal', reveal);
  ML.guard('fx:header', header);
  ML.guard('fx:hero', heroFx);
  ML.guard('fx:hero-video', heroVideoButton);
  ML.guard('fx:ticker', ticker);
  ML.guard('fx:reviews', reviewsCarousel);
  ML.guard('fx:deals', deals);
  ML.guard('fx:categories', categories);
  ML.guard('fx:strains', strains);
  ML.guard('fx:brands', brands);
  ML.guard('fx:how', howItWorks);
  ML.guard('fx:app', appSection);
  ML.guard('fx:cities', cities);
  ML.guard('fx:contact', contact);
  ML.guard('fx:sms', smsClearance);
  ML.guard('fx:dock', dock);
  ML.guard('fx:tap-targets', tapTargets);
  html.classList.add('ml-fx-ready');
})();

/*! site.js: MedLeaf Delivery static preview.
 * Vanilla stand-ins for what the live Next.js app builds in the browser, so the static page behaves like the
 * live one: the age gate, the mobile menu, the Cities popover, the waitlist modal, the floating SMS button,
 * the hero CTA's magnetic pull, today's deal for the visitor's Pacific weekday and the "orders today" count.
 * Markup: <template id="ml-tpl-*"> captured from the live site (src/templates). Behaviour: the live bundles
 * (audit/live/chunks). No dependencies; nothing is fetched. Enhancements live in enhance.js. */
(function () {
  'use strict';
  var d = document, html = d.documentElement;
  var ML = window.ML = window.ML || {};
  ML.errors = [];

  // ---------------------------------------------------------------------------------------------- helpers
  var $ = ML.$ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = ML.$$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var on = ML.on = function (el, ev, fn, o) { if (el) el.addEventListener(ev, fn, o || false); };
  // reduced motion = the OS setting, or the accessibility widget's "Stop Animations" (it adds a style block to
  // <head> that sets animation/transition: none on everything but the widget). Either way html.ml-rm is set and
  // 'ml:rm' fires; with Stop Animations html.ml-still also removes the plain fades the layer keeps for the OS case.
  var mqRM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var still = false;
  function widgetStopped() {
    return Array.prototype.some.call(d.head ? d.head.querySelectorAll('style') : [], function (s) {
      var t = s.textContent || '';
      return t.indexOf('[data-accessibility-widget]') >= 0 && /animation:\s*none\s*!important/.test(t) && /transition:\s*none\s*!important/.test(t);
    });
  }
  function syncRM() {
    still = widgetStopped();
    var rm = !!mqRM.matches || still, was = html.classList.contains('ml-rm');
    html.classList.toggle('ml-still', still);
    html.classList.toggle('ml-rm', rm);
    if (rm !== was) d.dispatchEvent(new CustomEvent('ml:rm', { detail: { reduced: rm } }));
  }
  if (mqRM.addEventListener) mqRM.addEventListener('change', syncRM); else if (mqRM.addListener) mqRM.addListener(syncRM);
  if ('MutationObserver' in window && d.head) new MutationObserver(syncRM).observe(d.head, { childList: true, subtree: true, characterData: true });
  syncRM();
  ML.reduced = function () { return !!mqRM.matches || still; };
  ML.finePointer = function () { return !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches); };
  ML.tpl = function (id) { var t = d.getElementById(id); var n = t && t.content && t.content.firstElementChild; return n ? n.cloneNode(true) : null; };
  ML.store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  ML.raf = function (fn) { var queued = false; return function () { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; fn(); }); }; };
  ML.guard = function (name, fn) { try { fn(); } catch (e) { ML.errors.push(name + ': ' + (e && e.message)); if (window.console) console.error('[medleaf] ' + name, e); } };

  // Pacific time: the site's day, deals and hours all run on America/Los_Angeles
  var PTF = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  ML.pt = function (date) {
    var p = {};
    PTF.formatToParts(date || new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { weekday: String(p.weekday).toLowerCase(), y: +p.year, mo: +p.month, d: +p.day, h: (+p.hour) % 24, m: +p.minute, s: +p.second };
  };
  function ptOffset(date) { var p = ML.pt(date); return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.m, p.s) - Math.floor(date.getTime() / 1000) * 1000; }
  // the absolute time of a Pacific wall-clock moment (DST-safe: offset taken at that moment)
  ML.ptInstant = function (y, mo, day, h, mi, s) {
    var wall = Date.UTC(y, mo - 1, day, h || 0, mi || 0, s || 0);
    var guess = wall - ptOffset(new Date(wall));
    return wall - ptOffset(new Date(guess));
  };
  ML.ptEndOfDay = function (now) { var p = ML.pt(now || new Date()); return ML.ptInstant(p.y, p.mo, p.d + 1, 0, 0, 0); };

  // ---------------------------------------------------------------------------------------------- modal layer
  // One stack for every modal (age gate, mobile menu, waitlist). Everything outside the open modal is made
  // inert (focus and screen readers stay inside), the page stops scrolling, Escape and the overlay close it
  // (unless it is not dismissable), and focus returns to whatever opened it.
  var locks = 0, savedPad = '';
  function lockScroll() {
    if (locks++) return;
    var sbw = window.innerWidth - html.clientWidth;
    savedPad = d.body.style.paddingRight;
    html.classList.add('ml-scroll-lock');
    if (sbw > 0) d.body.style.paddingRight = sbw + 'px';
  }
  function unlockScroll() { if (--locks > 0) return; locks = 0; html.classList.remove('ml-scroll-lock'); d.body.style.paddingRight = savedPad; }
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  ML.tabbables = function (root) {
    return $$(FOCUSABLE, root).filter(function (el) {
      if (el.closest('[hidden],[inert]')) return false;
      return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    });
  };
  var modals = [];
  ML.modals = modals;
  ML.modal = function (root, o) {
    o = o || {};
    var opener = o.opener || d.activeElement;
    d.body.appendChild(root);
    var inerted = [];
    Array.prototype.forEach.call(d.body.children, function (c) {
      if (c === root || c.tagName === 'SCRIPT' || c.tagName === 'TEMPLATE' || c.inert) return;
      c.inert = true; inerted.push(c);
    });
    lockScroll();
    var dialog = o.dialog || $('[role="dialog"]', root) || root;
    var closed = false;
    function onKey(e) {
      if (modals[modals.length - 1] !== api) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (o.dismissable !== false) close('escape'); return; }
      if (e.key !== 'Tab') return;
      var t = ML.tabbables(dialog);
      if (!t.length) { e.preventDefault(); return; }
      var first = t[0], last = t[t.length - 1], a = d.activeElement;
      if (e.shiftKey && (a === first || !dialog.contains(a))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !dialog.contains(a))) { e.preventDefault(); first.focus(); }
    }
    d.addEventListener('keydown', onKey, true);
    var overlay = o.overlay || $('[data-ml-overlay]', root);
    if (overlay && o.dismissable !== false) on(overlay, 'click', function () { close('overlay'); });
    $$('[data-ml-close]', root).forEach(function (b) { on(b, 'click', function () { close('button'); }); });
    function close(reason) {
      if (closed) return;
      closed = true;
      d.removeEventListener('keydown', onKey, true);
      modals.splice(modals.indexOf(api), 1);
      // the live markup's own exit animations (tailwindcss-animate, data-[state=closed]:animate-out)
      $$('[data-state]', root).forEach(function (n) { n.setAttribute('data-state', 'closed'); });
      root.classList.remove('ml-open');
      inerted.forEach(function (c) { c.inert = false; });
      unlockScroll();
      var gone = function () { if (root.parentNode) root.parentNode.removeChild(root); };
      if (ML.reduced()) gone(); else setTimeout(gone, o.exitMs || 200);
      if (o.onClose) o.onClose(reason);
      if (opener && opener.focus && d.contains(opener) && o.returnFocus !== false) { try { opener.focus({ preventScroll: true }); } catch (e) { opener.focus(); } }
      d.dispatchEvent(new CustomEvent('ml:modal', { detail: { open: modals.length > 0 } }));
    }
    var api = { root: root, dialog: dialog, close: close };
    modals.push(api);
    root.getBoundingClientRect();
    root.classList.add('ml-open');
    var first = o.initial || ML.tabbables(dialog)[0] || dialog;
    if (first === dialog && !dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
    try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
    d.dispatchEvent(new CustomEvent('ml:modal', { detail: { open: true } }));
    return api;
  };

  // ---------------------------------------------------------------------------------------------- age gate
  // Live: shown until the visitor confirms; not dismissable (no Escape, no overlay, no close button);
  // "Exit" leaves for google.com; the choice is kept in localStorage "medleaf-ui".
  var AGE_KEY = 'medleaf-ui';
  var ageOkNow = false; // also true for this visit when storage is unavailable (private mode)
  ML.ageOk = function () { if (ageOkNow) return true; var st = ML.store.get(AGE_KEY); return !!(st && st.state && st.state.ageVerified); };
  function ageGate() {
    if (ML.ageOk()) return;
    var root = ML.tpl('ml-tpl-age-gate');
    if (!root) return;
    var yes = $('[data-ml-age-yes]', root), exit = $('[data-ml-age-exit]', root);
    var api = ML.modal(root, { dismissable: false, initial: yes, exitMs: 200 });
    on(yes, 'click', function () {
      ageOkNow = true;
      ML.store.set(AGE_KEY, { state: { ageVerified: true, showAgeGate: false }, version: 0 });
      api.close('verified');
      d.dispatchEvent(new CustomEvent('ml:age', { detail: { verified: true } }));
    });
    on(exit, 'click', function () { window.location.href = 'https://www.google.com'; });
  }

  // ---------------------------------------------------------------------------------------------- hero video
  // Live (EnhancedHero, audit/live/chunks/13c8_kuu6i3zu.js): the background video exists in the browser only, never
  // with reduced motion or while the age gate shows. An IntersectionObserver (rootMargin 50px) on the hero mounts it
  // 300 ms after the hero is in view; it starts at opacity 0 and on canplay fades in (.8 s) while the photo's wrapper
  // fades out (.7 s); loadeddata starts play(), and a refused play() or a load error leaves the photo.
  // The markup is <template data-ml-hero-video> right after the photo (the build writes it from the live bundle).
  // Here it also waits for the page's load event, so it never competes with the hero photo (the LCP) for bandwidth,
  // and after the 300 ms for an idle moment (requestIdleCallback, at most 2 s), so its setup never delays a tap;
  // reduced motion includes the accessibility widget's Stop Animations (ML.reduced), and either removes it again.
  // Out of view it pauses (no decoding or compositing while the visitor is further down; nobody can see it) and plays
  // again when the hero is back, unless the visitor paused it. A video that fails (a load error, or a play() the browser
  // refuses) is removed (the photo stays) and not retried this visit. enhance.js adds the pause button.
  function heroVideo() {
    var tpl = $('template[data-ml-hero-video]');
    if (!tpl || !tpl.content || !tpl.content.firstElementChild || !('IntersectionObserver' in window)) return;
    var hero = tpl.closest('section'), photo = tpl.previousElementSibling;
    if (!hero || !photo) return;
    var vid = null, timer = 0, idle = 0, inView = false, dead = false, loaded = d.readyState === 'complete';
    var showPhoto = function (yes) { photo.classList.toggle('opacity-100', yes); photo.classList.toggle('opacity-0', !yes); };
    function schedule() {
      timer = setTimeout(function () {
        timer = 0;
        if (window.requestIdleCallback) idle = requestIdleCallback(function () { idle = 0; mount(); }, { timeout: 2000 });
        else mount();
      }, 300);
    }
    function cancel() {
      if (timer) { clearTimeout(timer); timer = 0; }
      if (idle) { cancelIdleCallback(idle); idle = 0; }
    }
    // a play() interrupted by pause() (AbortError) is not a failure; a refused one (e.g. power saving) is
    function play(v) { var p = v.play(); if (p && p.catch) p.catch(function (e) { if (!(e && e.name === 'AbortError') && vid === v) { dead = true; unmount(); } }); }
    function mount() {
      if (vid || dead || ML.reduced() || !ML.ageOk()) return;
      // importNode, not cloneNode: WebKit never starts loading a video cloned inside the template's inert document
      var v = vid = d.importNode(tpl.content.firstElementChild, true);
      v.muted = true; v.defaultMuted = true;
      if (ML.heroVideoPaused) { v.autoplay = false; v.removeAttribute('autoplay'); }
      var fail = function () { if (vid !== v) return; dead = true; unmount(); };
      // ML.heroVideo + 'ml:herovideo' announce the video once it shows (enhance.js shows its pause button then);
      // a video paused earlier this visit loads nothing until Play, so it is announced at once
      var shown = function () { if (ML.heroVideo === v) return; ML.heroVideo = v; d.dispatchEvent(new CustomEvent('ml:herovideo', { detail: { video: v } })); };
      on(v, 'canplay', function () { if (vid !== v) return; showPhoto(false); v.style.opacity = '1'; shown(); });
      on(v, 'loadeddata', function () { if (vid !== v || ML.heroVideoPaused || !inView) return; play(v); });
      on(v, 'playing', function () { if (vid === v && !inView) v.pause(); }); // autoplay can start it after the hero left the view
      on(v, 'error', fail, true); // a failing <source> fires 'error' on itself, caught here on the way down
      tpl.parentNode.insertBefore(v, tpl.nextSibling);
      if (ML.heroVideoPaused) shown();
    }
    function unmount() {
      cancel();
      if (!vid) return;
      var v = vid;
      vid = null;
      if (ML.heroVideo === v) ML.heroVideo = null;
      try { v.pause(); } catch (e) { /* never started */ }
      while (v.firstChild) v.removeChild(v.firstChild);
      try { v.load(); } catch (e) { /* aborts the download */ }
      if (v.parentNode) v.parentNode.removeChild(v);
      showPhoto(true);
      d.dispatchEvent(new CustomEvent('ml:herovideo', { detail: { video: null } }));
    }
    function sync() {
      if (ML.reduced() || !ML.ageOk()) { unmount(); return; }
      if (!vid && !timer && !idle && !dead && inView && loaded) schedule();
      if (!vid) return;
      if (!inView) { if (!vid.paused) vid.pause(); } else if (vid.paused && !ML.heroVideoPaused && vid.readyState >= 2) play(vid);
    }
    new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; sync(); }, { rootMargin: '50px' }).observe(hero);
    on(d, 'ml:rm', sync);
    on(d, 'ml:age', sync);
    if (!loaded) on(window, 'load', function () { loaded = true; sync(); });
  }

  // ---------------------------------------------------------------------------------------------- mobile menu
  // Live: Radix Sheet from the right; every link in it closes it (SheetClose); "/#app" stays on the page.
  function mobileMenu() {
    var btn = $('header button[aria-label="Open menu"]');
    if (!btn) return;
    var api = null;
    btn.setAttribute('aria-controls', 'ml-mobile-menu');
    on(btn, 'click', function () {
      if (api) return;
      var root = ML.tpl('ml-tpl-mobile-sheet');
      if (!root) return;
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('data-state', 'open');
      api = ML.modal(root, {
        opener: btn, exitMs: 300,
        onClose: function () { api = null; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('data-state', 'closed'); }
      });
      $$('a[href]', root).forEach(function (a) {
        on(a, 'click', function (e) {
          var u = new URL(a.href, location.href);
          if (u.origin === location.origin && u.pathname === location.pathname && u.hash) {
            e.preventDefault();
            if (api) api.close('nav');
            var t = d.getElementById(decodeURIComponent(u.hash.slice(1)));
            if (t) setTimeout(function () { t.scrollIntoView({ behavior: ML.reduced() ? 'auto' : 'smooth', block: 'start' }); }, 10);
          } else if (api) { api.close('nav'); }
        });
      });
    });
    if (window.matchMedia) {
      var mq = matchMedia('(min-width: 1024px)');
      var fit = function (e) { if (e.matches && api) api.close('resize'); };
      if (mq.addEventListener) mq.addEventListener('change', fit); else if (mq.addListener) mq.addListener(fit);
    }
  }

  // ---------------------------------------------------------------------------------------------- Cities popover
  // Live: Radix Popover, non-modal; opens on hover (closes 120 ms after the pointer leaves) and on click;
  // anchored to the trigger, align start, 12 px below; Escape or a press outside closes it.
  function citiesPopover() {
    var btn = $$('header nav button').filter(function (b) { return /Cities/.test(b.textContent); })[0];
    if (!btn) return;
    var root = null, timer = null, chevron = $('svg', btn);
    btn.setAttribute('aria-controls', 'ml-cities-popover');
    function place() {
      if (!root) return;
      var r = btn.getBoundingClientRect(), pop = $('[data-ml-popper]', root), w = pop.offsetWidth;
      var left = Math.max(16, Math.min(r.left, html.clientWidth - w - 16));
      // left/top rather than a transform: the accessibility widget's Stop Animations sets transform: none on everything
      pop.style.left = Math.round(left) + 'px';
      pop.style.top = Math.round(r.bottom + 12) + 'px';
    }
    function clear() { if (timer) { clearTimeout(timer); timer = null; } }
    function onDoc(e) { if (root && !root.contains(e.target) && !btn.contains(e.target)) close(); }
    function onKey(e) { if (e.key === 'Escape' && root) { e.preventDefault(); close(); btn.focus(); } }
    var onMove = ML.raf(place);
    function open(byKeyboard) {
      clear();
      if (root) return;
      root = ML.tpl('ml-tpl-cities-popover');
      if (!root) return;
      d.body.appendChild(root);
      place();
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('data-state', 'open');
      if (chevron) chevron.classList.add('rotate-180');
      var content = $('[role="dialog"]', root);
      on(content, 'mouseenter', clear);
      on(content, 'mouseleave', closeSoon);
      on(content, 'focusout', function (e) { if (root && e.relatedTarget && !root.contains(e.relatedTarget) && e.relatedTarget !== btn) close(); });
      d.addEventListener('pointerdown', onDoc, true);
      d.addEventListener('keydown', onKey, true);
      window.addEventListener('resize', onMove);
      window.addEventListener('scroll', onMove, { passive: true });
      // the live keeps focus on the trigger; a keyboard user is taken into the list instead (enhancement)
      if (byKeyboard) { var first = $('a[href]', content); if (first) first.focus(); }
    }
    function close() {
      clear();
      if (!root) return;
      var r = root;
      root = null;
      $$('[data-state]', r).forEach(function (n) { n.setAttribute('data-state', 'closed'); });
      setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, ML.reduced() ? 0 : 150);
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('data-state', 'closed');
      if (chevron) chevron.classList.remove('rotate-180');
      d.removeEventListener('pointerdown', onDoc, true);
      d.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove);
    }
    function closeSoon() { clear(); timer = setTimeout(close, 120); }
    on(btn, 'mouseenter', function () { open(false); });
    on(btn, 'mouseleave', closeSoon);
    on(btn, 'click', function (e) { if (root && e.detail !== 0) { close(); return; } if (root) { close(); return; } open(e.detail === 0); });
    ML.closeCities = close;
  }

  // ---------------------------------------------------------------------------------------------- waitlist modal
  // Live: opened from a Coming Soon city (preselected) or the footer. Fields, endpoint and payload as the live
  // form (POST /api/join-waitlist, JSON {turnstileToken, firstName, lastName, email, phone, location}).
  // The live form needs a Cloudflare Turnstile token from the live domain; this preview carries no third-party
  // script, so off that domain a valid form is NOT sent and says so.
  var WL = { success: "Thank you! We'll notify you when we launch in your area.", tooMany: 'Too many attempts. Please wait a minute and try again.', failed: 'Failed to submit', preview: 'Preview only: not sent' };
  ML.openWaitlist = function (opener, place) {
    var root = ML.tpl('ml-tpl-waitlist');
    if (!root) return null;
    var api = ML.modal(root, { opener: opener, exitMs: 200 });
    var form = $('[data-ml-waitlist-form]', root), sel = $('[data-ml-location]', root);
    var err = $('[data-ml-form-error]', root), ok = $('[data-ml-form-success]', root);
    if (place && sel) $$('option', sel).forEach(function (op) { if (op.value && op.value.toLowerCase() === String(place).toLowerCase()) sel.value = op.value; });
    on(form, 'submit', function (e) {
      e.preventDefault();
      err.hidden = true;
      if (!form.reportValidity()) return;
      var live = /(^|\.)medleafdelivery\.com$/.test(location.hostname);
      var tokenEl = form.querySelector('[name="cf-turnstile-response"]');
      if (!live || !tokenEl || !tokenEl.value) { err.textContent = WL.preview; err.hidden = false; return; }
      var data = { turnstileToken: tokenEl.value };
      ['firstName', 'lastName', 'email', 'phone', 'location'].forEach(function (k) { data[k] = form.elements[k] ? form.elements[k].value.trim() : ''; });
      var submit = $('button[type="submit"]', form);
      submit.disabled = true;
      fetch(form.getAttribute('action'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) {
          if (r.status === 429) throw new Error(WL.tooMany);
          if (!r.ok) throw new Error(WL.failed);
          form.hidden = true; ok.hidden = false;
        })
        .catch(function (x) { err.textContent = x.message || WL.failed; err.hidden = false; })
        .then(function () { submit.disabled = false; });
    });
    return api;
  };
  function waitlist() {
    $$('button').forEach(function (b) {
      var h3 = $('h3', b);
      if (h3 && /Join the waitlist/i.test(b.textContent)) {
        b.setAttribute('aria-haspopup', 'dialog');
        on(b, 'click', function () { ML.openWaitlist(b, h3.textContent.trim()); });
      }
    });
    $$('footer button').forEach(function (b) {
      if (/Join Waitlist/i.test(b.textContent)) { b.setAttribute('aria-haspopup', 'dialog'); on(b, 'click', function () { ML.openWaitlist(b, null); }); }
    });
  }

  // ---------------------------------------------------------------------------------------------- floating SMS button
  // Live: appears once the page is scrolled past 50 px (spring in from the right), bobs while near the top
  // (scrollY <= 100), grows on hover and dips on press.
  function smsButton() {
    var el = ML.tpl('ml-tpl-sms-button');
    if (!el) return;
    el.classList.add('ml-sms');
    var a = $('a', el);
    d.body.appendChild(el);
    var shown = null;
    var update = function () {
      var y = window.scrollY || html.scrollTop;
      var show = y > 50;
      if (show !== shown) {
        shown = show;
        el.classList.toggle('ml-sms-in', show);
        if (show) { a.removeAttribute('tabindex'); a.removeAttribute('aria-hidden'); } else { a.setAttribute('tabindex', '-1'); a.setAttribute('aria-hidden', 'true'); }
      }
      el.classList.toggle('ml-sms-bob', y <= 100);
    };
    on(window, 'scroll', ML.raf(update), { passive: true });
    update();
    ML.sms = el;
  }

  // ---------------------------------------------------------------------------------------------- hero CTA magnet
  // Live (framer-motion): within 100 px of the button centre the button is pulled toward the pointer by
  // (pointer - centre) x (100 - distance)/100 x 0.25, on a spring (stiffness 150, damping 15).
  function heroMagnet() {
    var cta = $('a[aria-label="Shop everyday cannabis deals"]');
    if (!cta || !ML.finePointer()) return;
    var wrap = cta.parentElement, hero = cta.closest('section') || d.body;
    var tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0, running = false, last = 0;
    function step(t) {
      var dt = Math.min(0.032, last ? (t - last) / 1000 : 1 / 60);
      last = t;
      var ax = -150 * (x - tx) - 15 * vx, ay = -150 * (y - ty) - 15 * vy;
      vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
      if (Math.abs(x - tx) + Math.abs(y - ty) + Math.abs(vx) + Math.abs(vy) < 0.02) { x = tx; y = ty; vx = vy = 0; running = false; last = 0; }
      wrap.style.transform = (x || y) ? 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)' : 'none';
      if (running) requestAnimationFrame(step);
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(step); } }
    on(hero, 'pointermove', function (e) {
      if (ML.reduced()) return;
      var r = cta.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2 - x), dy = e.clientY - (r.top + r.height / 2 - y), dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 100) { var f = (100 - dist) / 100 * 0.25; tx = dx * f; ty = dy * f; } else { tx = 0; ty = 0; }
      kick();
    }, { passive: true });
    on(hero, 'pointerleave', function () { tx = 0; ty = 0; kick(); });
  }

  // ---------------------------------------------------------------------------------------------- today's deal
  // Live: the "Today's Deal" card shows the deal for the visitor's weekday in Pacific time. The build rendered
  // its own day; the other six are <template data-ml-deal> copies of the same card filled from the site's data.
  // If the visitor's Pacific day differs (or the day turns while the page is open), the card is swapped.
  function todaysDeal() {
    var region = $('[role="region"][aria-label="Today\'s featured deal"]');
    if (!region) return;
    // the build's own day becomes a template too, copied now, before enhance.js decorates the card, so every
    // swap starts from the plain card (the six other days are <template data-ml-deal> siblings after the region)
    var first = $('[data-ml-deal-card]', region), built = region.getAttribute('data-ml-today');
    if (first && built && !$('template[data-ml-deal="' + built + '"]')) {
      var keep = d.createElement('template');
      keep.setAttribute('data-ml-deal', built);
      keep.content.appendChild(first.cloneNode(true));
      region.parentNode.insertBefore(keep, region.nextSibling);
    }
    function swap() {
      var day = ML.pt().weekday, cur = region.getAttribute('data-ml-today');
      if (day !== cur) {
        var t = $('template[data-ml-deal="' + day + '"]'), card = $('[data-ml-deal-card]', region);
        if (t && card && t.content.firstElementChild) {
          var next = t.content.firstElementChild.cloneNode(true);
          region.replaceChild(next, card);
          region.setAttribute('data-ml-today', day);
          d.dispatchEvent(new CustomEvent('ml:dealchange', { detail: { day: day, card: next } }));
        }
      }
      setTimeout(swap, Math.max(1000, ML.ptEndOfDay() - Date.now() + 1000));
    }
    swap();
  }

  // ---------------------------------------------------------------------------------------------- orders today
  // Live (bundle 13c8_kuu6i3zu.js, K()): a curve over the Pacific day, 0 before 8:00 and 500 from 21:30;
  // it counts up from 0 over 2 s on load and re-checks every minute (1 s count). The number the build wrote
  // into the HTML stays when the curve says 0 (before 8:00 PT), so the page never shows 0.
  ML.ordersAt = function (date) {
    var p = ML.pt(date), t = 60 * p.h + p.m;
    if (t < 480) return 0;
    if (t >= 1290) return 500;
    var e = (t - 480) / 810;
    return Math.max(0, Math.min(500, Math.floor(500 * (e < 0.5 ? 2 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2))));
  };
  function orders() {
    var el = $('[data-ml-orders]');
    if (!el) return;
    var shown = parseInt(el.textContent, 10) || 0;
    function countTo(n, ms, from) {
      if (!n || n === shown && from === undefined) return;
      // reserve the final width first so nothing beside the number moves while it counts
      el.style.display = 'inline-block';
      el.style.textAlign = 'right';
      var wasW = el.getBoundingClientRect().width;
      el.textContent = String(n);
      el.style.minWidth = Math.max(wasW, el.getBoundingClientRect().width) + 'px';
      if (ML.reduced()) { shown = n; return; }
      var a = from === undefined ? shown : from, t0 = 0;
      el.textContent = String(Math.max(1, a));
      function tick(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / ms), ease = 1 - Math.pow(1 - k, 3);
        el.textContent = String(Math.max(1, Math.round(a + (n - a) * ease)));
        if (k < 1) requestAnimationFrame(tick); else { shown = n; el.textContent = String(n); }
      }
      requestAnimationFrame(tick);
    }
    countTo(ML.ordersAt(new Date()), 2000, 0);
    setInterval(function () { var n = ML.ordersAt(new Date()); if (n && n !== shown) countTo(n, 1000); }, 60000);
  }

  // ---------------------------------------------------------------------------------------------- boot
  function boot() {
    ML.guard('today-deal', todaysDeal);
    ML.guard('orders', orders);
    ML.guard('mobile-menu', mobileMenu);
    ML.guard('cities-popover', citiesPopover);
    ML.guard('waitlist', waitlist);
    ML.guard('sms-button', smsButton);
    ML.guard('hero-magnet', heroMagnet);
    ML.guard('age-gate', ageGate);
    ML.guard('hero-video', heroVideo);
    html.classList.add('ml-site-ready');
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})();

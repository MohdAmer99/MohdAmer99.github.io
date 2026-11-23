/* Mohamed Amer · Portfolio behaviour (site.js)
   Shared by the home page and the project pages. Vanilla JS, no dependencies.
   - header state on scroll and the red reading-progress hairline (the left rail of the project pages, the spine of
     the home sidebar: whichever .rail__fill the page has)
   - old home anchors (#solutions, #work, #paperless, #numbers, #vr-training, #lectures, #store-management) redirected
   - active link in the desktop nav (for in-page #anchors only)
   - home: the sidebar section nav and the phone tab bar follow the reading position (scroll-spy)
   - phone menu (Escape, link click, the MA brand, a hash change and resize close it; the page behind is made inert)
   - reveal on scroll, only when motion is allowed and the GSAP motion layer (motion.js) is absent
     (content is never hidden otherwise)
   - touch screens: a home project thumbnail ([data-colour]) shows in colour while it crosses the middle of the screen
   - slot videos: muted, playing only while on screen, with Pause/Play and Sound on/off (one audible video at a time)
   - the "Access Restricted" dialog for confidential projects ([data-confidential] buttons; the page behind does not scroll)
   - current year in the footer ([data-year]) */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var mm = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; };
  var reduce = mm('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  d.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* old home anchors (before the 23 Nov 2026 restructure) still land somewhere sensible: the former Solutions and
     Selected work sections go to the Projects index; three former solutions now have their own pages. Home page only
     (it has #projects), and only when the old anchor no longer exists on the page. */
  var OLD = { solutions: '#projects', work: '#projects', paperless: '#projects', numbers: '#impact',
    'vr-training': 'vr-training/', lectures: 'lectures/', 'store-management': 'store-management/' };
  var oldAnchor = function () {
    var id = decodeURIComponent((location.hash || '').slice(1)), to = OLD[id];
    if (!to || d.getElementById(id) || !d.getElementById('projects')) return;
    if (to.charAt(0) !== '#') { location.replace(to); return; }
    try { history.replaceState(null, '', to); } catch (e) {}
    var t = d.getElementById(to.slice(1));
    if (t) t.scrollIntoView({ block: 'start' });
  };
  oldAnchor();
  window.addEventListener('hashchange', oldAnchor);

  /* header state + rail progress */
  var header = d.querySelector('.site-header'), fill = d.querySelector('.rail__fill'), ticking = false;
  function onScroll() {
    ticking = false;
    var sy = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', sy > 24);
    if (fill) {
      var max = root.scrollHeight - window.innerHeight;
      fill.style.transform = 'scaleY(' + (max > 0 ? Math.min(1, sy / max) : 0) + ')';
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* active nav link (in-page anchors only) */
  if (hasIO) {
    var links = {};
    d.querySelectorAll('.nav a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      if (id && d.getElementById(id)) links[id] = a;
    });
    var ids = Object.keys(links);
    if (ids.length) {
      var clear = function () { ids.forEach(function (k) { links[k].removeAttribute('aria-current'); }); };
      var navIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          clear();
          if (links[e.target.id]) links[e.target.id].setAttribute('aria-current', 'location');
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      ids.forEach(function (id) { navIO.observe(d.getElementById(id)); });
      d.querySelectorAll('[data-nav-clear]').forEach(function (el) { navIO.observe(el); });
    }
  }

  /* home: the sidebar section nav (desktop) and the bottom tab bar (phones and tablets) mark the section being read:
     the last section whose top has passed 30% of the screen (the last one at the very end of the page). A nav
     without a link for that section (the tab bar has no Impact) keeps the section before it. Before the first section
     reaches that line (phones: the name and intro block) About, the first section, is already marked. */
  var spyNavs = Array.prototype.slice.call(d.querySelectorAll('.side-nav, .tabbar'));
  if (spyNavs.length) {
    var spySecs = [];
    spyNavs.forEach(function (nav) {
      nav.querySelectorAll('a[href^="#"]').forEach(function (a) {
        var s = d.getElementById(a.getAttribute('href').slice(1));
        if (s && spySecs.indexOf(s) < 0) spySecs.push(s);
      });
    });
    spySecs.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
    var spyCur, spyBusy = false;                 /* undefined: nothing marked yet (or a resize): always repaint */
    var spy = function () {
      spyBusy = false;
      if (!spySecs.length) return;
      var vh = window.innerHeight || root.clientHeight, line = vh * 0.3, cur = spySecs[0]; /* the first section (About) is lit from the very top */
      spySecs.forEach(function (s) { if (s.getBoundingClientRect().top <= line) cur = s; });
      if ((window.scrollY || 0) + vh >= root.scrollHeight - 4) cur = spySecs[spySecs.length - 1];
      if (cur === spyCur) return;
      spyCur = cur;
      var at = cur ? spySecs.indexOf(cur) : -1;
      spyNavs.forEach(function (nav) {
        var pick = null;
        for (var i = at; i >= 0 && !pick; i--) pick = nav.querySelector('a[href="#' + spySecs[i].id + '"]');
        nav.querySelectorAll('a[href^="#"]').forEach(function (a) {
          var on = a === pick;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
        });
      });
    };
    window.addEventListener('scroll', function () { if (!spyBusy) { spyBusy = true; requestAnimationFrame(spy); } }, { passive: true });
    window.addEventListener('resize', function () { spyCur = undefined; spy(); });
    spy();
  }

  /* phone menu */
  var btn = d.querySelector('.menu-btn'), menu = d.getElementById('menu');
  if (btn && menu) {
    var label = btn.querySelector('.menu-btn__label');
    var behind = [d.querySelector('main'), d.querySelector('.site-footer'), d.querySelector('.skip')];
    var setInert = function (on) { behind.forEach(function (el) { if (!el) return; if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }); };
    var openMenu = function () {
      menu.hidden = false;
      requestAnimationFrame(function () { menu.classList.add('is-open'); });
      btn.setAttribute('aria-expanded', 'true');
      if (label) label.textContent = 'Close';
      root.classList.add('menu-open'); setInert(true);
      var first = menu.querySelector('a'); if (first) first.focus({ preventScroll: true });
    };
    var closeMenu = function (focusBtn) {
      if (btn.getAttribute('aria-expanded') !== 'true') return;
      menu.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (label) label.textContent = 'Menu';
      root.classList.remove('menu-open'); setInert(false);
      setTimeout(function () { if (!menu.classList.contains('is-open')) menu.hidden = true; }, reduce ? 0 : 360);
      if (focusBtn) btn.focus();
    };
    btn.addEventListener('click', function () { if (btn.getAttribute('aria-expanded') === 'true') closeMenu(true); else openMenu(); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(false); });
    /* the header stays above the open menu: tapping "MA" (#top on the home page) must close it too */
    var brand = d.querySelector('.site-header .brand');
    if (brand) brand.addEventListener('click', function () { closeMenu(false); });
    window.addEventListener('hashchange', function () { closeMenu(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
    var wide = mm('(min-width: 960px)');
    var onWide = function (e) { if (e.matches) closeMenu(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
  }

  /* reveal on scroll (motion allowed only). When the motion layer is loaded (GSAP + ScrollTrigger), motion.js owns
     [data-reveal] instead, so no element is animated twice; if it is not, this simple reveal runs as before. */
  if (!reduce && hasIO && !(window.gsap && window.ScrollTrigger)) {
    root.classList.add('reveal-on');
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    d.querySelectorAll('[data-reveal]').forEach(function (el) { rio.observe(el); });
  }

  /* touch screens: greyscale at rest, colour while the card crosses the middle of the screen */
  if (hasIO && mm('(hover: none)').matches) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('is-colour', e.isIntersecting); });
    }, { rootMargin: '-42% 0px -42% 0px' });
    d.querySelectorAll('[data-colour]').forEach(function (m) { cio.observe(m); });
  }

  /* videos in the media slots: muted, playing only while on screen. Every video has music and two controls in its
     corner (.vctl): Pause/Play ([data-play] = the video's id) and Sound on/off ([data-sound]). The button text names
     the action, so it carries the state (no aria-pressed); aria-describedby ties each button to its figure caption.
     - Motion allowed: a video plays by itself while in view, unless the visitor paused it (it then stays paused) or
       the browser asks to save data. Reduced motion: nothing plays by itself; Play starts it (WCAG 2.2.2 either way).
     - Nothing plays while a dialog or the phone menu covers the page (html.is-locked / .menu-open): on a case study
       the film waits for the Disclaimer to close, so it is not downloaded behind it.
     - data-start="s": the first play starts at that second, on content rather than on a blank title frame.
     - Only one video is ever audible: unmuting one mutes all the others; Sound on also plays it from the start. */
  var vids = Array.prototype.slice.call(d.querySelectorAll('video[data-inview]'));
  var ctl = function (v, a) { return v.id ? d.querySelector('[' + a + '="' + v.id + '"]') : null; };
  var covered = function () { return root.classList.contains('is-locked') || root.classList.contains('menu-open'); };
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var sync = function (v) {
    var s = ctl(v, 'data-sound'), p = ctl(v, 'data-play'), t;
    if (s) { s.classList.toggle('is-on', !v.muted); t = s.querySelector('.snd__t'); if (t) t.textContent = v.muted ? 'Sound on' : 'Sound off'; }
    if (p) { p.classList.toggle('is-paused', !v.__want); t = p.querySelector('.snd__t'); if (t) t.textContent = v.__want ? 'Pause' : 'Play'; }
  };
  var start = function (v) {
    if (v.dataset.start && !v.__s) { v.__s = 1; try { v.currentTime = parseFloat(v.dataset.start) || 0; } catch (e) {} }
    var pr = v.play();
    /* a browser that blocks autoplay: the control falls back to Play (an interrupted play() is not a refusal) */
    if (pr && pr.catch) pr.catch(function (err) { if (err && err.name === 'NotAllowedError') { v.__want = false; sync(v); } });
  };
  var run = function (v) {
    if (v.__vis && v.__want && !covered()) start(v);
    else if (!v.paused) v.pause();
  };
  vids.forEach(function (v) {
    v.muted = true;
    v.__want = !reduce && !saveData;
    v.addEventListener('volumechange', function () {
      if (!v.muted) vids.forEach(function (o) { if (o !== v && !o.muted) o.muted = true; });
      sync(v);
    });
    if (!hasIO) {                    /* very old browsers: native controls instead */
      v.controls = true;
      ['data-play', 'data-sound'].forEach(function (a) { var b = ctl(v, a); if (b) b.hidden = true; });
      return;
    }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { v.__vis = e.isIntersecting; run(v); });
    }, { threshold: 0.2 }).observe(v);
    sync(v);
  });
  if (vids.length && hasIO && window.MutationObserver) {
    var wasCovered = covered();
    new MutationObserver(function () {
      var c = covered(); if (c === wasCovered) return;
      wasCovered = c; vids.forEach(run);
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  d.querySelectorAll('[data-play]').forEach(function (b) {
    var v = d.getElementById(b.getAttribute('data-play'));
    if (!v) return;
    b.addEventListener('click', function () {
      v.__want = !v.__want;
      if (v.__want) start(v); else v.pause();
      sync(v);
    });
  });
  d.querySelectorAll('[data-sound]').forEach(function (b) {
    var v = d.getElementById(b.getAttribute('data-sound'));
    if (!v) return;
    b.addEventListener('click', function () {
      var on = v.muted;
      if (on) vids.forEach(function (o) { if (o !== v) o.muted = true; });
      v.muted = !on;
      if (on) { v.__want = true; v.__s = 1; try { v.currentTime = 0; } catch (e) {} start(v); }
      sync(v);
    });
  });

  /* confidential projects: the Access Restricted dialog */
  var dlg = d.getElementById('restricted');
  if (dlg) {
    var lastBtn = null;
    var closeBtn = dlg.querySelector('[data-close]');
    var openDlg = function () {
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      root.classList.add('is-locked');
      if (closeBtn) closeBtn.focus();
    };
    var closeDlg = function () {
      if (typeof dlg.close === 'function') dlg.close();
      else { dlg.removeAttribute('open'); root.classList.remove('is-locked'); if (lastBtn) lastBtn.focus(); }
    };
    d.querySelectorAll('[data-confidential]').forEach(function (b) {
      b.addEventListener('click', function () { lastBtn = b; openDlg(); });
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(); });   /* backdrop */
    if (closeBtn) closeBtn.addEventListener('click', closeDlg);
    dlg.addEventListener('close', function () { root.classList.remove('is-locked'); if (lastBtn) lastBtn.focus(); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && dlg.hasAttribute('open') && typeof dlg.showModal !== 'function') closeDlg();
    });
  }
})();

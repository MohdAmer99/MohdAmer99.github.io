/* Mohamed Amer · Project-page behaviour (project.js)
   Loaded after site.js by the six project pages (/vr-training/, /project-1/, /store-management/, /project-2/,
   /lectures/, /project-3/) and by /404.html. Vanilla JS, no dependencies.
   - the fixed bar (.cs-bar): a hairline under it once the page has scrolled, and the red reading-progress hairline
     along its lower edge (it follows the scroll; it is a position marker, not an animation)
   - the Disclaimer dialog opens on the first visit to each page that has one (the three pages with demonstration or
     simulated data: /project-1/ to /project-3/) in a browser session
     (native <dialog>: focus moves to "I Understand"; Escape or a tap on the backdrop closes it; the page
     behind is inert and does not scroll while it is open). Once closed, focus goes to the page title,
     so the next Tab continues into the case study. The inline .cs-note keeps the disclaimer on the page.
   - image protection: no context menu or dragging on the screenshots, no Save / View source shortcuts
     (the CSS adds user-select: none, a shield over each image, and a print notice instead of the page) */
(function () {
  'use strict';
  var d = document, root = d.documentElement, w = window;

  /* the fixed bar */
  var bar = d.querySelector('.cs-bar');
  if (bar) {
    var prog = bar.querySelector('.cs-bar__progress'), ticking = false;
    var paint = function () {
      ticking = false;
      var sy = w.scrollY || w.pageYOffset || 0, max = root.scrollHeight - w.innerHeight;
      bar.classList.toggle('is-scrolled', sy > 8);
      if (prog) prog.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, sy / max)) : 0) + ')';
    };
    var ask = function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
    w.addEventListener('scroll', ask, { passive: true });
    w.addEventListener('resize', ask);
    w.addEventListener('load', ask);
    paint();
  }

  /* disclaimer on arrival */
  var dlg = d.getElementById('disclaimer');
  var key = 'ma-disclaimer:' + location.pathname;
  var seen = false;
  try { seen = w.sessionStorage.getItem(key) === '1'; } catch (e) {}
  if (dlg && !seen) {
    var ok = dlg.querySelector('[data-close]');
    var toTitle = function () {
      var t = d.getElementById('cs-title');
      if (!t) return;
      if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
      try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
    };
    var unlock = function () {
      root.classList.remove('is-locked');
      try { w.sessionStorage.setItem(key, '1'); } catch (e) {}
    };
    if (typeof dlg.showModal === 'function') {
      dlg.addEventListener('close', function () { unlock(); toTitle(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   /* backdrop */
      try { dlg.showModal(); root.classList.add('is-locked'); if (ok) ok.focus(); } catch (e) { unlock(); }
    } else {
      /* very old browsers: show it as a fixed panel and close it by button or Escape */
      var main = d.querySelector('main');
      var shut = function () {
        dlg.removeAttribute('open'); dlg.classList.remove('modal--fallback'); unlock();
        if (main) main.removeAttribute('aria-hidden');
      };
      dlg.setAttribute('open', ''); dlg.classList.add('modal--fallback'); root.classList.add('is-locked');
      if (main) main.setAttribute('aria-hidden', 'true');
      if (ok) { ok.addEventListener('click', function (e) { e.preventDefault(); shut(); }); ok.focus(); }
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dlg.hasAttribute('open')) shut(); });
    }
  }

  /* image protection */
  var guarded = function (t) { return t && t.closest && t.closest('img, .shot__frame, [data-protect]'); };
  d.addEventListener('contextmenu', function (e) { if (guarded(e.target)) e.preventDefault(); });
  d.addEventListener('dragstart', function (e) { if (e.target && e.target.tagName === 'IMG') e.preventDefault(); });
  d.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S' || e.key === 'u' || e.key === 'U')) e.preventDefault();
  });
})();

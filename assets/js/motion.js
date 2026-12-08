/* Mohamed Amer · Motion layer (motion.js)
   GSAP 3.15 with ScrollTrigger and SplitText, and Lenis 1.3 for smooth wheel scrolling, all vendored in assets/vendor/
   (GSAP under GreenSock's standard no-charge licence, Lenis under MIT). Loaded last, with defer, by every page.
   Owner's rule: calm, smooth, professional, subtle. Nothing bounces, nothing loops, nothing runs for its own sake.

   - prefers-reduced-motion: reduce → nothing here runs: no Lenis, no animation, every element is shown as it is.
   - Failsafe: a missing script, an error or a slow network never hides content. The <head> gate (.mo-wait) clears
     itself after 1.5 s, and any error here shows everything at once.
   - Lenis only for a fine pointer (mouse, trackpad); phones and tablets keep native scrolling. Lenis stops while
     the phone menu or a dialog is open; in-page links glide to their section and land under the fixed header
     (scroll-padding-top in site.css); the keyboard and the skip link keep the browser's own jump.
   - It owns [data-reveal] while it runs (site.js stands down when GSAP is loaded), so nothing is animated twice.
   - Every SplitText split is reverted when its animation ends: the markup, line breaks and accessible text return
     exactly to what the HTML says, and every number ends on its original text (4+, 100K+, 85% …).

   Moments
   1 Home sidebar (the first screen): "Mohamed Amer" rises letter by letter from a mask and the red dot lands last;
     the roles, the hook (the red bar draws, the strike draws through "adapt to", "/design" settles in), the CV
     button, the section nav (its hairlines draw) and the icons come in after it; the 2 x 2 stats roll in.
     On a case study: the hero comes in; on a first visit it waits, complete, behind the Disclaimer.
   2 Display headlines (.display, .cs-title): lines rise from a mask once; the red underscore bar draws in.
   3 The footer's ghost name drifts slowly with the scroll (project pages, desktop only).
   4 Case-study key figures of 10 and over count up once, all in the same 1.2 s.
     The home numbers (the sidebar stats and the impact panel, [data-odo]) roll in like an odometer, digit by digit,
     the red + or % lands after them and their hairlines draw in, again every time a number comes back on screen
     after being fully off it (numbers()).
   5 Media frames wipe up inside their crop marks; screenshots move a little with the scroll (desktop only).
   6 Everything else marked [data-reveal] fades up once; lists (the home projects too) come in item by item. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, w = window;
  var ungate = function () { root.classList.remove('mo-wait'); };
  var media = function (q) { return !!(w.matchMedia && w.matchMedia(q).matches); };
  if (media('(prefers-reduced-motion: reduce)') || !w.gsap || !w.ScrollTrigger) { ungate(); return; }

  var gsap = w.gsap, ST = w.ScrollTrigger, Split = w.SplitText || null;
  var EASE = 'expo.out', CLEAR = 'opacity,transform,clipPath,color';
  /* the first screen stays as it is when the gate timed out, or when a case study opens with its Disclaimer
     (project.js has opened it already): the hero is complete behind the notice, never half built, and the intro
     plays on the later visits of the session */
  var held = !!d.querySelector('dialog#disclaimer[open]');
  var late = root.classList.contains('mo-late') || held;
  if (held) ungate();
  var splits = [], inView = [], lenis = null;

  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var list = function (x) { if (!x) return []; if (x.nodeType) return [x]; return Array.prototype.filter.call(x, Boolean); };
  var extend = function (a, b) { for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) a[k] = b[k]; return a; };
  var px = function (el, f) { return f * parseFloat(w.getComputedStyle(el).fontSize); };
  /* every element animated here is marked, so a failure (or a printout) can show it as it is */
  var mark = function (x) { var a = list(x); a.forEach(function (el) { el.classList.add('mo-a'); }); return a; };

  /* ---------- failsafe: show everything as it is ---------- */
  function unsplit(s) { var i = splits.indexOf(s); if (i > -1) splits.splice(i, 1); try { s.revert(); } catch (e) {} }
  function showAll() {
    try { ST.getAll().forEach(function (t) { t.kill(); }); } catch (e) {}
    odoReset();
    splits.slice().forEach(unsplit);
    $$('.mo-a, .mo-h').forEach(function (el) {
      try { gsap.killTweensOf(el); } catch (e) {}
      if (el.__moText) { try { gsap.killTweensOf(el.__moText[2]); } catch (e) {} el.__moText[0].nodeValue = el.__moText[1]; el.__moText = null; }
      if (el.__moAria) { el.removeAttribute('aria-label'); el.__moAria = false; }
      el.classList.remove('mo-h', 'is-split', 'is-rising', 'is-counting');
    });
    try { gsap.set($$('.mo-a'), { clearProps: CLEAR }); } catch (e) {}
    ungate();
  }

  /* ---------- building blocks ---------- */
  /* fade up (from below, to where the layout puts it) */
  function rise(targets, tl, at, vars) {
    var a = mark(targets); if (!a.length) return;
    tl.from(a, extend({ opacity: 0, y: 18, duration: 1.1, ease: EASE, stagger: 0.08, clearProps: CLEAR }, vars || {}), at);
  }

  /* a number counts up from 0 once and always ends on its original text. Single digits are not counted (they simply
     fade in with their block). Every count takes the same calm 1.2 s, so a row of numbers moves as one gesture.
     Tabular figures only while counting (.is-counting), so nothing beside it moves; at rest the numerals keep their
     own proportional widths, tight against their labels. */
  function count(el, tl, at, min) {
    if (!el) return;
    var node = null;
    for (var n = el.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3 && /\d/.test(n.nodeValue)) { node = n; break; } }
    if (!node) return;
    var text = node.nodeValue, m = /^(\s*)(\d+)(.*)$/.exec(text);
    if (!m) return;
    var end = parseInt(m[2], 10);
    if (end < Math.max(10, min || 0)) return;
    var o = { v: 0 };
    mark(el);
    el.__moText = [node, text, o];
    el.classList.add('is-counting');
    node.nodeValue = m[1] + '0' + m[3];
    tl.to(o, { v: end, duration: 1.2, ease: 'power2.out',
      onUpdate: function () { node.nodeValue = m[1] + Math.round(o.v) + m[3]; },
      onComplete: function () { node.nodeValue = text; el.__moText = null; el.classList.remove('is-counting'); } }, at);
  }

  /* a display headline: its lines rise from a mask, the red underscore bar draws in, then the split is reverted.
     The bar is the heading's ::before; while the lines are split it is drawn by a span at the start of line 1 with the
     same computed size, so line 1 keeps exactly its width. */
  function riseLines(el, tl, at) {
    if (!el) return;
    mark(el);
    if (!Split) { tl.fromTo(el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1, ease: EASE, clearProps: CLEAR }, at); return; }
    var pre = w.getComputedStyle(el, '::before');
    var bar = pre && pre.content && pre.content !== 'none' && pre.display !== 'none' && parseFloat(pre.width) > 0
      ? { width: pre.width, height: pre.height, marginRight: pre.marginRight, backgroundColor: pre.backgroundColor } : null;
    var s = Split.create(el, { type: 'lines', tag: 'span', linesClass: 'sl', mask: 'lines', aria: 'auto' });
    splits.push(s);
    el.classList.add('is-split');
    var us = null;
    if (bar && s.lines[0]) {
      us = d.createElement('span'); us.className = 'us-live'; us.setAttribute('aria-hidden', 'true');
      for (var k in bar) us.style[k] = bar[k];
      s.lines[0].insertBefore(us, s.lines[0].firstChild);
    }
    /* power3.out, not expo.out: no long tail in which a line lingers low with its descenders under the mask */
    tl.set(el, { opacity: 1 }, at)
      .from(s.lines, { yPercent: 140, duration: 1.2, stagger: 0.1, ease: 'power3.out' }, at);
    if (us) tl.from(us, { scaleX: 0, transformOrigin: '0% 50%', duration: 0.9, ease: 'power3.inOut' }, at + 0.3);
    tl.call(function () { unsplit(s); el.classList.remove('is-split'); gsap.set(el, { clearProps: 'opacity' }); },
      null, at + 1.25 + 0.1 * Math.max(0, s.lines.length - 1));
  }

  /* a media frame wipes up from the bottom inside its crop marks; it starts opening at once (power3.out), so the
     crop marks never stand empty like a frame still loading */
  function wipe(frame, tl, at) {
    if (!frame) return;
    mark(frame);
    tl.fromTo(frame, { clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.0, ease: 'power3.out', clearProps: 'clipPath' }, at);
  }

  /* ---------- reveals on scroll ---------- */
  function kind(el) {
    if (el.matches('.display, .cs-title')) return 'lines';
    if (el.matches('figure.media, figure.shot')) return 'figure';
    if (el.matches('.ba')) return 'ba';
    if ($('.display', el)) return 'head';
    if (el.matches('.rows, .facts, .chips, .pl, .creds, .ct__btns')) return 'list';
    return 'fade';
  }
  function hide(el) {
    el.__moKind = kind(el);
    el.classList.add('mo-h'); mark(el);
    gsap.set(el, el.__moKind === 'fade' ? { opacity: 0, y: 24 } : { opacity: 0 });
  }
  function finish(el) {            /* passed by a jump, or reached by the keyboard: show it now, without animation */
    if (el.__moDone) return; el.__moDone = true;
    el.classList.remove('mo-h'); gsap.set(el, { clearProps: CLEAR });
  }
  /* keyboard focus never lands on something hidden or half faded: Tab can bring a link to the bottom edge of the
     screen, below the reveal line, where no scroll would ever reveal it (its later trigger then finds it done), and a
     reveal that is still running jumps to its end */
  d.addEventListener('focusin', function (e) {
    var h = e.target && e.target.closest ? e.target.closest('.mo-h') : null;
    if (!h) return;
    if (h.__moTl) { try { h.__moTl.progress(1); } catch (err) { showAll(); } }
    else finish(h);
  }, true);
  function play(el, delay) {
    if (el.__moDone) return; el.__moDone = true;
    el.__moAt = gsap.ticker.time + (delay || 0);         /* when it starts (the impact numbers wait for their title) */
    try {
      var tl = el.__moTl = gsap.timeline({ delay: delay || 0, defaults: { ease: EASE },
        onComplete: function () { el.__moTl = null; el.classList.remove('mo-h'); gsap.set(el, { clearProps: CLEAR }); } });
      var k = el.__moKind || kind(el);
      if (k === 'fade') tl.to(el, { opacity: 1, y: 0, duration: 1.1 }, 0);
      else if (k === 'lines') riseLines(el, tl, 0);
      else if (k === 'figure') {
        tl.to(el, { opacity: 1, duration: 0.7, ease: 'power2.out' }, 0);
        wipe($('.media__frame, .shot__frame', el), tl, 0);
        rise($('figcaption', el), tl, 0.45, { y: 12 });
      } else if (k === 'ba') {
        tl.set(el, { opacity: 1 }, 0);
        rise($$('.ba__head', el), tl, 0, { y: 16, stagger: 0.12 });
        rise($$('.ba__list li', el), tl, 0.15, { y: 12, duration: 0.9, stagger: 0.04 });
        var strike = $('.ba__strike', el);
        if (strike) { mark(strike); tl.fromTo(strike, { '--strike': 0 }, { '--strike': 1, duration: 0.8, ease: 'power2.inOut' }, 0.5); }
      } else if (k === 'head') {
        tl.set(el, { opacity: 1 }, 0);
        var after = 0;
        list(el.children).forEach(function (c) {
          if (c.matches('.display')) { riseLines(c, tl, 0.06); after = 0.32; }
          else { rise(c, tl, after, { y: 14 }); if (after) after += 0.1; }
        });
      } else {                       /* list */
        tl.set(el, { opacity: 1 }, 0);
        rise(el.children, tl, 0, { y: 14, duration: 0.9, stagger: 0.07 });
      }
    } catch (e) { showAll(); }
  }
  /* elements that arrive in the same frame come in one after another; any that a fast jump has already carried off
     the screen are simply shown, so what is on screen never waits behind them */
  var queue = [], queued = 0;
  function enqueue(el) {
    if (el.__moDone || queue.indexOf(el) > -1) return;
    queue.push(el);
    if (!queued) queued = requestAnimationFrame(function () {
      queued = 0;
      var vh = w.innerHeight || root.clientHeight, i = 0;
      queue.splice(0).forEach(function (e) {
        var r = e.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) play(e, Math.min(0.4, 0.1 * i++)); else finish(e);
      });
    });
  }
  function watch(el) {
    if (el.__moWatched) return; el.__moWatched = true;
    var r = el.getBoundingClientRect(), vh = w.innerHeight || root.clientHeight;
    if (r.bottom <= 0 || (!r.width && !r.height)) return;   /* above the screen, or not displayed: left as it is */
    if (late && r.top < vh) return;                        /* already seen without motion: left as it is */
    hide(el);
    /* anything already on the first screen, even a sliver at its bottom edge, comes in with the intro */
    if (r.top < vh - 1) { inView.push(el); return; }
    ST.create({ trigger: el, start: 'top 88%',
      onEnter: function (t) { t.kill(); enqueue(el); },
      onEnterBack: function (t) { t.kill(); enqueue(el); },
      onLeave: function (t) { t.kill(); finish(el); } });
  }

  /* ---------- intros (the first screen of each page) ---------- */
  function homeIntro(tl) {
    var side = $('.side'); if (!side) return false;
    var name = $('.side__name', side), l1 = name && $('.l1', name), l2 = name && $('.l2', name);
    if (Split && l1 && l2) {
      name.setAttribute('aria-label', name.textContent.replace(/\s+/g, ' ').trim()); name.__moAria = true;
      var a = Split.create(l1, { type: 'chars', tag: 'span', charsClass: 'sc', aria: 'none' });
      var b = Split.create(l2, { type: 'chars', tag: 'span', charsClass: 'sc', aria: 'none' });
      splits.push(a, b);
      name.classList.add('is-rising'); mark(name);
      tl.from(a.chars, { yPercent: 120, duration: 1.2, stagger: 0.035 }, 0.1)
        .from(b.chars, { yPercent: 120, duration: 1.2, stagger: 0.035 }, 0.26);
      var dot = $('.dot', name);       /* the red dot lands last */
      if (dot) tl.from(mark(dot), { y: function () { return -px(name, 0.5); }, opacity: 0, duration: 1, ease: 'power3.out' }, 0.9);
      tl.call(function () {
        unsplit(a); unsplit(b); name.classList.remove('is-rising');
        name.removeAttribute('aria-label'); name.__moAria = false;
      }, null, 2.0);
    } else rise(name, tl, 0.1, { y: 24, duration: 1.2 });

    rise($('.side__roles', side), tl, 0.45, { y: 12 });
    var hook = $('.hook', side);
    if (hook) {
      /* the strike is drawn while the line is still fading in (it is complete before the line passes ~40%), so the
         sentence is never read as "Nurses adapt to the system." "/design" settles in after the strike */
      rise(hook, tl, 0.55, { y: 14, duration: 1.0, ease: 'power2.out' });
      var us = $('.hook__us', hook), st = $('s', hook), rep = $('.hook__rep', hook);
      if (us) tl.from(mark(us), { scaleX: 0, transformOrigin: '0% 50%', duration: 0.6, ease: 'power3.inOut', clearProps: 'transform' }, 0.6);
      if (st) { mark(st); tl.fromTo(st, { '--strike': 0 }, { '--strike': 1, duration: 0.3, ease: 'power2.out' }, 0.5); }
      if (rep) rise(rep, tl, 0.95, { y: function () { return px(hook, 0.24); }, duration: 0.9 });
    }
    /* the CV button and the nav hairlines have CSS transform transitions (hover); while the intro moves them they are
       limited to colour, so the CSS does not trail the tween and nothing settles out of step. Restored after it. */
    var cv = $('.side__cv', side);
    if (cv) { cv.style.transition = 'background-color .3s, color .3s'; tl.call(function () { cv.style.transition = ''; }, null, 2.2); }
    rise(cv, tl, 0.8, { y: 12 });
    /* the portrait: the red slash draws up, the figure rises out of the stats hairline, the square lands */
    var fig = $('.side__fig', side);
    if (fig) {
      var sl = $('.side__slash', fig), sq = $('.side__sq', fig), pic = $('picture', fig), tag = $('.side__tag', fig);
      if (sl) tl.from(mark(sl), { scaleY: 0, duration: 1.1, ease: 'power3.inOut', clearProps: 'scale' }, 0.55);
      if (pic) tl.from(mark(pic), { yPercent: 18, opacity: 0, duration: 1.4, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.75);
      if (sq) tl.from(mark(sq), { scale: 0, duration: 0.6, ease: 'back.out(2)', clearProps: 'scale' }, 1.3);
      if (tag) rise(tag, tl, 1.2, { y: 10 });
    }
    /* the section nav: items come in one by one and their hairlines draw (desktop; on phones the nav is not shown) */
    var nav = $('.side-nav', side);
    if (nav && nav.getClientRects().length) {
      var lines = $$('.side-nav__line', nav);
      lines.forEach(function (l) { l.style.transition = 'background-color .45s'; });
      tl.call(function () { lines.forEach(function (l) { l.style.transition = ''; }); }, null, 2.3);
      rise($$('li', nav), tl, 0.9, { y: 8, duration: 0.9, stagger: 0.05 });
      tl.from(mark(lines), { scaleX: 0, transformOrigin: '0% 50%', duration: 1.0, ease: 'power3.out', stagger: 0.05, clearProps: 'transform' }, 0.95);
    }
    rise($('.side__social', side), tl, 1.25, { y: 8 });
    return true;
  }
  function caseIntro(tl) {
    var hero = $('.cs-hero'); if (!hero) return false;
    rise($('.cs-top', hero), tl, 0, { y: 10 });
    rise($('.cs-kicker', hero), tl, 0.08, { y: 12 });
    riseLines($('.cs-title', hero), tl, 0.14);
    var main = $('.cs-intro__main', hero);
    rise(main ? main.children : null, tl, 0.45, { y: 14 });
    var facts = $$('.cs-facts > div', hero);
    rise(facts, tl, 0.55, { y: 14 });
    facts.forEach(function (f, i) { count($('dt', f), tl, 0.55 + i * 0.08, 10); });
    return true;
  }
  function notFoundIntro(tl) {
    var nf = $('.nf'); if (!nf) return false;
    rise($('.eyebrow', nf), tl, 0, { y: 10 });
    var code = $('.nf__code', nf);
    if (code && Split) {
      var s = Split.create(code, { type: 'chars', tag: 'span', charsClass: 'sc', aria: 'none' });
      splits.push(s);
      code.classList.add('is-rising'); mark(code);
      tl.from(s.chars, { yPercent: 120, duration: 1.2, stagger: 0.06 }, 0.08);
      var dot = $('i', code);
      if (dot) tl.from(mark(dot), { y: function () { return -px(code, 0.45); }, opacity: 0, duration: 1, ease: 'power3.out' }, 0.75);
      tl.call(function () { unsplit(s); code.classList.remove('is-rising'); }, null, 1.8);
    } else rise(code, tl, 0.08, { y: 24 });
    riseLines($('.nf__title', nf), tl, 0.3);
    rise([$('.nf__sub', nf), $('.nf__cta', nf)], tl, 0.6, { y: 14, stagger: 0.1 });
    var links = $('.nf__links', nf);
    if (links) {
      rise($('.nf__label', links), tl, 0.55, { y: 10 });
      rise($$('.linklist a', links), tl, 0.65, { y: 12, duration: 0.9, stagger: 0.06 });
    }
    return true;
  }

  /* ---------- the home numbers (sidebar stats, impact panel): they roll in like an odometer ----------
     Every digit has its own column and slides up to its value: the leading digit turns once (1, 2 … to its value),
     every other digit runs one full turn first, so the columns further right spin a little faster and land a little
     later. Then the red + or % drops into place with a small settle, and the figure's hairlines draw in. The figures
     of a row roll one after another (0.09 s apart).
     It replays every time a figure comes back on screen, scrolling down or up, but only after it has been fully off
     the screen (it is reset there, unseen), so a number never restarts while it is being read.
     The rolling digits are an aria-hidden layer laid over the number's own text. The text stays where it is, only
     transparent, so it keeps the layout (nothing beside it moves, the widths are never touched) and it is all a
     screen reader reads: the final value. Each column starts exactly where its final glyph is drawn, and when the roll
     ends the layer is removed: the number is again exactly the text in the HTML. Calm: no overshoot, no bounce, no
     loop; nothing runs while the numbers sit still. Reduced motion: none of this runs (they are plain text). */
  var odoGroups = [];
  function odoUnmount(fig) {
    var o = fig.__odoL; fig.__odoL = null;
    if (o && o.layer.parentNode) o.layer.parentNode.removeChild(o.layer);
  }
  function odoMount(fig) {
    odoUnmount(fig);
    /* pitch: the height of a column's window and the distance from one digit to the next on its reel (1em: a digit
       plus a narrow gap, like a counter). The window is centred on the glyph's own box with line-height = pitch, so
       the baseline is exactly the text's. */
    var box = fig.getBoundingClientRect(), fs = px(fig, 1), pad = Math.round(fs * 0.3), pitch = fs, digits = 0;
    var layer = d.createElement('span'); layer.className = 'odo'; layer.setAttribute('aria-hidden', 'true');
    var cols = [];
    /* a column sits on one glyph's final box, widened by pad on both sides so a wider digit rolling past is never cut */
    var column = function (rc, cls) {
      var c = d.createElement('span'); c.className = cls;
      c.style.left = (rc.left - box.left - pad) + 'px'; c.style.top = (rc.top - box.top + (rc.height - pitch) / 2) + 'px';
      c.style.width = (rc.width + 2 * pad) + 'px'; c.style.height = pitch + 'px'; c.style.paddingLeft = pad + 'px';
      layer.appendChild(c); return c;
    };
    list(fig.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        for (var k = 0; k < n.nodeValue.length; k++) {
          var ch = n.nodeValue.charAt(k); if (!ch.trim()) continue;
          var rg = d.createRange(); rg.setStart(n, k); rg.setEnd(n, k + 1);
          var rc = rg.getBoundingClientRect(); if (!rc.width) continue;
          var cells = [''], q, isDigit = /\d/.test(ch);
          if (isDigit) {
            var v = +ch;
            if (!digits) for (q = v ? 1 : 0; q <= v; q++) cells.push(q);
            else { for (q = 0; q < 10; q++) cells.push(q); for (q = 0; q <= v; q++) cells.push(q); }
            digits++;
          } else cells.push(ch);                                   /* the K of 100K rises once, with the last digit */
          var col = column(rc, 'odo__col'), reel = d.createElement('span');
          reel.className = 'odo__reel';
          cells.forEach(function (x) {
            var s = d.createElement('span'); s.textContent = x === '' ? ' ' : String(x);
            s.style.height = s.style.lineHeight = pitch + 'px'; reel.appendChild(s);
          });
          col.appendChild(reel);
          cols.push({ reel: reel, steps: cells.length - 1, h: pitch, digit: isDigit, n: isDigit ? digits - 1 : -1, rc: rc, col: col });
        }
      } else if (n.nodeType === 1) {                              /* the red + or % */
        var rs = n.getBoundingClientRect(); if (!rs.width) return;
        var sign = column(rs, 'odo__col odo__sign');
        var g = d.createElement('span'); g.textContent = n.textContent;
        g.style.height = g.style.lineHeight = pitch + 'px'; sign.appendChild(g);
        cols.push({ sign: g, col: sign });
      }
    });
    fig.appendChild(layer);
    /* calibrate once: the browser rounds line metrics, so measure where the first reel's last digit really lands and
       move every column by the difference (usually 0 or a pixel), so the hand-over to the plain text is seamless */
    var c0 = cols[0];
    if (c0 && c0.reel) {
      c0.reel.style.transform = 'translateY(' + (-c0.steps * c0.h) + 'px)';
      var last = c0.reel.lastChild.firstChild, rg2 = d.createRange(); rg2.setStart(last, 0); rg2.setEnd(last, 1);
      var at = rg2.getBoundingClientRect(), dx = c0.rc.left - at.left, dy = c0.rc.top - at.top;
      c0.reel.style.transform = '';
      if ((dx || dy) && Math.abs(dx) < fs / 4 && Math.abs(dy) < fs / 4) cols.forEach(function (c) {
        c.col.style.left = (parseFloat(c.col.style.left) + dx) + 'px'; c.col.style.top = (parseFloat(c.col.style.top) + dy) + 'px';
      });
    }
    return (fig.__odoL = { layer: layer, cols: cols, fs: fs });
  }
  function odoReset() {                       /* failsafe: every number back to its plain text, every line drawn */
    odoGroups.forEach(function (g) {
      g.items.forEach(function (li) {
        var s = li.__odoS; if (s && s.tl) { try { s.tl.kill(); } catch (e) {} s.tl = null; }
        var n = $('.odo-n', li); if (n) { odoUnmount(n); n.classList.remove('odo-on'); }
        li.style.removeProperty('--hx'); li.style.removeProperty('--hy');
      });
      g.grid.style.removeProperty('--ht');
    });
  }
  /* every [data-odo] list is a group: its items hold one number (.odo-n) and the texts that come in with its first
     roll ([data-odo-t]); data-odo="lines" also draws each item's hairlines (--hx, --hy), and every group draws its
     top rule (--ht) with its first item */
  function numbers(base) { $$('[data-odo]').forEach(function (grid) { odoGroup(grid, base); }); }
  function odoGroup(grid, base) {
    var items = list(grid.children).filter(function (li) { return $('.odo-n', li); });
    if (!items.length) return;
    var lines = grid.getAttribute('data-odo') === 'lines';
    odoGroups.push({ grid: grid, items: items });
    var first = items[0];
    var texts = function (li) { return $$('[data-odo-t]', li); };
    var onScreen = function (el) {
      var r = el.getBoundingClientRect(), vh = w.innerHeight || root.clientHeight;
      return r.bottom > 0 && r.top < vh && (r.width > 0 || r.height > 0);
    };

    /* off screen: back to the start (the digits below their windows, the sign and the lines not there yet). A number
       that is on screen is never reset: the desktop sidebar is sticky, so its scroll positions say "gone" while it
       is still in view. */
    function arm(li, now) {
      var s = li.__odoS; if (s.armed) return;
      if (!now && onScreen(li)) return;
      if (s.tl) { s.tl.kill(); s.tl = null; }
      var n = $('.odo-n', li); odoUnmount(n); n.classList.add('odo-on');
      if (lines) gsap.set(li, { '--hx': 0, '--hy': 0 });
      if (li === first) gsap.set(grid, { '--ht': 0 });
      if (s.seen) gsap.set(texts(li), { clearProps: 'opacity,transform' });
      else gsap.set(mark(texts(li)), { opacity: 0, y: 10 });          /* the labels come in once, with the first roll */
      s.armed = true;
    }
    function done(li) {
      var s = li.__odoS; s.tl = null;
      var n = $('.odo-n', li); odoUnmount(n); n.classList.remove('odo-on');
      li.style.removeProperty('--hx'); li.style.removeProperty('--hy');
      if (li === first) grid.style.removeProperty('--ht');
    }
    function roll(li, delay) {
      var s = li.__odoS; if (!s.armed) return;
      s.armed = false;
      try {
        var o = odoMount($('.odo-n', li));
        var tl = s.tl = gsap.timeline({ delay: delay || 0, onComplete: function () { done(li); } });
        var end = 0;
        o.cols.forEach(function (c) {                             /* the digits: right-hand columns a touch later */
          if (!c.digit) return;
          var at = 0.05 * c.n, dur = 1.25 + 0.12 * c.n;
          tl.fromTo(c.reel, { y: 0 }, { y: -c.steps * c.h, duration: dur, ease: 'power4.out', force3D: true }, at);
          end = Math.max(end, at + dur);
        });
        o.cols.forEach(function (c) {
          if (c.sign) tl.fromTo(c.sign, { opacity: 0, y: -0.32 * o.fs }, { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out' }, Math.max(0.3, end - 0.6));
          else if (!c.digit) tl.fromTo(c.reel, { y: 0 }, { y: -c.steps * c.h, duration: 0.8, ease: 'power3.out' }, Math.max(0, end - 0.95));
        });
        if (lines) tl.to(li, { '--hx': 1, duration: 1.1, ease: 'power3.inOut' }, 0)
          .to(li, { '--hy': 1, duration: 0.9, ease: 'power3.inOut' }, 0.15);
        if (li === first) tl.to(grid, { '--ht': 1, duration: 1.4, ease: 'power3.inOut' }, 0);
        if (!s.seen) { s.seen = true; tl.to(texts(li), { opacity: 1, y: 0, duration: 1.0, ease: EASE, stagger: 0.07, clearProps: 'opacity,transform' }, 0.3); }
      } catch (e) { showAll(); }
    }
    /* the first roll waits for the section's display line ("The work, in numbers."): it starts once that line has
       begun to rise (0.3 s after its reveal), so the digits never turn on an empty panel. Replays do not wait. */
    var sec = grid.closest ? grid.closest('section') : null, title = sec ? $('.display[data-reveal]', sec) : null;
    if (title && !(title.compareDocumentPosition(grid) & 4)) title = null;   /* only a title above the numbers */
    function lead() {
      if (!title) return 0;
      if (!title.__moDone && title.classList.contains('mo-h') && onScreen(title)) play(title, 0);
      return title.__moAt == null ? 0 : Math.max(0, title.__moAt + 0.3 - gsap.ticker.time);
    }
    /* numbers that come on screen in the same frame roll one after another, in reading order */
    var waiting = [], frame = 0;
    function enqueueRoll(li) {
      if (!li.__odoS.armed || waiting.indexOf(li) > -1) return;
      waiting.push(li);
      if (!frame) frame = requestAnimationFrame(function () {
        frame = 0;
        var i = 0, first = waiting.some(function (el) { return !el.__odoS.seen; }) ? lead() : 0;
        waiting.splice(0).sort(function (a, b) { return items.indexOf(a) - items.indexOf(b); }).forEach(function (el) {
          if (el.__odoS.armed && onScreen(el)) roll(el, (el.__odoS.seen ? 0 : first) + 0.09 * i++);
        });
      });
    }

    var vh = w.innerHeight || root.clientHeight, now = [];
    items.forEach(function (li) {
      li.__odoS = { armed: false, tl: null, seen: false };
      var r = li.getBoundingClientRect();
      if (!r.width && !r.height) li.__odoS.seen = true;         /* not displayed: left as it is */
      else if (r.bottom <= 0 || r.top >= vh) arm(li, true);      /* off screen: ready, unseen */
      else if (!late) { arm(li, true); now.push(li); }            /* on the first screen: rolls with the intro */
      else li.__odoS.seen = true;                                 /* already seen without motion: left as it is */
      ST.create({ trigger: li, start: 'top bottom', end: 'bottom top',
        onLeave: function () { arm(li); }, onLeaveBack: function () { arm(li); } });
      ST.create({ trigger: li, start: 'top 92%', end: 'bottom 8%',
        onEnter: function () { enqueueRoll(li); }, onEnterBack: function () { enqueueRoll(li); } });
    });
    now.forEach(function (li, i) { roll(li, base + 0.09 * i); });
  }

  /* ---------- desktop depth: the footer's ghost name drifts, screenshots move a little (project pages) ---------- */
  function depth() {
    gsap.matchMedia().add('(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', function () {
      var drift = function (el, from, to, trigger, end) {
        if (!el) return;
        mark(el);
        gsap.fromTo(el, { xPercent: from }, { xPercent: to, ease: 'none',
          scrollTrigger: { trigger: trigger || el, start: 'top bottom', end: end || 'bottom top', scrub: 1.2 } });
      };
      var fg = $('.footer__ghost');
      if (fg) drift(fg, 3, 0, fg.parentNode, 'bottom bottom');     /* settles where it is drawn as the page ends */
      $$('.shot .screen, .shot--phone .shot__img').forEach(function (el) {
        var frame = el.closest('.media__frame, .shot__frame'); if (!frame) return;
        var amp = function () { return Math.min(12, frame.clientHeight * 0.025); };
        mark(el);
        gsap.fromTo(el, { y: amp }, { y: function () { return -amp(); }, ease: 'none',
          scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
      });
    });
  }

  /* ---------- Lenis: smooth wheel scrolling for a mouse or trackpad ---------- */
  function smooth() {
    if (!w.Lenis || !media('(pointer: fine)') || !media('(hover: hover)')) return;
    lenis = new w.Lenis({ lerp: 0.1, smoothWheel: true, anchors: false, autoRaf: false });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    /* the phone menu and the dialogs scroll natively; wide screenshots that pan sideways keep their sideways scroll */
    $$('#menu, dialog').forEach(function (el) { el.setAttribute('data-lenis-prevent', ''); });
    $$('.shot__pan').forEach(function (el) { el.setAttribute('data-lenis-prevent-horizontal', ''); });
    /* stopped while the phone menu or a dialog is open (site.js and project.js set these classes on <html>) */
    var locked = function () { return root.classList.contains('menu-open') || root.classList.contains('is-locked'); };
    var sync = function () { if (locked()) lenis.stop(); else lenis.start(); };
    if (w.MutationObserver) new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
    sync();
    /* in-page links glide to their section (a pointer click only: the keyboard keeps the browser's own jump, which
       also moves the focus) */
    var inOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    d.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !e.detail) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href*="#"]') : null;
      if (!a || a.classList.contains('skip') || (a.target && a.target !== '_self')) return;
      var url, id;
      try { url = new URL(a.href, location.href); id = decodeURIComponent(url.hash.slice(1)); } catch (err) { return; }
      if (!id || url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
      var target = d.getElementById(id);
      if (!target) return;
      e.preventDefault();
      if (!locked()) lenis.start();
      var top = id === 'top', dist = top ? (w.scrollY || 0) : Math.abs(target.getBoundingClientRect().top);
      lenis.scrollTo(top ? 0 : target, { duration: Math.min(1.8, 0.9 + dist / 5000), easing: inOut, force: true });
      if (location.hash !== url.hash) { try { history.pushState(null, '', url.hash); } catch (err) {} }
    });
  }

  /* ---------- start ---------- */
  function fontsReady(max) {
    return new Promise(function (done) {
      var t = setTimeout(done, max), end = function () { clearTimeout(t); done(); };
      try {
        var f = d.fonts;
        if (!f || !f.load) return end();
        Promise.all([f.load('300 1em "Inter Tight"'), f.load('italic 400 1em "Libre Baskerville"')])
          .then(function () { return f.ready; }).then(end, end);
      } catch (e) { end(); }
    });
  }

  try {
    gsap.registerPlugin(ST);
    if (Split) gsap.registerPlugin(Split);
    ST.config({ ignoreMobileResize: true });
    root.classList.add('mo');
  } catch (e) { showAll(); return; }
  try { smooth(); } catch (e) { lenis = null; }      /* first: ScrollTrigger reads the scroll-behavior Lenis sets */

  fontsReady(600).then(function () {
    try {
      /* the gate may have timed out (and shown the page) while the fonts were awaited: then the first screen stays
         as it is, never hidden again */
      if (root.classList.contains('mo-late')) late = true;
      var intro = gsap.timeline({ defaults: { ease: EASE } }), base = 0;
      if (!late) {
        if (homeIntro(intro)) base = 1.0;
        else if (caseIntro(intro)) base = 0.55;
        else if (notFoundIntro(intro)) base = 0.5;
      }
      $$('[data-reveal], .cs-hero .shot').forEach(watch);
      inView.forEach(function (el, i) { play(el, base + i * 0.12); });
      if (!media('(forced-colors: active)')) numbers(base);
      ungate();
      depth();
      /* the intro's letters are back to plain text now: measure the page again (a safety net, nothing should move) */
      if (intro.duration()) intro.eventCallback('onComplete', function () { ST.refresh(); });
      /* at the very end of the page, whatever is still waiting comes in */
      var busy = false;
      w.addEventListener('scroll', function () {
        if (busy) return; busy = true;
        requestAnimationFrame(function () {
          busy = false;
          if ((w.scrollY || 0) + w.innerHeight >= root.scrollHeight - 4) $$('.mo-h').forEach(enqueue);
        });
      }, { passive: true });
    } catch (e) { showAll(); }
  });
})();

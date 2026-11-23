/* Mohamed Amer · Skills sphere (sphere.js). Home page only. Vanilla JS, no dependencies.
   The interactive skills sphere of his first portfolio, redrawn in the site's theme: the skills of the list in
   #skills-list (the content itself) float on a slowly turning sphere, clinical skills in red and technical skills in
   ink, each with its line icon. The sphere is decoration over that list: it is aria-hidden, and the list stays for
   screen readers.
   - Hover (mouse): the skills sort into two labelled columns, Clinical and Technical, and the turning stops.
     Touch: a tap sorts them, a second tap brings the sphere back. "Sort by field" does the same by keyboard.
   - Drag (mouse, or a sideways swipe on touch) turns the sphere; let go and it glides back to its own slow turn.
     Vertical swipes on a phone still scroll the page (touch-action: pan-y).
   - Calm: the sphere turns at about one revolution in 30 s, nothing bounces; it only runs while on screen and the
     tab is visible, and it stops completely once the skills are sorted.
   - Crisp: the sphere is a little wider than it is tall (the labels are wide and short), labels at the back are
     smaller and lighter but never washed out, and a label passing behind a nearer one fades away while they cross,
     so no two words are ever read on top of each other.
   - Reduced motion, or no script: nothing here runs; the list is shown as two readable columns (home.css). */
(function () {
  'use strict';
  var d = document, w = window;
  var sec = d.getElementById('skills'), stage = d.getElementById('orb');
  if (!sec || !stage || !w.requestAnimationFrame || !d.querySelectorAll) return;
  var mq = function (q) { return !!(w.matchMedia && w.matchMedia(q).matches); };
  if (mq('(prefers-reduced-motion: reduce)')) return;

  /* the skills, from the list */
  var items = [];
  Array.prototype.forEach.call(sec.querySelectorAll('#skills-list ul[data-kind]'), function (ul) {
    var kind = ul.getAttribute('data-kind') === 'clinical' ? 'c' : 't';
    Array.prototype.forEach.call(ul.querySelectorAll('li'), function (li) {
      items.push({ kind: kind, icon: li.getAttribute('data-icon') || '', label: (li.textContent || '').replace(/\s+/g, ' ').trim() });
    });
  });
  if (!items.length) return;

  try {
    var NS = 'http://www.w3.org/2000/svg';
    items.forEach(function (it) {
      var el = d.createElement('span');
      el.className = 'orb__item orb__item--' + it.kind;
      var svg = d.createElementNS(NS, 'svg'), use = d.createElementNS(NS, 'use');
      svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      use.setAttribute('href', '#sk-' + it.icon);
      svg.appendChild(use);
      var t = d.createElement('span'); t.textContent = it.label;
      el.appendChild(svg); el.appendChild(t);
      stage.appendChild(el);
      it.el = el;
    });
    sec.classList.add('has-orb');
  } catch (e) { sec.classList.remove('has-orb'); return; }

  /* points on the sphere (a Fibonacci lattice), clinical and technical interleaved so the two mix */
  var cs = items.filter(function (it) { return it.kind === 'c'; }), ts = items.filter(function (it) { return it.kind === 't'; });
  var order = [];
  for (var k = 0; k < Math.max(cs.length, ts.length); k++) { if (ts[k]) order.push(ts[k]); if (cs[k]) order.push(cs[k]); }
  var N = order.length, golden = Math.PI * (3 - Math.sqrt(5));
  order.forEach(function (it, i) {
    var y = N > 1 ? 1 - (i / (N - 1)) * 2 : 0, r = Math.sqrt(Math.max(0, 1 - y * y)), th = golden * i;
    it.p = { x: Math.cos(th) * r, y: y, z: Math.sin(th) * r };
  });

  var q = function (s) { return stage.querySelector(s); };
  var ringIn = q('.orb__ring--in'), ringOut = q('.orb__ring--out'), glow = q('.orb__ring--glow'), eq = q('.orb__eq');
  var labC = q('.orb__label--c'), labT = q('.orb__label--t'), divider = q('.orb__divider');
  var btn = sec.querySelector('.orb__sort'), hint = sec.querySelector('.orb__hint'), legend = sec.querySelector('.orb__legend');
  if (hint && mq('(hover: none)') && hint.getAttribute('data-touch')) hint.textContent = hint.getAttribute('data-touch');

  /* geometry */
  var W = 0, H = 0, Rx = 0, Ry = 0, narrow = false, edge = 8, fsMin = 11, fsMax = 16.5, fsGroup = 14.5;
  var PERSP = 3.4;                                       /* the eye's distance, in radii: scale = PERSP / (PERSP - z) */
  var box = function (el, a, b) { if (!el) return; el.style.width = a + 'px'; el.style.height = b + 'px'; };
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return false;
    narrow = W < 520;
    /* wide stages: an ellipse that uses the width (the labels are wide and short). Phones: the stage is taller than it
       is wide, so the sphere stays round there and uses the height instead of being flattened. */
    Rx = W * (narrow ? 0.36 : 0.40);
    Ry = Math.min(H * 0.36, Rx * (narrow ? 1 : 0.8));
    edge = narrow ? 12 : 8;
    fsMax = narrow ? 13.5 : 16.5; fsMin = narrow ? 10.5 : 11; fsGroup = narrow ? 12 : 14.5;
    items.forEach(function (it) { it.el.style.fontSize = '16px'; it.el.style.transform = 'none'; });
    items.forEach(function (it) { it.w16 = it.el.offsetWidth || 140; });
    box(ringIn, 2 * Rx, 2 * Ry); box(ringOut, 2 * Rx + 30, 2 * Ry + 30); box(glow, 3.1 * Rx, 3.1 * Ry);
    /* the sorted state: two left-aligned columns under their labels, one line pitch for both */
    var cL = narrow ? 12 : Math.round(W * 0.08), tL = narrow ? Math.round(W * 0.5 + 8) : Math.round(W * 0.55);
    var top = narrow ? 44 : 52, bottom = H - (narrow ? 16 : 24);
    var most = Math.max(cs.length, ts.length);
    var step = Math.min(narrow ? 33 : 38, (bottom - top) / Math.max(1, most - 1));
    [[cs, cL], [ts, tL]].forEach(function (col) {
      col[0].forEach(function (it, i) { it.g = { x: col[1], y: top + step * i }; });
    });
    if (labC) { labC.style.left = cL + 'px'; labC.style.transform = 'none'; }
    if (labT) { labT.style.left = tL + 'px'; labT.style.transform = 'none'; }
    if (divider) { divider.style.left = Math.round(W * 0.5 - (narrow ? 0 : 6)) + 'px'; divider.style.display = narrow ? 'none' : ''; }
    return true;
  }

  /* state: angles (rad), angular speeds (rad/s), sorting progress 0 → 1 */
  var TILT = -0.38, SPIN = 0.21;
  var ax = TILT, ay = 0.6, vx = 0, vy = SPIN, hp = 0;
  var hover = false, forced = false, drag = null;
  var target = function () { return forced || (hover && !drag) ? 1 : 0; };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* a label that a nearer, visible label crosses fades out while they overlap (and a little before: boxes padded by
     PADX/PADY), then back in. occ eases towards 0 or 1 (OCC_RATE per second), so nothing pops. A label that has
     faded away hides nothing behind it. */
  var PADX = 14, PADY = 3, OCC_RATE = 16, frameDt = 0.016, byDepth = order.slice();
  function render() {
    if (!W) return;
    var e = hp * hp * (3 - 2 * hp);                       /* smoothstep */
    var cx = W / 2, cy = H / 2 + (narrow ? 6 : 10);
    var sX = Math.sin(ax), cX = Math.cos(ax), sY = Math.sin(ay), cY = Math.cos(ay);
    var i, j, it;
    for (i = 0; i < order.length; i++) {
      it = order[i]; var p = it.p;
      var x1 = p.x * cY + p.z * sY, z1 = -p.x * sY + p.z * cY;   /* turn about the vertical axis */
      var y2 = p.y * cX - z1 * sX, z2 = p.y * sX + z1 * cX;      /* then tilt */
      var s = PERSP / (PERSP - z2), depth = (z2 + 1) / 2;
      var fs = fsMin + (fsMax - fsMin) * depth, wd = it.w16 * fs / 16;
      it.fs = fs; it.wd = wd; it.depth = depth;
      it.left = clamp(cx + x1 * Rx * s - wd / 2, edge, W - wd - edge);
      it.top = cy + y2 * Ry * s - fs * 0.55;
    }
    /* occlusion, front to back: the farther of two overlapping labels gives way to a nearer one that is visible */
    var k = 1 - Math.exp(-frameDt * OCC_RATE);
    byDepth.sort(function (a, b) { return b.depth - a.depth; });
    for (i = 0; i < byDepth.length; i++) {
      it = byDepth[i];
      var hit = 0, h1 = it.fs * 1.1;
      for (j = 0; j < i && !hit; j++) {
        var o = byDepth[j];
        if (o.hit && o.occ > 0.9) continue;                /* faded away: it hides nothing */
        var h2 = o.fs * 1.1;
        if (it.left - PADX < o.left + o.wd && o.left < it.left + it.wd + PADX &&
            it.top - PADY < o.top + h2 && o.top < it.top + h1 + PADY) hit = 1;
      }
      it.hit = hit;
      it.occ = it.occ == null ? hit : it.occ + (hit - it.occ) * k;
      if (Math.abs(hit - it.occ) < 0.002) it.occ = hit;
    }
    for (i = 0; i < order.length; i++) {
      it = order[i];
      /* back labels are smaller and lighter, never washed out: grey for technical, and a red that stays red for clinical
         (below about 60% a red word on the canvas turns pink, a second red) */
      var floor = it.kind === 'c' ? 0.62 : 0.3;
      var op = (floor + (1 - floor) * Math.pow(it.depth, 1.5)) * (1 - it.occ * (1 - e));
      var gw = it.w16 * fsGroup / 16, gl = clamp(it.g.x, 2, W - gw - 2), gt = it.g.y - fsGroup * 0.55;
      var F2 = it.fs + (fsGroup - it.fs) * e;
      var st = it.el.style;
      /* a plain 2D translate, no layer of its own: the type is painted at its real size each frame, so it stays sharp */
      st.transform = 'translate(' + (it.left + (gl - it.left) * e).toFixed(1) + 'px,' + (it.top + (gt - it.top) * e).toFixed(1) + 'px)';
      st.fontSize = F2.toFixed(2) + 'px';
      st.opacity = (op + (1 - op) * e).toFixed(3);
      st.zIndex = String(Math.round(it.depth * 100 + (50 - it.depth * 100) * e) + 1);
    }
    var ring = (1 - e).toFixed(3);
    [ringIn, ringOut, glow].forEach(function (el) { if (el) el.style.opacity = ring; });
    if (eq) {
      eq.style.width = (2 * Rx).toFixed(1) + 'px';
      eq.style.height = Math.max(1, 2 * Ry * Math.abs(sX)).toFixed(1) + 'px';
      eq.style.opacity = ((1 - e) * 0.9).toFixed(3);
      eq.style.top = cy + 'px';
    }
    [ringIn, ringOut, glow].forEach(function (el) { if (el) el.style.top = cy + 'px'; });
    var on = e.toFixed(3);
    if (labC) labC.style.opacity = on;
    if (labT) labT.style.opacity = on;
    if (divider) divider.style.opacity = on;
    if (legend) legend.style.opacity = (1 - e).toFixed(3);   /* sorted: the column labels in the stage take its place */
  }

  function step(dt) {
    frameDt = dt;
    var t = target();
    hp += (t - hp) * (1 - Math.exp(-dt * 3.4));
    if (Math.abs(t - hp) < 0.002) hp = t;
    if (!drag) {
      var k1 = 1 - Math.exp(-dt * 1.2);
      vy += (SPIN - vy) * k1;
      vx += (0 - vx) * k1;
      var spin = 1 - hp;                                   /* the turning stops as the skills sort */
      ay += vy * dt * spin;
      ax += vx * dt * spin;
      ax += (TILT - ax) * (1 - Math.exp(-dt * 0.5)) * spin; /* and the tilt settles back */
      ax = clamp(ax, -1.3, 1.3);
    }
    render();
  }

  /* the loop runs only while the sphere is on screen and the tab is visible, and never once it is sorted */
  var raf = 0, last = 0, inView = false;
  var settled = function () { return !drag && hp === 1 && target() === 1; };
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0.016;
    last = now;
    step(dt);
    if (inView && !d.hidden && !settled()) raf = w.requestAnimationFrame(tick);
  }
  function wake() {
    if (raf || !inView || d.hidden) return;
    last = 0;
    raf = w.requestAnimationFrame(tick);
  }

  function setForced(v) {
    forced = v;
    if (btn) btn.setAttribute('aria-pressed', v ? 'true' : 'false');   /* the label stays "Sort by field" */
    wake();
  }
  if (btn) btn.addEventListener('click', function () { setForced(!forced); });

  /* pointer: hover sorts (mouse), drag turns, a tap on touch sorts */
  stage.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = true; wake(); } });
  stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !drag) { hover = false; wake(); } });
  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var now = (w.performance && performance.now()) || Date.now();
    drag = { id: e.pointerId, type: e.pointerType, x: e.clientX, y: e.clientY, ax: ax, ay: ay, moved: 0, lx: e.clientX, ly: e.clientY, lt: now, vx: 0, vy: 0 };
    hover = false;
    if (e.pointerType === 'mouse') { try { stage.setPointerCapture(e.pointerId); } catch (err) {} e.preventDefault(); }
    stage.classList.add('is-drag');
    wake();
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
    ay = drag.ay + dx * 0.006;
    if (drag.type === 'mouse') ax = clamp(drag.ax + dy * 0.006, -1.3, 1.3);
    var now = (w.performance && performance.now()) || Date.now(), dtm = Math.max(8, now - drag.lt);
    drag.vy = (e.clientX - drag.lx) * 0.006 / dtm * 1000;
    drag.vx = drag.type === 'mouse' ? (e.clientY - drag.ly) * 0.006 / dtm * 1000 : 0;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
    wake();
  });
  function end(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var tap = e && e.type === 'pointerup' && drag.type !== 'mouse' && drag.moved < 8;
    vy = clamp(drag.vy || 0, -2.4, 2.4); vx = clamp(drag.vx || 0, -2.4, 2.4);
    drag = null;
    stage.classList.remove('is-drag');
    if (tap) setForced(!forced);
    wake();
  }
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('lostpointercapture', function (e) { if (drag && drag.type === 'mouse') end(e); });

  /* size, visibility, fonts */
  function relayout() { if (measure()) render(); }
  relayout();
  if (w.ResizeObserver) new w.ResizeObserver(function () { relayout(); wake(); }).observe(stage);
  else w.addEventListener('resize', relayout);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(relayout, function () {});
  if ('IntersectionObserver' in w) {
    new w.IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: '60px 0px' }).observe(stage);
  } else { inView = true; wake(); }
  d.addEventListener('visibilitychange', wake);
})();

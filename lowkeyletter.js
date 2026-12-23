  // ===== eyeshadow palette: SleepingBaby-tag, lowkey letter and film =====
(() => {
  const layer = document.getElementById('lowkeyLam');
  const palette = document.getElementById('eyeshadowpalette');
  const letterEl = document.getElementById('lowkeyLetter');
  const filmEl = document.getElementById('lowkeyFilm');
  if (!layer || !palette || !letterEl || !filmEl) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LK = window.LamLowkey || (() => { let z = 20; return { nextZ: () => ++z }; })();

  // ===== Settings =====
  const LETTER_LONG = 0.48;
  const FILM_SCALE = (0.88 * 690) / 1080;
  const FILM_X = 0.794;
  const FILM_SHOW = 6 / 20;
  const FILM_ROT = -3;
  const PAD = 8;
  const FLY_MS = 1100;
  const FOLD_MS = 380;
  const GRAVITY = 0.8, AIR_DRAG = 0.5, THROW_MIN = 0.35, THROW_MAX = 3.5, SPIN_GAIN = 0.12;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rad = (d) => (d * Math.PI) / 180;
  const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  let W = 0, H = 0, S = 0;

  const F = { el: filmEl, img: filmEl.querySelector('.lowkeyImg'), dx: 0, dy: 0, r: FILM_ROT,
              vx: 0, vy: 0, om: 0, raf: 0, state: 'away', entering: false, drag: null, spin: true, L: 4000 };
  F.apply = () => {
    filmEl.style.setProperty('--dx', F.dx + 'px');
    filmEl.style.setProperty('--dy', F.dy + 'px');
    filmEl.style.setProperty('--rot', F.r + 'deg');
  };
  F.bounds = () => filmEl.getBoundingClientRect();

  const sheet = letterEl.querySelector('.letterSheet');
  const hitEl = letterEl.querySelector('.letterHit');
  const shadowEl = letterEl.querySelector('.letterShadow');
  const h1 = letterEl.querySelector('.h1'), h2 = letterEl.querySelector('.h2');
  const tpl = letterEl.querySelector('#letterPageTpl');
  const Lt = { el: letterEl, hit: hitEl, w: 600, h: 800, ratio: 3 / 4, baseLeft: 0, baseTop: 0, Cx: 0, Cy: 0,
               th1: 180, th2: 180, offX: 0, offY: 0, dx: 0, dy: 0, r: 0, spin: false,
               scroll: 0, maxScroll: 0, vx: 0, vy: 0, om: 0, raf: 0,
               state: 'away', entering: false, busy: false, drag: null, hdrag: null };
  Lt.apply = () => {
    letterEl.style.setProperty('--dx', Lt.dx + 'px');
    letterEl.style.setProperty('--dy', Lt.dy + 'px');
    letterEl.style.setProperty('--ox', Lt.offX + 'px');
    letterEl.style.setProperty('--oy', Lt.offY + 'px');
  };
  Lt.bounds = () => hitEl.getBoundingClientRect();
  const pos = () => ({ x: Lt.baseLeft + Lt.offX + Lt.dx, y: Lt.baseTop + Lt.offY + Lt.dy });

  // ===== Build the 3D folded sheet: 4 quarters, 2 hinges =====
  const div = (c) => { const d = document.createElement('div'); d.className = c; return d; };
  let Q = {}, flap, hbL, hbR;
  function quad(c, r) {
    const q = div('lq');
    q.style.setProperty('--qc', c);
    q.style.setProperty('--qr', r);
    const f = div('lf');
    f.appendChild(tpl.content.firstElementChild.cloneNode(true));
    q.append(f, div('lb'));
    return q;
  }
  function build() {
    sheet.textContent = '';
    const tl = quad(0, 0), bl = quad(0, 1), tr = quad(1, 0), br = quad(1, 1);
    hbL = div('hb'); hbL.appendChild(bl);
    hbR = div('hb'); hbR.appendChild(br);
    flap = div('flap'); flap.append(tr, hbR);
    sheet.append(tl, hbL, flap);
    Q = { tl, bl, tr, br };
  }

  // ===== Draw the fold =====
  function renderLetter() {
    const w = Lt.w, h = Lt.h, a1 = Lt.th1, a2 = Lt.th2;
    flap.style.transform = `translateZ(${(3 * a1) / 180}px) rotateY(${-a1}deg)`;
    hbL.style.transform = `translateZ(${a2 / 180}px) rotateX(${a2}deg)`;
    hbR.style.transform = `translateZ(${a2 / 180}px) rotateX(${a2}deg)`;

    const s1 = 0.26 * Math.sin(rad(a1)), s2 = 0.26 * Math.sin(rad(a2));
    Q.tl.style.setProperty('--sh', 0);
    Q.bl.style.setProperty('--sh', s2);
    Q.tr.style.setProperty('--sh', s1);
    Q.br.style.setProperty('--sh', Math.min(0.5, s1 + s2));

    const c1 = Math.cos(rad(a1)), c2 = Math.cos(rad(a2));
    const right = w / 2 + (w / 2) * Math.max(0, c1);
    const bottom = h / 2 + (h / 2) * Math.max(0, c2);
    hitEl.style.width = shadowEl.style.width = right + 'px';
    hitEl.style.height = shadowEl.style.height = bottom + 'px';
    letterEl.style.perspectiveOrigin = `${right / 2}px ${bottom / 2}px`;

    const HW = Math.max(28, w * 0.065);
    const hx = w / 2 + (w / 2) * c1;
    const hy = h / 2 + (h / 2) * c2;
    const on1 = a2 > 179.5, on2 = a1 < 0.5;
    h1.style.display = on1 ? 'block' : 'none';
    if (on1) Object.assign(h1.style, { left: hx - HW / 2 + 'px', top: '0px', width: HW + 'px', height: bottom + 'px' });
    h2.style.display = on2 ? 'block' : 'none';
    if (on2) Object.assign(h2.style, { left: '0px', top: hy - HW / 2 + 'px', width: right + 'px', height: HW + 'px' });
  }

  function applyScroll() { letterEl.style.setProperty('--lscroll', Lt.scroll + 'px'); }
  function measureScroll() {
    const flow = sheet.querySelector('.lflow');
    if (!flow) return;
    Lt.maxScroll = Math.max(0, flow.scrollHeight - flow.parentElement.clientHeight);
    Lt.scroll = clamp(Lt.scroll, 0, Lt.maxScroll);
    applyScroll();
  }

  // ===== Layout =====
  function layoutLetter() {
    const long = Math.max(W, H) * LETTER_LONG;
    Lt.h = long;
    Lt.w = long * Lt.ratio;
    const portrait = W < H;
    Lt.Cx = portrait ? W * 0.5 : W * 0.25;
    Lt.Cy = portrait ? H * 0.25 : H * 0.5;
    Lt.baseLeft = Lt.Cx - Lt.w / 4;
    Lt.baseTop = Lt.Cy - Lt.h / 4;
    letterEl.style.setProperty('--lw', Lt.w + 'px');
    letterEl.style.setProperty('--lh', Lt.h + 'px');
    letterEl.style.setProperty('--lx', Lt.baseLeft + 'px');
    letterEl.style.setProperty('--ly', Lt.baseTop + 'px');
    const headFs = Math.max(16, Lt.h / 4 / 7.5);
    letterEl.style.setProperty('--lhead-fs', headFs + 'px');
    letterEl.style.setProperty('--ltext-fs', Math.max(10, headFs / 2.5) + 'px');

    const stage = Lt.th1 > 90 ? 0 : Lt.th2 > 90 ? 1 : 2;   // keep the visible part centred
    Lt.offX = stage >= 1 ? -Lt.w / 4 : 0;
    Lt.offY = stage === 2 ? -Lt.h / 4 : 0;
    Lt.apply();
    renderLetter();
    measureScroll();
  }

  function layoutFilm() {
    const fw = S * FILM_SCALE;
    const nw = F.img.naturalWidth || 690, nh = F.img.naturalHeight || 4096;
    F.L = (fw * nh) / nw;
    const cx = clamp(FILM_X * W, fw / 2 + PAD, W - fw / 2 - PAD);
    filmEl.style.setProperty('--fw', fw + 'px');
    filmEl.style.setProperty('--fx', cx + 'px');
    filmEl.style.setProperty('--fy', H - F.L * FILM_SHOW + 'px');
  }

  function layoutAll() {
    W = document.documentElement.clientWidth;
    H = window.innerHeight;
    S = Math.min(W, H);
    layoutLetter();
    layoutFilm();
  }

  // ===== fly in =====
  function launchLetter() {
    cancelAnimationFrame(Lt.raf);
    Lt.th1 = 180; Lt.th2 = 180; Lt.dx = 0; Lt.dy = 0; Lt.scroll = 0;
    layoutLetter();
    letterEl.style.setProperty('--z', 4);
    letterEl.classList.remove('is-away');
    Lt.state = 'idle'; Lt.entering = true;
    const dx0 = W + Lt.w * 0.6 - Lt.Cx, dy0 = -Lt.h * 0.4 - Lt.Cy;       // from the top-right corner
    const frames = calm
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: `translate(${dx0}px, ${dy0}px) rotate(540deg)` },
         { transform: 'translate(0px, 0px) rotate(0deg)' }];
    const a = letterEl.animate(frames, { duration: calm ? 300 : FLY_MS, delay: 0,
      easing: 'cubic-bezier(0.18, 0.8, 0.25, 1)', fill: 'backwards' });
    a.onfinish = () => { Lt.entering = false; };
  }

  function launchFilm() {
    cancelAnimationFrame(F.raf);
    F.dx = 0; F.dy = 0; F.r = FILM_ROT;
    layoutFilm();
    F.apply();
    filmEl.style.setProperty('--z', 5);
    filmEl.classList.remove('is-away');
    F.state = 'idle'; F.entering = true;
    const frames = calm
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: `translate(${W * 0.2}px, ${F.L * FILM_SHOW + 60}px) rotate(${FILM_ROT}deg)` },
         { transform: `translate(0px, 0px) rotate(${FILM_ROT}deg)` }];
    const a = filmEl.animate(frames, { duration: calm ? 300 : FLY_MS, delay: 180,
      easing: 'cubic-bezier(0.18, 0.8, 0.25, 1)', fill: 'backwards' });
    a.onfinish = () => { F.entering = false; };
  }

  // ===== tag =====
  const tag = palette.querySelector('.SleepingBaby-tag:not(.shade)');
  const prev = tag && tag.previousElementSibling;
  const shade = prev && prev.classList.contains('shade') ? prev : null;
  const busy = () => Lt.state !== 'away' || F.state !== 'away';
  function updateTag() {
    const b = busy();
    if (tag) { tag.classList.toggle('is-busy', b); tag.setAttribute('aria-disabled', String(b)); }
    if (shade) shade.classList.toggle('is-busy', b);
  }
  function launchSleepingBaby() {
    if (busy()) return;
    launchLetter();
    launchFilm();
    updateTag();
  }
  if (tag) {
    tag.classList.add('is-link');
    tag.setAttribute('role', 'button');
    tag.tabIndex = 0;
    tag.addEventListener('click', launchSleepingBaby);
    tag.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launchSleepingBaby(); }
    });
  }

  // ===== throw and retire =====
  function retire(it) {
    it.state = 'away';
    it.el.classList.add('is-away');
    if (it === Lt) Lt.hdrag = null;
    updateTag();
  }
  function gone(it) {
    const r = it.bounds();
    return r.right < -PAD || r.left > W + PAD || r.bottom < -PAD || r.top > H + PAD;
  }
  function fly(it, vx, vy) {
    it.state = 'flying';
    it.vx = vx; it.vy = vy;
    it.om = it.spin ? clamp(vx * SPIN_GAIN, -420, 420) : 0;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      it.vy += GRAVITY * S * dt;
      const k = Math.max(0, 1 - AIR_DRAG * dt);
      it.vx *= k; it.vy *= k; it.om *= k;
      it.dx += it.vx * dt; it.dy += it.vy * dt; it.r += it.om * dt;
      it.apply();
      if (gone(it)) { retire(it); return; }
      it.raf = requestAnimationFrame(step);
    };
    it.raf = requestAnimationFrame(step);
  }

  function attachDrag(target, it) {
    target.addEventListener('pointerdown', (e) => {
      if (it.entering || it.busy || it.drag || it.hdrag || it.state === 'away') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cancelAnimationFrame(it.raf);              // catch it mid-air
      it.state = 'idle';
      target.setPointerCapture(e.pointerId);
      it.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: it.dx, dy: it.dy,
                  s: [{ t: performance.now(), x: e.clientX, y: e.clientY }] };
      it.el.style.setProperty('--z', LK.nextZ());
      target.classList.add('is-dragging');
      e.preventDefault();
    });
    target.addEventListener('pointermove', (e) => {
      const d = it.drag;
      if (!d || d.id !== e.pointerId) return;
      const x = clamp(e.clientX, PAD, W - PAD), y = clamp(e.clientY, PAD, H - PAD);
      const t = performance.now();
      d.s.push({ t, x, y });
      while (d.s.length > 2 && t - d.s[0].t > 100) d.s.shift();
      it.dx = d.dx + (x - d.sx);
      it.dy = d.dy + (y - d.sy);
      it.apply();
    });
    const up = (e) => {
      const d = it.drag;
      if (!d || d.id !== e.pointerId) return;
      it.drag = null;
      target.classList.remove('is-dragging');
      const a = d.s[0], b = d.s[d.s.length - 1];
      const dt = (b.t - a.t) / 1000;
      let vx = 0, vy = 0;
      if (dt > 0.008 && performance.now() - b.t < 80) {
        vx = (b.x - a.x) / dt;
        vy = (b.y - a.y) / dt;
      }
      const sp = Math.hypot(vx, vy);
      if (sp >= THROW_MIN * S) {
        const k = Math.min(1, (THROW_MAX * S) / sp);
        fly(it, vx * k, vy * k);
      }
    };
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  }
  attachDrag(filmEl, F);
  attachDrag(hitEl, Lt);

  // ===== Letter: drag an edge to unfold and fold =====
  function tweenFold(which, target) {
    const from = which === 1 ? Lt.th1 : Lt.th2;
    const stage = which === 1 ? (target === 180 ? 0 : 1) : (target === 180 ? 1 : 2);
    const fx = Lt.offX, fy = Lt.offY;
    const tx = stage >= 1 ? -Lt.w / 4 : 0, ty = stage === 2 ? -Lt.h / 4 : 0;
    const t0 = performance.now();
    const dur = FOLD_MS * Math.max(0.35, Math.abs(target - from) / 180);
    Lt.busy = true;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = easeInOut(k);
      const v = k < 1 ? from + (target - from) * e : target;
      if (which === 1) Lt.th1 = v; else Lt.th2 = v;
      Lt.offX = fx + (tx - fx) * e;
      Lt.offY = fy + (ty - fy) * e;
      Lt.apply();
      renderLetter();
      if (k < 1) requestAnimationFrame(step); else Lt.busy = false;
    };
    requestAnimationFrame(step);
  }

  [h1, h2].forEach((hEl, i) => {
    const which = i + 1;
    hEl.addEventListener('pointerdown', (e) => {
      if (Lt.state === 'away' || Lt.entering || Lt.busy || Lt.drag || Lt.hdrag) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cancelAnimationFrame(Lt.raf);
      Lt.state = 'idle';
      const p = pos();
      const cur = which === 1 ? Lt.th1 : Lt.th2;
      const free = which === 1
        ? p.x + Lt.w / 2 + (Lt.w / 2) * Math.cos(rad(cur))
        : p.y + Lt.h / 2 + (Lt.h / 2) * Math.cos(rad(cur));
      const pt = which === 1 ? e.clientX : e.clientY;
      Lt.hdrag = { id: e.pointerId, which, th0: cur, off: pt - free, sx: e.clientX, sy: e.clientY, moved: 0 };
      hEl.setPointerCapture(e.pointerId);
      letterEl.style.setProperty('--z', LK.nextZ());
      e.preventDefault();
    });
    hEl.addEventListener('pointermove', (e) => {
      const d = Lt.hdrag;
      if (!d || d.id !== e.pointerId || d.which !== which) return;
      d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.sx, e.clientY - d.sy));
      const p = pos();
      if (which === 1) {
        const c = clamp((e.clientX - d.off - (p.x + Lt.w / 2)) / (Lt.w / 2), -1, 1);
        Lt.th1 = (Math.acos(c) * 180) / Math.PI;
      } else {
        const c = clamp((e.clientY - d.off - (p.y + Lt.h / 2)) / (Lt.h / 2), -1, 1);
        Lt.th2 = (Math.acos(c) * 180) / Math.PI;
      }
      renderLetter();
    });
    const up = (e) => {
      const d = Lt.hdrag;
      if (!d || d.id !== e.pointerId || d.which !== which) return;
      Lt.hdrag = null;
      const cur = which === 1 ? Lt.th1 : Lt.th2;
      const target = d.moved < 6 ? (d.th0 > 90 ? 0 : 180)
                                 : (cur < 90 ? 0 : 180);
      tweenFold(which, target);
    };
    hEl.addEventListener('pointerup', up);
    hEl.addEventListener('pointercancel', up);
  });

  // wheel over the fully open letter scrolls its text
  window.addEventListener('wheel', (e) => {
    if (!document.body.classList.contains('scene-3')) return;
    if (Lt.state === 'away' || Lt.th1 > 0.5 || Lt.th2 > 0.5 || Lt.maxScroll <= 0) return;
    const r = hitEl.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    e.stopPropagation();
    e.preventDefault();
    Lt.scroll = clamp(Lt.scroll + e.deltaY, 0, Lt.maxScroll);
    applyScroll();
  }, { capture: true, passive: false });

  // ===== Init =====
  build();
  const paper = tpl.content.querySelector('.lpaper');
  if (paper) {
    const im = new Image();
    im.onload = () => { Lt.ratio = im.naturalWidth / im.naturalHeight; layoutAll(); };
    im.src = paper.getAttribute('src');
  }
  if (F.img.complete) layoutFilm(); else F.img.addEventListener('load', layoutFilm);
  layoutAll();
  if (document.fonts) document.fonts.ready.then(layoutAll);
  window.addEventListener('resize', layoutAll);
})();
// ==== whimsyLam: petite Lam pins and thread ====
(() => {
  const card = document.getElementById('prettyLam-card');
  const canvas = document.getElementById('petiteLam-canvas');
  const sCanvas = document.getElementById('petiteLam-shadow');
  if (!card || !canvas) return;
  const ctx = canvas.getContext('2d');
  const sctx = sCanvas ? sCanvas.getContext('2d') : null;

  // ==== settings ====
  const CARD_H = 4 / 3;
  const DEBUG = false;

  // physics, unit: card widths
  const GRAVITY = 4.5;
  const STEP = 1 / 120;
  const DAMP = 0.9985;
  const ITER = 18;
  const SEG_LEN = 0.06;
  const SLACK = 1.06;
  const PIN_INV_MASS = 0.35;

  // pin spin spring
  const ANG_K = 80;
  const ANG_C = 7;

  // thread hand-drawn
  const THREAD_COLOR = '#5E4D3C';
  const THREAD_START = 0.0133;
  const THREAD_END = 0.0045;
  const THREAD_ROUGH = 0.35;
  const THREAD_WOBBLE = 0.0012;
  const THREAD_GRAIN = 0.35;
  const THREAD_SUB = 3;

  // shadow
  const SHADOW_COLOR = 'rgba(128,128,128,0.45)';
  const SHADOW_DX = 0.008;
  const SHADOW_DY = 0.014;
  const SHADOW_BLUR = 0.02;

  // ===== pins, in chain order =====
  const PINS = [
    { id: 'sealingwax', src: 'cuteLamimages/sealingwax.png', x: 0.8, y: 0, size: 0.20, fit: 0.9,  rot:  30 },
    { id: 'bowbell', src: 'cuteLamimages/bowbell.png', x: 1.4, y: CARD_H / 3, size: 0.21, fit: 0.8,  rot:  40 },
    { id: 'christmastree', src: 'cuteLamimages/christmastree.png', x: 1.75, y: CARD_H * 0.9, size: 0.28, fit: 0.7,  rot:  10 },
    { id: 'cookie', src: 'cuteLamimages/cookie.png', x: 3.8 / 5, y: CARD_H * 0.6, size: 0.17, fit: 0.95, rot: -20 },
    { id: 'snowman', src: 'cuteLamimages/snowman.png', x: 0.5, y: CARD_H, size: 0.26, fit: 0.75, rot: -30 }
  ];
  PINS.forEach((p) => {
    p.rad = (p.size * p.fit) / 2;
    p.img = new Image();
    p.img.src = p.src;
  });

  // ===== Helpers =====
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const iw = (q) => (q.pinned ? 0 : q.w);

  // stable pseudo-random: same input = same output so the line doesn't flicker
  const hash = (seed, k) => {
    const v = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  // smooth noise 0..1
  const noise = (seed, x) => {
    const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
    return hash(seed, i) * (1 - s) + hash(seed, i + 1) * s;
  };

  // ===== state =====
  const pts = [];
  const segs = [];
  let released = 0;
  let running = false, last = 0, acc = 0;
  let view = { ox: 0, oy: 0, u: 1, vw: 0, vh: 0, dpr: 1 };

  function addPt(x, y, w, pinned) {
    pts.push({ x, y, px: x, py: y, w, pinned });
    return pts.length - 1;
  }

  // ===== anchors: squeeze outside pins toward card on narrow screens =====
  function anchors() {
    const r = card.getBoundingClientRect();
    const room = (innerWidth - r.right) / r.width - 0.03;   // free space right of card
    let k = 1;
    for (const p of PINS) if (p.x > 1) k = Math.min(k, (room - p.size / 2) / (p.x - 1));
    k = clamp(k, 0, 1);
    return PINS.map((p) => ({ x: p.x > 1 ? 1 + (p.x - 1) * k : p.x, y: p.y }));
  }

  // ===== thread and pins =====
  function build() {
    const A = anchors();
    pts.length = 0;
    segs.length = 0;

    PINS.forEach((p, i) => {
      p.released = false;
      p.ang = p.rot;
      p.angVel = 0;

      if (i === 0) {
        p.idx = addPt(A[0].x, A[0].y, PIN_INV_MASS, true);
        return;
      }
      const a = A[i - 1], b = A[i];
      const total = Math.hypot(b.x - a.x, b.y - a.y) * SLACK;
      const n = Math.max(3, Math.round(total / SEG_LEN));
      const seg = total / n;

      for (let k = 1; k < n; k++) {
        const t = k / n;
        addPt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1, false);
        segs.push([pts.length - 2, pts.length - 1, seg]);
      }
      p.idx = addPt(b.x, b.y, PIN_INV_MASS, true);
      segs.push([pts.length - 2, pts.length - 1, seg]);
    });

    released = 0;
    for (let s = 0; s < 400; s++) step(0.96);
    for (const q of pts) { q.px = q.x; q.py = q.y; }
  }

  // ===== physics (verlet) =====
  function step(damp = DAMP) {
    for (const q of pts) {
      if (q.pinned) continue;
      const vx = (q.x - q.px) * damp;
      const vy = (q.y - q.py) * damp;
      q.px = q.x; q.py = q.y;
      q.x += vx;
      q.y += vy + GRAVITY * STEP * STEP;
    }
    for (let it = 0; it < ITER; it++) {
      for (const [i, j, rest] of segs) {
        const a = pts[i], b = pts[j];
        const wa = iw(a), wb = iw(b), ws = wa + wb;
        if (!ws) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1e-9;
        const f = (d - rest) / d / ws;
        a.x += dx * f * wa; a.y += dy * f * wa;
        b.x -= dx * f * wb; b.y -= dy * f * wb;
      }
    }
    collide();
  }

  // pin vs pin: circles only, ignores the transparent box
  function collide() {
    for (let i = 0; i < PINS.length; i++) {
      for (let j = i + 1; j < PINS.length; j++) {
        const A = pts[PINS[i].idx], B = pts[PINS[j].idx];
        const wa = iw(A), wb = iw(B);
        if (!(wa + wb)) continue;
        const dx = B.x - A.x, dy = B.y - A.y;
        const d = Math.hypot(dx, dy) || 1e-9;
        const min = PINS[i].rad + PINS[j].rad;
        if (d >= min) continue;
        const push = (min - d) / (wa + wb);
        A.x -= (dx / d) * push * wa; A.y -= (dy / d) * push * wa;
        B.x += (dx / d) * push * wb; B.y += (dy / d) * push * wb;
      }
    }
  }

  // ===== selease a pin =====
  function release(p) {
    const q = pts[p.idx];
    q.pinned = false;
    q.px = q.x - rand(-0.5, 0.5) * STEP;
    q.py = q.y - rand(-0.15, 0.1) * STEP;
    p.released = true;
    p.angVel = rand(-140, 140);
    released++;
  }

  // ===== pin angle: hangs so its thread is up =====
  function updateAngles(dt) {
    for (const p of PINS) {
      if (!p.released) { p.ang = p.rot; continue; }
      const q = pts[p.idx];
      let ax = 0, ay = 0;
      for (const n of [p.idx - 1, p.idx + 1]) {
        const m = pts[n];
        if (!m) continue;
        const dx = m.x - q.x, dy = m.y - q.y, d = Math.hypot(dx, dy) || 1;
        ax += dx / d; ay += dy / d;
      }
      const target = Math.hypot(ax, ay) > 0.25 ? (Math.atan2(ax, -ay) * 180) / Math.PI : 0;
      const diff = ((((target - p.ang + 180) % 360) + 360) % 360) - 180;   // shortest turn
      p.angVel += (diff * ANG_K - p.angVel * ANG_C) * dt;
      p.ang += p.angVel * dt;
    }
  }

  // ===== thread drawing =====
  function sectionSamples(i) {
    const { ox, oy, u } = view;
    const P = [];
    for (let k = PINS[i - 1].idx; k <= PINS[i].idx; k++) {
      P.push({ x: ox + pts[k].x * u, y: oy + pts[k].y * u });
    }
    const out = [];
    for (let s = 0; s < P.length - 1; s++) {
      const p0 = P[Math.max(0, s - 1)], p1 = P[s], p2 = P[s + 1], p3 = P[Math.min(P.length - 1, s + 2)];
      for (let m = 0; m < THREAD_SUB; m++) {
        const t = m / THREAD_SUB, t2 = t * t, t3 = t2 * t;
        const cr = (a, b, c, d) =>
          0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push({ x: cr(p0.x, p1.x, p2.x, p3.x), y: cr(p0.y, p1.y, p2.y, p3.y) });
      }
    }
    out.push(P[P.length - 1]);
    return out;
  }

  // one ribbon: thick at the start, thin at the end, rough edges
  function ribbon(c, S, o) {
    const n = S.length;
    if (n < 2) return;
    const L = [], R = [], W = [], C = [], N = [];

    for (let k = 0; k < n; k++) {
      const a = S[Math.max(0, k - 1)], b = S[Math.min(n - 1, k + 1)];
      let tx = b.x - a.x, ty = b.y - a.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len; ty /= len;
      const nx = -ty, ny = tx;

      const t = k / (n - 1);
      const base = o.w0 + (o.w1 - o.w0) * t;
      const rough = 0.7 * (noise(o.seed, k * 0.4) * 2 - 1) + 0.3 * (hash(o.seed, k * 5.3) * 2 - 1);
      const w = Math.max(0.8, base * (1 + THREAD_ROUGH * rough));
      const off = o.wobble * (noise(o.seed + 17, k * 0.3) * 2 - 1);

      const cx = S[k].x + nx * off + o.dx;
      const cy = S[k].y + ny * off + o.dy;
      C.push({ x: cx, y: cy }); W.push(w); N.push({ x: nx, y: ny });
      L.push({ x: cx + (nx * w) / 2, y: cy + (ny * w) / 2 });
      R.push({ x: cx - (nx * w) / 2, y: cy - (ny * w) / 2 });
    }

    c.fillStyle = o.color;
    c.beginPath();
    c.moveTo(L[0].x, L[0].y);
    for (let k = 1; k < n; k++) c.lineTo(L[k].x, L[k].y);
    for (let k = n - 1; k >= 0; k--) c.lineTo(R[k].x, R[k].y);
    c.closePath();
    c.fill();

    // round caps
    c.beginPath(); c.arc(C[0].x, C[0].y, W[0] / 2, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(C[n - 1].x, C[n - 1].y, W[n - 1] / 2, 0, Math.PI * 2); c.fill();

    // grain specks around the line
    if (o.grain) {
      for (let k = 0; k < n; k++) {
        if (hash(o.seed + 31, k) > THREAD_GRAIN) continue;
        const side = (hash(o.seed + 57, k) * 2 - 1) * W[k] * 0.8;
        const r = Math.max(0.5, W[k] * 0.12);
        c.globalAlpha = 0.6;
        c.beginPath();
        c.arc(C[k].x + N[k].x * side, C[k].y + N[k].y * side, r, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }

  // ===== draw =====
  function draw() {
    const { ox, oy, u, vw, vh, dpr } = view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    if (sctx) {
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.clearRect(0, 0, vw, vh);
    }
    const X = (q) => ox + q.x * u;
    const Y = (q) => oy + q.y * u;

    const secs = [];
    for (let i = 1; i < PINS.length; i++) secs.push(sectionSamples(i));

    // shadow canvas
    if (sctx) {
      secs.forEach((S, i) => {
        ribbon(sctx, S, {
          seed: i + 1, w0: THREAD_START * u, w1: THREAD_END * u, wobble: THREAD_WOBBLE * u,
          color: SHADOW_COLOR, dx: SHADOW_DX * u, dy: SHADOW_DY * u, grain: false
        });
      });

      // pin shadows
      for (const p of PINS) {
        if (!(p.img.complete && p.img.naturalWidth)) continue;
        const q = pts[p.idx];
        const w = p.size * u;
        const h = (w * p.img.naturalHeight) / p.img.naturalWidth;
        const FAR = vw + w * 2;
        sctx.save();
        sctx.translate(X(q) - FAR, Y(q));
        sctx.rotate((p.ang * Math.PI) / 180);
        sctx.shadowColor = SHADOW_COLOR;
        sctx.shadowBlur = SHADOW_BLUR * u * dpr;
        sctx.shadowOffsetX = (FAR + SHADOW_DX * u) * dpr;
        sctx.shadowOffsetY = SHADOW_DY * u * dpr;
        sctx.drawImage(p.img, -w / 2, -h / 2, w, h);
        sctx.restore();
      }
    }

    // main canvas: thread, then pins
    secs.forEach((S, i) => {
      const seed = i + 1;
      // main line
      ribbon(ctx, S, {
        seed, w0: THREAD_START * u, w1: THREAD_END * u, wobble: THREAD_WOBBLE * u,
        color: THREAD_COLOR, dx: 0, dy: 0, grain: true
      });
      ctx.globalAlpha = 0.55;
      ribbon(ctx, S, {
        seed: seed + 101, w0: THREAD_START * u * 0.45, w1: THREAD_END * u * 0.6, wobble: THREAD_WOBBLE * u * 1.6,
        color: THREAD_COLOR, dx: 0, dy: 0, grain: false
      });
      ctx.globalAlpha = 1;
    });

    for (const p of PINS) {
      const q = pts[p.idx];
      if (p.img.complete && p.img.naturalWidth) {
        const w = p.size * u;
        const h = (w * p.img.naturalHeight) / p.img.naturalWidth;
        ctx.save();
        ctx.translate(X(q), Y(q));
        ctx.rotate((p.ang * Math.PI) / 180);
        ctx.drawImage(p.img, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
      if (DEBUG) {
        ctx.beginPath();
        ctx.arc(X(q), Y(q), p.rad * u, 0, Math.PI * 2);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'red';
        ctx.stroke();
      }
    }
  }

  // ===== main loop =====
  function isGone() {
    if (released < PINS.length) return false;
    const bottom = (view.vh - view.oy) / view.u + 0.2;
    return pts.every((q) => q.y > bottom);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    const r = card.getBoundingClientRect();
    view.ox = r.left; view.oy = r.top; view.u = r.width;

    acc += dt;
    while (acc >= STEP) { step(); acc -= STEP; }
    updateAngles(dt);
    draw();

    if (isGone()) {
      running = false;
      ctx.clearRect(0, 0, view.vw, view.vh);
      if (sctx) sctx.clearRect(0, 0, view.vw, view.vh);
      return;
    }
    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    acc = 0;
    requestAnimationFrame(frame);
  }

  // ===== layout =====
  function layout() {
    const r = card.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = canvas.clientWidth, vh = canvas.clientHeight;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    if (sCanvas) {
      sCanvas.width = canvas.width;
      sCanvas.height = canvas.height;
    }
    view = { ox: r.left, oy: r.top, u: r.width, vw, vh, dpr };
    if (released === 0) build();
  }

  // ===== input =====
  function pinAt(cx, cy) {
    for (let i = PINS.length - 1; i >= 0; i--) {
      const p = PINS[i];
      if (p.released) continue;
      const q = pts[p.idx];
      const r = Math.max(p.rad * view.u, 22);  // at least 22px so fingers can hit it
      if (Math.hypot(cx - (view.ox + q.x * view.u), cy - (view.oy + q.y * view.u)) <= r) return p;
    }
    return null;
  }

  // capture phase
  window.addEventListener('pointerdown', (e) => {
    if (document.body.classList.contains('scene-2')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = pinAt(e.clientX, e.clientY);
    if (!p) return;
    release(p);
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && pinAt(e.clientX, e.clientY)) {
      document.body.style.cursor = 'pointer';
    }
  });

  // dev shortcut
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'r') return;
    released = 0;
    build();
    start();
  });

  // ===== init =====
  layout();
  start();
  new ResizeObserver(layout).observe(card);
  window.addEventListener('resize', layout);
})();
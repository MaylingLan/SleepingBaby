// ==== whimsyLam: lovely Lam seal ====
(() => {
  // ===== DOM =====
  const frame = document.getElementById('prettyLam-card');
  const stuck = document.getElementById('LamsealStuck');
  const flapWrap = document.getElementById('LamsealPeel');
  const flap = document.getElementById('LamsealFlap');

  // ===== Peel settings =====
  const EDGE = 0.16;
  const PEEL_DONE = 0.45;
  const BIG = 6000;

  // ===== Physics =====
  const GRAVITY = 4.5; 
  const AIR_DRAG = 0.25;
  const SPIN_DRAG = 0.4;
  const MAX_THROW = 14;
  const THROW_SPIN = 35;
  const PEEL_KEEP = 0.35;

  // ===== helpers =====
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const size = () => ({ w: frame.offsetWidth, h: frame.offsetHeight });

  // ===== png alpha =====
  let alpha = null;
  let AW = 200, AH = 267;
  let box = { x0: 0, y0: 0, x1: 1, y1: 1 };

  function readAlpha() {
    AH = Math.max(1, Math.round(AW * stuck.naturalHeight / stuck.naturalWidth));
    const cv = document.createElement('canvas');
    cv.width = AW;
    cv.height = AH;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(stuck, 0, 0, AW, AH);
    try {
      alpha = ctx.getImageData(0, 0, AW, AH).data;
    } catch (err) {
      alpha = null;
      return;
    }
    let x0 = AW, y0 = AH, x1 = -1, y1 = -1;
    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        if (alpha[(y * AW + x) * 4 + 3] > 30) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 >= x0) box = { x0: x0 / AW, y0: y0 / AH, x1: (x1 + 1) / AW, y1: (y1 + 1) / AH };
  }

  function alphaAt(nx, ny) {
    if (nx < 0 || ny < 0 || nx >= 1 || ny >= 1) return 0;
    if (!alpha) return 255;
    const ix = Math.floor(nx * AW);
    const iy = Math.floor(ny * AH);
    return alpha[(iy * AW + ix) * 4 + 3];
  }

  // ===== state =====
  const S = {
    mode: 'stuck',
    busy: false,
    drag: null,
    g0: { x: 0, y: 0 },
    d: { x: 1, y: 0 },
    D: 0,
    span: 1,
    L: { a: 1, b: 0, d: 1 },
    T: { x: 0, y: 0 },
    angle: 0,
    v: { x: 0, y: 0 }, 
    omega: 0, 
    falling: false,
    samples: [] 
  };

  function local(e) {
    const r = frame.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  // ===== edge hit test =====
  function hitEdge(p) {
    const { w, h } = size();
    if (alphaAt(p.x / w, p.y / h) < 40) return null;

    const bx0 = box.x0 * w, bx1 = box.x1 * w;
    const by0 = box.y0 * h, by1 = box.y1 * h;
    const m = EDGE * Math.min(bx1 - bx0, by1 - by0);

    const nearL = p.x - bx0 < m, nearR = bx1 - p.x < m;
    const nearT = p.y - by0 < m, nearB = by1 - p.y < m;
    if (!(nearL || nearR || nearT || nearB)) return null;

    const dx = (nearL ? 1 : 0) - (nearR ? 1 : 0);
    const dy = (nearT ? 1 : 0) - (nearB ? 1 : 0);
    const len = Math.hypot(dx, dy);
    if (!len) return null;

    return {
      g0: { x: nearL ? bx0 : nearR ? bx1 : p.x, y: nearT ? by0 : nearB ? by1 : p.y },
      d: { x: dx / len, y: dy / len }
    };
  }

  // seal length along peel direction
  function spanAlong(g0, d) {
    const { w, h } = size();
    const xs = [box.x0 * w, box.x1 * w];
    const ys = [box.y0 * h, box.y1 * h];
    let max = 1;
    for (const x of xs) for (const y of ys) {
      max = Math.max(max, (x - g0.x) * d.x + (y - g0.y) * d.y);
    }
    return max;
  }

  // ===== loose piece =====
  function pieceCenter(tx, ty) {
    const { w, h } = size();
    const cx = ((box.x0 + box.x1) / 2) * w;
    const cy = ((box.y0 + box.y1) / 2) * h;
    return {
      x: S.L.a * cx + S.L.b * cy + tx * w,
      y: S.L.b * cx + S.L.d * cy + ty * w
    };
  }

  function hitLoose(p) {
    const { w, h } = size();
    const c = pieceCenter(S.T.x, S.T.y);
    const th = (-S.angle * Math.PI) / 180;
    const dx = p.x - c.x, dy = p.y - c.y;
    const ux = c.x + dx * Math.cos(th) - dy * Math.sin(th);
    const uy = c.y + dx * Math.sin(th) + dy * Math.cos(th);
    const vx = ux - S.T.x * w, vy = uy - S.T.y * w;
    const X = S.L.a * vx + S.L.b * vy;
    const Y = S.L.b * vx + S.L.d * vy;
    return alphaAt(X / w, Y / h) > 40;
  }

  // ===== render =====
  function render() {
    const { w } = size();

    // seal intact
    if (S.mode === 'stuck') {
      stuck.style.display = '';
      stuck.style.clipPath = 'none';
      flapWrap.style.display = 'none';
      return;
    }

    // seal fell off screen
    if (S.mode === 'gone') {
      stuck.style.display = 'none';
      flapWrap.style.display = 'none';
      return;
    }

    flapWrap.style.display = 'block';

    if (S.mode === 'loose') {
      const c = pieceCenter(S.T.x, S.T.y);
      stuck.style.display = 'none';
      flap.style.clipPath = 'none';
      flap.style.transform = `matrix(${S.L.a}, ${S.L.b}, ${S.L.b}, ${S.L.d}, ${S.T.x * w}, ${S.T.y * w})`;
      flapWrap.style.transformOrigin = `${c.x}px ${c.y}px`;
      flapWrap.style.transform = `rotate(${S.angle}deg)`;
      return;
    }

    const n = S.d, g = S.g0, D = S.D, c = D / 2;
    const C0 = { x: g.x + n.x * c, y: g.y + n.y * c };
    const t = { x: -n.y, y: n.x };

    const poly = (sign) => {
      const p1 = { x: C0.x + t.x * BIG, y: C0.y + t.y * BIG };
      const p2 = { x: C0.x - t.x * BIG, y: C0.y - t.y * BIG };
      const p3 = { x: p2.x + n.x * BIG * sign, y: p2.y + n.y * BIG * sign };
      const p4 = { x: p1.x + n.x * BIG * sign, y: p1.y + n.y * BIG * sign };
      return `polygon(${[p1, p2, p3, p4].map(p => `${p.x}px ${p.y}px`).join(',')})`;
    };

    stuck.style.display = c >= S.span ? 'none' : '';
    stuck.style.clipPath = poly(+1);
    flap.style.clipPath = poly(-1);

    const k = 2 * (g.x * n.x + g.y * n.y) + D;
    const a = 1 - 2 * n.x * n.x, b = -2 * n.x * n.y, d = 1 - 2 * n.y * n.y;
    flap.style.transform = `matrix(${a}, ${b}, ${b}, ${d}, ${k * n.x}, ${k * n.y})`;
    flapWrap.style.transformOrigin = '0 0';
    flapWrap.style.transform = 'none';
  }

  // ===== tween =====
  const easeOut = (k) => 1 - Math.pow(1 - k, 3);
  const easeIn = (k) => k * k;

  function tween(from, to, ms, step, done, ease = easeOut) {
    const t0 = performance.now();
    S.busy = true;
    (function tick(now) {
      const k = Math.min(1, (now - t0) / ms);
      step(from + (to - from) * ease(k));
      if (k < 1) requestAnimationFrame(tick);
      else { S.busy = false; if (done) done(); }
    })(t0);
  }

  // released too early: snap back
  function resetPeel() {
    tween(S.D, 0, 220, (v) => { S.D = v; render(); }, () => {
      S.mode = 'stuck';
      S.D = 0;
      render();
    });
  }

  // released late enough: finish peel, then fall
  function completePeel() {
    const target = 2 * S.span + 2;
    const dur = 260;
    const { w } = size();
    const exitSpeed = ((2 * (target - S.D)) / dur) * 1000 / w;

    tween(S.D, target, dur, (v) => { S.D = v; render(); }, () => {
      const n = S.d;
      const k = 2 * (S.g0.x * n.x + S.g0.y * n.y) + S.D;
      S.L = { a: 1 - 2 * n.x * n.x, b: -2 * n.x * n.y, d: 1 - 2 * n.y * n.y };
      S.T = { x: (k * n.x) / w, y: (k * n.y) / w };
      S.angle = 0;
      S.mode = 'loose';
      render();

      const sp = Math.min(MAX_THROW, exitSpeed * PEEL_KEEP);
      launch(n.x * sp, n.y * sp, (Math.random() * 2 - 1) * 60);
    }, easeIn);
  }

  // ===== physics for the loose piece =====
  let rafId = 0;
  let lastT = 0;

  function launch(vx, vy, omega) {
    S.v.x = vx;
    S.v.y = vy;
    S.omega = omega;
    S.falling = true;
    lastT = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(physicsStep);
  }

  function stopPhysics() {
    S.falling = false;
    cancelAnimationFrame(rafId);
  }

  // piece far outside the screen and remove it
  function isOutOfScreen() {
    const { w, h } = size();
    const r = frame.getBoundingClientRect();
    const c = pieceCenter(S.T.x, S.T.y);
    const radius = 0.5 * Math.hypot((box.x1 - box.x0) * w, (box.y1 - box.y0) * h);
    const x = r.left + c.x, y = r.top + c.y;
    return (
      y - radius > innerHeight ||
      y + radius < -innerHeight * 2 ||
      x + radius < -innerWidth ||
      x - radius > innerWidth * 2 
    );
  }

  function physicsStep(now) {
    if (!S.falling) return;
    const dt = Math.min(Math.max((now - lastT) / 1000, 0), 1 / 30);
    lastT = now;

    S.v.y += GRAVITY * dt;
    const drag = Math.max(0, 1 - AIR_DRAG * dt);
    S.v.x *= drag;
    S.v.y *= drag;
    S.omega *= Math.max(0, 1 - SPIN_DRAG * dt);

    S.T.x += S.v.x * dt;
    S.T.y += S.v.y * dt;
    S.angle += S.omega * dt;
    render();

    if (isOutOfScreen()) {
      S.falling = false;
      S.mode = 'gone';
      render();
      return;
    }
    rafId = requestAnimationFrame(physicsStep);
  }

  // dev shortcut
  function resetSeal() {
    stopPhysics();
    S.drag = null;
    S.busy = false;
    S.mode = 'stuck';
    S.D = 0;
    S.angle = 0;
    S.omega = 0;
    S.v.x = 0;
    S.v.y = 0;
    render();
  }
  window.resetSeal = resetSeal;
  window.addEventListener('keydown', (e) => { if (e.key === 'r') resetSeal(); });

  // ===== Pointer input =====
  window.addEventListener('pointerdown', (e) => {
    if (S.drag || S.busy) return;
    if (document.body.classList.contains('scene-2')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = local(e);

    if (S.mode === 'loose' && hitLoose(p)) {
      // catch piece mid-air
      stopPhysics();
      S.v.x = 0; S.v.y = 0; S.omega = 0;
      S.samples = [{ t: performance.now(), x: e.clientX, y: e.clientY }];
      S.drag = { id: e.pointerId, type: 'loose', sx: e.clientX, sy: e.clientY, Tx: S.T.x, Ty: S.T.y };
    } else if (S.mode === 'stuck') {
      // start peeling from edge
      const hit = hitEdge(p);
      if (!hit) return;
      S.g0 = hit.g0;
      S.d = hit.d;
      S.span = spanAlong(hit.g0, hit.d);
      S.D = 0;
      S.mode = 'peeling';
      S.drag = { id: e.pointerId, type: 'peel', sx: p.x, sy: p.y };
    } else {
      return;
    }

    try { document.body.setPointerCapture(e.pointerId); } catch (err) {}
    document.body.style.cursor = 'grabbing';
    e.preventDefault();
  });

  window.addEventListener('pointermove', (e) => {
    const dr = S.drag;

    if (!dr) {
      if (S.busy) return;
      const p = local(e);
      const canGrab = (S.mode === 'stuck' && hitEdge(p)) || (S.mode === 'loose' && hitLoose(p));
      document.body.style.cursor = canGrab ? 'grab' : '';
      return;
    }
    if (dr.id !== e.pointerId) return;

    if (dr.type === 'peel') {

      const p = local(e);
      const s = (p.x - dr.sx) * S.d.x + (p.y - dr.sy) * S.d.y;
      S.D = clamp(s, 0, 2 * S.span);
    } else {

      const { w } = size();
      const x = clamp(e.clientX, 8, innerWidth - 8);
      const y = clamp(e.clientY, 8, innerHeight - 8);
      const nowT = performance.now();
      S.samples.push({ t: nowT, x, y });
      while (S.samples.length > 2 && nowT - S.samples[0].t > 100) S.samples.shift(); // keep last 100ms
      S.T.x = dr.Tx + (x - dr.sx) / w;
      S.T.y = dr.Ty + (y - dr.sy) / w;
    }
    render();
  });

  function endDrag(e) {
    const dr = S.drag;
    if (!dr || dr.id !== e.pointerId) return;
    S.drag = null;
    document.body.style.cursor = '';

    if (dr.type === 'peel') {
      if (S.D / 2 / S.span >= PEEL_DONE) completePeel();
      else resetPeel();
    } else if (dr.type === 'loose') {
  
      const { w } = size();
      const s = S.samples;
      const first = s[0], last = s[s.length - 1];
      const dt = last.t - first.t;
      let vx = 0, vy = 0;

      if (s.length >= 2 && dt > 8 && performance.now() - last.t < 80) {
        vx = ((last.x - first.x) / dt) * 1000 / w;
        vy = ((last.y - first.y) / dt) * 1000 / w;
      }
      const sp = Math.hypot(vx, vy);
      if (sp > MAX_THROW) { vx *= MAX_THROW / sp; vy *= MAX_THROW / sp; }
      launch(vx, vy, vx * THROW_SPIN + (Math.random() * 2 - 1) * 20);
    }
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  // ===== resize =====
  window.addEventListener('resize', () => {
    if (S.mode === 'peeling') { S.drag = null; S.D = 0; S.mode = 'stuck'; }
    render();
  });

  // ===== init =====
  window.LamSeal = { isPeeled: () => S.mode === 'loose' || S.mode === 'gone' };
  if (stuck.complete && stuck.naturalWidth) readAlpha();
  else stuck.addEventListener('load', readAlpha);
  render();
})();
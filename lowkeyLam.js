// ===== eyeshadow palette: lowkey Lam =====
(() => {
  const layer = document.getElementById('lowkeyLam');
  const palette = document.getElementById('eyeshadowpalette');
  if (!layer || !palette) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ===== settings =====
  const SIZE = 0.40;
  const SIZE_PORTRAIT = 0.60;
  const PAD = 8;
  const FLY_MS = 1100;
  const SPIN_TURNS = 1.5;
  const GRAVITY = 0.8;
  const AIR_DRAG = 0.5;
  const THROW_MIN = 0.35;
  const THROW_MAX = 3.5;
  const SPIN_GAIN = 0.12;

  const THORNE = [
    { key: 'lowkeydevil',     x: 0.294, y: 0.43, rot: -8.8, z: 1, delay: 300 },
    { key: 'lowkeyfriends',   x: 0.47,  y: 0.55, rot: 18.3, z: 2, delay: 150 },
    { key: 'strawberrypocky', x: 0.706, y: 0.45, rot: 7.2,  z: 3, delay: 0 }
  ];

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  let W = 0, H = 0, S = 0, pw = 0, zTop = 20;

  // shared stack counter for the next parts (letter, film, message)
  window.LamLowkey = { nextZ: () => ++zTop };

  const items = THORNE.map((cfg) => {
    const el = layer.querySelector(`[data-key="${cfg.key}"]`);
    return { ...cfg, el, text: el.querySelector('.lowkeytext'),
             cx: 0, cy: 0, dx: 0, dy: 0, r: cfg.rot,
             vx: 0, vy: 0, om: 0, raf: 0,
             state: 'away', entering: false, drag: null };
  });

  function apply(it) {
    it.el.style.setProperty('--dx', it.dx + 'px');
    it.el.style.setProperty('--dy', it.dy + 'px');
    it.el.style.setProperty('--rot', it.r + 'deg');
  }

    const TEXT_SCALE = 0.9;
    
  function fit(el) {
    let lo = 5, hi = Math.max(8, pw * 0.05);
    el.style.fontSize = hi + 'px';
    if (el.scrollHeight > el.clientHeight + 1) {
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        el.style.fontSize = mid + 'px';
        if (el.scrollHeight > el.clientHeight + 1) hi = mid; else lo = mid;
      }
      hi = lo;
    }
    el.style.fontSize = (hi * TEXT_SCALE) + 'px';
  }

  // ===== layout =====
  function layout() {
    W = document.documentElement.clientWidth;
    H = window.innerHeight;
    S = Math.min(W, H);
    const portrait = W < H;
    pw = S * (portrait ? SIZE_PORTRAIT : SIZE);
    layer.style.setProperty('--pw', pw + 'px');

    const mx = (pw / 2 + PAD) / W;
    items.forEach((it) => {
      const x = clamp(it.x, mx, 1 - mx);
      const y = portrait ? 0.2 + ((it.y - 0.43) / 0.12) * 0.2 : it.y;
      it.cx = x * W;
      it.cy = y * H;
      it.el.style.setProperty('--x', x);
      it.el.style.setProperty('--y', y);
      fit(it.text);
    });
  }

  // ===== tag =====
  const tag = palette.querySelector('.Thorne-tag:not(.shade)');
  const prev = tag && tag.previousElementSibling;
  const shade = prev && prev.classList.contains('shade') ? prev : null;

  const busy = () => items.some((it) => it.state !== 'away');
  function updateTag() {
    const b = busy();
    if (tag) { tag.classList.toggle('is-busy', b); tag.setAttribute('aria-disabled', String(b)); }
    if (shade) shade.classList.toggle('is-busy', b);
  }

  // ===== fly in =====
  function launch(it) {
    cancelAnimationFrame(it.raf);
    it.dx = 0; it.dy = 0; it.r = it.rot;
    apply(it);
    it.el.style.setProperty('--z', it.z);
    it.el.classList.remove('is-away');
    it.state = 'idle';
    it.entering = true;

    const sx = -pw * 0.8 - it.cx;
    const sy = -pw * 0.8 - it.cy;
    const frames = calm
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [
          { transform: `translate(${sx}px, ${sy}px) rotate(${it.rot - 360 * SPIN_TURNS}deg)` },
          { transform: `translate(0px, 0px) rotate(${it.rot}deg)` }
        ];
    const a = it.el.animate(frames, {
      duration: calm ? 300 : FLY_MS, delay: it.delay,
      easing: 'cubic-bezier(0.18, 0.8, 0.25, 1)', fill: 'backwards'
    });
    a.onfinish = () => { it.entering = false; };
  }

  function launchThorne() {
    if (busy()) return;
    items.forEach(launch);
    updateTag();
  }

  if (tag) {
    tag.classList.add('is-link');
    tag.setAttribute('role', 'button');
    tag.tabIndex = 0;
    tag.addEventListener('click', launchThorne);
    tag.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launchThorne(); }
    });
  }

  // ===== throw =====
  function outside(it) {
    const m = Math.max(pw, it.el.offsetHeight);
    const cx = it.cx + it.dx, cy = it.cy + it.dy;
    return cx < -m || cx > W + m || cy < -m || cy > H + m;
  }

  function retire(it) {
    it.state = 'away';
    it.el.classList.add('is-away');
    updateTag();
  }

  function fly(it, vx, vy) {
    it.state = 'flying';
    it.vx = vx; it.vy = vy;
    it.om = clamp(vx * SPIN_GAIN, -420, 420);
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      it.vy += GRAVITY * S * dt;
      const k = Math.max(0, 1 - AIR_DRAG * dt);
      it.vx *= k; it.vy *= k; it.om *= k;
      it.dx += it.vx * dt; it.dy += it.vy * dt; it.r += it.om * dt;
      apply(it);
      if (outside(it)) { retire(it); return; }
      it.raf = requestAnimationFrame(step);
    };
    it.raf = requestAnimationFrame(step);
  }

  // ===== drag =====
  items.forEach((it) => {
    it.el.addEventListener('pointerdown', (e) => {
      if (it.entering || it.drag || it.state === 'away') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cancelAnimationFrame(it.raf);                 // catch it mid-air
      it.state = 'idle';
      it.el.setPointerCapture(e.pointerId);
      it.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: it.dx, dy: it.dy,
                  s: [{ t: performance.now(), x: e.clientX, y: e.clientY }] };
      it.el.style.setProperty('--z', ++zTop);       // dragged item comes to the front
      it.el.classList.add('is-dragging');
      e.preventDefault();
    });

    it.el.addEventListener('pointermove', (e) => {
      const d = it.drag;
      if (!d || d.id !== e.pointerId) return;
      const x = clamp(e.clientX, PAD, W - PAD), y = clamp(e.clientY, PAD, H - PAD);
      const t = performance.now();
      d.s.push({ t, x, y });
      while (d.s.length > 2 && t - d.s[0].t > 100) d.s.shift();
      it.dx = d.dx + (x - d.sx);
      it.dy = d.dy + (y - d.sy);
      apply(it);
    });

    const up = (e) => {
      const d = it.drag;
      if (!d || d.id !== e.pointerId) return;
      it.drag = null;
      it.el.classList.remove('is-dragging');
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
    it.el.addEventListener('pointerup', up);
    it.el.addEventListener('pointercancel', up);
  });

  // ===== init =====
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  window.addEventListener('resize', layout);
})();
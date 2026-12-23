// ===== eyeshadow palette =====
(() => {
  const root = document.getElementById('eyeshadowpalette');
  const dustCv = document.getElementById('dustLam');
  if (!root || !dustCv) return;
  const celestial = document.getElementById('celestialLam');
  const card = document.getElementById('prettyLam-card');
  const body = document.body;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ===== settings =====
  const IMG_DIR = 'cuteLamimages/';
  const IMG_EXT = '.png';
  const FADE_MS = 500;
  const SWITCH_LOCK_MS = 1150;
  const WHEEL_THRESHOLD = 30;
  const SWIPE_MIN = 60;
  const DUST_COUNT = 44;

  // first main photos
  const PANS = {
    gildedpane:     { dust: '#A2938C', photos: ['Thorneinashes', 'Thorne_vivamagenta', 'Thorne_thealchemist', 'babyThorne'] },
    velvetpane:     { dust: '#ADA08E', photos: ['Thornecollage', 'Thorne_weirdcore', 'ThorneThorne', 'Thornehomie'] },
    lazulitessera:  { dust: '#5E4D3C', photos: ['Thornecrown', 'Thornecbg'] },
    roselletessera: { dust: '#701415', photos: ['Thorneslpbb', 'Thornerose', 'Thornesleeping', 'Thorneinabox'] },
    stardustorb:    { dust: '#9EB6B7', photos: ['SleepingBaby'] },
    glimmerorb:     { dust: '#3C2F27', photos: ['rosemessage'] }
  };
  const FOCUS = {};
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const inScene3 = () => body.classList.contains('scene-3');
  const canUse = () => body.classList.contains('scene-2') && body.classList.contains('scene-1-done');

  // ===== tags =====
  root.querySelectorAll('.luminousLam-tag').forEach((t) => {
    const s = t.cloneNode(true);
    s.classList.add('shade');
    s.setAttribute('aria-hidden', 'true');
    t.before(s);
  });

  // ===== photos =====
  for (const name in PANS) {
    const p = PANS[name];
    p.cell = root.querySelector(`[data-pan="${name}"]`);
    p.pan = p.cell.querySelector('.dreampan');
    p.box = p.cell.querySelector('.pan-photos');
    p.i = 0;
    p.busy = false;
    p.imgs = p.photos.map((file, i) => {
      const img = new Image();
      img.className = 'pan-photo';
      img.alt = '';
      img.draggable = false;
      if (FOCUS[file]) img.style.objectPosition = FOCUS[file];
      const src = IMG_DIR + file + IMG_EXT;
      if (i === 0) { img.src = src; img.classList.add('is-on'); }
      else img.dataset.src = src;
      p.box.appendChild(img);
      return img;
    });
  }

  let extrasLoaded = false;
  function loadExtras() {
    if (extrasLoaded) return;
    extrasLoaded = true;
    root.querySelectorAll('img[data-src]').forEach((img) => {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    });
  }

  function hideNow(el) {
    el.style.transition = 'none';
    el.classList.remove('is-on', 'is-prev');
    void el.offsetWidth;
    el.style.transition = '';
  }

  function advance(p) {
    if (p.imgs.length < 2 || p.busy) return;
    const cur = p.imgs[p.i];
    p.i = (p.i + 1) % p.imgs.length;
    const next = p.imgs[p.i];
    cur.classList.remove('is-on');
    cur.classList.add('is-prev');
    next.classList.remove('is-prev');
    next.classList.add('is-on');
    p.busy = true;
    setTimeout(() => { hideNow(cur); p.busy = false; }, calm ? 0 : FADE_MS + 30);
  }

  // ===== dust =====
  const dctx = dustCv.getContext('2d');
  let dpr = 1, DW = 0, DH = 0, U = 600;
  let parts = [], dRaf = 0, dLast = 0;
  const sprites = {};

  function sizeDust() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    DW = innerWidth; DH = innerHeight;
    dustCv.width = Math.round(DW * dpr);
    dustCv.height = Math.round(DH * dpr);
  }

  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };

  function sprite(hex) {
    if (sprites[hex]) return sprites[hex];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, rgba(hex, 1));
    grd.addColorStop(0.28, rgba(hex, 0.9));
    grd.addColorStop(1, rgba(hex, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return (sprites[hex] = c);
  }

  function star(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = rot + (i * Math.PI) / 4;
      const rr = i % 2 ? r * 0.28 : r;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  function burst(x, y, hex) {
    if (calm) return;
    const spr = sprite(hex);
    const k = U / 600;
    for (let i = 0; i < DUST_COUNT; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(40, 260) * (Math.random() < 0.18 ? 1.7 : 1) * k;
      parts.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - rand(0, 30) * k,
        t: 0, max: rand(1.0, 1.9),
        s: rand(0.008, 0.026) * U,
        ph: rand(0, 6.28), fr: rand(9, 20),
        star: Math.random() < 0.3,
        rot: rand(0, 6.28), spin: rand(-2, 2),
        spr, hex
      });
    }
    if (!dRaf) { dLast = performance.now(); dRaf = requestAnimationFrame(dustTick); }
  }

  function dustTick(now) {
    const dt = Math.min((now - dLast) / 1000, 0.05);
    dLast = now;
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dctx.clearRect(0, 0, DW, DH);

    parts = parts.filter((p) => (p.t += dt) < p.max);
    const damp = Math.exp(-2.4 * dt);
    const lift = 14 * (U / 600);
    for (const p of parts) {
      p.vx *= damp;
      p.vy = p.vy * damp - lift * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      const life = p.t / p.max;
      const tw = 0.55 + 0.45 * Math.sin(p.t * p.fr + p.ph);
      dctx.globalAlpha = clamp(Math.pow(1 - life, 1.3) * tw, 0, 1);
      if (p.star) { dctx.fillStyle = p.hex; star(dctx, p.x, p.y, p.s * 0.9, p.rot); }
      else dctx.drawImage(p.spr, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
    }
    dctx.globalAlpha = 1;
    dRaf = parts.length ? requestAnimationFrame(dustTick) : 0;
  }

  // ===== click on a pan: dust effect =====
  function activatePan(name, x, y) {
    const p = PANS[name];
    burst(x, y, p.dust);
    advance(p);
  }

  let suppressClickUntil = 0;

  root.addEventListener('click', (e) => {
    if (performance.now() < suppressClickUntil) return;
    const pan = e.target.closest('.dreampan');
    if (pan) activatePan(pan.parentElement.dataset.pan, e.clientX, e.clientY);
  });

  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const pan = e.target.closest('.dreampan');
    if (!pan) return;
    e.preventDefault();
    const r = pan.getBoundingClientRect();
    activatePan(pan.parentElement.dataset.pan, r.left + r.width / 2, r.top + r.height / 2);
  });

  // ===== glimmerorb: metallic light follows the pointer, or the phone's tilt =====
  const metalPan = root.querySelector('[data-pan="glimmerorb"] .dreampan');
  const m = { x: 0.5, y: 0.4, tx: 0.5, ty: 0.4 };
  let lastInput = 0, mRaf = 0, mLast = 0, tiltBase = null;

  function paintMetal() {
    metalPan.style.setProperty('--mx', (m.x * 100).toFixed(1) + '%');
    metalPan.style.setProperty('--my', (m.y * 100).toFixed(1) + '%');
    metalPan.style.setProperty('--ang', (m.x * 160 + m.y * 80).toFixed(1) + 'deg');
    metalPan.style.setProperty('--gx', ((0.5 - m.x) * 18).toFixed(1) + 'px');
    metalPan.style.setProperty('--gy', ((0.5 - m.y) * 18).toFixed(1) + 'px');
  }

  function metalTick(now) {
    const dt = Math.min((now - mLast) / 1000, 0.05);
    mLast = now;
    if (now - lastInput > 2800) {
      m.tx = 0.5 + 0.3 * Math.sin(now / 2400);
      m.ty = 0.4 + 0.2 * Math.cos(now / 3300);
    }
    const k = 1 - Math.exp(-dt * 7);
    m.x += (m.tx - m.x) * k;
    m.y += (m.ty - m.y) * k;
    paintMetal();
    mRaf = requestAnimationFrame(metalTick);
  }

  function startMetal() {
    if (!metalPan) return;
    if (calm) { paintMetal(); return; }
    if (mRaf) return;
    tiltBase = null;
    mLast = performance.now();
    mRaf = requestAnimationFrame(metalTick);
  }
  function stopMetal() { cancelAnimationFrame(mRaf); mRaf = 0; }

  window.addEventListener('pointermove', (e) => {
    if (!metalPan || !inScene3() || calm) return;
    const r = metalPan.getBoundingClientRect();
    m.tx = clamp((e.clientX - r.left) / r.width, -0.4, 1.4);
    m.ty = clamp((e.clientY - r.top) / r.height, -0.4, 1.4);
    lastInput = performance.now();
  });

  function onTilt(e) {
    if (!inScene3() || calm || e.gamma == null || e.beta == null) return;
    if (tiltBase === null) tiltBase = e.beta;
    m.tx = clamp(0.5 + e.gamma / 60, -0.2, 1.2);
    m.ty = clamp(0.5 + (e.beta - tiltBase) / 60, -0.2, 1.2);
    lastInput = performance.now();
  }

  // ios and android, adaption
  const needsPerm = typeof DeviceOrientationEvent !== 'undefined' &&
                    typeof DeviceOrientationEvent.requestPermission === 'function';
  let askedTilt = false;
  if ('DeviceOrientationEvent' in window && !needsPerm) addEventListener('deviceorientation', onTilt);
  root.addEventListener('click', () => {
    if (!needsPerm || askedTilt) return;
    askedTilt = true;
    DeviceOrientationEvent.requestPermission()
      .then((s) => { if (s === 'granted') addEventListener('deviceorientation', onTilt); })
      .catch(() => {});
  });

  // ===== scene switching: celestialLam n eyeshadowpalette =====
  let locked = false;
  function lock() { locked = true; setTimeout(() => { locked = false; }, SWITCH_LOCK_MS); }

  function toScene3() {
    if (!canUse() || inScene3() || locked) return;
    lock();
    if (celestial) celestial.click();
    loadExtras();
    layout();
    root.setAttribute('aria-hidden', 'false');
    body.classList.add('scene-3');
    startMetal();
    window.dispatchEvent(new CustomEvent('lam:scene3'));
  }

  function toScene2() {
    if (!inScene3() || locked) return;
    lock();
    body.classList.remove('scene-3');
    root.setAttribute('aria-hidden', 'true');
    stopMetal();
  }

  let lastWheel = 0, fired = false, acc = 0;
  window.addEventListener('wheel', (e) => {
    // FIX: scrolling the message textarea or the letter must not change scene
    if (e.target.closest && e.target.closest('textarea, .lowkeyLetter')) return;
    if (!canUse()) return;
    const now = performance.now();
    if (now - lastWheel > 220) { fired = false; acc = 0; }
    lastWheel = now;
    if (fired) return;
    acc += e.deltaY;
    if (Math.abs(acc) < WHEEL_THRESHOLD) return;
    fired = true;
    if (acc > 0) toScene3(); else toScene2();
  }, { passive: true });

  let t0 = null;
  window.addEventListener('touchstart', (e) => {
    // FIX: correct class names (.msgPart / .msgPhoto) + the two corner buttons
    if (e.target.closest && e.target.closest('.lowkeyItem, .lowkeyLetter, .msgPart, .msgPhoto, .lamBtn')) { t0 = null; return; }
    const t = e.changedTouches[0];
    t0 = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  window.addEventListener('touchend', (e) => {
    if (!t0 || !canUse()) { t0 = null; return; }
    const t = e.changedTouches[0];
    const dx = t.clientX - t0.x, dy = t.clientY - t0.y;
    t0 = null;
    if (Math.abs(dy) >= SWIPE_MIN && Math.abs(dy) > Math.abs(dx) * 1.4) {
      suppressClickUntil = performance.now() + 400;       // a swipe is not a tap
      if (dy < 0) toScene3(); else toScene2();
    }
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('textarea, input')) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') toScene3();
    if (e.key === 'ArrowUp' || e.key === 'PageUp') toScene2();
  });

  // ===== layout =====
  function layout() {
    U = (card && card.offsetWidth) || innerWidth * 0.3;
    root.style.setProperty('--u', U + 'px');
    sizeDust();
  }

  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  if (card) new ResizeObserver(layout).observe(card);
  window.addEventListener('resize', layout);
})();
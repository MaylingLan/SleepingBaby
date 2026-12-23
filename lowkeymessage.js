// ===== eyeshadow palette: rosemessage-tag, lowkey message =====
(() => {
  const layer = document.getElementById('lowkeyLam');
  const palette = document.getElementById('eyeshadowpalette');
  const msg = document.getElementById('lowkeymessage');
  if (!layer || !palette || !msg) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LK = window.LamLowkey || (() => { let z = 20; return { nextZ: () => ++z }; })();

  // ===== settings =====
  const ACCESS_KEY = '48b39c3d-2b61-4fa8-929e-07d3c9b08cf0';
  const ENDPOINT = 'https://api.web3forms.com/submit';
  const SUBJECT = 'New message from your portfolio';
  const MAX_WORDS = 300;
  const SIZE = 0.40;
  const SIZE_PORTRAIT = 0.60;
  const ENV_RATIO = 1.1;
  const ENV_SHOW = 0.75;
  const PAD = 8;
  const GRAVITY = 0.8, AIR_DRAG = 0.5, THROW_MIN = 0.35, THROW_MAX = 3.5, SPIN_GAIN = 0.12;
  const ERROR_MS = 3500;
  const SEND_TIMEOUT_MS = 12000;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rad = (d) => (d * Math.PI) / 180;
  const easeOut = (k) => 1 - Math.pow(1 - k, 3);
  const easeIn = (k) => k * k;
  const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const D = (ms) => (calm ? 0 : ms);

  function tween(ms, ease, step) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const tick = (now) => {
        const k = ms ? Math.min(1, (now - t0) / ms) : 1;
        step(ease(k), k);
        if (k < 1) requestAnimationFrame(tick); else resolve();
      };
      requestAnimationFrame(tick);
    });
  }

  // ===== elements =====
  const back = msg.querySelector('.msgBack');
  const flapPos = msg.querySelector('.msgFlapPos');
  const pocket = msg.querySelector('.msgPocket');
  const waxPart = msg.querySelector('.msgWaxPart');
  const photoEl = document.getElementById('msgPhoto');
  const ta = document.getElementById('msgText');
  const plane = document.getElementById('msgPlane');
  const errEl = document.getElementById('msgError');

  // ===== state =====
  let W = 0, H = 0, S = 0, Psz = 400, Esz = 440, busy = false;
  const Z = { b: 0, p: 0, f: 0, fl: 0, w: 0 };
  // E = envelope (x, y = centre, r = rotation in degrees, fa = flap angle: 180 open, 0 closed)
  const E = { x: 0, y: 0, r: 0, fa: 180, vx: 0, vy: 0, om: 0, raf: 0, state: 'away', drag: null };
  // P = photo. When docked it follows the envelope; rel* = offset from the envelope centre, in photo sizes
  const P = { x: 0, y: 0, r: 0, relx: 0, rely: 0, relr: 0, docked: false, vx: 0, vy: 0, om: 0, raf: 0, state: 'away', drag: null };

  // ===== render =====
  function photoPose() {
    if (!P.docked) return { x: P.x, y: P.y, r: P.r };
    const a = rad(E.r), c = Math.cos(a), s = Math.sin(a);
    return {
      x: E.x + (P.relx * c - P.rely * s) * Psz,
      y: E.y + (P.relx * s + P.rely * c) * Psz,
      r: E.r + P.relr
    };
  }
  function renderPhoto() {
    const p = photoPose();
    photoEl.style.setProperty('--px', p.x + 'px');
    photoEl.style.setProperty('--py', p.y + 'px');
    photoEl.style.setProperty('--pr', p.r + 'deg');
  }
  function renderEnv() {
    msg.style.setProperty('--ex', E.x + 'px');
    msg.style.setProperty('--ey', E.y + 'px');
    msg.style.setProperty('--er', E.r + 'deg');
    if (P.docked) renderPhoto();
  }
  function applyZ() {
    back.style.zIndex = Z.b;
    flapPos.style.zIndex = E.fa < 179.5 ? Z.fl : Z.b;
    photoEl.style.zIndex = Z.p;
    pocket.style.zIndex = Z.f;
    waxPart.style.zIndex = Z.w;
  }
  function setFlap() {
    flapPos.style.setProperty('--fa', E.fa + 'deg');
    applyZ();
  }
  function setWax(v) {
    waxPart.style.setProperty('--wax', v);
    waxPart.style.setProperty('--waxs', 1.25 - 0.25 * v);
  }
  // order from the back: back < photo when docked < pocket < closed flap < wax
  function stackEnv() {
    Z.b = LK.nextZ();
    if (P.docked) Z.p = LK.nextZ();
    Z.f = LK.nextZ();
    Z.fl = LK.nextZ();
    Z.w = LK.nextZ();
    applyZ();
  }

  // ===== layout =====
  function layout() {
    const nW = document.documentElement.clientWidth, nH = window.innerHeight;
    const sx = W ? nW / W : 1, sy = H ? nH / H : 1;
    W = nW; H = nH; S = Math.min(W, H);
    Psz = S * (W < H ? SIZE_PORTRAIT : SIZE);
    Esz = Psz * ENV_RATIO;
    msg.style.setProperty('--P', Psz + 'px');
    msg.style.setProperty('--E', Esz + 'px');
    E.x *= sx; E.y *= sy; P.x *= sx; P.y *= sy;
    if (E.state !== 'away') renderEnv();
    if (P.state !== 'away') renderPhoto();
  }

  // ===== tag =====
  const tag = palette.querySelector('.rosemessage-tag:not(.shade)');
  const prevEl = tag && tag.previousElementSibling;
  const shade = prevEl && prevEl.classList.contains('shade') ? prevEl : null;
  function updateTag() {
    const off = busy || (E.state !== 'away' && P.state !== 'away');
    if (tag) { tag.classList.toggle('is-busy', off); tag.setAttribute('aria-disabled', String(off)); }
    if (shade) shade.classList.toggle('is-busy', off);
    plane.classList.toggle('is-off', busy || E.state === 'away');
  }

  // ===== retire: thrown off screen =====
  function retirePhoto() {
    cancelAnimationFrame(P.raf);
    P.state = 'away';
    P.docked = false;
    photoEl.classList.add('is-away');
    ta.value = '';
    ta.blur();
    updateTag();
  }
  function retireEnv() {
    cancelAnimationFrame(E.raf);
    E.state = 'away';
    msg.classList.add('env-away');
    if (P.docked && P.state !== 'away') retirePhoto();
    updateTag();
  }
  const envGone = () => { const r = Esz * 0.75; return E.x < -r || E.x > W + r || E.y < -r || E.y > H + r; };
  const photoGone = () => { const r = Psz * 0.75; return P.x < -r || P.x > W + r || P.y < -r || P.y > H + r; };
  E.render = renderEnv; E.gone = envGone; E.retire = retireEnv;
  P.render = renderPhoto; P.gone = photoGone; P.retire = retirePhoto;

  // ===== Throw =====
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
      it.x += it.vx * dt; it.y += it.vy * dt; it.r += it.om * dt;
      it.render();
      if (it.gone()) { it.retire(); return; }
      it.raf = requestAnimationFrame(step);
    };
    it.raf = requestAnimationFrame(step);
  }

  function attachDrag(targets, it, opts = {}) {
    targets.forEach((target) => {
      target.addEventListener('pointerdown', (e) => {
        if (busy || it.drag || it.state === 'away') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (opts.ignore && e.target.closest(opts.ignore)) return;
        cancelAnimationFrame(it.raf);                  // catch it mid-air
        it.state = 'idle';
        if (opts.onGrab) opts.onGrab();
        target.setPointerCapture(e.pointerId);
        it.drag = { id: e.pointerId, target, sx: e.clientX, sy: e.clientY, x: it.x, y: it.y,
                    s: [{ t: performance.now(), x: e.clientX, y: e.clientY }] };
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
        it.x = d.x + (x - d.sx);
        it.y = d.y + (y - d.sy);
        it.render();
      });
      const up = (e) => {
        const d = it.drag;
        if (!d || d.id !== e.pointerId) return;
        it.drag = null;
        d.target.classList.remove('is-dragging');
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
    });
  }

  attachDrag(
    [back.querySelector('.msgShape'), pocket.querySelector('.msgShape'), ...flapPos.querySelectorAll('.msgFace')],
    E,
    { onGrab: stackEnv }
  );
  attachDrag([photoEl], P, {
    ignore: 'textarea, button',
    onGrab: () => {
      const p = photoPose();
      P.x = p.x; P.y = p.y; P.r = p.r;
      P.docked = false;
      Z.p = LK.nextZ();
      applyZ();
    }
  });

  // ===== tag click =====
  function prepPhoto() {
    ta.value = '';
    ta.readOnly = false;
    ta.scrollTop = 0;
    hideError();
    P.docked = true;
    P.relx = 0; P.rely = 0; P.relr = 0;
    P.state = 'idle';
    photoEl.classList.remove('is-away');
  }

  async function launch() {
    if (busy) return;
    const needEnv = E.state === 'away';
    const needPhoto = P.state === 'away';
    if (!needEnv && !needPhoto) return;
    busy = true;
    updateTag();

    if (needEnv) {
      const yEnd = H - Esz * (ENV_SHOW - 0.5);
      const y0 = H + Esz;
      E.x = W / 2; E.y = y0; E.r = 0; E.fa = 180;
      setFlap(); setWax(0);
      msg.classList.remove('env-away');
      E.state = 'idle';
      if (needPhoto) prepPhoto();
      stackEnv();
      if (!needPhoto && P.state !== 'away') { Z.p = LK.nextZ(); applyZ(); }
      renderEnv();
      await tween(D(650), easeOut, (e) => { E.y = y0 + (yEnd - y0) * e; renderEnv(); });
    }
    if (needPhoto) {
      if (!needEnv) { prepPhoto(); stackEnv(); renderEnv(); }
      await tween(D(650), easeOut, (e) => { P.rely = -0.5 * e; renderPhoto(); });
    }
    busy = false;
    updateTag();
  }

  if (tag) {
    tag.classList.add('is-link');
    tag.setAttribute('role', 'button');
    tag.tabIndex = 0;
    tag.addEventListener('click', launch);
    tag.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launch(); }
    });
  }

  // ===== writing =====
  function limitWords(s, max) {
    const re = /\S+/g;
    let m, n = 0;
    while ((m = re.exec(s))) { if (++n > max) return s.slice(0, m.index); }
    return s;
  }
  ta.addEventListener('input', () => {
    const cut = limitWords(ta.value, MAX_WORDS);
    if (cut !== ta.value) { ta.value = cut; ta.setSelectionRange(cut.length, cut.length); }
  });
  ta.addEventListener('keydown', (e) => e.stopPropagation());
  ta.addEventListener('wheel', (e) => {
    if (ta.scrollHeight > ta.clientHeight + 1) e.stopPropagation();
  }, { passive: true });

  let errTimer = 0;
  function showError(t) {
    errEl.textContent = t;
    errEl.classList.add('is-on');
    clearTimeout(errTimer);
    errTimer = setTimeout(hideError, ERROR_MS);
  }
  function hideError() { errEl.classList.remove('is-on'); }
  function wiggle() {
    if (calm || !plane.animate) return;
    plane.animate(
      [{ translate: '0 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '-3px 0' }, { translate: '0 0' }],
      { duration: 320 }
    );
  }

  // ===== Send =====
  async function post(text) {
    if (!ACCESS_KEY) throw new Error('no key');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), SEND_TIMEOUT_MS);
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: ACCESS_KEY, subject: SUBJECT, from_name: 'Portfolio: send me', message: text, botcheck: '' }),
        signal: ctrl.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || 'failed');
    } finally {
      clearTimeout(timer);
    }
  }

  // photo goes back into the envelope and slides down inside it
  async function dockPhoto() {
    const top = -(Esz / 2 + Psz / 2) / Psz; 
    if (!P.docked) {
      const p0 = photoPose();
      const a = rad(E.r), c = Math.cos(a), s = Math.sin(a);
      const tx = E.x - top * Psz * s, ty = E.y + top * Psz * c;
      const dr = (((E.r - p0.r) % 360) + 540) % 360 - 180;  // shortest turn
      Z.p = LK.nextZ(); applyZ();
      await tween(D(480), easeInOut, (e) => {
        P.x = p0.x + (tx - p0.x) * e;
        P.y = p0.y + (ty - p0.y) * e;
        P.r = p0.r + dr * e;
        renderPhoto();
      });
      P.docked = true;
      P.relx = 0; P.rely = top; P.relr = 0;
      stackEnv();
      renderEnv();
    }
    const y0 = P.rely, x0 = P.relx, r0 = P.relr;
    await tween(D(520), easeInOut, (e) => {
      P.rely = y0 * (1 - e); P.relx = x0 * (1 - e); P.relr = r0 * (1 - e);
      renderPhoto();
    });
  }

  async function send() {
    if (busy || E.state === 'away' || P.state === 'away') return;
    const text = ta.value.trim();
    if (!text) { wiggle(); ta.focus(); return; }

    busy = true;
    ta.readOnly = true;
    hideError();
    plane.classList.add('is-sending');
    updateTag();

    try {
      await post(text);
    } catch (err) {
      plane.classList.remove('is-sending');
      ta.readOnly = false;
      showError('Could not send. Please try again.');
      busy = false;
      updateTag();
      return;
    }
    plane.classList.remove('is-sending');
    ta.blur();

    await dockPhoto();
    await tween(D(520), easeInOut, (e) => { E.fa = 180 * (1 - e); setFlap(); });

    await tween(D(420), easeOut, (e) => setWax(e));
    const y0 = E.y, r0 = E.r;
    await tween(D(900), easeIn, (e) => { E.y = y0 + (-Esz - y0) * e; E.r = r0 + 5 * e; renderEnv(); });

    // back to a fresh empty state
    cancelAnimationFrame(E.raf);
    E.state = 'away'; E.r = 0; E.fa = 180;
    msg.classList.add('env-away');
    setFlap(); setWax(0);
    P.state = 'away'; P.docked = false;
    photoEl.classList.add('is-away');
    ta.value = ''; ta.readOnly = false;
    busy = false;
    updateTag();
  }
  plane.addEventListener('click', send);

  // ===== Init =====
  layout();
  setFlap();
  setWax(0);
  updateTag();
  if (document.fonts) document.fonts.ready.then(layout);
  window.addEventListener('resize', layout);
})();
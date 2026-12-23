// ==== whimsyLam: princess Lam ====
(() => {
  const card = document.getElementById('prettyLam-card');
  const host = document.getElementById('princessLam-photo');
  const caption = document.getElementById('princessLam-caption');
  const overlay = document.getElementById('princessLam-overlay');
  if (!card || !host || !caption || !overlay) return;

  const bounceEl = host.querySelector('.princessLam-bounce');
  const imgs = [...host.querySelectorAll('.princessLam-img')];
  const lines = [...caption.querySelectorAll('span')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ===== settings =====
  const COOKIE_X = 3.8 / 5;
  const TREE_X = 1.75;
  const PHOTO_CX = 1 + ((COOKIE_X + TREE_X) / 2 - 1) * 0.5;
  const CAP_LEFT = 1 + (TREE_X - 1) * 1.8 / 3;
  const EDGE_GAP = 0.03;
  const BOUNCE_MS = 560;
  const SWAP_AT = 0.4;
  const CAPTION_STAY_MS = 0;
  const STAR_COLORS = ['#FFFFFF', '#FFF1B8', '#F1D0D9'];
  const PHOTOS = [
    { lines: ['daydreaming', 'fanfictionist'], frame: '#A4B8C9', ink: '#3C2F27' },
    { lines: ['whimsical', 'artist'],          frame: '#F1D0D9', ink: '#3C2F27' },
    { lines: ['mischievous', 'gamer'],         frame: '#D3CEBE', ink: '#3C2F27' }
  ];

  const rand = (a, b) => a + Math.random() * (b - a);

  // ===== alpha maps: click only on the drawn sticker, not on transparent corners =====
  const AW = 160;
  const maps = [];

  function readAlpha(i) {
    const img = imgs[i];
    if (!img.naturalWidth) return;
    const ah = Math.max(1, Math.round((AW * img.naturalHeight) / img.naturalWidth));
    const cv = document.createElement('canvas');
    cv.width = AW;
    cv.height = ah;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, AW, ah);
    try {
      maps[i] = { data: ctx.getImageData(0, 0, AW, ah).data, w: AW, h: ah };
    } catch (err) {
      maps[i] = null;   // file:// blocks this, use Live Server
    }
  }
  imgs.forEach((img, i) => {
    if (img.complete) readAlpha(i);
    else img.addEventListener('load', () => readAlpha(i));
  });

  // ===== state =====
  let cur = 0;
  let target = 0;
  let swapTimer = 0;
  let stayTimer = 0;
  let bounceAnim = null;

  function hit(cx, cy) {
    const r = host.getBoundingClientRect();
    if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return false;
    const m = maps[cur];
    if (!m) return true;
    const x = Math.min(m.w - 1, Math.floor(((cx - r.left) / r.width) * m.w));
    const y = Math.min(m.h - 1, Math.floor(((cy - r.top) / r.height) * m.h));
    return m.data[(y * m.w + x) * 4 + 3] > 40;
  }

  // ===== layout: keep sticker n caption on screen when the screen is narrow =====
  function layout() {
    const r = card.getBoundingClientRect();
    if (!r.width) return;
    overlay.style.left = r.left + 'px';
    overlay.style.top = r.top + 'px';
    overlay.style.width = r.width + 'px';
    overlay.style.height = r.height + 'px';
    const room = (innerWidth - r.right) / r.width;
    const halfW = host.offsetWidth / r.width / 2;
    const photoCx = Math.max(halfW, Math.min(PHOTO_CX, 1 + room - EDGE_GAP - halfW));
    const capW = caption.offsetWidth / r.width;
    const capX = Math.min(CAP_LEFT, 1 + room - EDGE_GAP - capW);
    host.style.setProperty('--photo-cx', photoCx);
    caption.style.setProperty('--cap-x', capX);
  }

  // ===== caption =====
  function setCaption(i) {
    const p = PHOTOS[i];
    lines[0].textContent = p.lines[0];
    lines[1].textContent = p.lines[1];
    caption.style.setProperty('--cap-bg', p.frame);
    caption.style.setProperty('--cap-ink', p.ink);
  }

  // ===== stars: 3-4, uneven sizes, spin gently and fly outward =====
  function burst() {
    if (calm) return;
    const r = host.getBoundingClientRect();
    const cw = card.getBoundingClientRect().width;
    const rx = (r.width / cw) * 50;
    const ry = (r.height / cw) * 50;
    const n = Math.random() < 0.5 ? 3 : 4;
    const sizes = [rand(5, 6.5), rand(3, 4), rand(1.8, 2.6), rand(3.6, 5)];
    const a0 = rand(0, Math.PI * 2);

    for (let i = 0; i < n; i++) {
      const ang = a0 + (i / n) * Math.PI * 2 + rand(-0.35, 0.35);
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const out = rand(9, 17);
      const sx = ux * rx * 0.75, sy = uy * ry * 0.75;
      const ex = ux * (rx + out), ey = uy * (ry + out);
      const spin = (Math.random() < 0.5 ? -1 : 1) * rand(140, 260);

      const el = document.createElement('span');
      el.className = 'princessLam-star';
      el.style.setProperty('--s', sizes[i] + 'cqw');
      el.style.setProperty('--c', STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)]);
      host.appendChild(el);

      const anim = el.animate([
        { transform: `translate(${sx}cqw, ${sy}cqw) rotate(0deg) scale(0)`, opacity: 0 },
        { transform: `translate(${sx + (ex - sx) * 0.3}cqw, ${sy + (ey - sy) * 0.3}cqw) rotate(${spin * 0.3}deg) scale(1)`, opacity: 1, offset: 0.25 },
        { transform: `translate(${ex}cqw, ${ey}cqw) rotate(${spin}deg) scale(0.4)`, opacity: 0 }
      ], { duration: rand(1100, 1700), easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)', fill: 'forwards' });
      anim.onfinish = () => el.remove();
    }
  }

  // ===== swap photo, caption, stars =====
  function show(i) {
    cur = i;
    imgs.forEach((img, k) => {
      img.classList.toggle('is-on', k === i);
      img.setAttribute('aria-hidden', String(k !== i));
    });
    setCaption(i);
    caption.classList.add('is-shown');
    layout();

    if (!calm) {
      caption.animate([
        { opacity: 0, transform: 'translateY(2.4cqw)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 480, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)' });
    }

    clearTimeout(stayTimer);
    if (CAPTION_STAY_MS > 0) {
      stayTimer = setTimeout(() => caption.classList.remove('is-shown'), CAPTION_STAY_MS);
    }
    burst();
  }

  // ===== click: bounce, then swap at the top of the hop =====
  function advance() {
    target = (target + 1) % PHOTOS.length;
    clearTimeout(swapTimer);

    if (calm) { show(target); return; }

    if (bounceAnim) bounceAnim.cancel();
    bounceAnim = bounceEl.animate([
      { transform: 'translateY(0) scale(1, 1)', easing: 'ease-in-out' },
      { transform: 'translateY(0) scale(1.07, 0.92)', offset: 0.2, easing: 'ease-in-out' },
      { transform: 'translateY(-3cqw) scale(0.96, 1.06)', offset: 0.45, easing: 'ease-in-out' },
      { transform: 'translateY(0) scale(1.04, 0.96)', offset: 0.75, easing: 'ease-in-out' },
      { transform: 'translateY(0) scale(1, 1)' }
    ], { duration: BOUNCE_MS, easing: 'linear' });

    swapTimer = setTimeout(() => show(target), BOUNCE_MS * SWAP_AT);
  }

  // ===== input, capture: runs after pins, before the seal =====
  window.addEventListener('pointerdown', (e) => {
    if (document.body.classList.contains('scene-2')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!hit(e.clientX, e.clientY)) return;
    advance();
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    document.documentElement.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : '';
  }, true);

  // ===== init =====
  setCaption(0);
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  new ResizeObserver(layout).observe(card);
  window.addEventListener('resize', layout);
})();
// ===== celestialLam: adorable Lam portraits, fairy Lam tags, fairy Lam frames, =====
(() => {
  const root = document.getElementById('celestialLam');
  const card = document.getElementById('prettyLam-card');
  if (!root || !card) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ===== settings =====
  const PAD = 12;
  const FRAME_AREA = 0.044;
  const FRAME_RATIO = 1.8;
  const MIN_FS = 12;
  const ICON_GLIDE = 0.11;
  const PORTRAIT_MS = 500;
  const NARROW_SCALE = 0.65;
  const PORTRAIT_MAX_W = 1;
  const WIDE_CPL = 28;
  const NARROW_CPL = 46;

  const TAGS = {
    positioning: { x: 0.047, y: 0.12, frame: 'positioning', portrait: 'redvelvet', up: false, icons: ['lam', 'tears', 'redheart'] },
    imagery: { x: 0.782, y: 0.28, frame: 'imagery', portrait: 'honeygold', up: false, icons: ['cat', 'linestar', 'pinkheart'] },
    craft: { x: 0.071, y: 0.53, frame: 'craft', portrait: 'chocomint', up: false,  icons: ['questionmark', 'glitterystar', 'blueheart'] },
    concept: { x: 0.718, y: 0.69, frame: 'concept', portrait: 'rosewood',  up: false,  icons: ['letter', 'whiteheart', 'footmark'] }
  };
  const DEFAULT_PORTRAIT = 'blueberry';

  // icon spots
  const SPOTS = { A: [0.60, 0.20], B: [0.60, 0.60], C: [0.352, 0.894] };
  const ICON_SPOT = {
    lam: 'A', cat: 'A', questionmark: 'A', footmark: 'A',
    redheart: 'B', glitterystar: 'B', pinkheart: 'B', whiteheart: 'B',
    tears: 'C', linestar: 'C', blueheart: 'C', letter: 'C'
  };
   // ===== icon tuning =====
  const ICON_BASE = 0.18;
  const BIG_ICONS = ['lam', 'cat', 'footmark', 'questionmark'];
  const BIG_SCALE = 1.4;
  const ICON_SIZE = { lam:1.63, cat:1.66, letter: 1.11 };
  const ICON_POS = {};
  const iconSrc = (name) => `cuteLamimages/${name}.png`;

  // ===== helpers =====
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  // ===== elements =====
  const portraitsBox = root.querySelector('.adorableLam-portraits');
  const portraitEls = {};
  root.querySelectorAll('.adorableLam-portrait').forEach((el) => { portraitEls[el.dataset.key] = el; });

  for (const key in TAGS) {
    const t = TAGS[key];
    t.tag = root.querySelector(`[data-tag="${key}"]`);
    t.frameEl = root.querySelector(`[data-frame="${t.frame}"]`);
  }

  // preload icons
  Object.keys(ICON_SPOT).forEach((n) => { const i = new Image(); i.src = iconSrc(n); });

  // ===== state =====
  let view = { W: 0, H: 0, u: 600 };
  let active = null;
  let curPortrait = DEFAULT_PORTRAIT;
  let prevTimer = 0;
  let icons = [];
  let ready = document.body.classList.contains('scene-1-done');

  // ===== layout =====
  function layout() {
    const W = root.clientWidth, H = root.clientHeight;
    if (!W || !H) return;
    const u = card.offsetWidth || W * 0.3;
    view = { W, H, u };
    root.style.setProperty('--u', u + 'px');

    // portrait: width 35% (9:16) to 50% (16:9), 3:4 frame, centered
    const ratio = W / H;
    const R = 0.5 * H * 16 / 9;
    let pw;
    if (ratio >= 16 / 9) {
      pw = 0.5 * W;
    } else {
      const k = clamp((ratio - 9 / 16) / (16 / 9 - 9 / 16), 0, 1);
      pw = R * (NARROW_SCALE + (1 - NARROW_SCALE) * k);
    }
    pw = Math.min(pw, W * PORTRAIT_MAX_W);
    const ph = (pw * 4) / 3;
    const top = ph >= H ? (H - ph) / 2 : H - ph;
    Object.assign(portraitsBox.style, {
      width: pw + 'px', height: ph + 'px',
      left: (W - pw) / 2 + 'px', top: top + 'px'
    });

    // tags inside the screen
    for (const key in TAGS) {
      const t = TAGS[key];
      const w = t.tag.offsetWidth, h = t.tag.offsetHeight;
      t.tag.style.left = clamp(t.x * W, PAD, Math.max(PAD, W - w - PAD)) + 'px';
      t.tag.style.top = clamp(t.y * H, PAD, Math.max(PAD, H - h - PAD)) + 'px';
    }

    // frames: font size from the 4.4% area, width from the font, narrow screens get wider, lower frames
    const wideK = clamp((W / H - 9 / 16) / (16 / 9 - 9 / 16), 0, 1);
    const areaW = Math.sqrt(FRAME_AREA * W * H * FRAME_RATIO);
    const fs = Math.max(MIN_FS, areaW * 0.0524);
    const cpl = NARROW_CPL + (WIDE_CPL - NARROW_CPL) * wideK;
    const fw = Math.min(W - 2 * PAD, fs * (0.6 * cpl + 2.3));
    root.style.setProperty('--frame-w', fw + 'px');
    root.style.setProperty('--fs', fs + 'px');

    if (active) placeFrame(TAGS[active]);
  }
  
  function placeFrame(t) {
    const { W, H, u } = view;
    const f = t.frameEl, tag = t.tag;
    const gap = u * 0.02;
    const tTop = tag.offsetTop, tH = tag.offsetHeight;
    const maxW = W - 2 * PAD;

    const below = tTop + tH + gap;
    const room = H - PAD - below;

    f.style.width = '';
    let fw = f.offsetWidth, fh = f.offsetHeight;

    // Not enough space below: widen the frame and make it shorter
    if (!t.up && room > 0 && fh > room) {
      for (let i = 0; i < 8 && fh > room && fw < maxW; i++) {
        fw = Math.min(maxW, Math.ceil(fw * Math.max(1.06, fh / room)));
        f.style.width = fw + 'px';
        fh = f.offsetHeight;
      }
    }

    const left = clamp(tag.offsetLeft, PAD, Math.max(PAD, W - fw - PAD));
    const above = tTop - gap - fh;
    const fitsBelow = below + fh <= H - PAD;
    const fitsAbove = above >= PAD;

    let top;
    if (t.up) top = fitsAbove ? above : fitsBelow ? below : clamp(above, PAD, Math.max(PAD, H - fh - PAD));
    else      top = fitsBelow ? below : fitsAbove ? above : clamp(below, PAD, Math.max(PAD, H - fh - PAD));

    f.style.left = left + 'px';
    f.style.top = top + 'px';
  }

  // ===== Portrait crossfade =====
  function hideNow(el) {
    el.style.transition = 'none';
    el.classList.remove('is-on', 'is-prev');
    void el.offsetWidth;
    el.style.transition = '';
  }

  function setPortrait(key) {
    if (key === curPortrait) return;
    const next = portraitEls[key], prev = portraitEls[curPortrait];
    if (!next || !prev) return;

    for (const k in portraitEls) {
      if (portraitEls[k] !== next && portraitEls[k] !== prev) hideNow(portraitEls[k]);
    }
    prev.classList.remove('is-on');
    prev.classList.add('is-prev');
    next.classList.remove('is-prev');
    next.classList.add('is-on');
    curPortrait = key;

    clearTimeout(prevTimer);
    prevTimer = setTimeout(() => hideNow(prev), calm ? 0 : PORTRAIT_MS + 30);
  }

  // ===== Icons =====
  function clearIcons() {
    const old = icons;
    icons = [];
    old.forEach((el) => {
      if (calm || !el.animate) { el.remove(); return; }
      const a = el.animate(
        [{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }],
        { duration: 250, fill: 'forwards' }
      );
      a.onfinish = () => el.remove();
    });
  }

    function spawnIcons(t) {
    const { W, H } = view;
    const glide = Math.hypot(W, H) * ICON_GLIDE;

    t.icons.forEach((name, i) => {
      const [sx, sy] = ICON_POS[name] || SPOTS[ICON_SPOT[name]];
      const scale = ICON_SIZE[name] ?? (BIG_ICONS.includes(name) ? BIG_SCALE : 1);

      const el = document.createElement('img');
      el.className = 'fairyLam-icon';
      el.src = iconSrc(name);
      el.alt = '';
      el.draggable = false;
      el.dataset.name = name;
      el.dataset.scale = scale;
      el.style.width = `calc(var(--u) * ${ICON_BASE * scale})`;
      el.style.left = sx * 100 + '%';
      el.style.top = sy * 100 + '%';
      root.appendChild(el);
      icons.push(el);

      const rot1 = rand(-8, 8);
      if (calm) { el.style.opacity = 1; el.style.transform = `rotate(${rot1}deg)`; return; }

      const dx = sx * W - W / 2, dy = sy * H - H / 2;
      const d = Math.hypot(dx, dy) || 1;
      const ox = (-dx / d) * glide, oy = (-dy / d) * glide;

      el.animate([
        { opacity: 0, transform: `translate(${ox}px, ${oy}px) rotate(${rand(-45, 45)}deg) scale(0.6)` },
        { opacity: 1, transform: `translate(0px, 0px) rotate(${rot1}deg) scale(1)` }
      ], { duration: rand(900, 1200), delay: i * 110, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'both' });
    });
  }

  // ===== frame =====
  function showFrame(t) {
    placeFrame(t);
    t.frameEl.classList.add('is-shown');
    if (!calm) {
      t.frameEl.animate([
        { opacity: 0, transform: `translateY(${view.u * 0.024}px)` },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 480, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)' });
    }
  }

  // ===== activate n dismiss =====
  function activate(key) {
    if (!ready || active === key) return;
    const t = TAGS[key];
    if (active) TAGS[active].frameEl.classList.remove('is-shown');
    clearIcons();
    active = key;
    setPortrait(t.portrait);
    showFrame(t);
    spawnIcons(t);
  }

  function dismiss() {
    if (!active) return;
    TAGS[active].frameEl.classList.remove('is-shown');
    active = null;
    clearIcons();
    setPortrait(DEFAULT_PORTRAIT);
  }

  // ===== input =====
  root.addEventListener('click', (e) => {
    if (!ready) return;
    const btn = e.target.closest('.fairyLam-tag');
    if (btn) activate(btn.dataset.tag);
    else dismiss();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') dismiss();
  });

  // bowLam.js fires this after the fade is done
  window.addEventListener('lam:scene2', () => { ready = true; layout(); });
  
  // dev: press E
  let edit = false;
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'e') return;
    edit = !edit;
    root.classList.toggle('edit-icons', edit);
    console.log('icon edit mode:', edit);
  });

  root.addEventListener('click', (e) => {
    if (edit && !e.target.closest('.fairyLam-tag')) e.stopImmediatePropagation();
  }, true);

  root.addEventListener('pointerdown', (e) => {
    const el = edit && e.target.closest('.fairyLam-icon');
    if (!el) return;
    e.preventDefault();
    const move = (ev) => {
      el.style.left = (ev.clientX / view.W) * 100 + '%';
      el.style.top = (ev.clientY / view.H) * 100 + '%';
    };
    const up = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      console.log(`${el.dataset.name}: [${(parseFloat(el.style.left) / 100).toFixed(3)}, ${(parseFloat(el.style.top) / 100).toFixed(3)}],`);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  });

  root.addEventListener('wheel', (e) => {
    const el = edit && e.target.closest('.fairyLam-icon');
    if (!el) return;
    e.preventDefault();
    const s = Math.max(0.3, parseFloat(el.dataset.scale) * (e.deltaY < 0 ? 1.05 : 1 / 1.05));
    el.dataset.scale = s;
    el.style.width = `calc(var(--u) * ${ICON_BASE * s})`;
    console.log(`${el.dataset.name}: ${s.toFixed(2)},`);
  }, { passive: false });

  // ===== init =====
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  new ResizeObserver(layout).observe(card);
  window.addEventListener('resize', layout);
})();
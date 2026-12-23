//--- whimsyLam: pretty Lam card ---//
const frame = document.getElementById('prettyLam-card');

const ASPECT = 3 / 4;
const MAX_H_RATIO = 11 / 15;
const MAX_W_RATIO = 0.9;
const AREA_LANDSCAPE = 0.25;
const AREA_PORTRAIT = 0.25;

function layout() {
  const W = document.documentElement.clientWidth;
  const H = window.innerHeight;

  const k = W >= H ? AREA_LANDSCAPE : AREA_PORTRAIT;
  let h = Math.sqrt((k * W * H) / ASPECT);
  h = Math.min(h, H * MAX_H_RATIO, (W * MAX_W_RATIO) / ASPECT);

  frame.style.height = `${Math.round(h)}px`;
  frame.style.width = `${Math.round(h * ASPECT)}px`;

  fitSideLabel(W);
  updateSideGap();
}

//--- magical Lam tag: side tag ---//
const sideLabel = frame.querySelector('.tag-side');

const GAP_MIN = 6;
const GAP_MAX_RATIO = 0.12;
const EDGE_PAD = 8;

function fitSideLabel(W) {
  const cardW = frame.offsetWidth;
  if (!cardW) return;

  const k = sideLabel.offsetWidth / cardW;

  const maxW = (W - 2 * (GAP_MIN + EDGE_PAD)) / (1 + 2 * k);

  if (cardW > maxW) {
    frame.style.width = `${Math.round(maxW)}px`;
    frame.style.height = `${Math.round(maxW / ASPECT)}px`;
  }
}

function updateSideGap() {
  const W = document.documentElement.clientWidth;
  const cardW = frame.offsetWidth;
  const space = (W - cardW) / 2;
  const textW = sideLabel.offsetWidth;
  const free = space - textW;

  const gap = Math.max(GAP_MIN, Math.min(cardW * GAP_MAX_RATIO, free / 2));
  frame.style.setProperty('--side-gap', `${gap}px`);
}

layout();
window.addEventListener('resize', layout);
document.fonts.ready.then(layout);
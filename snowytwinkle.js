// ===== celestialLam: snowy twinkle ===== 
(() => {
  const root = document.getElementById('celestialLam');
  const box = document.getElementById('snowytwinkle');
  if (!root || !box) return;

  // ===== settings =====
  const AREA_PER = 93888;
  const MIN_COUNT = 10;
  const MAX_COUNT = 24;
  const STAR_CHANCE = 0.4;
  const COLORS = ['#FFFFFF', '#FFF1B8', '#F1D0D9', '#DCEBFF'];

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  let count = 0;

  function build() {
    const n = clamp(Math.round((innerWidth * innerHeight) / AREA_PER), MIN_COUNT, MAX_COUNT);
    if (n === count) return;
    count = n;
    box.textContent = '';

    for (let i = 0; i < n; i++) {
      const star = Math.random() < STAR_CHANCE;
      const size = star ? rand(0.012, 0.026) : rand(0.005, 0.012);

      const el = document.createElement('i');
      el.className = star ? 'star' : 'dot';
      el.style.setProperty('--x', rand(2, 98) + '%');
      el.style.setProperty('--y', rand(2, 98) + '%');
      el.style.setProperty('--s', `calc(var(--u) * ${size})`);
      el.style.setProperty('--c', COLORS[Math.floor(Math.random() * COLORS.length)]);
      el.style.setProperty('--o', rand(0.55, 0.95).toFixed(2));
      el.style.setProperty('--dx', `calc(var(--u) * ${rand(-0.08, 0.08)})`);
      el.style.setProperty('--dy', `calc(var(--u) * ${rand(0.03, 0.12)})`);
      el.style.setProperty('--dr', rand(9, 16).toFixed(1) + 's');
      el.style.setProperty('--bl', rand(2.8, 5.5).toFixed(1) + 's');
      el.style.setProperty('--dl', '-' + rand(0, 12).toFixed(1) + 's');
      box.appendChild(el);
    }
  }

  build();
  window.addEventListener('resize', build);
})();
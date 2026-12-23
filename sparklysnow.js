// ==== whimsyLam: prettyLam-card, shooting sparkly snow  ====

(() => {
  const layer = document.getElementById('sparklysnow');
  if (!layer) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // ==== settings ==== //
  const SPEED_MIN = 12;
  const SPEED_MAX = 18;
  const LONG_CHANCE = 0.4;
  const GAP_MIN = 3500;
  const GAP_MAX = 7000;

  const CARD_H = 100 * 4 / 3;
  const rand = (a, b) => a + Math.random() * (b - a);

  function spawn() {
    // start in the top-right area //
    const xPct = rand(50, 105);
    const yPct = rand(-5, 40);
    const x0 = xPct;
    const y0 = (yPct / 100) * CARD_H;

    // distance until the sparkle hits the left or bottom edge (45° path) //
    const toEdge = Math.min(x0, CARD_H - y0);

    // long path: fly out past the edge. short path: fade out midway //
    const dist = Math.random() < LONG_CHANCE
      ? toEdge + 6
      : Math.max(20, toEdge * rand(0.3, 0.6));

    const speed = rand(SPEED_MIN, SPEED_MAX);
    const dur = dist / speed;

    const el = document.createElement('span');
    el.className = 'sparkle';
    el.style.setProperty('--x', xPct + '%');
    el.style.setProperty('--y', yPct + '%');
    el.style.setProperty('--s', rand(1.8, 2.6) + 'cqw');
    el.style.setProperty('--dist', dist + 'cqw');
    el.style.setProperty('--d', dur + 's');

    layer.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }

  function loop() {
    if (!document.hidden) spawn();
    setTimeout(loop, rand(GAP_MIN, GAP_MAX));
  }

  setTimeout(loop, 2500);
})();
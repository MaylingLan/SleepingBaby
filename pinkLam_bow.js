// ==== whimsyLam: pink Lam bow ====
(() => {
  const pinkbow = document.getElementById('pinkLam-bow');
  const celestial = document.getElementById('celestialLam');
  if (!pinkbow || !celestial) return;

  // ===== settings =====
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MIN_HIT = 44;
  const POP_MS = 300;
  const FADE_MS = 1000;

  let entered = false;

  // pinkbow is clickable only after the seal is peeled
  const peeled = () => !!(window.LamSeal && window.LamSeal.isPeeled());

  function hit(cx, cy) {
    const r = pinkbow.getBoundingClientRect();
    const px = Math.max(0, (MIN_HIT - r.width) / 2);
    const py = Math.max(0, (MIN_HIT - r.height) / 2);
    return cx >= r.left - px && cx <= r.right + px &&
           cy >= r.top - py && cy <= r.bottom + py;
  }

  // ===== go to celestial Lam=====
  function enter() {
    entered = true;
    document.documentElement.style.cursor = '';
    document.body.classList.add('scene-2');
    celestial.setAttribute('aria-hidden', 'false');

    if (!calm) {
      pinkbow.animate(
        [{ scale: 1 }, { scale: 1.3, offset: 0.4 }, { scale: 1 }],
        { duration: POP_MS, easing: 'ease-out' }
      );
    }

    setTimeout(() => {
      document.body.classList.add('scene-1-done');
      window.dispatchEvent(new CustomEvent('lam:scene2'));
    }, (calm ? 0 : POP_MS + FADE_MS) + 50);
  }

  // ===== input =====
  window.addEventListener('pointerdown', (e) => {
    if (entered) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!peeled() || !hit(e.clientX, e.clientY)) return;
    enter();
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);

  window.addEventListener('pointermove', (e) => {
    if (entered || e.pointerType !== 'mouse') return;
    if (peeled() && hit(e.clientX, e.clientY)) document.documentElement.style.cursor = 'pointer';
  }, true);
})();
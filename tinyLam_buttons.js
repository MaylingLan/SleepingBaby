(() => {
  const tiny = document.getElementById('tinyLam');
  const cutie = document.getElementById('cutieLam');
  if (!tiny || !cutie) return;

  // ===== settings =====
  const MUSIC_SRC = 'FutileDevices_by_SufjanStvens.mp3';
  const VOLUME = 0.5;
  const FADE_MS = 700;
  const KEY = 'lamMusic';

  const store = {
    get: () => { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } },
    set: (v) => { try { sessionStorage.setItem(KEY, v); } catch (e) {} }
  };

  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('.lamBtn')) e.stopImmediatePropagation();
  }, true);

  // ===== tinyLam: back to whimsyLam, everything reset =====
  tiny.addEventListener('click', () => {
    const ta = document.getElementById('msgText');
    if (ta && ta.value.trim() && !confirm('Leave? The message you are writing will be lost.')) return;
    location.reload();
  });

  // ===== cutieLam: music =====
  let audio = null, on = false, starting = false, fadeRaf = 0;

  function paint() {
    cutie.classList.toggle('is-on', on);
    cutie.setAttribute('aria-pressed', String(on));
    cutie.setAttribute('aria-label', on ? 'Turn music off' : 'Turn music on');
  }

  function fadeTo(v, ms, done) {
    cancelAnimationFrame(fadeRaf);
    const from = audio.volume, t0 = performance.now();
    const step = (now) => {
      const k = ms ? Math.min(1, (now - t0) / ms) : 1;
      audio.volume = from + (v - from) * k;
      if (k < 1) fadeRaf = requestAnimationFrame(step);
      else if (done) done();
    };
    fadeRaf = requestAnimationFrame(step);
  }

  async function turnOn(quiet) {
    if (starting) return;
    starting = true;
    if (!audio) {
      audio = new Audio(MUSIC_SRC);
      audio.loop = true;
      audio.preload = 'auto';
    }
    audio.volume = 0;
    try {
      await audio.play();
    } catch (err) {
      if (!quiet) console.warn('Music could not start (check the file path):', err);
      on = false;
      paint();
      starting = false;
      return;
    }
    on = true;
    paint();
    store.set('1');
    fadeTo(VOLUME, FADE_MS);
    starting = false;
  }

  function turnOff() {
    on = false;
    paint();
    store.set('0');
    fadeTo(0, FADE_MS, () => { if (!on) audio.pause(); });
  }

  cutie.addEventListener('click', () => { if (on) turnOff(); else turnOn(false); });

  // pause while the tab is hidden, resume when it comes back
  document.addEventListener('visibilitychange', () => {
    if (!audio || !on) return;
    if (document.hidden) audio.pause(); else audio.play().catch(() => {});
  });

  // after a reset: if the music was on, try to continue
  if (store.get() === '1') turnOn(true);

  paint();
})();
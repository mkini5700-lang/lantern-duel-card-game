// Juice: WebAudio blips (no audio files), floating damage numbers, screen shake, lantern rain.

let ctx = null;
let muted = false;
export const toggleMute = () => { muted = !muted; return muted; };

/** Tiny synth: a card snap, a hit thud, a heal chime, the win arpeggio. */
export function sfx(kind) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const notes = {
      play: [523, 784], hit: [160, 90], heal: [659, 880], burn: [220, 140],
      resonance: [784, 1047, 1319], win: [523, 659, 784, 1047], lose: [392, 330, 262, 196],
      select: [440], turn: [587, 587],
    }[kind] || [440];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = kind === 'hit' ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.09;
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.25);
    });
  } catch { /* sound is decoration; never break the game for it */ }
}

/** A number that floats up from an element and fades: -3, +2♥, Resonance ×2… */
export function floater(anchorEl, text, cls = '') {
  if (!anchorEl) return;
  const stage = document.getElementById('stage');
  const a = anchorEl.getBoundingClientRect(), b = stage.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${a.left - b.left + a.width / 2}px`;
  el.style.top = `${a.top - b.top + 6}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

export function shakeStage() {
  const stage = document.getElementById('stage');
  stage.classList.remove('shake');
  void stage.offsetWidth; // restart the animation
  stage.classList.add('shake');
}

/** Rising paper lanterns for the win screen (and a slow drift on the title). */
export function lanternRain(container, count = 26) {
  container.innerHTML = '';
  const colors = ['#ffb84c', '#ff7a3c', '#3fb9ff', '#4fd97b', '#c39bff'];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'rain-lantern';
    const size = 10 + Math.random() * 20;
    el.style.width = `${size}px`; el.style.height = `${size * 1.2}px`;
    el.style.left = `${Math.random() * 98}%`;
    el.style.background = colors[i % colors.length];
    el.style.animationDelay = `${-Math.random() * 9}s`;
    el.style.animationDuration = `${7 + Math.random() * 6}s`;
    container.appendChild(el);
  }
}

// SURGE Procedural Sound Engine (medieval Foley + mystical arcane chimes, zero external audio assets).
let ctx = null, master = null, settings = null, noiseBuf = null;
export function initAudio(s) { settings = s; }

function ensure() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { return false; }
  return true;
}

export function unlockAudio() { if (ensure() && ctx.state === 'suspended') ctx.resume(); }
function vol(group) { return (settings ? settings.masterVolume : 1) * (settings ? (settings[group + 'Volume'] ?? 1) : 1); }

function noise(dur, freq, q, gain, group, type = 'bandpass') {
  if (!ensure()) return;
  const v = vol(group) * gain; if (v <= 0) return;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); const t = ctx.currentTime;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.5); src.stop(t + dur);
}

function tone(freq, dur, gain, group, type = 'sine', slide = 0) {
  if (!ensure()) return;
  const v = vol(group) * gain; if (v <= 0) return;
  const o = ctx.createOscillator(); o.type = type;
  const g = ctx.createGain(); const t = ctx.currentTime;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}

const MAT = { stone: [1800, 2], wood: [700, 3], dirt: [500, 1], sand: [3000, 0.8], glass: [4000, 6], leaves: [2500, 0.6], snow: [3500, 0.5], wool: [400, 0.5] };
export function matOf(name) {
  if (/log|plank|barrel|chest|table|chair|bookshelf|crafting|timber|fence|slab$|stairs$/.test(name) && !/stone|cobble|marble|ice|sandstone/.test(name)) return 'wood';
  if (/leaves|grass_|tall_grass|flower|fern|wheat|moonflower|mushroom/.test(name)) return 'leaves';
  if (/sand/.test(name) && !/stone/.test(name)) return 'sand';
  if (/glass|ice|crystal|amethyst/.test(name)) return 'glass';
  if (/snow/.test(name)) return 'snow';
  if (/wool|carpet|hay|banner/.test(name)) return 'wool';
  if (/dirt|grass|podzol|gravel|clay|moss/.test(name)) return 'dirt';
  return 'stone';
}

export function sfx(kind, opt = {}) {
  switch (kind) {
    case 'dig': { const m = MAT[opt.mat || 'stone']; noise(0.09, m[0], m[1], 0.35, 'block'); break; }
    case 'break': { const m = MAT[opt.mat || 'stone']; noise(0.25, m[0] * 0.8, m[1], 0.6, 'block'); if (opt.mat === 'glass') tone(2400, 0.2, 0.15, 'block', 'triangle', 0.5); break; }
    case 'crystal': { tone(1320, 0.26, 0.14, 'block', 'sine', 1.35); setTimeout(() => tone(1760, 0.22, 0.1, 'block', 'triangle', 1.15), 50); break; }
    case 'chime': { [880, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.35, 0.08, 'ui', 'sine'), i * 55)); break; }
    case 'magic': { [523, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.32, 0.1, 'ui', 'triangle', 1.08), i * 45)); break; }
    case 'fly': { tone(320, 0.22, 0.12, 'ui', 'sine', 1.8); noise(0.18, 1200, 1.2, 0.08, 'ui', 'bandpass'); break; }
    case 'place': { const m = MAT[opt.mat || 'stone']; noise(0.12, m[0] * 0.6, m[1], 0.5, 'block'); break; }
    case 'step': if (settings && !settings.footsteps) return; { const m = MAT[opt.mat || 'dirt']; noise(0.07, m[0] * 0.7, m[1], 0.18, 'block'); break; }
    case 'hurt': tone(220, 0.25, 0.35, 'mob', 'square', 0.6); noise(0.15, 900, 1, 0.3, 'mob'); break;
    case 'hit': noise(0.1, 1200, 1, 0.45, 'mob'); tone(160, 0.12, 0.2, 'mob', 'square', 0.7); break;
    case 'mobhurt': tone(opt.pitch || 300, 0.2, 0.25, 'mob', 'sawtooth', 0.7); break;
    case 'growl': tone(opt.pitch || 90, 0.5, 0.25, 'mob', 'sawtooth', 0.8); noise(0.4, 300, 2, 0.15, 'mob'); break;
    case 'bleat': tone(opt.pitch || 500, 0.35, 0.12, 'mob', 'triangle', 0.9); tone((opt.pitch || 500) * 1.01, 0.35, 0.1, 'mob', 'square', 0.92); break;
    case 'chirp': tone(2200 + Math.random() * 800, 0.08, 0.08, 'mob', 'sine', 1.4); break;
    case 'roar': tone(70, 1.2, 0.4, 'mob', 'sawtooth', 0.5); noise(1.0, 400, 0.8, 0.35, 'mob'); break;
    case 'eat': for (let i = 0; i < 3; i++) setTimeout(() => noise(0.08, 1500, 2, 0.3, 'mob'), i * 140); break;
    case 'pickup': tone(900, 0.06, 0.12, 'ui', 'square', 1.6); break;
    case 'xp': tone(1200 + Math.random() * 600, 0.12, 0.08, 'ui', 'sine', 1.3); break;
    case 'levelup': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 0.12, 'ui', 'triangle'), i * 90)); break;
    case 'click': tone(700, 0.05, 0.15, 'ui', 'square', 0.6); break;
    case 'craft': noise(0.15, 1000, 1, 0.3, 'ui'); tone(600, 0.1, 0.1, 'ui', 'triangle', 1.5); break;
    case 'splash': noise(0.4, 900, 0.7, 0.4, 'block', 'lowpass'); break;
    case 'death': tone(300, 1.2, 0.3, 'mob', 'sawtooth', 0.3); break;
    case 'chest': tone(180, 0.2, 0.2, 'block', 'square', 1.3); noise(0.2, 600, 2, 0.3, 'block'); break;
    case 'fire': noise(0.6, 800, 0.5, 0.4, 'mob', 'lowpass'); break;
    case 'wind': noise(2.5, 400, 0.4, 0.08, 'ambient', 'lowpass'); break;
    case 'cave': tone(60 + Math.random() * 40, 3, 0.05, 'ambient', 'sine', 0.8); break;
  }
}

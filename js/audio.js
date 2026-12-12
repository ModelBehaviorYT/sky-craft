// SURGE Procedural Sound & Fantasy Music Engine v3.0 — Minecraft-style purposeful, distance-attenuated audio.
let ctx = null, master = null, settings = null, noiseBuf = null;
let musicTimer = null, musicStep = 0, musicMood = 'menu';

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

export function unlockAudio() {
  if (ensure() && ctx.state === 'suspended') ctx.resume();
  startMusicLoop();
}

export function setMusicMood(mood) {
  musicMood = mood || 'day';
}

function vol(group, opt = null) {
  let v = (settings ? settings.masterVolume : 1) * (settings ? (settings[group + 'Volume'] ?? 1) : 1);
  if (opt && typeof opt.dist === 'number') {
    const maxD = opt.maxDist || 14;
    if (opt.dist >= maxD) return 0;
    const t = Math.max(0, 1 - opt.dist / maxD);
    v *= t * t;
  }
  return v;
}

// Gentle procedural medieval-fantasy harp / celesta / pad soundtrack respecting musicVolume
const SCALES = {
  menu: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
  day: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
  night: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  cave: [146.83, 174.61, 220.0, 261.63, 293.66, 329.63],
  boss: [146.83, 164.81, 174.61, 220.0, 233.08, 293.66, 349.23],
};

function playMusicNote(freq, dur, gain, wave = 'triangle', attack = 0.05) {
  if (!ctx || ctx.state !== 'running') return;
  const mv = vol('music') * gain;
  if (mv <= 0.001) return;
  const o = ctx.createOscillator();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  const t = ctx.currentTime;
  o.type = wave;
  o.frequency.setValueAtTime(freq, t);
  f.type = 'lowpass';
  f.frequency.setValueAtTime(wave === 'sine' ? 1650 : 1250, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(mv, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

function startMusicLoop() {
  if (musicTimer) return;
  musicTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (vol('music') <= 0.005) return;
    const sc = SCALES[musicMood] || SCALES.day;
    const step = musicStep++;
    if (musicMood === 'boss') {
      const n = sc[(step * 3 + (step >> 2)) % sc.length];
      playMusicNote(n * 0.5, 0.55, 0.09, 'sawtooth', 0.015);
      if (step % 2 === 0) playMusicNote(n, 0.7, 0.06, 'triangle', 0.025);
      return;
    }
    if (step % 8 === 0) {
      const root = sc[0] * 0.5;
      playMusicNote(root, 4.6, 0.042, 'sine', 0.7);
      playMusicNote(root * 1.5, 4.4, 0.03, 'sine', 0.9);
    }
    if (step % 2 === 0 && Math.random() < (musicMood === 'cave' ? 0.45 : 0.74)) {
      const idx = (step * 5 + Math.floor(Math.sin(step * 0.7) * 2 + 3)) % sc.length;
      const oct = (musicMood === 'night' || musicMood === 'menu') && Math.random() < 0.3 ? 2 : 1;
      playMusicNote(sc[Math.abs(idx)] * oct, musicMood === 'cave' ? 2.6 : 1.75, 0.052, musicMood === 'night' ? 'sine' : 'triangle', 0.035);
    }
  }, 640);
}

function noise(dur, freq, q, gain, group, type = 'bandpass', opt = null) {
  if (!ensure()) return;
  const v = vol(group, opt) * gain; if (v <= 0.002) return;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); const t = ctx.currentTime;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.5); src.stop(t + dur);
}

function tone(freq, dur, gain, group, type = 'sine', slide = 0, opt = null) {
  if (!ensure()) return;
  const v = vol(group, opt) * gain; if (v <= 0.002) return;
  const o = ctx.createOscillator(); o.type = type;
  const g = ctx.createGain(); const t = ctx.currentTime;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}

const MAT = { stone: [1800, 2], wood: [680, 3], dirt: [480, 1], sand: [2800, 0.8], glass: [3800, 6], leaves: [2300, 0.6], snow: [3200, 0.5], wool: [380, 0.5] };
export function matOf(name) {
  if (!name) return 'stone';
  if (/log|plank|barrel|chest|table|chair|bookshelf|crafting|timber|fence|door|bed|shingle|beam|carved_wood|throne|grimoire/.test(name) && !/stone|cobble|marble|ice|sandstone|brick|obsidian|basalt|granite|slate|deepslate|limestone|quartzite|alabaster/.test(name)) return 'wood';
  if (/leaves|grass_|tall_grass|flower|fern|wheat|moonflower|mushroom|vine|bush/.test(name)) return 'leaves';
  if (/sand/.test(name) && !/stone/.test(name)) return 'sand';
  if (/glass|ice|crystal|amethyst|lantern|lamp/.test(name)) return 'glass';
  if (/snow/.test(name)) return 'snow';
  if (/wool|carpet|hay|banner|tapestry|velvet/.test(name)) return 'wool';
  if (/dirt|grass|podzol|gravel|clay|moss/.test(name)) return 'dirt';
  return 'stone';
}

export function sfx(kind, opt = {}) {
  switch (kind) {
    // Block interactions (Minecraft-style crisp tactile feedback)
    case 'dig': { const m = MAT[opt.mat || 'stone']; noise(0.08, m[0], m[1], 0.24, 'block'); break; }
    case 'break': { const m = MAT[opt.mat || 'stone']; noise(0.22, m[0] * 0.8, m[1], 0.42, 'block'); if (opt.mat === 'glass') tone(2200, 0.18, 0.1, 'block', 'triangle', 0.5); break; }
    case 'crystal': { tone(1280, 0.22, 0.09, 'block', 'sine', 1.28); setTimeout(() => tone(1720, 0.18, 0.07, 'block', 'triangle', 1.12), 45); break; }
    case 'place': { const m = MAT[opt.mat || 'stone']; noise(0.1, m[0] * 0.6, m[1], 0.36, 'block'); break; }
    case 'step': if (settings && !settings.footsteps) return; { const m = MAT[opt.mat || 'dirt']; noise(0.06, m[0] * 0.72, m[1], 0.13, 'block'); break; }
    case 'door': { tone(185, 0.12, 0.11, 'block', 'triangle', 1.2); noise(0.1, 620, 2, 0.16, 'block'); break; }
    case 'chest': { tone(175, 0.16, 0.14, 'block', 'triangle', 1.25); noise(0.16, 560, 2, 0.18, 'block'); break; }
    case 'splash': { noise(0.32, 850, 0.7, 0.26, 'block', 'lowpass'); break; }

    // Purposeful environmental sources (ONLY near real fire / rain / underwater)
    case 'fireCrackle': { noise(0.08, 1900, 2.5, 0.07, 'ambient', 'bandpass', opt); break; }
    case 'rainSoft': { noise(0.9, 1100, 0.4, 0.045, 'ambient', 'lowpass'); break; }
    case 'waterSwim': { noise(0.18, 520, 0.9, 0.14, 'block', 'lowpass'); break; }

    // UI & Progression
    case 'click': { tone(680, 0.04, 0.1, 'ui', 'triangle', 0.7); break; }
    case 'pickup': { tone(920, 0.055, 0.09, 'ui', 'sine', 1.5); break; }
    case 'xp': { tone(1220 + Math.random() * 480, 0.1, 0.065, 'ui', 'sine', 1.28); break; }
    case 'levelup': { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 0.09, 'ui', 'triangle'), i * 85)); break; }
    case 'craft': { noise(0.12, 960, 1, 0.2, 'ui'); tone(580, 0.09, 0.08, 'ui', 'triangle', 1.4); break; }
    case 'chime': { [880, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.3, 0.06, 'ui', 'sine'), i * 50)); break; }
    case 'magic': { [523, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.28, 0.08, 'ui', 'triangle', 1.06), i * 42)); break; }
    case 'fly': { tone(320, 0.18, 0.08, 'ui', 'sine', 1.65); break; }
    case 'sit': { tone(310, 0.07, 0.07, 'ui', 'sine', 1.15); break; }
    case 'trade': { [784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 0.09, 'ui', 'sine'), i * 60)); break; }
    case 'portal': { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 0.085, 'ui', 'sine', 1.18), i * 60)); break; }
    case 'blessing': { [523, 659, 784, 987, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.44, 0.08, 'ui', 'triangle', 1.03), i * 65)); break; }

    // Combat, Spells & Player feedback
    case 'spell': { tone(660, 0.22, 0.11, 'ui', 'triangle', 1.65); noise(0.14, 2100, 2.0, 0.08, 'ui', 'bandpass'); break; }
    case 'iceSpell': { tone(1420, 0.2, 0.1, 'ui', 'sine', 0.65); noise(0.16, 3200, 2.8, 0.08, 'ui', 'highpass'); break; }
    case 'fireSpell': { tone(230, 0.28, 0.13, 'mob', 'sawtooth', 0.58); noise(0.24, 720, 0.9, 0.16, 'mob', 'lowpass'); break; }
    case 'bow': { tone(410, 0.09, 0.1, 'ui', 'triangle', 0.58); noise(0.1, 1800, 1.4, 0.11, 'ui', 'bandpass'); break; }
    case 'hurt': { tone(210, 0.22, 0.24, 'mob', 'triangle', 0.62); noise(0.12, 850, 1, 0.2, 'mob'); break; }
    case 'hit': { noise(0.08, 1150, 1, 0.28, 'mob'); tone(165, 0.1, 0.14, 'mob', 'triangle', 0.72); break; }
    case 'eat': { for (let i = 0; i < 3; i++) setTimeout(() => noise(0.07, 1450, 2, 0.18, 'mob'), i * 135); break; }
    case 'death': { tone(280, 1.0, 0.22, 'mob', 'sawtooth', 0.32); break; }
    case 'tame': { [660, 880, 1100].forEach((f, i) => setTimeout(() => tone(f, 0.2, 0.09, 'mob', 'triangle'), i * 70)); break; }

    // Distance-attenuated Mob sounds (only heard when the creature is actually close!)
    case 'mobhurt': { tone(opt.pitch || 300, 0.16, 0.16, 'mob', 'triangle', 0.72, opt); break; }
    case 'growl': { tone(opt.pitch || 95, 0.38, 0.12, 'mob', 'sawtooth', 0.82, opt); noise(0.28, 280, 2, 0.07, 'mob', 'bandpass', opt); break; }
    case 'bleat': { tone(opt.pitch || 460, 0.26, 0.07, 'mob', 'triangle', 0.9, opt); break; }
    case 'chirp': { tone(2100 + Math.random() * 600, 0.06, 0.045, 'mob', 'sine', 1.32, opt); break; }
    case 'roar': { tone(72, 0.95, 0.24, 'mob', 'sawtooth', 0.52, opt); noise(0.8, 380, 0.8, 0.2, 'mob', 'bandpass', opt); break; }
    case 'slam': { tone(65, 0.45, 0.26, 'mob', 'sawtooth', 0.48, opt); noise(0.38, 220, 0.8, 0.25, 'mob', 'lowpass', opt); break; }
    case 'fire': { noise(0.42, 760, 0.5, 0.22, 'mob', 'lowpass', opt); break; }
  }
}

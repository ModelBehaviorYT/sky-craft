// 75 settings, all wired into the game. Saved in localStorage.
export const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

const S = (key, label, cat, type, def, extra = {}) => ({ key, label, cat, type, def, ...extra });
export const SETTINGS_DEF = [
  // Video (17)
  S('renderDistance', 'Render distance', 'Video', 'range', IS_TOUCH ? 3 : 5, { min: 2, max: 10, step: 1 }),
  S('fov', 'Field of view', 'Video', 'range', 75, { min: 50, max: 110, step: 1 }),
  S('brightness', 'Brightness', 'Video', 'range', 1.15, { min: 0.6, max: 2, step: 0.05 }),
  S('fancyLeaves', 'Fancy leaves', 'Video', 'bool', !IS_TOUCH),
  S('fog', 'Fog', 'Video', 'bool', true),
  S('fogDensity', 'Fog distance', 'Video', 'range', 1, { min: 0.4, max: 1.6, step: 0.05 }),
  S('clouds', 'Clouds', 'Video', 'bool', true),
  S('dayCycle', 'Day / night cycle', 'Video', 'bool', true),
  S('dayLength', 'Day length (min)', 'Video', 'range', 20, { min: 5, max: 40, step: 1 }),
  S('waterWaves', 'Water waves', 'Video', 'bool', true),
  S('leafSway', 'Leaf and grass sway', 'Video', 'bool', true),
  S('pixelRatio', 'Resolution scale', 'Video', 'range', IS_TOUCH ? 0.75 : 1, { min: 0.4, max: 2, step: 0.05 }),
  S('maxFps', 'Max FPS', 'Video', 'select', '60', { options: ['30', '60', '120', 'Unlimited'] }),
  S('viewBob', 'View bobbing', 'Video', 'bool', true),
  S('handVisible', 'Show hand', 'Video', 'bool', true),
  S('particles', 'Particles', 'Video', 'bool', true),
  S('stars', 'Stars at night', 'Video', 'bool', true),
  // Controls (13)
  S('sensitivity', 'Mouse sensitivity', 'Controls', 'range', 1, { min: 0.1, max: 3, step: 0.05 }),
  S('touchSensitivity', 'Touch look speed', 'Controls', 'range', 1, { min: 0.2, max: 3, step: 0.05 }),
  S('invertY', 'Invert look Y', 'Controls', 'bool', false),
  S('autoJump', 'Auto jump', 'Controls', 'bool', IS_TOUCH),
  S('toggleSneak', 'Toggle sneak (PC)', 'Controls', 'bool', false),
  S('dpadSize', 'D-pad size', 'Controls', 'range', 150, { min: 100, max: 230, step: 5 }),
  S('dpadOpacity', 'Button opacity', 'Controls', 'range', 0.6, { min: 0.2, max: 1, step: 0.05 }),
  S('holdToBreak', 'Hold-to-break delay (ms)', 'Controls', 'range', 320, { min: 150, max: 800, step: 10 }),
  S('sprintDoubleTap', 'Double-tap W to sprint', 'Controls', 'bool', true),
  S('dpadSprint', 'Sprint when holding up (touch)', 'Controls', 'bool', false),
  S('leftHanded', 'Left-handed touch layout', 'Controls', 'bool', false),
  S('vibration', 'Vibration', 'Controls', 'bool', true),
  S('touchControls', 'Touch controls', 'Controls', 'select', 'Auto', { options: ['Auto', 'On', 'Off'] }),
  // Audio (7)
  S('masterVolume', 'Master volume', 'Audio', 'range', 0.8, { min: 0, max: 1, step: 0.05 }),
  S('blockVolume', 'Blocks', 'Audio', 'range', 0.8, { min: 0, max: 1, step: 0.05 }),
  S('mobVolume', 'Creatures', 'Audio', 'range', 0.8, { min: 0, max: 1, step: 0.05 }),
  S('ambientVolume', 'Ambience', 'Audio', 'range', 0.5, { min: 0, max: 1, step: 0.05 }),
  S('uiVolume', 'Menu clicks', 'Audio', 'range', 0.6, { min: 0, max: 1, step: 0.05 }),
  S('footsteps', 'Footsteps', 'Audio', 'bool', true),
  S('ambientWind', 'Wind and cave sounds', 'Audio', 'bool', true),
  // Gameplay (12)
  S('difficulty', 'Difficulty', 'Gameplay', 'select', 'Normal', { options: ['Peaceful', 'Easy', 'Normal', 'Hard'] }),
  S('keepInventory', 'Keep inventory on death', 'Gameplay', 'bool', false),
  S('naturalRegen', 'Natural regeneration', 'Gameplay', 'bool', true),
  S('hungerDrain', 'Hunger speed', 'Gameplay', 'range', 1, { min: 0, max: 2, step: 0.1 }),
  S('fallDamage', 'Fall damage', 'Gameplay', 'bool', true),
  S('hostileRate', 'Monster spawn rate', 'Gameplay', 'range', 1, { min: 0, max: 2, step: 0.1 }),
  S('passiveRate', 'Animal spawn rate', 'Gameplay', 'range', 1, { min: 0, max: 2, step: 0.1 }),
  S('bossSpawns', 'Dragons and golems', 'Gameplay', 'bool', true),
  S('autosave', 'Autosave', 'Gameplay', 'bool', true),
  S('autosaveEvery', 'Autosave every (s)', 'Gameplay', 'range', 60, { min: 20, max: 300, step: 10 }),
  S('mineSpeed', 'Mining speed', 'Gameplay', 'range', 1, { min: 0.5, max: 3, step: 0.1 }),
  S('xpMult', 'XP multiplier', 'Gameplay', 'range', 1, { min: 1, max: 5, step: 0.5 }),
  // Creatures (21)
  ...[['sheep', 'Sheep'], ['bird', 'Birds'], ['wolf', 'Wolves and white wolves'], ['cat', 'Cats'], ['deer', 'Deer'], ['llama', 'Llamas'], ['bull', 'Bulls'],
    ['boar', 'Wild boar'], ['goat', 'Goats'], ['chicken', 'Chickens'], ['cow', 'Cows'], ['pig', 'Pigs'], ['bear', 'Bears and polar bears'],
    ['zombie', 'Zombies'], ['spider', 'Spiders'], ['goblin', 'Goblins (35 types)'], ['skeleton', 'Skeletons (38 types)'], ['firewolf', 'Fire wolves'],
    ['phantom', 'Phantoms'], ['dragon', 'Ice and fire dragons'], ['golem', 'Earth golems']].map(([k, l]) => S('mob_' + k, l, 'Creatures', 'bool', true)),
  // Interface (5)
  S('guiScale', 'GUI scale', 'Interface', 'range', IS_TOUCH ? 0.9 : 1, { min: 0.6, max: 1.6, step: 0.05 }),
  S('showFps', 'Show FPS', 'Interface', 'bool', false),
  S('showCoords', 'Show coordinates', 'Interface', 'bool', true),
  S('biomeToasts', 'Biome and place titles', 'Interface', 'bool', true),
  S('crosshair', 'Crosshair', 'Interface', 'bool', true),
];

const KEY = 'skycraft_settings_v1';
export function loadSettings() {
  const s = {};
  for (const d of SETTINGS_DEF) s[d.key] = d.def;
  try { const saved = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in saved) if (k in s) s[k] = saved[k]; } catch (e) { }
  return s;
}
export function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
export function resetSettings(s) { for (const d of SETTINGS_DEF) s[d.key] = d.def; saveSettings(s); }

export function buildSettingsUI(settings, onChange, sfx) {
  const tabs = document.getElementById('settingsTabs'), list = document.getElementById('settingsList');
  document.getElementById('settingsCount').textContent = `(${SETTINGS_DEF.length})`;
  const cats = [...new Set(SETTINGS_DEF.map(d => d.cat))];
  let current = cats[0];
  const render = () => {
    tabs.innerHTML = '';
    for (const c of cats) { const b = document.createElement('button'); b.textContent = `${c} (${SETTINGS_DEF.filter(d => d.cat === c).length})`; if (c === current) b.className = 'on'; b.onclick = () => { current = c; sfx && sfx('click'); render(); }; tabs.appendChild(b); }
    list.innerHTML = '';
    for (const d of SETTINGS_DEF.filter(x => x.cat === current)) {
      const row = document.createElement('div'); row.className = 'setting';
      const lab = document.createElement('span'); lab.textContent = d.label; row.appendChild(lab);
      if (d.type === 'bool') {
        const t = document.createElement('div'); t.className = 'toggle' + (settings[d.key] ? ' on' : '');
        t.onclick = () => { settings[d.key] = !settings[d.key]; t.classList.toggle('on', settings[d.key]); saveSettings(settings); onChange(d.key); sfx && sfx('click'); };
        row.appendChild(t);
      } else if (d.type === 'range') {
        const wrap = document.createElement('span'); wrap.style.display = 'flex'; wrap.style.alignItems = 'center'; wrap.style.gap = '6px';
        const r = document.createElement('input'); r.type = 'range'; r.min = d.min; r.max = d.max; r.step = d.step; r.value = settings[d.key];
        const v = document.createElement('span'); v.className = 'val'; v.textContent = fmt(settings[d.key], d);
        r.oninput = () => { settings[d.key] = parseFloat(r.value); v.textContent = fmt(settings[d.key], d); saveSettings(settings); onChange(d.key); };
        wrap.appendChild(r); wrap.appendChild(v); row.appendChild(wrap);
      } else {
        const sel = document.createElement('select'); for (const o of d.options) { const op = document.createElement('option'); op.value = o; op.textContent = o; sel.appendChild(op); }
        sel.value = settings[d.key]; sel.onchange = () => { settings[d.key] = sel.value; saveSettings(settings); onChange(d.key); };
        row.appendChild(sel);
      }
      list.appendChild(row);
    }
  };
  render();
  return render;
}
function fmt(v, d) { if (d.max <= 3 && d.step < 1) return (+v).toFixed(2).replace(/0$/, ''); return String(Math.round(v * 100) / 100); }

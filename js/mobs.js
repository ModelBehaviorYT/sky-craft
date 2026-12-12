// SURGE 3D Entities: sculpted 3D jointed models, contact shadows, Hytale-style villagers, 35 goblins, 38 skeletons, dragons, golem, wisps.
import * as THREE from 'three';
import { moveEntity, rayBox } from './physics.js';
import { BIOME } from './gen.js';
import { structuresNear, VILLAGE_STYLES } from './structures.js';
import { mulberry32 } from './noise.js';
import { sfx } from './audio.js';
import { UNLOADED } from './world.js';

// ---------- 32x32 Sculpted Entity Texture & Materials ----------
function detailTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d');
  const r = mulberry32(42);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
    const weave = ((i + j) & 1) ? 8 : -6;
    const edge = (i === 0 || j === 0) ? 14 : (i === 31 || j === 31) ? -18 : 0;
    const v = Math.max(165, Math.min(255, Math.round(218 + weave + edge + (r() - 0.5) * 32)));
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.fillRect(i, j, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 2, 16, 16, 15);
  g.addColorStop(0, 'rgba(8,6,14,0.48)');
  g.addColorStop(0.65, 'rgba(8,6,14,0.22)');
  g.addColorStop(1, 'rgba(8,6,14,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  return t;
}

let DETAIL = null;
let SHADOW_MAT = null;
let SHADOW_GEO = null;
const matCache = new Map();

function M(color, emissive, metal = false) {
  const k = color + '|' + (emissive || '') + '|' + (metal ? '1' : '0');
  if (matCache.has(k)) return matCache.get(k);
  if (!DETAIL) DETAIL = detailTexture();
  const m = new THREE.MeshStandardMaterial({
    color,
    map: DETAIL,
    roughness: metal ? 0.35 : 0.86,
    metalness: metal ? 0.55 : 0.04,
  });
  if (emissive) {
    m.emissive = new THREE.Color(emissive);
    m.emissiveIntensity = 1.15;
  }
  matCache.set(k, m);
  return m;
}

const boxGeoCache = new Map();
function G(w, h, d) {
  const k = w + ',' + h + ',' + d;
  let g = boxGeoCache.get(k);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); boxGeoCache.set(k, g); }
  return g;
}

function addShadowDisc(root, radius) {
  if (!SHADOW_MAT) {
    SHADOW_MAT = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false });
    SHADOW_GEO = new THREE.PlaneGeometry(1, 1);
    SHADOW_GEO.rotateX(-Math.PI / 2);
  }
  const s = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT);
  s.position.y = 0.03;
  s.scale.set(radius * 2.2, 1, radius * 2.2);
  root.add(s);
  return s;
}

function build(parts, shadowRadius = 0) {
  const root = new THREE.Group();
  const map = {};
  const body = new THREE.Group();
  root.add(body);
  map.__body = body;
  if (shadowRadius > 0) map.__shadow = addShadowDisc(root, shadowRadius);
  for (const p of parts) {
    const piv = new THREE.Group();
    piv.position.set(...(p.at || [0, 0, 0]));
    if (p.rot) piv.rotation.set(...p.rot);
    const mesh = new THREE.Mesh(G(...p.s), M(p.c, p.e, p.metal));
    mesh.position.set(...(p.off || [0, 0, 0]));
    piv.add(mesh);
    (p.parent ? map[p.parent] : body).add(piv);
    if (p.n) { map[p.n] = piv; piv.userData.base = piv.rotation.clone(); }
  }
  return { root, map };
}

const eye = (x, y, z, s = 0.07, c = '#111', e) => ({ s: [s, s, 0.02], at: [x, y, z], c, e, parent: 'head' });

function quad(o) {
  const { L = 0.9, W = 0.5, Hh = 0.5, legH = 0.4, legW = 0.18, head = 0.42, col, belly, headCol, legCol, neckUp = 0 } = o;
  const by = legH + Hh / 2;
  const parts = [
    { n: 'torso', s: [W, Hh, L], at: [0, by, 0], c: col },
    { n: 'legFL', s: [legW, legH, legW], at: [W / 2 - legW / 2, legH, L / 2 - legW / 2 - 0.02], off: [0, -legH / 2, 0], c: legCol || col },
    { n: 'legFR', s: [legW, legH, legW], at: [-W / 2 + legW / 2, legH, L / 2 - legW / 2 - 0.02], off: [0, -legH / 2, 0], c: legCol || col },
    { n: 'legBL', s: [legW, legH, legW], at: [W / 2 - legW / 2, legH, -L / 2 + legW / 2 + 0.02], off: [0, -legH / 2, 0], c: legCol || col },
    { n: 'legBR', s: [legW, legH, legW], at: [-W / 2 + legW / 2, legH, -L / 2 + legW / 2 + 0.02], off: [0, -legH / 2, 0], c: legCol || col },
  ];
  if (neckUp) {
    parts.push({ n: 'neck', s: [W * 0.45, neckUp, W * 0.45], at: [0, by + Hh * 0.3, L / 2 - 0.05], off: [0, neckUp / 2, 0], c: col });
    parts.push({ n: 'head', s: [head * 0.8, head * 0.8, head * 1.2], at: [0, neckUp, 0], off: [0, head * 0.3, head * 0.3], c: headCol || col, parent: 'neck' });
  } else {
    parts.push({ n: 'head', s: [head, head, head], at: [0, by + Hh * 0.25, L / 2], off: [0, 0.02, head * 0.42], c: headCol || col });
  }
  const hz = neckUp ? head * 0.9 : head * 0.92, hy = neckUp ? head * 0.42 : head * 0.15;
  parts.push(eye(head * 0.26, hy, hz, 0.07), eye(-head * 0.26, hy, hz, 0.07));
  if (belly) parts.push({ s: [W * 0.9, 0.04, L * 0.8], at: [0, legH + 0.01, 0], c: belly });
  return parts;
}

function biped(o) {
  const s = o.scale || 1, legH = 0.75 * s, L = (o.limb || 0.24) * s, tw = (o.torsoW || 0.5) * s, td = (o.torsoD || 0.26) * s;
  const parts = [
    { n: 'torso', s: [tw, 0.75 * s, td], at: [0, legH + 0.375 * s, 0], c: o.shirt },
    { n: 'legL', s: [L, legH, L], at: [0.125 * s, legH, 0], off: [0, -legH / 2, 0], c: o.pants },
    { n: 'legR', s: [L, legH, L], at: [-0.125 * s, legH, 0], off: [0, -legH / 2, 0], c: o.pants },
    { n: 'armL', s: [L * 0.92, 0.72 * s, L * 0.92], at: [0.36 * s, legH + 0.7 * s, 0], off: [0, -0.3 * s, 0], c: o.arms || o.shirt },
    { n: 'armR', s: [L * 0.92, 0.72 * s, L * 0.92], at: [-0.36 * s, legH + 0.7 * s, 0], off: [0, -0.3 * s, 0], c: o.arms || o.shirt },
    { n: 'head', s: [0.48 * s, 0.48 * s, 0.48 * s], at: [0, legH + 0.75 * s, 0], off: [0, 0.24 * s, 0], c: o.skin },
    eye(0.11 * s, 0.27 * s, 0.245 * s, 0.08 * s, o.eye || '#fff', o.eyeE),
    eye(-0.11 * s, 0.27 * s, 0.245 * s, 0.08 * s, o.eye || '#fff', o.eyeE),
    eye(0.11 * s, 0.27 * s, 0.255 * s, 0.04 * s, o.pupil || '#222', o.eyeE),
    eye(-0.11 * s, 0.27 * s, 0.255 * s, 0.04 * s, o.pupil || '#222', o.eyeE),
  ];
  if (o.hands) {
    parts.push({ s: [0.23 * s, 0.14 * s, 0.23 * s], at: [0, -0.62 * s, 0], c: o.hands, parent: 'armL' });
    parts.push({ s: [0.23 * s, 0.14 * s, 0.23 * s], at: [0, -0.62 * s, 0], c: o.hands, parent: 'armR' });
  }
  return parts;
}

function weapon(kind, col, s = 1) {
  const p = 'armR', hy = -0.62 * s;
  switch (kind) {
    case 'sword': return [
      { s: [0.06, 0.9 * s, 0.12], at: [0, hy, 0.12], off: [0, 0, 0.4 * s], rot: [Math.PI / 2, 0, 0], c: col || '#d8d8e0', metal: true, parent: p },
      { s: [0.3 * s, 0.06, 0.06], at: [0, hy, 0.16], c: '#d8a82e', metal: true, parent: p },
    ];
    case 'axe': return [
      { s: [0.06, 0.8 * s, 0.06], at: [0, hy, 0.1], off: [0, 0, 0.3], rot: [Math.PI / 2, 0, 0], c: '#6b4a2a', parent: p },
      { s: [0.05, 0.3, 0.25], at: [0, hy + 0.1, 0.62], c: col || '#a6aab2', metal: true, parent: p },
    ];
    case 'club': return [
      { s: [0.14 * s, 0.14 * s, 0.7 * s], at: [0, hy, 0.4 * s], c: '#5e4128', parent: p },
      { s: [0.22 * s, 0.22 * s, 0.25 * s], at: [0, hy, 0.75 * s], c: '#4a3220', parent: p },
    ];
    case 'bow': return [
      { s: [0.05, 0.9 * s, 0.06], at: [0, hy, 0.12], c: '#6b4a2a', parent: p },
      { s: [0.01, 0.85 * s, 0.01], at: [0, hy, 0.05], c: '#ddd', parent: p },
    ];
    case 'staff': return [
      { s: [0.06, 1.35 * s, 0.06], at: [0, hy + 0.3, 0.12], c: '#5e4128', parent: p },
      { s: [0.16, 0.16, 0.16], at: [0, hy + 1.0 * s, 0.12], c: col || '#72f0ff', e: col || '#48d8ff', parent: p },
    ];
    case 'dagger': return [
      { s: [0.05, 0.4, 0.08], at: [0, hy, 0.12], off: [0, 0, 0.18], rot: [Math.PI / 2, 0, 0], c: col || '#d4d8e0', metal: true, parent: p },
    ];
    case 'shield': return [
      { s: [0.08, 0.55 * s, 0.45 * s], at: [0.1, -0.4 * s, 0.05], c: col || '#7a2a24', parent: 'armL' },
    ];
  }
  return [];
}

// ---------- Species ----------
export const SPECIES = {};
function def(id, o) {
  SPECIES[id] = Object.assign({
    id, hp: 10, speed: 1.2, dmg: 0, kind: 'passive',
    w: 0.35, h: 0.9, drops: [], xp: 1, setting: id, sound: 'bleat', pitch: 400,
  }, o);
}

def('sheep', { label: 'Sheep', hp: 8, speed: 1.1, drops: [['wool_white', 1, 2], ['raw_mutton', 1, 2]], h: 1.1, pitch: 520,
  model: () => { const p = quad({ L: 0.85, W: 0.55, Hh: 0.5, legH: 0.38, legW: 0.16, head: 0.36, col: '#efeae0', headCol: '#d8cfc0', legCol: '#d8cfc0' }); p.push({ s: [0.72, 0.62, 1.0], at: [0, 0.65, 0], c: '#f6f2e8' }, { s: [0.38, 0.14, 0.2], at: [0, 0.2, 0.1], c: '#f6f2e8', parent: 'head' }); return p; } });
def('cow', { label: 'Cow', hp: 10, speed: 1, drops: [['raw_beef', 1, 3], ['leather', 0, 2]], h: 1.4, w: 0.45, pitch: 160, sound: 'growl',
  model: () => { const p = quad({ L: 1.1, W: 0.7, Hh: 0.65, legH: 0.6, legW: 0.22, head: 0.48, col: '#3a2c24', legCol: '#3a2c24' }); p.push({ s: [0.72, 0.4, 0.42], at: [0, 0.95, 0.15], c: '#efe8dc' }, { s: [0.5, 0.3, 0.3], at: [0.01, 1.05, -0.3], c: '#efe8dc' }, { s: [0.08, 0.12, 0.08], at: [0.2, 0.22, 0.2], c: '#d8d0c0', parent: 'head' }, { s: [0.08, 0.12, 0.08], at: [-0.2, 0.22, 0.2], c: '#d8d0c0', parent: 'head' }, { s: [0.3, 0.16, 0.06], at: [0, -0.08, 0.66], c: '#c8a090', parent: 'head' }, { s: [0.25, 0.1, 0.2], at: [0, 0.55, -0.25], c: '#e8b0a8' }); return p; } });
def('pig', { label: 'Pig', hp: 10, speed: 1, drops: [['raw_pork', 1, 3]], h: 0.9, pitch: 300, sound: 'growl',
  model: () => { const p = quad({ L: 0.9, W: 0.6, Hh: 0.5, legH: 0.3, legW: 0.18, head: 0.44, col: '#e8a0a0' }); p.push({ s: [0.22, 0.16, 0.08], at: [0, -0.04, 0.44], c: '#d07a7a', parent: 'head' }, { s: [0.06, 0.06, 0.1], at: [0, 0.6, -0.48], c: '#e8a0a0' }); return p; } });
def('chicken', { label: 'Chicken', hp: 4, speed: 1.1, drops: [['raw_chicken', 1, 1], ['feather', 0, 2]], h: 0.7, w: 0.25, pitch: 900, sound: 'chirp',
  model: () => [
    { n: 'torso', s: [0.36, 0.34, 0.48], at: [0, 0.42, 0], c: '#f2f0ea' },
    { n: 'head', s: [0.24, 0.32, 0.2], at: [0, 0.55, 0.22], off: [0, 0.15, 0.04], c: '#f2f0ea' },
    { s: [0.1, 0.06, 0.12], at: [0, 0.16, 0.18], c: '#e8a020', parent: 'head' }, { s: [0.08, 0.1, 0.05], at: [0, 0.06, 0.15], c: '#c82020', parent: 'head' },
    eye(0.12, 0.2, 0.06, 0.05), eye(-0.12, 0.2, 0.06, 0.05),
    { n: 'legL', s: [0.05, 0.28, 0.05], at: [0.08, 0.28, 0], off: [0, -0.14, 0], c: '#e8a020' }, { n: 'legR', s: [0.05, 0.28, 0.05], at: [-0.08, 0.28, 0], off: [0, -0.14, 0], c: '#e8a020' },
    { n: 'wingL', s: [0.04, 0.24, 0.34], at: [0.2, 0.52, 0], off: [0, -0.1, 0], c: '#e8e4dc' }, { n: 'wingR', s: [0.04, 0.24, 0.34], at: [-0.2, 0.52, 0], off: [0, -0.1, 0], c: '#e8e4dc' },
  ] });
def('bird', { label: 'Bird', hp: 3, speed: 4, fly: true, drops: [['feather', 1, 2]], h: 0.3, w: 0.2, sound: 'chirp',
  model: (v) => { const c = ['#c84a2a', '#3a72e4', '#ecc440', '#8c54d8', '#52ba5a'][v % 5]; return [
    { n: 'torso', s: [0.2, 0.18, 0.34], at: [0, 0.15, 0], c },
    { n: 'head', s: [0.16, 0.16, 0.16], at: [0, 0.22, 0.17], off: [0, 0.03, 0.04], c },
    { s: [0.05, 0.05, 0.1], at: [0, 0.02, 0.14], c: '#e8a020', parent: 'head' }, eye(0.08, 0.05, 0.05, 0.04), eye(-0.08, 0.05, 0.05, 0.04),
    { n: 'wingL', s: [0.36, 0.03, 0.22], at: [0.1, 0.2, 0], off: [0.18, 0, 0], c }, { n: 'wingR', s: [0.36, 0.03, 0.22], at: [-0.1, 0.2, 0], off: [-0.18, 0, 0], c },
    { n: 'tail', s: [0.12, 0.03, 0.18], at: [0, 0.17, -0.16], off: [0, 0, -0.08], c },
  ]; } });
def('wisp', { label: 'Mystic Wisp', hp: 8, speed: 3.2, fly: true, drops: [['starlight_crystal', 1, 1]], h: 0.5, w: 0.28, xp: 4, sound: 'chime', setting: null,
  model: (v) => {
    const core = ['#58f6ff', '#d48aff', '#8affb8'][v % 3];
    const glow = ['#32c8ff', '#a858ff', '#48e88c'][v % 3];
    return [
      { n: 'torso', s: [0.28, 0.28, 0.28], at: [0, 0.25, 0], c: core, e: glow },
      { n: 'wingL', s: [0.34, 0.12, 0.04], at: [0.16, 0.26, 0], off: [0.18, 0, 0], c: '#eef8ff', e: core },
      { n: 'wingR', s: [0.34, 0.12, 0.04], at: [-0.16, 0.26, 0], off: [-0.18, 0, 0], c: '#eef8ff', e: core },
    ];
  } });
def('wolf', { label: 'Wolf', hp: 14, speed: 2.4, dmg: 3, kind: 'neutral', drops: [['bone', 0, 2]], h: 0.85, w: 0.3, pitch: 160, sound: 'growl',
  model: () => wolfModel('#8a8478', '#d8d0c0') });
def('white_wolf', { label: 'White Wolf', hp: 16, speed: 2.6, dmg: 4, kind: 'neutral', drops: [['bone', 0, 2], ['fur', 0, 1]], h: 0.9, w: 0.32, pitch: 180, sound: 'growl', setting: 'wolf',
  model: () => wolfModel('#eef2f6', '#ffffff', 1.1) });
def('fire_wolf', { label: 'Fire Wolf', hp: 18, speed: 3, dmg: 5, kind: 'hostile', drops: [['fire_scale', 0, 1], ['bone', 0, 2]], xp: 6, h: 0.9, w: 0.32, pitch: 120, sound: 'growl', setting: 'firewolf', fireproof: true,
  model: () => { const p = wolfModel('#2a1a14', '#3a2014', 1.1, '#ff5a1a'); p.push({ s: [0.42, 0.18, 0.5], at: [0, 0.82, 0.15], c: '#ff7a2a', e: '#ff4a00' }); return p; } });
def('cat', { label: 'Cat', hp: 8, speed: 1.6, drops: [['string', 0, 1]], h: 0.55, w: 0.22, pitch: 700, sound: 'bleat',
  model: (v) => { const c = ['#e8a050', '#3a3a3a', '#d8d0c0', '#8a7a6a'][v % 4]; const p = quad({ L: 0.62, W: 0.28, Hh: 0.26, legH: 0.26, legW: 0.1, head: 0.28, col: c });
    p.push({ s: [0.07, 0.1, 0.04], at: [0.09, 0.18, 0.1], c, parent: 'head' }, { s: [0.07, 0.1, 0.04], at: [-0.09, 0.18, 0.1], c, parent: 'head' }, { n: 'tail', s: [0.06, 0.06, 0.45], at: [0, 0.48, -0.3], off: [0, 0, -0.2], rot: [-0.9, 0, 0], c }); return p; } });
def('deer', { label: 'Deer', hp: 12, speed: 2.8, drops: [['raw_venison', 1, 3], ['leather', 0, 1]], h: 1.5, w: 0.4, pitch: 600, sound: 'bleat', skittish: true,
  model: (v) => { const p = quad({ L: 1.0, W: 0.45, Hh: 0.5, legH: 0.75, legW: 0.12, head: 0.36, col: '#9a6a3a', belly: '#e8d8b8', neckUp: 0.45 });
    if (v % 2 === 0) for (const sx of [1, -1]) { p.push({ s: [0.04, 0.35, 0.04], at: [0.1 * sx, 0.5, 0.15], rot: [0, 0, -0.4 * sx], c: '#d8c8a0', parent: 'head' }, { s: [0.04, 0.2, 0.04], at: [0.2 * sx, 0.65, 0.2], rot: [0.5, 0, -0.9 * sx], c: '#d8c8a0', parent: 'head' }, { s: [0.04, 0.18, 0.04], at: [0.17 * sx, 0.6, 0.05], rot: [-0.6, 0, -0.5 * sx], c: '#d8c8a0', parent: 'head' }); }
    p.push({ n: 'tail', s: [0.1, 0.12, 0.06], at: [0, 1.15, -0.5], c: '#f2ece0' }); return p; } });
def('llama', { label: 'Llama', hp: 15, speed: 1.4, dmg: 2, kind: 'neutral', spit: true, drops: [['leather', 0, 2], ['wool_white', 0, 1]], h: 1.8, w: 0.45, pitch: 450,
  model: (v) => { const c = ['#e8dcc4', '#8a6a4a', '#f2f0ea', '#5e4a3a'][v % 4]; const p = quad({ L: 0.95, W: 0.55, Hh: 0.6, legH: 0.7, legW: 0.18, head: 0.36, col: c, neckUp: 0.75 });
    p.push({ s: [0.08, 0.16, 0.06], at: [0.1, 0.4, 0.05], c, parent: 'head' }, { s: [0.08, 0.16, 0.06], at: [-0.1, 0.4, 0.05], c, parent: 'head' }, { s: [0.6, 0.12, 0.7], at: [0, 1.36, 0], c: ['#b8302a', '#2f4f9a', '#4a7a34', '#d8a020'][v % 4] }); return p; } });
def('bull', { label: 'Bull', hp: 22, speed: 2.2, dmg: 5, kind: 'neutral', charge: true, drops: [['raw_beef', 2, 4], ['leather', 1, 2]], h: 1.5, w: 0.55, xp: 4, pitch: 90, sound: 'growl',
  model: () => { const p = quad({ L: 1.3, W: 0.8, Hh: 0.75, legH: 0.6, legW: 0.25, head: 0.55, col: '#2a1e18' });
    p.push({ s: [0.85, 0.35, 0.55], at: [0, 1.25, 0.3], c: '#2a1e18' }, { s: [0.12, 0.1, 0.38], at: [0.3, 0.22, 0.25], rot: [0, 0.6, 0.3], c: '#e8e0c8', parent: 'head' }, { s: [0.12, 0.1, 0.38], at: [-0.3, 0.22, 0.25], rot: [0, -0.6, -0.3], c: '#e8e0c8', parent: 'head' }, { s: [0.12, 0.12, 0.04], at: [0, -0.1, 0.72], c: '#d8b648', metal: true, parent: 'head' }); return p; } });
def('boar', { label: 'Wild Boar', hp: 16, speed: 2.1, dmg: 4, kind: 'neutral', charge: true, drops: [['raw_pork', 1, 3], ['leather', 0, 1]], h: 0.95, w: 0.4, xp: 3, pitch: 220, sound: 'growl',
  model: () => { const p = quad({ L: 1.0, W: 0.6, Hh: 0.55, legH: 0.35, legW: 0.16, head: 0.46, col: '#4a3628' });
    p.push({ s: [0.1, 0.25, 0.85], at: [0, 0.92, 0], c: '#2a1e14' }, { s: [0.22, 0.18, 0.1], at: [0, -0.06, 0.46], c: '#6a4a3a', parent: 'head' }, { s: [0.04, 0.16, 0.04], at: [0.13, 0.0, 0.46], rot: [0, 0, 0.3], c: '#f2ece0', parent: 'head' }, { s: [0.04, 0.16, 0.04], at: [-0.13, 0.0, 0.46], rot: [0, 0, -0.3], c: '#f2ece0', parent: 'head' }); return p; } });
def('goat', { label: 'Goat', hp: 10, speed: 1.6, dmg: 2, kind: 'neutral', charge: true, drops: [['raw_mutton', 1, 2], ['leather', 0, 1]], h: 1.2, w: 0.35, pitch: 560,
  model: () => { const p = quad({ L: 0.8, W: 0.42, Hh: 0.45, legH: 0.5, legW: 0.13, head: 0.34, col: '#e8e4dc' });
    for (const sx of [1, -1]) p.push({ s: [0.07, 0.07, 0.3], at: [0.1 * sx, 0.22, 0.05], rot: [-0.9, 0, 0], off: [0, 0, -0.12], c: '#8a8070', parent: 'head' });
    p.push({ s: [0.1, 0.2, 0.06], at: [0, -0.2, 0.36], c: '#d8d0c0', parent: 'head' }); return p; } });
def('bear', { label: 'Bear', hp: 30, speed: 1.9, dmg: 6, kind: 'neutral', drops: [['raw_beef', 1, 3], ['leather', 1, 2]], h: 1.4, w: 0.6, xp: 5, pitch: 80, sound: 'growl',
  model: () => bearModel('#5a3a24', '#3a2414') });
def('polar_bear', { label: 'Polar Bear', hp: 34, speed: 2, dmg: 7, kind: 'neutral', drops: [['raw_beef', 1, 3], ['fur', 1, 2]], h: 1.5, w: 0.65, xp: 6, pitch: 90, sound: 'growl', setting: 'bear',
  model: () => bearModel('#f2f4f2', '#d6d8d6', 1.12) });

// Hytale-inspired Villagers (Grovefolk, Arcane Scholars, Northern Fur-Hoods, Desert Nomads, Medieval Craftsfolk)
def('villager', { label: 'Villager', hp: 20, speed: 0.95, drops: [], h: 1.85, w: 0.3, pitch: 240, setting: null, sound: 'bleat',
  model: (v, extra) => {
    const c = (extra && extra.clothes) || '#7a5a34';
    const role = v % 4; // 0: Grovefolk (leaf crown), 1: Arcane Scholar (glowing staff + wizard hat), 2: Craftsman (apron), 3: Hooded Ranger
    const skin = role === 0 ? '#78a85a' : '#c89a74';
    const p = biped({ skin, shirt: c, pants: '#4a3a2a', arms: c, hands: skin, eye: '#fff', pupil: role === 0 ? '#24581e' : '#2a4a7a' });
    p.push({ s: [0.54, 0.58, 0.32], at: [0, 1.0, 0], c });
    p.push({ s: [0.55, 0.08, 0.34], at: [0, 0.92, 0], c: '#3a2614' });
    p.push({ s: [0.1, 0.08, 0.04], at: [0, 0.92, 0.18], c: '#e8c048', metal: true });
    if (role === 0) {
      // Kweebec-inspired leaf-crowned grovefolk
      p.push({ s: [0.58, 0.2, 0.58], at: [0, 0.52, 0], c: '#489834', parent: 'head' });
      p.push({ s: [0.36, 0.18, 0.36], at: [0, 0.66, 0], c: '#66c248', parent: 'head' });
      p.push({ s: [0.12, 0.12, 0.12], at: [0.16, 0.62, 0.22], c: '#f4d458', e: '#d8b030', parent: 'head' });
    } else if (role === 1) {
      // Arcane scholar with pointed wizard hat & glowing crystal staff
      p.push({ s: [0.76, 0.08, 0.76], at: [0, 0.48, 0], c: '#3e2462', parent: 'head' });
      p.push({ s: [0.46, 0.32, 0.46], at: [0, 0.66, 0], c: '#543084', parent: 'head' });
      p.push({ s: [0.24, 0.26, 0.24], at: [0, 0.9, -0.05], c: '#683ca4', parent: 'head' });
      return p.concat(weapon('staff', '#78f4ff', 1));
    } else if (role === 2) {
      p.push({ s: [0.52, 0.1, 0.52], at: [0, 0.5, 0], c: '#4a3220', parent: 'head' });
      p.push({ s: [0.44, 0.48, 0.05], at: [0, 0.95, 0.17], c: '#e2d4b8' });
    } else {
      p.push({ s: [0.56, 0.54, 0.56], at: [0, 0.28, -0.04], c, parent: 'head' });
      p.push({ s: [0.56, 0.62, 0.06], at: [0, 1.15, -0.18], c });
    }
    return p;
  } });

def('zombie', { label: 'Zombie', hp: 20, speed: 1.6, dmg: 3, kind: 'hostile', drops: [['rotten_flesh', 0, 2]], h: 1.9, w: 0.3, xp: 5, pitch: 110, sound: 'growl', armsForward: true, burns: true,
  model: (v) => biped({ skin: ['#5e8a4a', '#6a8a5a', '#4e7a5a'][v % 3], shirt: ['#3a6a8a', '#6a4a3a', '#5a5a3a'][v % 3], pants: '#3a3a6a', eye: '#222', pupil: '#000' }) });
def('spider', { label: 'Spider', hp: 16, speed: 2.6, dmg: 2, kind: 'hostile', drops: [['string', 0, 2]], h: 0.8, w: 0.6, xp: 5, pitch: 1200, sound: 'chirp', climbs: true,
  model: (v) => spiderModel(v % 2 ? '#2a2420' : '#3a2a3a') });
def('phantom', { label: 'Phantom', hp: 20, speed: 5, dmg: 4, kind: 'hostile', fly: true, drops: [['phantom_membrane', 0, 2]], h: 0.5, w: 0.5, xp: 6, pitch: 300, setting: 'phantom', burns: true,
  model: () => [
    { n: 'torso', s: [0.55, 0.2, 0.9], at: [0, 0.2, 0], c: '#3a4a7a' },
    { n: 'head', s: [0.42, 0.22, 0.32], at: [0, 0.22, 0.45], off: [0, 0, 0.15], c: '#3a4a7a' },
    eye(0.12, 0.04, 0.32, 0.08, '#5aff7a', '#3aff5a'), eye(-0.12, 0.04, 0.32, 0.08, '#5aff7a', '#3aff5a'),
    { n: 'wingL', s: [1.2, 0.04, 0.6], at: [0.27, 0.25, 0], off: [0.6, 0, 0], c: '#5a6a9a' }, { n: 'wingR', s: [1.2, 0.04, 0.6], at: [-0.27, 0.25, 0], off: [-0.6, 0, 0], c: '#5a6a9a' },
    { n: 'tail', s: [0.25, 0.08, 0.6], at: [0, 0.2, -0.45], off: [0, 0, -0.3], c: '#3a4a7a' },
  ] });
def('earth_golem', { label: 'Earth Golem', hp: 140, speed: 1.1, dmg: 12, kind: 'hostile', boss: true, drops: [['golem_core', 1, 1], ['emerald', 1, 4], ['rune_stone', 2, 4]], h: 4.2, w: 1.0, xp: 60, pitch: 60, sound: 'growl', setting: 'golem', knockRes: 0.9,
  model: () => {
    const s = 2.3;
    const p = biped({ scale: s, skin: '#6a6a5a', shirt: '#5a5a4a', pants: '#4e4a3e', arms: '#5a5a4a', eye: '#aaff6a', pupil: '#7aff3a', eyeE: '#5aff2a', hands: '#3e3a2e' });
    p.push(
      { s: [0.6, 0.3, 0.4], at: [0, 2.9, 0.1], c: '#4f7f2e' },
      { s: [0.35, 0.45, 0.08], at: [0, 2.6, 0.32], c: '#72ffa0', e: '#38e878' }, // Glowing runic heart
      { s: [0.3, 0.2, 0.3], at: [0.4, 0.3, 0], c: '#4f7f2e', parent: 'head' },
      { s: [0.4, 0.15, 0.35], at: [0, -0.2, 0.05], c: '#4f7f2e', parent: 'armL' },
      { s: [0.22, 0.55, 0.22], at: [0.22, 3.6, -0.2], c: '#7a5a3a' }
    );
    return p;
  } });
def('ice_dragon', { label: 'Ice Dragon', hp: 260, speed: 7, dmg: 10, kind: 'hostile', fly: true, boss: true, breath: 'ice', drops: [['frost_scale', 3, 6], ['sapphire', 2, 5], ['frost_crystal', 3, 5], ['adamant', 1, 2]], h: 5.5, w: 3, scale: 2.3, xp: 150, sound: 'roar', setting: 'dragon',
  model: () => dragonModel('#8ac8f0', '#e8f6ff', '#f2f8ff', '#4ce0ff') });
def('fire_dragon', { label: 'Fire Dragon', hp: 280, speed: 7, dmg: 12, kind: 'hostile', fly: true, boss: true, breath: 'fire', fireproof: true, drops: [['fire_scale', 3, 6], ['ruby', 2, 5], ['ember_crystal', 3, 5], ['adamant', 1, 2]], h: 5.5, w: 3, scale: 2.3, xp: 160, sound: 'roar', setting: 'dragon',
  model: () => dragonModel('#a8201a', '#e88a2a', '#2a1a14', '#ff7a18') });

function wolfModel(col, belly, s = 1, eyeE) {
  const p = quad({ L: 0.85 * s, W: 0.36 * s, Hh: 0.36 * s, legH: 0.42 * s, legW: 0.12 * s, head: 0.36 * s, col, belly });
  p.push(
    { s: [0.16, 0.12, 0.2], at: [0, -0.04, 0.3 * s], c: belly, parent: 'head' },
    { s: [0.08, 0.14, 0.05], at: [0.1, 0.22, 0.05], c: col, parent: 'head' },
    { s: [0.08, 0.14, 0.05], at: [-0.1, 0.22, 0.05], c: col, parent: 'head' },
    { n: 'tail', s: [0.1, 0.1, 0.45 * s], at: [0, 0.68 * s, -0.42 * s], off: [0, 0, -0.2 * s], rot: [-0.5, 0, 0], c: eyeE ? '#ff7a2a' : col, e: eyeE ? '#ff4a00' : undefined }
  );
  if (eyeE) p.push(eye(0.09, 0.07, 0.33, 0.06, '#ffb03a', eyeE), eye(-0.09, 0.07, 0.33, 0.06, '#ffb03a', eyeE));
  return p;
}
function bearModel(col, dark, s = 1) {
  const p = quad({ L: 1.3 * s, W: 0.85 * s, Hh: 0.75 * s, legH: 0.5 * s, legW: 0.28 * s, head: 0.55 * s, col });
  p.push({ s: [0.28, 0.2, 0.2], at: [0, -0.08, 0.5 * s], c: dark, parent: 'head' }, { s: [0.12, 0.12, 0.06], at: [0.2, 0.3, 0.1], c: dark, parent: 'head' }, { s: [0.12, 0.12, 0.06], at: [-0.2, 0.3, 0.1], c: dark, parent: 'head' }, { s: [0.9 * s, 0.3, 0.6], at: [0, 1.3 * s, 0.2], c: col });
  return p;
}
function spiderModel(col) {
  const p = [
    { n: 'torso', s: [0.55, 0.4, 0.5], at: [0, 0.5, 0.15], c: col },
    { s: [0.8, 0.6, 0.8], at: [0, 0.6, -0.45], c: col },
    { n: 'head', s: [0.45, 0.4, 0.4], at: [0, 0.5, 0.4], off: [0, 0, 0.2], c: col },
    eye(0.12, 0.08, 0.41, 0.07, '#c81a1a', '#ff2020'), eye(-0.12, 0.08, 0.41, 0.07, '#c81a1a', '#ff2020'),
    eye(0.06, 0.15, 0.41, 0.05, '#c81a1a', '#ff2020'), eye(-0.06, 0.15, 0.41, 0.05, '#c81a1a', '#ff2020'),
  ];
  for (let i = 0; i < 4; i++) for (const sx of [1, -1]) p.push({ n: 'sleg' + i + (sx > 0 ? 'L' : 'R'), s: [0.9, 0.08, 0.08], at: [0.25 * sx, 0.5, 0.35 - i * 0.18], off: [0.45 * sx, 0, 0], rot: [0, (i - 1.5) * 0.35 * sx, -0.5 * sx], c: col });
  return p;
}
function dragonModel(col, belly, horn, glow) {
  const p = [
    { n: 'torso', s: [1.5, 1.2, 3.0], at: [0, 2.0, 0], c: col },
    { s: [1.2, 0.2, 2.6], at: [0, 1.38, 0], c: belly },
    { s: [0.55, 0.45, 0.6], at: [0, 1.9, 1.25], c: glow, e: glow }, // Glowing arcane chest core
    { n: 'neck1', s: [0.7, 0.7, 1.2], at: [0, 2.3, 1.4], off: [0, 0.2, 0.5], rot: [-0.5, 0, 0], c: col },
    { n: 'neck2', s: [0.6, 0.6, 1.1], at: [0, 0.25, 1.05], off: [0, 0, 0.5], rot: [0.25, 0, 0], c: col, parent: 'neck1' },
    { n: 'head', s: [0.9, 0.7, 1.3], at: [0, 0, 1.05], off: [0, 0, 0.55], rot: [0.3, 0, 0], c: col, parent: 'neck2' },
    { n: 'jaw', s: [0.8, 0.2, 1.1], at: [0, -0.35, 0.2], off: [0, 0, 0.5], c: belly, parent: 'head' },
    { s: [0.12, 0.12, 0.65], at: [0.3, 0.45, 0.1], rot: [0.6, 0, 0], off: [0, 0, -0.25], c: horn, parent: 'head' },
    { s: [0.12, 0.12, 0.65], at: [-0.3, 0.45, 0.1], rot: [0.6, 0, 0], off: [0, 0, -0.25], c: horn, parent: 'head' },
    { s: [0.15, 0.1, 0.02], at: [0.3, 0.15, 1.21], c: glow, e: glow, parent: 'head' },
    { s: [0.15, 0.1, 0.02], at: [-0.3, 0.15, 1.21], c: glow, e: glow, parent: 'head' },
  ];
  for (let i = 0; i < 6; i++) p.push({ s: [0.14, 0.4, 0.25], at: [0, 2.7, 1.2 - i * 0.5], c: i % 2 === 0 ? glow : horn, e: i % 2 === 0 ? glow : undefined });
  for (const [n, x, z] of [['legFL', 0.6, 1.0], ['legFR', -0.6, 1.0], ['legBL', 0.6, -1.0], ['legBR', -0.6, -1.0]]) p.push({ n, s: [0.38, 1.4, 0.45], at: [x, 1.8, z], off: [0, -0.6, 0], c: col });
  let par = null;
  for (let i = 0; i < 5; i++) { const n = 'tail' + i, sz = 0.7 - i * 0.11; p.push({ n, s: [sz, sz, 1.0], at: i ? [0, 0, -0.9] : [0, 2.0, -1.5], off: [0, 0, -0.45], c: col, parent: par || undefined }); par = n; }
  for (const sx of [1, -1]) {
    const s = sx > 0 ? 'L' : 'R';
    p.push({ n: 'wing' + s, s: [2.5, 0.1, 1.6], at: [0.7 * sx, 2.5, 0.4], off: [1.25 * sx, 0, -0.3], c: col });
    p.push({ n: 'wingTip' + s, s: [2.5, 0.06, 1.3], at: [2.5 * sx, 0, 0], off: [1.25 * sx, 0, -0.4], c: belly, parent: 'wing' + s });
    p.push({ s: [2.5, 0.16, 0.14], at: [0, 0.05, 0.45], off: [1.25 * sx, 0, 0], c: horn, parent: 'wing' + s });
  }
  return p;
}

// ---------- Goblins: 7 tribes x 5 roles = 35 types ----------
const GOB_TRIBES = [['Moss', '#6a9a3a', '#4a3a24'], ['Cave', '#7a8a6a', '#3a3a3a'], ['Frost', '#8ab0c0', '#d8e8f0'], ['Ember', '#b8603a', '#3a1a10'], ['Bog', '#5a6a3a', '#3a4a2a'], ['Stone', '#8a8a7a', '#5a5a52'], ['Shadow', '#4a3a5a', '#1a1420']];
const GOB_ROLES = [['Grunt', 'club', 1, 12, 3, 2.2], ['Archer', 'bow', 0.95, 10, 2, 2.0], ['Shaman', 'staff', 0.9, 10, 2, 1.8], ['Brute', 'axe', 1.35, 26, 6, 1.7], ['Scout', 'dagger', 0.85, 8, 2, 3.0]];
export const GOBLIN_TYPES = [];
for (const [tn, skin, gear] of GOB_TRIBES) for (const [rn, wpn, sc, hp, dmg, spd] of GOB_ROLES) {
  const id = 'goblin_' + tn.toLowerCase() + '_' + rn.toLowerCase();
  GOBLIN_TYPES.push(id);
  def(id, { label: `${tn} Goblin ${rn}`, hp, dmg, speed: spd, kind: 'hostile', ranged: wpn === 'bow' ? 'arrow' : wpn === 'staff' ? (tn === 'Frost' ? 'ice' : 'fire') : null,
    drops: [['goblin_ear', 0, 1], ['iron_ingot', 0, rn === 'Brute' ? 1 : 0], ['bone', 0, 1]], h: 1.4 * sc, w: 0.3 * sc, xp: 4 + (rn === 'Brute' ? 6 : 0), pitch: 500, sound: 'growl', setting: 'goblin', day: true,
    model: () => {
      const s = 0.72 * sc;
      const p = biped({ scale: s, skin, shirt: gear, pants: '#3a2a1a', arms: skin, eye: '#ffe03a', pupil: '#a01010' });
      p.push(
        { s: [0.32, 0.12, 0.04], at: [0.3 * s, 0.32 * s, 0], rot: [0, 0, 0.5], c: skin, parent: 'head' },
        { s: [0.32, 0.12, 0.04], at: [-0.3 * s, 0.32 * s, 0], rot: [0, 0, -0.5], c: skin, parent: 'head' },
        { s: [0.1, 0.12, 0.12], at: [0, 0.2 * s, 0.28 * s], c: skin, parent: 'head' }
      );
      if (rn === 'Shaman') p.push({ s: [0.5 * s, 0.35 * s, 0.5 * s], at: [0, 0.55 * s, 0], c: '#6a2a8a', parent: 'head' });
      if (rn === 'Brute') p.push({ s: [0.6 * s, 0.2 * s, 0.4 * s], at: [0, 1.45 * s, 0], c: '#5a5a5a', metal: true });
      if (rn === 'Scout') p.push({ s: [0.52 * s, 0.2 * s, 0.52 * s], at: [0, 0.5 * s, -0.02], c: '#3a5a2a', parent: 'head' });
      return p.concat(weapon(wpn, tn === 'Ember' ? '#ff6a2a' : tn === 'Frost' ? '#9ad8ff' : undefined, s));
    } });
}

// ---------- Skeletons: 19 lineages x 2 roles = 38 types ----------
const SK_LINES = [
  ['Bone', '#e8e4d4', null], ['Frost', '#cfe8f4', '#7ab0d8'], ['Desert', '#e0c890', '#c8a050'], ['Mossy', '#b8c49a', '#4f7f2e'], ['Ash', '#6a6660', '#2a2622'], ['Royal', '#ece4c8', '#d8a020'],
  ['Sunken', '#a8c0b0', '#3a6a7a'], ['Crypt', '#c8c0b0', '#4a3a5a'], ['Plague', '#b0b890', '#5a6a2a'], ['Blood', '#d8b0a8', '#8a1a1a'], ['Shadow', '#5a5468', '#1a1424'], ['Iron', '#d8d4cc', '#8a8e94'],
  ['Gilded', '#ece0b0', '#e8b62a'], ['Crystal', '#d8f0f8', '#6ff2e8'], ['Ancient', '#c0b498', '#7a6a4a'], ['Forest', '#d0d4b4', '#6a4a2a'], ['Swamp', '#a8a888', '#3e4a2a'], ['Mountain', '#d8d8d8', '#5a5a62'], ['Lava', '#5a3a30', '#ff5a1a'],
];
export const SKELETON_TYPES = [];
for (const [ln, bone, armor] of SK_LINES) for (const role of ['Warrior', 'Archer']) {
  const id = 'skeleton_' + ln.toLowerCase() + '_' + role.toLowerCase();
  SKELETON_TYPES.push(id);
  const tough = ['Royal', 'Iron', 'Gilded', 'Ancient', 'Lava', 'Crystal'].includes(ln);
  def(id, { label: `${ln} Skeleton ${role}`, hp: tough ? 26 : 18, dmg: role === 'Warrior' ? (tough ? 5 : 3) : 2, speed: 1.8, kind: 'hostile', ranged: role === 'Archer' ? (ln === 'Frost' ? 'ice' : ln === 'Lava' ? 'fire' : 'arrow') : null,
    drops: [['bone', 0, 2], ['iron_ingot', 0, tough ? 1 : 0]], h: 1.95, w: 0.3, xp: tough ? 8 : 5, pitch: 1500, sound: 'chirp', setting: 'skeleton', burns: ln !== 'Lava', fireproof: ln === 'Lava',
    model: () => {
      const p = biped({ limb: 0.12, torsoW: 0.16, torsoD: 0.12, skin: bone, shirt: bone, pants: bone, arms: bone, eye: '#111', pupil: ln === 'Lava' ? '#ff5a1a' : (ln === 'Crystal' ? '#6ff2e8' : '#000'), eyeE: ln === 'Lava' ? '#ff3a00' : ln === 'Crystal' ? '#3fd2c8' : undefined });
      for (let i = 0; i < 4; i++) p.push({ s: [0.44 - i * 0.03, 0.06, 0.24], at: [0, 1.12 + i * 0.13, 0], c: bone });
      p.push({ s: [0.4, 0.08, 0.2], at: [0, 0.78, 0], c: bone });
      if (armor) p.push({ s: [0.54, 0.22, 0.54], at: [0, 0.42, 0], c: armor, metal: true, parent: 'head' }, { s: [0.5, 0.22, 0.3], at: [0, 1.46, 0], c: armor, metal: true });
      if (ln === 'Royal' || ln === 'Gilded') p.push({ s: [0.4, 0.14, 0.4], at: [0, 0.6, 0], c: '#e8b62a', metal: true, parent: 'head' });
      return p.concat(role === 'Archer' ? weapon('bow') : weapon('sword', armor || '#cfcfcf')).concat(role === 'Warrior' && tough ? weapon('shield', armor) : []);
    } });
}

const PASSIVE_BY_BIOME = {
  [BIOME.PLAINS]: ['sheep', 'cow', 'pig', 'chicken', 'bull', 'bird', 'llama'],
  [BIOME.FOREST]: ['deer', 'boar', 'wolf', 'pig', 'chicken', 'bird', 'cat', 'bear', 'wisp'],
  [BIOME.DARK_FOREST]: ['boar', 'wolf', 'bear', 'deer', 'bird', 'wisp'],
  [BIOME.REDWOOD]: ['deer', 'bear', 'wolf', 'bird', 'boar', 'wisp'],
  [BIOME.TUNDRA]: ['white_wolf', 'goat', 'deer', 'polar_bear', 'llama'],
  [BIOME.SNOW]: ['polar_bear', 'white_wolf', 'goat', 'bird'],
  [BIOME.MOUNTAINS]: ['goat', 'llama', 'bird', 'wolf'],
  [BIOME.PEAKS]: ['goat', 'white_wolf'],
  [BIOME.DESERT]: ['llama', 'bird'],
  [BIOME.BEACH]: ['chicken', 'bird', 'cat'],
};

let MOB_ID = 1;
export class Mob {
  constructor(spId, x, y, z, variant = 0, extra) {
    const sp = SPECIES[spId]; this.sp = sp; this.id = MOB_ID++;
    this.variant = variant; this.extra = extra || {};
    const shadowR = sp.fly ? 0 : Math.max(0.32, sp.w * 1.1);
    const { root, map } = build(sp.model(variant, extra), shadowR);
    if (sp.scale) map.__body.scale.setScalar(sp.scale);
    this.group = root; this.parts = map;
    this.pos = { x, y, z }; this.vel = { x: 0, y: 0, z: 0 }; this.w = sp.w; this.h = sp.h;
    this.hp = sp.hp; this.yaw = Math.random() * Math.PI * 2; this.targetYaw = this.yaw;
    this.state = 'idle'; this.timer = Math.random() * 3; this.phase = Math.random() * 10; this.hurtT = 0; this.attackCd = 0; this.dead = 0;
    this.angry = sp.kind === 'hostile'; this.home = { x, y, z }; this.anim = 0;
    this.group.position.set(x, y, z);
    this.alt = y;
  }
}

export class MobManager {
  constructor(scene, world, settings, game) {
    this.scene = scene; this.world = world; this.settings = settings; this.game = game;
    this.mobs = []; this.projectiles = []; this.spawnTimer = 0; this.structSpawned = new Set();
    this.group = new THREE.Group(); scene.add(this.group);
  }
  enabled(sp) { if (!sp.setting) return true; return this.settings['mob_' + sp.setting] !== false; }
  add(spId, x, y, z, variant, extra, force = false) {
    const sp = SPECIES[spId]; if (!sp) return null;
    if (!force) {
      if (!this.enabled(sp)) return null;
      if (sp.boss && !this.settings.bossSpawns) return null;
      if (sp.kind === 'hostile' && this.settings.difficulty === 'Peaceful') return null;
    }
    const m = new Mob(spId, x, y, z, variant ?? Math.floor(Math.random() * 8), extra);
    this.mobs.push(m); this.group.add(m.group);
    return m;
  }
  spawnFromEgg(key, x, y, z) {
    let spId = key;
    if (key === 'goblin_random') spId = GOBLIN_TYPES[Math.floor(Math.random() * GOBLIN_TYPES.length)];
    else if (key === 'skeleton_random') spId = SKELETON_TYPES[Math.floor(Math.random() * SKELETON_TYPES.length)];
    const sp = SPECIES[spId];
    if (!sp) return null;
    const spawnY = sp.fly ? y + (sp.boss ? 8 : 2) : y;
    const extra = spId === 'villager' ? { clothes: VILLAGE_STYLES[Math.floor(Math.random() * VILLAGE_STYLES.length)][8], village: 'Sky Craft' } : undefined;
    const m = this.add(spId, x, spawnY, z, Math.floor(Math.random() * 8), extra, true);
    if (m) {
      this.game.burst(x, spawnY + 0.6, z, sp.boss ? 0xffa83a : 0x78f4ff, 14);
      sfx('magic');
    }
    return m;
  }
  remove(m) { this.group.remove(m.group); const i = this.mobs.indexOf(m); if (i >= 0) this.mobs.splice(i, 1); }
  clear() { for (const m of [...this.mobs]) this.remove(m); for (const p of this.projectiles) this.scene.remove(p.mesh); this.projectiles = []; }

  trySpawn(player, daylight) {
    const w = this.world, gen = w.gen;
    const passive = this.mobs.filter(m => m.sp.kind !== 'hostile' && !m.sp.boss).length;
    const hostile = this.mobs.filter(m => m.sp.kind === 'hostile' && !m.sp.boss).length;
    const pr = this.settings.passiveRate, hr = this.settings.hostileRate;
    if (passive < 22 * pr && Math.random() < 0.6 * pr) {
      const a = Math.random() * Math.PI * 2, d = 24 + Math.random() * 30;
      const x = Math.floor(player.pos.x + Math.cos(a) * d), z = Math.floor(player.pos.z + Math.sin(a) * d);
      const c = gen.column(x, z), list = PASSIVE_BY_BIOME[c.biome];
      if (list) {
        const y = w.columnTop(x, z);
        if (y > 0 && w.getBlock(x, y + 1, z) === 0 && w.getBlock(x, y, z) !== this.game.WATER) {
          const sp = list[Math.floor(Math.random() * list.length)];
          const herd = SPECIES[sp].fly ? 2 : (SPECIES[sp].kind === 'neutral' && sp !== 'goat' ? 1 + (Math.random() * 2 | 0) : 2 + (Math.random() * 3 | 0));
          for (let i = 0; i < herd; i++) {
            const ox = x + ((Math.random() * 4 - 2) | 0), oz = z + ((Math.random() * 4 - 2) | 0);
            const oy = w.columnTop(ox, oz);
            if (oy > 0) this.add(sp, ox + 0.5, (SPECIES[sp].fly ? oy + (sp === 'wisp' ? 3 : 8) : oy + 1), oz + 0.5);
          }
        }
      }
    }
    if (this.settings.difficulty === 'Peaceful' || hostile >= 18 * hr || Math.random() > 0.7 * hr) return;
    const a = Math.random() * Math.PI * 2, d = 18 + Math.random() * 26;
    const x = Math.floor(player.pos.x + Math.cos(a) * d), z = Math.floor(player.pos.z + Math.sin(a) * d);
    const c = gen.column(x, z);
    const cave = Math.random() < 0.5;
    if (cave) {
      const py = Math.floor(player.pos.y);
      for (let tries = 0; tries < 8; tries++) {
        const y = py - 10 + Math.floor(Math.random() * 20);
        if (y < 4 || y > c.h - 6) continue;
        const below = w.getBlock(x, y - 1, z);
        if (w.getBlock(x, y, z) === 0 && w.getBlock(x, y + 1, z) === 0 && below !== 0 && below !== UNLOADED) {
          const sp = this.pickHostile(c.biome, true); if (sp) this.add(sp, x + 0.5, y, z + 0.5); return;
        }
      }
      return;
    }
    if (daylight > 0.35) {
      if (c.biome === BIOME.DARK_FOREST && Math.random() < 0.3) {
        const y = w.columnTop(x, z);
        if (y > 0) this.add(GOBLIN_TYPES[Math.floor(Math.random() * GOBLIN_TYPES.length)], x + 0.5, y + 1, z + 0.5);
      }
      return;
    }
    const y = w.columnTop(x, z); if (y <= 0) return;
    if (Math.random() < 0.12) { this.add('phantom', x + 0.5, y + 22, z + 0.5); return; }
    const sp = this.pickHostile(c.biome, false); if (sp) this.add(sp, x + 0.5, y + 1, z + 0.5);
  }

  pickHostile(biome, cave) {
    const r = Math.random();
    const skLine = {
      [BIOME.SNOW]: ['frost', 'crystal'], [BIOME.TUNDRA]: ['frost', 'mountain'], [BIOME.PEAKS]: ['frost', 'crystal'],
      [BIOME.DESERT]: ['desert', 'gilded'], [BIOME.DARK_FOREST]: ['shadow', 'plague', 'crypt'],
      [BIOME.FOREST]: ['forest', 'mossy'], [BIOME.REDWOOD]: ['forest', 'ancient'], [BIOME.MOUNTAINS]: ['mountain', 'iron'],
      [BIOME.OCEAN]: ['sunken'], [BIOME.BEACH]: ['sunken'],
    }[biome] || ['bone', 'ash', 'blood', 'royal'];
    const skel = () => {
      let pool = SKELETON_TYPES.filter(t => skLine.some(l => t.includes('_' + l + '_')));
      if (cave && Math.random() < 0.5) pool = SKELETON_TYPES.filter(t => /bone|ash|crypt|iron|lava|crystal|ancient|blood/.test(t));
      return pool[Math.floor(Math.random() * pool.length)] || SKELETON_TYPES[0];
    };
    if ((biome === BIOME.DESERT || biome === BIOME.MOUNTAINS) && r < 0.15) return 'fire_wolf';
    if (r < 0.32) return 'zombie';
    if (r < 0.52) return 'spider';
    if (r < 0.78) return skel();
    return GOBLIN_TYPES[Math.floor(Math.random() * GOBLIN_TYPES.length)];
  }

  spawnStructureResidents(player) {
    const w = this.world;
    for (const s of structuresNear(w.gen, player.pos.x, player.pos.z, 70)) {
      const key = s.type + ':' + s.x + ':' + s.z;
      if (this.structSpawned.has(key)) continue;
      if (Math.hypot(s.x - player.pos.x, s.z - player.pos.z) > 64) continue;
      if (!w.getChunk(Math.floor(s.x / 16), Math.floor(s.z / 16))) continue;
      this.structSpawned.add(key);
      const sp0 = w.gen.spawn, nearStart = sp0 && Math.hypot(s.x - sp0.x, s.z - sp0.z) < 260;
      const top = (x, z) => w.columnTop(Math.floor(x), Math.floor(z)) + 1;
      const R = mulberry32(s.seed || 7);
      if (s.type === 'village') {
        const st = VILLAGE_STYLES[s.style || 0];
        const jobs = ['Blacksmith', 'Librarian', 'Farmer', 'Herbalist', 'Alchemist', 'Mason'];
        for (let i = 0; i < 6; i++) {
          const a = R() * 6.28, d = 6 + R() * 16, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
          const m = this.add('villager', x, top(x, z), z, i, { clothes: st[8], village: st[0] });
          if (m) { m.home = { x, y: 0, z }; m.villageName = st[0]; m.job = jobs[i % jobs.length]; }
        }
        for (let i = 0; i < 2; i++) this.add('cat', s.x + 3 + i, top(s.x + 3 + i, s.z + 3), s.z + 3);
        for (let i = 0; i < 3; i++) this.add('chicken', s.x - 6 + i, top(s.x - 6 + i, s.z - 6), s.z - 6);
      } else if (s.type === 'arcane_shrine') {
        for (let i = 0; i < 3; i++) this.add('wisp', s.x + (i - 1) * 3, s.y + 18, s.z + (i % 2 ? 2 : -2), i);
      } else if (s.type === 'goblin_camp' || s.type === 'camp') {
        const tribe = Math.floor(R() * 7), n = s.type === 'goblin_camp' ? 6 : 3;
        for (let i = 0; i < n; i++) {
          const id = GOBLIN_TYPES[tribe * 5 + Math.floor(R() * 5)];
          const x = s.x + R() * 8 - 4, z = s.z + R() * 8 - 4;
          const m = this.add(id, x, top(x, z), z);
          if (m) m.home = { x: s.x, y: 0, z: s.z };
        }
      } else if (s.type === 'ice_castle') {
        const m = nearStart ? null : this.add('ice_dragon', s.x, top(s.x, s.z) + 30, s.z);
        if (m) m.home = { x: s.x, y: top(s.x, s.z) + 28, z: s.z };
        for (let i = 0; i < 4; i++) this.add(SKELETON_TYPES.find(t => t.includes('frost_' + (i % 2 ? 'archer' : 'warrior'))), s.x + i * 2 - 3, top(s.x, s.z + 6), s.z + 6);
      } else if (s.type === 'temple') {
        const m = nearStart ? null : this.add('earth_golem', s.x, top(s.x, s.z), s.z - 4);
        if (m) m.home = { x: s.x, y: 0, z: s.z };
      } else if (s.type === 'pyramid') {
        for (let i = 0; i < 4; i++) this.add(SKELETON_TYPES.find(t => t.includes('desert_' + (i % 2 ? 'archer' : 'warrior'))), s.x + i - 2, top(s.x, s.z - 18), s.z - 18);
      } else if (s.type === 'castle') {
        const line = s.castleKind === 'arcane_citadel' ? 'crystal' : s.castleKind === 'obsidian_keep' ? 'lava' : 'royal';
        for (let i = 0; i < 4; i++) this.add(SKELETON_TYPES.find(t => t.includes(line + '_' + (i % 2 ? 'archer' : 'warrior'))), s.x + i * 2 - 3, top(s.x, s.z), s.z - 2);
      } else if (s.type === 'kneeling_king') {
        if (!nearStart && R() < 0.6) {
          const m = this.add('fire_dragon', s.x, top(s.x, s.z) + 34, s.z);
          if (m) m.home = { x: s.x, y: top(s.x, s.z) + 30, z: s.z };
        }
      } else if (s.type === 'shipwreck') {
        for (let i = 0; i < 2; i++) this.add(SKELETON_TYPES.find(t => t.includes('sunken_' + (i % 2 ? 'archer' : 'warrior'))), s.x + i, top(s.x + i, s.z), s.z);
      }
    }
  }

  interactVillager(m, player) {
    const vname = m.villageName || 'Sky Craft';
    const msg = GREETINGS[m.id % GREETINGS.length].replace('%v', vname);
    this.game.chat(msg);
    sfx('chime');
    if (!m.gifted) {
      m.gifted = true;
      const gifts = ['bread', 'apple', 'arcane_lantern', 'amethyst_crystal'];
      const g = gifts[m.id % gifts.length];
      player.give(g, 1);
      this.game.burst(m.pos.x, m.pos.y + 1.5, m.pos.z, 0x78f4ff, 8);
      this.game.chat(`The villager shares a gift: 1× ${g.replace(/_/g, ' ')}!`);
    }
  }

  tryTameOrFeed(m, itemInfo, player) {
    if (!m || m.dead || !itemInfo) return false;
    const id = m.sp.id;
    const isWolf = id === 'wolf' || id === 'white_wolf' || id === 'fire_wolf';
    const isCat = id === 'cat';
    const isMeatOrBone = itemInfo.kind === 'meat' || itemInfo.name === 'bone';
    const isCrop = itemInfo.name === 'wheat_item' || itemInfo.name === 'apple' || itemInfo.name === 'bread';
    if (isWolf && isMeatOrBone) {
      m.hp = m.sp.hp; m.provoked = false;
      if (!m.tamed) {
        m.tamed = true;
        const collar = new THREE.Mesh(G(0.42, 0.1, 0.42), new THREE.MeshStandardMaterial({
          color: id === 'fire_wolf' ? '#ff7828' : '#3ce8ff',
          emissive: new THREE.Color(id === 'fire_wolf' ? '#ff4410' : '#18a8d8'),
          emissiveIntensity: 0.45,
        }));
        collar.position.set(0, 0.72, 0.42);
        if (m.parts.__body) m.parts.__body.add(collar);
        sfx('tame');
        this.game.burst(m.pos.x, m.pos.y + 0.9, m.pos.z, 0x72f8ff, 14);
        this.game.toast(`${m.sp.label} Tamed!`, 'Your loyal companion will follow and defend you');
      } else {
        sfx('eat');
        this.game.burst(m.pos.x, m.pos.y + 0.9, m.pos.z, 0x64ff98, 8);
        this.game.chat(`${m.sp.label} happily eats and recovers full health!`);
      }
      return true;
    }
    if (isCat && (itemInfo.name === 'cooked_fish' || itemInfo.kind === 'meat')) {
      m.hp = m.sp.hp;
      if (!m.tamed) {
        m.tamed = true;
        const collar = new THREE.Mesh(G(0.28, 0.08, 0.28), new THREE.MeshStandardMaterial({ color: '#f2c848', metalness: 0.5 }));
        collar.position.set(0, 0.48, 0.28);
        if (m.parts.__body) m.parts.__body.add(collar);
        sfx('tame');
        this.game.burst(m.pos.x, m.pos.y + 0.6, m.pos.z, 0xffe484, 12);
        this.game.toast('Cat Tamed!', 'Your mystical feline companion follows you');
      } else {
        sfx('eat');
        this.game.burst(m.pos.x, m.pos.y + 0.6, m.pos.z, 0xffe484, 6);
      }
      return true;
    }
    if ((m.sp.kind === 'passive' || id === 'goat' || id === 'llama') && isCrop) {
      m.hp = Math.min(m.sp.hp, m.hp + 6);
      m.fleeT = 0;
      sfx('eat');
      this.game.burst(m.pos.x, m.pos.y + 0.9, m.pos.z, 0x7eff88, 8);
      this.game.chat(`You feed the ${m.sp.label}.`);
      return true;
    }
    return false;
  }

  spawnPlayerSpell(kind, player, dmg = 10) {
    const o = player.eye(), d = player.lookDir();
    const start = new THREE.Vector3(o.x + d.x * 0.7, o.y + d.y * 0.7 - 0.1, o.z + d.z * 0.7);
    const dir = new THREE.Vector3(d.x, d.y, d.z).normalize();
    const cfg = {
      starlight: { speed: 28, color: 0x6ef6ff, light: [0.38, 0.95, 1.0], rad: 9, size: 0.26, grav: 0, sfx: 'spell' },
      frost: { speed: 25, color: 0xa4dcff, light: [0.55, 0.85, 1.0], rad: 8, size: 0.28, grav: 0.8, sfx: 'iceSpell' },
      fireball: { speed: 22, color: 0xff7a24, light: [1.0, 0.48, 0.12], rad: 12, size: 0.34, grav: 1.4, sfx: 'fireSpell' },
      arrow: { speed: 32, color: 0xd8c89c, light: null, rad: 0, size: 0.08, grav: 10, sfx: 'bow' },
    }[kind] || { speed: 26, color: 0x6ef6ff, light: [0.4, 0.9, 1.0], rad: 8, size: 0.24, grav: 0, sfx: 'spell' };

    let mesh;
    if (kind === 'arrow') {
      mesh = new THREE.Mesh(G(0.06, 0.06, 0.72), new THREE.MeshStandardMaterial({ color: '#9c7848', roughness: 0.8 }));
    } else {
      mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(cfg.size, 0),
        new THREE.MeshBasicMaterial({ color: cfg.color })
      );
    }
    mesh.position.copy(start);
    mesh.lookAt(start.clone().add(dir));
    this.scene.add(mesh);
    sfx(cfg.sfx);
    this.game.burst(start.x, start.y, start.z, cfg.color, kind === 'arrow' ? 3 : 7);
    this.projectiles.push({
      mesh,
      vel: dir.multiplyScalar(cfg.speed),
      dmg,
      kind,
      fromPlayer: true,
      grav: cfg.grav,
      color: cfg.color,
      light: cfg.light,
      rad: cfg.rad,
      life: 3.5,
    });
  }

  update(dt, player, daylight, t) {
    const w = this.world, diff = { Peaceful: 0, Easy: 0.5, Normal: 1, Hard: 1.5 }[this.settings.difficulty];
    const creative = player.mode === 'creative';
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) { this.spawnTimer = 1.0; this.trySpawn(player, daylight); this.spawnStructureResidents(player); }
    let boss = null, bossD = 1e9;

    for (const m of [...this.mobs]) {
      const sp = m.sp;
      const dx = player.pos.x - m.pos.x, dz = player.pos.z - m.pos.z, dy = player.pos.y - m.pos.y;
      const dist = Math.hypot(dx, dz);
      if (dist > (sp.boss ? 160 : 96) && !m.villageName && !m.tamed && !m.questWolf) { this.remove(m); continue; }
      if (!w.getChunk(Math.floor(m.pos.x / 16), Math.floor(m.pos.z / 16))) { if (dist > 40 && !m.tamed && !m.questWolf) this.remove(m); continue; }
      if (m.dead) { m.dead += dt; m.group.rotation.z = Math.min(Math.PI / 2, m.dead * 4); m.group.position.y = m.pos.y + Math.min(0.3, m.dead); if (m.dead > 1.0) this.remove(m); continue; }
      if (sp.boss && dist < 72 && m.angry !== false) { if (dist < bossD) { bossD = dist; boss = m; } }
      m.timer -= dt; m.attackCd -= dt; m.hurtT -= dt;
      if (m.chillT > 0) { m.chillT -= dt; if (this.settings.particles && Math.random() < dt * 4) this.game.burst(m.pos.x, m.pos.y + m.h * 0.6, m.pos.z, 0x9ae2ff, 1); }

      if (sp.burns && daylight > 0.6 && !sp.boss && Math.random() < dt * 0.5) {
        const top = w.columnTop(Math.floor(m.pos.x), Math.floor(m.pos.z));
        if (top <= m.pos.y) this.damage(m, 2, null);
      }

      const hostileNow = !creative && !m.tamed && (sp.kind === 'hostile' || (sp.kind === 'neutral' && m.provoked));
      let moveX = 0, moveZ = 0, speed = sp.speed * (m.chillT > 0 ? 0.52 : 1);
      const sees = dist < (sp.boss ? 48 : 18) && Math.abs(dy) < 12 && !player.dead;

      // Injured Quest Wolf rests peacefully until healed
      if (m.injured) {
        m.wolfState = 'sleeping';
        m.state = 'idle';
        m.targetYaw = Math.atan2(dx, dz);
      } else if (m.tamed) {
        // Tamed Companion AI: sitting, sleeping at night, walking, running & defending player!
        let foe = null, fd = 12;
        if (sp.id.includes('wolf') && !m.sitting) {
          for (const o of this.mobs) {
            if (!o.dead && !o.tamed && o.sp.kind === 'hostile') {
              const d2 = Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z);
              if (d2 < fd) { fd = d2; foe = o; }
            }
          }
        }
        if (m.sitting) {
          m.state = 'idle';
          m.wolfState = daylight < 0.35 ? 'sleeping' : 'sitting';
          m.targetYaw = Math.atan2(dx, dz);
        } else if (foe) {
          const ex = foe.pos.x - m.pos.x, ez = foe.pos.z - m.pos.z;
          m.targetYaw = Math.atan2(ex, ez);
          moveX = ex / (fd || 1); moveZ = ez / (fd || 1); speed *= 1.3;
          m.wolfState = 'running';
          if (fd < 1.9 && m.attackCd <= 0) {
            m.attackCd = 0.85; m.anim = 0.35;
            this.damage(foe, sp.dmg || 5, player);
            sfx('growl', { pitch: 180, dist, maxDist: 14 });
          }
        } else if (dist > 28) {
          m.pos.x = player.pos.x + (Math.random() - 0.5) * 3;
          m.pos.z = player.pos.z + (Math.random() - 0.5) * 3;
          m.pos.y = player.pos.y + 0.5;
          m.vel.x = m.vel.y = m.vel.z = 0;
          m.wolfState = 'following';
        } else if (dist > 3.6) {
          m.targetYaw = Math.atan2(dx, dz);
          moveX = dx / (dist || 1); moveZ = dz / (dist || 1);
          if (dist > 8.5) { speed *= 1.45; m.wolfState = 'running'; }
          else { m.wolfState = 'walking'; }
        } else {
          m.state = 'idle';
          m.wolfState = daylight < 0.35 ? 'sleeping' : 'sitting';
          m.targetYaw = Math.atan2(dx, dz);
        }
      } else if (hostileNow && sees) {
        m.state = 'chase';
        m.targetYaw = Math.atan2(dx, dz);
        const reach = sp.boss ? 3.5 : (sp.w + 1.0);
        if (sp.ranged || sp.spit || sp.breath) {
          const ideal = sp.breath ? 14 : 8;
          if (dist > ideal) { moveX = dx / (dist || 1); moveZ = dz / (dist || 1); }
          else if (dist < ideal - 3 && !sp.fly) { moveX = -dx / (dist || 1) * 0.6; moveZ = -dz / (dist || 1) * 0.6; }
          if (m.attackCd <= 0 && dist < (sp.breath ? 34 : 18)) {
            m.attackCd = sp.breath ? 2.6 : (sp.spit ? 2.5 : 2.2); m.anim = 0.4;
            const kind = sp.breath || sp.ranged || 'spit';
            const n = sp.breath ? 5 : 1;
            for (let i = 0; i < n; i++) setTimeout(() => !m.dead && this.shoot(m, player, kind, sp.dmg * diff * (sp.breath ? 0.3 : 1)), i * 120);
            if (sp.breath) { sfx('roar'); this.game.engine && this.game.engine.shake(0.28); }
            else sfx('click');
          }
        } else {
          if (dist > reach * 0.8) { moveX = dx / (dist || 1); moveZ = dz / (dist || 1); }
          if (sp.charge) speed *= 1.6;
          if (dist < reach && Math.abs(dy) < 2.2 && m.attackCd <= 0) {
            m.attackCd = sp.boss ? 1.6 : 1.0; m.anim = 0.35;
            if (sp.id === 'earth_golem') {
              sfx('slam');
              this.game.engine && this.game.engine.shake(0.55);
              this.game.burst(m.pos.x, m.pos.y + 0.5, m.pos.z, 0x7aff3a, 18);
            }
            player.damage(sp.dmg * diff, sp.label, { x: dx / (dist || 1), z: dz / (dist || 1) });
          }
        }
      } else {
        if (m.fleeT > 0) { m.fleeT -= dt; moveX = -dx / (dist || 1); moveZ = -dz / (dist || 1); speed *= 1.8; m.targetYaw = Math.atan2(moveX, moveZ); }
        else if (sp.skittish && !creative && dist < 10 && !player.sneaking) { m.fleeT = 3; }
        else if (sp.id === 'villager') {
          // Intelligent Villager Routine: work by day, return home & sleep at night!
          if (daylight < 0.35 && m.home) {
            const hd = Math.hypot(m.home.x - m.pos.x, m.home.z - m.pos.z);
            if (hd > 2.2) {
              m.targetYaw = Math.atan2(m.home.x - m.pos.x, m.home.z - m.pos.z);
              moveX = Math.sin(m.yaw); moveZ = Math.cos(m.yaw); speed *= 0.6;
              m.vilState = 'walking';
            } else {
              m.vilState = 'sleeping';
            }
          } else {
            if (m.timer <= 0) {
              m.timer = 3 + Math.random() * 5;
              const r = Math.random();
              m.vilState = r < 0.4 ? 'working' : r < 0.8 ? 'walking' : 'idle';
              m.targetYaw = Math.random() * Math.PI * 2;
              if (m.home && Math.hypot(m.pos.x - m.home.x, m.pos.z - m.home.z) > 20)
                m.targetYaw = Math.atan2(m.home.x - m.pos.x, m.home.z - m.pos.z);
            }
            if (m.vilState === 'walking') { moveX = Math.sin(m.yaw); moveZ = Math.cos(m.yaw); speed *= 0.45; }
          }
        } else {
          if (m.timer <= 0) {
            m.timer = 2 + Math.random() * 5;
            m.state = Math.random() < 0.55 ? 'walk' : 'idle';
            m.targetYaw = Math.random() * Math.PI * 2;
            if (m.home && (m.villageName || sp.boss || sp.id.startsWith('goblin')) && Math.hypot(m.pos.x - m.home.x, m.pos.z - m.home.z) > (m.villageName ? 24 : 14))
              m.targetYaw = Math.atan2(m.home.x - m.pos.x, m.home.z - m.pos.z);
            if (Math.random() < 0.07) this.voice(m, dist);
          }
          if (m.state === 'walk') { moveX = Math.sin(m.yaw); moveZ = Math.cos(m.yaw); speed *= 0.45; }
        }
        if (m.villageName && dist < 4 && !m.greeted) {
          m.greeted = true;
          this.game.chat(GREETINGS[m.id % GREETINGS.length].replace('%v', m.villageName));
        }
      }

      let dyaw = m.targetYaw - m.yaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      m.yaw += dyaw * Math.min(1, dt * 6);

      if (sp.fly) {
        let ty;
        if (hostileNow && sees) ty = player.pos.y + (sp.boss ? 9 + Math.sin(t * 0.7 + m.id) * 4 : 1.5 + (m.attackCd > 0.8 ? 6 : 0));
        else ty = sp.boss ? m.home.y : w.columnTop(Math.floor(m.pos.x), Math.floor(m.pos.z)) + (sp.id === 'wisp' ? 3 + Math.sin(t * 1.4 + m.id) * 1.5 : sp.id === 'bird' ? 6 + Math.sin(t + m.id) * 3 : 18);
        if (!sp.boss && !hostileNow) { moveX = Math.sin(m.yaw); moveZ = Math.cos(m.yaw); }
        if (sp.boss && !(hostileNow && sees)) { m.targetYaw += dt * 0.4; moveX = Math.sin(m.yaw); moveZ = Math.cos(m.yaw); speed *= 0.5; }
        m.vel.x += (moveX * speed - m.vel.x) * Math.min(1, dt * 2);
        m.vel.z += (moveZ * speed - m.vel.z) * Math.min(1, dt * 2);
        m.vel.y += ((ty - m.pos.y) * 1.2 - m.vel.y) * Math.min(1, dt * 2);
        m.pos.x += m.vel.x * dt; m.pos.y += m.vel.y * dt; m.pos.z += m.vel.z * dt;
        const ground = w.columnTop(Math.floor(m.pos.x), Math.floor(m.pos.z));
        if (m.pos.y < ground + 1) m.pos.y = ground + 1;
        // Mystical trail for flying dragons & wisps
        if (this.settings.particles && dist < 70 && ((sp.boss && Math.random() < dt * 6) || (sp.id === 'wisp' && Math.random() < dt * 3))) {
          const col = sp.breath === 'ice' ? 0x8ee4ff : sp.breath === 'fire' ? 0xff7a20 : 0x72f8ff;
          this.game.burst(m.pos.x, m.pos.y + 0.5, m.pos.z, col, 1);
        }
      } else {
        const inWater = w.getBlock(Math.floor(m.pos.x), Math.floor(m.pos.y + 0.4), Math.floor(m.pos.z)) === this.game.WATER;
        const ax = moveX * speed, az = moveZ * speed;
        const k = m.onGround ? 10 : 2;
        m.vel.x += (ax - m.vel.x) * Math.min(1, dt * k) + (m.kx || 0);
        m.vel.z += (az - m.vel.z) * Math.min(1, dt * k) + (m.kz || 0);
        m.kx = 0; m.kz = 0;
        m.vel.y -= (inWater ? 6 : 28) * dt;
        if (inWater) { m.vel.y = Math.max(m.vel.y, -2); if (moveX || moveZ || Math.random() < 0.1) m.vel.y += 14 * dt; }
        moveEntity(w, m, Math.min(dt, 0.05), { step: 0.6 });
        if (m.hitWall && m.onGround && (moveX || moveZ)) { m.vel.y = sp.climbs ? 6 : 8.2; }
        if (m.pos.y < -20) { this.remove(m); continue; }
      }
      m.group.position.set(m.pos.x, m.pos.y, m.pos.z);
      m.group.rotation.y = m.yaw;
      this.animate(m, dt, t, Math.hypot(m.vel.x, m.vel.z), hostileNow && sees, player, dist);
    }
    this.updateProjectiles(dt, player);
    this.game.setBoss(boss);
  }

  voice(m, dist) {
    const maxD = m.sp.boss ? 34 : 12;
    if (dist > maxD) return;
    sfx(m.sp.sound || 'bleat', { pitch: m.sp.pitch, dist, maxDist: maxD });
  }

  animate(m, dt, t, spd, aggro, player, dist = 99) {
    const P = m.parts, sp = m.sp;
    m.phase += dt * (2 + spd * 4.5);
    const sw = Math.sin(m.phase) * Math.min(0.9, spd * 0.45);
    const set = (n, ax, v) => { const p = P[n]; if (p) p.rotation[ax] = p.userData.base[ax] + v; };
    set('legFL', 'x', sw); set('legBR', 'x', sw); set('legFR', 'x', -sw); set('legBL', 'x', -sw);
    set('legL', 'x', sw); set('legR', 'x', -sw);
    const armsF = (sp.armsForward && aggro) ? -1.4 : 0;
    m.anim -= dt;
    const swing = m.anim > 0 ? -Math.sin(((0.35 - m.anim) / 0.35) * Math.PI) * 1.6 : (m.vilState === 'working' ? -0.65 + Math.sin(t * 7 + m.id) * 0.45 : 0);
    set('armL', 'x', -sw * 0.8 + armsF + (m.vilState === 'working' ? -0.55 : 0)); set('armR', 'x', sw * 0.8 + armsF + swing);
    if (P.head) {
      if (player && dist < 8 && !sp.fly && (m.tamed || sp.kind === 'passive' || sp.id === 'villager')) {
        let lookY = Math.atan2(player.pos.x - m.pos.x, player.pos.z - m.pos.z) - m.yaw;
        while (lookY > Math.PI) lookY -= Math.PI * 2;
        while (lookY < -Math.PI) lookY += Math.PI * 2;
        P.head.rotation.y += (Math.max(-0.85, Math.min(0.85, lookY)) - P.head.rotation.y) * Math.min(1, dt * 7);
        P.head.rotation.x = P.head.userData.base.x + Math.sin(t * 1.6 + m.id) * 0.04;
      } else {
        P.head.rotation.x = P.head.userData.base.x + Math.sin(t * 1.3 + m.id) * 0.06 + (m.state === 'idle' && !aggro && m.id % 3 === 0 ? 0.35 : 0);
        P.head.rotation.y = Math.sin(t * 0.6 + m.id) * 0.25;
      }
    }
    if (P.tail) P.tail.rotation.y = Math.sin(t * (m.tamed ? 12 : aggro ? 14 : 4) + m.id) * 0.42;
    const flap = sp.fly ? Math.sin(t * (sp.boss ? 3 : sp.id === 'bird' ? 22 : sp.id === 'wisp' ? 14 : 7) + m.id) * (sp.boss ? 0.55 : 0.8) : (P.wingL ? Math.sin(t * 20) * (spd > 0.5 ? 0.3 : 0) : 0);
    set('wingL', 'z', flap); set('wingR', 'z', -flap);
    set('wingTipL', 'z', flap * 0.6); set('wingTipR', 'z', -flap * 0.6);
    if (P.jaw) P.jaw.rotation.x = m.anim > 0 ? 0.5 : 0.05 + Math.sin(t * 2) * 0.03;
    for (let i = 0; i < 5; i++) set('tail' + i, 'y', Math.sin(t * 2 - i * 0.6) * 0.18);
    for (let i = 0; i < 4; i++) {
      set('sleg' + i + 'L', 'y', Math.sin(m.phase + i * 1.6) * 0.35 * Math.min(1, spd));
      set('sleg' + i + 'R', 'y', -Math.sin(m.phase + i * 1.6) * 0.35 * Math.min(1, spd));
    }
    if (P.neck1) P.neck1.rotation.x = P.neck1.userData.base.x + Math.sin(t * 1.1) * 0.08;
    const b = P.__body;
    // Expressive Wolf & Villager animation state machine: sleeping, sitting, working, walking, running, following!
    if (m.vilState === 'sleeping') {
      b.rotation.x = -Math.PI * 0.48;
      b.rotation.z = 0;
      b.position.y = 0.22;
      set('armL', 'x', 0); set('armR', 'x', 0); set('legL', 'x', 0); set('legR', 'x', 0);
    } else if (m.wolfState === 'sleeping') {
      b.position.y = -0.32;
      b.rotation.x = 0;
      b.rotation.z = 0.24;
      set('legFL', 'x', -1.15); set('legFR', 'x', -1.05);
      set('legBL', 'x', 1.1); set('legBR', 'x', 1.15);
      if (P.head) { P.head.rotation.x = 0.42; P.head.rotation.y = 0.35; }
      if (P.tail) P.tail.rotation.y = Math.sin(t * 1.4 + m.id) * 0.08;
      if (P.torso) P.torso.scale.y = 1 + Math.sin(t * 1.8 + m.id) * 0.035;
    } else if (m.wolfState === 'sitting') {
      b.position.y = -0.14;
      b.rotation.x = -0.4;
      b.rotation.z = 0;
      set('legFL', 'x', 0.38); set('legFR', 'x', 0.38);
      set('legBL', 'x', -1.12); set('legBR', 'x', -1.12);
      if (P.tail) P.tail.rotation.y = Math.sin(t * 8 + m.id) * 0.45;
    } else if (m.wolfState === 'running') {
      const gallop = Math.sin(m.phase * 1.45) * 0.95;
      set('legFL', 'x', gallop); set('legFR', 'x', gallop * 0.85);
      set('legBL', 'x', -gallop); set('legBR', 'x', -gallop * 0.85);
      b.rotation.x = -0.1 + Math.cos(m.phase * 1.45) * 0.1;
      b.rotation.z = 0;
      b.position.y = Math.abs(Math.sin(m.phase * 1.45)) * 0.14;
    } else if (sp.fly) {
      b.rotation.x = -Math.max(-0.4, Math.min(0.4, m.vel.y * 0.05));
      let turn = m.targetYaw - m.yaw;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      b.rotation.z = Math.max(-0.38, Math.min(0.38, -turn * 0.45));
      b.position.y = Math.sin(t * 2 + m.id) * 0.14;
    } else {
      b.rotation.x = 0; b.rotation.z = 0;
      const breathe = 1 + Math.sin(t * 2.2 + m.id) * 0.018;
      if (P.torso) P.torso.scale.y = breathe;
      b.position.y = Math.abs(Math.sin(m.phase)) * Math.min(0.06, spd * 0.03);
    }
    const red = m.hurtT > 0;
    if (red !== m._red) {
      m._red = red;
      m.group.traverse(o => {
        if (o.isMesh && o !== P.__shadow) {
          if (red) { o.userData.mat = o.material; o.material = HURT_MAT; }
          else if (o.userData.mat) o.material = o.userData.mat;
        }
      });
    }
  }

  rayHit(o, d, maxD) {
    let best = null, bt = maxD;
    for (const m of this.mobs) {
      if (m.dead) continue;
      const b = [m.pos.x - m.w - 0.1, m.pos.y, m.pos.z - m.w - 0.1, m.pos.x + m.w + 0.1, m.pos.y + m.h, m.pos.z + m.w + 0.1];
      const t = rayBox(o.x, o.y, o.z, d.x, d.y, d.z, b);
      if (t >= 0 && t < bt) { bt = t; best = m; }
    }
    return best ? { mob: best, dist: bt } : null;
  }

  damage(m, amt, player) {
    if (m.dead || m.injured) return;
    m.hp -= amt; m.hurtT = 0.25;
    if (this.game.spawnDamageNumber) this.game.spawnDamageNumber(m.pos.x, m.pos.y + m.h + 0.35, m.pos.z, Math.round(amt), amt >= 14);
    sfx('mobhurt', { pitch: m.sp.pitch });
    if (player) {
      const dx = m.pos.x - player.pos.x, dz = m.pos.z - player.pos.z, d = Math.hypot(dx, dz) || 1;
      const kr = 1 - (m.sp.knockRes || 0);
      m.kx = (dx / d) * 7 * kr; m.kz = (dz / d) * 7 * kr;
      if (m.onGround) m.vel.y = 5 * kr;
      if (m.sp.kind === 'neutral') m.provoked = true;
      if (m.sp.kind === 'passive') m.fleeT = 5;
      if (m.sp.id.includes('wolf')) for (const o of this.mobs) if (o.sp.id === m.sp.id && Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z) < 14) o.provoked = true;
    }
    if (m.hp <= 0) {
      m.dead = 0.001;
      for (const [name, a, b] of m.sp.drops) {
        const n = a + Math.floor(Math.random() * (b - a + 1));
        if (n > 0) this.game.dropItem(name, n, m.pos.x, m.pos.y + 0.5, m.pos.z);
      }
      this.game.giveXp(m.sp.xp, m.pos);
      if (m.sp.kind === 'hostile' && this.game.daily) this.game.daily.record('mob', 1, this.game);
      if (m.sp.boss) this.game.toast(`${m.sp.label} defeated!`, 'Legendary victory');
      if (m.villageName) this.game.chat('The villagers of ' + m.villageName + ' will remember that…');
    }
  }

  shoot(m, player, kind, dmg) {
    const start = new THREE.Vector3(m.pos.x, m.pos.y + m.h * (m.sp.boss ? 0.6 : 0.8), m.pos.z);
    if (m.sp.boss) { start.x += Math.sin(m.yaw) * 4; start.z += Math.cos(m.yaw) * 4; }
    const target = new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z);
    const dir = target.sub(start).normalize();
    const spread = m.sp.boss ? 0.12 : 0.04;
    dir.x += (Math.random() - 0.5) * spread; dir.y += (Math.random() - 0.5) * spread; dir.z += (Math.random() - 0.5) * spread;
    dir.normalize();
    const speed = kind === 'arrow' ? 22 : kind === 'spit' ? 14 : 16;
    let mesh;
    if (kind === 'arrow') mesh = new THREE.Mesh(G(0.05, 0.05, 0.6), M('#8a6a46'));
    else if (kind === 'spit') mesh = new THREE.Mesh(G(0.15, 0.15, 0.15), M('#e8f0e0'));
    else { const c = kind === 'ice' ? '#9ad8ff' : '#ff7a20'; mesh = new THREE.Mesh(G(0.45, 0.45, 0.45), new THREE.MeshBasicMaterial({ color: c })); }
    mesh.position.copy(start); mesh.lookAt(start.clone().add(dir));
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      vel: dir.multiplyScalar(speed),
      dmg,
      kind,
      life: 4,
      light: kind === 'fire' ? [1.0, 0.45, 0.12] : kind === 'ice' ? [0.55, 0.88, 1.0] : null,
      rad: kind === 'fire' ? 11 : kind === 'ice' ? 9 : 0,
    });
  }

  updateProjectiles(dt, player) {
    for (const p of [...this.projectiles]) {
      p.life -= dt;
      if (p.kind === 'arrow') p.vel.y -= (p.grav || 9) * dt;
      else if (p.grav) p.vel.y -= p.grav * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.kind === 'arrow') p.mesh.lookAt(p.mesh.position.clone().add(p.vel));
      else { p.mesh.rotation.x += dt * 8; p.mesh.rotation.y += dt * 6; }
      const q = p.mesh.position;

      // Shimmering spell trail in flight
      if (this.settings.particles && p.fromPlayer && p.kind !== 'arrow' && Math.random() < dt * 24) {
        this.game.burst(q.x, q.y, q.z, p.color || 0x72f8ff, 1);
      }

      const bid = this.world.getBlock(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z));
      const hitBlock = bid !== 0 && bid !== UNLOADED && bid !== this.game.WATER && this.game.isSolid(bid);

      if (p.fromPlayer) {
        let hitMob = null;
        for (const m of this.mobs) {
          if (m.dead || m.tamed) continue;
          if (Math.abs(q.x - m.pos.x) < m.w + 0.45 && Math.abs(q.z - m.pos.z) < m.w + 0.45 && q.y >= m.pos.y - 0.1 && q.y <= m.pos.y + m.h + 0.35) {
            hitMob = m; break;
          }
        }
        if (hitMob) {
          this.damage(hitMob, p.dmg, player);
          if (p.kind === 'frost') hitMob.chillT = 5;
          if (p.kind === 'fireball') {
            sfx('fire');
            this.game.engine && this.game.engine.shake(0.2);
            for (const o of this.mobs) {
              if (o !== hitMob && !o.dead && !o.tamed && Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < 4.5) {
                this.damage(o, p.dmg * 0.55, player);
              }
            }
          }
        }
        if (hitMob || hitBlock || p.life <= 0) {
          this.scene.remove(p.mesh);
          this.projectiles.splice(this.projectiles.indexOf(p), 1);
          if (p.kind !== 'arrow') this.game.burst(q.x, q.y, q.z, p.color || 0x72f8ff, p.kind === 'fireball' ? 16 : 10);
        }
        continue;
      }

      const hitPlayer = player.mode !== 'creative' && Math.abs(q.x - player.pos.x) < 0.5 && Math.abs(q.z - player.pos.z) < 0.5 && q.y > player.pos.y && q.y < player.pos.y + 1.9;
      if (hitPlayer) {
        player.damage(p.dmg, p.kind === 'fire' ? 'Dragon fire' : p.kind === 'ice' ? 'Frost breath' : p.kind === 'spit' ? 'Llama spit' : 'Arrow', { x: p.vel.x / 20, z: p.vel.z / 20 });
        if (p.kind === 'fire') player.burn = 3;
        if (p.kind === 'ice') player.slowT = 3;
      }
      if (hitPlayer || hitBlock || p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(this.projectiles.indexOf(p), 1);
        if (p.kind === 'fire' || p.kind === 'ice') this.game.burst(q.x, q.y, q.z, p.kind === 'fire' ? 0xff7a20 : 0x9ad8ff, 10);
      }
    }
  }
}

const HURT_MAT = new THREE.MeshLambertMaterial({ color: '#ff5a5a', emissive: new THREE.Color('#801010') });
const GREETINGS = [
  'Villager: Welcome to %v, traveler! The aurora shines bright tonight.',
  'Villager: Mind the wolves past the river and watch the skies for phantoms.',
  'Villager: The old king still kneels in stone, guarded by ancient flame.',
  'Villager: %v bakes the finest bread in the realm!',
  'Villager: Have you seen the floating arcane shrines drifting above the trees?',
  'Villager: Goblins raided the woods again — bring a runeblade if you venture deep.',
  'Villager: Crystal caverns glitter far below the mountains.',
  'Villager: May starlight guide your steps, friend.',
];

export { build as buildModel, biped as bipedParts, M as mobMaterial };

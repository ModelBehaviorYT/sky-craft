// Block + item registry and the procedural 32x32 medieval texture atlas.
import { mulberry32 } from './noise.js';

export const TILE = 32;
export const ATLAS_COLS = 16;

// ---------- shapes (boxes in 0..1 block space) ----------
export const SHAPES = {
  cube: null,
  slab: [[0, 0, 0, 1, 0.5, 1]],
  vslab: [[0, 0, 0, 1, 1, 0.5]],
  cross: 'cross',
  chair: [[0.15, 0.45, 0.15, 0.85, 0.55, 0.85], [0.15, 0, 0.15, 0.25, 0.45, 0.25], [0.75, 0, 0.15, 0.85, 0.45, 0.25],
    [0.15, 0, 0.75, 0.25, 0.45, 0.85], [0.75, 0, 0.75, 0.85, 0.45, 0.85], [0.15, 0.55, 0.75, 0.85, 1.1, 0.85]],
  table: [[0, 0.85, 0, 1, 1, 1], [0.08, 0, 0.08, 0.2, 0.85, 0.2], [0.8, 0, 0.08, 0.92, 0.85, 0.2],
    [0.08, 0, 0.8, 0.2, 0.85, 0.92], [0.8, 0, 0.8, 0.92, 0.85, 0.92]],
  books: [[0.15, 0, 0.2, 0.85, 0.12, 0.8], [0.2, 0.12, 0.25, 0.8, 0.22, 0.75], [0.25, 0.22, 0.3, 0.75, 0.3, 0.7]],
  lantern: [[0.3, 0, 0.3, 0.7, 0.5, 0.7], [0.38, 0.5, 0.38, 0.62, 0.62, 0.62]],
  torch: [[0.44, 0, 0.44, 0.56, 0.65, 0.56]],
  campfire: [[0, 0, 0.2, 1, 0.2, 0.4], [0, 0, 0.6, 1, 0.2, 0.8], [0.2, 0.2, 0, 0.4, 0.4, 1], [0.6, 0.2, 0, 0.8, 0.4, 1]],
  carpet: [[0, 0, 0, 1, 0.07, 1]],
  cactus: [[0.07, 0, 0.07, 0.93, 1, 0.93]],
  fence: [[0.38, 0, 0.38, 0.62, 1, 0.62]],
};

// ---------- texture painters ----------
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v | 0; }

class Painter {
  constructor(ctx, ox, oy, seed) { this.ctx = ctx; this.ox = ox; this.oy = oy; this.r = mulberry32(seed); this.img = ctx.createImageData(TILE, TILE); }
  px(x, y, c, a = 255) {
    x = ((x % TILE) + TILE) % TILE; y = ((y % TILE) + TILE) % TILE;
    const i = (y * TILE + x) * 4, d = this.img.data;
    if (a >= 255) { d[i] = clamp(c[0]); d[i + 1] = clamp(c[1]); d[i + 2] = clamp(c[2]); d[i + 3] = 255; }
    else { const t = a / 255; d[i] = clamp(d[i] * (1 - t) + c[0] * t); d[i + 1] = clamp(d[i + 1] * (1 - t) + c[1] * t); d[i + 2] = clamp(d[i + 2] * (1 - t) + c[2] * t); d[i + 3] = Math.max(d[i + 3], a); }
  }
  get(x, y) { x = ((x % TILE) + TILE) % TILE; y = ((y % TILE) + TILE) % TILE; const i = (y * TILE + x) * 4, d = this.img.data; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; }
  shade(c, v) { return [c[0] + v, c[1] + v, c[2] + v]; }
  noise(base, vari, alpha = 255) {
    const c = hexToRgb(base);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) { const v = (this.r() - 0.5) * vari; this.px(x, y, this.shade(c, v), alpha); }
  }
  speckle(col, count, size = 1, alpha = 255) {
    const c = hexToRgb(col);
    for (let k = 0; k < count; k++) { const x = (this.r() * TILE) | 0, y = (this.r() * TILE) | 0; for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) this.px(x + a, y + b, this.shade(c, (this.r() - 0.5) * 20), alpha); }
  }
  blobs(col, count, rad) {
    const c = hexToRgb(col);
    for (let k = 0; k < count; k++) {
      const cx = 3 + this.r() * (TILE - 6), cy = 3 + this.r() * (TILE - 6), rr = rad * (0.6 + this.r() * 0.6);
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
        const d = Math.hypot(x, y); if (d < rr) { const v = (rr - d) * 14 - 10 + (this.r() - 0.5) * 20; this.px((cx + x) | 0, (cy + y) | 0, this.shade(c, v)); }
      }
      this.px(cx | 0, cy | 0, this.shade(c, 60));
    }
  }
  rect(x0, y0, w, h, col, vari = 0) { const c = typeof col === 'string' ? hexToRgb(col) : col; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.px(x, y, this.shade(c, (this.r() - 0.5) * vari)); }
  border(col, vari = 10) { const c = hexToRgb(col); for (let i = 0; i < TILE; i++) { this.px(i, 0, this.shade(c, (this.r() - .5) * vari)); this.px(i, TILE - 1, this.shade(c, (this.r() - .5) * vari)); this.px(0, i, this.shade(c, (this.r() - .5) * vari)); this.px(TILE - 1, i, this.shade(c, (this.r() - .5) * vari)); } }
  bevel(x0, y0, w, h, light, dark) {
    for (let x = x0; x < x0 + w; x++) { this.px(x, y0, this.shade(this.get(x, y0), light)); this.px(x, y0 + h - 1, this.shade(this.get(x, y0 + h - 1), dark)); }
    for (let y = y0; y < y0 + h; y++) { this.px(x0, y, this.shade(this.get(x0, y), light)); this.px(x0 + w - 1, y, this.shade(this.get(x0 + w - 1, y), dark)); }
  }
  clear() { this.img.data.fill(0); }
  done() { this.ctx.putImageData(this.img, this.ox, this.oy); }
}

// stone-like cobble: voronoi cells with dark mortar
function cobble(p, base, mortar, cells = 9, vari = 30) {
  const c = hexToRgb(base), m = hexToRgb(mortar);
  const pts = []; for (let i = 0; i < cells; i++) pts.push([p.r() * TILE, p.r() * TILE, (p.r() - 0.5) * vari]);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    let d1 = 1e9, d2 = 1e9, best = 0;
    for (let i = 0; i < pts.length; i++) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const dx = x - pts[i][0] - ox * TILE, dy = y - pts[i][1] - oy * TILE, d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; best = i; } else if (d < d2) d2 = d;
    }
    const edge = Math.sqrt(d2) - Math.sqrt(d1);
    if (edge < 1.3) p.px(x, y, p.shade(m, (p.r() - 0.5) * 12));
    else p.px(x, y, p.shade(c, pts[best][2] + (p.r() - 0.5) * 18 + (edge < 2.5 ? 12 : 0)));
  }
}
function bricks(p, base, mortar, bw = 16, bh = 8, vari = 26) {
  const c = hexToRgb(base), m = hexToRgb(mortar);
  for (let row = 0; row < TILE / bh; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < TILE / bw + 1; col++) {
      const shade = (p.r() - 0.5) * vari, x0 = col * bw + off, y0 = row * bh;
      for (let y = y0; y < y0 + bh; y++) for (let x = x0; x < x0 + bw; x++) {
        if (x < 0 || x >= TILE) continue;
        const edge = (y === y0) || (x === x0);
        if (edge) p.px(x, y, p.shade(m, (p.r() - 0.5) * 10));
        else { let v = shade + (p.r() - 0.5) * 16; if (y === y0 + 1 || x === x0 + 1) v += 14; if (y === y0 + bh - 1) v -= 14; p.px(x, y, p.shade(c, v)); }
      }
    }
  }
}
function planks(p, base, dark, nails = true) {
  const c = hexToRgb(base), d = hexToRgb(dark);
  const rows = 4, h = TILE / rows;
  for (let r = 0; r < rows; r++) {
    const shade = (p.r() - 0.5) * 22, seam = (p.r() * TILE) | 0;
    for (let y = r * h; y < (r + 1) * h; y++) for (let x = 0; x < TILE; x++) {
      if (y === r * h) { p.px(x, y, p.shade(d, -10)); continue; }
      const grain = Math.sin((x + r * 7) * 0.5 + Math.sin(y * 1.7 + r) * 1.4) * 7;
      let v = shade + grain + (p.r() - 0.5) * 10;
      if (y === (r + 1) * h - 1) v -= 16;
      if (x === seam) { p.px(x, y, p.shade(d, 0)); continue; }
      p.px(x, y, p.shade(c, v));
    }
    if (nails) { p.px((seam + 3) % TILE, r * h + 3, [40, 36, 34]); p.px((seam - 3 + TILE) % TILE, r * h + 3, [40, 36, 34]); }
  }
}
function bark(p, base, dark, light) {
  const c = hexToRgb(base), d = hexToRgb(dark), l = hexToRgb(light);
  for (let x = 0; x < TILE; x++) {
    const col = (p.r() - 0.5) * 20; let run = 0;
    for (let y = 0; y < TILE; y++) {
      const ridge = Math.sin(x * 1.3 + Math.sin(y * 0.3 + x) * 1.5);
      if (ridge > 0.75) p.px(x, y, p.shade(d, (p.r() - .5) * 10));
      else if (ridge < -0.7) p.px(x, y, p.shade(l, (p.r() - .5) * 10));
      else p.px(x, y, p.shade(c, col + (p.r() - 0.5) * 14));
      run++;
    }
  }
}
function birchBark(p) {
  p.noise('#e4ddcf', 14);
  for (let k = 0; k < 14; k++) { const x = (p.r() * TILE) | 0, y = (p.r() * TILE) | 0, w = 2 + (p.r() * 6) | 0; for (let i = 0; i < w; i++) { p.px(x + i, y, [40, 38, 36]); if (p.r() < .5) p.px(x + i, y + 1, [70, 66, 60]); } }
}
function rings(p, outer, inner, core) {
  const o = hexToRgb(outer), i = hexToRgb(inner), cc = core ? hexToRgb(core) : null;
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const dx = x - 15.5, dy = y - 15.5, d = Math.max(Math.abs(dx), Math.abs(dy)) + Math.hypot(dx, dy) * 0.25;
    if (d > 17) { p.px(x, y, p.shade(o, (p.r() - .5) * 20)); continue; }
    if (cc && d < 9) { p.px(x, y, p.shade(cc, Math.sin(d * 1.4) * 14 + (p.r() - .5) * 10)); continue; }
    p.px(x, y, p.shade(i, Math.sin(d * 1.3) * 16 + (p.r() - .5) * 10));
  }
}
function leaves(p, base, alphaHoles = true, fruit) {
  const c = hexToRgb(base);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const n = p.r();
    if (alphaHoles && n < 0.16) continue;
    const v = (p.r() - 0.5) * 50 + (Math.sin(x * .9) * Math.cos(y * .9)) * 12;
    p.px(x, y, p.shade(c, v));
  }
  for (let k = 0; k < 18; k++) { const x = (p.r() * TILE) | 0, y = (p.r() * TILE) | 0; p.px(x, y, p.shade(c, 40)); p.px(x + 1, y, p.shade(c, 25)); }
  if (fruit) for (let k = 0; k < 2; k++) { const x = (p.r() * 30) | 0, y = (p.r() * 30) | 0; const f = hexToRgb(fruit); p.px(x, y, f); p.px(x + 1, y, f); p.px(x, y + 1, p.shade(f, -30)); p.px(x + 1, y + 1, p.shade(f, -20)); }
}
function grassTop(p, base) { p.noise(base, 26); for (let k = 0; k < 90; k++) { const x = (p.r() * TILE) | 0, y = (p.r() * TILE) | 0; const c = hexToRgb(base); p.px(x, y, p.shade(c, p.r() < .5 ? 22 : -22)); } }
function grassSide(p, base, dirt, snow) {
  p.noise('#6b4a30', 26); p.speckle('#4e3422', 40); p.speckle('#8a6544', 25);
  const c = hexToRgb(snow ? '#eef3f7' : base);
  for (let x = 0; x < TILE; x++) { const h = 5 + ((p.r() * 5) | 0); for (let y = 0; y < h; y++) p.px(x, y, p.shade(c, (p.r() - .5) * 26 - y * 2)); }
}
function cross(p, col, kind) {
  p.clear();
  const c = hexToRgb(col);
  if (kind === 'grass') {
    for (let k = 0; k < 12; k++) { let x = 3 + p.r() * 26, h = 10 + p.r() * 18, lean = (p.r() - .5) * 0.5; for (let y = 0; y < h; y++) p.px((x + lean * y) | 0, TILE - 1 - y, p.shade(c, (p.r() - .5) * 30 + y)); }
  } else if (kind === 'flower') {
    for (let y = 0; y < 18; y++) p.px(16, TILE - 1 - y, [70, 120, 50]);
    p.px(15, 22, [70, 120, 50]); p.px(14, 21, [70, 120, 50]); p.px(17, 25, [70, 120, 50]); p.px(18, 24, [70, 120, 50]);
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) < 4.3) p.px(16 + x, 10 + y, p.shade(c, (p.r() - .5) * 30));
    p.px(16, 10, [240, 210, 80]); p.px(15, 10, [240, 210, 80]);
  } else if (kind === 'dead') {
    for (let k = 0; k < 6; k++) { let x = 16, y = 31; const dx = (p.r() - .5) * 1.6; for (let i = 0; i < 16; i++) { p.px(x | 0, y | 0, p.shade(c, (p.r() - .5) * 20)); x += dx; y -= 1; } }
  } else if (kind === 'mushroom') {
    for (let y = 0; y < 8; y++) { p.px(15, 31 - y, [225, 215, 190]); p.px(16, 31 - y, [210, 200, 175]); }
    for (let y = -4; y <= 0; y++) for (let x = -7; x <= 7; x++) if (Math.abs(x) < 7 + y) p.px(16 + x, 23 + y, p.shade(c, (p.r() - .5) * 20 + y * 4));
    if (col === '#b8332a') for (let k = 0; k < 5; k++) p.px(10 + ((p.r() * 12) | 0), 19 + ((p.r() * 4) | 0), [240, 235, 225]);
  } else if (kind === 'fern') {
    for (let y = 0; y < 26; y++) { p.px(16, 31 - y, p.shade(c, -10)); if (y % 3 === 0) for (let i = 1; i < 8 - y / 5; i++) { p.px(16 + i, 31 - y - (i >> 1), c); p.px(16 - i, 31 - y - (i >> 1), c); } }
  } else if (kind === 'wheat') {
    for (let k = 0; k < 7; k++) { const x = 3 + k * 4; for (let y = 0; y < 24; y++) p.px(x, 31 - y, p.shade(c, -30 + (p.r() - .5) * 10)); for (let y = 20; y < 30; y++) { p.px(x - 1, 31 - y, c); p.px(x + 1, 31 - y, p.shade(c, 20)); } }
  } else if (kind === 'cane') {
    for (const x of [8, 16, 24]) for (let y = 0; y < 32; y++) { p.px(x, y, p.shade(c, y % 8 === 0 ? -40 : 0)); p.px(x + 1, y, p.shade(c, -20)); }
  }
}

// tile registry: name -> painter
const TILES = {};
function T(name, fn) { TILES[name] = fn; }

// natural
T('grass_top', p => grassTop(p, '#5e8f3a'));
T('grass_side', p => grassSide(p, '#5e8f3a'));
T('dirt', p => { p.noise('#6b4a30', 28); p.speckle('#4e3422', 50); p.speckle('#8a6544', 30); p.speckle('#7b7b75', 6, 2); });
T('stone', p => { p.noise('#7d7a74', 18); for (let k = 0; k < 9; k++) { let x = p.r() * TILE, y = p.r() * TILE; for (let i = 0; i < 6; i++) { p.px(x | 0, y | 0, [96, 92, 88]); x += p.r() * 2; y += p.r() - .3; } } p.speckle('#94918b', 40); p.speckle('#5f5c58', 40); });
T('cobble', p => cobble(p, '#86827b', '#3e3b38', 10));
T('mossy_cobble', p => { cobble(p, '#86827b', '#3e3b38', 10); for (let k = 0; k < 120; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; if (Math.sin(x * .3) + Math.cos(y * .25) > .3) p.px(x, y, [80 + p.r() * 30, 115 + p.r() * 30, 50]); } });
T('bedrock', p => { cobble(p, '#3a3836', '#141313', 14, 50); });
T('sand', p => { p.noise('#d8c38f', 20); p.speckle('#bfa56f', 70); p.speckle('#efe0b2', 40); });
T('red_sand', p => { p.noise('#b8693a', 20); p.speckle('#93522c', 60); p.speckle('#d08452', 40); });
T('sandstone', p => { p.noise('#d4bc85', 14); for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x++) { p.px(x, y, [176, 150, 100]); p.px(x, y + 1, [226, 210, 160]); } });
T('sandstone_bricks', p => bricks(p, '#d4bc85', '#a88e5c', 16, 8, 16));
T('chiseled_sandstone', p => { p.noise('#d4bc85', 10); p.border('#a88e5c'); for (let i = 6; i < 26; i++) { p.px(i, 6, [150, 120, 75]); p.px(i, 25, [150, 120, 75]); p.px(6, i, [150, 120, 75]); p.px(25, i, [150, 120, 75]); } for (let i = 11; i < 21; i++) { p.px(i, 16, [140, 110, 70]); p.px(16, i, [140, 110, 70]); } });
T('gravel', p => cobble(p, '#8b8580', '#5b5652', 22, 50));
T('clay', p => { p.noise('#9ea3ad', 14); p.speckle('#8a8f99', 40); });
T('snow', p => { p.noise('#eef3f7', 10); p.speckle('#d7e2ec', 50); p.speckle('#ffffff', 30); });
T('snow_side', p => grassSide(p, '#5e8f3a', null, true));
T('ice', p => { p.noise('#9cc8ec', 14, 200); for (let k = 0; k < 6; k++) { let x = p.r() * 32, y = p.r() * 32; const dx = p.r() - .5, dy = p.r() - .5; for (let i = 0; i < 12; i++) { p.px(x | 0, y | 0, [220, 240, 255]); x += dx * 2; y += dy * 2; } } });
T('packed_ice', p => { p.noise('#8fb4dc', 12); for (let k = 0; k < 10; k++) { let x = p.r() * 32, y = p.r() * 32; for (let i = 0; i < 8; i++) { p.px(x | 0, y | 0, [180, 210, 240]); x += p.r() * 2 - 1; y += 1; } } });
T('blue_ice', p => { p.noise('#6d9fe0', 14); p.speckle('#a9cdf5', 40); });
T('ice_bricks', p => bricks(p, '#a8cdef', '#6f97c2', 16, 8, 14));
T('water', p => { p.noise('#2f5f9e', 18, 255); for (let y = 0; y < 32; y += 4) for (let x = 0; x < 32; x++) if (Math.sin(x * .4 + y) > .6) p.px(x, y, [90, 140, 200]); });
T('lava', p => { p.noise('#d4541c', 30); for (let k = 0; k < 40; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; p.px(x, y, [255, 200, 60]); p.px(x + 1, y, [255, 160, 40]); } p.speckle('#8a2a10', 30, 2); });
T('obsidian', p => { p.noise('#1b1424', 16); p.speckle('#3b2a55', 40); p.speckle('#5a4580', 8); });
T('podzol', p => { p.noise('#5a3f24', 30); p.speckle('#7a5530', 70); p.speckle('#3f2c18', 40); });
T('podzol_side', p => { p.noise('#6b4a30', 26); p.speckle('#4e3422', 40); for (let x = 0; x < 32; x++) { const h = 3 + (p.r() * 4 | 0); for (let y = 0; y < h; y++) p.px(x, y, [90 + p.r() * 20, 63, 36]); } });
T('dark_grass_top', p => grassTop(p, '#3f6b2c'));
T('dark_grass_side', p => grassSide(p, '#3f6b2c'));
T('tundra_top', p => { grassTop(p, '#7d8f5c'); p.speckle('#e9eef2', 40); });
T('tundra_side', p => grassSide(p, '#7d8f5c'));
T('granite', p => { p.noise('#9a6b58', 22); p.speckle('#c09080', 60); p.speckle('#5e3f33', 40); });
T('slate', p => { p.noise('#4a4c52', 14); for (let y = 0; y < 32; y += 5) for (let x = 0; x < 32; x++) p.px(x, y + ((x / 7) | 0) % 2, [38, 40, 44]); });
T('marble', p => { p.noise('#e8e4dc', 8); for (let k = 0; k < 4; k++) { let x = p.r() * 32, y = 0; for (let i = 0; i < 40; i++) { p.px(x | 0, y | 0, [170, 165, 160]); x += Math.sin(i * .4 + k) * 1.2; y += 0.8; } } });
T('moss', p => { p.noise('#55702f', 30); p.speckle('#6f8f3e', 60); });

// ores (stone + mineral blobs)
function oreTile(col, size = 2.3, n = 6) { return p => { TILES.stone(p); p.blobs(col, n, size); }; }
T('coal_ore', oreTile('#26221f', 2.4, 7));
T('copper_ore', oreTile('#c06d3c'));
T('iron_ore', oreTile('#cfa785'));
T('silver_ore', oreTile('#d6dde3'));
T('gold_ore', oreTile('#f0c636', 2, 6));
T('ruby_ore', oreTile('#c4183a', 1.8, 5));
T('sapphire_ore', oreTile('#2a5ad6', 1.8, 5));
T('emerald_ore', oreTile('#23b25a', 1.6, 4));
T('adamant_ore', oreTile('#6ff2e8', 1.6, 4));
T('ice_crystal_ore', p => { TILES.packed_ice(p); p.blobs('#d9f4ff', 6, 2); });

// woods: [name, bark, barkDark, barkLight, inner, core, plank, plankDark, leaf, fruit]
export const WOODS = [
  ['oak', '#6b5034', '#43301d', '#8a6a46', '#b58d5c', null, '#a7804f', '#5e4428', '#4f7f2e'],
  ['birch', null, null, null, '#d9c79a', null, '#d5c08e', '#9b875a', '#7aa346'],
  ['timber', '#4a3624', '#2a1d12', '#634a32', '#7a5a3a', null, '#6e5134', '#3a2817', '#4b6e2e'],
  ['redwood', '#7c3b25', '#4e2013', '#9a5236', '#b8603e', '#8e2a1c', '#a4523a', '#5e2618', '#3b6233'],
  ['spruce', '#4b3726', '#2e2016', '#65503a', '#9c7b55', null, '#7b5c3c', '#463220', '#2e5a3a'],
  ['maple', '#6e4a36', '#45291d', '#8e6650', '#c49a72', null, '#b9895e', '#6a4a30', '#b8452a'],
  ['ash', '#7a7268', '#4f4942', '#9a9389', '#cbbfa6', null, '#c4b597', '#857558', '#6d8a3c'],
  ['beech', '#8a8478', '#5b564d', '#a8a294', '#d8b98d', null, '#cfa775', '#8c6c44', '#7d9a35'],
  ['willow', '#5c5440', '#383226', '#7a7058', '#b2a27a', null, '#a8976c', '#665a3c', '#6f9a4a'],
  ['palm', '#9a7f58', '#6e5634', '#b89d72', '#d4b984', null, '#cdb07a', '#8d7348', '#5f9a32'],
  ['cedar', '#7a4a32', '#4c2a1b', '#98634a', '#c88a62', '#a65a3a', '#b87a54', '#6c4128', '#3f6a3a'],
  ['azure', '#3b4b6e', '#232d45', '#56688e', '#8fa6d4', '#4e6fb8', '#7b93c4', '#3e5078', '#4a7ec2'],
  ['amber', '#7a5418', '#4b320c', '#9e7226', '#e0a63a', '#c97a10', '#d8a048', '#8c6220', '#d89a2a'],
];
for (const w of WOODS) {
  const [n, bk, bd, bl, inner, core, pl, pd, lf] = w;
  if (n === 'birch') T(n + '_log', birchBark); else T(n + '_log', p => bark(p, bk, bd, bl));
  T(n + '_log_top', p => rings(p, n === 'birch' ? '#e4ddcf' : bk, inner, core));
  T(n + '_planks', p => planks(p, pl, pd));
  T(n + '_leaves', p => leaves(p, lf, true, n === 'oak' ? '#c0302a' : null));
}
T('redwood_heart', p => { rings(p, '#8e2a1c', '#a83a26', '#701c12'); });

// building
T('stone_bricks', p => bricks(p, '#8a867f', '#4a4743', 16, 8, 18));
T('mossy_stone_bricks', p => { bricks(p, '#8a867f', '#4a4743', 16, 8, 18); for (let k = 0; k < 140; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; if (Math.sin(x * .25 + 1) + Math.cos(y * .3) > .4) p.px(x, y, [80 + p.r() * 30, 112 + p.r() * 30, 48]); } });
T('cracked_stone_bricks', p => { bricks(p, '#8a867f', '#4a4743', 16, 8, 18); for (let k = 0; k < 3; k++) { let x = p.r() * 32, y = p.r() * 32; for (let i = 0; i < 14; i++) { p.px(x | 0, y | 0, [50, 48, 45]); x += p.r() * 2 - .7; y += p.r() * 2 - .7; } } });
T('stone_slab_side', p => { TILES.stone_bricks(p); });
T('polished_stone', p => { p.noise('#8f8b84', 10); p.border('#5a5752'); p.bevel(1, 1, 30, 30, 18, -18); });
T('timber_frame', p => { p.noise('#e3d8bf', 14); p.speckle('#cbbd9e', 50); const b = '#4a3220'; p.rect(0, 0, 32, 4, b, 14); p.rect(0, 28, 32, 4, b, 14); p.rect(0, 0, 4, 32, b, 14); p.rect(28, 0, 4, 32, b, 14); for (let i = 0; i < 26; i++) { for (let w = 0; w < 3; w++) p.px(3 + i + w, 3 + i, hexToRgb(b)); } });
T('timber_cross', p => { p.noise('#e3d8bf', 14); p.speckle('#cbbd9e', 50); const b = '#4a3220'; p.rect(0, 0, 32, 4, b, 14); p.rect(0, 28, 32, 4, b, 14); p.rect(14, 0, 4, 32, b, 14); p.rect(0, 14, 32, 4, b, 14); });
T('plaster', p => { p.noise('#e3d8bf', 14); p.speckle('#cbbd9e', 70); });
T('thatch', p => { p.noise('#c2a25a', 10); for (let k = 0; k < 220; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; for (let i = 0; i < 4; i++) p.px(x, y + i, [150 + p.r() * 60, 120 + p.r() * 40, 50]); } for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x++) p.px(x, y, [110, 85, 40]); });
T('roof_tiles', p => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const off = (r % 2) * 4; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = (y * 3) - 10 + (p.r() - .5) * 14; p.px(c * 8 + x + off, r * 8 + y, [150 + v, 62 + v * .5, 42 + v * .4]); } for (let x = 0; x < 8; x++) p.px(c * 8 + x + off, r * 8 + 7, [80, 30, 22]); p.px(c * 8 + off, r * 8 + 3, [90, 34, 24]); } });
T('slate_roof', p => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const off = (r % 2) * 4; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = (y * 3) - 10 + (p.r() - .5) * 12; p.px(c * 8 + x + off, r * 8 + y, [70 + v, 76 + v, 92 + v]); } for (let x = 0; x < 8; x++) p.px(c * 8 + x + off, r * 8 + 7, [30, 32, 40]); } });
T('glass', p => { p.clear(); p.border('#c6dbe6'); for (let i = 4; i < 12; i++) p.px(i, 16 - i, [240, 250, 255], 200); p.px(22, 6, [240, 250, 255], 150); for (let y = 1; y < 31; y++) for (let x = 1; x < 31; x++) p.px(x, y, [200, 225, 240], 40); });
T('gold_block', p => { p.noise('#e8b62a', 16); p.border('#a87a12'); p.bevel(1, 1, 30, 30, 30, -24); p.speckle('#fff0a0', 20); });
T('iron_block', p => { p.noise('#c9cdd2', 10); p.border('#7d8187'); p.bevel(1, 1, 30, 30, 26, -24); p.rect(4, 15, 24, 2, '#a3a8ae'); });
T('wool_white', p => { p.noise('#e8e4dc', 16); for (let k = 0; k < 60; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; p.px(x, y, [255, 252, 245]); p.px(x + 1, y + 1, [200, 196, 188]); } });
T('wool_red', p => { p.noise('#a8302a', 18); p.speckle('#c8443c', 60); p.speckle('#7a201c', 50); });
T('wool_blue', p => { p.noise('#2f4f9a', 18); p.speckle('#4466b8', 60); p.speckle('#203870', 50); });
T('wool_green', p => { p.noise('#4a7a34', 18); p.speckle('#5e9244', 60); p.speckle('#335a22', 50); });
T('wool_brown', p => { p.noise('#6e4a2c', 18); p.speckle('#86603a', 60); p.speckle('#4e331e', 50); });
T('hay_top', p => { p.noise('#c9a33e', 20); for (let i = 0; i < 32; i++) { p.px(i, 15, [110, 70, 30]); p.px(15, i, [110, 70, 30]); } });
T('hay_side', p => { p.noise('#c9a33e', 10); for (let k = 0; k < 200; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; p.px(x, y, [220, 185, 80]); p.px(x, y + 1, [170, 130, 40]); } for (const y of [7, 24]) for (let x = 0; x < 32; x++) { p.px(x, y, [110, 70, 30]); p.px(x, y + 1, [90, 56, 24]); } });

// furniture
T('barrel_side', p => { planks(p, '#8a6038', '#4a321c', false); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x += 8) p.px(x, y, [60, 40, 22]); for (const y of [5, 26]) for (let x = 0; x < 32; x++) { p.px(x, y, [70, 70, 74]); p.px(x, y + 1, [110, 110, 116]); } });
T('barrel_top', p => { rings(p, '#4a321c', '#9a6c40'); for (let i = 0; i < 32; i++) { p.px(i, 0, [70, 70, 74]); p.px(i, 31, [70, 70, 74]); p.px(0, i, [70, 70, 74]); p.px(31, i, [70, 70, 74]); } });
T('chest_side', p => { planks(p, '#9a6a3a', '#4e321a', false); p.border('#3a2614'); for (let x = 0; x < 32; x++) { p.px(x, 12, [80, 76, 70]); p.px(x, 13, [120, 116, 108]); } });
T('chest_front', p => { TILES.chest_side(p); p.rect(13, 10, 6, 8, '#b8b2a4', 10); p.rect(15, 13, 2, 3, '#2a2622'); });
T('chest_top', p => { planks(p, '#9a6a3a', '#4e321a', false); p.border('#3a2614'); });
T('bookshelf', p => { planks(p, '#7a5634', '#3e2a16', false); const cols = ['#7a2420', '#25406e', '#2f5e2c', '#7a5a1c', '#5a2e5e', '#3a3a3a']; for (const y0 of [3, 19]) { let x = 2; while (x < 30) { const w = 2 + ((p.r() * 2) | 0), h = 9 + ((p.r() * 3) | 0), c = cols[(p.r() * cols.length) | 0]; p.rect(x, y0 + 11 - h, w, h, c, 16); p.px(x, y0 + 11 - h + 2, [220, 200, 120]); x += w + (p.r() < .2 ? 1 : 0); } } });
T('books', p => { p.noise('#6e2420', 20); p.rect(0, 0, 32, 3, '#e8dcc0', 10); p.rect(0, 14, 32, 3, '#e8dcc0', 10); p.rect(0, 28, 32, 4, '#e8dcc0', 10); p.speckle('#d4aa40', 10); });
T('crafting_top', p => { planks(p, '#a7804f', '#5e4428'); p.border('#3e2c18'); for (let i = 2; i < 30; i++) { p.px(i, 11, [70, 50, 30]); p.px(i, 21, [70, 50, 30]); p.px(11, i, [70, 50, 30]); p.px(21, i, [70, 50, 30]); } });
T('crafting_side', p => { planks(p, '#a7804f', '#5e4428'); p.rect(4, 6, 3, 14, '#8a8a8a'); p.rect(3, 4, 5, 4, '#6e6e6e'); p.rect(20, 8, 8, 3, '#7a5a30'); p.rect(22, 11, 3, 10, '#5e4428'); });
T('furnace_front', p => { cobble(p, '#7f7b74', '#3a3734', 8); p.rect(9, 14, 14, 12, '#1a1716'); for (let x = 10; x < 22; x++) p.px(x, 24, [220, 120, 40]); p.rect(9, 12, 14, 2, '#5a5752'); });
T('furnace_side', p => cobble(p, '#7f7b74', '#3a3734', 8));
T('lantern', p => { p.noise('#3a3632', 10); p.rect(3, 3, 26, 26, '#ffcf6a', 30); for (let i = 0; i < 32; i += 10) p.rect(i, 0, 2, 32, '#2a2622'); p.rect(0, 0, 32, 3, '#2a2622'); p.rect(0, 29, 32, 3, '#2a2622'); });
T('torch', p => { p.noise('#6b4a2a', 16); p.rect(0, 0, 32, 10, '#ffd060', 40); p.rect(10, 0, 12, 5, '#fff2b0', 20); });
T('campfire', p => { bark(p, '#4a3624', '#2a1d12', '#634a32'); p.speckle('#ff8a2a', 30, 2); p.speckle('#ffd060', 20); });
T('cactus_side', p => { p.noise('#4f8a3a', 18); for (let x = 3; x < 32; x += 7) for (let y = 0; y < 32; y++) p.px(x, y, [60, 110, 50]); for (let k = 0; k < 24; k++) p.px((p.r() * 32) | 0, (p.r() * 32) | 0, [230, 225, 190]); p.border('#2f5a24'); });
T('cactus_top', p => { p.noise('#5e9a44', 14); p.border('#2f5a24'); p.rect(12, 12, 8, 8, '#6aa84e'); });
T('fence', p => planks(p, '#8a6a46', '#4e3a22', false));

// plants (cross)
T('tall_grass', p => cross(p, '#5e8f3a', 'grass'));
T('flower_red', p => cross(p, '#c0302a', 'flower'));
T('flower_yellow', p => cross(p, '#e6c33a', 'flower'));
T('flower_blue', p => cross(p, '#4a6ad8', 'flower'));
T('flower_white', p => cross(p, '#f2efe6', 'flower'));
T('dead_bush', p => cross(p, '#8a6a3a', 'dead'));
T('mushroom_red', p => cross(p, '#b8332a', 'mushroom'));
T('mushroom_brown', p => cross(p, '#8a6440', 'mushroom'));
T('fern', p => cross(p, '#3f7a34', 'fern'));
T('wheat', p => cross(p, '#d6b450', 'wheat'));
T('sugar_cane', p => cross(p, '#86b85a', 'cane'));
T('snow_grass', p => cross(p, '#9cb08a', 'grass'));

// extra building palette
const WOOLS = [['yellow', '#d8b02a'], ['orange', '#d0702a'], ['purple', '#6a3a8a'], ['black', '#2a2626'], ['gray', '#6a6a6a'], ['cyan', '#2a8a8a'], ['pink', '#d88aa0'], ['lime', '#7ab83a']];
for (const [n, c] of WOOLS) T('wool_' + n, p => { p.noise(c, 18); p.speckle(c, 60); for (let k = 0; k < 50; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; p.px(x, y, p.shade(hexToRgb(c), 25)); p.px(x + 1, y + 1, p.shade(hexToRgb(c), -25)); } });
const GLASSES = [['red', [200, 50, 50]], ['blue', [50, 80, 210]], ['green', [60, 160, 70]], ['yellow', [230, 200, 60]], ['purple', [140, 60, 190]]];
for (const [n, c] of GLASSES) T('glass_' + n, p => { p.clear(); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) p.px(x, y, c, 110); p.border('#2a2a2a', 6); for (let i = 1; i < 31; i++) { p.px(i, 15, [40, 40, 40]); p.px(15, i, [40, 40, 40]); } for (let i = 4; i < 10; i++) p.px(i, 13 - i, [255, 255, 255], 180); });
const TERRA = [['terracotta', '#9a5a3e'], ['terracotta_white', '#c8b4a0'], ['terracotta_red', '#8a3a2a'], ['terracotta_yellow', '#b88a3a'], ['terracotta_blue', '#4a5a7a'], ['terracotta_green', '#5a6a3a']];
for (const [n, c] of TERRA) T(n, p => { p.noise(c, 12); p.speckle(c, 30); });
T('clay_bricks', p => bricks(p, '#9a4a36', '#c8b8a0', 8, 8, 30));
T('mud_bricks', p => bricks(p, '#8a6a4a', '#5a4430', 16, 8, 18));
T('slate_bricks', p => bricks(p, '#4a4c52', '#26282c', 16, 8, 16));
T('cobbled_slate', p => cobble(p, '#4e5056', '#222428', 11));
T('granite_bricks', p => bricks(p, '#9a6b58', '#5e3f33', 16, 8, 20));
T('marble_bricks', p => bricks(p, '#e8e4dc', '#b8b2a8', 16, 8, 10));
T('marble_pillar', p => { p.noise('#e8e4dc', 8); for (let x = 3; x < 32; x += 6) for (let y = 0; y < 32; y++) p.px(x, y, [190, 186, 178]); p.rect(0, 0, 32, 3, '#cfcac0'); p.rect(0, 29, 32, 3, '#cfcac0'); });
T('mossy_slate', p => { cobble(p, '#4e5056', '#222428', 11); for (let k = 0; k < 120; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; if (Math.sin(x * .3) + Math.cos(y * .25) > .3) p.px(x, y, [70, 105, 45]); } });
T('copper_block', p => { p.noise('#c87a4a', 14); p.border('#8a4a2a'); p.bevel(1, 1, 30, 30, 24, -20); p.speckle('#5aa88a', 14); });
T('silver_block', p => { p.noise('#e2e8ee', 8); p.border('#8a9098'); p.bevel(1, 1, 30, 30, 22, -22); });
T('ruby_block', p => { p.noise('#b01a3a', 16); p.border('#600a1a'); p.bevel(1, 1, 30, 30, 30, -30); p.speckle('#ff8aa0', 12); });
T('sapphire_block', p => { p.noise('#2a4ec8', 16); p.border('#10205a'); p.bevel(1, 1, 30, 30, 30, -30); p.speckle('#9ab8ff', 12); });
T('emerald_block', p => { p.noise('#1ea85a', 16); p.border('#0a5a2a'); p.bevel(1, 1, 30, 30, 30, -30); p.speckle('#9affc0', 12); });
T('banner_red', p => { p.noise('#a8302a', 12); p.rect(0, 0, 32, 3, '#4a3220'); for (let y = 8; y < 24; y++) { const w = 12 - Math.abs(y - 16); p.rect(16 - w / 2, y, w, 1, '#e8c060'); } });
T('banner_blue', p => { p.noise('#2f4f9a', 12); p.rect(0, 0, 32, 3, '#4a3220'); for (let y = 8; y < 24; y++) { const w = 12 - Math.abs(y - 16); p.rect(16 - w / 2, y, w, 1, '#e8e4dc'); } });

// crack stages
for (let s = 0; s < 10; s++) T('crack_' + s, p => {
  p.clear(); const r = mulberry32(99 + s * 0);
  const lines = 2 + s * 2;
  for (let k = 0; k < lines; k++) {
    let x = 16 + (r() - .5) * 8, y = 16 + (r() - .5) * 8; const ang = r() * Math.PI * 2;
    const len = 4 + s * 1.6 + r() * 4;
    for (let i = 0; i < len; i++) { p.px(x | 0, y | 0, [10, 10, 10], 220); x += Math.cos(ang + Math.sin(i) * .5); y += Math.sin(ang + Math.sin(i) * .5); }
  }
});

// ---------- blocks ----------
export const B = {}; // name -> id
export const BLOCKS = []; // id -> def
function def(name, o) {
  const id = BLOCKS.length;
  const d = Object.assign({ id, name, label: o.label || name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), solid: true, opaque: true, hardness: 1, tool: null, tier: 0, shape: 'cube', light: 0, drop: undefined, transparent: false, liquid: false, cutout: false }, o);
  if (d.shape !== 'cube') { d.opaque = false; }
  if (d.shape === 'cross') { d.solid = false; d.cutout = true; }
  if (d.transparent || d.cutout || d.liquid) d.opaque = false;
  const t = o.tex; d.tex = typeof t === 'string' ? [t, t, t] : t; // [top, side, bottom]
  if (d.front === undefined) d.front = null;
  BLOCKS.push(d); B[name] = id; return id;
}
def('air', { tex: 'stone', solid: false, opaque: false });
def('grass', { tex: ['grass_top', 'grass_side', 'dirt'], hardness: 0.6, tool: 'shovel', drop: 'dirt' });
def('dirt', { tex: 'dirt', hardness: 0.5, tool: 'shovel' });
def('stone', { tex: 'stone', hardness: 1.5, tool: 'pick', tier: 1, drop: 'cobble' });
def('cobble', { tex: 'cobble', hardness: 2, tool: 'pick', tier: 1, label: 'Cobblestone' });
def('mossy_cobble', { tex: 'mossy_cobble', hardness: 2, tool: 'pick', tier: 1, label: 'Mossy Cobblestone' });
def('bedrock', { tex: 'bedrock', hardness: -1 });
def('sand', { tex: 'sand', hardness: 0.5, tool: 'shovel' });
def('red_sand', { tex: 'red_sand', hardness: 0.5, tool: 'shovel' });
def('sandstone', { tex: 'sandstone', hardness: 0.8, tool: 'pick', tier: 1 });
def('sandstone_bricks', { tex: 'sandstone_bricks', hardness: 0.8, tool: 'pick', tier: 1 });
def('chiseled_sandstone', { tex: 'chiseled_sandstone', hardness: 0.8, tool: 'pick', tier: 1 });
def('gravel', { tex: 'gravel', hardness: 0.6, tool: 'shovel' });
def('clay', { tex: 'clay', hardness: 0.6, tool: 'shovel' });
def('snow_block', { tex: 'snow', hardness: 0.3, tool: 'shovel', label: 'Snow' });
def('snowy_grass', { tex: ['snow', 'snow_side', 'dirt'], hardness: 0.6, tool: 'shovel', drop: 'dirt' });
def('ice', { tex: 'ice', hardness: 0.5, tool: 'pick', transparent: true });
def('packed_ice', { tex: 'packed_ice', hardness: 0.6, tool: 'pick' });
def('blue_ice', { tex: 'blue_ice', hardness: 0.9, tool: 'pick' });
def('ice_bricks', { tex: 'ice_bricks', hardness: 1, tool: 'pick' });
def('water', { tex: 'water', solid: false, liquid: true, hardness: -1, transparent: true });
def('lava', { tex: 'lava', solid: false, liquid: true, hardness: -1, light: 14 });
def('obsidian', { tex: 'obsidian', hardness: 12, tool: 'pick', tier: 3 });
def('podzol', { tex: ['podzol', 'podzol_side', 'dirt'], hardness: 0.5, tool: 'shovel', drop: 'dirt' });
def('dark_grass', { tex: ['dark_grass_top', 'dark_grass_side', 'dirt'], hardness: 0.6, tool: 'shovel', drop: 'dirt', label: 'Shadow Grass' });
def('tundra_grass', { tex: ['tundra_top', 'tundra_side', 'dirt'], hardness: 0.6, tool: 'shovel', drop: 'dirt' });
def('granite', { tex: 'granite', hardness: 1.5, tool: 'pick', tier: 1 });
def('slate', { tex: 'slate', hardness: 1.8, tool: 'pick', tier: 1 });
def('marble', { tex: 'marble', hardness: 1.5, tool: 'pick', tier: 1 });
def('moss_block', { tex: 'moss', hardness: 0.3, tool: 'shovel' });
// ores
def('coal_ore', { tex: 'coal_ore', hardness: 3, tool: 'pick', tier: 1, drop: 'coal', xp: 1 });
def('copper_ore', { tex: 'copper_ore', hardness: 3, tool: 'pick', tier: 2, drop: 'raw_copper', xp: 1 });
def('iron_ore', { tex: 'iron_ore', hardness: 3, tool: 'pick', tier: 2, drop: 'raw_iron', xp: 1 });
def('silver_ore', { tex: 'silver_ore', hardness: 3, tool: 'pick', tier: 2, drop: 'raw_silver', xp: 2 });
def('gold_ore', { tex: 'gold_ore', hardness: 3, tool: 'pick', tier: 3, drop: 'raw_gold', xp: 2 });
def('ruby_ore', { tex: 'ruby_ore', hardness: 3.5, tool: 'pick', tier: 3, drop: 'ruby', xp: 4 });
def('sapphire_ore', { tex: 'sapphire_ore', hardness: 3.5, tool: 'pick', tier: 3, drop: 'sapphire', xp: 4 });
def('emerald_ore', { tex: 'emerald_ore', hardness: 3.5, tool: 'pick', tier: 3, drop: 'emerald', xp: 5 });
def('adamant_ore', { tex: 'adamant_ore', hardness: 4, tool: 'pick', tier: 3, drop: 'adamant', xp: 7 });
def('ice_crystal_ore', { tex: 'ice_crystal_ore', hardness: 2, tool: 'pick', tier: 1, drop: 'ice_crystal', xp: 2 });
// woods
for (const w of WOODS) {
  const n = w[0];
  def(n + '_log', { tex: [n + '_log_top', n + '_log', n + '_log_top'], hardness: 2, tool: 'axe', fuel: true });
  def(n + '_planks', { tex: n + '_planks', hardness: 2, tool: 'axe', fuel: true });
  def(n + '_leaves', { tex: n + '_leaves', hardness: 0.2, tool: 'shears', cutout: true, drop: n === 'oak' ? 'apple?' : 'stick?' });
}
def('redwood_heart', { tex: 'redwood_heart', hardness: 2.5, tool: 'axe', label: 'Redwood Heartwood', fuel: true });
for (const n of ['oak', 'timber', 'redwood', 'spruce', 'birch']) def(n + '_slab', { tex: n + '_planks', hardness: 2, tool: 'axe', shape: 'slab' });
// building
def('stone_bricks', { tex: 'stone_bricks', hardness: 1.5, tool: 'pick', tier: 1 });
def('mossy_stone_bricks', { tex: 'mossy_stone_bricks', hardness: 1.5, tool: 'pick', tier: 1 });
def('cracked_stone_bricks', { tex: 'cracked_stone_bricks', hardness: 1.5, tool: 'pick', tier: 1 });
def('stone_slab', { tex: ['polished_stone', 'stone_bricks', 'polished_stone'], hardness: 1.5, tool: 'pick', tier: 1, shape: 'slab' });
def('stone_vslab', { tex: ['polished_stone', 'stone_bricks', 'polished_stone'], hardness: 1.5, tool: 'pick', tier: 1, shape: 'vslab', label: 'Vertical Stone Slab' });
def('cobble_slab', { tex: 'cobble', hardness: 2, tool: 'pick', tier: 1, shape: 'slab', label: 'Cobblestone Slab' });
def('polished_stone', { tex: 'polished_stone', hardness: 1.5, tool: 'pick', tier: 1 });
def('timber_frame', { tex: ['timber_planks', 'timber_frame', 'timber_planks'], hardness: 1.5, tool: 'axe' });
def('timber_cross', { tex: ['timber_planks', 'timber_cross', 'timber_planks'], hardness: 1.5, tool: 'axe', label: 'Timber Cross Frame' });
def('plaster', { tex: 'plaster', hardness: 1, tool: 'pick' });
def('thatch', { tex: 'thatch', hardness: 0.5, tool: 'axe' });
def('roof_tiles', { tex: 'roof_tiles', hardness: 1.5, tool: 'pick', label: 'Clay Roof Tiles' });
def('slate_roof', { tex: 'slate_roof', hardness: 1.5, tool: 'pick', label: 'Slate Roof' });
def('glass', { tex: 'glass', hardness: 0.3, transparent: true, drop: null });
def('gold_block', { tex: 'gold_block', hardness: 3, tool: 'pick', tier: 2 });
def('iron_block', { tex: 'iron_block', hardness: 3, tool: 'pick', tier: 2 });
def('wool_white', { tex: 'wool_white', hardness: 0.8, label: 'White Wool' });
def('wool_red', { tex: 'wool_red', hardness: 0.8, label: 'Red Wool' });
def('wool_blue', { tex: 'wool_blue', hardness: 0.8, label: 'Blue Wool' });
def('wool_green', { tex: 'wool_green', hardness: 0.8, label: 'Green Wool' });
def('wool_brown', { tex: 'wool_brown', hardness: 0.8, label: 'Brown Wool' });
for (const [n] of WOOLS) def('wool_' + n, { tex: 'wool_' + n, hardness: 0.8, label: n[0].toUpperCase() + n.slice(1) + ' Wool' });
for (const [n] of GLASSES) def('glass_' + n, { tex: 'glass_' + n, hardness: 0.3, transparent: true, drop: null, label: n[0].toUpperCase() + n.slice(1) + ' Stained Glass' });
for (const [n] of TERRA) def(n, { tex: n, hardness: 1.25, tool: 'pick', tier: 1 });
for (const n of ['clay_bricks', 'mud_bricks', 'slate_bricks', 'cobbled_slate', 'granite_bricks', 'marble_bricks', 'mossy_slate']) def(n, { tex: n, hardness: 1.8, tool: 'pick', tier: 1 });
def('marble_pillar', { tex: ['marble', 'marble_pillar', 'marble'], hardness: 1.8, tool: 'pick', tier: 1 });
for (const n of ['copper_block', 'silver_block', 'ruby_block', 'sapphire_block', 'emerald_block']) def(n, { tex: n, hardness: 3, tool: 'pick', tier: 2 });
def('banner_red', { tex: ['wool_red', 'banner_red', 'wool_red'], hardness: 0.5, shape: 'vslab', label: 'Red Banner' });
def('banner_blue', { tex: ['wool_blue', 'banner_blue', 'wool_blue'], hardness: 0.5, shape: 'vslab', label: 'Blue Banner' });
def('red_carpet', { tex: 'wool_red', hardness: 0.1, shape: 'carpet', solid: false });
def('hay_bale', { tex: ['hay_top', 'hay_side', 'hay_top'], hardness: 0.5 });
// furniture
def('barrel', { tex: ['barrel_top', 'barrel_side', 'barrel_top'], hardness: 2, tool: 'axe', container: 9 });
def('chest', { tex: ['chest_top', 'chest_side', 'chest_top'], front: 'chest_front', hardness: 2, tool: 'axe', container: 18 });
def('bookshelf', { tex: ['oak_planks', 'bookshelf', 'oak_planks'], hardness: 1.5, tool: 'axe', drop: 'book' });
def('books', { tex: 'books', shape: 'books', hardness: 0.2, solid: false, label: 'Stack of Books', drop: 'book' });
def('chair', { tex: 'oak_planks', shape: 'chair', hardness: 1, tool: 'axe' });
def('table', { tex: 'timber_planks', shape: 'table', hardness: 1, tool: 'axe' });
def('crafting_bench', { tex: ['crafting_top', 'crafting_side', 'oak_planks'], hardness: 2, tool: 'axe', station: 'bench' });
def('furnace', { tex: ['furnace_side', 'furnace_side', 'furnace_side'], front: 'furnace_front', hardness: 3, tool: 'pick', tier: 1, station: 'furnace' });
def('lantern', { tex: 'lantern', shape: 'lantern', hardness: 0.5, light: 15, solid: false });
def('torch', { tex: 'torch', shape: 'torch', hardness: 0.1, light: 13, solid: false });
def('campfire', { tex: 'campfire', shape: 'campfire', hardness: 1, light: 14, solid: false, station: 'fire' });
def('cactus', { tex: ['cactus_top', 'cactus_side', 'cactus_top'], shape: 'cactus', hardness: 0.4, damage: 1 });
def('fence', { tex: 'fence', shape: 'fence', hardness: 1.5, tool: 'axe', label: 'Oak Post' });
// plants
def('tall_grass', { tex: 'tall_grass', shape: 'cross', hardness: 0, drop: 'seeds?' });
def('flower_red', { tex: 'flower_red', shape: 'cross', hardness: 0, label: 'Red Poppy' });
def('flower_yellow', { tex: 'flower_yellow', shape: 'cross', hardness: 0, label: 'Buttercup' });
def('flower_blue', { tex: 'flower_blue', shape: 'cross', hardness: 0, label: 'Bluebell' });
def('flower_white', { tex: 'flower_white', shape: 'cross', hardness: 0, label: 'Frost Lily' });
def('dead_bush', { tex: 'dead_bush', shape: 'cross', hardness: 0, drop: 'stick' });
def('mushroom_red', { tex: 'mushroom_red', shape: 'cross', hardness: 0 });
def('mushroom_brown', { tex: 'mushroom_brown', shape: 'cross', hardness: 0 });
def('fern', { tex: 'fern', shape: 'cross', hardness: 0, drop: null });
def('wheat', { tex: 'wheat', shape: 'cross', hardness: 0, drop: 'wheat_item' });
def('sugar_cane', { tex: 'sugar_cane', shape: 'cross', hardness: 0 });
def('snow_grass', { tex: 'snow_grass', shape: 'cross', hardness: 0, drop: null, label: 'Frost Grass' });

// ---------- items ----------
export const ITEM_BASE = 256;
export const ITEMS = []; // index id-256
export const I = {};
function item(name, o) {
  const id = ITEM_BASE + ITEMS.length;
  const d = Object.assign({ id, name, label: o.label || name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), stack: 64 }, o);
  ITEMS.push(d); I[name] = id; return id;
}
const TIERS = [['wood', '#8a6a46', 1, 2, 60], ['stone', '#8a8680', 2, 4, 130], ['iron', '#d8d8d8', 3, 6, 250], ['gold', '#e8b62a', 3, 9, 80], ['adamant', '#6ff2e8', 4, 10, 1500]];
for (const [t, col, tier, speed, dur] of TIERS) {
  item(t + '_pickaxe', { tool: 'pick', tier, speed, dur, color: col, kind: 'pick', stack: 1, damage: 2 + tier * .5 });
  item(t + '_axe', { tool: 'axe', tier, speed, dur, color: col, kind: 'axe', stack: 1, damage: 3 + tier });
  item(t + '_shovel', { tool: 'shovel', tier, speed, dur, color: col, kind: 'shovel', stack: 1, damage: 1.5 + tier * .5 });
  item(t + '_sword', { tool: 'sword', tier, speed: 1.5, dur, color: col, kind: 'sword', stack: 1, damage: 4 + tier * 1.5 });
}
item('stick', { kind: 'stick', color: '#8a6a46' });
item('coal', { kind: 'lump', color: '#26221f', fuel: true });
item('raw_copper', { kind: 'lump', color: '#c06d3c' });
item('raw_iron', { kind: 'lump', color: '#cfa785' });
item('raw_silver', { kind: 'lump', color: '#d6dde3' });
item('raw_gold', { kind: 'lump', color: '#f0c636' });
item('copper_ingot', { kind: 'ingot', color: '#d07a44' });
item('iron_ingot', { kind: 'ingot', color: '#dcdcdc' });
item('silver_ingot', { kind: 'ingot', color: '#eef3f8' });
item('gold_ingot', { kind: 'ingot', color: '#f2c438' });
item('ruby', { kind: 'gem', color: '#d01e44' });
item('sapphire', { kind: 'gem', color: '#2e62e8' });
item('emerald', { kind: 'gem', color: '#26c262' });
item('adamant', { kind: 'gem', color: '#6ff2e8' });
item('ice_crystal', { kind: 'gem', color: '#cdefff' });
item('book', { kind: 'book', color: '#7a2420' });
item('apple', { kind: 'apple', color: '#c0302a', food: 2 });
item('bread', { kind: 'bread', color: '#c8954a', food: 3 });
item('wheat_item', { kind: 'stick', color: '#d6b450', label: 'Wheat' });
item('seeds', { kind: 'lump', color: '#8aa040', label: 'Seeds' });
item('raw_mutton', { kind: 'meat', color: '#d06a6a', food: 1, cooks: 'cooked_mutton' });
item('cooked_mutton', { kind: 'meat', color: '#8a4a2a', food: 3 });
item('raw_beef', { kind: 'meat', color: '#c04848', food: 1, cooks: 'steak' });
item('steak', { kind: 'meat', color: '#7a3a1e', food: 4 });
item('raw_pork', { kind: 'meat', color: '#e08a8a', food: 1, cooks: 'cooked_pork' });
item('cooked_pork', { kind: 'meat', color: '#9a5a32', food: 4 });
item('raw_chicken', { kind: 'meat', color: '#e8b4a0', food: 1, cooks: 'cooked_chicken' });
item('cooked_chicken', { kind: 'meat', color: '#b07a3a', food: 3 });
item('raw_venison', { kind: 'meat', color: '#b04040', food: 1, cooks: 'cooked_venison' });
item('cooked_venison', { kind: 'meat', color: '#6e3420', food: 4 });
item('rotten_flesh', { kind: 'meat', color: '#6a7a3a', food: 1, poison: true });
item('bone', { kind: 'bone', color: '#e8e4d4' });
item('string', { kind: 'string', color: '#e8e8e8' });
item('leather', { kind: 'leather', color: '#8a5a32' });
item('feather', { kind: 'feather', color: '#f2f2f2' });
item('goblin_ear', { kind: 'lump', color: '#6a9a3a' });
item('fire_scale', { kind: 'gem', color: '#ff6a20' });
item('frost_scale', { kind: 'gem', color: '#9ad8ff' });
item('golem_core', { kind: 'gem', color: '#7a9a4a' });
item('phantom_membrane', { kind: 'leather', color: '#9aa4c8' });
item('fur', { kind: 'leather', color: '#e8e8ee' });

export function isItem(id) { return id >= ITEM_BASE; }
export function info(id) { return id >= ITEM_BASE ? ITEMS[id - ITEM_BASE] : BLOCKS[id]; }
export function idOf(name) { return B[name] !== undefined ? B[name] : I[name]; }

// ---------- item icon painter ----------
function paintItem(p, d) {
  p.clear();
  const c = hexToRgb(d.color), dark = p.shade(c, -50), light = p.shade(c, 50), wood = [120, 86, 50], woodD = [80, 56, 30];
  const line = (x0, y0, x1, y1, col, w = 2) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) p.px(x + a, y + b, col); } };
  const disc = (cx, cy, r, col, vari = 20) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) p.px(cx + x, cy + y, p.shade(col, (p.r() - .5) * vari - (x + y) * 2)); };
  switch (d.kind) {
    case 'pick': line(8, 24, 22, 10, woodD, 3); line(7, 23, 21, 9, wood, 2); line(10, 6, 26, 22, dark, 3); line(11, 6, 25, 20, c, 2); line(12, 6, 18, 8, light, 1); break;
    case 'axe': line(8, 26, 22, 8, woodD, 3); line(7, 25, 21, 7, wood, 2); for (let y = 4; y < 16; y++) for (let x = 18; x < 28; x++) if ((x - 18) + (y - 4) * .3 < 10 - Math.abs(y - 10) * .4) p.px(x, y, p.shade(c, (x - 18) * 4 - 20)); break;
    case 'shovel': line(8, 26, 20, 12, woodD, 3); line(7, 25, 19, 11, wood, 2); disc(23, 8, 5, c, 10); break;
    case 'sword': line(6, 26, 24, 6, dark, 4); line(6, 25, 23, 6, c, 2); line(7, 24, 22, 7, light, 1); line(5, 19, 13, 27, [90, 70, 40], 3); line(3, 28, 7, 24, woodD, 3); break;
    case 'stick': line(8, 26, 24, 6, d.color === '#8a6a46' ? woodD : dark, 3); line(8, 25, 23, 6, c, 2); break;
    case 'lump': disc(16, 17, 8, c, 50); disc(12, 13, 3, light, 20); break;
    case 'ingot': for (let y = 12; y < 22; y++) for (let x = 5 + (y - 12) * .4; x < 27 - (y - 12) * .4; x++) p.px(x | 0, y, p.shade(c, y < 14 ? 40 : (y > 19 ? -40 : (p.r() - .5) * 10))); break;
    case 'gem': for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (Math.abs(x) + Math.abs(y) < 10) p.px(16 + x, 16 + y, p.shade(c, (x < 0 ? 30 : -20) + (y < 0 ? 20 : -20))); p.px(13, 12, [255, 255, 255]); p.px(14, 12, [255, 255, 255]); break;
    case 'book': p.rect(7, 6, 18, 22, d.color, 10); p.rect(9, 6, 16, 2, '#e8dcc0'); p.rect(7, 6, 3, 22, '#4a1612'); p.rect(14, 12, 6, 4, '#d4aa40'); break;
    case 'apple': disc(16, 18, 9, c, 30); disc(12, 14, 2, light, 10); line(16, 4, 17, 10, [90, 60, 30], 2); line(18, 6, 23, 5, [70, 130, 50], 2); break;
    case 'bread': for (let y = 10; y < 24; y++) for (let x = 4; x < 28; x++) if (((x - 16) / 12) ** 2 + ((y - 17) / 7) ** 2 < 1) p.px(x, y, p.shade(c, (17 - y) * 3)); for (const x of [10, 16, 22]) line(x, 12, x + 2, 15, dark, 1); break;
    case 'meat': for (let y = 6; y < 26; y++) for (let x = 6; x < 26; x++) if (((x - 16) / 10) ** 2 + ((y - 15) / 8) ** 2 < 1) p.px(x, y, p.shade(c, (p.r() - .5) * 30)); line(20, 20, 27, 27, [240, 235, 220], 3); disc(27, 27, 2, [240, 235, 220], 5); break;
    case 'bone': line(8, 24, 24, 8, c, 3); disc(7, 24, 3, c, 10); disc(10, 27, 3, c, 10); disc(24, 6, 3, c, 10); disc(27, 9, 3, c, 10); break;
    case 'string': for (let i = 0; i < 26; i++) p.px(4 + i, 16 + Math.round(Math.sin(i * .5) * 5), c); break;
    case 'leather': for (let y = 6; y < 26; y++) for (let x = 6; x < 26; x++) if (Math.abs(x - 16) + Math.abs(y - 16) * .7 < 11) p.px(x, y, p.shade(c, (p.r() - .5) * 30)); break;
    case 'feather': line(8, 26, 22, 6, [200, 200, 200], 1); for (let i = 0; i < 14; i++) { line(9 + i, 24 - i * 1.4, 12 + i, 26 - i * 1.4, c, 1); line(9 + i, 24 - i * 1.4, 7 + i, 20 - i * 1.4, c, 1); } break;
  }
}

// ---------- build atlases ----------
export function buildAtlas() {
  const names = Object.keys(TILES);
  const rows = Math.ceil(names.length / ATLAS_COLS);
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE; canvas.height = rows * TILE;
  const ctx = canvas.getContext('2d');
  const index = {};
  names.forEach((n, i) => {
    const x = (i % ATLAS_COLS) * TILE, y = ((i / ATLAS_COLS) | 0) * TILE;
    const p = new Painter(ctx, x, y, 1000 + i * 7919);
    TILES[n](p); p.done(); index[n] = i;
  });
  // resolve block face tiles
  for (const d of BLOCKS) {
    d.faces = d.tex.map(t => { if (index[t] === undefined) { console.warn('missing tile', t); return 0; } return index[t]; });
    d.frontTile = d.front ? index[d.front] : -1;
  }
  // item icons
  const ic = document.createElement('canvas');
  ic.width = ATLAS_COLS * TILE; ic.height = Math.ceil(ITEMS.length / ATLAS_COLS) * TILE;
  const ictx = ic.getContext('2d');
  ITEMS.forEach((d, i) => { const p = new Painter(ictx, (i % ATLAS_COLS) * TILE, ((i / ATLAS_COLS) | 0) * TILE, 5000 + i * 31); paintItem(p, d); p.done(); d.icon = i; });
  return { canvas, rows, index, itemCanvas: ic, cols: ATLAS_COLS, tileCount: names.length };
}

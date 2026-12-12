// SURGE Block, Item & Spawn-Egg Registry + Upgraded 32x32 Medieval & Mystical Texture Atlas.
import { mulberry32 } from './noise.js';

export const TILE = 32;
export const ATLAS_COLS = 16;

// ---------- 3D Custom Block Shapes (boxes in 0..1 block space) ----------
export const SHAPES = {
  cube: null,
  slab: [[0, 0, 0, 1, 0.5, 1]],
  vslab: [[0, 0, 0, 1, 1, 0.5]],
  stairs: [[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0.5, 1, 1, 1]],
  cross: 'cross',
  chair: [
    [0.14, 0.44, 0.14, 0.86, 0.56, 0.86],
    [0.14, 0, 0.14, 0.26, 0.44, 0.26],
    [0.74, 0, 0.14, 0.86, 0.44, 0.26],
    [0.14, 0, 0.74, 0.26, 0.44, 0.86],
    [0.74, 0, 0.74, 0.86, 0.44, 0.86],
    [0.14, 0.56, 0.74, 0.86, 1.12, 0.86],
  ],
  table: [
    [0, 0.84, 0, 1, 1, 1],
    [0.08, 0, 0.08, 0.22, 0.84, 0.22],
    [0.78, 0, 0.08, 0.92, 0.84, 0.22],
    [0.08, 0, 0.78, 0.22, 0.84, 0.92],
    [0.78, 0, 0.78, 0.92, 0.84, 0.92],
  ],
  chest: [
    [0.06, 0, 0.06, 0.94, 0.88, 0.94],
    [0.42, 0.48, 0.94, 0.58, 0.68, 0.99],
  ],
  books: [
    [0.14, 0, 0.18, 0.86, 0.14, 0.82],
    [0.2, 0.14, 0.22, 0.82, 0.26, 0.78],
    [0.26, 0.26, 0.28, 0.76, 0.36, 0.72],
  ],
  lantern: [
    [0.28, 0, 0.28, 0.72, 0.54, 0.72],
    [0.36, 0.54, 0.36, 0.64, 0.68, 0.64],
    [0.45, 0.68, 0.45, 0.55, 0.98, 0.55],
  ],
  torch: [
    [0.43, 0, 0.43, 0.57, 0.68, 0.57],
    [0.41, 0.62, 0.41, 0.59, 0.76, 0.59],
  ],
  campfire: [
    [0.04, 0, 0.18, 0.96, 0.2, 0.38],
    [0.04, 0, 0.62, 0.96, 0.2, 0.82],
    [0.18, 0.18, 0.04, 0.38, 0.38, 0.96],
    [0.62, 0.18, 0.04, 0.82, 0.38, 0.96],
    [0.32, 0.12, 0.32, 0.68, 0.44, 0.68],
  ],
  crystal: [
    [0.36, 0, 0.36, 0.64, 0.92, 0.64],
    [0.16, 0, 0.42, 0.38, 0.58, 0.66],
    [0.6, 0, 0.24, 0.82, 0.66, 0.48],
    [0.46, 0, 0.62, 0.72, 0.48, 0.84],
  ],
  altar: [
    [0.08, 0, 0.08, 0.92, 0.22, 0.92],
    [0.2, 0.22, 0.2, 0.8, 0.72, 0.8],
    [0.06, 0.72, 0.06, 0.94, 0.88, 0.94],
    [0.3, 0.96, 0.26, 0.7, 1.12, 0.74],
  ],
  cauldron: [
    [0.1, 0, 0.1, 0.9, 0.16, 0.9],
    [0.08, 0.16, 0.08, 0.22, 0.86, 0.92],
    [0.78, 0.16, 0.08, 0.92, 0.86, 0.92],
    [0.22, 0.16, 0.08, 0.78, 0.86, 0.22],
    [0.22, 0.16, 0.78, 0.78, 0.86, 0.92],
    [0.2, 0.62, 0.2, 0.8, 0.74, 0.8],
  ],
  brazier: [
    [0.24, 0, 0.24, 0.76, 0.46, 0.76],
    [0.1, 0.46, 0.1, 0.9, 0.76, 0.9],
    [0.22, 0.76, 0.22, 0.78, 0.92, 0.78],
  ],
  carpet: [[0, 0, 0, 1, 0.07, 1]],
  cactus: [[0.07, 0, 0.07, 0.93, 1, 0.93]],
  fence: [[0.36, 0, 0.36, 0.64, 1, 0.64]],
  barrel: [
    [0.05, 0, 0.05, 0.95, 1, 0.95],
    [0.02, 0.16, 0.02, 0.98, 0.27, 0.98],
    [0.02, 0.72, 0.02, 0.98, 0.83, 0.98],
  ],
  door: [
    [0, 0, 0.82, 1, 1, 1],
    [0.74, 0.42, 0.76, 0.86, 0.56, 1.02],
  ],
  door_open: [
    [0, 0, 0, 0.18, 1, 1],
    [0.16, 0.42, 0.74, 0.22, 0.56, 0.86],
  ],
  trapdoor: [[0, 0, 0, 1, 0.18, 1]],
  trapdoor_open: [[0, 0, 0, 1, 1, 0.18]],
  rail: [
    [0.12, 0, 0, 0.24, 0.08, 1],
    [0.76, 0, 0, 0.88, 0.08, 1],
    [0.06, 0, 0.12, 0.94, 0.05, 0.26],
    [0.06, 0, 0.44, 0.94, 0.05, 0.58],
    [0.06, 0, 0.76, 0.94, 0.05, 0.9],
  ],
  bed: [
    [0.04, 0.18, 0.04, 0.96, 0.54, 0.96],
    [0.08, 0.54, 0.08, 0.92, 0.66, 0.36],
    [0.04, 0, 0.04, 0.18, 0.18, 0.18],
    [0.82, 0, 0.04, 0.96, 0.18, 0.18],
    [0.04, 0, 0.82, 0.18, 0.18, 0.96],
    [0.82, 0, 0.82, 0.96, 0.18, 0.96],
    [0.04, 0.18, 0.02, 0.96, 0.86, 0.12],
  ],
  wall: [
    [0.24, 0, 0.24, 0.76, 1, 0.76],
    [0, 0.12, 0.34, 1, 0.84, 0.66],
  ],
  pillar: [
    [0.08, 0, 0.08, 0.92, 0.16, 0.92],
    [0.18, 0.16, 0.18, 0.82, 0.84, 0.82],
    [0.08, 0.84, 0.08, 0.92, 1, 0.92],
  ],
  arch: [
    [0, 0.64, 0, 1, 1, 1],
    [0, 0.36, 0, 0.26, 0.64, 1],
    [0.74, 0.36, 0, 1, 0.64, 1],
  ],
  throne: [
    [0.08, 0, 0.08, 0.92, 0.48, 0.92],
    [0.06, 0.48, 0.08, 0.22, 0.74, 0.86],
    [0.78, 0.48, 0.08, 0.94, 0.74, 0.86],
    [0.08, 0.48, 0.76, 0.92, 1.38, 0.94],
    [0.24, 1.38, 0.78, 0.76, 1.56, 0.92],
  ],
  waystone: [
    [0.1, 0, 0.1, 0.9, 0.22, 0.9],
    [0.22, 0.22, 0.22, 0.78, 1.0, 0.78],
  ],
  grimoire: [
    [0.22, 0, 0.22, 0.78, 0.16, 0.78],
    [0.36, 0.16, 0.36, 0.64, 0.76, 0.64],
    [0.14, 0.76, 0.18, 0.86, 0.92, 0.82],
    [0.2, 0.92, 0.24, 0.8, 1.02, 0.76],
  ],
};

// ---------- 32x32 Texture Painter ----------
function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v | 0; }

class Painter {
  constructor(ctx, ox, oy, seed) {
    this.ctx = ctx; this.ox = ox; this.oy = oy;
    this.r = mulberry32(seed);
    this.img = ctx.createImageData(TILE, TILE);
  }
  px(x, y, c, a = 255) {
    x = ((x % TILE) + TILE) % TILE;
    y = ((y % TILE) + TILE) % TILE;
    const i = (y * TILE + x) * 4, d = this.img.data;
    if (a >= 255) {
      d[i] = clamp(c[0]); d[i + 1] = clamp(c[1]); d[i + 2] = clamp(c[2]); d[i + 3] = 255;
    } else {
      const t = a / 255;
      d[i] = clamp(d[i] * (1 - t) + c[0] * t);
      d[i + 1] = clamp(d[i + 1] * (1 - t) + c[1] * t);
      d[i + 2] = clamp(d[i + 2] * (1 - t) + c[2] * t);
      d[i + 3] = Math.max(d[i + 3], a);
    }
  }
  get(x, y) {
    x = ((x % TILE) + TILE) % TILE;
    y = ((y % TILE) + TILE) % TILE;
    const i = (y * TILE + x) * 4, d = this.img.data;
    return [d[i], d[i + 1], d[i + 2], d[i + 3]];
  }
  shade(c, v) { return [c[0] + v, c[1] + v, c[2] + v]; }
  noise(base, vari, alpha = 255) {
    const c = hexToRgb(base);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const wave = Math.sin(x * 0.45 + y * 0.35) * (vari * 0.18);
      const v = (this.r() - 0.5) * vari + wave;
      this.px(x, y, this.shade(c, v), alpha);
    }
  }
  speckle(col, count, size = 1, alpha = 255) {
    const c = hexToRgb(col);
    for (let k = 0; k < count; k++) {
      const x = (this.r() * TILE) | 0, y = (this.r() * TILE) | 0;
      for (let a = 0; a < size; a++) for (let b = 0; b < size; b++)
        this.px(x + a, y + b, this.shade(c, (this.r() - 0.5) * 20), alpha);
    }
  }
  blobs(col, count, rad, glow = false) {
    const c = hexToRgb(col);
    for (let k = 0; k < count; k++) {
      const cx = 3 + this.r() * (TILE - 6), cy = 3 + this.r() * (TILE - 6);
      const rr = rad * (0.65 + this.r() * 0.55);
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
        const d = Math.hypot(x, y);
        if (d < rr) {
          const v = (rr - d) * 18 - 14 + (this.r() - 0.5) * 18 - (x + y) * 3;
          this.px((cx + x) | 0, (cy + y) | 0, this.shade(c, v));
        } else if (d < rr + 0.9) {
          this.px((cx + x) | 0, (cy + y) | 0, this.shade(this.get((cx + x) | 0, (cy + y) | 0), -22));
        }
      }
      this.px((cx - 0.5) | 0, (cy - 0.5) | 0, this.shade(c, glow ? 95 : 68));
    }
  }
  rect(x0, y0, w, h, col, vari = 0) {
    const c = typeof col === 'string' ? hexToRgb(col) : col;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++)
      this.px(x, y, this.shade(c, (this.r() - 0.5) * vari));
  }
  border(col, vari = 10) {
    const c = hexToRgb(col);
    for (let i = 0; i < TILE; i++) {
      this.px(i, 0, this.shade(c, (this.r() - 0.5) * vari));
      this.px(i, TILE - 1, this.shade(c, (this.r() - 0.5) * vari));
      this.px(0, i, this.shade(c, (this.r() - 0.5) * vari));
      this.px(TILE - 1, i, this.shade(c, (this.r() - 0.5) * vari));
    }
  }
  bevel(x0, y0, w, h, light, dark) {
    for (let x = x0; x < x0 + w; x++) {
      this.px(x, y0, this.shade(this.get(x, y0), light));
      this.px(x, y0 + h - 1, this.shade(this.get(x, y0 + h - 1), dark));
    }
    for (let y = y0; y < y0 + h; y++) {
      this.px(x0, y, this.shade(this.get(x0, y), light));
      this.px(x0 + w - 1, y, this.shade(this.get(x0 + w - 1, y), dark));
    }
  }
  runeGlyph(col, glowCol) {
    const c = hexToRgb(col), g = hexToRgb(glowCol);
    // Centered glowing medieval diamond-and-bar arcane sigil
    const pts = [
      [16, 5], [15, 6], [17, 6], [14, 7], [18, 7], [13, 8], [19, 8],
      [16, 8], [16, 9], [16, 10], [16, 11], [16, 12], [16, 13], [16, 14], [16, 15],
      [16, 16], [16, 17], [16, 18], [16, 19], [16, 20], [16, 21], [16, 22], [16, 23],
      [12, 12], [13, 13], [14, 14], [15, 15], [17, 15], [18, 14], [19, 13], [20, 12],
      [11, 16], [12, 16], [13, 16], [19, 16], [20, 16], [21, 16],
      [13, 20], [14, 21], [15, 22], [17, 22], [18, 21], [19, 20],
      [15, 25], [16, 26], [17, 25],
    ];
    for (const [x, y] of pts) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (dx || dy) this.px(x + dx, y + dy, c, 90);
      }
    }
    for (const [x, y] of pts) this.px(x, y, g);
  }
  clear() { this.img.data.fill(0); }
  done() { this.ctx.putImageData(this.img, this.ox, this.oy); }
}

// ---------- Enhanced Medieval 32x32 Procedural Generators ----------
function cobble(p, base, mortar, cells = 10, vari = 34) {
  const c = hexToRgb(base), m = hexToRgb(mortar);
  const pts = [];
  for (let i = 0; i < cells; i++) pts.push([p.r() * TILE, p.r() * TILE, (p.r() - 0.5) * vari]);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    let d1 = 1e9, d2 = 1e9, best = 0, bdy = 0, bdx = 0;
    for (let i = 0; i < pts.length; i++) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const dx = x - pts[i][0] - ox * TILE, dy = y - pts[i][1] - oy * TILE, d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; best = i; bdx = dx; bdy = dy; }
      else if (d < d2) d2 = d;
    }
    const edge = Math.sqrt(d2) - Math.sqrt(d1);
    if (edge < 1.35) p.px(x, y, p.shade(m, (p.r() - 0.5) * 14));
    else {
      const rim = edge < 2.6 ? (bdy < 0 ? 18 : -14) : 0;
      p.px(x, y, p.shade(c, pts[best][2] + rim + (p.r() - 0.5) * 16));
    }
  }
}

function bricks(p, base, mortar, bw = 16, bh = 8, vari = 28) {
  const c = hexToRgb(base), m = hexToRgb(mortar);
  for (let row = 0; row < TILE / bh; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < TILE / bw + 1; col++) {
      const shade = (p.r() - 0.5) * vari, x0 = col * bw + off, y0 = row * bh;
      for (let y = y0; y < y0 + bh; y++) for (let x = x0; x < x0 + bw; x++) {
        if (x < 0 || x >= TILE) continue;
        const edge = (y === y0) || (x === x0);
        if (edge) p.px(x, y, p.shade(m, (p.r() - 0.5) * 10));
        else {
          let v = shade + (p.r() - 0.5) * 14;
          if (y === y0 + 1) v += 18;
          if (x === x0 + 1) v += 10;
          if (y === y0 + bh - 1) v -= 18;
          if (x === x0 + bw - 1) v -= 10;
          p.px(x, y, p.shade(c, v));
        }
      }
    }
  }
}

function planks(p, base, dark, nails = true) {
  const c = hexToRgb(base), d = hexToRgb(dark);
  const rows = 4, h = TILE / rows;
  for (let r = 0; r < rows; r++) {
    const shade = (p.r() - 0.5) * 24, seam = (p.r() * TILE) | 0;
    for (let y = r * h; y < (r + 1) * h; y++) for (let x = 0; x < TILE; x++) {
      if (y === r * h) { p.px(x, y, p.shade(d, -14)); continue; }
      const grain = Math.sin((x + r * 7) * 0.45 + Math.sin(y * 1.6 + r) * 1.6) * 9;
      let v = shade + grain + (p.r() - 0.5) * 10;
      if (y === r * h + 1) v += 14;
      if (y === (r + 1) * h - 1) v -= 18;
      if (x === seam) { p.px(x, y, p.shade(d, -4)); continue; }
      if (x === (seam + 1) % TILE) v += 10;
      p.px(x, y, p.shade(c, v));
    }
    if (nails) {
      p.px((seam + 3) % TILE, r * h + 3, [34, 30, 28]);
      p.px((seam + 3) % TILE, r * h + 4, [72, 66, 60]);
      p.px((seam - 3 + TILE) % TILE, r * h + 3, [34, 30, 28]);
      p.px((seam - 3 + TILE) % TILE, r * h + 4, [72, 66, 60]);
    }
  }
}

function bark(p, base, dark, light, glowVein = null) {
  const c = hexToRgb(base), d = hexToRgb(dark), l = hexToRgb(light);
  const gv = glowVein ? hexToRgb(glowVein) : null;
  for (let x = 0; x < TILE; x++) {
    const col = (p.r() - 0.5) * 22;
    for (let y = 0; y < TILE; y++) {
      const ridge = Math.sin(x * 1.25 + Math.sin(y * 0.28 + x * 0.6) * 1.6);
      if (ridge > 0.72) p.px(x, y, gv && ((x + y) % 5 === 0) ? gv : p.shade(d, (p.r() - 0.5) * 12));
      else if (ridge < -0.68) p.px(x, y, p.shade(l, (p.r() - 0.5) * 14));
      else p.px(x, y, p.shade(c, col + (p.r() - 0.5) * 14));
    }
  }
}

function birchBark(p) {
  p.noise('#eae3d5', 14);
  for (let k = 0; k < 16; k++) {
    const x = (p.r() * TILE) | 0, y = (p.r() * TILE) | 0, w = 2 + ((p.r() * 7) | 0);
    for (let i = 0; i < w; i++) {
      p.px(x + i, y, [38, 36, 34]);
      if (p.r() < 0.55) p.px(x + i, y + 1, [76, 72, 64]);
    }
  }
}

function bambooBark(p) {
  p.noise('#5c9638', 14);
  for (let x = 0; x < TILE; x += 8) for (let y = 0; y < TILE; y++) {
    p.px(x, y, [46, 82, 28]);
    p.px(x + 1, y, [118, 174, 72]);
  }
  for (const y of [7, 15, 23, 31]) for (let x = 0; x < TILE; x++) {
    p.px(x, y, [164, 186, 108]);
    p.px(x, (y + 1) % TILE, [52, 84, 30]);
  }
}

function rings(p, outer, inner, core) {
  const o = hexToRgb(outer), i = hexToRgb(inner), cc = core ? hexToRgb(core) : null;
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const dx = x - 15.5, dy = y - 15.5, d = Math.max(Math.abs(dx), Math.abs(dy)) + Math.hypot(dx, dy) * 0.25;
    if (d > 17) { p.px(x, y, p.shade(o, (p.r() - 0.5) * 20)); continue; }
    if (cc && d < 9.5) { p.px(x, y, p.shade(cc, Math.sin(d * 1.45) * 16 + (p.r() - 0.5) * 10)); continue; }
    p.px(x, y, p.shade(i, Math.sin(d * 1.35) * 18 + (p.r() - 0.5) * 10));
  }
}

function leaves(p, base, alphaHoles = true, accent) {
  const c = hexToRgb(base);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const n = p.r();
    if (alphaHoles && n < 0.15) continue;
    const cl = Math.sin(x * 0.75) * Math.cos(y * 0.75) * 18;
    const v = (p.r() - 0.5) * 44 + cl;
    p.px(x, y, p.shade(c, v));
  }
  for (let k = 0; k < 22; k++) {
    const x = (p.r() * TILE) | 0, y = (p.r() * TILE) | 0;
    p.px(x, y, p.shade(c, 42)); p.px(x + 1, y, p.shade(c, 22));
  }
  if (accent) {
    const f = hexToRgb(accent);
    for (let k = 0; k < 4; k++) {
      const x = (p.r() * 29) | 0, y = (p.r() * 29) | 0;
      p.px(x, y, p.shade(f, 25)); p.px(x + 1, y, f);
      p.px(x, y + 1, p.shade(f, -20)); p.px(x + 1, y + 1, p.shade(f, -10));
    }
  }
}

function grassTop(p, base) {
  p.noise(base, 28);
  const c = hexToRgb(base);
  for (let k = 0; k < 110; k++) {
    const x = (p.r() * TILE) | 0, y = (p.r() * TILE) | 0;
    p.px(x, y, p.shade(c, p.r() < 0.5 ? 24 : -22));
  }
}

function grassSide(p, base, dirt, snow) {
  p.noise('#6b4a30', 28); p.speckle('#4a301e', 48); p.speckle('#8f6846', 28);
  const c = hexToRgb(snow ? '#f0f5fa' : base);
  for (let x = 0; x < TILE; x++) {
    const h = 6 + ((p.r() * 5) | 0);
    for (let y = 0; y < h; y++) {
      const edgeDark = y === h - 1 ? -18 : 0;
      p.px(x, y, p.shade(c, (p.r() - 0.5) * 24 - y * 2 + edgeDark));
    }
  }
}

function crystalTex(p, base, highlight, dark) {
  const c = hexToRgb(base), hi = hexToRgb(highlight), dk = hexToRgb(dark);
  p.noise(base, 18);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const facet = ((x * 3 + y * 5) % 16);
    if (facet < 2) p.px(x, y, hi);
    else if (facet > 13) p.px(x, y, dk);
    else if (Math.abs(x - y) < 2) p.px(x, y, p.shade(hi, -10));
  }
  p.border(dark, 8);
  p.bevel(1, 1, 30, 30, 36, -24);
  p.speckle('#ffffff', 16);
}

function cross(p, col, kind, glowCol) {
  p.clear();
  const c = hexToRgb(col);
  const gc = glowCol ? hexToRgb(glowCol) : null;
  if (kind === 'grass') {
    for (let k = 0; k < 13; k++) {
      let x = 3 + p.r() * 26, h = 11 + p.r() * 18, lean = (p.r() - 0.5) * 0.5;
      for (let y = 0; y < h; y++) p.px((x + lean * y) | 0, TILE - 1 - y, p.shade(c, (p.r() - 0.5) * 28 + y));
    }
  } else if (kind === 'flower') {
    for (let y = 0; y < 18; y++) p.px(16, TILE - 1 - y, [66, 126, 52]);
    p.px(15, 22, [66, 126, 52]); p.px(14, 21, [66, 126, 52]);
    p.px(17, 25, [66, 126, 52]); p.px(18, 24, [66, 126, 52]);
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++)
      if (Math.hypot(x, y) < 4.7) p.px(16 + x, 10 + y, p.shade(c, (p.r() - 0.5) * 28));
    p.px(16, 10, gc || [248, 220, 92]); p.px(15, 10, gc || [248, 220, 92]);
    if (gc) { p.px(16, 9, [255, 255, 255]); p.px(16, 11, gc); }
  } else if (kind === 'dead') {
    for (let k = 0; k < 6; k++) {
      let x = 16, y = 31; const dx = (p.r() - 0.5) * 1.6;
      for (let i = 0; i < 16; i++) { p.px(x | 0, y | 0, p.shade(c, (p.r() - 0.5) * 20)); x += dx; y -= 1; }
    }
  } else if (kind === 'mushroom') {
    for (let y = 0; y < 9; y++) { p.px(15, 31 - y, gc ? [180, 245, 255] : [225, 215, 190]); p.px(16, 31 - y, gc ? [140, 220, 245] : [210, 200, 175]); }
    for (let y = -5; y <= 0; y++) for (let x = -8; x <= 8; x++)
      if (Math.abs(x) < 8 + y) p.px(16 + x, 22 + y, p.shade(c, (p.r() - 0.5) * 20 + y * 4));
    const spotCol = gc || (col === '#b8332a' ? [245, 240, 230] : null);
    if (spotCol) for (let k = 0; k < 6; k++) p.px(10 + ((p.r() * 12) | 0), 18 + ((p.r() * 4) | 0), spotCol);
  } else if (kind === 'fern') {
    for (let y = 0; y < 26; y++) {
      p.px(16, 31 - y, p.shade(c, -10));
      if (y % 3 === 0) for (let i = 1; i < 9 - y / 5; i++) { p.px(16 + i, 31 - y - (i >> 1), c); p.px(16 - i, 31 - y - (i >> 1), c); }
    }
  } else if (kind === 'wheat') {
    for (let k = 0; k < 7; k++) {
      const x = 3 + k * 4;
      for (let y = 0; y < 24; y++) p.px(x, 31 - y, p.shade(c, -30 + (p.r() - 0.5) * 10));
      for (let y = 20; y < 30; y++) { p.px(x - 1, 31 - y, c); p.px(x + 1, 31 - y, p.shade(c, 22)); }
    }
  } else if (kind === 'cane') {
    for (const x of [8, 16, 24]) for (let y = 0; y < 32; y++) { p.px(x, y, p.shade(c, y % 8 === 0 ? -40 : 0)); p.px(x + 1, y, p.shade(c, -18)); }
  }
}

// ---------- Tile Registry ----------
const TILES = {};
function T(name, fn) { TILES[name] = fn; }

// Natural terrain
T('grass_top', p => grassTop(p, '#5d963a'));
T('grass_side', p => grassSide(p, '#5d963a'));
T('dirt', p => { p.noise('#6c4b30', 28); p.speckle('#4b311f', 54); p.speckle('#8f6846', 32); p.speckle('#7c7b74', 8, 2); });
T('stone', p => { p.noise('#807d77', 18); for (let k = 0; k < 11; k++) { let x = p.r() * TILE, y = p.r() * TILE; for (let i = 0; i < 6; i++) { p.px(x | 0, y | 0, [94, 90, 86]); x += p.r() * 2; y += p.r() - 0.3; } } p.speckle('#9a9690', 46); p.speckle('#5d5a56', 44); });
T('cobble', p => cobble(p, '#88847d', '#3a3734', 10));
T('mossy_cobble', p => { cobble(p, '#88847d', '#3a3734', 10); for (let k = 0; k < 140; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; if (Math.sin(x * 0.3) + Math.cos(y * 0.25) > 0.25) p.px(x, y, [76 + p.r() * 34, 124 + p.r() * 32, 50]); } });
T('bedrock', p => cobble(p, '#36343a', '#121016', 14, 50));
T('sand', p => { p.noise('#ddc892', 20); p.speckle('#c2a870', 72); p.speckle('#f4e6ba', 46); });
T('red_sand', p => { p.noise('#be6d3c', 20); p.speckle('#96522a', 60); p.speckle('#d68856', 42); });
T('sandstone', p => { p.noise('#d7bf88', 14); for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x++) { p.px(x, y, [172, 146, 98]); p.px(x, y + 1, [232, 214, 166]); } });
T('sandstone_bricks', p => bricks(p, '#d7bf88', '#a68c5a', 16, 8, 18));
T('chiseled_sandstone', p => { p.noise('#d7bf88', 10); p.border('#a68c5a'); for (let i = 6; i < 26; i++) { p.px(i, 6, [146, 118, 72]); p.px(i, 25, [146, 118, 72]); p.px(6, i, [146, 118, 72]); p.px(25, i, [146, 118, 72]); } for (let i = 11; i < 21; i++) { p.px(i, 16, [138, 108, 68]); p.px(16, i, [138, 108, 68]); } });
T('gravel', p => cobble(p, '#8d8782', '#595450', 22, 50));
T('clay', p => { p.noise('#a0a6b2', 14); p.speckle('#888e9a', 42); });
T('snow', p => { p.noise('#eff5fa', 10); p.speckle('#d6e4f2', 52); p.speckle('#ffffff', 38); });
T('snow_side', p => grassSide(p, '#5d963a', null, true));
T('ice', p => { p.noise('#99cbf2', 14, 206); for (let k = 0; k < 8; k++) { let x = p.r() * 32, y = p.r() * 32; const dx = p.r() - 0.5, dy = p.r() - 0.5; for (let i = 0; i < 12; i++) { p.px(x | 0, y | 0, [226, 246, 255]); x += dx * 2; y += dy * 2; } } });
T('packed_ice', p => { p.noise('#8cb8e4', 14); for (let k = 0; k < 12; k++) { let x = p.r() * 32, y = p.r() * 32; for (let i = 0; i < 9; i++) { p.px(x | 0, y | 0, [188, 222, 250]); x += p.r() * 2 - 1; y += 1; } } });
T('blue_ice', p => { p.noise('#68a4ea', 16); p.speckle('#b4dcff', 48); p.bevel(0, 0, 32, 32, 16, -16); });
T('ice_bricks', p => bricks(p, '#aad2f4', '#6994c4', 16, 8, 16));
T('water', p => { p.noise('#2c66ae', 18, 255); for (let y = 0; y < 32; y += 4) for (let x = 0; x < 32; x++) if (Math.sin(x * 0.42 + y * 0.9) > 0.52) p.px(x, y, [110, 174, 232]); });
T('lava', p => { p.noise('#d8561c', 30); for (let k = 0; k < 48; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; p.px(x, y, [255, 214, 72]); p.px(x + 1, y, [255, 164, 42]); } p.speckle('#84240e', 30, 2); });
T('obsidian', p => { p.noise('#1c1428', 18); p.speckle('#442c66', 44); p.speckle('#7456a8', 12); });
T('obsidian_bricks', p => bricks(p, '#261b36', '#100a18', 16, 8, 18));
T('gilded_obsidian', p => { bricks(p, '#241a34', '#d8a62e', 16, 8, 16); p.speckle('#ffe480', 14); });
T('podzol', p => { p.noise('#5c4024', 30); p.speckle('#7e5730', 74); p.speckle('#3d2a16', 42); });
T('podzol_side', p => { p.noise('#6b4a30', 26); p.speckle('#4e3422', 40); for (let x = 0; x < 32; x++) { const h = 4 + ((p.r() * 4) | 0); for (let y = 0; y < h; y++) p.px(x, y, [94 + p.r() * 20, 64, 36]); } });
T('dark_grass_top', p => grassTop(p, '#3c6e32'));
T('dark_grass_side', p => grassSide(p, '#3c6e32'));
T('tundra_top', p => { grassTop(p, '#7c925e'); p.speckle('#ecf2f8', 42); });
T('tundra_side', p => grassSide(p, '#7c925e'));
T('granite', p => { p.noise('#9c6d5a', 22); p.speckle('#c49482', 60); p.speckle('#5e3f33', 42); });
T('slate', p => { p.noise('#4a4d56', 16); for (let y = 0; y < 32; y += 5) for (let x = 0; x < 32; x++) p.px(x, y + ((x / 7) | 0) % 2, [34, 37, 44]); });
T('marble', p => { p.noise('#ece8e0', 10); for (let k = 0; k < 5; k++) { let x = p.r() * 32, y = 0; for (let i = 0; i < 40; i++) { p.px(x | 0, y | 0, [174, 168, 162]); x += Math.sin(i * 0.4 + k) * 1.2; y += 0.8; } } });
T('moss', p => { p.noise('#52742e', 30); p.speckle('#749a42', 68); });
T('enchanted_moss', p => { p.noise('#3d6e4a', 26); p.speckle('#58b878', 55); p.speckle('#64ffe0', 18); p.speckle('#b888ff', 10); });

// Ores
function oreTile(col, size = 2.3, n = 6, glow = false) { return p => { TILES.stone(p); p.blobs(col, n, size, glow); }; }
T('coal_ore', oreTile('#221e1b', 2.4, 7));
T('copper_ore', oreTile('#c8703c'));
T('iron_ore', oreTile('#d4ac88'));
T('silver_ore', oreTile('#dce4ec'));
T('gold_ore', oreTile('#f4c834', 2.1, 6, true));
T('ruby_ore', oreTile('#d41a40', 1.9, 5, true));
T('sapphire_ore', oreTile('#2d62e4', 1.9, 5, true));
T('emerald_ore', oreTile('#24be60', 1.7, 5, true));
T('adamant_ore', oreTile('#68f8ee', 1.7, 5, true));
T('ice_crystal_ore', p => { TILES.packed_ice(p); p.blobs('#dff8ff', 6, 2.1, true); });

// Mystical & Magical Tiles
T('rune_stone', p => { bricks(p, '#54586a', '#282b38', 16, 8, 18); p.border('#363a4c', 8); p.runeGlyph('#28a8c8', '#78fff2'); });
T('rune_pillar', p => { p.noise('#4d5266', 14); for (let x = 3; x < 32; x += 6) for (let y = 0; y < 32; y++) p.px(x, y, [56, 60, 76]); p.rect(0, 0, 32, 3, '#383c4e'); p.rect(0, 29, 32, 3, '#383c4e'); p.runeGlyph('#7646d8', '#d2a2ff'); });
T('amethyst_block', p => crystalTex(p, '#8a46d2', '#e4b8ff', '#421a70'));
T('amethyst_crystal', p => crystalTex(p, '#a256eb', '#f2d6ff', '#522284'));
T('starlight_crystal', p => crystalTex(p, '#3ecce8', '#d4ffff', '#1a6a8a'));
T('frost_crystal', p => crystalTex(p, '#78c8f8', '#eaf8ff', '#3a78b4'));
T('ember_crystal', p => crystalTex(p, '#ec6a24', '#ffe48a', '#8c280e'));
T('arcane_lantern', p => { p.noise('#2c2a3a', 10); p.rect(3, 3, 26, 26, '#48e8e0', 26); p.rect(8, 8, 16, 16, '#c8ffff', 16); for (let i = 0; i < 32; i += 10) p.rect(i, 0, 2, 32, '#1e1c2a'); p.rect(0, 0, 32, 3, '#1e1c2a'); p.rect(0, 29, 32, 3, '#1e1c2a'); });
T('spell_altar', p => { p.noise('#3a324e', 14); p.border('#d8b048', 10); p.bevel(1, 1, 30, 30, 18, -18); p.runeGlyph('#42b8e8', '#b8ffff'); });
T('cauldron_side', p => { p.noise('#363840', 14); p.border('#1e2026', 8); p.rect(0, 6, 32, 3, '#525660', 8); p.rect(0, 22, 32, 3, '#525660', 8); });
T('cauldron_top', p => { p.noise('#2ad894', 22); p.speckle('#a4ffe0', 30); p.border('#282a32', 6); });
T('brazier', p => { cobble(p, '#545258', '#26242a', 10); p.rect(4, 4, 24, 10, '#ff8a28', 36); p.speckle('#ffe478', 30); });
T('arcane_glass', p => { p.clear(); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) p.px(x, y, [130, 100, 235], 105); p.border('#d8b858', 8); for (let i = 1; i < 31; i++) { p.px(i, 15, [62, 50, 96]); p.px(15, i, [62, 50, 96]); } p.runeGlyph('#48e0e8', '#d2ffff'); });
T('glow_mushroom', p => cross(p, '#38c8d8', 'mushroom', '#b8ffff'));
T('moonflower', p => cross(p, '#b678ff', 'flower', '#e8ffff'));

// All Hytale + Requested Wood Types (25 total!)
// [name, bark, barkDark, barkLight, inner, core, plank, plankDark, leaf, accent, glowVein]
export const WOODS = [
  ['oak', '#6b5034', '#43301d', '#8a6a46', '#b58d5c', null, '#a7804f', '#5e4428', '#4f822e', '#c8342a'],
  ['birch', null, null, null, '#dcd0a4', null, '#d8c492', '#9c885a', '#7aa646', null],
  ['timber', '#4a3624', '#2a1d12', '#634a32', '#7a5a3a', null, '#6e5134', '#3a2817', '#4b6e2e', null],
  ['redwood', '#7e3b25', '#4e2013', '#9e5438', '#ba6240', '#962c1c', '#a8543c', '#5e2618', '#3b6434', null],
  ['spruce', '#4b3726', '#2e2016', '#65503a', '#9c7b55', null, '#7b5c3c', '#463220', '#2e5c3a', null],
  ['maple', '#6e4a36', '#45291d', '#8e6650', '#c49a72', null, '#bc8c60', '#6a4a30', '#c44a2a', '#e88a34'],
  ['ash', '#7a7268', '#4f4942', '#9a9389', '#cbbfa6', null, '#c4b597', '#857558', '#6d8a3c', null],
  ['beech', '#8a8478', '#5b564d', '#a8a294', '#d8b98d', null, '#cfa775', '#8c6c44', '#7d9a35', null],
  ['willow', '#5c5440', '#383226', '#7a7058', '#b2a27a', null, '#a8976c', '#665a3c', '#6f9c4a', null],
  ['palm', '#9a7f58', '#6e5634', '#b89d72', '#d4b984', null, '#cdb07a', '#8d7348', '#5f9c32', null],
  ['cedar', '#7a4a32', '#4c2a1b', '#98634a', '#c88a62', '#a65a3a', '#b87a54', '#6c4128', '#3f6c3a', null],
  ['azure', '#3b4d74', '#232e48', '#586c96', '#92aae0', '#5072c0', '#7c96cc', '#3e527c', '#4c84cc', '#98d8ff'],
  ['amber', '#7c5618', '#4c320c', '#a27428', '#e4aa3c', '#cc7c12', '#dca44a', '#8e6420', '#dea02c', '#ffe074'],
  // Additional Hytale Woods
  ['aspen', '#d0cab8', '#8a8474', '#ebe6d8', '#e6d8a6', null, '#dec88a', '#9c864e', '#d6b638', '#f2dc6a'],
  ['banyan', '#523c2c', '#2e2018', '#70543e', '#8e6b4c', '#624028', '#845e3e', '#4c3420', '#386e34', null],
  ['fir', '#3e3026', '#241a14', '#564438', '#8e7458', null, '#745c42', '#443424', '#265238', null],
  ['jungle', '#584a2c', '#362c18', '#74643c', '#a88456', null, '#9c784c', '#5e4628', '#3c8e2c', '#d8a438'],
  ['petrified', '#646268', '#3c3a40', '#84828a', '#9c9aa2', '#706e78', '#888690', '#52505a', '#7c828a', null],
  ['poisoned', '#2e3830', '#18201a', '#445248', '#5a7852', '#3ce06a', '#485e46', '#263424', '#409c44', '#64ff7a', '#52ff72'],
  ['sallow', '#72745e', '#484a3a', '#92947c', '#bab898', null, '#aeb08e', '#6c6e54', '#7a945c', null],
  ['spiral', '#4a365c', '#2a1c38', '#6a5082', '#9c7cc0', '#56b8c4', '#7e629e', '#46325e', '#6c54a8', '#7af0ff', '#62e8ff'],
  ['windwillow', '#547470', '#324846', '#729894', '#a8ccc6', null, '#92bab4', '#52726e', '#68c2a6', '#b8fff0'],
  ['wisteria', '#644a6e', '#3c2a44', '#866894', '#c8a6d6', '#9866b8', '#b894c8', '#6c4e7c', '#a868d8', '#f0c6ff'],
  ['drywood', '#9a8468', '#685842', '#b8a284', '#cbb89c', null, '#bfa888', '#826e52', '#8a8654', null],
  ['bamboo', '#5c9638', '#3a6820', '#84bc54', '#d8d49c', null, '#c8c47e', '#868448', '#62a43c', null],
  // 7 More Hytale & Fantasy Woods (32 wood types total!)
  ['sakura', '#6e4a54', '#442a32', '#946874', '#e8c4cc', '#d48aa0', '#e0b2be', '#9c6878', '#f4a2be', '#ffd8e8'],
  ['bramble', '#483c2e', '#2a2218', '#685844', '#867258', '#5e4c36', '#766048', '#463826', '#4a682e', '#944a42'],
  ['burnt', '#2c282a', '#161416', '#443e42', '#524844', '#c85020', '#3a3436', '#1e1a1c', '#3c3638', '#ff7828', '#ff6820'],
  ['crystalwood', '#5a7896', '#344c68', '#84a8c8', '#b8e4f6', '#5ae8ff', '#9cd2e8', '#54829c', '#74d8f2', '#d2ffff', '#68f2ff'],
  ['darkwood', '#30242e', '#1a121a', '#4a3a48', '#684e5e', '#422c3c', '#543c4c', '#2e1e28', '#2c3c36', '#9864c8'],
  ['elderwood', '#5c5244', '#383026', '#7e7260', '#b8aa90', '#8c7e62', '#a6967a', '#645844', '#4e7844', '#d8c878'],
  ['gumboab', '#8e6c4e', '#5e442e', '#b08c6a', '#d8ba94', '#a87e52', '#cca87e', '#826444', '#7ca03a', '#e8c454'],
  ['pine', '#563c28', '#342214', '#74543a', '#b89468', '#8a623c', '#9e7c50', '#5c4228', '#2a5836', null],
  ['acacia', '#766e64', '#4e4840', '#968e82', '#d2723c', '#a84c22', '#c86836', '#7a3c1c', '#6a8e36', '#d8a83c'],
  ['ancient', '#443a4c', '#261e2e', '#645874', '#9e8eb8', '#60e6e8', '#786894', '#423656', '#4a7a78', '#7cf6ff', '#5eeeff'],
];

for (const w of WOODS) {
  const [n, bk, bd, bl, inner, core, pl, pd, lf, accent, glowVein] = w;
  if (n === 'birch') T(n + '_log', birchBark);
  else if (n === 'bamboo') T(n + '_log', bambooBark);
  else T(n + '_log', p => bark(p, bk, bd, bl, glowVein));
  T(n + '_log_top', p => rings(p, n === 'birch' ? '#eae3d5' : bk, inner, core));
  T(n + '_planks', p => planks(p, pl, pd));
  T(n + '_leaves', p => leaves(p, lf, true, accent));
}
T('redwood_heart', p => rings(p, '#8e2a1c', '#b43e28', '#721a10'));

// Building masonry
T('stone_bricks', p => bricks(p, '#8c8881', '#484540', 16, 8, 20));
T('mossy_stone_bricks', p => { bricks(p, '#8c8881', '#484540', 16, 8, 20); for (let k = 0; k < 150; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; if (Math.sin(x * 0.25 + 1) + Math.cos(y * 0.3) > 0.35) p.px(x, y, [78 + p.r() * 32, 118 + p.r() * 30, 48]); } });
T('cracked_stone_bricks', p => { bricks(p, '#8c8881', '#484540', 16, 8, 20); for (let k = 0; k < 4; k++) { let x = p.r() * 32, y = p.r() * 32; for (let i = 0; i < 14; i++) { p.px(x | 0, y | 0, [46, 44, 41]); x += p.r() * 2 - 0.7; y += p.r() * 2 - 0.7; } } });
T('stone_slab_side', p => TILES.stone_bricks(p));
T('polished_stone', p => { p.noise('#928e87', 10); p.border('#585550'); p.bevel(1, 1, 30, 30, 20, -20); });
T('timber_frame', p => { p.noise('#e6dcc2', 14); p.speckle('#cbbd9e', 50); const b = '#4a3220'; p.rect(0, 0, 32, 4, b, 14); p.rect(0, 28, 32, 4, b, 14); p.rect(0, 0, 4, 32, b, 14); p.rect(28, 0, 4, 32, b, 14); for (let i = 0; i < 26; i++) for (let w = 0; w < 3; w++) p.px(3 + i + w, 3 + i, hexToRgb(b)); });
T('timber_cross', p => { p.noise('#e6dcc2', 14); p.speckle('#cbbd9e', 50); const b = '#4a3220'; p.rect(0, 0, 32, 4, b, 14); p.rect(0, 28, 32, 4, b, 14); p.rect(14, 0, 4, 32, b, 14); p.rect(0, 14, 32, 4, b, 14); });
T('plaster', p => { p.noise('#e6dcc2', 14); p.speckle('#cbbd9e', 70); });
T('thatch', p => { p.noise('#c6a65c', 10); for (let k = 0; k < 220; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; for (let i = 0; i < 4; i++) p.px(x, y + i, [154 + p.r() * 60, 124 + p.r() * 40, 52]); } for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x++) p.px(x, y, [110, 85, 40]); });
T('roof_tiles', p => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const off = (r % 2) * 4; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = (y * 3) - 10 + (p.r() - 0.5) * 14; p.px(c * 8 + x + off, r * 8 + y, [156 + v, 64 + v * 0.5, 44 + v * 0.4]); } for (let x = 0; x < 8; x++) p.px(c * 8 + x + off, r * 8 + 7, [80, 30, 22]); p.px(c * 8 + off, r * 8 + 3, [90, 34, 24]); } });
T('slate_roof', p => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const off = (r % 2) * 4; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = (y * 3) - 10 + (p.r() - 0.5) * 12; p.px(c * 8 + x + off, r * 8 + y, [70 + v, 78 + v, 96 + v]); } for (let x = 0; x < 8; x++) p.px(c * 8 + x + off, r * 8 + 7, [28, 30, 40]); } });
T('glass', p => { p.clear(); p.border('#c6dbe6'); for (let i = 4; i < 12; i++) p.px(i, 16 - i, [242, 252, 255], 210); p.px(22, 6, [242, 252, 255], 160); for (let y = 1; y < 31; y++) for (let x = 1; x < 31; x++) p.px(x, y, [202, 228, 244], 42); });
T('gold_block', p => { p.noise('#ecb82c', 16); p.border('#a87a12'); p.bevel(1, 1, 30, 30, 32, -26); p.speckle('#fff2a6', 24); });
T('iron_block', p => { p.noise('#cdd1d6', 10); p.border('#7a7e84'); p.bevel(1, 1, 30, 30, 28, -24); p.rect(4, 15, 24, 2, '#a3a8ae'); });
T('wool_white', p => { p.noise('#eae6de', 16); for (let k = 0; k < 60; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; p.px(x, y, [255, 252, 245]); p.px(x + 1, y + 1, [200, 196, 188]); } });
T('wool_red', p => { p.noise('#ae322c', 18); p.speckle('#cc463e', 60); p.speckle('#7a201c', 50); });
T('wool_blue', p => { p.noise('#3052a0', 18); p.speckle('#466ac0', 60); p.speckle('#203870', 50); });
T('wool_green', p => { p.noise('#4a7e36', 18); p.speckle('#609646', 60); p.speckle('#335a22', 50); });
T('wool_brown', p => { p.noise('#6e4a2c', 18); p.speckle('#86603a', 60); p.speckle('#4e331e', 50); });
T('hay_top', p => { p.noise('#cca640', 20); for (let i = 0; i < 32; i++) { p.px(i, 15, [110, 70, 30]); p.px(15, i, [110, 70, 30]); } });
T('hay_side', p => { p.noise('#cca640', 10); for (let k = 0; k < 200; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; p.px(x, y, [224, 188, 82]); p.px(x, y + 1, [172, 132, 42]); } for (const y of [7, 24]) for (let x = 0; x < 32; x++) { p.px(x, y, [110, 70, 30]); p.px(x, y + 1, [90, 56, 24]); } });

// Furniture
T('barrel_side', p => { planks(p, '#8c623a', '#4a321c', false); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x += 8) p.px(x, y, [60, 40, 22]); for (const y of [5, 25]) for (let x = 0; x < 32; x++) { p.px(x, y, [64, 66, 72]); p.px(x, y + 1, [116, 118, 126]); } });
T('barrel_top', p => { rings(p, '#4a321c', '#9c6e42'); for (let i = 0; i < 32; i++) { p.px(i, 0, [68, 68, 74]); p.px(i, 31, [68, 68, 74]); p.px(0, i, [68, 68, 74]); p.px(31, i, [68, 68, 74]); } });
T('chest_side', p => { planks(p, '#9e6e3c', '#4e321a', false); p.border('#3a2614'); for (let x = 0; x < 32; x++) { p.px(x, 12, [76, 74, 70]); p.px(x, 13, [126, 122, 114]); } });
T('chest_front', p => { TILES.chest_side(p); p.rect(13, 10, 6, 8, '#e0bc58', 10); p.rect(15, 13, 2, 3, '#2a2418'); });
T('chest_top', p => { planks(p, '#9e6e3c', '#4e321a', false); p.border('#3a2614'); });
T('bookshelf', p => { planks(p, '#7a5634', '#3e2a16', false); const cols = ['#842622', '#264478', '#2f642c', '#825e1e', '#622e72', '#2a5a68']; for (const y0 of [3, 19]) { let x = 2; while (x < 30) { const w = 2 + ((p.r() * 2) | 0), h = 9 + ((p.r() * 3) | 0), c = cols[(p.r() * cols.length) | 0]; p.rect(x, y0 + 11 - h, w, h, c, 16); p.px(x, y0 + 11 - h + 2, [236, 212, 124]); x += w + (p.r() < 0.2 ? 1 : 0); } } });
T('books', p => { p.noise('#722422', 20); p.rect(0, 0, 32, 3, '#ece0c4', 10); p.rect(0, 14, 32, 3, '#ece0c4', 10); p.rect(0, 28, 32, 4, '#ece0c4', 10); p.speckle('#e2b848', 14); });
T('crafting_top', p => { planks(p, '#a7804f', '#5e4428'); p.border('#3e2c18'); for (let i = 2; i < 30; i++) { p.px(i, 11, [70, 50, 30]); p.px(i, 21, [70, 50, 30]); p.px(11, i, [70, 50, 30]); p.px(21, i, [70, 50, 30]); } });
T('crafting_side', p => { planks(p, '#a7804f', '#5e4428'); p.rect(4, 6, 3, 14, '#8e8e94'); p.rect(3, 4, 5, 4, '#6e6e74'); p.rect(20, 8, 8, 3, '#7a5a30'); p.rect(22, 11, 3, 10, '#5e4428'); });
T('furnace_front', p => { cobble(p, '#807c76', '#383634', 8); p.rect(9, 14, 14, 12, '#181414'); for (let x = 10; x < 22; x++) p.px(x, 24, [238, 134, 44]); p.rect(9, 12, 14, 2, '#5a5752'); });
T('furnace_side', p => cobble(p, '#807c76', '#383634', 8));
T('lantern', p => { p.noise('#3a3632', 10); p.rect(3, 3, 26, 26, '#ffd46e', 28); p.rect(8, 8, 16, 16, '#fff4b8', 16); for (let i = 0; i < 32; i += 10) p.rect(i, 0, 2, 32, '#2a2622'); p.rect(0, 0, 32, 3, '#2a2622'); p.rect(0, 29, 32, 3, '#2a2622'); });
T('torch', p => { p.noise('#6b4a2a', 16); p.rect(0, 0, 32, 11, '#ffd460', 36); p.rect(9, 0, 14, 6, '#fff6bc', 20); });
T('campfire', p => { bark(p, '#4a3624', '#2a1d12', '#634a32'); p.speckle('#ff8e2a', 34, 2); p.speckle('#ffe068', 24); });
T('cactus_side', p => { p.noise('#4f8e3a', 18); for (let x = 3; x < 32; x += 7) for (let y = 0; y < 32; y++) p.px(x, y, [58, 112, 48]); for (let k = 0; k < 24; k++) p.px((p.r() * 32) | 0, (p.r() * 32) | 0, [232, 226, 192]); p.border('#2f5a24'); });
T('cactus_top', p => { p.noise('#5e9e44', 14); p.border('#2f5a24'); p.rect(12, 12, 8, 8, '#6eac50'); });
T('fence', p => planks(p, '#8a6a46', '#4e3a22', false));

// Plants
T('tall_grass', p => cross(p, '#5d963a', 'grass'));
T('flower_red', p => cross(p, '#c8322c', 'flower'));
T('flower_yellow', p => cross(p, '#ecc63c', 'flower'));
T('flower_blue', p => cross(p, '#4e72e2', 'flower'));
T('flower_white', p => cross(p, '#f4f1e8', 'flower'));
T('dead_bush', p => cross(p, '#8c6c3c', 'dead'));
T('mushroom_red', p => cross(p, '#b8332a', 'mushroom'));
T('mushroom_brown', p => cross(p, '#8a6440', 'mushroom'));
T('fern', p => cross(p, '#3f7e34', 'fern'));
T('wheat', p => cross(p, '#dab852', 'wheat'));
T('sugar_cane', p => cross(p, '#86ba5a', 'cane'));
T('snow_grass', p => cross(p, '#9cb48e', 'grass'));

// Extra building palette
const WOOLS = [['yellow', '#dcb42c'], ['orange', '#d4722a'], ['purple', '#723e9a'], ['black', '#2a262a'], ['gray', '#6a6a6e'], ['cyan', '#2a9294'], ['pink', '#dc8ca4'], ['lime', '#7cbc3c']];
for (const [n, c] of WOOLS) T('wool_' + n, p => { p.noise(c, 18); p.speckle(c, 60); for (let k = 0; k < 50; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; p.px(x, y, p.shade(hexToRgb(c), 24)); p.px(x + 1, y + 1, p.shade(hexToRgb(c), -24)); } });
const GLASSES = [['red', [208, 52, 52]], ['blue', [52, 86, 218]], ['green', [62, 168, 76]], ['yellow', [236, 206, 62]], ['purple', [148, 66, 206]]];
for (const [n, c] of GLASSES) T('glass_' + n, p => { p.clear(); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) p.px(x, y, c, 114); p.border('#2a2a2e', 6); for (let i = 1; i < 31; i++) { p.px(i, 15, [40, 40, 46]); p.px(15, i, [40, 40, 46]); } for (let i = 4; i < 10; i++) p.px(i, 13 - i, [255, 255, 255], 185); });
const TERRA = [['terracotta', '#9c5c40'], ['terracotta_white', '#ccb8a2'], ['terracotta_red', '#8e3c2c'], ['terracotta_yellow', '#bc8e3c'], ['terracotta_blue', '#4c5e80'], ['terracotta_green', '#5c6e3c']];
for (const [n, c] of TERRA) T(n, p => { p.noise(c, 12); p.speckle(c, 32); });
T('clay_bricks', p => bricks(p, '#9e4c38', '#ccbca4', 8, 8, 30));
T('mud_bricks', p => bricks(p, '#8c6c4c', '#5a4430', 16, 8, 18));
T('slate_bricks', p => bricks(p, '#4c4f58', '#24262c', 16, 8, 18));
T('cobbled_slate', p => cobble(p, '#50525a', '#202228', 11));
T('granite_bricks', p => bricks(p, '#9e6f5c', '#5e3f33', 16, 8, 20));
T('marble_bricks', p => bricks(p, '#ece8e0', '#b8b2a8', 16, 8, 10));
T('marble_pillar', p => { p.noise('#ece8e0', 8); for (let x = 3; x < 32; x += 6) for (let y = 0; y < 32; y++) p.px(x, y, [192, 188, 180]); p.rect(0, 0, 32, 3, '#d2cdc2'); p.rect(0, 29, 32, 3, '#d2cdc2'); });
T('mossy_slate', p => { cobble(p, '#50525a', '#202228', 11); for (let k = 0; k < 120; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; if (Math.sin(x * 0.3) + Math.cos(y * 0.25) > 0.3) p.px(x, y, [70, 110, 48]); } });
T('copper_block', p => { p.noise('#cc7e4c', 14); p.border('#8a4a2a'); p.bevel(1, 1, 30, 30, 26, -22); p.speckle('#5cb292', 16); });
T('silver_block', p => { p.noise('#e4eaf0', 8); p.border('#8a9098'); p.bevel(1, 1, 30, 30, 24, -22); });
T('ruby_block', p => crystalTex(p, '#b81a3c', '#ff94aa', '#600a1c'));
T('sapphire_block', p => crystalTex(p, '#2c54d4', '#a4c4ff', '#102260'));
T('emerald_block', p => crystalTex(p, '#20b260', '#a0ffc8', '#0a5e2c'));

function bannerTex(bg, emblem) {
  return p => {
    p.noise(bg, 12);
    p.rect(0, 0, 32, 3, '#4a3220');
    for (let y = 8; y < 24; y++) { const w = 12 - Math.abs(y - 16); p.rect(16 - w / 2, y, w, 1, emblem); }
  };
}
T('banner_red', bannerTex('#a8302a', '#e8c060'));
T('banner_blue', bannerTex('#2f4f9a', '#e8e4dc'));
T('banner_gold', bannerTex('#c89824', '#fff4c8'));
T('banner_purple', bannerTex('#5e2d8a', '#78f2ff'));
T('banner_emerald', bannerTex('#247a44', '#f0d26a'));

// Crack stages (0..9)
for (let s = 0; s < 10; s++) T('crack_' + s, p => {
  p.clear(); const r = mulberry32(99);
  const lines = 2 + s * 2;
  for (let k = 0; k < lines; k++) {
    let x = 16 + (r() - 0.5) * 8, y = 16 + (r() - 0.5) * 8; const ang = r() * Math.PI * 2;
    const len = 4 + s * 1.65 + r() * 4;
    for (let i = 0; i < len; i++) { p.px(x | 0, y | 0, [10, 10, 14], 228); x += Math.cos(ang + Math.sin(i) * 0.5); y += Math.sin(ang + Math.sin(i) * 0.5); }
  }
});

// SURGE v2.0 Additional High-Craft 32x32 Medieval, Architectural & Mystical Base Tiles
T('diamond_ore', oreTile('#4cf2ff', 2.0, 5, true));
T('diamond_block', p => crystalTex(p, '#48e4f6', '#d8ffff', '#1a8ca8'));
T('healing_herb', p => cross(p, '#4ee882', 'flower', '#ffe878'));
T('mine_rail', p => { p.noise('#6e4e2e', 14); for (const x of [4, 24]) p.rect(x, 0, 4, 32, '#a8b0bc', 12); for (let y = 3; y < 32; y += 8) p.rect(2, y, 28, 3, '#5c3c20', 10); });
T('trapdoor_wood', p => { planks(p, '#c8c4bc', '#88847c'); p.border('#66625c', 8); p.rect(6, 6, 8, 8, '#7a766e'); p.rect(18, 6, 8, 8, '#7a766e'); p.rect(6, 18, 8, 8, '#7a766e'); p.rect(18, 18, 8, 8, '#7a766e'); });
T('mithril_ore', oreTile('#74e0ff', 2.0, 6, true));
T('moonstone_ore', oreTile('#c8d8ff', 2.1, 6, true));
T('sunstone_ore', oreTile('#ffba42', 2.1, 6, true));
T('voidstone_ore', oreTile('#9842ff', 1.9, 5, true));
T('door_wood', p => { planks(p, '#9c7246', '#4a321a', false); p.border('#342010', 8); for (const y of [7, 23]) p.rect(2, y, 28, 3, '#44464e', 8); p.rect(23, 14, 4, 4, '#e6be4c', 8); });
T('door_iron', p => { p.noise('#b8bec8', 14); p.border('#4e545e', 8); p.bevel(2, 2, 28, 28, 22, -22); for (let y = 5; y < 14; y += 3) p.rect(6, y, 20, 2, '#2a2e36'); p.rect(23, 15, 4, 4, '#626872'); });
T('door_arcane', p => { p.noise('#3a2e5c', 16); p.border('#d8b858', 8); p.runeGlyph('#42c8e8', '#98ffff'); p.rect(23, 14, 4, 4, '#78f8ff'); });
T('bed_top', p => { p.noise('#d8d4cc', 14); p.rect(0, 0, 32, 10, '#f4f0e8', 8); p.bevel(2, 2, 28, 7, 14, -14); p.rect(0, 10, 32, 22, '#c8c4bc', 16); p.rect(0, 10, 32, 2, '#f0d278'); });
T('waystone_tex', p => { bricks(p, '#54586a', '#262a38', 16, 8, 16); p.border('#8ce8f8', 8); p.runeGlyph('#48e0ff', '#d4ffff'); });
T('grimoire_tex', p => { p.noise('#5c2e28', 16); p.rect(4, 4, 24, 24, '#f0e2c0', 10); p.rect(15, 4, 2, 24, '#8a6c44'); p.runeGlyph('#6c42d8', '#48e0f0'); });
T('throne_tex', p => { p.noise('#9c2c34', 18); p.border('#e8c048', 10); p.bevel(2, 2, 28, 28, 22, -22); p.rect(13, 6, 6, 20, '#f0cc58', 12); });

// Neutral-white crisp 32x32 architectural base tiles for 1,000+ tinted medieval/mystical blocks
T('stone_base', p => { p.noise('#e2e2e2', 20); p.speckle('#ffffff', 42); p.speckle('#b4b4b4', 42); });
T('bricks_base', p => bricks(p, '#e4e4e4', '#949494', 16, 8, 18));
T('polished_base', p => { p.noise('#eaeaea', 10); p.border('#aaaaaa'); p.bevel(1, 1, 30, 30, 18, -18); });
T('chiseled_base', p => { p.noise('#e4e4e4', 12); p.border('#9a9a9a'); p.bevel(2, 2, 28, 28, 16, -16); p.bevel(7, 7, 18, 18, -18, 18); p.rect(12, 12, 8, 8, '#ffffff', 12); });
T('cracked_base', p => { bricks(p, '#e2e2e2', '#909090', 16, 8, 18); for (let k = 0; k < 5; k++) { let x = p.r() * 32, y = p.r() * 32; for (let i = 0; i < 14; i++) { p.px(x | 0, y | 0, [96, 96, 96]); x += p.r() * 2 - 0.7; y += p.r() * 2 - 0.7; } } });
T('mossy_base', p => { bricks(p, '#e0e0e0', '#909090', 16, 8, 18); for (let k = 0; k < 120; k++) { const x = (p.r() * 32) | 0, y = (p.r() * 32) | 0; if (Math.sin(x * 0.28 + 1) + Math.cos(y * 0.3) > 0.35) p.px(x, y, [138, 188, 108]); } });
T('pillar_base', p => { p.noise('#eaeaea', 10); for (let x = 3; x < 32; x += 6) for (let y = 0; y < 32; y++) p.px(x, y, [186, 186, 186]); p.rect(0, 0, 32, 3, '#c8c8c8'); p.rect(0, 29, 32, 3, '#c8c8c8'); });
T('cobble_base', p => cobble(p, '#dfdfdf', '#8e8e8e', 11, 28));
T('rune_base', p => { bricks(p, '#d4d4d8', '#84848c', 16, 8, 14); p.border('#a4a4ac', 8); p.runeGlyph('#d8d8d8', '#ffffff'); });
T('stained_base', p => { p.clear(); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) p.px(x, y, [242, 242, 246], 118); p.border('#7a7a82', 6); for (let i = 1; i < 31; i++) { p.px(i, 15, [110, 110, 118]); p.px(15, i, [110, 110, 118]); } for (let i = 4; i < 11; i++) p.px(i, 14 - i, [255, 255, 255], 200); });
T('shingle_base', p => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const off = (r % 2) * 4; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = (y * 3) - 10 + (p.r() - 0.5) * 14; p.px(c * 8 + x + off, r * 8 + y, [224 + v, 224 + v, 224 + v]); } for (let x = 0; x < 8; x++) p.px(c * 8 + x + off, r * 8 + 7, [142, 142, 142]); } });
T('tapestry_base', p => { p.noise('#e6e6e6', 14); p.border('#ffffff', 8); p.bevel(3, 3, 26, 26, 18, -18); for (let y = 8; y < 24; y++) { const w = 12 - Math.abs(y - 16); p.rect(16 - w / 2, y, w, 1, '#ffffff'); } });
T('crystal_base', p => crystalTex(p, '#d8d8dc', '#ffffff', '#94949c'));
T('lantern_base', p => { p.noise('#9c9ca4', 10); p.rect(3, 3, 26, 26, '#e6e6e6', 20); p.rect(8, 8, 16, 16, '#ffffff', 10); for (let i = 0; i < 32; i += 10) p.rect(i, 0, 2, 32, '#5e5e66'); p.rect(0, 0, 32, 3, '#5e5e66'); p.rect(0, 29, 32, 3, '#5e5e66'); });
T('planks_base', p => planks(p, '#e6e6e6', '#a4a4a4'));
T('glazed_base', p => { p.noise('#e8e8e8', 10); p.border('#b0b0b0'); for (let i = 0; i < 16; i++) { p.px(i, i, [255, 255, 255]); p.px(31 - i, i, [255, 255, 255]); p.px(i, 31 - i, [196, 196, 196]); p.px(31 - i, 31 - i, [196, 196, 196]); } p.bevel(4, 4, 24, 24, 18, -18); });
T('flagstone_base', p => { cobble(p, '#e4e4e4', '#8e8e8e', 7, 22); p.bevel(1, 1, 30, 30, 12, -12); });
T('ornate_base', p => { bricks(p, '#e2e2e2', '#909090', 16, 8, 14); p.border('#ffffff', 8); p.bevel(3, 3, 26, 26, 20, -20); p.rect(12, 12, 8, 8, '#ffffff', 10); });
T('crate_base', p => { planks(p, '#e4e4e4', '#a0a0a0'); p.border('#828282', 8); for (let i = 3; i < 29; i++) { p.px(i, i, [140, 140, 140]); p.px(i, 31 - i, [140, 140, 140]); } });
T('mosaic_base', p => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const chk = (((x >> 2) + (y >> 2)) & 1) ? 240 : 186; const edge = (x % 4 === 0 || y % 4 === 0) ? -32 : 0; p.px(x, y, [chk + edge, chk + edge, chk + edge]); } });
T('timber_base', p => { p.noise('#ececec', 10); p.rect(0, 0, 32, 4, '#8c8c8c', 10); p.rect(0, 28, 32, 4, '#8c8c8c', 10); p.rect(0, 0, 4, 32, '#8c8c8c', 10); p.rect(28, 0, 4, 32, '#8c8c8c', 10); for (let i = 0; i < 26; i++) for (let w = 0; w < 3; w++) p.px(3 + i + w, 3 + i, [142, 142, 142]); });

// ---------- Blocks ----------
export const B = {}; // name -> id
export const BLOCKS = []; // id -> def
function def(name, o) {
  if (B[name] !== undefined) return B[name];
  const id = BLOCKS.length;
  const d = Object.assign({
    id, name,
    label: o.label || name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    cat: o.cat || 'stone',
    solid: true, opaque: true, hardness: 1, tool: null, tier: 0,
    shape: 'cube', light: 0, magic: false, drop: undefined,
    transparent: false, liquid: false, cutout: false,
    tint: null,
  }, o);
  if (d.shape !== 'cube') d.opaque = false;
  if (d.shape === 'cross') { d.solid = false; d.cutout = true; }
  if (d.transparent || d.cutout || d.liquid) d.opaque = false;
  const t = o.tex; d.tex = typeof t === 'string' ? [t, t, t] : t; // [top, side, bottom]
  if (d.front === undefined) d.front = null;
  if (d.tint) {
    const rgb = hexToRgb(d.tint);
    d.tintRGB = [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255];
  } else {
    d.tintRGB = [1, 1, 1];
  }
  BLOCKS.push(d); B[name] = id; return id;
}

def('air', { tex: 'stone', solid: false, opaque: false, cat: 'hidden' });
def('grass', { tex: ['grass_top', 'grass_side', 'dirt'], hardness: 0.6, tool: 'shovel', drop: 'dirt', cat: 'nature' });
def('dirt', { tex: 'dirt', hardness: 0.5, tool: 'shovel', cat: 'nature' });
def('stone', { tex: 'stone', hardness: 1.5, tool: 'pick', tier: 1, drop: 'cobble', cat: 'stone' });
def('cobble', { tex: 'cobble', hardness: 2, tool: 'pick', tier: 1, label: 'Cobblestone', cat: 'stone' });
def('mossy_cobble', { tex: 'mossy_cobble', hardness: 2, tool: 'pick', tier: 1, label: 'Mossy Cobblestone', cat: 'stone' });
def('bedrock', { tex: 'bedrock', hardness: -1, cat: 'stone' });
def('sand', { tex: 'sand', hardness: 0.5, tool: 'shovel', cat: 'nature' });
def('red_sand', { tex: 'red_sand', hardness: 0.5, tool: 'shovel', cat: 'nature' });
def('sandstone', { tex: 'sandstone', hardness: 0.8, tool: 'pick', tier: 1, cat: 'stone' });
def('sandstone_bricks', { tex: 'sandstone_bricks', hardness: 0.8, tool: 'pick', tier: 1, cat: 'stone' });
def('chiseled_sandstone', { tex: 'chiseled_sandstone', hardness: 0.8, tool: 'pick', tier: 1, cat: 'stone' });
def('gravel', { tex: 'gravel', hardness: 0.6, tool: 'shovel', cat: 'nature' });
def('clay', { tex: 'clay', hardness: 0.6, tool: 'shovel', cat: 'nature' });
def('snow_block', { tex: 'snow', hardness: 0.3, tool: 'shovel', label: 'Snow', cat: 'nature' });
def('snowy_grass', { tex: ['snow', 'snow_side', 'dirt'], hardness: 0.6, tool: 'shovel', drop: 'dirt', cat: 'nature' });
def('ice', { tex: 'ice', hardness: 0.5, tool: 'pick', transparent: true, cat: 'nature' });
def('packed_ice', { tex: 'packed_ice', hardness: 0.6, tool: 'pick', cat: 'nature' });
def('blue_ice', { tex: 'blue_ice', hardness: 0.9, tool: 'pick', cat: 'nature' });
def('ice_bricks', { tex: 'ice_bricks', hardness: 1, tool: 'pick', cat: 'stone' });
def('water', { tex: 'water', solid: false, liquid: true, hardness: -1, transparent: true, cat: 'nature' });
def('lava', { tex: 'lava', solid: false, liquid: true, hardness: -1, light: 14, magic: true, cat: 'nature' });
def('obsidian', { tex: 'obsidian', hardness: 12, tool: 'pick', tier: 3, cat: 'stone' });
def('obsidian_bricks', { tex: 'obsidian_bricks', hardness: 10, tool: 'pick', tier: 3, cat: 'stone' });
def('gilded_obsidian', { tex: 'gilded_obsidian', hardness: 10, tool: 'pick', tier: 3, cat: 'mystical' });
def('podzol', { tex: ['podzol', 'podzol_side', 'dirt'], hardness: 0.5, tool: 'shovel', drop: 'dirt', cat: 'nature' });
def('dark_grass', { tex: ['dark_grass_top', 'dark_grass_side', 'dirt'], hardness: 0.6, tool: 'shovel', drop: 'dirt', label: 'Shadow Grass', cat: 'nature' });
def('tundra_grass', { tex: ['tundra_top', 'tundra_side', 'dirt'], hardness: 0.6, tool: 'shovel', drop: 'dirt', cat: 'nature' });
def('granite', { tex: 'granite', hardness: 1.5, tool: 'pick', tier: 1, cat: 'stone' });
def('slate', { tex: 'slate', hardness: 1.8, tool: 'pick', tier: 1, cat: 'stone' });
def('marble', { tex: 'marble', hardness: 1.5, tool: 'pick', tier: 1, cat: 'stone' });
def('moss_block', { tex: 'moss', hardness: 0.3, tool: 'shovel', cat: 'nature' });
def('enchanted_moss', { tex: 'enchanted_moss', hardness: 0.3, tool: 'shovel', light: 6, magic: true, cat: 'mystical' });

// Ores
def('coal_ore', { tex: 'coal_ore', hardness: 3, tool: 'pick', tier: 1, drop: 'coal', xp: 1, cat: 'ores' });
def('copper_ore', { tex: 'copper_ore', hardness: 3, tool: 'pick', tier: 2, drop: 'raw_copper', xp: 1, cat: 'ores' });
def('iron_ore', { tex: 'iron_ore', hardness: 3, tool: 'pick', tier: 2, drop: 'raw_iron', xp: 1, cat: 'ores' });
def('silver_ore', { tex: 'silver_ore', hardness: 3, tool: 'pick', tier: 2, drop: 'raw_silver', xp: 2, cat: 'ores' });
def('gold_ore', { tex: 'gold_ore', hardness: 3, tool: 'pick', tier: 3, drop: 'raw_gold', xp: 2, cat: 'ores' });
def('ruby_ore', { tex: 'ruby_ore', hardness: 3.5, tool: 'pick', tier: 3, drop: 'ruby', xp: 4, cat: 'ores' });
def('sapphire_ore', { tex: 'sapphire_ore', hardness: 3.5, tool: 'pick', tier: 3, drop: 'sapphire', xp: 4, cat: 'ores' });
def('emerald_ore', { tex: 'emerald_ore', hardness: 3.5, tool: 'pick', tier: 3, drop: 'emerald', xp: 5, cat: 'ores' });
def('adamant_ore', { tex: 'adamant_ore', hardness: 4, tool: 'pick', tier: 3, drop: 'adamant', xp: 7, light: 6, magic: true, cat: 'ores' });
def('ice_crystal_ore', { tex: 'ice_crystal_ore', hardness: 2, tool: 'pick', tier: 1, drop: 'ice_crystal', xp: 2, light: 7, magic: true, cat: 'ores' });

// Mystical & Magical Blocks
def('rune_stone', { tex: 'rune_stone', hardness: 2, tool: 'pick', tier: 1, light: 12, magic: true, label: 'Arcane Rune Stone', cat: 'mystical' });
def('rune_pillar', { tex: ['polished_stone', 'rune_pillar', 'polished_stone'], hardness: 2, tool: 'pick', tier: 1, light: 10, magic: true, label: 'Runic Pillar', cat: 'mystical' });
def('amethyst_block', { tex: 'amethyst_block', hardness: 2, tool: 'pick', tier: 1, light: 9, magic: true, label: 'Amethyst Block', cat: 'mystical' });
def('amethyst_crystal', { tex: 'amethyst_crystal', shape: 'crystal', hardness: 1, light: 12, magic: true, solid: false, label: 'Amethyst Crystal', cat: 'mystical' });
def('starlight_crystal', { tex: 'starlight_crystal', shape: 'crystal', hardness: 1, light: 15, magic: true, solid: false, label: 'Starlight Crystal', cat: 'mystical' });
def('frost_crystal', { tex: 'frost_crystal', shape: 'crystal', hardness: 1, light: 11, magic: true, solid: false, label: 'Frost Crystal', cat: 'mystical' });
def('ember_crystal', { tex: 'ember_crystal', shape: 'crystal', hardness: 1, light: 14, magic: true, solid: false, label: 'Ember Crystal', cat: 'mystical' });
def('arcane_lantern', { tex: 'arcane_lantern', shape: 'lantern', hardness: 0.5, light: 15, magic: true, solid: false, label: 'Arcane Lantern', cat: 'lights' });
def('spell_altar', { tex: 'spell_altar', shape: 'altar', hardness: 2.5, tool: 'pick', light: 11, magic: true, station: 'bench', label: 'Arcane Spell Altar', cat: 'mystical' });
def('cauldron', { tex: ['cauldron_top', 'cauldron_side', 'cauldron_side'], shape: 'cauldron', hardness: 2, tool: 'pick', light: 7, magic: true, label: 'Alchemist Cauldron', cat: 'mystical' });
def('brazier', { tex: 'brazier', shape: 'brazier', hardness: 2, tool: 'pick', light: 14, magic: true, station: 'fire', label: 'Stone Brazier', cat: 'lights' });
def('arcane_glass', { tex: 'arcane_glass', hardness: 0.4, transparent: true, light: 8, magic: true, label: 'Arcane Stained Glass', cat: 'mystical' });
def('glow_mushroom', { tex: 'glow_mushroom', shape: 'cross', hardness: 0, light: 9, magic: true, label: 'Fairy Glowshroom', cat: 'mystical' });
def('moonflower', { tex: 'moonflower', shape: 'cross', hardness: 0, light: 8, magic: true, label: 'Moonflower', cat: 'mystical' });

// Woods (all 25 Hytale + requested wood types)
for (const w of WOODS) {
  const n = w[0];
  def(n + '_log', { tex: [n + '_log_top', n + '_log', n + '_log_top'], hardness: 2, tool: 'axe', fuel: true, cat: 'woods' });
  def(n + '_planks', { tex: n + '_planks', hardness: 2, tool: 'axe', fuel: true, cat: 'woods' });
  def(n + '_leaves', { tex: n + '_leaves', hardness: 0.2, tool: 'shears', cutout: true, drop: n === 'oak' ? 'apple?' : 'stick?', cat: 'nature' });
}
def('redwood_heart', { tex: 'redwood_heart', hardness: 2.5, tool: 'axe', label: 'Redwood Heartwood', fuel: true, cat: 'woods' });
for (const n of ['oak', 'timber', 'redwood', 'spruce', 'birch', 'wisteria', 'azure']) {
  def(n + '_slab', { tex: n + '_planks', hardness: 2, tool: 'axe', shape: 'slab', cat: 'woods' });
}
for (const n of ['timber', 'redwood']) {
  def(n + '_vslab', { tex: n + '_planks', hardness: 2, tool: 'axe', shape: 'vslab', label: n[0].toUpperCase() + n.slice(1) + ' Vertical Slab', cat: 'woods' });
}
for (const n of ['oak', 'timber', 'redwood']) {
  def(n + '_stairs', { tex: n + '_planks', hardness: 2, tool: 'axe', shape: 'stairs', cat: 'woods' });
}

// Building
def('stone_bricks', { tex: 'stone_bricks', hardness: 1.5, tool: 'pick', tier: 1, cat: 'stone' });
def('mossy_stone_bricks', { tex: 'mossy_stone_bricks', hardness: 1.5, tool: 'pick', tier: 1, cat: 'stone' });
def('cracked_stone_bricks', { tex: 'cracked_stone_bricks', hardness: 1.5, tool: 'pick', tier: 1, cat: 'stone' });
def('stone_slab', { tex: ['polished_stone', 'stone_bricks', 'polished_stone'], hardness: 1.5, tool: 'pick', tier: 1, shape: 'slab', cat: 'stone' });
def('stone_vslab', { tex: ['polished_stone', 'stone_bricks', 'polished_stone'], hardness: 1.5, tool: 'pick', tier: 1, shape: 'vslab', label: 'Vertical Stone Slab', cat: 'stone' });
def('stone_stairs', { tex: ['polished_stone', 'stone_bricks', 'polished_stone'], hardness: 1.5, tool: 'pick', tier: 1, shape: 'stairs', cat: 'stone' });
def('ice_stairs', { tex: 'ice_bricks', hardness: 1, tool: 'pick', shape: 'stairs', cat: 'stone' });
def('sandstone_stairs', { tex: 'sandstone_bricks', hardness: 0.8, tool: 'pick', tier: 1, shape: 'stairs', cat: 'stone' });
def('marble_vslab', { tex: 'marble_bricks', hardness: 1.5, tool: 'pick', tier: 1, shape: 'vslab', label: 'Vertical Marble Slab', cat: 'stone' });
def('ice_vslab', { tex: 'ice_bricks', hardness: 1, tool: 'pick', shape: 'vslab', label: 'Vertical Ice Slab', cat: 'stone' });
def('cobble_slab', { tex: 'cobble', hardness: 2, tool: 'pick', tier: 1, shape: 'slab', label: 'Cobblestone Slab', cat: 'stone' });
def('polished_stone', { tex: 'polished_stone', hardness: 1.5, tool: 'pick', tier: 1, cat: 'stone' });
def('timber_frame', { tex: ['timber_planks', 'timber_frame', 'timber_planks'], hardness: 1.5, tool: 'axe', cat: 'woods' });
def('timber_cross', { tex: ['timber_planks', 'timber_cross', 'timber_planks'], hardness: 1.5, tool: 'axe', label: 'Timber Cross Frame', cat: 'woods' });
def('plaster', { tex: 'plaster', hardness: 1, tool: 'pick', cat: 'stone' });
def('thatch', { tex: 'thatch', hardness: 0.5, tool: 'axe', cat: 'decor' });
def('roof_tiles', { tex: 'roof_tiles', hardness: 1.5, tool: 'pick', label: 'Clay Roof Tiles', cat: 'stone' });
def('slate_roof', { tex: 'slate_roof', hardness: 1.5, tool: 'pick', label: 'Slate Roof', cat: 'stone' });
def('glass', { tex: 'glass', hardness: 0.3, transparent: true, drop: null, cat: 'decor' });
def('gold_block', { tex: 'gold_block', hardness: 3, tool: 'pick', tier: 2, cat: 'ores' });
def('iron_block', { tex: 'iron_block', hardness: 3, tool: 'pick', tier: 2, cat: 'ores' });
def('wool_white', { tex: 'wool_white', hardness: 0.8, label: 'White Wool', cat: 'decor' });
def('wool_red', { tex: 'wool_red', hardness: 0.8, label: 'Red Wool', cat: 'decor' });
def('wool_blue', { tex: 'wool_blue', hardness: 0.8, label: 'Blue Wool', cat: 'decor' });
def('wool_green', { tex: 'wool_green', hardness: 0.8, label: 'Green Wool', cat: 'decor' });
def('wool_brown', { tex: 'wool_brown', hardness: 0.8, label: 'Brown Wool', cat: 'decor' });
for (const [n] of WOOLS) def('wool_' + n, { tex: 'wool_' + n, hardness: 0.8, label: n[0].toUpperCase() + n.slice(1) + ' Wool', cat: 'decor' });
for (const [n] of GLASSES) def('glass_' + n, { tex: 'glass_' + n, hardness: 0.3, transparent: true, drop: null, label: n[0].toUpperCase() + n.slice(1) + ' Stained Glass', cat: 'decor' });
for (const [n] of TERRA) def(n, { tex: n, hardness: 1.25, tool: 'pick', tier: 1, cat: 'stone' });
for (const n of ['clay_bricks', 'mud_bricks', 'slate_bricks', 'cobbled_slate', 'granite_bricks', 'marble_bricks', 'mossy_slate']) def(n, { tex: n, hardness: 1.8, tool: 'pick', tier: 1, cat: 'stone' });
def('marble_pillar', { tex: ['marble', 'marble_pillar', 'marble'], hardness: 1.8, tool: 'pick', tier: 1, cat: 'stone' });
for (const n of ['copper_block', 'silver_block', 'ruby_block', 'sapphire_block', 'emerald_block']) def(n, { tex: n, hardness: 3, tool: 'pick', tier: 2, cat: 'ores' });
def('banner_red', { tex: ['wool_red', 'banner_red', 'wool_red'], hardness: 0.5, shape: 'vslab', label: 'Red Banner', cat: 'decor' });
def('banner_blue', { tex: ['wool_blue', 'banner_blue', 'wool_blue'], hardness: 0.5, shape: 'vslab', label: 'Blue Banner', cat: 'decor' });
def('banner_gold', { tex: ['gold_block', 'banner_gold', 'gold_block'], hardness: 0.5, shape: 'vslab', label: 'Gold Royal Banner', cat: 'decor' });
def('banner_purple', { tex: ['wool_purple', 'banner_purple', 'wool_purple'], hardness: 0.5, shape: 'vslab', label: 'Arcane Banner', cat: 'mystical' });
def('banner_emerald', { tex: ['wool_green', 'banner_emerald', 'wool_green'], hardness: 0.5, shape: 'vslab', label: 'Emerald Banner', cat: 'decor' });
def('red_carpet', { tex: 'wool_red', hardness: 0.1, shape: 'carpet', solid: false, cat: 'decor' });
def('hay_bale', { tex: ['hay_top', 'hay_side', 'hay_top'], hardness: 0.5, cat: 'decor' });

// Furniture
def('barrel', { tex: ['barrel_top', 'barrel_side', 'barrel_top'], shape: 'barrel', hardness: 2, tool: 'axe', container: 9, cat: 'furniture' });
def('chest', { tex: ['chest_top', 'chest_side', 'chest_top'], front: 'chest_front', shape: 'chest', hardness: 2, tool: 'axe', container: 18, cat: 'furniture' });
def('bookshelf', { tex: ['oak_planks', 'bookshelf', 'oak_planks'], hardness: 1.5, tool: 'axe', drop: 'book', cat: 'furniture' });
def('books', { tex: 'books', shape: 'books', hardness: 0.2, solid: false, label: 'Stack of Books', drop: 'book', cat: 'furniture' });
def('open_grimoire', { tex: 'grimoire_tex', shape: 'grimoire', hardness: 0.8, light: 9, magic: true, label: 'Arcane Grimoire Lectern', cat: 'mystical' });
def('chair', { tex: 'oak_planks', shape: 'chair', hardness: 1, tool: 'axe', sit: true, cat: 'furniture' });
def('royal_throne', { tex: 'throne_tex', shape: 'throne', hardness: 2, tool: 'axe', sit: true, label: 'Royal Throne', cat: 'furniture' });
def('table', { tex: 'timber_planks', shape: 'table', hardness: 1, tool: 'axe', cat: 'furniture' });
def('oak_bed', { tex: ['bed_top', 'oak_planks', 'oak_planks'], shape: 'bed', hardness: 1, tool: 'axe', bed: true, label: 'Adventurer Bed', cat: 'furniture' });
def('royal_bed', { tex: ['bed_top', 'timber_planks', 'timber_planks'], shape: 'bed', hardness: 1, tool: 'axe', bed: true, tint: '#c8424c', label: 'Royal Crimson Bed', cat: 'furniture' });
def('oak_door', { tex: 'door_wood', shape: 'door', hardness: 1.5, tool: 'axe', doorPair: 'oak_door_open', label: 'Medieval Oak Door', cat: 'furniture' });
def('oak_door_open', { tex: 'door_wood', shape: 'door_open', solid: false, hardness: 1.5, tool: 'axe', doorPair: 'oak_door', drop: 'oak_door', cat: 'hidden' });
def('iron_door', { tex: 'door_iron', shape: 'door', hardness: 3, tool: 'pick', doorPair: 'iron_door_open', label: 'Castle Iron Door', cat: 'furniture' });
def('iron_door_open', { tex: 'door_iron', shape: 'door_open', solid: false, hardness: 3, tool: 'pick', doorPair: 'iron_door', drop: 'iron_door', cat: 'hidden' });
def('arcane_door', { tex: 'door_arcane', shape: 'door', hardness: 2.5, tool: 'pick', light: 10, magic: true, doorPair: 'arcane_door_open', label: 'Arcane Sanctum Door', cat: 'mystical' });
def('arcane_door_open', { tex: 'door_arcane', shape: 'door_open', solid: false, hardness: 2.5, tool: 'pick', light: 10, magic: true, doorPair: 'arcane_door', drop: 'arcane_door', cat: 'hidden' });
def('waystone', { tex: 'waystone_tex', shape: 'waystone', hardness: 3, tool: 'pick', light: 14, magic: true, waystone: true, label: 'Arcane Waystone', cat: 'mystical' });
def('crafting_bench', { tex: ['crafting_top', 'crafting_side', 'oak_planks'], hardness: 2, tool: 'axe', station: 'bench', cat: 'furniture' });
def('furnace', { tex: ['furnace_side', 'furnace_side', 'furnace_side'], front: 'furnace_front', hardness: 3, tool: 'pick', tier: 1, station: 'furnace', cat: 'furniture' });
def('lantern', { tex: 'lantern', shape: 'lantern', hardness: 0.5, light: 15, solid: false, cat: 'lights' });
def('torch', { tex: 'torch', shape: 'torch', hardness: 0.1, light: 13, solid: false, cat: 'lights' });
def('campfire', { tex: 'campfire', shape: 'campfire', hardness: 1, light: 14, solid: false, station: 'fire', cat: 'lights' });
def('cactus', { tex: ['cactus_top', 'cactus_side', 'cactus_top'], shape: 'cactus', hardness: 0.4, damage: 1, cat: 'nature' });
def('fence', { tex: 'fence', shape: 'fence', hardness: 1.5, tool: 'axe', label: 'Oak Post', cat: 'furniture' });

// Additional Fantasy & Classic Ores
def('diamond_ore', { tex: 'diamond_ore', hardness: 4, tool: 'pick', tier: 3, drop: 'diamond', xp: 6, light: 6, magic: true, cat: 'ores' });
def('diamond_block', { tex: 'diamond_block', hardness: 4, tool: 'pick', tier: 2, light: 7, magic: true, cat: 'ores' });
def('healing_herb', { tex: 'healing_herb', shape: 'cross', hardness: 0, light: 7, magic: true, label: 'Starleaf Healing Herb', cat: 'mystical' });
def('mine_rail', { tex: 'mine_rail', shape: 'rail', solid: false, hardness: 0.7, tool: 'pick', label: 'Minecart Track Rail', cat: 'furniture' });
def('mithril_ore', { tex: 'mithril_ore', hardness: 4, tool: 'pick', tier: 3, drop: 'mithril_ingot', xp: 6, light: 7, magic: true, cat: 'ores' });
def('moonstone_ore', { tex: 'moonstone_ore', hardness: 3.5, tool: 'pick', tier: 2, drop: 'moonstone', xp: 5, light: 8, magic: true, cat: 'ores' });
def('sunstone_ore', { tex: 'sunstone_ore', hardness: 3.5, tool: 'pick', tier: 2, drop: 'sunstone', xp: 5, light: 10, magic: true, cat: 'ores' });
def('voidstone_ore', { tex: 'voidstone_ore', hardness: 4.5, tool: 'pick', tier: 3, drop: 'voidstone', xp: 8, light: 8, magic: true, cat: 'ores' });

// ---------- SURGE v3.0 Full 5,000+ Block Architectural, Medieval, Hytale & Mystical Expansion ----------
// 1) Full medieval architectural & furniture kit for ALL 32 Hytale + requested wood types (640+ wood blocks)
for (const w of WOODS) {
  const n = w[0], lbl = n[0].toUpperCase() + n.slice(1), plankCol = w[6];
  def(n + '_slab', { tex: n + '_planks', hardness: 2, tool: 'axe', shape: 'slab', label: `${lbl} Slab`, cat: 'woods' });
  def(n + '_vslab', { tex: n + '_planks', hardness: 2, tool: 'axe', shape: 'vslab', label: `${lbl} Vertical Slab`, cat: 'woods' });
  def(n + '_stairs', { tex: n + '_planks', hardness: 2, tool: 'axe', shape: 'stairs', label: `${lbl} Stairs`, cat: 'woods' });
  def(n + '_fence', { tex: n + '_planks', hardness: 1.5, tool: 'axe', shape: 'fence', label: `${lbl} Fence Post`, cat: 'woods' });
  def(n + '_wall', { tex: n + '_planks', hardness: 1.8, tool: 'axe', shape: 'wall', label: `${lbl} Palisade Wall`, cat: 'woods' });
  def(n + '_pillar', { tex: [n + '_log_top', n + '_log', n + '_log_top'], hardness: 2, tool: 'axe', shape: 'pillar', label: `${lbl} Carved Pillar`, cat: 'woods' });
  def(n + '_arch', { tex: n + '_planks', hardness: 2, tool: 'axe', shape: 'arch', label: `${lbl} Archway`, cat: 'woods' });
  def(n + '_chair', { tex: n + '_planks', hardness: 1, tool: 'axe', shape: 'chair', sit: true, label: `${lbl} Chair`, cat: 'furniture' });
  def(n + '_table', { tex: n + '_planks', hardness: 1, tool: 'axe', shape: 'table', label: `${lbl} Table`, cat: 'furniture' });
  def(n + '_throne', { tex: n + '_planks', hardness: 2, tool: 'axe', shape: 'throne', sit: true, label: `${lbl} Throne`, cat: 'furniture' });
  def(n + '_bed', { tex: ['bed_top', n + '_planks', n + '_planks'], hardness: 1, tool: 'axe', shape: 'bed', bed: true, label: `${lbl} Bed`, cat: 'furniture' });
  def(n + '_barrel', { tex: ['barrel_top', 'barrel_side', 'barrel_top'], tint: plankCol, hardness: 2, tool: 'axe', shape: 'barrel', container: 9, label: `${lbl} Barrel`, cat: 'furniture' });
  def(n + '_crate', { tex: 'crate_base', tint: plankCol, hardness: 1.8, tool: 'axe', label: `${lbl} Supply Crate`, cat: 'furniture' });
  def(n + '_bookshelf', { tex: [n + '_planks', 'bookshelf', n + '_planks'], hardness: 1.5, tool: 'axe', label: `${lbl} Bookshelf`, cat: 'furniture' });
  def(n + '_shingles', { tex: 'shingle_base', tint: plankCol, hardness: 1.8, tool: 'axe', label: `${lbl} Roof Shingles`, cat: 'woods' });
  def(n + '_shingle_stairs', { tex: 'shingle_base', tint: plankCol, hardness: 1.8, tool: 'axe', shape: 'stairs', label: `${lbl} Roof Stairs`, cat: 'woods' });
  def(n + '_carved', { tex: 'chiseled_base', tint: plankCol, hardness: 2, tool: 'axe', label: `Carved ${lbl} Wood`, cat: 'woods' });
  def(n + '_timber_frame', { tex: 'timber_base', tint: plankCol, hardness: 1.8, tool: 'axe', label: `${lbl} Timber Frame`, cat: 'woods' });
  def(n + '_mosaic', { tex: 'mosaic_base', tint: plankCol, hardness: 1.8, tool: 'axe', label: `${lbl} Parquet Floor`, cat: 'woods' });
  def(n + '_door', { tex: 'door_wood', tint: plankCol, hardness: 1.8, tool: 'axe', shape: 'door', doorPair: n + '_door_open', label: `${lbl} Door`, cat: 'furniture' });
  def(n + '_door_open', { tex: 'door_wood', tint: plankCol, hardness: 1.8, tool: 'axe', shape: 'door_open', solid: false, doorPair: n + '_door', drop: n + '_door', cat: 'hidden' });
  def(n + '_trapdoor', { tex: 'trapdoor_wood', tint: plankCol, hardness: 1.5, tool: 'axe', shape: 'trapdoor', doorPair: n + '_trapdoor_open', label: `${lbl} Trapdoor`, cat: 'furniture' });
  def(n + '_trapdoor_open', { tex: 'trapdoor_wood', tint: plankCol, hardness: 1.5, tool: 'axe', shape: 'trapdoor_open', solid: false, doorPair: n + '_trapdoor', drop: n + '_trapdoor', cat: 'hidden' });
}

// 2) 44 Medieval, Biome & Fantasy Stone/Mineral Families × 28 Architectural/Mystical Shapes (1,232 blocks)
const STONE_FAMILIES = [
  ['limestone', 'Limestone', '#d8d0b8', false],
  ['basalt', 'Basalt', '#3c3e46', false],
  ['deepslate', 'Deepslate', '#4a4e5a', false],
  ['prismarine', 'Prismarine', '#4ea89e', true],
  ['red_sandstone', 'Red Sandstone', '#c26a3c', false],
  ['quartzite', 'Quartzite', '#f0ece4', false],
  ['alabaster', 'Alabaster', '#f6f2ea', false],
  ['moss_stone', 'Mossy Ruin', '#6a8658', false],
  ['tuff', 'Volcanic Tuff', '#78746c', false],
  ['diorite', 'Diorite', '#cac8c4', false],
  ['andesite', 'Andesite', '#8e9094', false],
  ['bluestone', 'Bluestone', '#5c7296', false],
  ['mithril_stone', 'Mithril Alloy', '#7ce0f6', true],
  ['moonstone', 'Moonstone', '#c4d4ff', true],
  ['sunstone', 'Sunstone', '#f6b848', true],
  ['voidstone', 'Voidstone', '#783ec4', true],
  ['starstone', 'Starstone', '#44d8e8', true],
  ['dragonstone', 'Dragonstone', '#a62e3a', true],
  ['jade_stone', 'Imperial Jade', '#3ca874', true],
  ['onyx_stone', 'Black Onyx', '#26242e', false],
  ['malachite', 'Malachite', '#249468', true],
  ['travertine', 'Travertine', '#dcc8a6', false],
  ['porphyry', 'Royal Porphyry', '#7a3852', false],
  ['rhyolite', 'Rhyolite', '#b28c7c', false],
  ['schist', 'Silver Schist', '#949aa4', false],
  ['gneiss', 'Banded Gneiss', '#6e6a68', false],
  ['soapstone', 'Soapstone', '#8ea09c', false],
  ['chalkstone', 'Chalkstone', '#eae6dc', false],
  ['flintstone', 'Dark Flintstone', '#44464c', false],
  ['jasper', 'Red Jasper', '#a84238', false],
  ['serpentine', 'Serpentine', '#48744e', false],
  ['glacial_stone', 'Glacial Stone', '#9cd4f2', true],
  ['dune_stone', 'Golden Dunestone', '#e2c278', false],
  ['cinderstone', 'Cinderstone', '#5c362e', false],
  ['runic_basalt', 'Runic Basalt', '#3c425c', true],
  ['astral_marble', 'Astral Marble', '#d4d8f8', true],
  ['gilded_marble', 'Gilded Marble', '#f0dc9c', false],
  ['bloodstone', 'Bloodstone', '#6c222a', false],
  ['aetherstone', 'Aetherstone', '#7cf0e4', true],
  ['feystone', 'Feystone', '#b678e8', true],
  ['frostbrick', 'Frostbrick', '#b4e4ff', true],
  ['shadowstone', 'Shadowstone', '#322844', true],
  ['bronze_stone', 'Bronze Masonry', '#a87846', false],
  ['ironclad_stone', 'Ironclad Stone', '#7c828c', false],
];
for (const [key, lbl, hex, isMag] of STONE_FAMILIES) {
  const cat = isMag ? 'mystical' : 'stone';
  const lt = isMag ? 9 : 0;
  def(key + '_block', { tex: 'stone_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, magic: isMag, light: lt, label: `${lbl} Block`, cat });
  def(key + '_bricks', { tex: 'bricks_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, magic: isMag, light: lt, label: `${lbl} Bricks`, cat });
  def(key + '_polished', { tex: 'polished_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, magic: isMag, light: lt, label: `Polished ${lbl}`, cat });
  def(key + '_chiseled', { tex: 'chiseled_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, magic: isMag, light: lt, label: `Chiseled ${lbl}`, cat });
  def(key + '_ornate', { tex: 'ornate_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, magic: isMag, light: lt, label: `Ornate ${lbl}`, cat });
  def(key + '_cracked', { tex: 'cracked_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, label: `Cracked ${lbl} Bricks`, cat });
  def(key + '_mossy', { tex: 'mossy_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, label: `Mossy ${lbl} Bricks`, cat });
  def(key + '_cobble', { tex: 'cobble_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, label: `Cobbled ${lbl}`, cat });
  def(key + '_flagstone', { tex: 'flagstone_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, label: `${lbl} Flagstone`, cat });
  def(key + '_mosaic', { tex: 'mosaic_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, label: `${lbl} Mosaic`, cat: 'decor' });
  def(key + '_shingles', { tex: 'shingle_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, label: `${lbl} Roof Shingles`, cat });
  def(key + '_pillar', { tex: 'pillar_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, shape: 'pillar', magic: isMag, light: lt, label: `${lbl} Pillar`, cat });
  def(key + '_carved_pillar', { tex: 'chiseled_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, shape: 'pillar', label: `Carved ${lbl} Pillar`, cat });
  def(key + '_slab', { tex: 'bricks_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'slab', label: `${lbl} Slab`, cat });
  def(key + '_vslab', { tex: 'bricks_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'vslab', label: `${lbl} Vertical Slab`, cat });
  def(key + '_cobble_slab', { tex: 'cobble_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'slab', label: `${lbl} Cobble Slab`, cat });
  def(key + '_cobble_vslab', { tex: 'cobble_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'vslab', label: `${lbl} Cobble Vertical Slab`, cat });
  def(key + '_stairs', { tex: 'bricks_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'stairs', label: `${lbl} Stairs`, cat });
  def(key + '_cobble_stairs', { tex: 'cobble_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'stairs', label: `${lbl} Cobble Stairs`, cat });
  def(key + '_wall', { tex: 'cobble_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, shape: 'wall', label: `${lbl} Wall`, cat });
  def(key + '_brick_wall', { tex: 'bricks_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, shape: 'wall', label: `${lbl} Brick Wall`, cat });
  def(key + '_arch', { tex: 'bricks_base', tint: hex, hardness: 2, tool: 'pick', tier: 1, shape: 'arch', label: `${lbl} Archway`, cat });
  def(key + '_rune', { tex: 'rune_base', tint: hex, hardness: 2.2, tool: 'pick', tier: 1, magic: true, light: 12, label: `Runic ${lbl}`, cat: 'mystical' });
  def(key + '_rune_pillar', { tex: 'rune_base', tint: hex, hardness: 2.2, tool: 'pick', tier: 1, shape: 'pillar', magic: true, light: 12, label: `Runic ${lbl} Pillar`, cat: 'mystical' });
  def(key + '_rune_vslab', { tex: 'rune_base', tint: hex, hardness: 2.2, tool: 'pick', tier: 1, shape: 'vslab', magic: true, light: 11, label: `Runic ${lbl} Vertical Slab`, cat: 'mystical' });
  def(key + '_tile', { tex: 'glazed_base', tint: hex, hardness: 1.8, tool: 'pick', tier: 1, label: `${lbl} Glazed Tile`, cat: 'decor' });
  def(key + '_brazier', { tex: 'brazier', tint: hex, hardness: 2, tool: 'pick', shape: 'brazier', light: 14, magic: true, station: 'fire', label: `${lbl} Brazier`, cat: 'lights' });
  def(key + '_throne', { tex: 'ornate_base', tint: hex, hardness: 2, tool: 'pick', shape: 'throne', sit: true, label: `${lbl} Stone Throne`, cat: 'furniture' });
}

// 3) 32 Royal & Arcane Dye Colors × 36 Decor, Glass, Crystal, Roof, Tapestry & Furniture Blocks (1,152 blocks)
const DYE_COLORS = [
  ['crimson', 'Crimson', '#c42e38'],
  ['royal_blue', 'Royal Blue', '#2e58c8'],
  ['emerald', 'Emerald', '#28a858'],
  ['royal_gold', 'Royal Gold', '#eab832'],
  ['amethyst', 'Amethyst', '#9848e0'],
  ['starlight_cyan', 'Starlight Cyan', '#3ce0ec'],
  ['obsidian_dark', 'Midnight', '#38344a'],
  ['ivory', 'Ivory', '#f2ece0'],
  ['rose', 'Rose', '#e86898'],
  ['amber', 'Amber', '#e68428'],
  ['teal', 'Teal', '#26948c'],
  ['indigo', 'Indigo', '#4638a8'],
  ['sage', 'Sage', '#78a464'],
  ['copper', 'Copper', '#c4683c'],
  ['silver', 'Silver', '#cfd8e4'],
  ['frost', 'Frost', '#9ad8ff'],
  ['ember', 'Ember', '#f05424'],
  ['celestial', 'Celestial', '#b88aff'],
  ['scarlet', 'Scarlet', '#e23a2e'],
  ['cobalt', 'Cobalt', '#2448a8'],
  ['jade', 'Jade', '#32b884'],
  ['saffron', 'Saffron', '#f4c842'],
  ['orchid', 'Orchid', '#d468d8'],
  ['turquoise', 'Turquoise', '#2ad0c8'],
  ['charcoal', 'Charcoal', '#42444a'],
  ['pearl', 'Pearl', '#f4f2ee'],
  ['coral', 'Coral', '#f07864'],
  ['ochre', 'Ochre', '#c88c34'],
  ['seafoam', 'Seafoam', '#7ae8c8'],
  ['plum', 'Plum', '#6c2c64'],
  ['olive', 'Olive', '#6e7c34'],
  ['bronze', 'Bronze', '#a86c34'],
];
for (const [key, lbl, hex] of DYE_COLORS) {
  def('dye_wool_' + key, { tex: 'wool_white', tint: hex, hardness: 0.8, label: `${lbl} Medieval Wool`, cat: 'decor' });
  def('dye_carpet_' + key, { tex: 'wool_white', tint: hex, hardness: 0.1, shape: 'carpet', solid: false, label: `${lbl} Carpet`, cat: 'decor' });
  def('dye_tapestry_' + key, { tex: 'tapestry_base', tint: hex, hardness: 0.6, shape: 'vslab', label: `${lbl} Royal Tapestry`, cat: 'decor' });
  def('dye_banner_' + key, { tex: 'tapestry_base', tint: hex, hardness: 0.5, shape: 'fence', label: `${lbl} Pennant Banner`, cat: 'decor' });
  def('dye_glass_' + key, { tex: 'stained_base', tint: hex, hardness: 0.3, transparent: true, label: `${lbl} Leaded Glass`, cat: 'decor' });
  def('dye_crystal_' + key, { tex: 'crystal_base', tint: hex, hardness: 1, shape: 'crystal', solid: false, light: 12, magic: true, label: `${lbl} Arcane Crystal`, cat: 'mystical' });
  def('dye_crystal_block_' + key, { tex: 'crystal_base', tint: hex, hardness: 2, tool: 'pick', light: 10, magic: true, label: `${lbl} Crystal Block`, cat: 'mystical' });
  def('dye_crystal_bricks_' + key, { tex: 'bricks_base', tint: hex, hardness: 2, tool: 'pick', light: 9, magic: true, label: `${lbl} Crystal Bricks`, cat: 'mystical' });
  def('dye_crystal_pillar_' + key, { tex: 'pillar_base', tint: hex, hardness: 2, tool: 'pick', shape: 'pillar', light: 10, magic: true, label: `${lbl} Crystal Pillar`, cat: 'mystical' });
  def('dye_crystal_slab_' + key, { tex: 'crystal_base', tint: hex, hardness: 1.8, tool: 'pick', shape: 'slab', light: 9, magic: true, label: `${lbl} Crystal Slab`, cat: 'mystical' });
  def('dye_crystal_vslab_' + key, { tex: 'crystal_base', tint: hex, hardness: 1.8, tool: 'pick', shape: 'vslab', light: 9, magic: true, label: `${lbl} Crystal Vertical Slab`, cat: 'mystical' });
  def('dye_crystal_stairs_' + key, { tex: 'crystal_base', tint: hex, hardness: 1.8, tool: 'pick', shape: 'stairs', light: 9, magic: true, label: `${lbl} Crystal Stairs`, cat: 'mystical' });
  def('dye_lantern_' + key, { tex: 'lantern_base', tint: hex, hardness: 0.5, shape: 'lantern', solid: false, light: 15, magic: true, label: `${lbl} Magic Lantern`, cat: 'lights' });
  def('dye_lamp_pillar_' + key, { tex: 'lantern_base', tint: hex, hardness: 1.5, shape: 'pillar', light: 14, magic: true, label: `${lbl} Glow Pillar`, cat: 'lights' });
  def('dye_lamp_block_' + key, { tex: 'lantern_base', tint: hex, hardness: 1.2, light: 15, magic: true, label: `${lbl} Arcane Lamp`, cat: 'lights' });
  def('dye_shingles_' + key, { tex: 'shingle_base', tint: hex, hardness: 1.5, tool: 'pick', label: `${lbl} Castle Shingles`, cat: 'decor' });
  def('dye_shingle_slab_' + key, { tex: 'shingle_base', tint: hex, hardness: 1.5, tool: 'pick', shape: 'slab', label: `${lbl} Shingle Slab`, cat: 'decor' });
  def('dye_shingle_stairs_' + key, { tex: 'shingle_base', tint: hex, hardness: 1.5, tool: 'pick', shape: 'stairs', label: `${lbl} Shingle Stairs`, cat: 'decor' });
  def('dye_rune_' + key, { tex: 'rune_base', tint: hex, hardness: 2, tool: 'pick', light: 13, magic: true, label: `${lbl} Glowing Rune`, cat: 'mystical' });
  def('dye_rune_pillar_' + key, { tex: 'rune_base', tint: hex, hardness: 2, tool: 'pick', shape: 'pillar', light: 12, magic: true, label: `${lbl} Rune Pillar`, cat: 'mystical' });
  def('dye_rune_arch_' + key, { tex: 'rune_base', tint: hex, hardness: 2, tool: 'pick', shape: 'arch', light: 12, magic: true, label: `${lbl} Rune Archway`, cat: 'mystical' });
  def('dye_planks_' + key, { tex: 'planks_base', tint: hex, hardness: 2, tool: 'axe', label: `${lbl} Painted Planks`, cat: 'woods' });
  def('dye_planks_slab_' + key, { tex: 'planks_base', tint: hex, hardness: 2, tool: 'axe', shape: 'slab', label: `${lbl} Plank Slab`, cat: 'woods' });
  def('dye_planks_vslab_' + key, { tex: 'planks_base', tint: hex, hardness: 2, tool: 'axe', shape: 'vslab', label: `${lbl} Plank Vertical Slab`, cat: 'woods' });
  def('dye_planks_stairs_' + key, { tex: 'planks_base', tint: hex, hardness: 2, tool: 'axe', shape: 'stairs', label: `${lbl} Plank Stairs`, cat: 'woods' });
  def('dye_glazed_' + key, { tex: 'glazed_base', tint: hex, hardness: 1.4, tool: 'pick', label: `${lbl} Glazed Tile`, cat: 'decor' });
  def('dye_mosaic_' + key, { tex: 'mosaic_base', tint: hex, hardness: 1.4, tool: 'pick', label: `${lbl} Mosaic Floor`, cat: 'decor' });
  def('dye_terracotta_' + key, { tex: 'stone_base', tint: hex, hardness: 1.25, tool: 'pick', label: `${lbl} Terracotta`, cat: 'decor' });
  def('dye_terracotta_bricks_' + key, { tex: 'bricks_base', tint: hex, hardness: 1.4, tool: 'pick', label: `${lbl} Terracotta Bricks`, cat: 'decor' });
  def('dye_terracotta_slab_' + key, { tex: 'bricks_base', tint: hex, hardness: 1.4, tool: 'pick', shape: 'slab', label: `${lbl} Terracotta Slab`, cat: 'decor' });
  def('dye_terracotta_vslab_' + key, { tex: 'bricks_base', tint: hex, hardness: 1.4, tool: 'pick', shape: 'vslab', label: `${lbl} Terracotta Vertical Slab`, cat: 'decor' });
  def('dye_terracotta_stairs_' + key, { tex: 'bricks_base', tint: hex, hardness: 1.4, tool: 'pick', shape: 'stairs', label: `${lbl} Terracotta Stairs`, cat: 'decor' });
  def('dye_bed_' + key, { tex: ['bed_top', 'planks_base', 'planks_base'], tint: hex, hardness: 1, tool: 'axe', shape: 'bed', bed: true, label: `${lbl} Bed`, cat: 'furniture' });
  def('dye_chair_' + key, { tex: 'planks_base', tint: hex, hardness: 1, tool: 'axe', shape: 'chair', sit: true, label: `${lbl} Cushioned Chair`, cat: 'furniture' });
  def('dye_table_' + key, { tex: 'planks_base', tint: hex, hardness: 1, tool: 'axe', shape: 'table', label: `${lbl} Painted Table`, cat: 'furniture' });
  def('dye_throne_' + key, { tex: 'throne_tex', tint: hex, hardness: 2, tool: 'axe', shape: 'throne', sit: true, label: `${lbl} Royal Throne`, cat: 'furniture' });
}

// 4) 26 Hytale & Medieval Kingdom Architectural Sets × 36 Blocks (936 thematic realm blocks!)
const KINGDOM_SETS = [
  ['emerald_grove', 'Emerald Grove', '#6ca862', '#8e744e'],
  ['howling_sands', 'Howling Sands', '#dfc07c', '#b8683a'],
  ['borea_frost', 'Borea Frost', '#a8d8f6', '#5c7ca4'],
  ['devastated', 'Devastated Lands', '#4a3a3c', '#d85828'],
  ['kweebec', 'Kweebec Village', '#76a452', '#a88254'],
  ['trork', 'Trork Fortress', '#6e6456', '#8a4834'],
  ['feran', 'Feran Oasis', '#e4cc92', '#3aa8a0'],
  ['outlander', 'Outlander Citadel', '#526278', '#3ce8f0'],
  ['skywatch', 'Skywatch Keep', '#c4cedc', '#4a88e0'],
  ['elven', 'Elven Glade', '#d8e8c8', '#78c87a'],
  ['dwarven', 'Dwarven Forge', '#747078', '#e6a038'],
  ['viking', 'Viking Meadhall', '#846244', '#5c7894'],
  ['celestial', 'Celestial Observatory', '#524488', '#f0d268'],
  ['necropolis', 'Necropolis Crypt', '#4e525c', '#58e078'],
  ['druid', 'Druid Circle', '#5a8250', '#70f2c8'],
  ['sun_temple', 'Sun Temple', '#e8b64c', '#d85c34'],
  ['starlight_spire', 'Starlight Spire', '#4c74a8', '#7af4ff'],
  ['atlantis', 'Sunken Atlantis', '#3e8c8e', '#78f0d8'],
  ['redwood_lodge', 'Redwood Lodge', '#9c4e36', '#5a7846'],
  ['dragon_sanctum', 'Dragon Sanctum', '#6c2a34', '#ff8a34'],
  ['amber_palace', 'Amber Palace', '#dca23c', '#985c24'],
  ['frostspire', 'Frostspire Abbey', '#bce4fa', '#7898e8'],
  ['ironhold', 'Ironhold Bastion', '#6c727c', '#b4bcc8'],
  ['wisteria_court', 'Wisteria Court', '#b88cd4', '#f2d4ff'],
  ['shadowkeep', 'Shadowkeep', '#362e46', '#a458ff'],
  ['dawnwatch', 'Dawnwatch Citadel', '#e8c498', '#f49062'],
];
const KINGDOM_PARTS = [
  ['brick', 'Brick', 'bricks_base', 'cube', 'stone', 0, false],
  ['ornate_brick', 'Ornate Brick', 'ornate_base', 'cube', 'stone', 0, false],
  ['chiseled', 'Chiseled Stone', 'chiseled_base', 'cube', 'stone', 0, false],
  ['flagstone', 'Flagstone', 'flagstone_base', 'cube', 'stone', 0, false],
  ['cobble', 'Cobblestone', 'cobble_base', 'cube', 'stone', 0, false],
  ['polished', 'Polished Masonry', 'polished_base', 'cube', 'stone', 0, false],
  ['mossy', 'Mossy Masonry', 'mossy_base', 'cube', 'stone', 0, false],
  ['cracked', 'Weathered Brick', 'cracked_base', 'cube', 'stone', 0, false],
  ['plaster', 'Wall Plaster', 'stone_base', 'cube', 'decor', 0, false],
  ['timber', 'Timber Frame', 'timber_base', 'cube', 'woods', 0, false],
  ['planks', 'Planks', 'planks_base', 'cube', 'woods', 0, false],
  ['roof', 'Roof Shingles', 'shingle_base', 'cube', 'decor', 0, false],
  ['mosaic', 'Hall Mosaic', 'mosaic_base', 'cube', 'decor', 0, false],
  ['tile', 'Glazed Tile', 'glazed_base', 'cube', 'decor', 0, false],
  ['crate', 'Supply Crate', 'crate_base', 'cube', 'furniture', 0, false],
  ['slab', 'Slab', 'bricks_base', 'slab', 'stone', 0, false],
  ['vslab', 'Vertical Slab', 'bricks_base', 'vslab', 'stone', 0, false],
  ['stairs', 'Stairs', 'bricks_base', 'stairs', 'stone', 0, false],
  ['roof_stairs', 'Roof Stairs', 'shingle_base', 'stairs', 'decor', 0, false],
  ['roof_slab', 'Roof Slab', 'shingle_base', 'slab', 'decor', 0, false],
  ['wall', 'Battlement Wall', 'bricks_base', 'wall', 'stone', 0, false],
  ['pillar', 'Column Pillar', 'pillar_base', 'pillar', 'stone', 0, false],
  ['arch', 'Portal Arch', 'ornate_base', 'arch', 'stone', 0, false],
  ['fence', 'Fence Post', 'planks_base', 'fence', 'woods', 0, false],
  ['carpet', 'Hall Carpet', 'wool_white', 'carpet', 'decor', 0, false],
  ['tapestry', 'Tapestry', 'tapestry_base', 'vslab', 'decor', 0, false],
  ['glass', 'Stained Window', 'stained_base', 'cube', 'decor', 0, false],
  ['rune', 'Arcane Rune', 'rune_base', 'cube', 'mystical', 12, true],
  ['rune_pillar', 'Rune Pillar', 'rune_base', 'pillar', 'mystical', 12, true],
  ['crystal', 'Shrine Crystal', 'crystal_base', 'crystal', 'mystical', 13, true],
  ['lantern', 'Street Lantern', 'lantern_base', 'lantern', 'lights', 15, true],
  ['brazier', 'Keep Brazier', 'brazier', 'brazier', 'lights', 14, true],
  ['waystone', 'Waystone', 'waystone_tex', 'waystone', 'mystical', 14, true],
  ['chair', 'Hall Chair', 'planks_base', 'chair', 'furniture', 0, false],
  ['table', 'Banquet Table', 'planks_base', 'table', 'furniture', 0, false],
  ['throne', 'Sovereign Throne', 'throne_tex', 'throne', 'furniture', 0, false],
];
for (const [kKey, kLbl, pri, acc] of KINGDOM_SETS) {
  for (const [pKey, pLbl, tex, shape, cat, light, magic] of KINGDOM_PARTS) {
    const useAcc = magic || pKey === 'tapestry' || pKey === 'carpet' || pKey === 'glass' || pKey === 'roof' || pKey === 'roof_stairs' || pKey === 'roof_slab' || pKey === 'throne';
    def(`realm_${kKey}_${pKey}`, {
      tex,
      tint: useAcc ? acc : pri,
      hardness: shape === 'carpet' ? 0.1 : 1.8,
      tool: cat === 'woods' || cat === 'furniture' ? 'axe' : 'pick',
      shape,
      solid: shape !== 'carpet' && shape !== 'crystal' && shape !== 'lantern',
      transparent: pKey === 'glass',
      light,
      magic,
      sit: pKey === 'chair' || pKey === 'throne',
      waystone: pKey === 'waystone',
      station: pKey === 'brazier' ? 'fire' : undefined,
      label: `${kLbl} ${pLbl}`,
      cat,
    });
  }
}

// 5) 28 Precious Metals, Alloys, Gems & Enchanted Minerals × 24 Architectural/Decorative Blocks (672 blocks!)
const METAL_GEMS = [
  ['copper_m', 'Copper', '#cc7a44', false],
  ['weathered_copper', 'Verdigris Copper', '#54a892', false],
  ['tin', 'Tin', '#bcc2c8', false],
  ['bronze_m', 'Bronze', '#b88242', false],
  ['brass', 'Brass', '#dcb64c', false],
  ['iron_m', 'Wrought Iron', '#8c929c', false],
  ['steel', 'Tempered Steel', '#a8b0bc', false],
  ['silver_m', 'Sterling Silver', '#e2eaf2', false],
  ['gold_m', 'Burnished Gold', '#f4c63a', false],
  ['electrum', 'Electrum', '#f2e07c', false],
  ['platinum', 'Platinum', '#d8e2ec', false],
  ['titanium', 'Titanium', '#9ca6b4', false],
  ['cobalt_m', 'Cobalt Alloy', '#3e6ed8', true],
  ['orichalcum', 'Orichalcum', '#e87a4a', true],
  ['mithril_m', 'Mithril', '#72e2ff', true],
  ['adamant_m', 'Adamantite', '#4ef2d8', true],
  ['ruby_m', 'Ruby', '#d42246', true],
  ['sapphire_m', 'Sapphire', '#2c62e8', true],
  ['emerald_m', 'Emerald', '#26c462', true],
  ['topaz', 'Topaz', '#f2b838', true],
  ['opal', 'Arcane Opal', '#d8e4ff', true],
  ['garnet', 'Garnet', '#981c2c', false],
  ['peridot', 'Peridot', '#84d842', true],
  ['aquamarine', 'Aquamarine', '#64e0e8', true],
  ['citrine', 'Citrine', '#e8a828', true],
  ['tourmaline', 'Tourmaline', '#d8589c', true],
  ['moonstone_m', 'Moonstone', '#c4d8ff', true],
  ['sunstone_m', 'Sunstone', '#ffae3c', true],
];
const METAL_SHAPES = [
  ['plate', 'Plate Block', 'polished_base', 'cube', 'ores'],
  ['brick', 'Bricks', 'bricks_base', 'cube', 'ores'],
  ['chiseled', 'Chiseled Block', 'chiseled_base', 'cube', 'ores'],
  ['ornate', 'Ornate Block', 'ornate_base', 'cube', 'ores'],
  ['tile', 'Inlaid Tile', 'glazed_base', 'cube', 'decor'],
  ['mosaic', 'Mosaic', 'mosaic_base', 'cube', 'decor'],
  ['shingles', 'Metal Shingles', 'shingle_base', 'cube', 'decor'],
  ['slab', 'Slab', 'polished_base', 'slab', 'ores'],
  ['vslab', 'Vertical Slab', 'polished_base', 'vslab', 'ores'],
  ['stairs', 'Stairs', 'bricks_base', 'stairs', 'ores'],
  ['pillar', 'Pillar', 'pillar_base', 'pillar', 'ores'],
  ['wall', 'Barrier Wall', 'bricks_base', 'wall', 'ores'],
  ['arch', 'Archway', 'ornate_base', 'arch', 'ores'],
  ['fence', 'Railing Post', 'polished_base', 'fence', 'decor'],
  ['rune', 'Runic Plate', 'rune_base', 'cube', 'mystical'],
  ['crystal', 'Faceted Cluster', 'crystal_base', 'crystal', 'mystical'],
  ['lantern', 'Guild Lantern', 'lantern_base', 'lantern', 'lights'],
  ['lamp', 'Radiant Block', 'lantern_base', 'cube', 'lights'],
  ['brazier', 'Forge Brazier', 'brazier', 'brazier', 'lights'],
  ['altar', 'Ritual Altar', 'ornate_base', 'altar', 'mystical'],
  ['chair', 'Gilded Chair', 'polished_base', 'chair', 'furniture'],
  ['table', 'Guild Table', 'polished_base', 'table', 'furniture'],
  ['throne', 'Sovereign Throne', 'throne_tex', 'throne', 'furniture'],
  ['crate', 'Vault Chest Block', 'crate_base', 'cube', 'furniture'],
];
for (const [mKey, mLbl, hex, isMag] of METAL_GEMS) {
  for (const [sKey, sLbl, tex, shape, cat] of METAL_SHAPES) {
    const lit = sKey === 'lantern' || sKey === 'lamp' ? 15 : sKey === 'brazier' ? 14 : (sKey === 'rune' || sKey === 'crystal' || sKey === 'altar' ? 12 : (isMag ? 8 : 0));
    def(`metal_${mKey}_${sKey}`, {
      tex,
      tint: hex,
      hardness: 2.5,
      tool: 'pick',
      tier: 1,
      shape,
      solid: shape !== 'crystal' && shape !== 'lantern',
      light: lit,
      magic: isMag || lit >= 10,
      sit: sKey === 'chair' || sKey === 'throne',
      station: sKey === 'brazier' ? 'fire' : (sKey === 'altar' ? 'bench' : undefined),
      label: `${mLbl} ${sLbl}`,
      cat,
    });
  }
}

// 6) 24 Biome Nature, Soil, Ice, Sand, Moss & Cavern Terrain Variants × 18 Blocks (432 nature/terrain blocks!)
const NATURE_PALETTES = [
  ['meadow', 'Meadow', '#68a444'],
  ['autumn', 'Autumn', '#d46c2e'],
  ['blossom', 'Blossom', '#f29eb8'],
  ['enchanted', 'Enchanted', '#4ad8a8'],
  ['twilight', 'Twilight', '#6858a8'],
  ['fey', 'Feywild', '#a468dc'],
  ['glacier', 'Glacier', '#98d8f8'],
  ['frostbite', 'Frostbite', '#c4ecff'],
  ['permafrost', 'Permafrost', '#7898b4'],
  ['tundra_m', 'Tundra', '#889a64'],
  ['savanna', 'Savanna', '#b4a24a'],
  ['oasis', 'Oasis', '#48b26a'],
  ['dune', 'Desert Dune', '#e6ca84'],
  ['canyon', 'Red Canyon', '#c66840'],
  ['badlands', 'Badlands', '#a85234'],
  ['volcanic', 'Volcanic Ash', '#4a4448'],
  ['swamp', 'Mire', '#4a643c'],
  ['mushroom_n', 'Mycelium', '#8e7a8c'],
  ['coral_n', 'Reef Coral', '#e86c74'],
  ['kelp', 'Deep Kelp', '#3a7a5c'],
  ['redwood_n', 'Redwood Floor', '#7a442e'],
  ['alpine', 'Alpine Peak', '#b8c4ce'],
  ['crystal_cavern', 'Crystal Cavern', '#54d8e8'],
  ['void_moss', 'Void Moss', '#543284'],
];
const NATURE_FORMS = [
  ['soil', 'Loam', 'dirt', 'cube', false, 0],
  ['turf', 'Turf Block', 'grass_top', 'cube', false, 0],
  ['moss', 'Moss Block', 'moss', 'cube', false, 0],
  ['glow_moss', 'Glowing Moss', 'enchanted_moss', 'cube', true, 8],
  ['gravel', 'Pebble Gravel', 'gravel', 'cube', false, 0],
  ['sand', 'Fine Sand', 'sand', 'cube', false, 0],
  ['clay', 'Packed Clay', 'clay', 'cube', false, 0],
  ['stone', 'Natural Rock', 'stone_base', 'cube', false, 0],
  ['cobble', 'River Cobble', 'cobble_base', 'cube', false, 0],
  ['slab', 'Terrain Slab', 'stone_base', 'slab', false, 0],
  ['vslab', 'Terrain Vertical Slab', 'stone_base', 'vslab', false, 0],
  ['stairs', 'Terrain Steps', 'cobble_base', 'stairs', false, 0],
  ['wall', 'Garden Wall', 'cobble_base', 'wall', false, 0],
  ['crystal', 'Cavern Crystal', 'crystal_base', 'crystal', true, 12],
  ['shroom', 'Cavern Glowshroom', 'glow_mushroom', 'cross', true, 9],
  ['bloom', 'Wild Bloom', 'moonflower', 'cross', true, 7],
  ['fern', 'Wild Fern', 'fern', 'cross', false, 0],
  ['carpet', 'Moss Carpet', 'moss', 'carpet', false, 0],
];
for (const [nKey, nLbl, hex] of NATURE_PALETTES) {
  for (const [fKey, fLbl, tex, shape, magic, light] of NATURE_FORMS) {
    def(`nat_${nKey}_${fKey}`, {
      tex,
      tint: hex,
      hardness: shape === 'cross' || shape === 'carpet' ? 0.1 : 0.7,
      tool: shape === 'cross' ? null : (fKey === 'stone' || fKey === 'cobble' || fKey === 'slab' || fKey === 'vslab' || fKey === 'stairs' || fKey === 'wall' ? 'pick' : 'shovel'),
      shape,
      solid: shape !== 'cross' && shape !== 'carpet' && shape !== 'crystal',
      magic,
      light,
      label: `${nLbl} ${fLbl}`,
      cat: magic ? 'mystical' : 'nature',
    });
  }
}

// 7) Classic Medieval Stone Variants (Walls, Pillars, Arches, Stairs, Slabs, VSlabs for core stones)
for (const [base, tex, lbl] of [
  ['cobble', 'cobble', 'Cobblestone'],
  ['mossy_cobble', 'mossy_cobble', 'Mossy Cobblestone'],
  ['stone_bricks', 'stone_bricks', 'Stone Brick'],
  ['mossy_stone_bricks', 'mossy_stone_bricks', 'Mossy Stone Brick'],
  ['cracked_stone_bricks', 'cracked_stone_bricks', 'Cracked Stone Brick'],
  ['granite', 'granite_bricks', 'Granite'],
  ['slate', 'slate_bricks', 'Slate'],
  ['marble', 'marble_bricks', 'Marble'],
  ['obsidian', 'obsidian_bricks', 'Obsidian'],
  ['sandstone', 'sandstone_bricks', 'Sandstone'],
  ['clay_bricks', 'clay_bricks', 'Clay Brick'],
  ['mud_bricks', 'mud_bricks', 'Mud Brick'],
]) {
  def(base + '_slab', { tex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'slab', label: `${lbl} Slab`, cat: 'stone' });
  def(base + '_vslab', { tex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'vslab', label: `${lbl} Vertical Slab`, cat: 'stone' });
  def(base + '_stairs', { tex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'stairs', label: `${lbl} Stairs`, cat: 'stone' });
  def(base + '_wall', { tex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'wall', label: `${lbl} Wall`, cat: 'stone' });
  def(base + '_pillar', { tex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'pillar', label: `${lbl} Pillar`, cat: 'stone' });
  def(base + '_arch', { tex, hardness: 1.8, tool: 'pick', tier: 1, shape: 'arch', label: `${lbl} Archway`, cat: 'stone' });
}

// Plants
def('tall_grass', { tex: 'tall_grass', shape: 'cross', hardness: 0, drop: 'seeds?', cat: 'nature' });
def('flower_red', { tex: 'flower_red', shape: 'cross', hardness: 0, label: 'Red Poppy', cat: 'nature' });
def('flower_yellow', { tex: 'flower_yellow', shape: 'cross', hardness: 0, label: 'Buttercup', cat: 'nature' });
def('flower_blue', { tex: 'flower_blue', shape: 'cross', hardness: 0, label: 'Bluebell', cat: 'nature' });
def('flower_white', { tex: 'flower_white', shape: 'cross', hardness: 0, label: 'Frost Lily', cat: 'nature' });
def('dead_bush', { tex: 'dead_bush', shape: 'cross', hardness: 0, drop: 'stick', cat: 'nature' });
def('mushroom_red', { tex: 'mushroom_red', shape: 'cross', hardness: 0, cat: 'nature' });
def('mushroom_brown', { tex: 'mushroom_brown', shape: 'cross', hardness: 0, cat: 'nature' });
def('fern', { tex: 'fern', shape: 'cross', hardness: 0, drop: null, cat: 'nature' });
def('wheat', { tex: 'wheat', shape: 'cross', hardness: 0, drop: 'wheat_item', cat: 'nature' });
def('sugar_cane', { tex: 'sugar_cane', shape: 'cross', hardness: 0, cat: 'nature' });
def('snow_grass', { tex: 'snow_grass', shape: 'cross', hardness: 0, drop: null, label: 'Frost Grass', cat: 'nature' });

// ---------- Items & Spawn Eggs ----------
export const ITEM_BASE = 16384;
export const ITEMS = [];
export const I = {};
function item(name, o) {
  const id = ITEM_BASE + ITEMS.length;
  const d = Object.assign({
    id, name,
    label: o.label || name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    cat: o.cat || 'tools',
    stack: 64,
  }, o);
  ITEMS.push(d); I[name] = id; return id;
}

const TIERS = [
  ['wood', '#8a6a46', 1, 2, 60],
  ['stone', '#8a8680', 2, 4, 130],
  ['iron', '#d8d8d8', 3, 6, 250],
  ['gold', '#e8b62a', 3, 9, 80],
  ['diamond', '#4cf2ff', 4, 9.5, 1200],
  ['mithril', '#74e0ff', 4, 9, 950],
  ['adamant', '#6ff2e8', 4, 10, 1500],
];
for (const [t, col, tier, speed, dur] of TIERS) {
  item(t + '_pickaxe', { tool: 'pick', tier, speed, dur, color: col, kind: 'pick', stack: 1, damage: 2 + tier * 0.5, cat: 'tools' });
  item(t + '_axe', { tool: 'axe', tier, speed, dur, color: col, kind: 'axe', stack: 1, damage: 3 + tier, cat: 'tools' });
  item(t + '_shovel', { tool: 'shovel', tier, speed, dur, color: col, kind: 'shovel', stack: 1, damage: 1.5 + tier * 0.5, cat: 'tools' });
  item(t + '_sword', { tool: 'sword', tier, speed: 1.5, dur, color: col, kind: 'sword', stack: 1, damage: 4 + tier * 1.5, cat: 'tools' });
}

// Mystical Weapons, Magic Staffs, Elven Bow & Relics
item('arcane_sword', { tool: 'sword', tier: 4, speed: 2, dur: 2000, color: '#a868ff', kind: 'sword', stack: 1, damage: 13, magic: true, spell: 'starlight', label: 'Arcane Runeblade', cat: 'mystical' });
item('frost_blade', { tool: 'sword', tier: 4, speed: 1.8, dur: 1600, color: '#78d8ff', kind: 'sword', stack: 1, damage: 12, magic: true, spell: 'frost', label: 'Frostspire Blade', cat: 'mystical' });
item('ember_blade', { tool: 'sword', tier: 4, speed: 1.8, dur: 1600, color: '#ff7a28', kind: 'sword', stack: 1, damage: 12, magic: true, spell: 'fireball', label: 'Emberfang Blade', cat: 'mystical' });
item('arcane_staff', { tool: 'staff', tier: 4, speed: 1.5, dur: 1200, color: '#64f4ff', kind: 'staff', stack: 1, damage: 9, magic: true, spell: 'starlight', label: 'Staff of Starlight', cat: 'mystical' });
item('frost_staff', { tool: 'staff', tier: 4, speed: 1.5, dur: 1200, color: '#8ad8ff', kind: 'staff', stack: 1, damage: 8, magic: true, spell: 'frost', label: 'Glacier Staff', cat: 'mystical' });
item('ember_staff', { tool: 'staff', tier: 4, speed: 1.5, dur: 1200, color: '#ff7a28', kind: 'staff', stack: 1, damage: 10, magic: true, spell: 'fireball', label: 'Dragonfire Staff', cat: 'mystical' });
item('longbow', { tool: 'bow', tier: 3, speed: 1.4, dur: 450, color: '#9c6e3c', kind: 'bow', stack: 1, damage: 7, spell: 'arrow', label: 'Elven Longbow', cat: 'tools' });
item('arrow', { kind: 'arrow', color: '#dcd8cc', label: 'Iron-Tipped Arrow', cat: 'tools' });
item('recall_stone', { kind: 'orb', color: '#64f2e8', stack: 1, magic: true, recall: true, label: 'Starter Cave Recall Stone', cat: 'mystical' });
item('diamond', { kind: 'gem', color: '#4cf2ff', magic: true, label: 'Diamond', cat: 'ores' });
item('healing_salve', { kind: 'orb', color: '#58f294', food: 6, heal: 10, magic: true, label: 'Starleaf Healing Salve', cat: 'mystical' });
item('mithril_ingot', { kind: 'ingot', color: '#74e0ff', cat: 'ores' });
item('moonstone', { kind: 'gem', color: '#c8d8ff', magic: true, cat: 'mystical' });
item('sunstone', { kind: 'gem', color: '#ffba42', magic: true, cat: 'mystical' });
item('voidstone', { kind: 'gem', color: '#9842ff', magic: true, cat: 'mystical' });
item('golden_apple', { kind: 'apple', color: '#f6cf46', food: 8, heal: 8, magic: true, label: 'Enchanted Golden Apple', cat: 'mystical' });
item('cooked_fish', { kind: 'meat', color: '#8ab4d8', food: 4, label: 'Grilled River Trout', cat: 'nature' });

item('stick', { kind: 'stick', color: '#8a6a46', cat: 'tools' });
item('coal', { kind: 'lump', color: '#26221f', fuel: true, cat: 'ores' });
item('raw_copper', { kind: 'lump', color: '#c06d3c', cat: 'ores' });
item('raw_iron', { kind: 'lump', color: '#cfa785', cat: 'ores' });
item('raw_silver', { kind: 'lump', color: '#d6dde3', cat: 'ores' });
item('raw_gold', { kind: 'lump', color: '#f0c636', cat: 'ores' });
item('copper_ingot', { kind: 'ingot', color: '#d07a44', cat: 'ores' });
item('iron_ingot', { kind: 'ingot', color: '#dcdcdc', cat: 'ores' });
item('silver_ingot', { kind: 'ingot', color: '#eef3f8', cat: 'ores' });
item('gold_ingot', { kind: 'ingot', color: '#f2c438', cat: 'ores' });
item('ruby', { kind: 'gem', color: '#d01e44', cat: 'ores' });
item('sapphire', { kind: 'gem', color: '#2e62e8', cat: 'ores' });
item('emerald', { kind: 'gem', color: '#26c262', cat: 'ores' });
item('adamant', { kind: 'gem', color: '#6ff2e8', cat: 'ores' });
item('ice_crystal', { kind: 'gem', color: '#cdefff', cat: 'mystical' });
item('book', { kind: 'book', color: '#7a2420', cat: 'furniture' });
item('apple', { kind: 'apple', color: '#c0302a', food: 2, cat: 'nature' });
item('bread', { kind: 'bread', color: '#c8954a', food: 3, cat: 'nature' });
item('wheat_item', { kind: 'stick', color: '#d6b450', label: 'Wheat', cat: 'nature' });
item('seeds', { kind: 'lump', color: '#8aa040', label: 'Seeds', cat: 'nature' });
item('raw_mutton', { kind: 'meat', color: '#d06a6a', food: 1, cooks: 'cooked_mutton', cat: 'nature' });
item('cooked_mutton', { kind: 'meat', color: '#8a4a2a', food: 3, cat: 'nature' });
item('raw_beef', { kind: 'meat', color: '#c04848', food: 1, cooks: 'steak', cat: 'nature' });
item('steak', { kind: 'meat', color: '#7a3a1e', food: 4, cat: 'nature' });
item('raw_pork', { kind: 'meat', color: '#e08a8a', food: 1, cooks: 'cooked_pork', cat: 'nature' });
item('cooked_pork', { kind: 'meat', color: '#9a5a32', food: 4, cat: 'nature' });
item('raw_chicken', { kind: 'meat', color: '#e8b4a0', food: 1, cooks: 'cooked_chicken', cat: 'nature' });
item('cooked_chicken', { kind: 'meat', color: '#b07a3a', food: 3, cat: 'nature' });
item('raw_venison', { kind: 'meat', color: '#b04040', food: 1, cooks: 'cooked_venison', cat: 'nature' });
item('cooked_venison', { kind: 'meat', color: '#6e3420', food: 4, cat: 'nature' });
item('rotten_flesh', { kind: 'meat', color: '#6a7a3a', food: 1, poison: true, cat: 'nature' });
item('bone', { kind: 'bone', color: '#e8e4d4', cat: 'tools' });
item('string', { kind: 'string', color: '#e8e8e8', cat: 'tools' });
item('leather', { kind: 'leather', color: '#8a5a32', cat: 'tools' });
item('feather', { kind: 'feather', color: '#f2f2f2', cat: 'tools' });
item('goblin_ear', { kind: 'lump', color: '#6a9a3a', cat: 'tools' });
item('fire_scale', { kind: 'gem', color: '#ff6a20', cat: 'mystical' });
item('frost_scale', { kind: 'gem', color: '#9ad8ff', cat: 'mystical' });
item('golem_core', { kind: 'gem', color: '#7a9a4a', cat: 'mystical' });
item('phantom_membrane', { kind: 'leather', color: '#9aa4c8', cat: 'mystical' });
item('fur', { kind: 'leather', color: '#e8e8ee', cat: 'tools' });

// Creative Spawn Eggs (spawn any 3D creature directly!)
const SPAWN_EGGS = [
  ['sheep', 'Sheep', '#efeae0', '#c8bfa8'],
  ['cow', 'Cow', '#3a2c24', '#efe8dc'],
  ['pig', 'Pig', '#e8a0a0', '#c46e6e'],
  ['chicken', 'Chicken', '#f2f0ea', '#e8a020'],
  ['bird', 'Bird', '#3a78e0', '#ffd050'],
  ['wolf', 'Wolf', '#8a8478', '#d8d0c0'],
  ['white_wolf', 'White Wolf', '#eef2f8', '#98b8e0'],
  ['fire_wolf', 'Fire Wolf', '#321c14', '#ff6a1a'],
  ['cat', 'Cat', '#e8a050', '#6a4424'],
  ['deer', 'Deer', '#9a6a3a', '#e8d8b8'],
  ['llama', 'Llama', '#e8dcc4', '#b8302a'],
  ['bull', 'Bull', '#2a1e18', '#e8e0c8'],
  ['boar', 'Wild Boar', '#4a3628', '#d8ccb8'],
  ['goat', 'Goat', '#e8e4dc', '#8a8070'],
  ['bear', 'Bear', '#5a3a24', '#2a1a10'],
  ['polar_bear', 'Polar Bear', '#f2f4f8', '#b8d4e8'],
  ['villager', 'Villager', '#7a5a34', '#40c878'],
  ['wisp', 'Mystic Wisp', '#58f2ff', '#c888ff'],
  ['zombie', 'Zombie', '#5e8a4a', '#3a6a8a'],
  ['spider', 'Spider', '#2a2420', '#e02020'],
  ['phantom', 'Phantom', '#3a4a7a', '#5aff7a'],
  ['goblin_random', 'Goblin (Random of 35)', '#6a9a3a', '#ffe03a'],
  ['skeleton_random', 'Skeleton (Random of 38)', '#e8e4d4', '#8a8e94'],
  ['earth_golem', 'Earth Golem Boss', '#5a5a4a', '#7aff3a'],
  ['ice_dragon', 'Ice Dragon Boss', '#8ac8f0', '#3a8af0'],
  ['fire_dragon', 'Fire Dragon Boss', '#a8201a', '#ff8820'],
];
for (const [sp, lbl, col, spot] of SPAWN_EGGS) {
  item('egg_' + sp, { kind: 'egg', color: col, spot, spawnSpecies: sp, label: `Spawn ${lbl}`, cat: 'eggs' });
}
// All 35 Individual Goblin Spawn Eggs (7 tribes x 5 roles)
for (const [tn, col, gear] of [['Moss','#6a9a3a','#4a3a24'],['Cave','#7a8a6a','#3a3a3a'],['Frost','#8ab0c0','#d8e8f0'],['Ember','#b8603a','#ff7a28'],['Bog','#5a6a3a','#3a4a2a'],['Stone','#8a8a7a','#5a5a52'],['Shadow','#4a3a5a','#a858ff']]) {
  for (const rn of ['Grunt', 'Archer', 'Shaman', 'Brute', 'Scout']) {
    const sp = 'goblin_' + tn.toLowerCase() + '_' + rn.toLowerCase();
    item('egg_' + sp, { kind: 'egg', color: col, spot: gear, spawnSpecies: sp, label: `Spawn ${tn} Goblin ${rn}`, cat: 'eggs' });
  }
}
// All 38 Individual Skeleton Spawn Eggs (19 lineages x 2 roles)
for (const [ln, bone, armor] of [['Bone','#e8e4d4','#9a9488'],['Frost','#cfe8f4','#7ab0d8'],['Desert','#e0c890','#c8a050'],['Mossy','#b8c49a','#4f7f2e'],['Ash','#6a6660','#2a2622'],['Royal','#ece4c8','#d8a020'],['Sunken','#a8c0b0','#3a6a7a'],['Crypt','#c8c0b0','#4a3a5a'],['Plague','#b0b890','#5a6a2a'],['Blood','#d8b0a8','#8a1a1a'],['Shadow','#5a5468','#1a1424'],['Iron','#d8d4cc','#8a8e94'],['Gilded','#ece0b0','#e8b62a'],['Crystal','#d8f0f8','#6ff2e8'],['Ancient','#c0b498','#7a6a4a'],['Forest','#d0d4b4','#6a4a2a'],['Swamp','#a8a888','#3e4a2a'],['Mountain','#d8d8d8','#5a5a62'],['Lava','#5a3a30','#ff5a1a']]) {
  for (const role of ['Warrior', 'Archer']) {
    const sp = 'skeleton_' + ln.toLowerCase() + '_' + role.toLowerCase();
    item('egg_' + sp, { kind: 'egg', color: bone, spot: armor, spawnSpecies: sp, label: `Spawn ${ln} Skeleton ${role}`, cat: 'eggs' });
  }
}

export function isItem(id) { return id >= ITEM_BASE; }
export function info(id) { return id >= ITEM_BASE ? ITEMS[id - ITEM_BASE] : BLOCKS[id]; }
export function idOf(name) { return B[name] !== undefined ? B[name] : I[name]; }

// ---------- Item Icon Painter ----------
function paintItem(p, d) {
  p.clear();
  const c = hexToRgb(d.color), dark = p.shade(c, -52), light = p.shade(c, 54), wood = [124, 88, 52], woodD = [80, 56, 30];
  const line = (x0, y0, x1, y1, col, w = 2) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) p.px(x + a, y + b, col);
    }
  };
  const disc = (cx, cy, r, col, vari = 20) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) p.px(cx + x, cy + y, p.shade(col, (p.r() - 0.5) * vari - (x + y) * 2));
  };
  switch (d.kind) {
    case 'pick': line(8, 24, 22, 10, woodD, 3); line(7, 23, 21, 9, wood, 2); line(10, 6, 26, 22, dark, 3); line(11, 6, 25, 20, c, 2); line(12, 6, 18, 8, light, 1); break;
    case 'axe': line(8, 26, 22, 8, woodD, 3); line(7, 25, 21, 7, wood, 2); for (let y = 4; y < 16; y++) for (let x = 18; x < 28; x++) if ((x - 18) + (y - 4) * 0.3 < 10 - Math.abs(y - 10) * 0.4) p.px(x, y, p.shade(c, (x - 18) * 4 - 20)); break;
    case 'shovel': line(8, 26, 20, 12, woodD, 3); line(7, 25, 19, 11, wood, 2); disc(23, 8, 5, c, 10); break;
    case 'sword': line(6, 26, 24, 6, dark, 4); line(6, 25, 23, 6, c, 2); line(7, 24, 22, 7, light, 1); line(5, 19, 13, 27, [120, 92, 42], 3); line(3, 28, 7, 24, woodD, 3); break;
    case 'staff': line(6, 27, 22, 10, woodD, 3); line(6, 26, 21, 10, wood, 2); disc(23, 8, 5, c, 14); disc(22, 7, 2, [255, 255, 255], 5); line(18, 12, 26, 12, [232, 192, 68], 2); break;
    case 'bow': line(7, 6, 7, 26, [225, 225, 220], 1); line(7, 6, 19, 10, woodD, 3); line(19, 10, 23, 16, wood, 3); line(23, 16, 19, 22, wood, 3); line(19, 22, 7, 26, woodD, 3); break;
    case 'arrow': line(6, 26, 24, 8, wood, 2); disc(25, 7, 3, [215, 220, 230], 10); line(4, 24, 9, 24, [240, 80, 64], 2); line(8, 28, 8, 23, [240, 80, 64], 2); break;
    case 'orb': disc(16, 16, 9, dark, 16); disc(16, 16, 7, c, 22); disc(13, 12, 3, [255, 255, 255], 8); break;
    case 'stick': line(8, 26, 24, 6, d.color === '#8a6a46' ? woodD : dark, 3); line(8, 25, 23, 6, c, 2); break;
    case 'lump': disc(16, 17, 8, c, 50); disc(12, 13, 3, light, 20); break;
    case 'ingot': for (let y = 12; y < 22; y++) for (let x = 5 + (y - 12) * 0.4; x < 27 - (y - 12) * 0.4; x++) p.px(x | 0, y, p.shade(c, y < 14 ? 42 : (y > 19 ? -40 : (p.r() - 0.5) * 10))); break;
    case 'gem': for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (Math.abs(x) + Math.abs(y) < 10) p.px(16 + x, 16 + y, p.shade(c, (x < 0 ? 34 : -22) + (y < 0 ? 22 : -20))); p.px(13, 12, [255, 255, 255]); p.px(14, 12, [255, 255, 255]); break;
    case 'book': p.rect(7, 6, 18, 22, d.color, 10); p.rect(9, 6, 16, 2, '#ece0c4'); p.rect(7, 6, 3, 22, '#4a1612'); p.rect(14, 12, 6, 4, '#e2b848'); break;
    case 'apple': disc(16, 18, 9, c, 30); disc(12, 14, 2, light, 10); line(16, 4, 17, 10, [90, 60, 30], 2); line(18, 6, 23, 5, [70, 136, 52], 2); break;
    case 'bread': for (let y = 10; y < 24; y++) for (let x = 4; x < 28; x++) if (((x - 16) / 12) ** 2 + ((y - 17) / 7) ** 2 < 1) p.px(x, y, p.shade(c, (17 - y) * 3)); for (const x of [10, 16, 22]) line(x, 12, x + 2, 15, dark, 1); break;
    case 'meat': for (let y = 6; y < 26; y++) for (let x = 6; x < 26; x++) if (((x - 16) / 10) ** 2 + ((y - 15) / 8) ** 2 < 1) p.px(x, y, p.shade(c, (p.r() - 0.5) * 30)); line(20, 20, 27, 27, [242, 236, 222], 3); disc(27, 27, 2, [242, 236, 222], 5); break;
    case 'bone': line(8, 24, 24, 8, c, 3); disc(7, 24, 3, c, 10); disc(10, 27, 3, c, 10); disc(24, 6, 3, c, 10); disc(27, 9, 3, c, 10); break;
    case 'string': for (let i = 0; i < 26; i++) p.px(4 + i, 16 + Math.round(Math.sin(i * 0.5) * 5), c); break;
    case 'leather': for (let y = 6; y < 26; y++) for (let x = 6; x < 26; x++) if (Math.abs(x - 16) + Math.abs(y - 16) * 0.7 < 11) p.px(x, y, p.shade(c, (p.r() - 0.5) * 30)); break;
    case 'feather': line(8, 26, 22, 6, [205, 205, 210], 1); for (let i = 0; i < 14; i++) { line(9 + i, 24 - i * 1.4, 12 + i, 26 - i * 1.4, c, 1); line(9 + i, 24 - i * 1.4, 7 + i, 20 - i * 1.4, c, 1); } break;
    case 'egg': {
      const sp = hexToRgb(d.spot || '#ffffff');
      for (let y = 4; y < 29; y++) for (let x = 6; x < 26; x++) {
        const ny = (y - 17) / 12, nx = (x - 16) / (9.5 - ny * 2.2);
        const r2 = nx * nx + ny * ny;
        if (r2 <= 1) {
          const border = r2 > 0.82;
          p.px(x, y, border ? dark : p.shade(c, (x < 15 ? 24 : -18) + (y < 14 ? 14 : -12)));
        }
      }
      disc(13, 13, 2, sp, 10); disc(19, 18, 2, sp, 10); disc(14, 22, 1, sp, 10);
      p.px(12, 10, [255, 255, 255]);
      break;
    }
  }
}

// ---------- Build Atlases ----------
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
  for (const d of BLOCKS) {
    d.faces = d.tex.map(t => {
      if (index[t] === undefined) { console.warn('missing tile', t); return 0; }
      return index[t];
    });
    d.frontTile = d.front ? index[d.front] : -1;
  }
  const ic = document.createElement('canvas');
  ic.width = ATLAS_COLS * TILE; ic.height = Math.ceil(ITEMS.length / ATLAS_COLS) * TILE;
  const ictx = ic.getContext('2d');
  ITEMS.forEach((d, i) => {
    const p = new Painter(ictx, (i % ATLAS_COLS) * TILE, ((i / ATLAS_COLS) | 0) * TILE, 5000 + i * 31);
    paintItem(p, d); p.done(); d.icon = i;
  });
  return { canvas, rows, index, itemCanvas: ic, cols: ATLAS_COLS, tileCount: names.length };
}

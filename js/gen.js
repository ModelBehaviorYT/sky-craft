// Terrain generation: biomes, caves, ores, trees, plants. Pure data, no three.js.
import { Simplex, mulberry32, hash2, hash3 } from './noise.js';
import { B } from './blocks.js';
import { structuresForChunk } from './structures.js';

export const CS = 16;          // chunk size x/z
export const H = 192;          // world height
export const SEA = 46;

export const BIOME = { OCEAN: 0, PLAINS: 1, FOREST: 2, DARK_FOREST: 3, TUNDRA: 4, SNOW: 5, MOUNTAINS: 6, PEAKS: 7, DESERT: 8, REDWOOD: 9, BEACH: 10 };
export const BIOME_NAMES = ['Ocean', 'Plains', 'Forest', 'Dark Forest', 'Tundra', 'Snowfields', 'Mountains', 'Snowy Peaks', 'Desert', 'Redwood Forest', 'Beach'];

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Generator {
  constructor(seed) {
    this.seed = seed;
    this.nCont = new Simplex(seed + 1);
    this.nTemp = new Simplex(seed + 2);
    this.nMoist = new Simplex(seed + 3);
    this.nHill = new Simplex(seed + 4);
    this.nMount = new Simplex(seed + 5);
    this.nRidge = new Simplex(seed + 6);
    this.nCave1 = new Simplex(seed + 7);
    this.nCave2 = new Simplex(seed + 8);
    this.nCave3 = new Simplex(seed + 9);
    this.nDetail = new Simplex(seed + 10);
    this.nRed = new Simplex(seed + 11);
    this.colCache = new Map();
  }

  // returns {h, biome, temp, moist}
  column(x, z) {
    const key = x * 100003 + z;
    const c0 = this.colCache.get(key);
    if (c0) return c0;
    const cont = this.nCont.fbm2(x / 900, z / 900, 3) * 1.2 + 0.15;
    const temp = this.nTemp.fbm2(x / 1100 + 50, z / 1100, 2) * 1.3;
    const moist = this.nMoist.fbm2(x / 800, z / 800 + 70, 2) * 1.3;
    const hills = this.nHill.fbm2(x / 140, z / 140, 4);
    const detail = this.nDetail.fbm2(x / 30, z / 30, 2);
    const mraw = this.nMount.fbm2(x / 520, z / 520, 3) * 1.25;
    const mf = smooth(0.25, 0.65, mraw) * smooth(-0.1, 0.15, cont);
    const ridge = 1 - Math.abs(this.nRidge.fbm2(x / 180, z / 180, 4));
    const red = this.nRed.fbm2(x / 400 + 9, z / 400, 2);

    let h = SEA + 6 + cont * 14 + hills * 7 + detail * 1.5;
    h += mf * (ridge * ridge * 78 + 12);
    const desert = temp > 0.42 && moist < 0.05;
    if (desert) h = SEA + 5 + (h - SEA - 5) * 0.55 + Math.abs(this.nDetail.noise2(x / 60, z / 60)) * 5;
    if (cont < -0.22) h = SEA - 4 + (cont + 0.22) * 60 + hills * 4; // ocean floor
    h = Math.max(4, Math.min(H - 30, Math.round(h)));

    let biome;
    if (h < SEA - 1) biome = BIOME.OCEAN;
    else if (mf > 0.45 && h > SEA + 62) biome = BIOME.PEAKS;
    else if (mf > 0.35 && h > SEA + 30) biome = BIOME.MOUNTAINS;
    else if (h <= SEA + 1 && !desert) biome = BIOME.BEACH;
    else if (temp < -0.5) biome = BIOME.SNOW;
    else if (temp < -0.25) biome = BIOME.TUNDRA;
    else if (desert) biome = BIOME.DESERT;
    else if (red > 0.32 && moist > -0.1 && temp < 0.4) biome = BIOME.REDWOOD;
    else if (moist > 0.38) biome = BIOME.DARK_FOREST;
    else if (moist > 0.05) biome = BIOME.FOREST;
    else biome = BIOME.PLAINS;
    const r = { h, biome, temp, moist };
    if (this.colCache.size > 60000) this.colCache.clear();
    this.colCache.set(key, r);
    return r;
  }

  // spawn search: land near origin
  findSpawn() {
    for (let r = 0; r < 4000; r += 24) {
      const steps = Math.max(1, Math.floor(r / 12));
      for (let i = 0; i < steps; i++) {
        const a = i / steps * Math.PI * 2, x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r);
        const c = this.column(x, z);
        if ((c.biome === BIOME.PLAINS || c.biome === BIOME.FOREST) && c.h > SEA + 4 && c.h < SEA + 26) {
          // need flat-ish ground
          let ok = true;
          for (const [dx, dz] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) if (Math.abs(this.column(x + dx, z + dz).h - c.h) > 4) ok = false;
          if (ok) return { x, z, h: c.h };
        }
      }
    }
    return { x: 0, z: 0, h: this.column(0, 0).h };
  }

  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H);
    const X0 = cx * CS, Z0 = cz * CS;
    const idx = (x, y, z) => x + CS * (z + CS * y);
    const cols = new Array(CS * CS);
    let maxH = 0;
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) { const c = this.column(X0 + x, Z0 + z); cols[x + z * CS] = c; if (c.h > maxH) maxH = c.h; }

    // cave noise on a coarse grid (4 xz, 4 y) then trilinear interp
    const GX = 5, GY = (H >> 2) + 1;
    const grid1 = new Float32Array(GX * GX * GY), grid2 = new Float32Array(GX * GX * GY), grid3 = new Float32Array(GX * GX * GY);
    const topY = Math.min(H - 1, maxH + 2) >> 2;
    for (let gy = 0; gy <= topY + 1 && gy < GY; gy++) for (let gz = 0; gz < GX; gz++) for (let gx = 0; gx < GX; gx++) {
      const wx = X0 + gx * 4, wy = gy * 4, wz = Z0 + gz * 4, i = gx + GX * (gz + GX * gy);
      grid1[i] = this.nCave1.noise3(wx / 48, wy / 30, wz / 48);
      grid2[i] = this.nCave2.noise3(wx / 48, wy / 30, wz / 48);
      grid3[i] = this.nCave3.noise3(wx / 80, wy / 40, wz / 80);
    }
    const samp = (g, x, y, z) => {
      const fx = x / 4, fy = y / 4, fz = z / 4;
      const x0 = fx | 0, y0 = fy | 0, z0 = fz | 0, tx = fx - x0, ty = fy - y0, tz = fz - z0;
      const I = (a, b, c) => g[a + GX * (c + GX * b)];
      const c00 = I(x0, y0, z0) * (1 - tx) + I(x0 + 1, y0, z0) * tx;
      const c10 = I(x0, y0 + 1, z0) * (1 - tx) + I(x0 + 1, y0 + 1, z0) * tx;
      const c01 = I(x0, y0, z0 + 1) * (1 - tx) + I(x0 + 1, y0, z0 + 1) * tx;
      const c11 = I(x0, y0 + 1, z0 + 1) * (1 - tx) + I(x0 + 1, y0 + 1, z0 + 1) * tx;
      return (c00 * (1 - ty) + c10 * ty) * (1 - tz) + (c01 * (1 - ty) + c11 * ty) * tz;
    };

    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const c = cols[x + z * CS], h = c.h, b = c.biome, wx = X0 + x, wz = Z0 + z;
      const cold = b === BIOME.SNOW || b === BIOME.TUNDRA || b === BIOME.PEAKS;
      let top, filler, fillDepth = 3;
      switch (b) {
        case BIOME.OCEAN: top = h < SEA - 12 ? B.gravel : B.sand; filler = B.sand; break;
        case BIOME.BEACH: top = B.sand; filler = B.sand; fillDepth = 4; break;
        case BIOME.DESERT: top = B.sand; filler = B.sand; fillDepth = 5; break;
        case BIOME.SNOW: top = B.snowy_grass; filler = B.dirt; break;
        case BIOME.TUNDRA: top = B.tundra_grass; filler = B.dirt; break;
        case BIOME.DARK_FOREST: top = hash2(wx, wz, 5) < 0.25 ? B.podzol : B.dark_grass; filler = B.dirt; break;
        case BIOME.REDWOOD: top = hash2(wx, wz, 6) < 0.35 ? B.podzol : B.grass; filler = B.dirt; break;
        case BIOME.MOUNTAINS: top = h > SEA + 52 ? (hash2(wx, wz, 3) < .5 ? B.stone : B.gravel) : (h > SEA + 40 ? B.stone : B.grass); filler = h > SEA + 40 ? B.stone : B.dirt; break;
        case BIOME.PEAKS: top = B.snow_block; filler = B.packed_ice; fillDepth = 2; break;
        default: top = B.grass; filler = B.dirt;
      }
      for (let y = 0; y <= Math.max(h, SEA); y++) {
        let id;
        if (y === 0) id = B.bedrock;
        else if (y <= 2 && hash3(wx, y, wz, 1) < 0.5) id = B.bedrock;
        else if (y < h - fillDepth) {
          id = B.stone;
          if (b === BIOME.DESERT && y > h - 12) id = B.sandstone;
          else if (y < 20 && hash3(wx >> 2, y >> 2, wz >> 2, 9) < 0.15) id = B.slate;
          else if (hash3(wx >> 3, y >> 3, wz >> 3, 11) < 0.06) id = B.granite;
        }
        else if (y < h) id = filler;
        else if (y === h) id = top;
        else id = y <= SEA ? (cold && y === SEA ? B.ice : B.water) : 0;
        if (id === B.water && y === SEA && b !== BIOME.OCEAN && b !== BIOME.BEACH && cold) id = B.ice;

        // caves
        if (id !== 0 && id !== B.water && id !== B.ice && id !== B.bedrock && y > 3 && y <= h) {
          const underSea = h < SEA + 2;
          if (!(underSea && y > h - 8)) {
            const surfFade = y > h - 4 ? 0.6 : 1;
            const n1 = samp(grid1, x, y, z), n2 = samp(grid2, x, y, z);
            const sp = Math.abs(n1) < 0.075 * surfFade && Math.abs(n2) < 0.075 * surfFade;
            const deep = y < 58 ? 1 : smooth(90, 58, y);
            const mass = samp(grid3, x, y, z) > 0.58 - (1 - deep) * -0.5 && y < h - 6;
            if (sp || mass) id = y < 11 ? B.lava : 0;
          }
        }
        data[idx(x, y, z)] = id;
      }
      // ice caves: cold columns turn cave-adjacent stone into ice
      if (cold) {
        for (let y = 4; y < h - 4; y++) {
          const i = idx(x, y, z);
          if (data[i] !== B.stone) continue;
          const up = data[i + CS * CS], dn = data[i - CS * CS];
          if (up === 0 || dn === 0) data[i] = hash3(wx, y, wz, 4) < 0.3 ? B.blue_ice : B.packed_ice;
          else if (hash3(wx, y, wz, 8) < 0.004) data[i] = B.ice_crystal_ore;
        }
      }
    }

    // ore veins
    const rnd = mulberry32((cx * 73856093) ^ (cz * 19349663) ^ this.seed);
    const ORES = [
      [B.coal_ore, 22, 8, 4, 130], [B.copper_ore, 10, 6, 10, 90], [B.iron_ore, 12, 6, 4, 70], [B.silver_ore, 5, 5, 4, 45],
      [B.gold_ore, 4, 5, 4, 34], [B.ruby_ore, 2, 4, 4, 24], [B.sapphire_ore, 2, 4, 4, 24], [B.emerald_ore, 1.2, 3, 30, 140], [B.adamant_ore, 1, 3, 4, 16],
    ];
    for (const [ore, tries, size, ymin, ymax] of ORES) {
      let n = Math.floor(tries + rnd());
      for (let t = 0; t < n; t++) {
        let x = rnd() * CS, y = ymin + rnd() * (ymax - ymin), z = rnd() * CS;
        const len = 1 + rnd() * size;
        for (let s = 0; s < len; s++) {
          const xi = x | 0, yi = y | 0, zi = z | 0;
          if (xi >= 0 && xi < CS && zi >= 0 && zi < CS && yi > 0 && yi < H) {
            const i = idx(xi, yi, zi);
            if (data[i] === B.stone || data[i] === B.slate || data[i] === B.granite) data[i] = ore;
          }
          x += rnd() * 2 - 1; y += rnd() * 2 - 1; z += rnd() * 2 - 1;
        }
      }
    }

    const set = (wx, wy, wz, id, replace = true) => {
      const x = wx - X0, z = wz - Z0;
      if (x < 0 || x >= CS || z < 0 || z >= CS || wy < 1 || wy >= H) return;
      const i = idx(x, wy, z);
      if (!replace && data[i] !== 0 && data[i] !== B.water) return;
      data[i] = id;
    };
    const get = (wx, wy, wz) => { const x = wx - X0, z = wz - Z0; if (x < 0 || x >= CS || z < 0 || z >= CS || wy < 0 || wy >= H) return -1; return data[idx(x, wy, z)]; };

    // trees + plants (columns with margin so canopies cross chunk borders)
    const M = 7;
    for (let z = -M; z < CS + M; z++) for (let x = -M; x < CS + M; x++) {
      const wx = X0 + x, wz = Z0 + z;
      const c = this.column(wx, wz);
      const r = hash2(wx, wz, this.seed + 77);
      const inside = x >= 0 && x < CS && z >= 0 && z < CS;
      const groundY = c.h;
      if (inside) {
        const g = get(wx, groundY, wz);
        if (!(g === B.grass || g === B.dark_grass || g === B.podzol || g === B.sand || g === B.snowy_grass || g === B.tundra_grass || g === B.snow_block)) continue;
        if (get(wx, groundY + 1, wz) !== 0) continue;
      } else if (c.h <= SEA) continue;
      if (c.h <= SEA && c.biome !== BIOME.DESERT) continue;
      this.decorate(c, wx, groundY, wz, r, set, inside);
    }

    // structures
    structuresForChunk(this, cx, cz, set, get);
    return data;
  }

  decorate(c, x, y, z, r, set, inside) {
    const b = c.biome, s = this.seed;
    const r2 = hash2(x, z, s + 13), r3 = hash2(x, z, s + 29);
    const tree = (kind, rr) => TREES[kind](x, y + 1, z, set, rr);
    switch (b) {
      case BIOME.PLAINS:
        if (r < 0.004) tree(r2 < 0.7 ? 'oak' : 'beech', r3);
        else if (inside && r < 0.2) set(x, y + 1, z, r2 < 0.85 ? B.tall_grass : (r3 < .4 ? B.flower_red : r3 < .7 ? B.flower_yellow : B.flower_blue), false);
        else if (inside && r < 0.202) set(x, y + 1, z, B.wheat, false);
        break;
      case BIOME.FOREST:
        if (r < 0.035) { const k = r2 < 0.45 ? 'oak' : r2 < 0.65 ? 'birch' : r2 < 0.78 ? 'maple' : r2 < 0.88 ? 'ash' : r2 < 0.96 ? 'beech' : r2 < .98 ? 'azure' : 'amber'; tree(k, r3); }
        else if (inside && r < 0.2) set(x, y + 1, z, r2 < 0.75 ? B.tall_grass : r2 < .9 ? B.fern : B.flower_white, false);
        break;
      case BIOME.DARK_FOREST:
        if (r < 0.06) tree(r2 < 0.6 ? 'timber' : (r2 < .85 ? 'darkoak' : 'willow'), r3);
        else if (inside && r < 0.14) set(x, y + 1, z, r2 < 0.5 ? B.fern : r2 < 0.75 ? B.mushroom_red : B.mushroom_brown, false);
        break;
      case BIOME.REDWOOD:
        if (r < 0.006) tree('redwood_giant', r3);
        else if (r < 0.018) tree('redwood', r3);
        else if (r < 0.026) tree('spruce', r3);
        else if (inside && r < 0.18) set(x, y + 1, z, r2 < 0.7 ? B.fern : B.tall_grass, false);
        break;
      case BIOME.TUNDRA:
        if (r < 0.008) tree('spruce', r3);
        else if (inside && r < 0.12) set(x, y + 1, z, B.snow_grass, false);
        break;
      case BIOME.SNOW:
        if (r < 0.006) tree('spruce_snow', r3);
        else if (inside && r < 0.03) set(x, y + 1, z, B.flower_white, false);
        break;
      case BIOME.MOUNTAINS:
        if (y < SEA + 42 && r < 0.012) tree(r2 < .6 ? 'spruce' : 'cedar', r3);
        else if (inside && y < SEA + 40 && r < 0.08) set(x, y + 1, z, B.tall_grass, false);
        break;
      case BIOME.DESERT:
        if (inside && r < 0.006) { const hh = 1 + (r2 * 3 | 0); for (let i = 1; i <= hh; i++) set(x, y + i, z, B.cactus); }
        else if (inside && r < 0.012) set(x, y + 1, z, B.dead_bush, false);
        else if (r > 0.9995) tree('palm', r3);
        break;
      case BIOME.BEACH:
        if (r < 0.004) tree('palm', r3);
        else if (inside && r < 0.01) set(x, y + 1, z, B.sugar_cane, false);
        break;
    }
  }
}

// ---------- trees ----------
function blob(set, cx, cy, cz, rx, ry, rz, leaf, rnd) {
  for (let y = -ry; y <= ry; y++) for (let z = -rz; z <= rz; z++) for (let x = -rx; x <= rx; x++) {
    const d = (x * x) / (rx * rx + .5) + (y * y) / (ry * ry + .5) + (z * z) / (rz * rz + .5);
    if (d <= 1 && (d < 0.7 || hash3(cx + x, cy + y, cz + z, 3) < 0.7)) set(cx + x, cy + y, cz + z, leaf, false);
  }
}
function trunk(set, x, y, z, h, log) { for (let i = 0; i < h; i++) set(x, y + i, z, log); }
function cone(set, x, y, z, h, rMax, leaf) {
  for (let i = 0; i < h; i++) {
    const rr = Math.max(0, Math.round(rMax * (1 - i / h) + ((i % 2) ? 0 : 0.6)));
    for (let dz = -rr; dz <= rr; dz++) for (let dx = -rr; dx <= rr; dx++) if (dx * dx + dz * dz <= rr * rr + 0.5) set(x + dx, y + i, z + dz, leaf, false);
  }
  set(x, y + h, z, leaf, false);
}
const TREES = {
  oak(x, y, z, set, r) { const h = 4 + (r * 3 | 0); trunk(set, x, y, z, h, B.oak_log); blob(set, x, y + h, z, 3, 2, 3, B.oak_leaves); },
  beech(x, y, z, set, r) { const h = 5 + (r * 3 | 0); trunk(set, x, y, z, h, B.beech_log); blob(set, x, y + h, z, 3, 3, 3, B.beech_leaves); },
  birch(x, y, z, set, r) { const h = 6 + (r * 3 | 0); trunk(set, x, y, z, h, B.birch_log); blob(set, x, y + h - 1, z, 2, 3, 2, B.birch_leaves); },
  maple(x, y, z, set, r) { const h = 5 + (r * 2 | 0); trunk(set, x, y, z, h, B.maple_log); blob(set, x, y + h, z, 3, 3, 3, B.maple_leaves); },
  ash(x, y, z, set, r) { const h = 6 + (r * 3 | 0); trunk(set, x, y, z, h, B.ash_log); blob(set, x, y + h, z, 2, 2, 2, B.ash_leaves); blob(set, x, y + h - 2, z, 3, 1, 3, B.ash_leaves); },
  azure(x, y, z, set, r) { const h = 6 + (r * 3 | 0); trunk(set, x, y, z, h, B.azure_log); blob(set, x, y + h, z, 3, 2, 3, B.azure_leaves); },
  amber(x, y, z, set, r) { const h = 5 + (r * 3 | 0); trunk(set, x, y, z, h, B.amber_log); blob(set, x, y + h, z, 3, 3, 3, B.amber_leaves); },
  timber(x, y, z, set, r) {
    const h = 7 + (r * 4 | 0);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) trunk(set, x + a, y, z + b, h, B.timber_log);
    blob(set, x, y + h, z, 5, 3, 5, B.timber_leaves); blob(set, x + 1, y + h + 2, z + 1, 3, 2, 3, B.timber_leaves);
  },
  darkoak(x, y, z, set, r) { const h = 5 + (r * 2 | 0); trunk(set, x, y, z, h, B.spruce_log); blob(set, x, y + h, z, 4, 2, 4, B.timber_leaves); },
  willow(x, y, z, set, r) {
    const h = 6 + (r * 2 | 0); trunk(set, x, y, z, h, B.willow_log); blob(set, x, y + h, z, 4, 2, 4, B.willow_leaves);
    for (let a = 0; a < 12; a++) { const dx = Math.round(Math.cos(a) * 4), dz = Math.round(Math.sin(a) * 4); for (let i = 0; i < 3 + (a % 3); i++) set(x + dx, y + h - i, z + dz, B.willow_leaves, false); }
  },
  spruce(x, y, z, set, r) { const h = 8 + (r * 6 | 0); trunk(set, x, y, z, h, B.spruce_log); cone(set, x, y + 2, z, h - 1, 3, B.spruce_leaves); },
  spruce_snow(x, y, z, set, r) { const h = 7 + (r * 5 | 0); trunk(set, x, y, z, h, B.spruce_log); cone(set, x, y + 2, z, h - 1, 3, B.spruce_leaves); set(x, y + h + 1, z, B.snow_block, false); },
  cedar(x, y, z, set, r) { const h = 6 + (r * 4 | 0); trunk(set, x, y, z, h, B.cedar_log); blob(set, x, y + h, z, 3, 1, 3, B.cedar_leaves); blob(set, x, y + h - 3, z, 4, 1, 4, B.cedar_leaves); },
  palm(x, y, z, set, r) {
    const h = 6 + (r * 4 | 0); let px = x;
    for (let i = 0; i < h; i++) { if (i > 3 && i % 3 === 0) px += 1; set(px, y + i, z, B.palm_log); }
    const ty = y + h;
    set(px, ty, z, B.palm_leaves);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 1; i <= 4; i++) set(px + dx * i, ty - (i > 2 ? 1 : 0), z + dz * i, B.palm_leaves, false);
  },
  redwood(x, y, z, set, r) {
    // tall 2x2 redwood, 45-70 blocks
    const h = 45 + (r * 25 | 0);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) trunk(set, x + a, y, z + b, h, B.redwood_log);
    for (let i = Math.floor(h * 0.45); i < h + 3; i += 3) {
      const t = (i - h * 0.45) / (h * 0.55), rr = Math.max(1, Math.round(5 * (1 - t) + 1));
      blob(set, x, y + i, z, rr, 1, rr, B.redwood_leaves);
    }
  },
  redwood_giant(x, y, z, set, r) {
    // 3x3 trunk with red heartwood core, 85-100 blocks tall
    const h = 85 + (r * 16 | 0);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) trunk(set, x + a, y, z + b, h, (a === 0 && b === 0) ? B.redwood_heart : B.redwood_log);
    // buttress roots
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) trunk(set, x + dx, y - 1, z + dz, 4, B.redwood_log);
    for (let i = Math.floor(h * 0.5); i < h + 4; i += 3) {
      const t = (i - h * 0.5) / (h * 0.5), rr = Math.max(2, Math.round(8 * (1 - t) + 1));
      blob(set, x, y + i, z, rr, 1, rr, B.redwood_leaves);
      if (i % 6 === 0) { const a = i * 1.7, dx = Math.round(Math.cos(a) * rr), dz = Math.round(Math.sin(a) * rr); for (let k = 1; k < rr; k++) set(x + Math.round(Math.cos(a) * k), y + i - 1, z + Math.round(Math.sin(a) * k), B.redwood_log); }
    }
    set(x, y + h, z, B.redwood_log);
  },
};

// SURGE Structures: starter cave, 30 village styles, 3 castle types, ice castle, kneeling king, shipwrecks, camps, pyramid, temple, floating arcane shrines.
import { B } from './blocks.js';
import { mulberry32 } from './noise.js';

const CELL = 176;
let G = null;

// 30 distinct medieval & Hytale-inspired village styles
export const VILLAGE_STYLES = [
  ['Oakvale', 'plains', 'plaster', 'oak_log', 'thatch', 'oak_planks', 'gravel', 'oak_planks', '#7a5a34'],
  ['Thornbury', 'plains', 'timber_frame', 'timber_log', 'roof_tiles', 'timber_planks', 'gravel', 'cobble', '#6e2a24'],
  ['Millbrook', 'plains', 'cobble', 'oak_log', 'thatch', 'oak_planks', 'gravel', 'hay_bale', '#5a6e2a'],
  ['Kingsreach', 'plains', 'stone_bricks', 'timber_log', 'slate_roof', 'polished_stone', 'cobble', 'wool_red', '#2a3e7a'],
  ['Greenhollow', 'forest', 'oak_planks', 'oak_log', 'oak_leaves', 'oak_planks', 'podzol', 'moss_block', '#3e6e2a'],
  ['Birchwick', 'forest', 'birch_planks', 'birch_log', 'roof_tiles', 'birch_planks', 'gravel', 'birch_planks', '#d4c49a'],
  ['Mapleford', 'forest', 'maple_planks', 'maple_log', 'thatch', 'maple_planks', 'gravel', 'wool_red', '#a8452a'],
  ['Ashbourne', 'forest', 'ash_planks', 'ash_log', 'slate_roof', 'ash_planks', 'gravel', 'cobble', '#6a6a72'],
  ['Wisteriagrove', 'forest', 'wisteria_planks', 'wisteria_log', 'slate_roof', 'wisteria_planks', 'gravel', 'moonflower', '#9254c4'],
  ['Gloomwood', 'dark', 'timber_planks', 'timber_log', 'slate_roof', 'timber_planks', 'podzol', 'mossy_cobble', '#3a2a3e'],
  ['Willowmarsh', 'dark', 'willow_planks', 'willow_log', 'thatch', 'willow_planks', 'podzol', 'enchanted_moss', '#4e5e3a'],
  ['Shadowfen', 'dark', 'mossy_cobble', 'spruce_log', 'slate_roof', 'spruce_planks', 'podzol', 'glow_mushroom', '#2e2e3a'],
  ['Frostholm', 'snow', 'spruce_planks', 'spruce_log', 'slate_roof', 'spruce_planks', 'snow_block', 'wool_white', '#3a5a8a'],
  ['Icemoor', 'snow', 'packed_ice', 'spruce_log', 'ice_bricks', 'spruce_planks', 'snow_block', 'blue_ice', '#8ab4e0'],
  ['Wintervale', 'snow', 'stone_bricks', 'spruce_log', 'snow_block', 'spruce_planks', 'gravel', 'wool_blue', '#e0e8f0'],
  ['Tundraheim', 'tundra', 'cobble', 'spruce_log', 'thatch', 'spruce_planks', 'gravel', 'hay_bale', '#7a6a4a'],
  ['Elkhaven', 'tundra', 'spruce_planks', 'spruce_log', 'roof_tiles', 'spruce_planks', 'gravel', 'wool_brown', '#6e4a2c'],
  ['Sandmere', 'desert', 'sandstone', 'palm_log', 'sandstone_bricks', 'sandstone', 'sand', 'chiseled_sandstone', '#d8b060'],
  ['Sunspire', 'desert', 'sandstone_bricks', 'palm_log', 'chiseled_sandstone', 'sandstone', 'red_sand', 'gold_block', '#e8c040'],
  ['Dunewatch', 'desert', 'plaster', 'drywood_log', 'wool_white', 'sandstone', 'sand', 'wool_red', '#c8452a'],
  ['Oasis Rest', 'desert', 'sandstone', 'palm_log', 'palm_leaves', 'palm_planks', 'sand', 'wool_blue', '#2a6ab8'],
  ['Redhaven', 'redwood', 'redwood_planks', 'redwood_log', 'roof_tiles', 'redwood_planks', 'podzol', 'redwood_heart', '#8e2a1c'],
  ['Talltimber', 'redwood', 'redwood_planks', 'fir_log', 'slate_roof', 'spruce_planks', 'podzol', 'fern', '#5e3a2a'],
  ['Cedarpeak', 'mountain', 'cedar_planks', 'cedar_log', 'slate_roof', 'cedar_planks', 'gravel', 'cobble', '#9a5a3a'],
  ['Stonegate', 'mountain', 'cobble', 'spruce_log', 'slate_roof', 'polished_stone', 'cobble', 'iron_block', '#5a5a62'],
  ['Highcrag', 'mountain', 'stone_bricks', 'timber_log', 'roof_tiles', 'stone_slab', 'gravel', 'arcane_lantern', '#7a3a2a'],
  ['Saltcove', 'beach', 'plaster', 'palm_log', 'thatch', 'palm_planks', 'sand', 'wool_blue', '#2a7a9a'],
  ['Amberglade', 'forest', 'amber_planks', 'amber_log', 'roof_tiles', 'amber_planks', 'gravel', 'amber_leaves', '#d89a2a'],
  ['Azurewood', 'forest', 'azure_planks', 'azure_log', 'slate_roof', 'azure_planks', 'gravel', 'azure_leaves', '#4a7ec2'],
  ['Granitehold', 'plains', 'granite', 'timber_log', 'slate_roof', 'polished_stone', 'gravel', 'wool_green', '#4a7a34'],
];

const BIOME_GROUP = { 1: 'plains', 2: 'forest', 3: 'dark', 4: 'tundra', 5: 'snow', 6: 'mountain', 7: 'snow', 8: 'desert', 9: 'redwood', 10: 'beach' };

export const STRUCT_RADIUS = {
  village: 46, castle: 26, ice_castle: 28, kneeling_king: 16,
  shipwreck: 14, camp: 10, pyramid: 18, temple: 14, ruin: 8,
  goblin_camp: 12, arcane_shrine: 12,
  ancient_library: 14, watchtower: 10, mountain_fortress: 22,
  abandoned_mine: 18, underground_ruins: 14,
};

const cellCache = new Map();
export function structureInCell(gen, rx, rz) {
  const key = rx + ',' + rz + ',' + gen.seed;
  if (cellCache.has(key)) return cellCache.get(key);
  const r = mulberry32((rx * 92837111) ^ (rz * 689287499) ^ gen.seed);
  let res = null;
  const x = rx * CELL + 24 + Math.floor(r() * (CELL - 48));
  const z = rz * CELL + 24 + Math.floor(r() * (CELL - 48));
  const c = gen.column(x, z), roll = r();
  const b = c.biome;
  const sp = gen.spawn;
  const nearSpawn = sp && Math.hypot(x - sp.x, z - sp.z) < 70;
  if (!nearSpawn && roll < 0.82) {
    let type = null;
    const q = r();
    if (b === 0) type = q < 0.7 ? 'shipwreck' : null;
    else if (b === 10) type = q < 0.5 ? 'shipwreck' : 'village';
    else if (b === 8) type = q < 0.34 ? 'pyramid' : q < 0.66 ? 'village' : q < 0.84 ? 'watchtower' : 'camp';
    else if (b === 5 || b === 7) type = q < 0.36 ? 'ice_castle' : q < 0.62 ? 'mountain_fortress' : q < 0.84 ? 'village' : 'kneeling_king';
    else if (b === 4) type = q < 0.22 ? 'ice_castle' : q < 0.52 ? 'village' : q < 0.72 ? 'watchtower' : q < 0.88 ? 'kneeling_king' : 'camp';
    else if (b === 3) type = q < 0.28 ? 'temple' : q < 0.50 ? 'goblin_camp' : q < 0.68 ? 'ancient_library' : q < 0.84 ? 'village' : 'underground_ruins';
    else if (b === 6) type = q < 0.28 ? 'mountain_fortress' : q < 0.48 ? 'castle' : q < 0.64 ? 'abandoned_mine' : q < 0.78 ? 'kneeling_king' : q < 0.90 ? 'watchtower' : 'arcane_shrine';
    else if (b === 9) type = q < 0.32 ? 'village' : q < 0.52 ? 'ancient_library' : q < 0.70 ? 'temple' : q < 0.85 ? 'abandoned_mine' : 'arcane_shrine';
    else type = q < 0.28 ? 'village' : q < 0.42 ? 'castle' : q < 0.54 ? 'ancient_library' : q < 0.64 ? 'watchtower' : q < 0.74 ? 'kneeling_king' : q < 0.82 ? 'arcane_shrine' : q < 0.90 ? 'abandoned_mine' : q < 0.96 ? 'underground_ruins' : 'camp';

    if (type) {
      res = { type, x, z, y: c.h, biome: b, seed: Math.floor(r() * 1e9) };
      if (type === 'village') {
        const grp = BIOME_GROUP[b] || 'plains';
        const opts = VILLAGE_STYLES.map((s, i) => [s, i]).filter(([s]) => s[1] === grp);
        const pick = opts.length ? opts[Math.floor(r() * opts.length)][1] : 0;
        res.style = pick; res.name = VILLAGE_STYLES[pick][0];
      }
      if (type === 'castle') {
        res.castleKind = ['stonewatch', 'arcane_citadel', 'obsidian_keep'][Math.floor(r() * 3)];
      }
      if (type === 'shipwreck' && b === 0 && c.h > 44) res = null;
    }
  }
  cellCache.set(key, res);
  return res;
}

export function structuresNear(gen, x, z, range) {
  const out = [];
  const r0x = Math.floor((x - range) / CELL), r1x = Math.floor((x + range) / CELL);
  const r0z = Math.floor((z - range) / CELL), r1z = Math.floor((z + range) / CELL);
  for (let rx = r0x; rx <= r1x; rx++) for (let rz = r0z; rz <= r1z; rz++) {
    const s = structureInCell(gen, rx, rz);
    if (s) out.push(s);
  }
  if (gen.spawn) out.push({ type: 'starter_cave', x: gen.spawn.x, z: gen.spawn.z, y: gen.spawn.h, seed: 1 });
  return out;
}

export function structuresForChunk(gen, cx, cz, set, get) {
  G = gen;
  const X0 = cx * 16, Z0 = cz * 16;
  const list = structuresNear(gen, X0 + 8, Z0 + 8, 60);
  for (const s of list) {
    const rad = s.type === 'starter_cave' ? 30 : STRUCT_RADIUS[s.type];
    if (s.x + rad < X0 || s.x - rad > X0 + 15 || s.z + rad < Z0 || s.z - rad > Z0 + 15) continue;
    const rnd = mulberry32(s.seed);
    BUILDERS[s.type](s, set, rnd, gen);
  }
}

function box(set, x0, y0, z0, x1, y1, z1, id) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, id); }
function hollow(set, x0, y0, z0, x1, y1, z1, wall, inside = 0) {
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const edge = x === x0 || x === x1 || z === z0 || z === z1 || y === y0 || y === y1;
    set(x, y, z, edge ? wall : inside);
  }
}
function foundation(set, x0, z0, x1, z1, y, id) {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const h = G.column(x, z).h;
    for (let yy = Math.min(h, y - 1) - 2; yy < y; yy++) set(x, yy, z, id);
  }
}
function clearAbove(set, x0, z0, x1, z1, y, height) { box(set, x0, y, z0, x1, y + height, z1, 0); }
function blk(name) { const id = B[name]; return id === undefined ? B.cobble : id; }
function decorBlock(name) { if (name === 'flower') return B.flower_red; if (name === 'mushroom') return B.mushroom_red; if (name === 'fern') return B.fern; return blk(name); }

function house(set, x, z, w, d, style, rnd, kind) {
  const y = G.column(x + (w >> 1), z + (d >> 1)).h + 1;
  const [, , wall, frame, roof, floor, , accent] = style;
  const W = blk(wall), F = blk(frame), R = blk(roof), FL = blk(floor);
  const wallH = kind === 'tower' ? 8 : 4;
  foundation(set, x - 1, z - 1, x + w, z + d, y, B.cobble);
  clearAbove(set, x - 1, z - 1, x + w, z + d, y, wallH + 8);
  box(set, x, y - 1, z, x + w - 1, y - 1, z + d - 1, FL);
  for (let yy = y; yy < y + wallH; yy++) for (let zz = z; zz < z + d; zz++) for (let xx = x; xx < x + w; xx++) {
    const ex = xx === x || xx === x + w - 1, ez = zz === z || zz === z + d - 1;
    if (!(ex || ez)) continue;
    let id = (ex && ez) ? F : W;
    if (!(ex && ez) && yy === y + 1 && ((xx - x) % 3 === 1 || (zz - z) % 3 === 1)) id = B.glass;
    set(xx, yy, zz, id);
  }
  const dx = x + (w >> 1);
  set(dx, y, z, B.oak_door); set(dx, y + 1, z, 0);
  set(dx - 1, y + 2, z - 1, rnd() < 0.35 ? B.arcane_lantern : B.lantern);
  const half = Math.ceil(d / 2) + 1;
  for (let i = 0; i < half; i++) {
    const ry = y + wallH + i;
    for (let xx = x - 1; xx <= x + w; xx++) { set(xx, ry, z - 1 + i, R); set(xx, ry, z + d - i, R); }
  }
  for (let i = 0; i < half - 1; i++) for (let zz = z + i; zz <= z + d - 1 - i; zz++) { set(x, y + wallH + i, zz, W); set(x + w - 1, y + wallH + i, zz, W); }
  set(x + 1, y, z + d - 2, B.barrel);
  if (rnd() < 0.65) set(x + w - 2, y, z + d - 2, B.chest);
  if (rnd() < 0.55) { set(x + 1, y, z + 1, B.table); set(x + 2, y, z + 1, B.chair); }
  if (rnd() < 0.45) set(x + w - 2, y, z + 1, rnd() < 0.35 ? B.cauldron : rnd() < 0.7 ? B.oak_bed : B.crafting_bench);
  set(x + (w >> 1), y + wallH - 1, z + (d >> 1), B.lantern);
  if (accent && rnd() < 0.7) set(x + w, y, z + 1, decorBlock(accent));
  return { x: dx, y, z: z + 1 };
}

const BUILDERS = {
  starter_cave(s, set, rnd) {
    const cx = s.x, cz = s.z, h = s.y;
    const fy = h - 10;
    box(set, cx - 8, fy - 2, cz - 8, cx + 8, fy + 6, cz + 8, B.stone);
    for (let z = cz - 7; z <= cz + 7; z++) for (let x = cx - 7; x <= cx + 7; x++) for (let y = fy - 1; y <= fy + 5; y++) {
      const edge = x === cx - 7 || x === cx + 7 || z === cz - 7 || z === cz + 7;
      let id;
      if (y === fy - 1) id = ((x + z) & 1) ? B.polished_stone : B.stone_bricks;
      else if (y === fy + 5) id = B.cobble;
      else if (edge) id = rnd() < 0.2 ? B.mossy_stone_bricks : rnd() < 0.15 ? B.cracked_stone_bricks : B.stone_bricks;
      else id = 0;
      set(x, y, z, id);
    }
    // Timber pillars & beams
    for (const px of [cx - 6, cx, cx + 6]) for (const pz of [cz - 6, cz + 6]) for (let y = fy; y < fy + 5; y++) set(px, y, pz, B.timber_log);
    for (const pz of [cz - 6, cz + 6]) for (let x = cx - 6; x <= cx + 6; x++) set(x, fy + 4, pz, B.timber_planks);
    for (const px of [cx - 6, cx, cx + 6]) for (let z = cz - 6; z <= cz + 6; z++) set(px, fy + 4, z, B.timber_planks);
    // Vertical stone slabs + stone slabs + mystical rune accents
    for (let x = cx - 5; x <= cx + 5; x += 2) { if (x === cx) continue; set(x, fy + 1, cz - 6, B.stone_vslab); }
    set(cx, fy + 2, cz - 6, B.rune_stone);
    for (let z = cz - 4; z <= cz + 4; z += 2) { set(cx - 6, fy, z, B.stone_slab); set(cx + 6, fy, z, B.stone_slab); }
    // Starter cave furniture: barrels, chests, chairs, table, books, bed, grimoire, spell altar, waystone
    set(cx - 5, fy, cz - 5, B.barrel); set(cx - 4, fy, cz - 5, B.barrel); set(cx - 5, fy + 1, cz - 5, B.barrel);
    set(cx + 5, fy, cz - 5, B.chest); set(cx + 4, fy, cz - 5, B.chest);
    set(cx + 5, fy, cz + 1, B.barrel); set(cx + 5, fy, cz + 2, B.barrel);
    set(cx - 2, fy, cz - 1, B.table); set(cx - 1, fy, cz - 1, B.table);
    set(cx - 2, fy + 1, cz - 1, B.books); set(cx - 1, fy + 1, cz - 1, B.arcane_lantern);
    set(cx - 3, fy, cz - 1, B.chair); set(cx, fy, cz - 1, B.chair); set(cx - 2, fy, cz - 2, B.chair); set(cx - 1, fy, cz, B.chair);
    for (let x = cx - 5; x <= cx - 2; x++) { set(x, fy, cz + 6, B.bookshelf); set(x, fy + 1, cz + 6, B.bookshelf); }
    set(cx - 5, fy, cz + 4, B.open_grimoire); set(cx - 5, fy, cz + 3, B.crafting_bench); set(cx - 5, fy, cz + 2, B.furnace);
    set(cx + 1, fy, cz + 5, B.spell_altar);
    set(cx + 3, fy, cz + 5, B.oak_bed);
    set(cx - 1, fy, cz + 5, B.waystone);
    set(cx + 1, fy + 2, cz + 6, B.banner_purple);
    set(cx - 1, fy + 2, cz + 6, B.banner_gold);
    for (const [lx, lz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) set(cx + lx, fy + 3, cz + lz, B.lantern);
    set(cx + 3, fy, cz - 3, B.red_carpet); set(cx + 2, fy, cz - 3, B.red_carpet); set(cx + 3, fy, cz - 2, B.red_carpet); set(cx + 2, fy, cz - 2, B.red_carpet);
    set(cx + 4, fy, cz + 4, B.campfire);
    set(cx - 6, fy + 2, cz, B.amethyst_crystal);

    // Tunnel up towards +x to the surface entrance arch
    let floor2 = (fy - 1) * 2 + 2;
    let x = cx + 7;
    for (let step = 0; step < 60; step++, x++) {
      const top = G.column(x, cz).h;
      const fyy = Math.floor(floor2 / 2);
      const half = floor2 % 2 === 1;
      for (let z = cz - 1; z <= cz + 1; z++) {
        set(x, fyy - 1, z, B.stone_bricks);
        if (half) set(x, fyy, z, B.stone_slab);
        for (let yy = fyy + (half ? 1 : 0); yy < fyy + 4; yy++) set(x, yy, z, 0);
        set(x, fyy + 4, z, B.cobble);
      }
      set(x, fyy + 1, cz - 2, B.stone_bricks); set(x, fyy + 1, cz + 2, B.stone_bricks);
      if (step % 5 === 2) set(x, fyy + 3, cz - 1, B.lantern);
      if (floor2 / 2 > top + 1) {
        for (let z = cz - 1; z <= cz + 1; z++) for (let yy = fyy; yy < fyy + 6; yy++) set(x, yy, z, 0);
        // Mystical timber & runestone entrance arch
        for (let yy = 0; yy < 4; yy++) {
          set(x - 1, top + 1 + yy, cz - 2, yy === 0 ? B.rune_stone : B.timber_log);
          set(x - 1, top + 1 + yy, cz + 2, yy === 0 ? B.rune_stone : B.timber_log);
        }
        for (let z = cz - 2; z <= cz + 2; z++) set(x - 1, top + 5, z, B.timber_planks);
        set(x, top + 4, cz - 2, B.arcane_lantern);
        set(x, top + 4, cz + 2, B.lantern);
        set(x - 1, top + 6, cz, B.starlight_crystal);
        G.spawnExit = { x: x + 2.5, z: cz + 0.5 };
        break;
      }
      floor2 += 1;
    }
    s.spawnPos = { x: cx + 0.5, y: fy, z: cz + 2.5 };
  },

  village(s, set, rnd) {
    const style = VILLAGE_STYLES[s.style || 0];
    const cy = G.column(s.x, s.z).h + 1;
    const path = blk(style[6]);
    foundation(set, s.x - 3, s.z - 3, s.x + 3, s.z + 3, cy, B.cobble);
    clearAbove(set, s.x - 3, s.z - 3, s.x + 3, s.z + 3, cy, 7);
    hollow(set, s.x - 2, cy - 3, s.z - 2, s.x + 2, cy, s.z + 2, B.cobble, B.water);
    for (let x = s.x - 2; x <= s.x + 2; x++) for (let z = s.z - 2; z <= s.z + 2; z++)
      if (Math.abs(x - s.x) < 2 && Math.abs(z - s.z) < 2) set(x, cy, z, B.water);
    for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) for (let y = 1; y < 4; y++) set(s.x + a, cy + y, s.z + b, blk(style[3]));
    box(set, s.x - 2, cy + 4, s.z - 2, s.x + 2, cy + 4, s.z + 2, blk(style[4]));
    set(s.x, cy + 3, s.z, B.arcane_lantern);
    set(s.x, cy + 5, s.z, B.starlight_crystal);

    const n = 6 + Math.floor(rnd() * 4);
    s.houses = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.3, dist = 16 + rnd() * 14;
      const hx = Math.round(s.x + Math.cos(a) * dist), hz = Math.round(s.z + Math.sin(a) * dist);
      const kind = rnd() < 0.18 ? 'tower' : 'house';
      const w = kind === 'tower' ? 5 : 5 + Math.floor(rnd() * 4), d = kind === 'tower' ? 5 : 5 + Math.floor(rnd() * 2);
      const door = house(set, hx - (w >> 1), hz - (d >> 1), w, d, style, rnd, kind);
      s.houses.push(door);
      const steps = Math.ceil(Math.hypot(door.x - s.x, door.z - s.z));
      for (let k = 3; k < steps; k++) {
        const px = Math.round(s.x + ((door.x - s.x) * k) / steps), pz = Math.round(s.z + ((door.z - 1 - s.z) * k) / steps);
        const ph = G.column(px, pz).h;
        set(px, ph, pz, path); set(px, ph + 1, pz, 0);
      }
    }
    for (let f = 0; f < 2; f++) {
      const a = rnd() * Math.PI * 2, fx = Math.round(s.x + Math.cos(a) * 10), fz = Math.round(s.z + Math.sin(a) * 10);
      const fy = G.column(fx, fz).h;
      for (let x = fx; x < fx + 5; x++) for (let z = fz; z < fz + 4; z++) {
        set(x, fy, z, x === fx + 2 ? B.water : B.dirt);
        set(x, fy + 1, z, x === fx + 2 ? 0 : B.wheat);
      }
    }
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.7;
      const lx = Math.round(s.x + Math.cos(a) * 7), lz = Math.round(s.z + Math.sin(a) * 7);
      const ly = G.column(lx, lz).h + 1;
      set(lx, ly, lz, B.fence); set(lx, ly + 1, lz, B.fence); set(lx, ly + 2, lz, B.lantern);
    }
  },

  castle(s, set, rnd) {
    const kind = s.castleKind || 'stonewatch';
    const isArcane = kind === 'arcane_citadel';
    const isDark = kind === 'obsidian_keep';
    const R = 17, y = G.column(s.x, s.z).h + 1;
    const W = isArcane ? B.marble_bricks : isDark ? B.obsidian_bricks : B.stone_bricks;
    const W2 = isArcane ? B.rune_stone : isDark ? B.gilded_obsidian : B.mossy_stone_bricks;
    const ROOF = isArcane ? B.amethyst_block : isDark ? B.obsidian : B.slate_roof;
    const WIN = isArcane ? B.arcane_glass : isDark ? B.glass_red : B.glass;
    const BAN1 = isArcane ? B.banner_purple : isDark ? B.banner_gold : B.banner_red;
    const BAN2 = isArcane ? B.banner_blue : isDark ? B.banner_red : B.banner_blue;
    const LAMP = isArcane ? B.arcane_lantern : isDark ? B.brazier : B.lantern;

    foundation(set, s.x - R, s.z - R, s.x + R, s.z + R, y, B.cobble);
    clearAbove(set, s.x - R, s.z - R, s.x + R, s.z + R, y, 28);
    box(set, s.x - R, y - 1, s.z - R, s.x + R, y - 1, s.z + R, isArcane ? B.polished_stone : B.cobble);

    for (let yy = y; yy < y + 8; yy++) for (let i = -R; i <= R; i++) {
      const id = rnd() < 0.14 ? W2 : W;
      set(s.x + i, yy, s.z - R, id); set(s.x + i, yy, s.z + R, id);
      set(s.x - R, yy, s.z + i, id); set(s.x + R, yy, s.z + i, id);
    }
    for (let i = -R; i <= R; i += 2) {
      set(s.x + i, y + 8, s.z - R, W); set(s.x + i, y + 8, s.z + R, W);
      set(s.x - R, y + 8, s.z + i, W); set(s.x + R, y + 8, s.z + i, W);
    }
    for (let i = -R + 1; i < R; i++) {
      set(s.x + i, y + 6, s.z - R + 1, B.stone_slab); set(s.x + i, y + 6, s.z + R - 1, B.stone_slab);
      set(s.x - R + 1, y + 6, s.z + i, B.stone_slab); set(s.x + R - 1, y + 6, s.z + i, B.stone_slab);
    }
    for (let yy = y; yy < y + 5; yy++) for (let i = -2; i <= 2; i++) set(s.x + i, yy, s.z - R, 0);
    for (let i = -3; i <= 3; i++) set(s.x + i, y + 5, s.z - R, B.timber_planks);

    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const tx = s.x + a * R, tz = s.z + b * R;
      for (let yy = y; yy < y + 15; yy++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        const d = Math.hypot(dx, dz); if (d > 3.3) continue;
        set(tx + dx, yy, tz + dz, d > 2.3 ? (rnd() < 0.12 ? W2 : W) : (yy % 5 === 0 ? B.spruce_planks : 0));
      }
      for (let i = 0; i < 6; i++) {
        const rr = 4 - i * 0.7;
        for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++)
          if (Math.hypot(dx, dz) <= rr) set(tx + dx, y + 15 + i, tz + dz, ROOF);
      }
      set(tx, y + 21, tz, isArcane ? B.starlight_crystal : isDark ? B.ember_crystal : B.wool_red);
      set(tx, y + 11, tz, LAMP);
    }

    const K = 6;
    for (let yy = y; yy < y + 16; yy++) for (let dz = -K; dz <= K; dz++) for (let dx = -K; dx <= K; dx++) {
      const edge = Math.abs(dx) === K || Math.abs(dz) === K;
      if (edge) set(s.x + dx, yy, s.z + dz, (yy - y) % 4 === 2 && (dx % 3 === 0 || dz % 3 === 0) && !(Math.abs(dx) === K && Math.abs(dz) === K) ? WIN : W);
      else set(s.x + dx, yy, s.z + dz, (yy - y) % 8 === 7 ? B.oak_planks : 0);
    }
    for (let i = -K; i <= K; i += 2) {
      set(s.x + i, y + 16, s.z - K, W); set(s.x + i, y + 16, s.z + K, W);
      set(s.x - K, y + 16, s.z + i, W); set(s.x + K, y + 16, s.z + i, W);
    }
    for (let yy = y; yy < y + 3; yy++) set(s.x, yy, s.z - K, 0);
    for (let z = s.z - 4; z <= s.z + 4; z++) set(s.x, y, z, B.red_carpet);
    set(s.x, y, s.z + 5, B.gold_block); set(s.x, y + 1, s.z + 5, isArcane ? B.spell_altar : B.royal_throne);
    set(s.x - 2, y, s.z + 5, B.brazier); set(s.x + 2, y, s.z + 5, B.brazier);
    set(s.x, y, s.z - 5, B.waystone);
    set(s.x - 4, y, s.z + 4, B.chest); set(s.x + 4, y, s.z + 4, B.chest);
    set(s.x - 4, y, s.z - 4, B.barrel); set(s.x + 4, y, s.z - 4, B.barrel);
    for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) set(s.x + a, y + 5, s.z + b, LAMP);
    for (const i of [-10, -5, 5, 10]) for (let k = 0; k < 4; k++)
      set(s.x + i, y + 6 - k, s.z - R - 1, (i === -5 || i === 5) ? BAN2 : BAN1);
  },

  ice_castle(s, set, rnd) {
    const R = 15, y = G.column(s.x, s.z).h + 1;
    foundation(set, s.x - R - 1, s.z - R - 1, s.x + R + 1, s.z + R + 1, y, B.packed_ice);
    clearAbove(set, s.x - R - 1, s.z - R - 1, s.x + R + 1, s.z + R + 1, y, 42);
    box(set, s.x - R, y - 1, s.z - R, s.x + R, y - 1, s.z + R, B.packed_ice);
    for (let yy = y; yy < y + 10; yy++) for (let i = -R; i <= R; i++) {
      const id = (yy - y) % 4 === 3 ? B.blue_ice : B.ice_bricks;
      set(s.x + i, yy, s.z - R, id); set(s.x + i, yy, s.z + R, id);
      set(s.x - R, yy, s.z + i, id); set(s.x + R, yy, s.z + i, id);
    }
    for (let i = -R; i <= R; i += 2) {
      set(s.x + i, y + 10, s.z - R, B.packed_ice); set(s.x + i, y + 10, s.z + R, B.packed_ice);
      set(s.x - R, y + 10, s.z + i, B.packed_ice); set(s.x + R, y + 10, s.z + i, B.packed_ice);
    }
    for (let yy = y; yy < y + 6; yy++) for (let i = -2; i <= 2; i++) set(s.x + i, yy, s.z - R, 0);
    const spire = (tx, tz, hh, r0) => {
      for (let yy = 0; yy < hh; yy++) {
        const rr = r0 * (1 - yy / hh) + 0.6;
        for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
          const d = Math.hypot(dx, dz); if (d > rr) continue;
          set(tx + dx, y + yy, tz + dz, d > rr - 1.2 ? (yy % 6 < 2 ? B.blue_ice : B.ice) : (yy < hh * 0.5 ? 0 : B.packed_ice));
        }
      }
      set(tx, y + hh, tz, B.frost_crystal);
    };
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) spire(s.x + a * R, s.z + b * R, 24 + Math.floor(rnd() * 6), 3.5);
    spire(s.x, s.z + 3, 38, 6);
    for (let yy = y; yy < y + 4; yy++) for (let i = -1; i <= 1; i++) set(s.x + i, yy, s.z - 3, 0);
    set(s.x, y, s.z + 5, B.dye_throne_frost);
    set(s.x - 2, y, s.z + 5, B.frost_crystal); set(s.x + 2, y, s.z + 5, B.frost_crystal);
    set(s.x, y, s.z + 2, B.chest); set(s.x + 2, y, s.z + 2, B.chest);
    set(s.x, y + 8, s.z + 3, B.arcane_lantern);
    for (let k = 0; k < 14; k++) {
      const a = rnd() * 6.28, d = 4 + rnd() * 9;
      const px = Math.round(s.x + Math.cos(a) * d), pz = Math.round(s.z + Math.sin(a) * d);
      const hh = 2 + Math.floor(rnd() * 4);
      for (let yy = 0; yy < hh; yy++) set(px, y + yy, pz, B.blue_ice);
      set(px, y + hh, pz, B.frost_crystal);
    }
  },

  kneeling_king(s, set, rnd) {
    const ox = s.x, oz = s.z, y0 = G.column(s.x, s.z).h + 1;
    const S = (x, y, z, id) => set(ox + x, y0 + y, oz + z, id);
    const body = () => rnd() < 0.12 ? B.mossy_stone_bricks : rnd() < 0.5 ? B.polished_stone : B.stone_bricks;
    foundation(set, ox - 12, oz - 10, ox + 12, oz + 12, y0, B.stone_bricks);
    clearAbove(set, ox - 12, oz - 10, ox + 12, oz + 12, y0, 36);
    for (let y = 0; y < 3; y++) for (let z = -9 + y; z <= 11 - y; z++) for (let x = -11 + y; x <= 11 - y; x++)
      S(x, y, z, (x === 0 && z === 8) ? B.rune_stone : (x + z) % 5 === 0 ? B.mossy_stone_bricks : B.polished_stone);
    const P = (x, y, z, id) => S(Math.round(x), Math.round(y) + 3, Math.round(z), id);
    const BOX = (x0, y0b, z0, x1, y1, z1) => { for (let y = y0b; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) P(x, y, z, body()); };
    const LINE = (a, b, r) => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 2);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const cx = a[0] + (b[0] - a[0]) * t, cy = a[1] + (b[1] - a[1]) * t, cz = a[2] + (b[2] - a[2]) * t;
        for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++)
          if (dx * dx + dy * dy + dz * dz <= r * r + 0.5) P(cx + dx, cy + dy, cz + dz, body());
      }
    };
    BOX(-5, 0, -7, -2, 2, 0);
    LINE([-3.5, 1, 0], [-3.5, 9, -1], 1.6);
    BOX(-5, 0, -9, -2, 1, -7);
    BOX(1, 0, 3, 4, 1, 7);
    LINE([2.5, 1, 5], [2.5, 8, 5], 1.6);
    LINE([2.5, 8, 5], [2, 10, -1], 1.7);
    BOX(-5, 8, -3, 4, 11, 1);
    for (let y = 11; y <= 21; y++) {
      const lean = (y - 11) * 0.12; const w = y > 17 ? 6 : 5;
      for (let z = -3; z <= 1; z++) for (let x = -w; x <= w - 1; x++) P(x, y, z + lean, body());
    }
    for (let x = -5; x <= 4; x++) { P(x, 11, 2, B.timber_planks); P(x, 11, -4, B.timber_planks); }
    LINE([-6, 20, 0.5], [-4, 14, 4], 1.4); LINE([-4, 14, 4], [-1, 13, 8], 1.3);
    LINE([5, 20, 0.5], [4, 14, 4], 1.4); LINE([4, 14, 4], [1, 13, 8], 1.3);
    for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++)
      if (x * x + y * y + z * z <= 10) P(x - 0.5, 24 + y, 3 + z, B.polished_stone);
    for (let y = 19; y <= 22; y++) for (let x = -2; x <= 1; x++) P(x, y, 5 + (22 - y) * 0.2, B.cobble);
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2;
      P(-0.5 + Math.cos(t) * 3.2, 26.4, 2.6 + Math.sin(t) * 3.2, B.gold_block);
      if (a % 4 === 0) P(-0.5 + Math.cos(t) * 3.2, 27.6, 2.6 + Math.sin(t) * 3.2, B.gold_block);
    }
    P(-0.5, 27, 5.8, B.ember_crystal);
    for (let y = -2; y <= 11; y++) { P(0, y, 9, B.iron_block); P(-1, y, 9, B.iron_block); }
    for (let x = -4; x <= 3; x++) P(x, 12, 9, B.gold_block);
    for (let y = 13; y <= 15; y++) { P(0, y, 9, B.timber_log); P(-1, y, 9, B.timber_log); }
    P(0, 16, 9, B.starlight_crystal); P(-1, 16, 9, B.gold_block);
    for (let y = 0; y <= 20; y++) {
      const spread = Math.round((20 - y) * 0.2); const zb = -4 - Math.round((20 - y) * 0.18);
      for (let x = -6 - spread; x <= 5 + spread; x++) P(x, y, zb, B.wool_red);
    }
    for (let z = -9; z <= -5; z++) for (let x = -8; x <= 7; x++) P(x, 0, z, B.wool_red);
    for (const [a, b] of [[-9, 9], [8, 9], [-9, -8], [8, -8]]) { S(a, 3, b, B.rune_pillar); S(a, 4, b, B.brazier); }
    S(0, 3, 11, B.chest);
    S(-2, 3, 11, B.waystone);
    S(2, 3, 11, B.open_grimoire);
  },

  arcane_shrine(s, set, rnd) {
    // Mystical floating rune-island shrine above forests & plains with cascading sky-waterfall!
    const groundY = G.column(s.x, s.z).h;
    const y0 = groundY + 15;
    for (let dy = -3; dy <= 0; dy++) {
      const rr = 6 + dy * 1.4;
      for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
        if (Math.hypot(dx, dz) <= rr) {
          set(s.x + dx, y0 + dy, s.z + dz, dy === 0 ? (rnd() < 0.35 ? B.enchanted_moss : B.marble_bricks) : B.stone_bricks);
        }
      }
    }
    // Cascading sky waterfall pouring from the island rim!
    for (let wy = groundY + 1; wy <= y0; wy++) set(s.x + 5, wy, s.z, B.water);
    // Underside hanging crystal spike
    set(s.x, y0 - 4, s.z, B.amethyst_block);
    set(s.x, y0 - 5, s.z, B.starlight_crystal);
    // 4 Runic pillars + glowing crystals + central Spell Altar, Waystone & Treasure Chest
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
      for (let k = 1; k <= 4; k++) set(s.x + dx, y0 + k, s.z + dz, k === 2 ? B.rune_pillar : B.marble_pillar);
      set(s.x + dx, y0 + 5, s.z + dz, B.amethyst_crystal);
    }
    set(s.x, y0 + 1, s.z, B.spell_altar);
    set(s.x, y0 + 1, s.z - 2, B.chest);
    set(s.x + 2, y0 + 1, s.z, B.arcane_lantern);
    set(s.x - 2, y0 + 1, s.z, B.arcane_lantern);
    set(s.x, y0 + 1, s.z + 2, B.waystone);
  },

  shipwreck(s, set, rnd) {
    const floorY = G.column(s.x, s.z).h + 1;
    const L = 22, along = rnd() < 0.5;
    const tilt = rnd() * 0.25 - 0.12;
    const P = (u, y, v, id) => along ? set(s.x + u, y, s.z + v, id) : set(s.x + v, y, s.z + u, id);
    for (let u = -L / 2; u <= L / 2; u++) {
      const t = Math.abs(u) / (L / 2), half = Math.max(1, Math.round(3.5 * Math.sqrt(1 - t * t)));
      const lift = Math.round(t * t * 3), base = floorY - 1 + lift;
      for (let v = -half; v <= half; v++) {
        const yy = base + Math.round(v * tilt * 2);
        if (rnd() < 0.08) continue;
        P(u, yy, v, B.spruce_planks);
        if (Math.abs(v) === half) for (let k = 1; k < 4; k++) if (rnd() > 0.12) P(u, yy + k, v, k === 3 ? B.oak_planks : B.spruce_planks);
      }
      if (Math.abs(u) < L / 2 - 2) for (let v = -half + 1; v < half; v++) if (rnd() > 0.2) P(u, base + 3 + Math.round(v * tilt * 2), v, B.oak_slab);
    }
    for (let k = 0; k < 9; k++) P(-3, floorY + k, 0, B.spruce_log);
    for (let k = -3; k <= 3; k++) P(-3, floorY + 7, k, B.spruce_log);
    for (let k = 0; k < 4; k++) P(-3 + k, floorY + 9 - Math.floor(k / 2), 1, B.wool_white);
    P(6, floorY, 0, B.chest); P(-7, floorY, 1, B.chest); P(4, floorY, -1, B.barrel);
  },

  camp(s, set, rnd) {
    const y = G.column(s.x, s.z).h + 1;
    set(s.x, y - 1, s.z, B.cobble); set(s.x, y, s.z, B.campfire);
    for (const [a, b] of [[3, 0], [-3, 0], [0, 3]]) set(s.x + a, y, s.z + b, B.spruce_slab);
    for (let t = 0; t < 3; t++) {
      const a = t * 2.1 + rnd(), tx = Math.round(s.x + Math.cos(a) * 6), tz = Math.round(s.z + Math.sin(a) * 6);
      const ty = G.column(tx, tz).h + 1;
      const wool = [B.wool_brown, B.wool_green, B.wool_red, B.wool_yellow, B.wool_purple, B.wool_orange][(t + Math.floor(rnd() * 3)) % 6];
      for (let k = 0; k < 3; k++) for (let d = -2 + k; d <= 2 - k; d++) { set(tx + d, ty + k, tz - 1, wool); set(tx + d, ty + k, tz + 2, wool); }
      for (let z = tz - 1; z <= tz + 2; z++) set(tx, ty + 3, z, B.fence);
      for (let k = 0; k < 2; k++) for (let d = -1 + k; d <= 1 - k; d++) for (let z = tz; z <= tz + 1; z++) set(tx + d, ty + k, z, 0);
      set(tx, ty, tz + 1, B.wool_white);
    }
    set(s.x + 2, y, s.z - 3, B.chest); set(s.x - 2, y, s.z - 3, B.barrel); set(s.x - 3, y, s.z - 2, B.hay_bale);
  },

  goblin_camp(s, set, rnd) {
    BUILDERS.camp(s, set, rnd);
    const y = G.column(s.x, s.z).h + 1;
    for (let a = 0; a < 64; a++) {
      const t = (a / 64) * Math.PI * 2;
      if (a > 28 && a < 34) continue;
      const px = Math.round(s.x + Math.cos(t) * 10), pz = Math.round(s.z + Math.sin(t) * 10), ph = G.column(px, pz).h + 1;
      for (let k = 0; k < 3 + (a % 2); k++) set(px, ph + k, pz, B.timber_log);
    }
    for (let k = 0; k < 4; k++) set(s.x + 4, y + k, s.z + 4, B.fence);
    set(s.x + 4, y + 4, s.z + 4, B.marble);
  },

  pyramid(s, set, rnd) {
    const y = G.column(s.x, s.z).h;
    const R = 15;
    foundation(set, s.x - R, s.z - R, s.x + R, s.z + R, y, B.sandstone);
    for (let k = 0; k <= R; k++) {
      const yy = y + k;
      for (let dz = -(R - k); dz <= R - k; dz++) for (let dx = -(R - k); dx <= R - k; dx++) {
        const edge = Math.abs(dx) === R - k || Math.abs(dz) === R - k;
        set(s.x + dx, yy, s.z + dz, edge ? (k % 4 === 3 ? B.chiseled_sandstone : B.sandstone_bricks) : (k < 6 && Math.abs(dx) < R - 3 && Math.abs(dz) < R - 3 ? 0 : B.sandstone));
      }
    }
    for (let yy = y + 1; yy < y + 4; yy++) for (let dz = -R; dz < -4; dz++) set(s.x, yy, s.z + dz, 0);
    set(s.x, y + 4, s.z - R, B.chiseled_sandstone);
    box(set, s.x - 2, y, s.z - 2, s.x + 2, y, s.z + 2, B.gold_block);
    set(s.x, y + 1, s.z, B.chest); set(s.x - 2, y + 1, s.z + 2, B.chest); set(s.x + 2, y + 1, s.z + 2, B.chest);
    for (const [a, b] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) set(s.x + a, y + 3, s.z + b, B.brazier);
  },

  temple(s, set, rnd) {
    const y = G.column(s.x, s.z).h + 1;
    foundation(set, s.x - 10, s.z - 10, s.x + 10, s.z + 10, y, B.mossy_cobble);
    clearAbove(set, s.x - 9, s.z - 9, s.x + 9, s.z + 9, y, 14);
    for (let k = 0; k < 3; k++) box(set, s.x - 9 + k, y - 1 + k, s.z - 9 + k, s.x + 9 - k, y - 1 + k, s.z + 9 - k, rnd() < 0.5 ? B.mossy_stone_bricks : B.stone_bricks);
    const top = y + 2;
    for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5], [-5, 0], [5, 0]]) {
      const hh = 4 + Math.floor(rnd() * 5);
      for (let k = 0; k < hh; k++) set(s.x + a, top + k, s.z + b, k % 3 === 0 ? B.rune_stone : (rnd() < 0.4 ? B.mossy_stone_bricks : B.stone_bricks));
    }
    for (let x = -5; x <= 5; x++) if (rnd() < 0.6) set(s.x + x, top + 8, s.z - 5, B.mossy_stone_bricks);
    set(s.x, top, s.z + 2, B.gold_block); set(s.x, top + 1, s.z + 2, B.chest);
    set(s.x - 2, top, s.z + 2, B.brazier); set(s.x + 2, top, s.z + 2, B.brazier);
    for (let k = 0; k < 30; k++) {
      const px = s.x - 9 + Math.floor(rnd() * 19), pz = s.z - 9 + Math.floor(rnd() * 19);
      set(px, top + Math.floor(rnd() * 2), pz, rnd() < 0.35 ? B.enchanted_moss : B.moss_block);
    }
  },

  ruin(s, set, rnd) {
    const y = G.column(s.x, s.z).h + 1;
    for (let i = 0; i < 20; i++) {
      const a = rnd() * 6.28, d = rnd() * 6;
      const px = Math.round(s.x + Math.cos(a) * d), pz = Math.round(s.z + Math.sin(a) * d);
      const ph = G.column(px, pz).h + 1;
      for (let k = 0; k < 1 + rnd() * 4; k++) set(px, ph + k, pz, rnd() < 0.5 ? B.mossy_stone_bricks : B.cracked_stone_bricks);
    }
    set(s.x, y, s.z, B.chest);
  },

  ancient_library(s, set, rnd) {
    // Multi-story medieval vaulted library with floor-to-ceiling bookshelves, stained glass, grimoires & reading hall
    const y = G.column(s.x, s.z).h + 1, R = 8;
    foundation(set, s.x - R - 1, s.z - R - 1, s.x + R + 1, s.z + R + 1, y, B.stone_bricks);
    clearAbove(set, s.x - R - 1, s.z - R - 1, s.x + R + 1, s.z + R + 1, y, 22);
    box(set, s.x - R, y - 1, s.z - R, s.x + R, y - 1, s.z + R, B.polished_stone);
    for (let yy = y; yy < y + 10; yy++) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const ex = Math.abs(dx) === R, ez = Math.abs(dz) === R;
      if (!(ex || ez)) continue;
      let id = (ex && ez) ? B.timber_log : B.stone_bricks;
      if (!(ex && ez) && (yy === y + 2 || yy === y + 3 || yy === y + 6 || yy === y + 7) && (dx % 4 === 0 || dz % 4 === 0)) id = B.arcane_glass;
      set(s.x + dx, yy, s.z + dz, id);
    }
    // Pitched slate roof
    for (let i = 0; i <= R + 1; i++) {
      for (let dx = -R - 1; dx <= R + 1; dx++) {
        set(s.x + dx, y + 10 + i, s.z - R - 1 + i, B.slate_roof);
        set(s.x + dx, y + 10 + i, s.z + R + 1 - i, B.slate_roof);
      }
    }
    // Grand doorway with arcane door
    for (let yy = y; yy < y + 4; yy++) for (let dx = -1; dx <= 1; dx++) set(s.x + dx, yy, s.z - R, 0);
    set(s.x, y, s.z - R, B.arcane_door);
    set(s.x - 2, y + 3, s.z - R - 1, B.arcane_lantern); set(s.x + 2, y + 3, s.z - R - 1, B.arcane_lantern);
    // Towering interior bookshelves + mezzanine balcony
    for (const bx of [-6, -3, 3, 6]) for (let bz = -4; bz <= 5; bz += 2) {
      for (let yy = 0; yy < 4; yy++) set(s.x + bx, y + yy, s.z + bz, B.bookshelf);
      set(s.x + bx, y + 4, s.z + bz, B.lantern);
    }
    for (let dx = -R + 1; dx < R; dx++) { set(s.x + dx, y + 5, s.z + R - 2, B.oak_slab); set(s.x + dx, y + 5, s.z + R - 1, B.oak_planks); }
    for (let dx = -5; dx <= 5; dx++) { set(s.x + dx, y + 6, s.z + R - 1, B.bookshelf); set(s.x + dx, y + 7, s.z + R - 1, B.bookshelf); }
    // Reading tables, chairs, open grimoires & treasure chests
    for (let z = -5; z <= 4; z++) set(s.x, y, s.z + z, B.red_carpet);
    set(s.x, y, s.z + 5, B.open_grimoire);
    set(s.x - 2, y, s.z + 5, B.spell_altar);
    set(s.x + 2, y, s.z + 5, B.chest);
    set(s.x - 2, y, s.z - 2, B.table); set(s.x - 2, y + 1, s.z - 2, B.books); set(s.x - 1, y, s.z - 2, B.chair);
    set(s.x + 2, y, s.z - 2, B.table); set(s.x + 2, y + 1, s.z - 2, B.books); set(s.x + 1, y, s.z - 2, B.chair);
  },

  watchtower(s, set, rnd) {
    // Medieval stone & timber lookout watchtower with battlements, interior floors & blazing beacon brazier
    const y = G.column(s.x, s.z).h + 1, R = 4, H_TOW = 19;
    foundation(set, s.x - R - 1, s.z - R - 1, s.x + R + 1, s.z + R + 1, y, B.cobble);
    clearAbove(set, s.x - R - 1, s.z - R - 1, s.x + R + 1, s.z + R + 1, y, H_TOW + 8);
    box(set, s.x - R, y - 1, s.z - R, s.x + R, y - 1, s.z + R, B.stone_bricks);
    for (let yy = 0; yy < H_TOW; yy++) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const ex = Math.abs(dx) === R, ez = Math.abs(dz) === R;
      if (ex || ez) {
        const slit = (yy % 5 === 2) && (dx === 0 || dz === 0) && !(ex && ez);
        set(s.x + dx, y + yy, s.z + dz, slit ? 0 : (ex && ez ? B.timber_log : (rnd() < 0.2 ? B.mossy_stone_bricks : B.stone_bricks)));
      } else if (yy > 0 && yy % 6 === 0) {
        set(s.x + dx, y + yy, s.z + dz, (dx === 0 && dz === 0) ? 0 : B.timber_planks);
      }
    }
    // Overhanging wooden parapet & battlements
    for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++) {
      set(s.x + dx, y + H_TOW, s.z + dz, B.stone_bricks);
      const edge = Math.abs(dx) === R + 1 || Math.abs(dz) === R + 1;
      if (edge && ((dx + dz) & 1) === 0) set(s.x + dx, y + H_TOW + 1, s.z + dz, B.stone_bricks);
    }
    set(s.x, y + H_TOW + 1, s.z, B.brazier);
    set(s.x - 2, y + H_TOW + 1, s.z - 2, B.banner_gold); set(s.x + 2, y + H_TOW + 1, s.z + 2, B.banner_red);
    // Entrance door, barrels, chests & lanterns
    set(s.x, y, s.z - R, B.oak_door); set(s.x, y + 1, s.z - R, 0);
    set(s.x - 2, y, s.z + 2, B.chest); set(s.x + 2, y, s.z + 2, B.barrel);
    set(s.x, y + 6 + 1, s.z + 2, B.chest);
    set(s.x, y + 4, s.z, B.lantern); set(s.x, y + 11, s.z, B.lantern);
  },

  mountain_fortress(s, set, rnd) {
    // Fortified high-altitude stone citadel with ramparts, iron gate, smithy, throne hall & banners
    const y = G.column(s.x, s.z).h + 1, R = 13;
    foundation(set, s.x - R - 1, s.z - R - 1, s.x + R + 1, s.z + R + 1, y, B.slate_bricks);
    clearAbove(set, s.x - R - 1, s.z - R - 1, s.x + R + 1, s.z + R + 1, y, 26);
    box(set, s.x - R, y - 1, s.z - R, s.x + R, y - 1, s.z + R, B.cobbled_slate);
    for (let yy = y; yy < y + 9; yy++) for (let i = -R; i <= R; i++) {
      const m = (yy - y) % 4 === 0 ? B.slate_bricks : B.stone_bricks;
      set(s.x + i, yy, s.z - R, m); set(s.x + i, yy, s.z + R, m);
      set(s.x - R, yy, s.z + i, m); set(s.x + R, yy, s.z + i, m);
    }
    for (let i = -R; i <= R; i += 2) {
      set(s.x + i, y + 9, s.z - R, B.slate_bricks); set(s.x + i, y + 9, s.z + R, B.slate_bricks);
      set(s.x - R, y + 9, s.z + i, B.slate_bricks); set(s.x + R, y + 9, s.z + i, B.slate_bricks);
    }
    for (let yy = y; yy < y + 5; yy++) for (let dx = -2; dx <= 2; dx++) set(s.x + dx, yy, s.z - R, 0);
    set(s.x, y, s.z - R, B.iron_door);
    // Corner bastions with flaming braziers
    for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const bx = s.x + ax * R, bz = s.z + az * R;
      box(set, bx - 2, y, bz - 2, bx + 2, y + 13, bz + 2, B.slate_bricks);
      box(set, bx - 1, y + 1, bz - 1, bx + 1, y + 12, bz + 1, 0);
      set(bx, y + 14, bz, B.brazier);
    }
    // Inner keep hall with royal throne, furnace smithy, chests & banners
    box(set, s.x - 5, y, s.z - 4, s.x + 5, y + 9, s.z + 6, B.stone_bricks);
    box(set, s.x - 4, y, s.z - 3, s.x + 4, y + 8, s.z + 5, 0);
    set(s.x, y, s.z - 4, B.iron_door); set(s.x, y + 1, s.z - 4, 0);
    set(s.x, y, s.z + 4, B.royal_throne);
    set(s.x - 3, y, s.z + 4, B.chest); set(s.x + 3, y, s.z + 4, B.chest);
    set(s.x - 3, y, s.z - 1, B.furnace); set(s.x - 3, y, s.z, B.crafting_bench);
    set(s.x, y + 6, s.z + 1, B.arcane_lantern);
    set(s.x - 2, y + 3, s.z - R - 1, B.banner_blue); set(s.x + 2, y + 3, s.z - R - 1, B.banner_blue);
  },

  abandoned_mine(s, set, rnd) {
    // Subterranean timber-braced mineshaft with minecart rails, rich ore veins, lanterns & chests + surface minehead entrance!
    const topY = G.column(s.x, s.z).h + 1;
    const my = Math.max(16, topY - 14);
    // Surface timber minehead & ladder/stair shaft down
    for (let yy = 0; yy < 4; yy++) {
      set(s.x - 2, topY + yy, s.z - 2, B.timber_log); set(s.x + 2, topY + yy, s.z - 2, B.timber_log);
      set(s.x - 2, topY + yy, s.z + 2, B.timber_log); set(s.x + 2, topY + yy, s.z + 2, B.timber_log);
    }
    box(set, s.x - 2, topY + 4, s.z - 2, s.x + 2, topY + 4, s.z + 2, B.timber_planks);
    set(s.x, topY + 3, s.z - 2, B.lantern);
    // Carve vertical entrance shaft with stone stairs / safe descent
    for (let y = my; y <= topY + 2; y++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      set(s.x + dx, y, s.z + dz, 0);
    }
    // Cross-shaped subterranean timber mine tunnels with rails & ore deposits
    const ores = [B.iron_ore, B.gold_ore, B.diamond_ore, B.emerald_ore, B.coal_ore, B.mithril_ore];
    for (let i = -14; i <= 14; i++) {
      // North-South gallery
      for (let yy = 0; yy < 4; yy++) for (let w = -1; w <= 1; w++) set(s.x + w, my + yy, s.z + i, 0);
      set(s.x, my - 1, s.z + i, B.timber_planks);
      set(s.x, my, s.z + i, B.mine_rail);
      if (i % 4 === 0) {
        for (let yy = 0; yy < 4; yy++) { set(s.x - 2, my + yy, s.z + i, B.timber_log); set(s.x + 2, my + yy, s.z + i, B.timber_log); }
        for (let w = -2; w <= 2; w++) set(s.x + w, my + 4, s.z + i, B.timber_planks);
        set(s.x - 1, my + 3, s.z + i, B.lantern);
      }
      if (rnd() < 0.25) set(s.x + (rnd() < 0.5 ? -2 : 2), my + 1, s.z + i, ores[Math.floor(rnd() * ores.length)]);
      // East-West gallery
      for (let yy = 0; yy < 4; yy++) for (let w = -1; w <= 1; w++) set(s.x + i, my + yy, s.z + w, 0);
      set(s.x + i, my - 1, s.z, B.timber_planks);
      set(s.x + i, my, s.z, B.mine_rail);
    }
    set(s.x + 12, my, s.z + 1, B.chest); set(s.x - 12, my, s.z - 1, B.chest);
    set(s.x + 1, my, s.z + 12, B.barrel); set(s.x - 1, my, s.z - 12, B.chest);
  },

  underground_ruins(s, set, rnd) {
    // Subterranean mossy rune-brick chamber with glowing crystal shrine, arches, glowshrooms & surface ruin marker
    const topY = G.column(s.x, s.z).h + 1;
    const ry = Math.max(14, topY - 12);
    // Surface ruin archway marking the buried vault
    for (let yy = 0; yy < 4; yy++) { set(s.x - 2, topY + yy, s.z, B.mossy_stone_bricks); set(s.x + 2, topY + yy, s.z, B.mossy_stone_bricks); }
    for (let dx = -2; dx <= 2; dx++) set(s.x + dx, topY + 4, s.z, B.rune_stone);
    set(s.x, topY + 5, s.z, B.amethyst_crystal);
    // Underground vaulted rune chamber
    const R = 7;
    box(set, s.x - R - 1, ry - 1, s.z - R - 1, s.x + R + 1, ry + 6, s.z + R + 1, B.mossy_stone_bricks);
    box(set, s.x - R, ry, s.z - R, s.x + R, ry + 5, s.z + R, 0);
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
      for (let yy = 0; yy < 5; yy++) set(s.x + dx, ry + yy, s.z + dz, yy === 2 ? B.rune_pillar : B.stone_bricks_pillar);
    }
    set(s.x, ry, s.z, B.spell_altar);
    set(s.x - 2, ry, s.z, B.chest); set(s.x + 2, ry, s.z, B.chest);
    set(s.x, ry, s.z + 3, B.amethyst_crystal); set(s.x, ry, s.z - 3, B.starlight_crystal);
    set(s.x - 5, ry, s.z + 2, B.glow_mushroom); set(s.x + 5, ry, s.z - 2, B.glow_mushroom);
  },
};

export function chestLoot(type, rnd) {
  const tables = {
    starter_cave: [['apple', 3], ['bread', 2], ['healing_herb', 2], ['stick', 6], ['torch', 4], ['arcane_lantern', 2], ['recall_stone', 1]],
    village: [['bread', 4], ['apple', 3], ['wheat_item', 6], ['iron_ingot', 2], ['stone_pickaxe', 1], ['book', 2], ['emerald', 1], ['longbow', 1], ['arrow', 8]],
    castle: [['iron_ingot', 5], ['gold_ingot', 3], ['diamond', 2], ['iron_sword', 1], ['arcane_sword', 1], ['steak', 4], ['ruby', 1], ['sapphire', 1], ['golden_apple', 1], ['mithril_ingot', 2]],
    mountain_fortress: [['iron_ingot', 6], ['diamond', 2], ['mithril_ingot', 3], ['diamond_sword', 1], ['longbow', 1], ['arrow', 16], ['golden_apple', 1]],
    ancient_library: [['book', 8], ['arcane_staff', 1], ['frost_staff', 1], ['recall_stone', 1], ['amethyst_crystal', 4], ['starlight_crystal', 3], ['emerald', 2]],
    watchtower: [['longbow', 1], ['arrow', 16], ['bread', 4], ['iron_sword', 1], ['lantern', 4], ['gold_ingot', 2]],
    abandoned_mine: [['coal', 8], ['iron_ingot', 5], ['gold_ingot', 3], ['diamond', 2], ['mine_rail', 12], ['iron_pickaxe', 1], ['torch', 12]],
    underground_ruins: [['diamond', 2], ['emerald', 3], ['starlight_crystal', 4], ['amethyst_crystal', 4], ['rune_stone', 8], ['arcane_sword', 1], ['golden_apple', 1]],
    ice_castle: [['ice_crystal', 4], ['frost_crystal', 3], ['frost_blade', 1], ['frost_staff', 1], ['frost_scale', 1], ['silver_ingot', 3], ['adamant', 1]],
    pyramid: [['gold_ingot', 6], ['ruby', 2], ['emerald', 2], ['ember_blade', 1], ['ember_staff', 1], ['gold_sword', 1], ['golden_apple', 1], ['adamant', 1]],
    temple: [['emerald', 3], ['gold_ingot', 3], ['book', 3], ['golem_core', 1], ['rune_stone', 6], ['mithril_ingot', 2]],
    arcane_shrine: [['starlight_crystal', 4], ['amethyst_crystal', 4], ['arcane_lantern', 3], ['arcane_staff', 1], ['arcane_sword', 1], ['recall_stone', 1], ['adamant', 2]],
    shipwreck: [['iron_ingot', 3], ['gold_ingot', 2], ['emerald', 1], ['apple', 3], ['string', 4], ['book', 1]],
    camp: [['raw_beef', 3], ['bread', 2], ['leather', 3], ['stone_axe', 1], ['coal', 4]],
    goblin_camp: [['goblin_ear', 3], ['iron_ingot', 2], ['bone', 4], ['stone_sword', 1], ['raw_pork', 3]],
    ruin: [['coal', 5], ['iron_ingot', 1], ['bone', 3], ['bread', 1]],
    cave: [['coal', 4], ['raw_iron', 3], ['bread', 2], ['torch', 6], ['amethyst_crystal', 2]],
  };
  const t = tables[type] || tables.cave;
  const out = [];
  const n = type === 'starter_cave' ? t.length : 3 + Math.floor(rnd() * 4);
  for (let i = 0; i < n; i++) {
    const [name, max] = type === 'starter_cave' ? t[i] : t[Math.floor(rnd() * t.length)];
    out.push([name, Math.max(1, Math.ceil(rnd() * max))]);
  }
  return out;
}

export function setGenRef(g) { G = g; }
export { CELL };

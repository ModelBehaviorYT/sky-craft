// SURGE AABB vs Uint16 Voxel Collision & DDA Raycast.
import { BLOCKS, SHAPES } from './blocks.js';

const UNLOADED = 65535;

const BOXES = BLOCKS.map(d => {
  if (!d.solid || d.liquid) return null;
  if (d.shape === 'cube') return [[0, 0, 0, 1, 1, 1]];
  if (d.shape === 'chair') return [[0.14, 0, 0.14, 0.86, 0.56, 0.86]];
  if (d.shape === 'table') return [[0, 0, 0, 1, 1, 1]];
  if (d.shape === 'chest') return [[0.06, 0, 0.06, 0.94, 0.88, 0.94]];
  if (d.shape === 'altar') return [[0.08, 0, 0.08, 0.92, 0.88, 0.92]];
  if (d.shape === 'cauldron') return [[0.08, 0, 0.08, 0.92, 0.86, 0.92]];
  if (d.shape === 'brazier') return [[0.12, 0, 0.12, 0.88, 0.78, 0.88]];
  if (d.shape === 'fence') return [[0.3, 0, 0.3, 0.7, 1.5, 0.7]];
  const s = SHAPES[d.shape];
  return Array.isArray(s) ? s : [[0, 0, 0, 1, 1, 1]];
});

const FULL_BOX = [[0, 0, 0, 1, 1, 1]];
export function boxesOf(id) {
  if (id === UNLOADED) return FULL_BOX;
  return BOXES[id] || null;
}

function collide(world, x0, y0, z0, x1, y1, z1, out) {
  out.length = 0;
  for (let y = Math.floor(y0) - 1; y <= Math.floor(y1); y++)
    for (let z = Math.floor(z0); z <= Math.floor(z1); z++)
      for (let x = Math.floor(x0); x <= Math.floor(x1); x++) {
        const id = world.getBlock(x, y, z);
        if (id === 0) continue;
        const bs = boxesOf(id);
        if (!bs) continue;
        for (const b of bs) {
          const bx0 = x + b[0], by0 = y + b[1], bz0 = z + b[2], bx1 = x + b[3], by1 = y + b[4], bz1 = z + b[5];
          if (bx1 > x0 && bx0 < x1 && by1 > y0 && by0 < y1 && bz1 > z0 && bz0 < z1) out.push([bx0, by0, bz0, bx1, by1, bz1]);
        }
      }
  return out;
}

const tmp = [];
export function overlaps(world, e, px, py, pz) {
  const w = e.w;
  return collide(world, px - w, py, pz - w, px + w, py + e.h, pz + w, tmp).length > 0;
}

export function moveEntity(world, e, dt, opts = {}) {
  const p = e.pos, w = e.w, h = e.h;
  let dx = e.vel.x * dt, dy = e.vel.y * dt, dz = e.vel.z * dt;
  const wasGround = e.onGround;
  e.hitWall = false;

  if (dy !== 0) {
    const ny = p.y + dy;
    const bs = collide(world, p.x - w, Math.min(p.y, ny), p.z - w, p.x + w, Math.max(p.y, ny) + h, p.z + w, tmp);
    let fy = ny;
    for (const b of bs) {
      if (dy < 0 && b[4] <= p.y + 1e-4 && b[4] > fy) fy = b[4];
      if (dy > 0 && b[1] >= p.y + h - 1e-4 && b[1] - h < fy) fy = b[1] - h;
    }
    e.onGround = dy < 0 && fy !== ny;
    if (fy !== ny) e.vel.y = 0;
    p.y = fy;
  } else {
    e.onGround = overlaps(world, e, p.x, p.y - 0.05, p.z);
  }

  const step = opts.step || 0;
  const tryAxis = (axis, d) => {
    if (d === 0) return;
    const nx = axis === 0 ? p.x + d : p.x;
    const nz = axis === 2 ? p.z + d : p.z;
    if (!overlaps(world, e, nx, p.y, nz)) {
      if (opts.sneak && e.onGround && !overlaps(world, e, nx, p.y - 0.6, nz)) return;
      p.x = nx; p.z = nz; return;
    }
    if (step && (e.onGround || wasGround)) {
      for (const s of [0.5, step]) {
        if (!overlaps(world, e, nx, p.y + s, nz) && !overlaps(world, e, p.x, p.y + s, p.z)) {
          p.x = nx; p.z = nz; p.y += s;
          const bs = collide(world, p.x - w, p.y - s, p.z - w, p.x + w, p.y, p.z + w, tmp);
          let top = p.y - s;
          for (const b of bs) if (b[4] > top && b[4] <= p.y) top = b[4];
          p.y = top; e.stepped = true; return;
        }
      }
    }
    const bs = collide(world, Math.min(p.x, nx) - w, p.y + 0.001, Math.min(p.z, nz) - w, Math.max(p.x, nx) + w, p.y + h - 0.001, Math.max(p.z, nz) + w, tmp);
    if (axis === 0) {
      let fx = nx;
      for (const b of bs) {
        if (d > 0 && b[0] - w < fx && b[0] >= p.x + w - 1e-4) fx = b[0] - w - 1e-4;
        if (d < 0 && b[3] + w > fx && b[3] <= p.x - w + 1e-4) fx = b[3] + w + 1e-4;
      }
      if (Math.abs(fx - p.x) < Math.abs(d)) p.x = (d > 0 ? Math.max(p.x, fx) : Math.min(p.x, fx));
      e.vel.x = 0;
    } else {
      let fz = nz;
      for (const b of bs) {
        if (d > 0 && b[2] - w < fz && b[2] >= p.z + w - 1e-4) fz = b[2] - w - 1e-4;
        if (d < 0 && b[5] + w > fz && b[5] <= p.z - w + 1e-4) fz = b[5] + w + 1e-4;
      }
      if (Math.abs(fz - p.z) < Math.abs(d)) p.z = (d > 0 ? Math.max(p.z, fz) : Math.min(p.z, fz));
      e.vel.z = 0;
    }
    e.hitWall = true;
  };
  tryAxis(0, dx);
  tryAxis(2, dz);
}

export function raycast(world, ox, oy, oz, dx, dy, dz, maxD, hitFn) {
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz);
  const tdx = dx !== 0 ? Math.abs(1 / dx) : 1e9;
  const tdy = dy !== 0 ? Math.abs(1 / dy) : 1e9;
  const tdz = dz !== 0 ? Math.abs(1 / dz) : 1e9;
  let tmx = dx > 0 ? (x + 1 - ox) * tdx : dx < 0 ? (ox - x) * tdx : 1e9;
  let tmy = dy > 0 ? (y + 1 - oy) * tdy : dy < 0 ? (oy - y) * tdy : 1e9;
  let tmz = dz > 0 ? (z + 1 - oz) * tdz : dz < 0 ? (oz - z) * tdz : 1e9;
  let nx = 0, ny = 0, nz = 0, t = 0;
  for (let i = 0; i < 220 && t <= maxD; i++) {
    const id = world.getBlock(x, y, z);
    if (id !== 0 && id !== UNLOADED && hitFn(id)) return { x, y, z, nx, ny, nz, id, dist: t };
    if (tmx < tmy && tmx < tmz) { x += sx; t = tmx; tmx += tdx; nx = -sx; ny = 0; nz = 0; }
    else if (tmy < tmz) { y += sy; t = tmy; tmy += tdy; nx = 0; ny = -sy; nz = 0; }
    else { z += sz; t = tmz; tmz += tdz; nx = 0; ny = 0; nz = -sz; }
  }
  return null;
}

export function rayBox(ox, oy, oz, dx, dy, dz, b) {
  let tmin = 0, tmax = 1e9;
  for (let a = 0; a < 3; a++) {
    const o = [ox, oy, oz][a], d = [dx, dy, dz][a], lo = b[a], hi = b[a + 3];
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return -1; continue; }
    let t1 = (lo - o) / d, t2 = (hi - o) / d;
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return -1;
  }
  return tmin;
}

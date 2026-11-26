// Player: movement, survival stats, inventory, mining/placing, first/third-person view.
import * as THREE from 'three';
import { BLOCKS, B, info, isItem, idOf, ITEM_BASE } from './blocks.js';
import { moveEntity, raycast, overlaps, boxesOf } from './physics.js';
import { KIND, OPAQUE } from './world.js';
import { sfx, matOf } from './audio.js';
import { buildModel, bipedParts } from './mobs.js';

export class Player {
  constructor(game) {
    this.game = game;
    this.pos = { x: 0, y: 80, z: 0 }; this.vel = { x: 0, y: 0, z: 0 };
    this.w = 0.3; this.h = 1.8; this.yaw = 0; this.pitch = 0;
    this.onGround = false; this.sneaking = false; this.sprinting = false;
    this.hp = 20; this.food = 20; this.sat = 5; this.exhaust = 0; this.xp = 0; this.level = 0; this.air = 10;
    this.inv = new Array(36).fill(null); this.sel = 0; this.fuel = 0;
    this.fallStart = null; this.regenT = 0; this.starveT = 0; this.hurtCd = 0; this.burn = 0; this.slowT = 0;
    this.dead = false; this.breaking = null; this.breakProg = 0; this.swing = 0; this.bob = 0; this.stepAcc = 0;
    this.thirdPerson = false;
    this.input = { f: 0, b: 0, l: 0, r: 0, jump: false, sneak: false, sprint: false, attack: false, use: false };
  }

  // ---------- inventory ----------
  give(name, n = 1) {
    const id = typeof name === 'number' ? name : idOf(name); if (id === undefined) return n;
    const d = info(id), stack = d.stack || 64;
    for (let i = 0; i < 36 && n > 0; i++) { const s = this.inv[i]; if (s && s.id === id && s.n < stack && !d.dur) { const k = Math.min(stack - s.n, n); s.n += k; n -= k; } }
    for (let i = 0; i < 36 && n > 0; i++) if (!this.inv[i]) { const k = Math.min(stack, n); this.inv[i] = { id, n: k, dur: d.dur || 0 }; n -= k; }
    this.game.ui.refreshHotbar();
    return n;
  }
  count(test) { let c = 0; for (const s of this.inv) if (s && test(s.id)) c += s.n; return c; }
  take(test, n) { for (let i = 35; i >= 0 && n > 0; i--) { const s = this.inv[i]; if (s && test(s.id)) { const k = Math.min(s.n, n); s.n -= k; n -= k; if (s.n <= 0) this.inv[i] = null; } } this.game.ui.refreshHotbar(); }
  held() { return this.inv[this.sel]; }
  heldInfo() { const h = this.held(); return h ? info(h.id) : null; }
  useDurability() {
    const h = this.held(); if (!h) return; const d = info(h.id); if (!d.dur) return;
    h.dur--; if (h.dur <= 0) { this.inv[this.sel] = null; sfx('break', { mat: 'wood' }); this.game.chat('Your ' + d.label + ' broke!'); }
    this.game.ui.refreshHotbar();
  }

  // ---------- damage / food / xp ----------
  damage(amt, src, knock) {
    if (this.dead || this.hurtCd > 0 || amt <= 0) return;
    this.hp -= amt; this.hurtCd = 0.5; this.exhaust += 0.1;
    sfx('hurt'); this.game.ui.flashHurt();
    if (this.game.settings.vibration && navigator.vibrate) try { navigator.vibrate(60); } catch (e) { }
    if (knock) { this.vel.x += knock.x * 7; this.vel.z += knock.z * 7; this.vel.y = Math.max(this.vel.y, 4.5); }
    if (this.hp <= 0) { this.hp = 0; this.die(src); }
    this.game.ui.refreshStats();
  }
  die(src) {
    this.dead = true; sfx('death');
    if (!this.game.settings.keepInventory) {
      for (let i = 0; i < 36; i++) { const s = this.inv[i]; if (s) { this.game.dropItem(s.id, s.n, this.pos.x, this.pos.y + 1, this.pos.z, s.dur); this.inv[i] = null; } }
      this.xp = 0; this.level = 0;
    }
    this.game.onDeath(src);
  }
  eat(d) {
    if (this.food >= 20) return false;
    this.food = Math.min(20, this.food + d.food * 2); this.sat = Math.min(this.food, this.sat + d.food * 1.2);
    sfx('eat'); if (d.poison && Math.random() < 0.6) { this.food = Math.max(0, this.food - 2); this.game.chat('That tasted rotten…'); }
    const h = this.held(); h.n--; if (h.n <= 0) this.inv[this.sel] = null;
    this.game.ui.refreshHotbar(); this.game.ui.refreshStats(); return true;
  }
  addXp(n) {
    this.xp += n * this.game.settings.xpMult;
    let need = this.xpNeed();
    while (this.xp >= need) { this.xp -= need; this.level++; need = this.xpNeed(); sfx('levelup'); }
    this.game.ui.refreshStats();
  }
  xpNeed() { return 7 + this.level * 3; }

  // ---------- tick ----------
  update(dt, world, cam) {
    if (this.dead) return;
    const s = this.game.settings, inp = this.input;
    this.hurtCd -= dt; this.slowT -= dt;
    // sneaking & sprinting
    this.sneaking = inp.sneak;
    const fwd = inp.f - inp.b, side = inp.r - inp.l;
    if (fwd <= 0 || this.sneaking || this.food <= 6) this.sprinting = false;
    else if (inp.sprint) this.sprinting = true;
    const inWater = this.inLiquid(world, B.water), inLava = this.inLiquid(world, B.lava);
    const headWater = world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y + 1.6), Math.floor(this.pos.z)) === B.water;
    let speed = this.sneaking ? 1.3 : this.sprinting ? 5.6 : 4.3;
    if (inWater) speed *= 0.55; if (this.slowT > 0) speed *= 0.5;
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    let mx = -sy * fwd + cy * side, mz = -cy * fwd - sy * side;
    const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    const accel = this.onGround ? 14 : (inWater ? 6 : 3);
    this.vel.x += (mx * speed - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (mz * speed - this.vel.z) * Math.min(1, accel * dt);
    // vertical
    if (inWater || inLava) {
      this.vel.y -= 9 * dt; this.vel.y *= Math.pow(0.2, dt);
      if (inp.jump) this.vel.y = Math.min(this.vel.y + 22 * dt, 3.2);
      if (this.sneaking) this.vel.y -= 6 * dt;
      this.fallStart = null;
    } else {
      this.vel.y -= 28 * dt; if (this.vel.y < -55) this.vel.y = -55;
      if (inp.jump && this.onGround) { this.vel.y = 8.6; this.exhaust += this.sprinting ? 0.2 : 0.05; if (this.sprinting) { this.vel.x += mx * 1.2; this.vel.z += mz * 1.2; } }
    }
    // auto jump
    const before = { x: this.pos.x, z: this.pos.z };
    moveEntity(world, this, dt, { step: 0.6, sneak: this.sneaking });
    if (s.autoJump && this.hitWall && this.onGround && ml > 0.1 && !inWater) {
      const fx = Math.floor(this.pos.x + mx * 0.6), fz = Math.floor(this.pos.z + mz * 0.6), fy = Math.floor(this.pos.y);
      const a = world.getBlock(fx, fy + 1, fz), b2 = world.getBlock(fx, fy + 2, fz);
      if (!(boxesOf(a)) && !(boxesOf(b2))) this.vel.y = 8.6;
    }
    // fall damage
    if (!this.onGround && !inWater) { if (this.fallStart === null || this.pos.y > this.fallStart) this.fallStart = this.pos.y; }
    else if (this.fallStart !== null) {
      const fall = this.fallStart - this.pos.y; this.fallStart = null;
      if (fall > 3.5 && s.fallDamage && !inWater) this.damage(Math.floor(fall - 3), 'Fell from a high place');
    }
    // environment damage
    if (inLava) { this.damage(4, 'Tried to swim in lava'); this.burn = 4; }
    if (this.burn > 0) { this.burn -= dt; if (inWater) this.burn = 0; else if (Math.random() < dt * 1.2) this.damage(1, 'Burned to death'); }
    const below = world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.1), Math.floor(this.pos.z));
    for (const [ox, oz] of [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) if (world.getBlock(Math.floor(this.pos.x + ox), Math.floor(this.pos.y + 0.5), Math.floor(this.pos.z + oz)) === B.cactus) { this.damage(1, 'Pricked to death by a cactus'); break; }
    // air
    if (headWater) { this.air -= dt * 0.7; if (this.air <= 0) { this.air = 0; if (Math.random() < dt) this.damage(2, 'Drowned'); } } else this.air = Math.min(10, this.air + dt * 4);
    // food
    const moved = Math.hypot(this.pos.x - before.x, this.pos.z - before.z);
    this.exhaust += moved * (this.sprinting ? 0.1 : 0.01) * s.hungerDrain;
    if (this.exhaust >= 4) { this.exhaust -= 4; if (this.sat > 0) this.sat = Math.max(0, this.sat - 1); else { this.food = Math.max(0, this.food - 1); this.game.ui.refreshStats(); } }
    this.regenT += dt;
    if (s.naturalRegen && this.food >= 18 && this.hp < 20 && this.regenT > 3) { this.regenT = 0; this.hp = Math.min(20, this.hp + 1); this.exhaust += 1.5; this.game.ui.refreshStats(); }
    if (this.food <= 0) { this.starveT += dt; if (this.starveT > 4) { this.starveT = 0; const floor = s.difficulty === 'Hard' ? 0 : s.difficulty === 'Normal' ? 1 : 10; if (this.hp > floor) this.damage(1, 'Starved'); } }
    // footsteps
    if (this.onGround && moved > 0) { this.stepAcc += moved; if (this.stepAcc > (this.sprinting ? 2.2 : 1.8)) { this.stepAcc = 0; if (!this.sneaking) sfx('step', { mat: matOf(BLOCKS[below] ? BLOCKS[below].name : 'dirt') }); } }
    if (this.pos.y < -30) this.damage(100, 'Fell out of the world');
    this.bob += moved * 2.2;
    this.updateCamera(cam, dt);
  }
  inLiquid(world, id) { return world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y + 0.3), Math.floor(this.pos.z)) === id; }
  eyeHeight() { return this.sneaking ? 1.32 : 1.62; }
  updateCamera(cam, dt) {
    const s = this.game.settings;
    const eh = this.eyeHeight();
    this._eh = this._eh === undefined ? eh : this._eh + (eh - this._eh) * Math.min(1, dt * 12);
    let bx = 0, by = 0;
    if (s.viewBob && this.onGround) { const sp = Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 5); bx = Math.sin(this.bob) * 0.04 * sp; by = Math.abs(Math.cos(this.bob)) * 0.06 * sp; }
    cam.rotation.order = 'YXZ'; cam.rotation.y = this.yaw; cam.rotation.x = this.pitch;
    const ex = this.pos.x + Math.cos(this.yaw) * bx, ey = this.pos.y + this._eh + by, ez = this.pos.z - Math.sin(this.yaw) * bx;
    if (this.thirdPerson) {
      const d = 4.2, dx = Math.sin(this.yaw) * Math.cos(this.pitch), dy = -Math.sin(this.pitch), dz = Math.cos(this.yaw) * Math.cos(this.pitch);
      // pull in if blocked
      const hit = raycast(this.game.world, ex, ey, ez, dx, dy, dz, d, id => OPAQUE[id] === 1 && !BLOCKS[id].cutout);
      const dist = hit ? Math.max(0.5, hit.dist - 0.3) : d;
      cam.position.set(ex + dx * dist, ey + dy * dist, ez + dz * dist);
    } else cam.position.set(ex, ey, ez);
  }
  lookDir() { const cp = Math.cos(this.pitch); return { x: -Math.sin(this.yaw) * cp, y: Math.sin(this.pitch), z: -Math.cos(this.yaw) * cp }; }
  eye() { return { x: this.pos.x, y: this.pos.y + (this._eh || 1.62), z: this.pos.z }; }

  // ---------- breaking / placing ----------
  target(world) {
    const o = this.eye(), d = this.lookDir();
    const blk = raycast(world, o.x, o.y, o.z, d.x, d.y, d.z, 5, id => KIND[id] !== 4);
    const mob = this.game.mobs.rayHit(o, d, 4);
    if (mob && (!blk || mob.dist < blk.dist)) return { mob: mob.mob };
    return blk ? { block: blk } : null;
  }
  breakTime(id) {
    const d = BLOCKS[id]; if (d.hardness < 0) return Infinity; if (d.hardness === 0) return 0.05;
    const h = this.heldInfo();
    let t = d.hardness * 1.5;
    const right = h && h.tool && h.tool === d.tool;
    if (right) t /= h.speed;
    else if (d.tool === 'pick' && d.tier > 0) t *= 3.3;
    if (h && h.tool === 'sword' && d.name.endsWith('leaves')) t /= 3;
    if (!this.onGround) t *= 2;
    return t / this.game.settings.mineSpeed;
  }
  canHarvest(id) {
    const d = BLOCKS[id]; if (!d.tier || d.tool !== 'pick') return true;
    const h = this.heldInfo(); return !!(h && h.tool === 'pick' && h.tier >= d.tier);
  }
  attackMob(m) {
    const h = this.heldInfo(); const dmg = h && h.damage ? h.damage : 1;
    const crit = !this.onGround && this.vel.y < 0 ? 1.5 : 1;
    this.game.mobs.damage(m, dmg * crit, this); sfx('hit'); this.swing = 1; this.exhaust += 0.1;
    if (h && h.dur) this.useDurability();
  }
  finishBreak(world, b) {
    const d = BLOCKS[b.id];
    world.setBlock(b.x, b.y, b.z, 0);
    sfx('break', { mat: matOf(d.name) });
    this.game.particlesFor(b.x + 0.5, b.y + 0.5, b.z + 0.5, b.id);
    this.exhaust += 0.005;
    if (this.canHarvest(b.id)) {
      let drop = d.drop;
      if (drop === undefined) drop = d.name;
      if (typeof drop === 'string' && drop.endsWith('?')) { const nm = drop.slice(0, -1); drop = Math.random() < (nm === 'apple' ? 0.06 : 0.1) ? nm : null; if (!drop && d.cutout && Math.random() < 0.05) drop = 'stick'; }
      if (drop) this.game.dropItem(drop, 1, b.x + 0.5, b.y + 0.4, b.z + 0.5);
      if (d.xp) this.game.giveXp(d.xp, { x: b.x + .5, y: b.y + .5, z: b.z + .5 });
    }
    if (d.container) this.game.dropContainer(b.x, b.y, b.z);
    const h = this.heldInfo(); if (h && h.dur && d.hardness > 0) this.useDurability();
    // plants on top pop off
    const above = world.getBlock(b.x, b.y + 1, b.z);
    if (above && (KIND[above] === 3 || BLOCKS[above].name === 'torch' || BLOCKS[above].name === 'books' || BLOCKS[above].name === 'lantern' || above === B.cactus)) { const bd = BLOCKS[above]; world.setBlock(b.x, b.y + 1, b.z, 0); const dr = bd.drop === undefined ? bd.name : bd.drop; if (dr && !String(dr).endsWith('?')) this.game.dropItem(dr, 1, b.x + .5, b.y + 1.3, b.z + .5); }
  }
  tryUse(world) {
    const t = this.target(world);
    const h = this.held(), hi = h ? info(h.id) : null;
    // interact with stations / containers
    if (t && t.block && !this.sneaking) {
      const d = BLOCKS[t.block.id];
      if (d.container) { this.game.openContainer(t.block); return; }
      if (d.station === 'bench' || d.station === 'furnace') { this.game.ui.openInventory(); return; }
      if (d.name === 'chair') { this.game.chat('You sit for a moment and rest.'); return; }
    }
    if (hi && hi.food) { if (this.eat(hi)) { this.swing = 1; } return; }
    if (t && t.mob) { this.attackMob(t.mob); return; }
    if (!t || !t.block || !h || isItem(h.id)) return;
    const b = t.block, nx = b.x + b.nx, ny = b.y + b.ny, nz = b.z + b.nz;
    const cur = world.getBlock(nx, ny, nz);
    if (cur !== 0 && cur !== B.water && KIND[cur] !== 3) return;
    const id = h.id;
    const boxes = boxesOf(id);
    if (boxes) { // don't place inside the player
      for (const bx of boxes) {
        const x0 = nx + bx[0], y0 = ny + bx[1], z0 = nz + bx[2], x1 = nx + bx[3], y1 = ny + bx[4], z1 = nz + bx[5];
        if (x1 > this.pos.x - this.w && x0 < this.pos.x + this.w && y1 > this.pos.y && y0 < this.pos.y + this.h && z1 > this.pos.z - this.w && z0 < this.pos.z + this.w) return;
      }
      for (const m of this.game.mobs.mobs) if (Math.abs(m.pos.x - nx - 0.5) < m.w + 0.5 && Math.abs(m.pos.z - nz - 0.5) < m.w + 0.5 && m.pos.y < ny + 1 && m.pos.y + m.h > ny) return;
    }
    // plants need ground
    if (KIND[id] === 3 && !boxesOf(world.getBlock(nx, ny - 1, nz))) return;
    world.setBlock(nx, ny, nz, id);
    sfx('place', { mat: matOf(BLOCKS[id].name) }); this.swing = 1;
    h.n--; if (h.n <= 0) this.inv[this.sel] = null;
    this.game.ui.refreshHotbar();
  }
  updateBreaking(dt, world) {
    if (!this.input.attack || this.dead) { this.breaking = null; this.breakProg = 0; this.game.setCrack(null); return; }
    const t = this.target(world);
    if (t && t.mob) { if (!this._attackHeld) { this.attackMob(t.mob); this._attackHeld = 0.5; } this._attackHeld -= dt; if (this._attackHeld <= 0) this._attackHeld = 0; this.game.setCrack(null); return; }
    this._attackHeld = 0;
    if (!t || !t.block) { this.breaking = null; this.breakProg = 0; this.game.setCrack(null); this.swing = Math.max(this.swing, 0.3); return; }
    const b = t.block;
    if (!this.breaking || this.breaking.x !== b.x || this.breaking.y !== b.y || this.breaking.z !== b.z) { this.breaking = b; this.breakProg = 0; }
    const bt = this.breakTime(b.id);
    if (bt === Infinity) return;
    this.breakProg += dt / bt;
    this.swing = Math.max(this.swing, 0.6);
    if ((this._digT = (this._digT || 0) - dt) <= 0) { this._digT = 0.22; sfx('dig', { mat: matOf(BLOCKS[b.id].name) }); }
    if (this.breakProg >= 1) { this.finishBreak(world, b); this.breaking = null; this.breakProg = 0; this.game.setCrack(null); }
    else this.game.setCrack(b, this.breakProg);
  }
}

// ---------- player avatar (used in third person) ----------
export function buildAvatar() {
  const p = bipedParts({ skin: '#d8a880', shirt: '#3e6a3a', pants: '#5a4430', arms: '#3e6a3a', hands: '#d8a880', eye: '#fff', pupil: '#2a4a8a' });
  p.push(
    { s: [0.5, 0.14, 0.5], at: [0, 0.44, 0], c: '#5a3a1e', parent: 'head' },          // hair
    { s: [0.5, 0.3, 0.1], at: [0, 0.3, -0.22], c: '#5a3a1e', parent: 'head' },
    { s: [0.52, 0.08, 0.28], at: [0, 0.95, 0], c: '#4a3220' },                         // belt
    { s: [0.1, 0.08, 0.04], at: [0, 0.95, 0.15], c: '#d8a020' },                       // buckle
    { s: [0.26, 0.16, 0.28], at: [0, -0.68, 0.02], c: '#3a2a1a', parent: 'legL' },     // boots
    { s: [0.26, 0.16, 0.28], at: [0, -0.68, 0.02], c: '#3a2a1a', parent: 'legR' },
    { s: [0.56, 0.7, 0.06], at: [0, 1.2, -0.17], c: '#7a2a24' },                       // cape
  );
  return buildModel(p);
}

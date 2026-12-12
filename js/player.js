// SURGE Player: Survival + Creative flight/instant-break/pick-block, 3D mystic adventurer avatar, spawn eggs.
import * as THREE from 'three';
import { BLOCKS, B, info, isItem, idOf } from './blocks.js';
import { moveEntity, raycast, boxesOf } from './physics.js';
import { KIND, OPAQUE, UNLOADED } from './world.js';
import { sfx, matOf } from './audio.js';
import { buildModel, bipedParts } from './mobs.js';

export class Player {
  constructor(game, mode = 'survival') {
    this.game = game;
    this.mode = mode; // 'survival' | 'creative'
    this.flying = false;
    this.pos = { x: 0, y: 80, z: 0 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.w = 0.3; this.h = 1.8; this.yaw = 0; this.pitch = 0;
    this.onGround = false; this.sneaking = false; this.sprinting = false;
    this.hp = 20; this.food = 20; this.sat = 5; this.exhaust = 0; this.xp = 0; this.level = 0; this.air = 10;
    this.inv = new Array(36).fill(null); this.sel = 0; this.fuel = 0;
    this.fallStart = null; this.regenT = 0; this.starveT = 0; this.hurtCd = 0; this.burn = 0; this.slowT = 0;
    this.dead = false; this.breaking = null; this.breakProg = 0; this.swing = 0; this.bob = 0; this.stepAcc = 0;
    this.creativeBreakCd = 0;
    this.spellCd = 0;
    this.blessingT = 0;
    this.sitting = null;
    this.thirdPerson = false;
    this.input = { f: 0, b: 0, l: 0, r: 0, jump: false, sneak: false, sprint: false, attack: false, use: false, flyUp: false, flyDown: false };
  }

  setMode(mode) {
    this.mode = mode === 'creative' ? 'creative' : 'survival';
    if (this.mode === 'survival') {
      this.flying = false;
    } else {
      this.hp = 20; this.food = 20; this.air = 10; this.burn = 0; this.dead = false;
    }
    this.game.ui && this.game.ui.refreshMode();
    this.game.ui && this.game.ui.refreshStats();
  }

  toggleFly() {
    if (this.mode !== 'creative') return;
    this.flying = !this.flying;
    this.vel.y = this.flying ? 1.5 : 0;
    this.fallStart = null;
    sfx('fly');
    this.game.ui && this.game.ui.refreshMode();
  }

  give(name, n = 1) {
    const id = typeof name === 'number' ? name : idOf(name);
    if (id === undefined) return n;
    const d = info(id), stack = d.stack || 64;
    for (let i = 0; i < 36 && n > 0; i++) {
      const s = this.inv[i];
      if (s && s.id === id && s.n < stack && !d.dur) {
        const k = Math.min(stack - s.n, n); s.n += k; n -= k;
      }
    }
    for (let i = 0; i < 36 && n > 0; i++) {
      if (!this.inv[i]) {
        const k = Math.min(stack, n);
        this.inv[i] = { id, n: k, dur: d.dur || 0 };
        n -= k;
      }
    }
    this.game.ui && this.game.ui.refreshHotbar();
    return n;
  }

  count(test) { let c = 0; for (const s of this.inv) if (s && test(s.id)) c += s.n; return c; }
  take(test, n) {
    for (let i = 35; i >= 0 && n > 0; i--) {
      const s = this.inv[i];
      if (s && test(s.id)) {
        const k = Math.min(s.n, n); s.n -= k; n -= k;
        if (s.n <= 0) this.inv[i] = null;
      }
    }
    this.game.ui && this.game.ui.refreshHotbar();
  }
  held() { return this.inv[this.sel]; }
  heldInfo() { const h = this.held(); return h ? info(h.id) : null; }

  useDurability() {
    if (this.mode === 'creative') return;
    const h = this.held(); if (!h) return;
    const d = info(h.id); if (!d.dur) return;
    h.dur--;
    if (h.dur <= 0) {
      this.inv[this.sel] = null;
      sfx('break', { mat: 'wood' });
      this.game.chat('Your ' + d.label + ' broke!');
    }
    this.game.ui.refreshHotbar();
  }

  damage(amt, src, knock) {
    if (this.mode === 'creative') return;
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
      for (let i = 0; i < 36; i++) {
        const s = this.inv[i];
        if (s) { this.game.dropItem(s.id, s.n, this.pos.x, this.pos.y + 1, this.pos.z, s.dur); this.inv[i] = null; }
      }
      this.xp = 0; this.level = 0;
    }
    this.game.onDeath(src);
  }

  eat(d) {
    if (this.mode === 'creative' && !d.heal) return false;
    if (this.food >= 20 && (!d.heal || this.hp >= 20)) return false;
    this.food = Math.min(20, this.food + d.food * 2);
    this.sat = Math.min(this.food, this.sat + d.food * 1.2);
    if (d.heal) {
      this.hp = Math.min(20, this.hp + d.heal);
      this.blessingT = Math.max(this.blessingT, 45);
      sfx('blessing');
      this.game.burst(this.pos.x, this.pos.y + 1.2, this.pos.z, 0xffe064, 14);
    } else {
      sfx('eat');
    }
    if (d.poison && Math.random() < 0.6) { this.food = Math.max(0, this.food - 2); this.game.chat('That tasted rotten…'); }
    if (this.mode !== 'creative') {
      const h = this.held(); h.n--; if (h.n <= 0) this.inv[this.sel] = null;
      this.game.ui.refreshHotbar();
    }
    this.game.ui.refreshStats();
    return true;
  }

  addXp(n) {
    const bonus = this.game.daily ? this.game.daily.xpBonusMultiplier() : 1;
    this.xp += n * this.game.settings.xpMult * bonus;
    let need = this.xpNeed();
    while (this.xp >= need) { this.xp -= need; this.level++; need = this.xpNeed(); sfx('levelup'); }
    this.game.ui.refreshStats();
  }
  xpNeed() { return 7 + this.level * 3; }

  update(dt, world, cam) {
    if (this.dead) return;
    const s = this.game.settings, inp = this.input;
    const creative = this.mode === 'creative';
    this.hurtCd -= dt; this.slowT -= dt; this.creativeBreakCd -= dt; this.spellCd -= dt;
    if (this.blessingT > 0) this.blessingT = Math.max(0, this.blessingT - dt);

    const fwd = inp.f - inp.b, side = inp.r - inp.l;
    if (this.sitting) {
      if (fwd !== 0 || side !== 0 || inp.jump || inp.sneak) {
        this.sitting = null;
      } else {
        this.pos.x = this.sitting.x; this.pos.y = this.sitting.y; this.pos.z = this.sitting.z;
        this.vel.x = this.vel.y = this.vel.z = 0;
        this.onGround = true;
        this.updateCamera(cam, dt);
        return;
      }
    }

    this.sneaking = inp.sneak && !this.flying;
    if (fwd <= 0 || this.sneaking || (!creative && this.food <= 6)) this.sprinting = false;
    else if (inp.sprint) this.sprinting = true;

    const inWater = this.inLiquid(world, B.water), inLava = this.inLiquid(world, B.lava);
    if (inWater && !this._wasInWater) sfx('splash');
    this._wasInWater = inWater;
    const headWater = world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y + 1.6), Math.floor(this.pos.z)) === B.water;

    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    let mx = -sy * fwd + cy * side, mz = -cy * fwd - sy * side;
    const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }

    const before = { x: this.pos.x, z: this.pos.z };

    if (this.flying && creative) {
      // Smooth 3D Creative Flight
      const flySpeed = this.sprinting ? 14.5 : 8.5;
      this.vel.x += (mx * flySpeed - this.vel.x) * Math.min(1, 10 * dt);
      this.vel.z += (mz * flySpeed - this.vel.z) * Math.min(1, 10 * dt);
      const vDir = (inp.jump || inp.flyUp ? 1 : 0) - (inp.sneak || inp.flyDown ? 1 : 0);
      this.vel.y += (vDir * 7.5 - this.vel.y) * Math.min(1, 10 * dt);
      moveEntity(world, this, dt, { step: 0 });
      if (this.onGround && vDir < 0) { this.flying = false; this.game.ui && this.game.ui.refreshMode(); }
      this.fallStart = null;
    } else {
      let speed = this.sneaking ? 1.3 : this.sprinting ? 5.8 : 4.35;
      if (this.blessingT > 0) speed *= 1.24;
      if (inWater) speed *= 0.55;
      if (this.slowT > 0 && !creative) speed *= 0.5;
      const accel = this.onGround ? 14 : (inWater ? 6 : 3);
      this.vel.x += (mx * speed - this.vel.x) * Math.min(1, accel * dt);
      this.vel.z += (mz * speed - this.vel.z) * Math.min(1, accel * dt);

      if (inWater || inLava) {
        this.vel.y -= 9 * dt; this.vel.y *= Math.pow(0.2, dt);
        if (inp.jump) this.vel.y = Math.min(this.vel.y + 22 * dt, 3.4);
        if (this.sneaking) this.vel.y -= 6 * dt;
        this.fallStart = null;
      } else {
        this.vel.y -= 28 * dt; if (this.vel.y < -55) this.vel.y = -55;
        if (inp.jump && this.onGround) {
          this.vel.y = this.blessingT > 0 ? 10.2 : 8.6;
          this.exhaust += this.sprinting ? 0.2 : 0.05;
          if (this.sprinting) { this.vel.x += mx * 1.2; this.vel.z += mz * 1.2; }
        }
      }

      moveEntity(world, this, dt, { step: 0.6, sneak: this.sneaking });
      if (s.autoJump && this.hitWall && this.onGround && ml > 0.1 && !inWater) {
        const fx = Math.floor(this.pos.x + mx * 0.6), fz = Math.floor(this.pos.z + mz * 0.6), fy = Math.floor(this.pos.y);
        const a = world.getBlock(fx, fy + 1, fz), b2 = world.getBlock(fx, fy + 2, fz);
        if (!boxesOf(a) && !boxesOf(b2)) this.vel.y = 8.6;
      }
    }

    const moved = Math.hypot(this.pos.x - before.x, this.pos.z - before.z);

    if (!creative) {
      if (!this.onGround && !inWater) { if (this.fallStart === null || this.pos.y > this.fallStart) this.fallStart = this.pos.y; }
      else if (this.fallStart !== null) {
        const fall = this.fallStart - this.pos.y; this.fallStart = null;
        if (fall > 3.5 && s.fallDamage && !inWater) this.damage(Math.floor(fall - 3), 'Fell from a high place');
      }
      if (inLava) { this.damage(4, 'Tried to swim in lava'); this.burn = 4; }
      if (this.burn > 0) { this.burn -= dt; if (inWater) this.burn = 0; else if (Math.random() < dt * 1.2) this.damage(1, 'Burned to death'); }
      for (const [ox, oz] of [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]])
        if (world.getBlock(Math.floor(this.pos.x + ox), Math.floor(this.pos.y + 0.5), Math.floor(this.pos.z + oz)) === B.cactus) {
          this.damage(1, 'Pricked to death by a cactus'); break;
        }
      if (headWater) { this.air -= dt * 0.7; if (this.air <= 0) { this.air = 0; if (Math.random() < dt) this.damage(2, 'Drowned'); } }
      else this.air = Math.min(10, this.air + dt * 4);

      this.exhaust += moved * (this.sprinting ? 0.1 : 0.01) * s.hungerDrain;
      if (this.exhaust >= 4) {
        this.exhaust -= 4;
        if (this.sat > 0) this.sat = Math.max(0, this.sat - 1);
        else { this.food = Math.max(0, this.food - 1); this.game.ui.refreshStats(); }
      }
      this.regenT += dt;
      if (s.naturalRegen && this.food >= 18 && this.hp < 20 && this.regenT > 3) {
        this.regenT = 0; this.hp = Math.min(20, this.hp + 1); this.exhaust += 1.5; this.game.ui.refreshStats();
      }
      if (this.food <= 0) {
        this.starveT += dt;
        if (this.starveT > 4) {
          this.starveT = 0;
          const floor = s.difficulty === 'Hard' ? 0 : s.difficulty === 'Normal' ? 1 : 10;
          if (this.hp > floor) this.damage(1, 'Starved');
        }
      }
      if (this.pos.y < -30) this.damage(100, 'Fell out of the world');
    } else if (this.pos.y < -20) {
      this.pos.y = 85; this.vel.y = 0;
    }

    const below = world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.1), Math.floor(this.pos.z));
    if (this.onGround && !this.flying && moved > 0) {
      this.stepAcc += moved;
      if (this.stepAcc > (this.sprinting ? 2.2 : 1.8)) {
        this.stepAcc = 0;
        if (!this.sneaking) sfx('step', { mat: matOf(BLOCKS[below] ? BLOCKS[below].name : 'dirt') });
      }
    }
    this.bob += moved * (this.flying ? 0.5 : 2.2);
    this.updateCamera(cam, dt);
  }

  inLiquid(world, id) { return world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y + 0.3), Math.floor(this.pos.z)) === id; }
  eyeHeight() { return this.sitting ? 1.18 : (this.sneaking ? 1.32 : 1.62); }

  updateCamera(cam, dt) {
    const s = this.game.settings;
    const eh = this.eyeHeight();
    this._eh = this._eh === undefined ? eh : this._eh + (eh - this._eh) * Math.min(1, dt * 12);
    let bx = 0, by = 0;
    if (s.viewBob && this.onGround && !this.flying) {
      const sp = Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 5);
      bx = Math.sin(this.bob) * 0.04 * sp;
      by = Math.abs(Math.cos(this.bob)) * 0.06 * sp;
    }
    cam.rotation.order = 'YXZ'; cam.rotation.y = this.yaw; cam.rotation.x = this.pitch; cam.rotation.z = 0;
    const ex = this.pos.x + Math.cos(this.yaw) * bx, ey = this.pos.y + this._eh + by, ez = this.pos.z - Math.sin(this.yaw) * bx;
    if (this.thirdPerson) {
      const d = 4.2, dx = Math.sin(this.yaw) * Math.cos(this.pitch), dy = -Math.sin(this.pitch), dz = Math.cos(this.yaw) * Math.cos(this.pitch);
      const hit = raycast(this.game.world, ex, ey, ez, dx, dy, dz, d, id => OPAQUE[id] === 1 && !BLOCKS[id].cutout);
      const dist = hit ? Math.max(0.5, hit.dist - 0.3) : d;
      cam.position.set(ex + dx * dist, ey + dy * dist, ez + dz * dist);
    } else {
      cam.position.set(ex, ey, ez);
    }
  }

  lookDir() { const cp = Math.cos(this.pitch); return { x: -Math.sin(this.yaw) * cp, y: Math.sin(this.pitch), z: -Math.cos(this.yaw) * cp }; }
  eye() { return { x: this.pos.x, y: this.pos.y + (this._eh || 1.62), z: this.pos.z }; }

  target(world) {
    const o = this.eye(), d = this.lookDir();
    const reach = this.mode === 'creative' ? 7 : 5;
    const blk = raycast(world, o.x, o.y, o.z, d.x, d.y, d.z, reach, id => KIND[id] !== 4);
    const mob = this.game.mobs.rayHit(o, d, Math.min(reach, 5));
    if (mob && (!blk || mob.dist < blk.dist)) return { mob: mob.mob };
    return blk ? { block: blk } : null;
  }

  pickBlock(world) {
    if (this.mode !== 'creative') return;
    const t = this.target(world);
    if (!t || !t.block) return;
    const id = t.block.id;
    if (!BLOCKS[id] || id === 0) return;
    const existing = this.inv.slice(0, 9).findIndex(s => s && s.id === id);
    if (existing >= 0) { this.sel = existing; }
    else { this.inv[this.sel] = { id, n: 64, dur: 0 }; }
    sfx('click');
    this.game.ui.refreshHotbar();
    this.game.ui.showName();
  }

  breakTime(id) {
    if (this.mode === 'creative') return 0.01;
    const d = BLOCKS[id]; if (!d || d.hardness < 0) return Infinity;
    if (d.hardness === 0) return 0.05;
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
    const d = BLOCKS[id]; if (!d || !d.tier || d.tool !== 'pick') return true;
    const h = this.heldInfo(); return !!(h && h.tool === 'pick' && h.tier >= d.tier);
  }

  attackMob(m) {
    const h = this.heldInfo();
    const dmg = h && h.damage ? h.damage : (this.mode === 'creative' ? 12 : 1);
    const crit = !this.onGround && this.vel.y < 0 ? 1.5 : 1;
    this.game.mobs.damage(m, dmg * crit, this);
    sfx(h && h.magic ? 'magic' : 'hit');
    if (h && h.magic) this.game.burst(m.pos.x, m.pos.y + m.h * 0.6, m.pos.z, 0xb878ff, 8);
    this.swing = 1;
    this.exhaust += 0.1;
    if (h && h.dur) this.useDurability();
  }

  finishBreak(world, b) {
    const d = BLOCKS[b.id]; if (!d) return;
    world.setBlock(b.x, b.y, b.z, 0);
    sfx(d.magic ? 'crystal' : 'break', { mat: matOf(d.name) });
    this.game.particlesFor(b.x + 0.5, b.y + 0.5, b.z + 0.5, b.id);
    if (d.magic) this.game.burst(b.x + 0.5, b.y + 0.5, b.z + 0.5, 0x72f8ff, 8);
    if (this.game.daily) this.game.daily.record('mine', 1, this.game);

    if (this.mode !== 'creative') {
      this.exhaust += 0.005;
      if (this.canHarvest(b.id)) {
        let drop = d.drop;
        if (drop === undefined) drop = d.name;
        if (typeof drop === 'string' && drop.endsWith('?')) {
          const nm = drop.slice(0, -1);
          drop = Math.random() < (nm === 'apple' ? 0.06 : 0.1) ? nm : null;
          if (!drop && d.cutout && Math.random() < 0.05) drop = 'stick';
        }
        if (drop) this.game.dropItem(drop, 1, b.x + 0.5, b.y + 0.4, b.z + 0.5);
        if (d.xp) this.game.giveXp(d.xp, { x: b.x + 0.5, y: b.y + 0.5, z: b.z + 0.5 });
      }
      if (d.container) this.game.dropContainer(b.x, b.y, b.z);
      const h = this.heldInfo(); if (h && h.dur && d.hardness > 0) this.useDurability();
    } else {
      if (d.container) this.game.world.containers.delete(b.x + ',' + b.y + ',' + b.z);
    }

    const above = world.getBlock(b.x, b.y + 1, b.z);
    if (above && above !== UNLOADED && BLOCKS[above] && (KIND[above] === 3 || BLOCKS[above].name === 'torch' || BLOCKS[above].name === 'books' || BLOCKS[above].name === 'lantern' || BLOCKS[above].name === 'arcane_lantern' || above === B.cactus)) {
      const bd = BLOCKS[above];
      world.setBlock(b.x, b.y + 1, b.z, 0);
      if (this.mode !== 'creative') {
        const dr = bd.drop === undefined ? bd.name : bd.drop;
        if (dr && !String(dr).endsWith('?')) this.game.dropItem(dr, 1, b.x + 0.5, b.y + 1.3, b.z + 0.5);
      }
    }
  }

  tryUse(world) {
    const t = this.target(world);
    const h = this.held(), hi = h ? info(h.id) : null;

    // Spawn Eggs (works anywhere you look!)
    if (hi && hi.spawnSpecies && t && t.block) {
      const b = t.block;
      this.game.mobs.spawnFromEgg(hi.spawnSpecies, b.x + b.nx + 0.5, b.y + b.ny, b.z + b.nz + 0.5);
      this.swing = 1;
      if (this.mode !== 'creative') {
        h.n--; if (h.n <= 0) this.inv[this.sel] = null;
        this.game.ui.refreshHotbar();
      }
      return;
    }

    // Starter Cave / Waystone Recall Stone
    if (hi && hi.recall) {
      if (this.game.spawnPoint) {
        Object.assign(this.pos, this.game.spawnPoint);
        this.vel = { x: 0, y: 0, z: 0 };
        this.sitting = null;
        sfx('portal');
        this.game.burst(this.pos.x, this.pos.y + 1, this.pos.z, 0x64f4ff, 22);
        this.game.toast('Arcane Recall', 'Returned to your bound sanctuary');
        this.swing = 1;
      }
      return;
    }

    // Friendly Villager Trading & Lore
    if (t && t.mob && t.mob.sp.id === 'villager') {
      this.game.openVillagerTrade ? this.game.openVillagerTrade(t.mob) : this.game.mobs.interactVillager(t.mob, this);
      this.swing = 1;
      return;
    }

    // First Quest: The Injured Wolf & Companion Sit/Follow toggle
    if (t && t.mob && t.mob.questWolf && this.game.quest) {
      if (this.game.quest.interactWolf(t.mob, this)) { this.swing = 1; return; }
    }
    // Taming Wolves, Fire Wolves, White Wolves & Cats + Feeding passive animals
    if (t && t.mob && t.mob.tamed && t.mob.sp.id.includes('wolf') && !hi) {
      t.mob.sitting = !t.mob.sitting;
      t.mob.wolfState = t.mob.sitting ? 'sitting' : 'following';
      sfx('sit');
      this.game.chat(t.mob.sitting ? `${t.mob.sp.label} sits.` : `${t.mob.sp.label} follows you!`);
      return;
    }
    if (t && t.mob && hi && this.game.mobs.tryTameOrFeed && this.game.mobs.tryTameOrFeed(t.mob, hi, this)) {
      this.swing = 1;
      if (this.mode !== 'creative') {
        h.n--; if (h.n <= 0) this.inv[this.sel] = null;
        this.game.ui.refreshHotbar();
      }
      return;
    }

    // Interactive 3D Furniture & Mystical Blocks
    if (t && t.block && !this.sneaking) {
      const b = t.block;
      const d = BLOCKS[b.id];
      if (d && d.doorPair && B[d.doorPair] !== undefined) {
        world.setBlock(b.x, b.y, b.z, B[d.doorPair]);
        sfx('door');
        this.swing = 1;
        return;
      }
      if (d && d.sit) {
        this.sitting = { x: b.x + 0.5, y: b.y + 0.45, z: b.z + 0.5 };
        this.flying = false;
        sfx('sit');
        this.game.chat(`Seated on ${d.label}. Move or jump to stand up.`);
        return;
      }
      if (d && d.bed) {
        this.game.spawnPoint = { x: b.x + 0.5, y: b.y + 1.1, z: b.z + 0.5 };
        this.hp = 20; this.food = Math.max(this.food, 16);
        this.game.ui.refreshStats();
        const isNight = this.game.time > 0.48 || this.game.time < 0.01;
        if (isNight) {
          this.game.time = 0.02;
          this.game.toast('Rested Until Dawn', 'Respawn point set at bed');
        } else {
          this.game.toast('Respawn Point Set', 'Rest here at night to sleep until dawn');
        }
        sfx('blessing');
        this.game.burst(b.x + 0.5, b.y + 0.8, b.z + 0.5, 0xffe48a, 12);
        return;
      }
      if (d && (d.name === 'spell_altar' || d.name === 'open_grimoire')) {
        this.blessingT = 120;
        this.hp = 20; this.food = 20; this.sat = 8;
        this.game.ui.refreshStats();
        sfx('blessing');
        this.game.burst(b.x + 0.5, b.y + 1.2, b.z + 0.5, 0x8af8ff, 18);
        this.game.toast('Starlight Blessing!', '2 minutes of swift speed, high jump & full vitality');
        return;
      }
      if (d && d.waystone) {
        this.game.spawnPoint = { x: b.x + 0.5, y: b.y + 1.1, z: b.z + 1.5 };
        sfx('portal');
        this.game.burst(b.x + 0.5, b.y + 1.1, b.z + 0.5, 0x72f8ff, 18);
        this.game.toast('Waystone Attuned', 'Recall Stone & Respawn now bound here');
        return;
      }
      if (d && d.container) { this.game.openContainer(b); return; }
      if (d && (d.station === 'bench' || d.station === 'furnace')) { this.game.ui.openInventory(); return; }
    }

    // Magic Staffs, Enchanted Blades & Elven Longbow Spells
    if (hi && hi.spell && this.spellCd <= 0 && this.game.castSpell) {
      if (this.game.castSpell(hi.spell, this, hi)) {
        this.spellCd = hi.spell === 'arrow' ? 0.35 : 0.42;
        this.swing = 1;
        if (hi.dur) this.useDurability();
        return;
      }
    }

    if (hi && hi.food) { if (this.eat(hi)) this.swing = 1; return; }
    if (t && t.mob) { this.attackMob(t.mob); return; }
    if (!t || !t.block || !h || isItem(h.id)) return;

    const b = t.block, nx = b.x + b.nx, ny = b.y + b.ny, nz = b.z + b.nz;
    const cur = world.getBlock(nx, ny, nz);
    if (cur !== 0 && cur !== B.water && KIND[cur] !== 3) return;
    const id = h.id;
    const boxes = boxesOf(id);
    if (boxes) {
      for (const bx of boxes) {
        const x0 = nx + bx[0], y0 = ny + bx[1], z0 = nz + bx[2], x1 = nx + bx[3], y1 = ny + bx[4], z1 = nz + bx[5];
        if (x1 > this.pos.x - this.w && x0 < this.pos.x + this.w && y1 > this.pos.y && y0 < this.pos.y + this.h && z1 > this.pos.z - this.w && z0 < this.pos.z + this.w) return;
      }
      for (const m of this.game.mobs.mobs)
        if (Math.abs(m.pos.x - nx - 0.5) < m.w + 0.5 && Math.abs(m.pos.z - nz - 0.5) < m.w + 0.5 && m.pos.y < ny + 1 && m.pos.y + m.h > ny) return;
    }
    if (KIND[id] === 3 && !boxesOf(world.getBlock(nx, ny - 1, nz))) return;
    world.setBlock(nx, ny, nz, id);
    sfx(BLOCKS[id].magic ? 'chime' : 'place', { mat: matOf(BLOCKS[id].name) });
    if (BLOCKS[id].magic) this.game.burst(nx + 0.5, ny + 0.5, nz + 0.5, 0x9e72ff, 6);
    this.swing = 1;
    if (this.game.daily) this.game.daily.record('place', 1, this.game);
    if (this.mode !== 'creative') {
      h.n--; if (h.n <= 0) this.inv[this.sel] = null;
      this.game.ui.refreshHotbar();
    }
  }

  updateBreaking(dt, world) {
    if (!this.input.attack || this.dead) { this.breaking = null; this.breakProg = 0; this.game.setCrack(null); return; }
    const t = this.target(world);
    if (t && t.mob) {
      if (!this._attackHeld) { this.attackMob(t.mob); this._attackHeld = 0.45; }
      this._attackHeld -= dt; if (this._attackHeld <= 0) this._attackHeld = 0;
      this.game.setCrack(null); return;
    }
    this._attackHeld = 0;
    if (!t || !t.block) { this.breaking = null; this.breakProg = 0; this.game.setCrack(null); this.swing = Math.max(this.swing, 0.3); return; }
    const b = t.block;

    // Instant Creative Break with crisp repeat cadence
    if (this.mode === 'creative') {
      if (this.creativeBreakCd <= 0) {
        this.creativeBreakCd = 0.18;
        this.swing = 1;
        this.finishBreak(world, b);
      }
      this.game.setCrack(null);
      return;
    }

    if (!this.breaking || this.breaking.x !== b.x || this.breaking.y !== b.y || this.breaking.z !== b.z) {
      this.breaking = b; this.breakProg = 0;
    }
    const bt = this.breakTime(b.id);
    if (bt === Infinity) return;
    this.breakProg += dt / bt;
    this.swing = Math.max(this.swing, 0.6);
    if ((this._digT = (this._digT || 0) - dt) <= 0) { this._digT = 0.22; sfx('dig', { mat: matOf(BLOCKS[b.id].name) }); }
    if (this.breakProg >= 1) {
      this.finishBreak(world, b);
      this.breaking = null; this.breakProg = 0; this.game.setCrack(null);
    } else {
      this.game.setCrack(b, this.breakProg);
    }
  }
}

// ---------- 3D Redesigned Player Models (6 Selectable Medieval & Mystical Skins!) ----------
export const PLAYER_SKINS = [
  { id: 'adventurer', name: 'Mystic Adventurer', skin: '#e0b28a', shirt: '#36786a', pants: '#5c4a3a', hair: '#6e4628', cape: '#a42e48', trim: '#f0c84a', glow: '#76f6ff', helm: 'hood' },
  { id: 'archmage', name: 'Arcane Archmage', skin: '#e2b894', shirt: '#3e2c7c', pants: '#2a2254', hair: '#d8d4e8', cape: '#5c38a8', trim: '#70f2ff', glow: '#a878ff', helm: 'wizard' },
  { id: 'knight', name: 'Royal Knight', skin: '#dfb28c', shirt: '#9ea8b8', pants: '#687282', hair: '#5a3a20', cape: '#2a4ea4', trim: '#f2c844', glow: '#ffe478', helm: 'knight' },
  { id: 'ranger', name: 'Forest Ranger', skin: '#d8a67e', shirt: '#2f5e36', pants: '#4a3a28', hair: '#4a321c', cape: '#284c2e', trim: '#b8944a', glow: '#64ff98', helm: 'cowl' },
  { id: 'warden', name: 'Frost Warden', skin: '#d8c4b8', shirt: '#4a88b8', pants: '#34587c', hair: '#e4f2ff', cape: '#3a74c4', trim: '#b8f0ff', glow: '#8cf4ff', helm: 'horns' },
  { id: 'slayer', name: 'Dragon Slayer', skin: '#d4a078', shirt: '#342834', pants: '#241c24', hair: '#2a1a18', cape: '#b83228', trim: '#f4a432', glow: '#ff8a28', helm: 'dragon' },
];

export function buildAvatar(skinId = 'adventurer') {
  const sk = PLAYER_SKINS.find(s => s.id === skinId) || PLAYER_SKINS[0];
  const p = bipedParts({
    skin: sk.skin,
    shirt: sk.shirt,
    pants: sk.pants,
    arms: sk.shirt,
    hands: sk.skin,
    eye: '#fff',
    pupil: sk.glow,
  });
  p.push(
    // Hair & collar
    { s: [0.52, 0.15, 0.52], at: [0, 0.44, 0], c: sk.hair, parent: 'head' },
    { s: [0.52, 0.32, 0.12], at: [0, 0.3, -0.22], c: sk.hair, parent: 'head' },
    { s: [0.54, 0.12, 0.54], at: [0, 0.04, -0.02], c: sk.cape, parent: 'head' },
    // Armored shoulder pauldrons & arcane chest emblem
    { s: [0.3, 0.15, 0.32], at: [0.03, -0.02, 0], c: sk.id === 'knight' || sk.id === 'slayer' ? sk.trim : '#a2aab8', metal: true, parent: 'armL' },
    { s: [0.3, 0.15, 0.32], at: [-0.03, -0.02, 0], c: sk.id === 'knight' || sk.id === 'slayer' ? sk.trim : '#a2aab8', metal: true, parent: 'armR' },
    { s: [0.16, 0.18, 0.04], at: [0, 1.24, 0.14], c: sk.glow, e: sk.glow },
    // Belt + buckle
    { s: [0.54, 0.09, 0.3], at: [0, 0.94, 0], c: '#5c3e26' },
    { s: [0.12, 0.1, 0.04], at: [0, 0.94, 0.16], c: sk.trim, metal: true },
    // Gauntlets & boots
    { s: [0.24, 0.16, 0.24], at: [0, -0.46, 0], c: '#6e523a', parent: 'armL' },
    { s: [0.24, 0.16, 0.24], at: [0, -0.46, 0], c: '#6e523a', parent: 'armR' },
    { s: [0.27, 0.18, 0.3], at: [0, -0.68, 0.02], c: '#443020', parent: 'legL' },
    { s: [0.27, 0.18, 0.3], at: [0, -0.68, 0.02], c: '#443020', parent: 'legR' },
    // Animated flowing cape with glowing back crest & metallic hem
    { n: 'cape', s: [0.56, 0.78, 0.05], at: [0, 1.48, -0.15], off: [0, -0.38, -0.02], c: sk.cape },
    { s: [0.16, 0.26, 0.03], at: [0, -0.34, -0.04], c: sk.glow, e: sk.glow, parent: 'cape' },
    { s: [0.58, 0.08, 0.06], at: [0, -0.74, -0.02], c: sk.trim, metal: true, parent: 'cape' },
  );
  // Signature 3D headgear per skin
  if (sk.helm === 'wizard') {
    p.push(
      { s: [0.78, 0.07, 0.78], at: [0, 0.48, 0], c: sk.cape, parent: 'head' },
      { s: [0.48, 0.24, 0.48], at: [0, 0.62, 0], c: sk.cape, parent: 'head' },
      { s: [0.3, 0.26, 0.3], at: [0, 0.84, -0.04], c: sk.cape, parent: 'head' },
      { s: [0.5, 0.06, 0.5], at: [0, 0.54, 0], c: sk.trim, e: sk.glow, parent: 'head' },
    );
  } else if (sk.helm === 'knight') {
    p.push(
      { s: [0.56, 0.54, 0.56], at: [0, 0.25, 0], c: '#adb6c4', metal: true, parent: 'head' },
      { s: [0.12, 0.28, 0.42], at: [0, 0.62, -0.06], c: '#d82e34', parent: 'head' },
      { s: [0.46, 0.08, 0.06], at: [0, 0.26, 0.29], c: '#1a1e26', parent: 'head' },
    );
  } else if (sk.helm === 'horns') {
    p.push(
      { s: [0.54, 0.14, 0.54], at: [0, 0.46, 0], c: sk.trim, metal: true, parent: 'head' },
      { s: [0.1, 0.32, 0.1], at: [0.28, 0.6, 0], rot: [0, 0, -0.35], c: sk.glow, e: sk.glow, parent: 'head' },
      { s: [0.1, 0.32, 0.1], at: [-0.28, 0.6, 0], rot: [0, 0, 0.35], c: sk.glow, e: sk.glow, parent: 'head' },
    );
  } else if (sk.helm === 'dragon') {
    p.push(
      { s: [0.56, 0.26, 0.56], at: [0, 0.42, 0], c: '#2a2028', metal: true, parent: 'head' },
      { s: [0.1, 0.38, 0.12], at: [0.26, 0.58, -0.1], rot: [-0.4, 0, -0.25], c: sk.trim, e: sk.glow, parent: 'head' },
      { s: [0.1, 0.38, 0.12], at: [-0.26, 0.58, -0.1], rot: [-0.4, 0, 0.25], c: sk.trim, e: sk.glow, parent: 'head' },
    );
  } else if (sk.helm === 'cowl') {
    p.push(
      { s: [0.56, 0.54, 0.36], at: [0, 0.26, -0.12], c: sk.cape, parent: 'head' },
      { s: [0.16, 0.54, 0.14], at: [0.2, 1.22, -0.22], rot: [0, 0, 0.35], c: '#7a5430' }, // Back quiver
    );
  }
  const av = buildModel(p, 0.36);
  // Heroic outward-mounted 3rd-person weapon/staff hand so held gear is clearly visible from behind
  const held = new THREE.Group();
  held.position.set(-0.22, -0.52, 0.18);
  held.rotation.set(0.35, 0, -0.35);
  av.map.armR.add(held);
  av.heldMount = held;
  av.skin = sk;
  return av;
}

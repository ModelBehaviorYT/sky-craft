// SURGE Story Quest: First Quest — The Injured Wolf
// Spawns an injured wolf outside the Starter Cave; player gathers healing supplies, heals it,
// and gains a loyal companion with sleeping, sitting, walking, running, and following animations.
import * as THREE from 'three';
import { B, info, idOf } from '../blocks.js';
import { sfx } from '../audio.js';

const HEAL_ITEMS = new Set([
  'healing_herb', 'healing_salve', 'apple', 'golden_apple', 'bread',
  'raw_mutton', 'cooked_mutton', 'raw_beef', 'steak', 'raw_pork', 'cooked_pork',
  'raw_chicken', 'cooked_chicken', 'raw_venison', 'cooked_venison', 'cooked_fish', 'bone',
]);

export class SurgeQuest {
  constructor(game, saved = null) {
    this.game = game;
    this.stage = saved && typeof saved.stage === 'number' ? saved.stage : 0; // 0: discover, 1: gather, 2: heal, 3: bonded
    this.wolf = null;
    this.hideTimer = this.stage >= 3 ? 0 : 999;
    this.sparkT = 0;
  }

  serialize() {
    return { stage: this.stage };
  }

  hasSupply(player) {
    if (!player) return false;
    if (player.mode === 'creative') return true;
    return player.inv.some(s => {
      if (!s) return false;
      const d = info(s.id);
      return d && HEAL_ITEMS.has(d.name);
    });
  }

  consumeSupply(player) {
    if (!player || player.mode === 'creative') return true;
    const held = player.held();
    if (held && info(held.id) && HEAL_ITEMS.has(info(held.id).name)) {
      held.n--;
      if (held.n <= 0) player.inv[player.sel] = null;
      this.game.ui.refreshHotbar();
      return true;
    }
    for (let i = 0; i < player.inv.length; i++) {
      const s = player.inv[i];
      if (s && info(s.id) && HEAL_ITEMS.has(info(s.id).name)) {
        s.n--;
        if (s.n <= 0) player.inv[i] = null;
        this.game.ui.refreshHotbar();
        return true;
      }
    }
    return false;
  }

  spawnInjuredWolf(world, spawnPoint) {
    if (!world || !spawnPoint || !this.game.mobs) return;
    // Place the wolf directly visible outside the Starter Cave entrance arch on solid ground
    const wx = Math.floor(spawnPoint.x) - 2;
    const wz = Math.floor(spawnPoint.z) + 3;
    const top = Math.max(world.gen.column(wx, wz).h, world.columnTop(wx, wz));
    const wy = top + 1;

    // Plant 3 glowing Starleaf Healing Herbs nearby so the quest is always completable right outside!
    for (const [ox, oz] of [[-4, 3], [5, -3], [2, 6]]) {
      const hx = Math.floor(spawnPoint.x) + ox, hz = Math.floor(spawnPoint.z) + oz;
      const hy = world.gen.column(hx, hz).h;
      if (world.getBlock(hx, hy + 1, hz) === 0 && world.getBlock(hx, hy, hz) !== B.water) {
        world.setBlock(hx, hy + 1, hz, B.healing_herb);
      }
    }

    const m = this.game.mobs.add('wolf', wx + 0.5, wy, wz + 0.5, 0, null, true);
    if (!m) return;
    this.wolf = m;
    m.questWolf = true;
    m.companionName = 'Shadow';
    if (this.stage < 3) {
      m.injured = true;
      m.wolfState = 'sleeping';
      m.hp = 6;
      // Add visible medieval linen bandage on front leg while injured
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.14, 0.16),
        new THREE.MeshLambertMaterial({ color: '#f4eedc' })
      );
      band.position.set(0, -0.18, 0);
      if (m.parts.legFL) { m.parts.legFL.add(band); m.bandageMesh = band; }
    } else {
      this.bondWolf(m, true);
    }
    this.renderHUD();
  }

  bondWolf(m, silent = false) {
    m.injured = false;
    m.tamed = true;
    m.provoked = false;
    m.hp = m.sp.hp + 10;
    m.wolfState = 'following';
    if (m.bandageMesh && m.parts.legFL) {
      m.parts.legFL.remove(m.bandageMesh);
      m.bandageMesh = null;
    }
    if (!m.collarMesh && m.parts.__body) {
      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.1, 0.42),
        new THREE.MeshStandardMaterial({ color: '#46f0e8', emissive: new THREE.Color('#22b8d8'), emissiveIntensity: 0.55 })
      );
      collar.position.set(0, 0.72, 0.42);
      m.parts.__body.add(collar);
      m.collarMesh = collar;
    }
    if (!silent) {
      this.stage = 3;
      this.hideTimer = 11;
      sfx('blessing');
      this.game.burst(m.pos.x, m.pos.y + 0.8, m.pos.z, 0x6ef6ff, 22);
      this.game.giveXp(25, m.pos);
      this.game.toast('Quest Complete: Shadow Bonded!', 'Right-click Shadow anytime to Sit or Follow');
      this.game.chat('Shadow leaps to its feet, healed! Your loyal wolf companion will follow and protect you.');
      this.renderHUD();
    }
  }

  interactWolf(m, player) {
    if (!m || !m.questWolf) return false;
    if (this.stage < 3 && m.injured) {
      if (this.hasSupply(player)) {
        this.consumeSupply(player);
        this.bondWolf(m, false);
        return true;
      }
      if (this.stage === 0) this.stage = 1;
      sfx('bleat', { pitch: 260 });
      this.game.toast('The Injured Wolf', 'Find a Starleaf Herb, Apple, Bread, or Meat to heal it!');
      this.game.chat('The injured wolf whimpers softly. Check the Starter Cave chests or nearby glowing Starleaf Herbs!');
      this.renderHUD();
      return true;
    }
    // Healed companion: toggle Sitting vs Following!
    m.sitting = !m.sitting;
    m.wolfState = m.sitting ? 'sitting' : 'following';
    sfx('sit');
    this.game.burst(m.pos.x, m.pos.y + 0.9, m.pos.z, 0xffe484, 6);
    this.game.chat(m.sitting ? 'Shadow sits and rests peacefully.' : 'Shadow rises to follow by your side!');
    return true;
  }

  update(dt, player) {
    if (!player) return;
    if (this.stage === 0 && this.wolf && !this.wolf.dead) {
      const d = Math.hypot(player.pos.x - this.wolf.pos.x, player.pos.z - this.wolf.pos.z);
      if (d < 7) {
        this.stage = this.hasSupply(player) ? 2 : 1;
        this.game.toast('First Quest: The Injured Wolf', 'Gather healing food or Starleaf Herbs to help it recover');
        this.renderHUD();
      }
    }
    if (this.stage === 1 && this.hasSupply(player)) {
      this.stage = 2;
      this.game.chat('Quest Updated: Return to the Injured Wolf outside the Starter Cave and interact to heal it!');
      this.renderHUD();
    }
    if (this.stage < 3 && this.wolf && !this.wolf.dead) {
      this.sparkT -= dt;
      if (this.sparkT <= 0 && this.game.settings.particles) {
        this.sparkT = 0.7;
        this.game.burst(this.wolf.pos.x, this.wolf.pos.y + 0.6, this.wolf.pos.z, this.stage === 2 ? 0x6eff9c : 0xffe068, 1);
      }
    }
    if (this.stage >= 3 && this.hideTimer > 0) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) this.renderHUD();
    }
  }

  renderHUD() {
    const box = document.getElementById('questBox');
    if (!box) return;
    if (this.stage >= 3 && this.hideTimer <= 0) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    const lines = [
      ['🐺 First Quest: The Injured Wolf', 'Approach the wounded wolf outside the Starter Cave'],
      ['🐺 First Quest: The Injured Wolf', 'Gather 1× Starleaf Herb, Apple, Bread, or Meat (0/1)'],
      ['🐺 First Quest: The Injured Wolf', 'Supplies ready (1/1)! Interact with the wolf to heal it'],
      ['✓ Companion Bonded: Shadow', 'Right-click Shadow to Sit / Follow · Sleeps at night'],
    ];
    const [title, sub] = lines[Math.min(3, this.stage)];
    box.innerHTML = `<div class="qtitle">${title}</div><div class="qsub">${sub}</div>`;
  }
}

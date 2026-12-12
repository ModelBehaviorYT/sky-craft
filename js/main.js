// Sky Craft — Powered by SURGE Engine v2.0 (dynamic lights, weather, fantasy music, spells, villager trades, compass).
import * as THREE from 'three';
import { SurgeEngine } from './surge/engine.js';
import { SurgeAtmosphere, WEATHER_LABELS } from './surge/atmosphere.js';
import { SurgeDaily } from './surge/daily.js';
import { SurgeWorldProps } from './surge/props.js';
import { SurgeQuest } from './surge/quest.js';
import { SurgeMenuBackdrop } from './surge/menu3d.js';
import { buildAtlas, BLOCKS, B, info, isItem, idOf } from './blocks.js';
import { World, KIND, UNLOADED } from './world.js';
import { BIOME_NAMES, SEA } from './gen.js';
import { structuresNear, chestLoot } from './structures.js';
import { Player, buildAvatar, PLAYER_SKINS } from './player.js';
import { MobManager } from './mobs.js';
import { UI, setupInput } from './ui.js';
import { loadSettings, resetSettings, buildSettingsUI, IS_TOUCH } from './settings.js';
import { initAudio, sfx, unlockAudio, setMusicMood } from './audio.js';
import { mulberry32 } from './noise.js';
import { moveEntity } from './physics.js';

const $ = id => document.getElementById(id);
const SAVE_KEY = 'skycraft_surge_v2';

class Game {
  constructor() {
    this.settings = loadSettings();
    initAudio(this.settings);

    // Boot SURGE Engine + Daily Chronicles + Mystical Atmosphere
    this.canvas = $('game');
    this.engine = new SurgeEngine(this.canvas, this.settings);
    this.renderer = this.engine.renderer;
    this.scene = this.engine.scene;
    this.camera = this.engine.camera;

    this.daily = new SurgeDaily();
    this.atmosphere = new SurgeAtmosphere(this.scene, this.daily.theme);
    this.worldProps = new SurgeWorldProps(this.scene);
    this.menu3d = new SurgeMenuBackdrop(this.scene);
    this.atlas = buildAtlas();

    this.WATER = B.water;
    this.time = 0.28;
    this.selectedMode = 'survival';
    try { this.skinId = localStorage.getItem('skycraft_skin_v1') || 'adventurer'; } catch (e) { this.skinId = 'adventurer'; }
    this.playing = false;
    this.paused = false;
    this.pauseReasons = new Set();
    this.items = [];
    this.particles = [];
    this.isSolid = id => !!(BLOCKS[id] && BLOCKS[id].solid);

    this.setupMenus();
    this.applySettings();

    // Start SURGE main loop
    this.engine.start((dt, elapsed) => this.tick(dt, elapsed));
  }

  // Expose step-able loop alias for headless diagnostics
  loop(now = performance.now()) {
    this.engine.stepFrame(now);
  }

  applySettings(key) {
    const s = this.settings;
    this.engine.applyVideoSettings(s);
    document.documentElement.style.setProperty('--ui-scale', s.guiScale);
    document.documentElement.style.setProperty('--pad-size', s.dpadSize + 'px');
    document.documentElement.style.setProperty('--pad-op', s.dpadOpacity);
    $('crosshair').style.display = s.crosshair ? '' : 'none';
    if (this.world) {
      if (key === 'renderDistance') this.world.renderDist = s.renderDistance;
      if (key === 'fancyLeaves') for (const c of this.world.chunks.values()) if (c.mesh) this.world.dirty.add(c);
    }
    const isTouch = !!(this.touchMode && this.touchMode());
    document.body.classList.toggle('touch', isTouch);
    $('touch').classList.toggle('hidden', !isTouch);
    const tc = $('touch');
    tc.style.transform = s.leftHanded ? 'scaleX(-1)' : '';
    tc.querySelectorAll('button').forEach(b => b.style.transform = s.leftHanded ? 'scaleX(-1)' : '');
  }

  // ---------- Menus & Daily Chronicles ----------
  setupMenus() {
    const screens = ['menu', 'worlds', 'settings', 'loading', 'pause', 'death', 'dailyModal', 'tradeModal', 'mapModal'];
    const show = id => { for (const s of screens) $(s).classList.toggle('hidden', s !== id); };
    this.show = show;
    let settingsReturn = 'menu';
    this._dailyReturn = 'menu';
    const click = () => { unlockAudio(); sfx('click'); };

    $('menuDailyName').textContent = `${this.daily.theme.name} (${this.daily.displayDate})`;

    const updateModeButtons = () => {
      $('modeSurvival').classList.toggle('on', this.selectedMode === 'survival');
      $('modeCreative').classList.toggle('on', this.selectedMode === 'creative');
      $('modeHint').textContent = this.selectedMode === 'creative'
        ? 'Fly (double-tap Space), instant break, unlimited blocks & 26 mob Spawn Eggs.'
        : '10 hearts, 10 hunger, start with nothing & craft your way up.';
    };
    $('modeSurvival').onclick = () => { click(); this.selectedMode = 'survival'; updateModeButtons(); };
    $('modeCreative').onclick = () => { click(); this.selectedMode = 'creative'; updateModeButtons(); };
    updateModeButtons();

    $('btnPlay').onclick = () => {
      click();
      const save = this.getSave();
      $('btnContinue').style.display = save ? '' : 'none';
      if (save) $('btnContinue').textContent = `Continue World (${save.mode === 'creative' ? 'Creative' : 'Survival'})`;
      $('btnDailyWorld').textContent = `✨ Play Today's Seed (${this.daily.theme.featuredSeedName})`;
      show('worlds');
    };
    $('btnSettings').onclick = () => { click(); settingsReturn = 'menu'; this.renderSettings(); show('settings'); };
    $('btnMenuDaily').onclick = () => { click(); this.openDailyModal('menu'); };
    $('btnPauseDaily').onclick = () => { click(); this.openDailyModal('pause'); };
    $('btnDailyClose').onclick = () => { click(); this.closeDailyModal(); };
    $('btnClaimDaily').onclick = () => {
      click();
      if (!this.playing) {
        this.openDailyModal(this._dailyReturn);
        return;
      }
      if (this.daily.claimGift(this)) {
        sfx('magic');
        this.renderDailyModal();
      }
    };

    $('btnWorldsBack').onclick = () => { click(); show('menu'); };
    $('btnSettingsBack').onclick = () => { click(); show(settingsReturn); };
    $('btnResetSettings').onclick = () => { click(); resetSettings(this.settings); this.applySettings(); this.renderSettings(); };
    $('btnNew').onclick = () => {
      click();
      const v = $('seedInput').value.trim();
      const seed = v ? (isNaN(+v) ? [...v].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) : +v) : Math.floor(Math.random() * 1e9);
      this.start(seed, null, this.selectedMode);
    };
    $('btnDailyWorld').onclick = () => {
      click();
      this.start(this.daily.worldSeed, null, this.selectedMode);
    };
    $('btnContinue').onclick = () => {
      click();
      const s = this.getSave();
      if (s) this.start(s.seed, s, s.mode || 'survival');
      else this.start(Math.floor(Math.random() * 1e9), null, this.selectedMode);
    };
    $('btnResume').onclick = () => { click(); this.setPaused(false, 'menu'); };
    $('btnSwitchMode').onclick = () => { click(); this.toggleMode(); this.setPaused(false, 'menu'); };
    $('btnCycleSky').onclick = () => { click(); this.cycleSky(); this.setPaused(false, 'menu'); };
    $('btnCycleWeather').onclick = () => { click(); this.cycleWeather(); this.setPaused(false, 'menu'); };
    $('btnWarpLandmark').onclick = () => { click(); this.warpToNextLandmark(); this.setPaused(false, 'menu'); };
    $('btnOpenMap').onclick = () => { click(); this.openMapModal('pause'); };
    $('btnMapClose').onclick = () => { click(); this.closeMapModal(); };
    $('btnCycleSkin').onclick = () => { click(); this.cycleSkin(); };
    $('btnWorldSkin').onclick = () => { click(); this.cycleSkin(); };
    this.refreshSkinLabels();
    $('btnTradeClose').onclick = () => { click(); this.closeVillagerTrade(); };
    $('btnPauseSettings').onclick = () => { click(); settingsReturn = 'pause'; this.renderSettings(); show('settings'); };
    $('btnSaveQuit').onclick = () => { click(); this.save(); this.quit(); };
    $('btnRespawn').onclick = () => { click(); this.respawn(); };
    $('btnDeathQuit').onclick = () => { click(); this.save(); this.quit(); };

    this.renderSettings = buildSettingsUI(this.settings, k => this.applySettings(k), sfx);
    setupInput(this);
  }

  openDailyModal(returnTo = 'menu') {
    this._dailyReturn = returnTo;
    if (returnTo === 'game') {
      try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
      this.setPaused(true, 'daily');
    }
    this.renderDailyModal();
    this.show('dailyModal');
  }

  closeDailyModal() {
    if (this._dailyReturn === 'game') {
      this.show(null);
      this.setPaused(false, 'daily');
      if (!this.touchMode()) this.lockPointer();
    } else {
      this.show(this._dailyReturn || 'menu');
    }
  }

  renderDailyModal() {
    const d = this.daily, t = d.theme, st = d.state;
    $('dailyDateLabel').textContent = `· ${d.displayDate}`;
    $('dailyThemeTitle').textContent = t.name;
    $('dailyThemeSub').textContent = t.subtitle;
    $('dailyBlessing').textContent = `✦ ${t.blessing}`;
    $('dailyStreak').textContent = `🔥 Daily Streak: ${st.streak || 1} day${st.streak === 1 ? '' : 's'}`;
    $('dailyGiftName').textContent = t.giftName;
    const list = $('dailyGiftItems'); list.innerHTML = '';
    for (const [name, cnt] of t.gift) {
      const id = idOf(name);
      const lbl = id !== undefined && info(id) ? info(id).label : name;
      const sp = document.createElement('span'); sp.textContent = `${cnt}× ${lbl}`;
      list.appendChild(sp);
    }
    const claimBtn = $('btnClaimDaily');
    if (st.claimedGift) {
      claimBtn.textContent = '✓ Claimed Today';
      claimBtn.disabled = true;
      claimBtn.style.opacity = '0.6';
    } else if (!this.playing) {
      claimBtn.textContent = 'Enter a World to Claim';
      claimBtn.disabled = true;
      claimBtn.style.opacity = '0.75';
    } else {
      claimBtn.textContent = "Claim Today's Gift";
      claimBtn.disabled = false;
      claimBtn.style.opacity = '1';
    }
    const ql = $('dailyQuestList'); ql.innerHTML = '';
    for (const q of d.quests) {
      const prog = st.progress[q.id] || 0;
      const done = !!st.completed[q.id];
      const row = document.createElement('div');
      row.className = 'quest-row' + (done ? ' done' : '');
      row.innerHTML = `<div><b>${done ? '✓ ' : ''}${q.label}</b> (${prog}/${q.target}) · <small>+${q.xp} XP</small></div><div class="quest-bar"><i style="width:${Math.min(100, (prog / q.target) * 100)}%"></i></div>`;
      ql.appendChild(row);
    }
  }

  getSave() {
    try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; }
    catch (e) { return null; }
  }

  toggleMode() {
    if (!this.player) return;
    const next = this.player.mode === 'creative' ? 'survival' : 'creative';
    this.player.setMode(next);
    if (next === 'creative' && this.player.inv.every(x => !x)) {
      this.giveCreativeStarterKit();
    }
    sfx('magic');
    this.toast(next === 'creative' ? 'Creative Mode' : 'Survival Mode', next === 'creative' ? 'Double-tap Space to fly · Press E for all blocks & Spawn Eggs' : '10 hearts, 10 hunger · Survival rules active');
  }

  cycleSky() {
    const phases = [
      { t: 0.28, title: 'Radiant Midday', sub: 'Clear skies over the realm', next: 'Twilight' },
      { t: 0.50, title: 'Golden Twilight', sub: 'Dusk glows as the aurora awakens', next: 'Aurora Night' },
      { t: 0.80, title: 'Aurora Borealis Night', sub: 'Mystical curtains shimmer across the stars', next: 'Dawn' },
      { t: 0.01, title: 'Mystic Dawn', sub: 'First light breaks over the mountains', next: 'Day' },
    ];
    this._skyIdx = ((this._skyIdx ?? 0) + 1) % phases.length;
    const ph = phases[this._skyIdx];
    this.time = ph.t;
    const btn = $('btnCycleSky');
    if (btn) btn.textContent = `🌌 Cycle Sky: ${ph.next}`;
    sfx('chime');
    this.toast(ph.title, ph.sub);
  }

  cycleWeather() {
    const w = this.atmosphere.cycleWeather();
    const label = WEATHER_LABELS[w] || w;
    const btn = $('btnCycleWeather');
    if (btn) btn.textContent = `🌦 Weather: ${label.split(' ')[0]}`;
    sfx('chime');
    this.toast(label, w === 'starfall' ? 'Shooting stars streak across the realm' : w === 'aurora_storm' ? 'Mystical aurora curtains intensify' : w === 'rain' ? 'Rainfall and snowfall sweep the biomes' : 'Calm clear skies return');
  }

  refreshSkinLabels() {
    const sk = PLAYER_SKINS.find(s => s.id === this.skinId) || PLAYER_SKINS[0];
    if ($('btnWorldSkin')) $('btnWorldSkin').textContent = `🛡 Hero Model: ${sk.name}`;
    if ($('btnCycleSkin')) $('btnCycleSkin').textContent = `🛡 Hero: ${sk.name.split(' ')[1] || sk.name}`;
  }

  cycleSkin() {
    const idx = Math.max(0, PLAYER_SKINS.findIndex(s => s.id === this.skinId));
    const next = PLAYER_SKINS[(idx + 1) % PLAYER_SKINS.length];
    this.skinId = next.id;
    try { localStorage.setItem('skycraft_skin_v1', this.skinId); } catch (e) { }
    this.refreshSkinLabels();
    if (this.playing && this.scene) {
      if (this.avatar) this.scene.remove(this.avatar.root);
      this.avatar = buildAvatar(this.skinId);
      this.scene.add(this.avatar.root);
      this.buildHand();
      this.toast('Hero Model Changed', next.name);
      sfx('magic');
    }
  }

  warpToNextLandmark() {
    if (!this.world || !this.player) return;
    const order = ['kneeling_king', 'ice_castle', 'ancient_library', 'mountain_fortress', 'watchtower', 'castle', 'village', 'pyramid', 'temple', 'abandoned_mine', 'underground_ruins', 'shipwreck', 'arcane_shrine'];
    const labels = {
      kneeling_king: 'The Kneeling King',
      ice_castle: 'The Ice Castle',
      ancient_library: 'Ancient Library',
      mountain_fortress: 'Mountain Fortress',
      watchtower: 'Medieval Watchtower',
      castle: 'Royal Castle',
      village: 'Hytale Village',
      pyramid: 'Desert Pyramid',
      temple: 'Abandoned Temple',
      abandoned_mine: 'Abandoned Mine',
      underground_ruins: 'Underground Ruins',
      shipwreck: 'Shipwreck Galleon',
      arcane_shrine: 'Floating Arcane Shrine',
    };
    this._warpIdx = ((this._warpIdx ?? -1) + 1) % order.length;
    const want = order[this._warpIdx];
    const all = structuresNear(this.world.gen, this.player.pos.x, this.player.pos.z, 1200)
      .filter(s => s.type === want)
      .sort((a, b) => Math.hypot(a.x - this.player.pos.x, a.z - this.player.pos.z) - Math.hypot(b.x - this.player.pos.x, b.z - this.player.pos.z));
    const target = all[0] || structuresNear(this.world.gen, this.player.pos.x, this.player.pos.z, 900).find(s => s.type !== 'starter_cave');
    if (!target) {
      this.chat('No nearby landmark found — fly further out to explore!');
      return;
    }
    const tx = Math.floor(target.x), tz = Math.floor(target.z) + 14;
    const cx = Math.floor(tx / 16), cz = Math.floor(tz / 16);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!this.world.chunks.has((cx + dx) + ',' + (cz + dz))) this.world.generate(cx + dx, cz + dz);
    }
    const top = Math.max(this.world.gen.column(tx, tz).h + 2, this.world.columnTop(tx, tz) + 2);
    this.player.pos.x = tx + 0.5;
    this.player.pos.y = target.type === 'arcane_shrine' ? top + 16 : top + 2;
    this.player.pos.z = tz + 0.5;
    this.player.vel = { x: 0, y: 0, z: 0 };
    this.player.yaw = 0; // Face north toward landmark at (tx, tz - 14)
    this.player.pitch = -0.05;
    if (this.player.mode === 'creative') { this.player.flying = true; this.ui.refreshMode(); }
    this._poiTimer = 0;
    sfx('portal');
    this.burst(this.player.pos.x, this.player.pos.y + 1, this.player.pos.z, 0x72f8ff, 20);
    this.toast('Landmark Warp!', target.name ? `${target.name} Village` : (labels[target.type] || target.type));
  }

  castSpell(kind, player, itemInfo) {
    if (kind === 'arrow' && player.mode !== 'creative') {
      const arrowId = idOf('arrow');
      if (player.count(id => id === arrowId) < 1) {
        this.chat('You need Arrows to fire the Elven Longbow!');
        return false;
      }
      player.take(id => id === arrowId, 1);
    }
    const dmg = (itemInfo && itemInfo.damage) ? itemInfo.damage : 9;
    this.mobs.spawnPlayerSpell(kind, player, dmg);
    return true;
  }

  openVillagerTrade(mob) {
    this._tradeMob = mob;
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
    this.setPaused(true, 'trade');
    const vname = mob.villageName || 'Sky Craft';
    const job = mob.job || 'Merchant';
    $('tradeTitle').textContent = `${vname} · ${job}`;
    $('tradeGreeting').textContent = `Greetings from ${vname}! I am the village ${job.toLowerCase()} — browse our mystical wares.`;

    const trades = [
      { cost: ['oak_log', 6], out: ['bread', 4], note: 'Fresh Village Loaves' },
      { cost: ['coal', 4], out: ['arcane_lantern', 2], note: 'Mystic Street Lamps' },
      { cost: ['iron_ingot', 3], out: ['longbow', 1], note: 'Elven Ranger Bow' },
      { cost: ['iron_ingot', 1], out: ['arrow', 12], note: 'Quiver of Arrows' },
      { cost: ['gold_ingot', 2], out: ['recall_stone', 1], note: 'Sanctuary Warp Orb' },
      { cost: ['emerald', 2], out: ['arcane_staff', 1], note: 'Staff of Starlight' },
      { cost: ['sapphire', 2], out: ['frost_staff', 1], note: 'Glacier Spell Staff' },
      { cost: ['ruby', 2], out: ['ember_staff', 1], note: 'Dragonfire Staff' },
    ];
    const startIdx = (mob.id * 2) % trades.length;
    const picks = [];
    for (let i = 0; i < 4; i++) picks.push(trades[(startIdx + i) % trades.length]);

    const wrap = $('tradeList'); wrap.innerHTML = '';
    if (!mob.gifted) {
      const card = document.createElement('div');
      card.className = 'trade-card';
      card.innerHTML = `<div class="trow"><span class="tout">🎁 Free Welcome Gift</span><span class="tcost">FREE</span></div><div style="font-size:12px;color:#d6d0ee">2× Enchanted Bread + 1× Starlight Crystal</div>`;
      const btn = document.createElement('button');
      btn.className = 'mbtn mystic small';
      btn.textContent = 'Accept Village Gift';
      btn.onclick = () => {
        mob.gifted = true;
        this.player.give('bread', 2);
        this.player.give('starlight_crystal', 1);
        sfx('magic');
        this.burst(mob.pos.x, mob.pos.y + 1.5, mob.pos.z, 0x78f4ff, 12);
        this.chat(`${vname} Villager gifted you Bread & Starlight Crystal!`);
        this.openVillagerTrade(mob);
      };
      card.appendChild(btn);
      wrap.appendChild(card);
    }

    for (const tr of picks) {
      const cId = idOf(tr.cost[0]), oId = idOf(tr.out[0]);
      const cLbl = info(cId) ? info(cId).label : tr.cost[0];
      const oLbl = info(oId) ? info(oId).label : tr.out[0];
      const can = this.player.mode === 'creative' || this.player.count(id => id === cId) >= tr.cost[1];
      const card = document.createElement('div');
      card.className = 'trade-card';
      card.innerHTML = `<div class="trow"><span class="tout">${tr.out[1]}× ${oLbl}</span><span class="tcost">${tr.cost[1]}× ${cLbl}</span></div><div style="font-size:12px;color:#d6d0ee">${tr.note}</div>`;
      const btn = document.createElement('button');
      btn.className = 'mbtn small' + (can ? ' mystic' : '');
      btn.disabled = !can;
      btn.style.opacity = can ? '1' : '0.5';
      btn.textContent = this.player.mode === 'creative' ? 'Claim (Creative)' : (can ? 'Trade' : `Need ${tr.cost[1]}× ${cLbl}`);
      btn.onclick = () => {
        if (this.player.mode !== 'creative') {
          if (this.player.count(id => id === cId) < tr.cost[1]) return;
          this.player.take(id => id === cId, tr.cost[1]);
        }
        const left = this.player.give(oId, tr.out[1]);
        if (left) this.dropItem(oId, left, this.player.pos.x, this.player.pos.y + 1, this.player.pos.z);
        sfx('trade');
        this.burst(mob.pos.x, mob.pos.y + 1.4, mob.pos.z, 0xffe068, 10);
        this.openVillagerTrade(mob);
      };
      card.appendChild(btn);
      wrap.appendChild(card);
    }
    this.show('tradeModal');
  }

  closeVillagerTrade() {
    this.show(null);
    this.setPaused(false, 'trade');
    if (!this.touchMode()) this.lockPointer();
  }

  openMapModal(returnTo = 'game') {
    if (!this.world || !this.player) return;
    this._mapReturn = returnTo;
    if (returnTo === 'game') {
      try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
      this.setPaused(true, 'map');
    }
    const p = this.player, gen = this.world.gen;
    $('mapCoords').textContent = `· X ${Math.floor(p.pos.x)}  Z ${Math.floor(p.pos.z)}`;
    const cv = $('mapCanvas'), ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height, step = 4, span = 480;
    const BCOL = ['#1f508c', '#63a646', '#3d7c36', '#2a4a2c', '#7f9868', '#dbe8f6', '#7a7e84', '#eef6ff', '#dfb868', '#5e3c28', '#e2cc8c'];
    for (let py = 0; py < H; py += step) {
      for (let px = 0; px < W; px += step) {
        const wx = Math.floor(p.pos.x + ((px / W) - 0.5) * span * 2);
        const wz = Math.floor(p.pos.z + ((py / H) - 0.5) * span * 2);
        const col = gen.column(wx, wz);
        ctx.fillStyle = BCOL[col.biome] || '#5a8a44';
        ctx.fillRect(px, py, step, step);
        if (col.h > SEA + 28) { ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(px, py, step, step); }
        else if (col.h < SEA) { ctx.fillStyle = 'rgba(10,30,70,0.22)'; ctx.fillRect(px, py, step, step); }
      }
    }
    const icons = { starter_cave: '🏠', village: '🏘', castle: '🏰', ice_castle: '❄', kneeling_king: '👑', arcane_shrine: '✨', pyramid: '🔺', temple: '⛩', shipwreck: '⛵', ancient_library: '📚', watchtower: '🗼', mountain_fortress: '⛰', abandoned_mine: '⛏', underground_ruins: '🏛' };
    const labels = { starter_cave: 'Starter Cave', village: 'Village', castle: 'Royal Castle', ice_castle: 'Ice Castle', kneeling_king: 'Kneeling King', arcane_shrine: 'Arcane Shrine', pyramid: 'Desert Pyramid', temple: 'Abandoned Temple', shipwreck: 'Shipwreck', ancient_library: 'Ancient Library', watchtower: 'Watchtower', mountain_fortress: 'Mountain Fortress', abandoned_mine: 'Abandoned Mine', underground_ruins: 'Underground Ruins' };
    const pois = structuresNear(gen, p.pos.x, p.pos.z, span)
      .filter(s => icons[s.type])
      .map(s => ({ ...s, dist: Math.hypot(s.x - p.pos.x, s.z - p.pos.z) }))
      .sort((a, b) => a.dist - b.dist);

    ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const list = $('mapLegend'); list.innerHTML = '';
    for (const s of pois.slice(0, 14)) {
      const sx = W * 0.5 + ((s.x - p.pos.x) / (span * 2)) * W;
      const sy = H * 0.5 + ((s.z - p.pos.z) / (span * 2)) * H;
      if (sx > 10 && sx < W - 10 && sy > 10 && sy < H - 10) {
        ctx.fillText(icons[s.type], sx, sy);
      }
      const row = document.createElement('div');
      const lbl = s.name ? `${s.name} Village` : (labels[s.type] || s.type);
      row.className = 'map-item' + (p.mode === 'creative' ? ' clickable' : '');
      row.innerHTML = `<span>${icons[s.type]} <b>${lbl}</b></span><small>${Math.round(s.dist)}m</small>`;
      if (p.mode === 'creative') {
        row.title = 'Click to warp here (Creative)';
        row.onclick = () => {
          const tx = Math.floor(s.x), tz = Math.floor(s.z) + 12;
          const cx = Math.floor(tx / 16), cz = Math.floor(tz / 16);
          for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++)
            if (!this.world.chunks.has((cx + dx) + ',' + (cz + dz))) this.world.generate(cx + dx, cz + dz);
          const top = Math.max(gen.column(tx, tz).h + 2, this.world.columnTop(tx, tz) + 2);
          p.pos.x = tx + 0.5; p.pos.y = s.type === 'arcane_shrine' ? top + 16 : top + 2; p.pos.z = tz + 0.5;
          p.vel = { x: 0, y: 0, z: 0 }; p.yaw = 0; p.flying = true;
          this.ui.refreshMode();
          sfx('portal');
          this.closeMapModal();
          this.toast('Warped to Landmark!', lbl);
        };
      }
      list.appendChild(row);
    }
    // Draw Player center beacon
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff4242'; ctx.lineWidth = 2; ctx.stroke();
    this.show('mapModal');
  }

  closeMapModal() {
    if (this._mapReturn === 'game') {
      this.show(null);
      this.setPaused(false, 'map');
      if (!this.touchMode()) this.lockPointer();
    } else {
      this.show(this._mapReturn || 'pause');
    }
  }

  giveCreativeStarterKit() {
    const kit = ['arcane_staff', 'ember_staff', 'frost_blade', 'rune_stone', 'starlight_crystal', 'arcane_lantern', 'royal_throne', 'wisteria_planks', 'egg_ice_dragon'];
    kit.forEach((name, idx) => {
      const id = idOf(name);
      if (id !== undefined) {
        const d = info(id);
        this.player.inv[idx] = { id, n: d.stack === 1 ? 1 : 64, dur: d.dur || 0 };
      }
    });
    this.ui && this.ui.refreshHotbar();
  }

  // ---------- Start / Quit ----------
  start(seed, save, mode = 'survival') {
    this.show('loading'); $('loadBar').style.width = '5%';
    const tips = [
      'SURGE Tip: Press G anytime (or Pause) to switch between Survival and Creative mode!',
      'SURGE Tip: In Creative Mode, double-tap Space to fly and press E for 260+ blocks & Spawn Eggs.',
      'SURGE Tip: Tap SNEAK in the center of the D-pad on mobile to creep safely along ledges.',
      'SURGE Tip: Check Daily Realm Updates (press K) for a free rotating mystical gift every day.',
      'SURGE Tip: Look up at twilight — mystical auroras and floating arcane shrines glow across the sky.',
      'SURGE Tip: The starter cave lies right ahead — check its chests, barrels, books & spell altar!',
    ];
    $('loadTip').textContent = tips[Math.floor(Math.random() * tips.length)];
    setTimeout(() => this.startWorld(seed, save, mode), 30);
  }

  startWorld(seed, save, mode = 'survival') {
    if (this.world) this.disposeWorld();
    this.world = new World(this.scene, this.atlas, this.settings, seed);
    if (save && save.edits) this.world.load(save.edits);
    if (save && save.containers) for (const k in save.containers) this.world.containers.set(k, save.containers[k]);
    this.player = new Player(this, save ? (save.mode || mode) : mode);
    this.ui = this.ui || new UI(this);
    this.mobs = new MobManager(this.scene, this.world, this.settings, this);
    this.quest = new SurgeQuest(this, save ? save.quest : null);

    const sp = this.world.gen.spawn;
    this.spawnPoint = { x: sp.x + 0.5, y: sp.h - 10, z: sp.z + 2.5 };
    if (save && save.player) {
      const P = save.player;
      Object.assign(this.player.pos, P.pos);
      this.player.yaw = P.yaw; this.player.pitch = P.pitch;
      this.player.hp = P.hp; this.player.food = P.food; this.player.xp = P.xp; this.player.level = P.level;
      this.player.inv = P.inv;
      this.time = save.time ?? 0.28;
      if (save.mobsKilledStructs) this.mobs.structSpawned = new Set(save.mobsKilledStructs);
    } else {
      Object.assign(this.player.pos, this.spawnPoint);
      this.player.yaw = Math.PI * 0.5;
      this.time = 0.28;
      if (this.player.mode === 'creative') this.giveCreativeStarterKit();
    }

    this.avatar = buildAvatar(this.skinId);
    this.scene.add(this.avatar.root);
    this.buildHand();
    this.buildCrack();

    const R = Math.min(this.settings.renderDistance, 4);
    const pcx = Math.floor(this.player.pos.x / 16), pcz = Math.floor(this.player.pos.z / 16);
    const todo = [];
    for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++) todo.push([pcx + dx, pcz + dz]);
    todo.sort((a, b) => Math.hypot(a[0] - pcx, a[1] - pcz) - Math.hypot(b[0] - pcx, b[1] - pcz));
    let i = 0;
    const step = () => {
      const t0 = performance.now();
      while (i < todo.length && performance.now() - t0 < 40) {
        const [cx, cz] = todo[i++];
        if (!this.world.chunks.has(cx + ',' + cz)) this.world.generate(cx, cz);
      }
      $('loadBar').style.width = (5 + (80 * i) / todo.length) + '%';
      if (i < todo.length) { setTimeout(step, 0); return; }

      // Always spawn on the surface outside the starter cave entrance, facing the illuminated arch with clear sightline
      const ex = this.world.gen.spawnExit || { x: sp.x + 18.5, z: sp.z + 0.5 };
      const ecx = Math.floor(ex.x / 16), ecz = Math.floor(ex.z / 16);
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        if (!this.world.chunks.has((ecx + dx) + ',' + (ecz + dz))) this.world.generate(ecx + dx, ecz + dz);
      }
      const isClear = id => id === 0 || KIND[id] === 3;
      let best = null;
      for (let r = 0; r <= 12 && !best; r++)
        for (let dz = -r; dz <= r && !best; dz++)
          for (let dx = -r; dx <= r && !best; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
            const x = Math.floor(ex.x) + dx, z = Math.floor(ex.z) + dz;
            const h = this.world.gen.column(x, z).h;
            for (let y = h - 1; y <= h + 4; y++) {
              const below = this.world.getBlock(x, y - 1, z), a = this.world.getBlock(x, y, z), b = this.world.getBlock(x, y + 1, z);
              const fwdEye = this.world.getBlock(x - 1, y + 1, z);
              if (below !== 0 && below !== UNLOADED && below !== B.water && BLOCKS[below] && BLOCKS[below].solid && isClear(a) && b === 0 && isClear(fwdEye)) {
                best = { x: x + 0.5, y, z: z + 0.5 }; break;
              }
            }
          }
      if (!best) {
        const x = Math.floor(ex.x), z = Math.floor(ex.z), h = this.world.gen.column(x, z).h;
        this.world.setBlock(x, h + 1, z, 0);
        this.world.setBlock(x, h + 2, z, 0);
        this.world.setBlock(x - 1, h + 2, z, 0);
        best = { x: x + 0.5, y: h + 1, z: z + 0.5 };
      }
      this.spawnPoint = best;
      if (!save) {
        Object.assign(this.player.pos, this.spawnPoint);
        this.player.yaw = Math.PI / 2;
        this.player.pitch = -0.08;
      } else {
        // Validate saved position so old saves can never trap camera inside solid blocks or NaN void
        const p = this.player.pos;
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z) || p.y < 1 || p.y > 180) {
          Object.assign(p, this.spawnPoint);
          this.player.yaw = Math.PI / 2; this.player.pitch = -0.08;
        } else {
          const sx = Math.floor(p.x), sy = Math.floor(p.y), sz = Math.floor(p.z);
          const scx = Math.floor(sx / 16), scz = Math.floor(sz / 16);
          for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
            if (!this.world.chunks.has((scx + dx) + ',' + (scz + dz))) this.world.generate(scx + dx, scz + dz);
          }
          const eyeBlk = this.world.getBlock(sx, sy + 1, sz);
          if (eyeBlk !== 0 && BLOCKS[eyeBlk] && BLOCKS[eyeBlk].solid) {
            p.y = this.world.columnTop(sx, sz) + 1;
          }
        }
      }

      // Guarantee the player's entire 3x3 chunk neighborhood is BOTH generated AND meshed before hiding #loading!
      const fcx = Math.floor(this.player.pos.x / 16), fcz = Math.floor(this.player.pos.z / 16);
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        if (!this.world.chunks.has((fcx + dx) + ',' + (fcz + dz))) this.world.generate(fcx + dx, fcz + dz);
      }
      const coreCoords = [];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) coreCoords.push([fcx + dx, fcz + dz]);
      let coreIdx = 0;
      let meshed = 0;
      const meshStep = () => {
        const t1 = performance.now();
        while (coreIdx < coreCoords.length && performance.now() - t1 < 45) {
          const [cx, cz] = coreCoords[coreIdx++];
          const ch = this.world.getChunk(cx, cz);
          if (ch && (!ch.mesh || this.world.dirty.has(ch)) && this.world.hasNeighbors(ch)) {
            this.world.mesh(ch); this.world.dirty.delete(ch);
          }
        }
        if (coreIdx < coreCoords.length) {
          $('loadBar').style.width = (85 + (10 * coreIdx) / coreCoords.length) + '%';
          setTimeout(meshStep, 0); return;
        }
        while (performance.now() - t1 < 40) { this.world.update(this.player.pos.x, this.player.pos.z, 40); meshed++; if (meshed > 6) break; }
        $('loadBar').style.width = Math.min(100, 95 + meshed) + '%';
        if (meshed < 6) { setTimeout(meshStep, 0); return; }
        this.begin(save);
      };
      meshStep();
    };
    step();
  }

  begin(save) {
    if (this.menu3d) this.menu3d.setVisible(false);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(0, 0, 0);
    this.player.updateCamera(this.camera, 0.016);
    this.atmosphere.update(0.016, this.t || 0, this);
    this.show(null);
    $('hud').classList.remove('hidden'); $('chat').innerHTML = '';
    this.playing = true; this.paused = false; this.pauseReasons.clear();
    this.applySettings();
    this.ui.refreshMode();
    this.ui.refreshHotbar();
    this.ui.refreshStats();
    if (this.quest) this.quest.spawnInjuredWolf(this.world, this.spawnPoint);
    if (!save) {
      this._skyIdx = 0;
      const skyBtn = $('btnCycleSky');
      if (skyBtn) skyBtn.textContent = '🌌 Cycle Sky: Twilight';
      this.ui.toast('Sky Craft', `SURGE Engine · ${this.daily.theme.name}`);
      if (this.player.mode === 'creative') {
        this.chat('Creative Mode active! Double-tap Space to fly, press E for 260+ blocks & Spawn Eggs, press K for your Daily Gift.');
      } else {
        this.chat('Welcome to Sky Craft (SURGE Engine)! You start with nothing. The starter cave arch glows right ahead — check its chests!');
      }
      this.chat(this.touchMode()
        ? 'D-pad to move, SNEAK in the center. Drag to look, hold to break, tap to place, tap ✨ for Daily Gift.'
        : 'WASD move · Shift sneak · Space jump · E inventory · G Creative/Survival · K Daily Gift.');
    } else {
      this.ui.toast('Sky Craft', `Welcome back · ${this.daily.theme.name}`);
    }
    this.lastBiome = -1; this.saveT = 0;
    if (!this.touchMode()) this.lockPointer();
  }

  disposeWorld() {
    this.mobs.clear();
    if (this.worldProps) this.worldProps.clear();
    for (const c of this.world.chunks.values()) this.world.disposeMesh(c);
    this.scene.remove(this.world.group);
    for (const it of this.items) this.scene.remove(it.mesh); this.items = [];
    if (this.avatar) this.scene.remove(this.avatar.root);
    this.world = null;
  }

  lockPointer() { try { const r = this.canvas.requestPointerLock && this.canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }

  quit() {
    this.playing = false;
    setMusicMood('menu');
    if (this.world) this.disposeWorld();
    if (this.menu3d) this.menu3d.setVisible(true);
    $('hud').classList.add('hidden'); $('inventory').classList.add('hidden'); $('dailyModal').classList.add('hidden');
    if ($('tradeModal')) $('tradeModal').classList.add('hidden');
    if ($('mapModal')) $('mapModal').classList.add('hidden');
    document.exitPointerLock && document.exitPointerLock();
    this.show('menu');
  }

  setPaused(on, reason) {
    if (on) this.pauseReasons.add(reason); else this.pauseReasons.delete(reason);
    this.paused = this.pauseReasons.size > 0;
    if (reason === 'menu') { this.show(on ? 'pause' : null); if (!on && !this.touchMode()) this.lockPointer(); }
    if (on && this.player) { const i = this.player.input; i.f = i.b = i.l = i.r = 0; i.jump = i.attack = i.flyDown = false; }
    if (!on && reason === 'inv' && !this.touchMode()) this.lockPointer();
  }

  onDeath(src) {
    $('deathMsg').textContent = src || 'You died';
    setTimeout(() => { document.exitPointerLock && document.exitPointerLock(); this.show('death'); }, 900);
  }

  respawn() {
    const p = this.player; p.dead = false; p.hp = 20; p.food = 20; p.sat = 5; p.air = 10; p.burn = 0;
    Object.assign(p.pos, this.spawnPoint); p.vel = { x: 0, y: 0, z: 0 }; p.fallStart = null;
    this.show(null); this.ui.refreshStats(); this.ui.refreshHotbar();
    if (!this.touchMode()) this.lockPointer();
  }

  save() {
    if (!this.world || !this.player) return;
    const p = this.player;
    const data = {
      seed: this.world.seed, mode: p.mode, time: this.time,
      edits: this.world.serialize(), containers: Object.fromEntries(this.world.containers),
      player: { pos: { ...p.pos }, yaw: p.yaw, pitch: p.pitch, hp: p.hp, food: p.food, xp: p.xp, level: p.level, inv: p.inv },
      mobsKilledStructs: [...this.mobs.structSpawned],
      quest: this.quest ? this.quest.serialize() : null,
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); }
    catch (e) { this.chat('Could not save (storage full or blocked).'); }
  }

  chat(m) { this.ui && this.ui.chat(m); }
  toast(a, b) { this.ui && this.ui.toast(a, b); }
  giveXp(n, pos) { for (let i = 0; i < Math.min(n, 6); i++) setTimeout(() => sfx('xp'), i * 60); this.player.addXp(n); }

  setBoss(m) {
    const bb = $('bossbar');
    if (!m) { bb.classList.add('hidden'); return; }
    bb.classList.remove('hidden');
    bb.querySelector('.bname').textContent = m.sp.label;
    bb.querySelector('.bfill').style.width = Math.max(0, (m.hp / m.sp.hp) * 100) + '%';
    if (!m.announced) { m.announced = true; this.toast(m.sp.label, 'A legendary beast approaches'); sfx('roar'); }
  }

  nearbyStations() {
    const p = this.player, r = 4, out = { bench: false, furnace: false, fire: false };
    for (let y = -2; y <= 2; y++) for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) {
      const id = this.world.getBlock(Math.floor(p.pos.x) + x, Math.floor(p.pos.y) + y, Math.floor(p.pos.z) + z);
      const d = BLOCKS[id]; if (!d || !d.station) continue;
      out[d.station] = true;
    }
    return out;
  }

  containerKey(b) { return b.x + ',' + b.y + ',' + b.z; }
  openContainer(b) {
    const k = this.containerKey(b);
    let c = this.world.containers.get(k);
    if (!c) {
      const d = BLOCKS[b.id];
      c = { title: d.label, items: new Array(d.container).fill(null) };
      const near = structuresNear(this.world.gen, b.x, b.z, 60).map(s => ({ s, d: Math.hypot(s.x - b.x, s.z - b.z) })).sort((a, c2) => a.d - c2.d)[0];
      const type = near && near.d < 50 ? near.s.type : 'cave';
      const rnd = mulberry32((b.x * 73856093) ^ (b.y * 19349663) ^ (b.z * 83492791) ^ this.world.seed);
      if (type !== 'starter_cave' || d.name === 'chest') {
        for (const [name, n] of chestLoot(type, rnd)) {
          const id = idOf(name); if (id === undefined) continue;
          const slot = Math.floor(rnd() * c.items.length);
          const sl = c.items[slot] ? c.items.indexOf(null) : slot;
          if (sl >= 0) c.items[sl] = { id, n, dur: info(id).dur || 0 };
        }
      }
      this.world.containers.set(k, c);
    }
    document.exitPointerLock && document.exitPointerLock();
    this.ui.openInventory(c, k);
  }
  saveContainer(k, c) { this.world.containers.set(k, c); }
  dropContainer(x, y, z) {
    const k = x + ',' + y + ',' + z, c = this.world.containers.get(k);
    if (c) { for (const s of c.items) if (s) this.dropItem(s.id, s.n, x + 0.5, y + 0.5, z + 0.5, s.dur); this.world.containers.delete(k); }
  }
  dropHeld() {
    const p = this.player, h = p.held(); if (!h) return;
    const d = p.lookDir();
    const it = this.dropItem(h.id, 1, p.pos.x + d.x, p.pos.y + 1.4, p.pos.z + d.z, h.dur);
    if (it) { it.vel.set(d.x * 6, 3, d.z * 6); it.pickDelay = 1.2; }
    if (p.mode !== 'creative') { h.n--; if (h.n <= 0) p.inv[p.sel] = null; this.ui.refreshHotbar(); }
  }

  // ---------- Item Entities ----------
  iconTexture(id) {
    this._iconTex = this._iconTex || new Map();
    if (this._iconTex.has(id)) return this._iconTex.get(id);
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
    const d = info(id);
    if (isItem(id)) x.drawImage(this.atlas.itemCanvas, (d.icon % 16) * 32, Math.floor(d.icon / 16) * 32, 32, 32, 0, 0, 32, 32);
    else { const t = d.shape === 'cross' ? d.faces[0] : d.faces[1]; x.drawImage(this.atlas.canvas, (t % 16) * 32, Math.floor(t / 16) * 32, 32, 32, 0, 0, 32, 32); }
    const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
    this._iconTex.set(id, tex); return tex;
  }

  blockMaterials(id) {
    this._blockMats = this._blockMats || new Map();
    if (this._blockMats.has(id)) return this._blockMats.get(id);
    const d = BLOCKS[id];
    const tileTex = (t) => {
      const c = document.createElement('canvas'); c.width = c.height = 32;
      c.getContext('2d').drawImage(this.atlas.canvas, (t % 16) * 32, Math.floor(t / 16) * 32, 32, 32, 0, 0, 32, 32);
      const tx = new THREE.CanvasTexture(c); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace;
      return tx;
    };
    const tintCol = d.tint ? new THREE.Color(d.tint) : new THREE.Color(0xffffff);
    const [top, side, bot] = d.faces.map(t => new THREE.MeshLambertMaterial({
      map: tileTex(t), color: tintCol, transparent: d.cutout || d.transparent, alphaTest: 0.3,
      emissive: d.magic ? new THREE.Color(d.tint || 0x284858) : new THREE.Color(0x000000),
      emissiveIntensity: d.magic ? 0.35 : 0,
    }));
    const mats = [side, side, top, bot, side, side];
    this._blockMats.set(id, mats); return mats;
  }

  dropItem(name, n, x, y, z, dur) {
    const id = typeof name === 'number' ? name : idOf(name); if (id === undefined || n <= 0) return null;
    let mesh;
    if (!isItem(id) && BLOCKS[id].shape !== 'cross') mesh = new THREE.Mesh(this._dropBox || (this._dropBox = new THREE.BoxGeometry(0.28, 0.28, 0.28)), this.blockMaterials(id));
    else { mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.iconTexture(id), alphaTest: 0.3 })); mesh.scale.set(0.4, 0.4, 1); }
    mesh.position.set(x, y, z); this.scene.add(mesh);
    const it = { id, n, dur: dur ?? (info(id).dur || 0), mesh, vel: new THREE.Vector3((Math.random() - 0.5) * 3, 4, (Math.random() - 0.5) * 3), age: 0, pickDelay: 0.4, w: 0.12, h: 0.25, pos: mesh.position };
    this.items.push(it); return it;
  }

  updateItems(dt) {
    const p = this.player;
    for (const it of [...this.items]) {
      it.age += dt; it.pickDelay -= dt;
      it.vel.y -= 20 * dt;
      const e = { pos: { x: it.mesh.position.x, y: it.mesh.position.y - 0.14, z: it.mesh.position.z }, vel: it.vel, w: 0.12, h: 0.25 };
      moveEntity(this.world, e, dt);
      it.mesh.position.set(e.pos.x, e.pos.y + 0.14, e.pos.z);
      if (e.onGround) { it.vel.x *= 0.8; it.vel.z *= 0.8; }
      if (it.mesh.isMesh) it.mesh.rotation.y += dt * 1.5;
      it.mesh.position.y += Math.sin(it.age * 3) * 0.002;
      const dx = p.pos.x - it.mesh.position.x, dy = p.pos.y + 0.8 - it.mesh.position.y, dz = p.pos.z - it.mesh.position.z;
      const d = Math.hypot(dx, dy, dz);
      if (!p.dead && it.pickDelay <= 0 && d < 1.6) {
        const left = p.give(it.id, it.n);
        if (left < it.n) sfx('pickup');
        if (left <= 0) { this.scene.remove(it.mesh); this.items.splice(this.items.indexOf(it), 1); continue; }
        it.n = left;
      } else if (!p.dead && it.pickDelay <= 0 && d < 3) {
        it.vel.x += (dx / d) * 12 * dt; it.vel.z += (dz / d) * 12 * dt; it.vel.y += (dy / d) * 12 * dt;
      }
      if (it.age > 300 || it.mesh.position.y < -20) { this.scene.remove(it.mesh); this.items.splice(this.items.indexOf(it), 1); }
    }
  }

  // ---------- Particles ----------
  particlesFor(x, y, z, id) {
    if (!this.settings.particles) return;
    const mats = this.blockMaterials(id);
    this._pGeo = this._pGeo || new THREE.BoxGeometry(0.1, 0.1, 0.1);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(this._pGeo, mats[1]);
      m.position.set(x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.5) * 0.7, z + (Math.random() - 0.5) * 0.7);
      this.scene.add(m);
      this.particles.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 4, (Math.random() - 0.5) * 4), life: 0.6 + Math.random() * 0.4, grav: 18 });
    }
  }

  burst(x, y, z, color, n) {
    if (!this.settings.particles) return;
    const mat = new THREE.MeshBasicMaterial({ color });
    this._pGeo = this._pGeo || new THREE.BoxGeometry(0.1, 0.1, 0.1);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this._pGeo, mat);
      m.position.set(x, y, z); m.scale.setScalar(1.8);
      this.scene.add(m);
      this.particles.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 5.5, (Math.random() - 0.5) * 7), life: 0.45 + Math.random() * 0.4, grav: 5 });
    }
  }

  spawnDamageNumber(x, y, z, amt, crit = false) {
    const c = document.createElement('canvas'); c.width = 96; c.height = 48;
    const ctx = c.getContext('2d');
    ctx.font = 'bold 30px "Pixelify Sans", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000'; ctx.fillText((crit ? '✦-' : '-') + amt, 50, 26);
    ctx.fillStyle = crit ? '#ffe258' : '#ff6868'; ctx.fillText((crit ? '✦-' : '-') + amt, 48, 24);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.position.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4);
    sp.scale.set(0.95, 0.48, 1);
    this.scene.add(sp);
    this.particles.push({ m: sp, v: new THREE.Vector3(0, 1.5, 0), life: 0.75, grav: 0.5, isText: true });
  }

  updateParticles(dt) {
    for (const p of [...this.particles]) {
      p.life -= dt; p.v.y -= p.grav * dt;
      p.m.position.addScaledVector(p.v, dt);
      if (p.isText) p.m.material.opacity = Math.max(0, p.life * 1.4);
      else p.m.scale.multiplyScalar(Math.max(0.01, 1 - dt * 0.9));
      if (p.life <= 0) { this.scene.remove(p.m); this.particles.splice(this.particles.indexOf(p), 1); }
    }
  }

  // ---------- Crack Overlay & Selection ----------
  buildCrack() {
    if (this.crack) return;
    const geo = new THREE.BoxGeometry(1.004, 1.004, 1.004);
    this.crackMats = [];
    for (let s = 0; s < 10; s++) {
      const t = this.atlas.index['crack_' + s];
      const c = document.createElement('canvas'); c.width = c.height = 32;
      c.getContext('2d').drawImage(this.atlas.canvas, (t % 16) * 32, Math.floor(t / 16) * 32, 32, 32, 0, 0, 32, 32);
      const tex = new THREE.CanvasTexture(c); tex.magFilter = tex.minFilter = THREE.NearestFilter;
      this.crackMats.push(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    }
    this.crack = new THREE.Mesh(geo, this.crackMats[0]); this.crack.visible = false; this.scene.add(this.crack);
    const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    this.outline = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0xb8f4ff, transparent: true, opacity: 0.65 }));
    this.outline.visible = false; this.scene.add(this.outline);
  }
  setCrack(b, prog) {
    if (!b) { this.crack.visible = false; return; }
    this.crack.visible = true; this.crack.position.set(b.x + 0.5, b.y + 0.5, b.z + 0.5);
    this.crack.material = this.crackMats[Math.min(9, Math.floor(prog * 10))];
  }

  // ---------- 3D First-Person & Third-Person Held Tools / Blocks ----------
  makeHeld3D(id) {
    const d = info(id);
    if (!d) return null;
    if (!isItem(id) && d.shape !== 'cross') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), this.blockMaterials(id));
      m.rotation.set(0.2, 0.6, 0);
      return m;
    }
    if (d.kind === 'staff') {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: '#5a3a20', roughness: 0.85 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#e8c042', metalness: 0.6, roughness: 0.3 });
      const orbMat = new THREE.MeshStandardMaterial({ color: d.color, emissive: new THREE.Color(d.color), emissiveIntensity: 0.9, roughness: 0.2 });
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.56, 0.036), woodMat);
      shaft.position.y = 0.08; g.add(shaft);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.11), goldMat);
      crown.position.y = 0.36; g.add(crown);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), orbMat);
      orb.position.y = 0.45; g.add(orb);
      g.rotation.set(-0.28, 0.2, -0.1);
      g.position.set(0, 0.02, -0.05);
      return g;
    }
    if (d.kind === 'bow') {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5c32', roughness: 0.85 });
      const strMat = new THREE.MeshBasicMaterial({ color: '#ece8dc' });
      const mid = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.04), woodMat);
      g.add(mid);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.2, 0.032), woodMat);
      top.position.set(0, 0.17, 0.06); top.rotation.x = 0.55; g.add(top);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.2, 0.032), woodMat);
      bot.position.set(0, -0.17, 0.06); bot.rotation.x = -0.55; g.add(bot);
      const str = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.46, 0.008), strMat);
      str.position.set(0, 0, 0.12); g.add(str);
      g.rotation.set(0, 0.2, 0);
      g.position.set(0, 0.08, -0.04);
      return g;
    }
    if (d.kind === 'orb') {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), new THREE.MeshStandardMaterial({ color: d.color, emissive: new THREE.Color(d.color), emissiveIntensity: 0.85, roughness: 0.2 }));
      orb.position.set(0, 0.08, -0.04);
      return orb;
    }
    if (d.kind === 'sword' || d.kind === 'pick' || d.kind === 'axe' || d.kind === 'shovel') {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4828', roughness: 0.9 });
      const headMat = new THREE.MeshStandardMaterial({
        color: d.color, roughness: 0.35, metalness: 0.5,
        emissive: d.magic ? new THREE.Color(d.color) : new THREE.Color(0x000000),
        emissiveIntensity: d.magic ? 0.55 : 0,
      });
      const guardMat = new THREE.MeshStandardMaterial({ color: '#d8b038', roughness: 0.35, metalness: 0.6 });
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.28, 0.038), woodMat);
      g.add(handle);
      if (d.kind === 'sword') {
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.05), guardMat);
        guard.position.y = 0.06; g.add(guard);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.025), headMat);
        blade.position.y = 0.28; g.add(blade);
      } else if (d.kind === 'pick') {
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.045), headMat);
        head.position.y = 0.14; g.add(head);
      } else if (d.kind === 'axe') {
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.045), headMat);
        head.position.set(0.06, 0.12, 0); g.add(head);
      } else {
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.03), headMat);
        head.position.y = 0.18; g.add(head);
      }
      g.rotation.set(-0.35, 0.25, -0.15);
      g.position.set(0, 0.06, -0.04);
      return g;
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshLambertMaterial({ map: this.iconTexture(id), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
    m.rotation.set(0, Math.PI / 2 - 0.3, 0.5); m.position.set(0, 0.08, 0);
    return m;
  }

  buildHand() {
    if (this.hand) this.camera.remove(this.hand);
    const sk = PLAYER_SKINS.find(s => s.id === this.skinId) || PLAYER_SKINS[0];
    const g = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.42), new THREE.MeshStandardMaterial({ color: sk.skin, roughness: 0.85 }));
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.128, 0.2), new THREE.MeshStandardMaterial({ color: sk.shirt, roughness: 0.85 }));
    sleeve.position.z = 0.13; arm.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.134, 0.134, 0.04), new THREE.MeshStandardMaterial({ color: sk.trim, metalness: 0.5, roughness: 0.35 }));
    cuff.position.z = 0.03; arm.add(cuff);
    g.add(arm);
    this.heldMesh = new THREE.Group(); this.heldMesh.position.set(0, 0.09, -0.24); g.add(this.heldMesh);
    g.position.set(0.4, -0.4, -0.78); g.rotation.set(0.15, 0.25, 0);
    this.hand = g; this.handArm = arm; this.camera.add(g);
    this.updateHand();
  }

  updateHand() {
    if (!this.heldMesh || !this.player) return;
    while (this.heldMesh.children.length) this.heldMesh.remove(this.heldMesh.children[0]);
    if (this.avatar && this.avatar.heldMount) {
      while (this.avatar.heldMount.children.length) this.avatar.heldMount.remove(this.avatar.heldMount.children[0]);
    }
    const h = this.player.held();
    if (!h) { this.handArm.visible = true; return; }
    const fp = this.makeHeld3D(h.id);
    if (fp) this.heldMesh.add(fp);
    if (this.avatar && this.avatar.heldMount) {
      const tp = this.makeHeld3D(h.id);
      if (tp) { tp.scale.setScalar(1.45); tp.position.set(0, 0.12, 0.08); this.avatar.heldMount.add(tp); }
    }
  }

  // ---------- Main Tick ----------
  tick(dt, elapsed) {
    this.t = elapsed;
    if (!this.playing || !this.world) {
      if (this.menu3d) this.menu3d.update(dt, elapsed, this.camera, this.atmosphere, this.engine);
      return;
    }
    const p = this.player;
    if (!this.paused) {
      this.touchHoldCheck && this.touchHoldCheck();
      const ready = this.world.getChunk(Math.floor(p.pos.x / 16), Math.floor(p.pos.z / 16));
      if (ready && ready.mesh) p.update(dt, this.world, this.camera); else p.updateCamera(this.camera, dt);
      p.updateBreaking(dt, this.world);
      this.mobs.update(dt, p, this.daylight || 1, this.t);
      if (this.quest) this.quest.update(dt, p);
      this.updateItems(dt);
      this.updateParticles(dt);
      this.ui.tick(dt);
      this.ambience(dt);
      if (this.settings.autosave) { this.saveT += dt; if (this.saveT > this.settings.autosaveEvery) { this.saveT = 0; this.save(); } }
    }
    this.world.update(p.pos.x, p.pos.z, 6);
    this.atmosphere.update(dt, this.t, this);
    if (this.worldProps) this.worldProps.update(dt, this.t, this.world, p, this);
    this.updateDynamicLights();
    this.engine.updateCameraPolish(dt, (p.sprinting || p.flying) ? 6 : (p.blessingT > 0 ? 3 : 0));
    this.updateView(dt);
    this.updateInfo();
    this.updateMusicMood();
  }

  updateDynamicLights() {
    if (!this.world || !this.player) return;
    this.engine.beginDynamicLights();
    const p = this.player;
    const h = p.heldInfo();
    if (h) {
      let col = null, rad = 0;
      if (h.name === 'torch' || h.name === 'lantern' || h.name === 'campfire' || h.name === 'brazier' || h.name === 'lava') { col = [1.0, 0.72, 0.34]; rad = 11; }
      else if (h.name === 'ember_staff' || h.name === 'ember_blade' || h.name === 'ember_crystal') { col = [1.0, 0.45, 0.14]; rad = 11; }
      else if (h.name === 'frost_staff' || h.name === 'frost_blade' || h.name === 'frost_crystal') { col = [0.55, 0.88, 1.0]; rad = 10; }
      else if (h.magic || h.light >= 8) { col = [0.42, 0.92, 1.0]; rad = 11; }
      if (col) {
        const d = p.lookDir();
        this.engine.pushDynamicLight(p.pos.x + d.x * 0.6, p.pos.y + 1.35 + d.y * 0.4, p.pos.z + d.z * 0.6, rad, col[0], col[1], col[2], true);
      }
    }
    if (this.mobs) {
      for (const pr of this.mobs.projectiles) {
        if (pr.light && pr.rad) {
          const q = pr.mesh.position;
          this.engine.pushDynamicLight(q.x, q.y, q.z, pr.rad, pr.light[0], pr.light[1], pr.light[2]);
        }
      }
      for (const m of this.mobs.mobs) {
        if (!m.dead && (m.sp.id === 'wisp' || m.sp.id === 'fire_wolf')) {
          const d2 = (m.pos.x - p.pos.x) ** 2 + (m.pos.z - p.pos.z) ** 2;
          if (d2 < 900) {
            const c = m.sp.id === 'fire_wolf' ? [1.0, 0.48, 0.14] : [0.45, 0.95, 1.0];
            this.engine.pushDynamicLight(m.pos.x, m.pos.y + 0.8, m.pos.z, 8, c[0], c[1], c[2]);
          }
        }
      }
    }
    this.engine.commitDynamicLights(this.world.uniforms);
  }

  updateMusicMood() {
    if (!this.playing || !this.player) { setMusicMood('menu'); return; }
    const bb = $('bossbar');
    if (bb && !bb.classList.contains('hidden')) { setMusicMood('boss'); return; }
    if (this.player.pos.y < SEA - 12) { setMusicMood('cave'); return; }
    if (this.daylight < 0.45) { setMusicMood('night'); return; }
    setMusicMood('day');
  }

  updateView(dt) {
    const p = this.player, s = this.settings;
    p.swing = Math.max(0, p.swing - dt * 3.5);
    const sw = Math.sin(p.swing * Math.PI);
    this.hand.visible = s.handVisible && !p.thirdPerson && !p.dead;
    this.hand.rotation.x = 0.15 - sw * 0.92;
    this.hand.position.y = -0.4 - sw * 0.05 + Math.sin(p.bob * 0.5) * (s.viewBob ? 0.012 : 0) + Math.sin(this.t * 2) * 0.004;

    const av = this.avatar;
    av.root.visible = p.thirdPerson && !p.dead;
    if (av.root.visible) {
      av.root.position.set(p.pos.x, p.pos.y - (p.sneaking ? 0.2 : 0), p.pos.z);
      av.root.rotation.y = p.yaw + Math.PI;
      const spd = Math.hypot(p.vel.x, p.vel.z);
      const ph = p.bob * 1.6;
      const a = p.flying ? 0.2 : Math.sin(ph) * Math.min(0.9, spd * 0.2);
      av.map.legL.rotation.x = a; av.map.legR.rotation.x = -a;
      av.map.armL.rotation.x = -a; av.map.armR.rotation.x = a - sw * 1.6;
      av.map.head.rotation.x = -p.pitch * 0.6;
      av.map.__body.rotation.x = p.flying ? Math.min(0.45, spd * 0.03) : (p.sneaking ? 0.35 : 0);
      if (av.map.cape) av.map.cape.rotation.x = 0.12 + Math.min(0.85, spd * 0.09) + Math.sin(this.t * 3.5) * 0.06;
    }

    const t = !p.dead && p.target(this.world);
    if (t && t.block) { this.outline.visible = true; this.outline.position.set(t.block.x + 0.5, t.block.y + 0.5, t.block.z + 0.5); }
    else this.outline.visible = false;

    if (p.mode !== 'creative' && p.hp <= 6 && !p.dead) $('vignette').style.opacity = 0.25 + Math.sin(this.t * 4) * 0.1;
    else if (p.mode === 'creative') $('vignette').style.opacity = 0;

    this.ui.refreshStatsThrottle = (this.ui.refreshStatsThrottle || 0) + dt;
    if (this.ui.refreshStatsThrottle > 0.5) { this.ui.refreshStatsThrottle = 0; this.ui.refreshStats(); }
  }

  updateInfo() {
    const p = this.player, s = this.settings, el = $('info');
    const c = this.world.gen.column(Math.floor(p.pos.x), Math.floor(p.pos.z));
    let txt = '';
    if (s.showFps) txt += `SURGE ${this.engine.version} · ${this.engine.fps} fps · chunks ${this.world.chunks.size} · mobs ${this.mobs.mobs.length}\n`;
    if (s.showCoords) txt += `X ${Math.floor(p.pos.x)}  Y ${Math.floor(p.pos.y)}  Z ${Math.floor(p.pos.z)}\n${BIOME_NAMES[c.biome]} · ${this.clock()}`;
    if (el.textContent !== txt) el.textContent = txt;

    // Refresh Mystical Landmark Compass every frame (cached POIs refreshed every 2s)
    this._poiTimer = (this._poiTimer || 0) - 1;
    if (this._poiTimer <= 0 || !this._pois) {
      this._poiTimer = 90;
      const icons = { village: '🏘', castle: '🏰', ice_castle: '❄', kneeling_king: '👑', arcane_shrine: '✨', pyramid: '🔺', temple: '⛩', shipwreck: '⛵', ancient_library: '📚', watchtower: '🗼', mountain_fortress: '⛰', abandoned_mine: '⛏', underground_ruins: '🏛' };
      const labels = { village: 'Village', castle: 'Castle', ice_castle: 'Ice Castle', kneeling_king: 'Kneeling King', arcane_shrine: 'Arcane Shrine', pyramid: 'Desert Pyramid', temple: 'Ancient Temple', shipwreck: 'Shipwreck', ancient_library: 'Ancient Library', watchtower: 'Watchtower', mountain_fortress: 'Mountain Fortress', abandoned_mine: 'Abandoned Mine', underground_ruins: 'Underground Ruins' };
      const list = structuresNear(this.world.gen, p.pos.x, p.pos.z, 380)
        .filter(st => icons[st.type])
        .map(st => ({ x: st.x, z: st.z, icon: icons[st.type], label: st.name ? `${st.name} Village` : labels[st.type], d: Math.hypot(st.x - p.pos.x, st.z - p.pos.z) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 5);
      if (this.spawnPoint && Math.hypot(this.spawnPoint.x - p.pos.x, this.spawnPoint.z - p.pos.z) > 22) {
        list.push({ x: this.spawnPoint.x, z: this.spawnPoint.z, icon: '🏠', label: 'Sanctuary' });
      }
      this._pois = list;
    }
    const bossOn = !$('bossbar').classList.contains('hidden');
    this.ui.updateCompass(p, this._pois, bossOn);

    if (c.biome !== this.lastBiome && p.pos.y > SEA - 6) {
      if (this.lastBiome !== -1) this.toast(BIOME_NAMES[c.biome]);
      this.daily.record('explore', 1, this, c.biome);
      this.lastBiome = c.biome;
    }
    this.placeCheckT = (this.placeCheckT || 0) - 1;
    if (this.placeCheckT <= 0) {
      this.placeCheckT = 60;
      const near = structuresNear(this.world.gen, p.pos.x, p.pos.z, 42).find(st => st.type !== 'starter_cave' && Math.hypot(st.x - p.pos.x, st.z - p.pos.z) < 32);
      const key = near ? near.type + near.x + near.z : null;
      if (near && key !== this.lastPlace) {
        this.lastPlace = key;
        const castleNames = { stonewatch: 'Stonewatch Castle', arcane_citadel: 'Arcane Spire Citadel', obsidian_keep: 'Obsidian Dark Keep' };
        const names = {
          village: (near.name || 'A') + ' Village',
          castle: castleNames[near.castleKind] || 'Stonewatch Castle',
          ice_castle: 'The Ice Castle',
          kneeling_king: 'The Kneeling King',
          arcane_shrine: 'Floating Arcane Shrine',
          shipwreck: 'Shipwreck',
          camp: "Travelers' Camp",
          goblin_camp: 'Goblin Camp',
          pyramid: 'Desert Pyramid',
          temple: 'Abandoned Temple',
          ruin: 'Old Ruins',
        };
        const subs = {
          village: 'Villagers dwell beneath the lanterns',
          kneeling_king: 'A stone king bows before his ancient blade',
          ice_castle: 'Something stirs in the frozen spires',
          arcane_shrine: 'Starlight runes hum in the sky',
          temple: 'The earth itself guards this sanctum',
          goblin_camp: 'Watch your back',
          pyramid: 'Ancient treasure lies within',
        };
        this.toast(names[near.type] || near.type, subs[near.type]);
        this.daily.record('structure', 1, this);
      }
    }
  }

  clock() {
    const h = (this.time * 24 + 6) % 24;
    return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
  }

  ambience(dt) {
    // Minecraft-style strictly purposeful ambience: ONLY real audible sources nearby (fire crackle near flame, soft rain outdoors)
    this.ambT = (this.ambT || 1.2) - dt;
    if (this.ambT > 0 || !this.settings.ambientWind) return;
    this.ambT = 0.85 + Math.random() * 0.65;
    const p = this.player;
    if (!p || !this.world) return;
    const px = Math.floor(p.pos.x), py = Math.floor(p.pos.y), pz = Math.floor(p.pos.z);
    // Check for real campfire / brazier / lava within 4 blocks
    let fireDist = 99;
    for (let dy = -2; dy <= 2; dy++) for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
      const id = this.world.getBlock(px + dx, py + dy, pz + dz);
      if (id === B.campfire || id === B.brazier || id === B.lava) {
        const d = Math.hypot(dx, dy, dz);
        if (d < fireDist) fireDist = d;
      }
    }
    if (fireDist <= 4.5) sfx('fireCrackle', { dist: fireDist, maxDist: 5 });
    // Soft rain patter ONLY while actually standing outside in active rain
    if (this.atmosphere && this.atmosphere.rainLines && this.atmosphere.rainLines.visible) {
      sfx('rainSoft');
    }
  }
}

const game = new Game();
window.skycraft = game;
window.SURGE = game.engine;

// Sky Craft: bootstrap, main loop, sky + day/night, particles, item drops, saving, menus.
import * as THREE from 'three';
import { buildAtlas, BLOCKS, B, info, isItem, idOf, ITEMS } from './blocks.js';
import { World, KIND, OPAQUE } from './world.js';
import { BIOME_NAMES, SEA } from './gen.js';
import { structuresNear, chestLoot, VILLAGE_STYLES } from './structures.js';
import { Player, buildAvatar } from './player.js';
import { MobManager, SPECIES, GOBLIN_TYPES, SKELETON_TYPES } from './mobs.js';
import { UI, setupInput } from './ui.js';
import { loadSettings, saveSettings, resetSettings, buildSettingsUI, IS_TOUCH } from './settings.js';
import { initAudio, sfx, unlockAudio } from './audio.js';
import { mulberry32 } from './noise.js';

const $ = id => document.getElementById(id);
const SAVE_KEY = 'skycraft_world_v1';

class Game {
  constructor() {
    this.settings = loadSettings();
    initAudio(this.settings);
    this.canvas = $('game');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: /shots/.test(location.search) });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, innerWidth / innerHeight, 0.08, 600);
    this.scene.add(this.camera);
    this.atlas = buildAtlas();
    this.WATER = B.water;
    this.time = 0.3; this.playing = false; this.paused = false; this.pauseReasons = new Set();
    this.items = []; this.particles = [];
    this.isSolid = id => BLOCKS[id] && BLOCKS[id].solid;
    // lights for creatures + items
    this.hemi = new THREE.HemisphereLight(0xdfefff, 0x5a4a3a, 1.2); this.scene.add(this.hemi);
    this.sunLight = new THREE.DirectionalLight(0xfff2d8, 1.6); this.sunLight.position.set(50, 100, 30); this.scene.add(this.sunLight);
    this.buildSky();
    this.resize(); addEventListener('resize', () => this.resize());
    this.setupMenus();
    this.applySettings();
    this.last = performance.now(); this.fpsAcc = 0; this.fpsN = 0; this.fps = 0;
    requestAnimationFrame(t => this.loop(t));
    document.body.classList.toggle('touch', IS_TOUCH);
  }

  // ---------- settings ----------
  applySettings(key) {
    const s = this.settings;
    this.camera.fov = s.fov; this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * s.pixelRatio);
    this.resize();
    document.documentElement.style.setProperty('--ui-scale', s.guiScale);
    document.documentElement.style.setProperty('--pad-size', s.dpadSize + 'px');
    document.documentElement.style.setProperty('--pad-op', s.dpadOpacity);
    $('crosshair').style.display = s.crosshair ? '' : 'none';
    if (this.world) {
      if (key === 'renderDistance') this.world.renderDist = s.renderDistance;
      if (key === 'fancyLeaves') for (const c of this.world.chunks.values()) if (c.mesh) this.world.dirty.add(c);
    }
    if (this.clouds) this.clouds.visible = s.clouds;
    $('touch').classList.toggle('hidden', !(this.touchMode && this.touchMode()));
    const tc = $('touch'); tc.style.transform = s.leftHanded ? 'scaleX(-1)' : '';
    tc.querySelectorAll('button').forEach(b => b.style.transform = s.leftHanded ? 'scaleX(-1)' : '');
    this.frameMin = s.maxFps === 'Unlimited' ? 0 : 1000 / (+s.maxFps) - 1;
  }
  resize() { this.renderer.setSize(innerWidth, innerHeight, false); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); }

  // ---------- sky ----------
  buildSky() {
    this.skyColor = new THREE.Color(); this.scene.background = this.skyColor;
    const disc = (col, size, glow) => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(glow, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(c); const m = new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true });
      const s = new THREE.Sprite(m); s.scale.set(size, size, 1); s.renderOrder = -1; return s;
    };
    this.sun = disc('rgba(255,240,190,1)', 70, 0.35); this.moon = disc('rgba(220,230,255,1)', 40, 0.5);
    this.scene.add(this.sun); this.scene.add(this.moon);
    // stars
    const sg = new THREE.BufferGeometry(), pts = []; const r = mulberry32(5);
    for (let i = 0; i < 900; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, rr = Math.sqrt(1 - u * u); if (u < 0.05) continue; pts.push(rr * Math.cos(a) * 400, u * 400, rr * Math.sin(a) * 400); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    this.scene.add(this.stars);
    // blocky clouds
    const cg = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false });
    for (let i = 0; i < 60; i++) { const w = 12 + r() * 30, d = 10 + r() * 24; const m = new THREE.Mesh(new THREE.BoxGeometry(w, 4, d), cm); m.position.set((r() - .5) * 600, 0, (r() - .5) * 600); cg.add(m); }
    cg.position.y = 175; this.clouds = cg; this.cloudMat = cm; this.scene.add(cg);
  }
  updateSky(dt) {
    const s = this.settings;
    if (s.dayCycle) this.time = (this.time + dt / (s.dayLength * 60)) % 1;
    const ang = this.time * Math.PI * 2; // 0.25 = noon
    const sunY = Math.sin(ang);
    const day = THREE.MathUtils.clamp(sunY * 2.2 + 0.35, 0, 1);
    this.daylight = 0.12 + day * 0.88;
    const nightC = new THREE.Color(0x0a1022), dayC = new THREE.Color(0x8fbce8), duskC = new THREE.Color(0xe08a5a);
    const dusk = Math.max(0, 1 - Math.abs(sunY) * 4) * (sunY > -0.3 ? 1 : 0);
    this.skyColor.copy(nightC).lerp(dayC, day).lerp(duskC, dusk * 0.45);
    const p = this.player;
    // underwater / cave tint
    let fogC = this.skyColor.clone();
    const headId = this.world.getBlock(Math.floor(p.pos.x), Math.floor(p.pos.y + p.eyeHeight()), Math.floor(p.pos.z));
    const under = headId === B.water;
    if (under) fogC.set(0x1a3a6a);
    const deep = p.pos.y < SEA - 12 ? THREE.MathUtils.clamp((SEA - 12 - p.pos.y) / 20, 0, 1) : 0;
    fogC.lerp(new THREE.Color(0x05060a), deep * 0.85);
    this.scene.background = fogC;
    const u = this.world.uniforms;
    u.uDay.value = this.daylight; u.uFogColor.value.copy(fogC);
    const far = (this.world.renderDist) * 16;
    const fd = s.fog ? s.fogDensity : 3;
    u.uFogNear.value = under ? 2 : far * 0.6 * fd; u.uFogFar.value = under ? 18 : far * 1.0 * Math.max(1, fd);
    u.uSkyTint.value.setRGB(1, 0.92 + day * 0.08, 0.85 + day * 0.15).lerp(new THREE.Color(1, 0.75, 0.6), dusk * 0.5);
    u.uBright.value = s.brightness; u.uMin.value = 0.025 + (s.brightness - 1) * 0.04;
    u.uTime.value = this.t;
    // sun / moon
    const cp = this.camera.position;
    this.sun.position.set(cp.x + Math.cos(ang) * 300, cp.y + sunY * 300, cp.z + 60);
    this.moon.position.set(cp.x - Math.cos(ang) * 300, cp.y - sunY * 300, cp.z - 60);
    this.stars.position.copy(cp); this.stars.material.opacity = s.stars ? THREE.MathUtils.clamp(-sunY * 3, 0, 1) : 0;
    this.stars.rotation.z = ang;
    this.clouds.position.x = cp.x - ((this.t * 1.5) % 600) + 300; this.clouds.position.z = cp.z;
    this.cloudMat.color.setScalar(0.25 + day * 0.75);
    const covered = this.world.columnTop(Math.floor(p.pos.x), Math.floor(p.pos.z)) > p.pos.y + 3;
    this.caveF = (this.caveF ?? 1) + ((covered ? 0.3 : 1) - (this.caveF ?? 1)) * Math.min(1, dt * 2);
    this.hemi.intensity = (0.25 + day * 1.0) * this.caveF; this.sunLight.intensity = day * 1.5 * this.caveF;
    this.sunLight.position.set(Math.cos(ang) * 100, Math.max(10, sunY * 100), 30);
    $('water-overlay').style.display = under ? 'block' : 'none';
    // wave toggles
    this.world.matOpaque.defines = this.world.matOpaque.defines || {};
  }

  // ---------- menus ----------
  setupMenus() {
    const show = id => { for (const s of ['menu', 'worlds', 'settings', 'loading', 'pause', 'death']) $(s).classList.toggle('hidden', s !== id); };
    this.show = show;
    let settingsReturn = 'menu';
    const click = () => { unlockAudio(); sfx('click'); };
    $('btnPlay').onclick = () => { click(); $('btnContinue').style.display = this.hasSave() ? '' : 'none'; show('worlds'); };
    $('btnSettings').onclick = () => { click(); settingsReturn = 'menu'; this.renderSettings(); show('settings'); };
    $('btnWorldsBack').onclick = () => { click(); show('menu'); };
    $('btnSettingsBack').onclick = () => { click(); show(settingsReturn); };
    $('btnResetSettings').onclick = () => { click(); resetSettings(this.settings); this.applySettings(); this.renderSettings(); };
    $('btnNew').onclick = () => { click(); const v = $('seedInput').value.trim(); let seed = v ? (isNaN(+v) ? [...v].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) : +v) : Math.floor(Math.random() * 1e9); this.start(seed, null); };
    $('btnContinue').onclick = () => { click(); try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); this.start(s.seed, s); } catch (e) { this.start(Math.floor(Math.random() * 1e9), null); } };
    $('btnResume').onclick = () => { click(); this.setPaused(false, 'menu'); };
    $('btnPauseSettings').onclick = () => { click(); settingsReturn = 'pause'; this.renderSettings(); show('settings'); };
    $('btnSaveQuit').onclick = () => { click(); this.save(); this.quit(); };
    $('btnRespawn').onclick = () => { click(); this.respawn(); };
    $('btnDeathQuit').onclick = () => { click(); this.save(); this.quit(); };
    this.renderSettings = buildSettingsUI(this.settings, k => this.applySettings(k), sfx);
    setupInput(this);
  }
  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }

  // ---------- start / quit ----------
  start(seed, save) {
    this.show('loading'); $('loadBar').style.width = '5%';
    const tips = ['Tip: hold the screen or the pickaxe button to break blocks.', 'Tip: tap SNEAK in the middle of the D-pad to creep and not fall off edges.', 'Tip: punch trees for logs, then craft planks and a crafting bench.', 'Tip: monsters come out at night. Light your base with torches.', 'Tip: the old king kneels somewhere in this world…', 'Tip: check the chests in the starter cave.'];
    $('loadTip').textContent = tips[Math.floor(Math.random() * tips.length)];
    setTimeout(() => this.startWorld(seed, save), 30);
  }
  startWorld(seed, save) {
    if (this.world) this.disposeWorld();
    this.world = new World(this.scene, this.atlas, this.settings, seed);
    if (save && save.edits) this.world.load(save.edits);
    if (save && save.containers) for (const k in save.containers) this.world.containers.set(k, save.containers[k]);
    this.player = new Player(this);
    this.ui = this.ui || new UI(this);
    this.mobs = new MobManager(this.scene, this.world, this.settings, this);
    const sp = this.world.gen.spawn;
    this.spawnPoint = { x: sp.x + 0.5, y: sp.h - 10, z: sp.z + 2.5 };
    if (save && save.player) {
      const P = save.player; Object.assign(this.player.pos, P.pos); this.player.yaw = P.yaw; this.player.pitch = P.pitch;
      this.player.hp = P.hp; this.player.food = P.food; this.player.xp = P.xp; this.player.level = P.level; this.player.inv = P.inv; this.time = save.time ?? 0.3;
      if (save.mobsKilledStructs) this.mobs.structSpawned = new Set(save.mobsKilledStructs);
    } else { Object.assign(this.player.pos, this.spawnPoint); this.player.yaw = Math.PI * 0.5; this.time = 0.28; }
    this.avatar = buildAvatar(); this.scene.add(this.avatar.root);
    this.buildHand();
    this.buildCrack();
    // pre-generate around the player in steps so the loading bar moves
    const R = Math.min(this.settings.renderDistance, 4);
    const pcx = Math.floor(this.player.pos.x / 16), pcz = Math.floor(this.player.pos.z / 16);
    const todo = []; for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++) todo.push([pcx + dx, pcz + dz]);
    todo.sort((a, b) => Math.hypot(a[0] - pcx, a[1] - pcz) - Math.hypot(b[0] - pcx, b[1] - pcz));
    let i = 0;
    const step = () => {
      const t0 = performance.now();
      while (i < todo.length && performance.now() - t0 < 40) { const [cx, cz] = todo[i++]; if (!this.world.chunks.has(cx + ',' + cz)) this.world.generate(cx, cz); }
      $('loadBar').style.width = (5 + 80 * i / todo.length) + '%';
      if (i < todo.length) { setTimeout(step, 0); return; }
      // spawn on the surface at the starter cave's entrance, facing the arch
      const ex = this.world.gen.spawnExit;
      if (ex) {
        // nearest ground column (terrain height, not tree tops) with two blocks of headroom
        let best = null;
        for (let r = 0; r <= 5 && !best; r++) for (let dz = -r; dz <= r && !best; dz++) for (let dx = -r; dx <= r && !best; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const x = Math.floor(ex.x) + dx, z = Math.floor(ex.z) + dz, h = this.world.gen.column(x, z).h;
          for (let y = h - 1; y <= h + 2; y++) {
            const below = this.world.getBlock(x, y - 1, z), a = this.world.getBlock(x, y, z), b = this.world.getBlock(x, y + 1, z);
            if (below !== 0 && below !== 255 && BLOCKS[below].solid && (a === 0 || KIND[a] === 3) && b === 0) { best = { x: x + 0.5, y, z: z + 0.5 }; break; }
          }
        }
        if (best) {
          this.spawnPoint = best;
          if (!save) { Object.assign(this.player.pos, this.spawnPoint); this.player.yaw = Math.PI / 2; this.player.pitch = -0.1; }
        }
      }
      // mesh the near ones
      let meshed = 0;
      const meshStep = () => {
        const t1 = performance.now();
        while (performance.now() - t1 < 40) { this.world.update(this.player.pos.x, this.player.pos.z, 40); meshed++; if (meshed > 8) break; }
        $('loadBar').style.width = Math.min(100, 85 + meshed * 2) + '%';
        if (meshed < 8) { setTimeout(meshStep, 0); return; }
        this.begin(save);
      };
      meshStep();
    };
    step();
  }
  begin(save) {
    this.show(null);
    $('hud').classList.remove('hidden'); $('chat').innerHTML = '';
    this.playing = true; this.paused = false; this.pauseReasons.clear();
    this.applySettings();
    this.ui.refreshHotbar(); this.ui.refreshStats();
    if (!save) { this.ui.toast('Sky Craft', 'Your adventure begins'); this.chat('Welcome to Sky Craft! You start with nothing. The starter cave is right in front of you, so check its chests.'); this.chat(this.touchMode() ? 'D-pad to move, SNEAK in the middle. Drag to look, hold to break, tap to place.' : 'WASD to move, Shift to sneak, Space to jump, E for inventory and crafting.'); }
    else this.ui.toast('Sky Craft', 'Welcome back');
    this.lastBiome = -1; this.saveT = 0;
    if (!this.touchMode()) this.lockPointer();
  }
  disposeWorld() {
    this.mobs.clear();
    for (const c of this.world.chunks.values()) this.world.disposeMesh(c);
    this.scene.remove(this.world.group);
    for (const it of this.items) this.scene.remove(it.mesh); this.items = [];
    if (this.avatar) this.scene.remove(this.avatar.root);
  }
  lockPointer() { try { const r = this.canvas.requestPointerLock && this.canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
  quit() {
    this.playing = false; $('hud').classList.add('hidden'); $('inventory').classList.add('hidden');
    document.exitPointerLock && document.exitPointerLock();
    this.show('menu');
  }
  setPaused(on, reason) {
    if (on) this.pauseReasons.add(reason); else this.pauseReasons.delete(reason);
    this.paused = this.pauseReasons.size > 0;
    if (reason === 'menu') { this.show(on ? 'pause' : null); if (!on && !this.touchMode()) this.lockPointer(); }
    if (on && this.player) { const i = this.player.input; i.f = i.b = i.l = i.r = 0; i.jump = i.attack = false; }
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
    const data = { seed: this.world.seed, time: this.time, edits: this.world.serialize(), containers: Object.fromEntries(this.world.containers),
      player: { pos: { ...p.pos }, yaw: p.yaw, pitch: p.pitch, hp: p.hp, food: p.food, xp: p.xp, level: p.level, inv: p.inv }, mobsKilledStructs: [...this.mobs.structSpawned] };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { this.chat('Could not save (storage full or blocked).'); }
  }

  // ---------- helpers used by other modules ----------
  chat(m) { this.ui && this.ui.chat(m); }
  toast(a, b) { this.ui && this.ui.toast(a, b); }
  giveXp(n, pos) { for (let i = 0; i < Math.min(n, 6); i++) setTimeout(() => sfx('xp'), i * 60); this.player.addXp(n); }
  setBoss(m) {
    const bb = $('bossbar');
    if (!m) { bb.classList.add('hidden'); return; }
    bb.classList.remove('hidden'); bb.querySelector('.bname').textContent = m.sp.label; bb.querySelector('.bfill').style.width = Math.max(0, m.hp / m.sp.hp * 100) + '%';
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
      // loot from the nearest structure
      const near = structuresNear(this.world.gen, b.x, b.z, 60).map(s => ({ s, d: Math.hypot(s.x - b.x, s.z - b.z) })).sort((a, c2) => a.d - c2.d)[0];
      const type = near && near.d < 50 ? near.s.type : 'cave';
      const rnd = mulberry32((b.x * 73856093) ^ (b.y * 19349663) ^ (b.z * 83492791) ^ this.world.seed);
      if (type !== 'starter_cave' || d.name === 'chest') for (const [name, n] of chestLoot(type, rnd)) { const id = idOf(name); if (id === undefined) continue; const slot = Math.floor(rnd() * c.items.length); const sl = c.items[slot] ? c.items.indexOf(null) : slot; if (sl >= 0) c.items[sl] = { id, n, dur: info(id).dur || 0 }; }
      this.world.containers.set(k, c);
    }
    document.exitPointerLock && document.exitPointerLock();
    this.ui.openInventory(c, k);
  }
  saveContainer(k, c) { this.world.containers.set(k, c); }
  dropContainer(x, y, z) {
    const k = x + ',' + y + ',' + z, c = this.world.containers.get(k);
    if (c) { for (const s of c.items) if (s) this.dropItem(s.id, s.n, x + .5, y + .5, z + .5, s.dur); this.world.containers.delete(k); }
  }
  dropHeld() {
    const p = this.player, h = p.held(); if (!h) return;
    const d = p.lookDir();
    const it = this.dropItem(h.id, 1, p.pos.x + d.x, p.pos.y + 1.4, p.pos.z + d.z, h.dur);
    if (it) { it.vel.set(d.x * 6, 3, d.z * 6); it.pickDelay = 1.2; }
    h.n--; if (h.n <= 0) p.inv[p.sel] = null; this.ui.refreshHotbar();
  }

  // ---------- item entities ----------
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
    const tileTex = (t) => { const c = document.createElement('canvas'); c.width = c.height = 32; c.getContext('2d').drawImage(this.atlas.canvas, (t % 16) * 32, Math.floor(t / 16) * 32, 32, 32, 0, 0, 32, 32); const tx = new THREE.CanvasTexture(c); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace; return tx; };
    const [top, side, bot] = d.faces.map(t => new THREE.MeshLambertMaterial({ map: tileTex(t), transparent: d.cutout || d.transparent, alphaTest: 0.3 }));
    const mats = [side, side, top, bot, side, side];
    this._blockMats.set(id, mats); return mats;
  }
  dropItem(name, n, x, y, z, dur) {
    const id = typeof name === 'number' ? name : idOf(name); if (id === undefined || n <= 0) return null;
    let mesh;
    if (!isItem(id) && BLOCKS[id].shape !== 'cross') mesh = new THREE.Mesh(this._dropBox || (this._dropBox = new THREE.BoxGeometry(0.28, 0.28, 0.28)), this.blockMaterials(id));
    else { mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.iconTexture(id), alphaTest: 0.3 })); mesh.scale.set(0.4, 0.4, 1); }
    mesh.position.set(x, y, z); this.scene.add(mesh);
    const it = { id, n, dur: dur ?? (info(id).dur || 0), mesh, vel: new THREE.Vector3((Math.random() - .5) * 3, 4, (Math.random() - .5) * 3), age: 0, pickDelay: 0.4, w: 0.12, h: 0.25, pos: mesh.position };
    this.items.push(it); return it;
  }
  updateItems(dt) {
    const p = this.player;
    for (const it of [...this.items]) {
      it.age += dt; it.pickDelay -= dt;
      it.vel.y -= 20 * dt;
      const e = { pos: { x: it.mesh.position.x, y: it.mesh.position.y - 0.14, z: it.mesh.position.z }, vel: it.vel, w: 0.12, h: 0.25 };
      import_move(this.world, e, dt);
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
      } else if (!p.dead && it.pickDelay <= 0 && d < 3) { it.vel.x += dx / d * 12 * dt; it.vel.z += dz / d * 12 * dt; it.vel.y += dy / d * 12 * dt; }
      if (it.age > 300 || it.mesh.position.y < -20) { this.scene.remove(it.mesh); this.items.splice(this.items.indexOf(it), 1); }
    }
  }

  // ---------- particles ----------
  particlesFor(x, y, z, id) {
    if (!this.settings.particles) return;
    const d = BLOCKS[id]; const mats = this.blockMaterials(id);
    this._pGeo = this._pGeo || new THREE.BoxGeometry(0.1, 0.1, 0.1);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(this._pGeo, mats[1]);
      m.position.set(x + (Math.random() - .5) * 0.7, y + (Math.random() - .5) * 0.7, z + (Math.random() - .5) * 0.7);
      this.scene.add(m); this.particles.push({ m, v: new THREE.Vector3((Math.random() - .5) * 4, Math.random() * 4, (Math.random() - .5) * 4), life: 0.6 + Math.random() * 0.4, grav: 18 });
    }
  }
  burst(x, y, z, color, n) {
    if (!this.settings.particles) return;
    const mat = new THREE.MeshBasicMaterial({ color });
    this._pGeo = this._pGeo || new THREE.BoxGeometry(0.1, 0.1, 0.1);
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(this._pGeo, mat); m.position.set(x, y, z); m.scale.setScalar(2); this.scene.add(m); this.particles.push({ m, v: new THREE.Vector3((Math.random() - .5) * 8, Math.random() * 6, (Math.random() - .5) * 8), life: 0.5 + Math.random() * 0.4, grav: 6 }); }
  }
  updateParticles(dt) {
    for (const p of [...this.particles]) {
      p.life -= dt; p.v.y -= p.grav * dt; p.m.position.addScaledVector(p.v, dt); p.m.scale.multiplyScalar(1 - dt * 0.8);
      if (p.life <= 0) { this.scene.remove(p.m); this.particles.splice(this.particles.indexOf(p), 1); }
    }
  }

  // ---------- crack overlay + selection ----------
  buildCrack() {
    if (this.crack) return;
    const geo = new THREE.BoxGeometry(1.004, 1.004, 1.004);
    this.crackMats = [];
    for (let s = 0; s < 10; s++) {
      const t = this.atlas.index['crack_' + s];
      const c = document.createElement('canvas'); c.width = c.height = 32; c.getContext('2d').drawImage(this.atlas.canvas, (t % 16) * 32, Math.floor(t / 16) * 32, 32, 32, 0, 0, 32, 32);
      const tex = new THREE.CanvasTexture(c); tex.magFilter = tex.minFilter = THREE.NearestFilter;
      this.crackMats.push(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    }
    this.crack = new THREE.Mesh(geo, this.crackMats[0]); this.crack.visible = false; this.scene.add(this.crack);
    const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    this.outline = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55 }));
    this.outline.visible = false; this.scene.add(this.outline);
  }
  setCrack(b, prog) {
    if (!b) { this.crack.visible = false; return; }
    this.crack.visible = true; this.crack.position.set(b.x + 0.5, b.y + 0.5, b.z + 0.5);
    this.crack.material = this.crackMats[Math.min(9, Math.floor(prog * 10))];
  }

  // ---------- first-person hand ----------
  buildHand() {
    if (this.hand) { this.camera.remove(this.hand); }
    const g = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.42), new THREE.MeshLambertMaterial({ color: 0xd8a880 }));
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.125, 0.18), new THREE.MeshLambertMaterial({ color: 0x3e6a3a }));
    sleeve.position.z = 0.14; arm.add(sleeve);
    arm.position.set(0, 0, 0); g.add(arm);
    this.heldMesh = new THREE.Group(); this.heldMesh.position.set(0, 0.09, -0.24); g.add(this.heldMesh);
    g.position.set(0.4, -0.4, -0.78); g.rotation.set(0.15, 0.25, 0);
    this.hand = g; this.handArm = arm; this.camera.add(g);
    this.updateHand();
  }
  updateHand() {
    if (!this.heldMesh || !this.player) return;
    while (this.heldMesh.children.length) this.heldMesh.remove(this.heldMesh.children[0]);
    const h = this.player.held(); if (!h) { this.handArm.visible = true; return; }
    if (!isItem(h.id) && BLOCKS[h.id].shape !== 'cross') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), this.blockMaterials(h.id)); m.rotation.set(0.2, 0.6, 0); this.heldMesh.add(m); }
    else { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshLambertMaterial({ map: this.iconTexture(h.id), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); m.rotation.set(0, Math.PI / 2 - 0.3, 0.6); m.position.set(0, 0.1, 0); this.heldMesh.add(m); }
  }

  // ---------- main loop ----------
  loop(now) {
    requestAnimationFrame(t => this.loop(t));
    if (this.frameMin && now - this.last < this.frameMin) return;
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.t = (this.t || 0) + dt;
    this.fpsAcc += dt; this.fpsN++; if (this.fpsAcc > 0.5) { this.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    if (!this.playing || !this.world) { this.renderer.render(this.scene, this.camera); return; }
    const p = this.player;
    if (!this.paused) {
      this.touchHoldCheck && this.touchHoldCheck();
      // freeze physics until the chunk under the player exists
      const ready = this.world.getChunk(Math.floor(p.pos.x / 16), Math.floor(p.pos.z / 16));
      if (ready && ready.mesh) p.update(dt, this.world, this.camera); else p.updateCamera(this.camera, dt);
      p.updateBreaking(dt, this.world);
      this.mobs.update(dt, p, this.daylight || 1, this.t);
      this.updateItems(dt); this.updateParticles(dt);
      this.ui.tick(dt);
      this.ambience(dt);
      if (this.settings.autosave) { this.saveT += dt; if (this.saveT > this.settings.autosaveEvery) { this.saveT = 0; this.save(); } }
    }
    this.world.update(p.pos.x, p.pos.z, 6);
    this.updateSky(dt);
    this.updateView(dt);
    this.updateInfo();
    this.renderer.render(this.scene, this.camera);
  }
  updateView(dt) {
    const p = this.player, s = this.settings;
    // hand swing
    p.swing = Math.max(0, p.swing - dt * 3.5);
    const sw = Math.sin(p.swing * Math.PI);
    this.hand.visible = s.handVisible && !p.thirdPerson && !p.dead;
    this.hand.rotation.x = 0.15 - sw * 0.9; this.hand.position.y = -0.4 - sw * 0.05 + Math.sin(p.bob * 0.5) * (s.viewBob ? 0.012 : 0);
    // avatar
    const av = this.avatar; av.root.visible = p.thirdPerson && !p.dead;
    if (av.root.visible) {
      av.root.position.set(p.pos.x, p.pos.y - (p.sneaking ? 0.2 : 0), p.pos.z); av.root.rotation.y = p.yaw + Math.PI;
      const spd = Math.hypot(p.vel.x, p.vel.z); const ph = p.bob * 1.6; const a = Math.sin(ph) * Math.min(0.9, spd * 0.2);
      av.map.legL.rotation.x = a; av.map.legR.rotation.x = -a; av.map.armL.rotation.x = -a; av.map.armR.rotation.x = a - sw * 1.6;
      av.map.head.rotation.x = -p.pitch * 0.6; av.map.__body.rotation.x = p.sneaking ? 0.35 : 0;
    }
    // selection outline
    const t = !p.dead && p.target(this.world);
    if (t && t.block) { this.outline.visible = true; this.outline.position.set(t.block.x + 0.5, t.block.y + 0.5, t.block.z + 0.5); } else this.outline.visible = false;
    // vignette at low hp
    if (p.hp <= 6 && !p.dead) $('vignette').style.opacity = 0.25 + Math.sin(this.t * 4) * 0.1;
    this.ui.refreshStatsThrottle = (this.ui.refreshStatsThrottle || 0) + dt;
    if (this.ui.refreshStatsThrottle > 0.5) { this.ui.refreshStatsThrottle = 0; this.ui.refreshStats(); }
  }
  updateInfo() {
    const p = this.player, s = this.settings, el = $('info');
    const c = this.world.gen.column(Math.floor(p.pos.x), Math.floor(p.pos.z));
    let txt = '';
    if (s.showFps) txt += `${this.fps} fps · chunks ${this.world.chunks.size} · mobs ${this.mobs.mobs.length}\n`;
    if (s.showCoords) txt += `X ${Math.floor(p.pos.x)}  Y ${Math.floor(p.pos.y)}  Z ${Math.floor(p.pos.z)}\n${BIOME_NAMES[c.biome]} · ${this.clock()}`;
    if (el.textContent !== txt) el.textContent = txt;
    // biome / structure titles
    if (c.biome !== this.lastBiome && p.pos.y > SEA - 6) { if (this.lastBiome !== -1) this.toast(BIOME_NAMES[c.biome]); this.lastBiome = c.biome; }
    this.placeCheckT = (this.placeCheckT || 0) - 1;
    if (this.placeCheckT <= 0) {
      this.placeCheckT = 60;
      const near = structuresNear(this.world.gen, p.pos.x, p.pos.z, 40).find(st => st.type !== 'starter_cave' && Math.hypot(st.x - p.pos.x, st.z - p.pos.z) < 30);
      const key = near ? near.type + near.x + near.z : null;
      if (near && key !== this.lastPlace) {
        this.lastPlace = key;
        const names = { village: (near.name || 'A') + ' Village', castle: 'Stonewatch Castle', ice_castle: 'The Ice Castle', kneeling_king: 'The Kneeling King', shipwreck: 'Shipwreck', camp: 'Travelers\' Camp', goblin_camp: 'Goblin Camp', pyramid: 'Desert Pyramid', temple: 'Abandoned Temple', ruin: 'Old Ruins' };
        const subs = { village: 'Villagers live here', kneeling_king: 'A stone king bows before his sword', ice_castle: 'Something stirs in the frozen spires', temple: 'The earth itself guards this place', goblin_camp: 'Watch your back', pyramid: 'Ancient treasure lies within' };
        this.toast(names[near.type] || near.type, subs[near.type]);
      }
    }
  }
  clock() { const h = (this.time * 24 + 6) % 24; return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; }
  ambience(dt) {
    this.ambT = (this.ambT || 5) - dt;
    if (this.ambT > 0 || !this.settings.ambientWind) return;
    this.ambT = 6 + Math.random() * 10;
    const p = this.player;
    const c = this.world.gen.column(Math.floor(p.pos.x), Math.floor(p.pos.z));
    if (p.pos.y < c.h - 8) sfx('cave'); else if (p.pos.y > 100) sfx('wind'); else if (this.daylight > 0.5 && Math.random() < 0.6) { for (let i = 0; i < 3; i++) setTimeout(() => sfx('chirp'), i * 160); }
  }
}

import { moveEntity } from './physics.js';
function import_move(world, e, dt) { moveEntity(world, e, dt); }

const game = new Game();
window.skycraft = game;

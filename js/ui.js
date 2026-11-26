// HUD, hotbar, inventory, crafting, containers, touch + keyboard input.
import { BLOCKS, ITEMS, info, isItem, idOf, ITEM_BASE, TILE } from './blocks.js';
import { RECIPES } from './recipes.js';
import { sfx, unlockAudio } from './audio.js';
import { IS_TOUCH } from './settings.js';

const $ = id => document.getElementById(id);

// pixel icons for hearts / food drawn once
function iconURL(draw) { const c = document.createElement('canvas'); c.width = c.height = 9; const x = c.getContext('2d'); draw(x); return c.toDataURL(); }
const HEART = ['..XX.XX..', '.XRRXRRX.', 'XRWRRRRRX', 'XRRRRRRRX', 'XRRRRRRRX', '.XRRRRRX.', '..XRRRX..', '...XRX...', '....X....'];
function pix(x, rows, map) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (map[ch]) { x.fillStyle = map[ch]; x.fillRect(i, j, 1, 1); } })); }
const IC = {
  heartFull: iconURL(x => pix(x, HEART, { X: '#1a0000', R: '#d81e1e', W: '#ffb0b0' })),
  heartHalf: iconURL(x => { pix(x, HEART, { X: '#1a0000', R: '#3a1010', W: '#3a1010' }); x.save(); x.beginPath(); x.rect(0, 0, 4.5, 9); x.clip(); pix(x, HEART, { X: '#1a0000', R: '#d81e1e', W: '#ffb0b0' }); x.restore(); }),
  heartEmpty: iconURL(x => pix(x, HEART, { X: '#1a0000', R: '#3a1010', W: '#3a1010' })),
};
const FOOD = ['.....XX..', '....XWWX.', '...XWWX..', '..XMMX...', '.XMMMMX..', 'XMMMMMX..', 'XMMMMX...', '.XMMX....', '..XX.....'];
IC.foodFull = iconURL(x => pix(x, FOOD, { X: '#1a0a00', M: '#b8642a', W: '#f2ece0' }));
IC.foodHalf = iconURL(x => { pix(x, FOOD, { X: '#1a0a00', M: '#3a2010', W: '#3a2a20' }); x.save(); x.beginPath(); x.rect(4.5, 0, 5, 9); x.clip(); pix(x, FOOD, { X: '#1a0a00', M: '#b8642a', W: '#f2ece0' }); x.restore(); });
IC.foodEmpty = iconURL(x => pix(x, FOOD, { X: '#1a0a00', M: '#3a2010', W: '#3a2a20' }));
const BUB = ['..XXXXX..', '.XWWBBBX.', 'XWWBBBBBX', 'XWBBBBBBX', 'XBBBBBBBX', 'XBBBBBBBX', '.XBBBBBX.', '..XXXXX..', '.........'];
IC.bubble = iconURL(x => pix(x, BUB, { X: '#0a2a5a', W: '#ffffff', B: '#5aa8f0' }));

export class UI {
  constructor(game) {
    this.game = game;
    this.atlasURL = game.atlas.canvas.toDataURL(); this.itemURL = game.atlas.itemCanvas.toDataURL();
    this.cursor = null; this.container = null; this.containerPos = null;
    this.buildHotbar();
    this.hearts = $('hearts'); this.hunger = $('hunger');
    for (let i = 0; i < 10; i++) { const h = document.createElement('div'); h.className = 'icon'; this.hearts.appendChild(h); const f = document.createElement('div'); f.className = 'icon'; this.hunger.appendChild(f); }
    this.toastT = 0; this.nameT = 0;
  }
  // ---------- icons ----------
  iconStyle(id, size = 34) {
    const d = info(id);
    if (isItem(id)) {
      const i = d.icon, cols = this.game.atlas.cols, rows = Math.ceil(ITEMS.length / cols);
      return { cls: 'ico', css: `background-image:url(${this.itemURL});background-size:${cols * size}px ${rows * size}px;background-position:-${(i % cols) * size}px -${Math.floor(i / cols) * size}px;width:${size}px;height:${size}px;inset:auto;left:50%;top:50%;margin:-${size / 2}px 0 0 -${size / 2}px` };
    }
    const t = d.shape === 'cross' ? d.faces[0] : d.faces[1], cols = this.game.atlas.cols, rows = this.game.atlas.rows;
    return { cls: 'ico' + (d.shape === 'cross' ? '' : ' block'), css: `background-image:url(${this.atlasURL});background-size:${cols * size}px ${rows * size}px;background-position:-${(t % cols) * size}px -${Math.floor(t / cols) * size}px;width:${size}px;height:${size}px;inset:auto;left:50%;top:50%;margin:-${size / 2}px 0 0 -${size / 2}px` };
  }
  fillSlot(el, s, size) {
    el.innerHTML = '';
    if (!s) return;
    const st = this.iconStyle(s.id, size);
    const ic = document.createElement('div'); ic.className = st.cls; ic.style.cssText = st.css; el.appendChild(ic);
    if (s.n > 1) { const c = document.createElement('div'); c.className = 'cnt'; c.textContent = s.n; el.appendChild(c); }
    const d = info(s.id);
    if (d.dur && s.dur < d.dur) { const b = document.createElement('div'); b.className = 'dur'; const i = document.createElement('i'); i.style.width = (s.dur / d.dur * 100) + '%'; i.style.background = s.dur / d.dur < 0.3 ? '#f05a3a' : '#5ef05a'; b.appendChild(i); el.appendChild(b); }
  }
  // ---------- hotbar ----------
  buildHotbar() {
    const hb = $('hotbar'); hb.innerHTML = ''; this.hotSlots = [];
    for (let i = 0; i < 9; i++) {
      const s = document.createElement('div'); s.className = 'slot';
      const pick = (e) => { e.preventDefault(); e.stopPropagation(); this.game.player.sel = i; this.refreshHotbar(); this.showName(); };
      s.addEventListener('touchstart', pick, { passive: false }); s.addEventListener('mousedown', pick);
      hb.appendChild(s); this.hotSlots.push(s);
    }
  }
  refreshHotbar() {
    const p = this.game.player; if (!p) return;
    this.hotSlots.forEach((el, i) => { this.fillSlot(el, p.inv[i], 32); el.classList.toggle('sel', i === p.sel); });
    if (!$('inventory').classList.contains('hidden')) this.renderInventory();
    this.game.updateHand && this.game.updateHand();
  }
  showName() {
    const h = this.game.player.held(); const el = $('itemname');
    el.textContent = h ? info(h.id).label : ''; el.style.opacity = 1; this.nameT = 2;
  }
  refreshStats() {
    const p = this.game.player;
    [...this.hearts.children].forEach((h, i) => { const v = p.hp - i * 2; h.style.backgroundImage = `url(${v >= 2 ? IC.heartFull : v >= 1 ? IC.heartHalf : IC.heartEmpty})`; });
    const under = p.air < 10;
    [...this.hunger.children].forEach((f, i) => {
      if (under) { f.style.backgroundImage = i < Math.ceil(p.air) ? `url(${IC.bubble})` : 'none'; return; }
      const v = p.food - i * 2; f.style.backgroundImage = `url(${v >= 2 ? IC.foodFull : v >= 1 ? IC.foodHalf : IC.foodEmpty})`;
    });
    $('xpfill').style.width = (p.xp / p.xpNeed() * 100) + '%';
    $('xplevel').textContent = p.level > 0 ? p.level : '';
    // low health shake
    this.hearts.style.animation = p.hp <= 4 ? 'none' : '';
  }
  flashHurt() { const v = $('vignette'); v.style.opacity = 1; clearTimeout(this._vt); this._vt = setTimeout(() => v.style.opacity = this.game.player.hp <= 6 ? 0.4 : 0, 250); }
  toast(title, sub) { if (!this.game.settings.biomeToasts) return; const t = $('toast'); t.innerHTML = title + (sub ? `<small>${sub}</small>` : ''); t.style.opacity = 1; this.toastT = 3.5; }
  chat(msg) { const c = $('chat'); const d = document.createElement('div'); d.textContent = msg; c.appendChild(d); while (c.children.length > 6) c.removeChild(c.firstChild); setTimeout(() => d.remove(), 8200); }
  tick(dt) {
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) $('toast').style.opacity = 0; }
    if (this.nameT > 0) { this.nameT -= dt; if (this.nameT <= 0) $('itemname').style.opacity = 0; }
  }

  // ---------- inventory / crafting ----------
  openInventory(container = null, pos = null) {
    this.container = container; this.containerPos = pos;
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
    $('inventory').classList.remove('hidden');
    $('containerGrid').classList.toggle('hidden', !container); $('containerTitle').classList.toggle('hidden', !container);
    if (container) $('containerTitle').textContent = container.title || 'Chest';
    this.game.setPaused(true, 'inv');
    this.station = this.game.nearbyStations();
    $('stationLabel').textContent = [this.station.bench ? '+ bench' : '', this.station.furnace ? '+ furnace' : '', this.station.fire && !this.station.furnace ? '+ fire' : ''].filter(Boolean).join(' ');
    this.renderInventory(); sfx(container ? 'chest' : 'click');
  }
  closeInventory() {
    if (this.cursor) { this.game.player.give(this.cursor.id, this.cursor.n); this.cursor = null; }
    $('inventory').classList.add('hidden'); $('cursorItem').innerHTML = '';
    if (this.container) this.game.saveContainer(this.containerPos, this.container);
    this.container = null; this.game.setPaused(false, 'inv');
  }
  clickSlot(arr, i, right) {
    const s = arr[i], c = this.cursor;
    if (!c && s) { if (right && s.n > 1) { const k = Math.ceil(s.n / 2); this.cursor = { id: s.id, n: k, dur: s.dur }; s.n -= k; } else { this.cursor = s; arr[i] = null; } }
    else if (c && !s) { if (right) { arr[i] = { id: c.id, n: 1, dur: c.dur }; c.n--; if (!c.n) this.cursor = null; } else { arr[i] = c; this.cursor = null; } }
    else if (c && s) {
      const st = info(s.id).stack || 64;
      if (c.id === s.id && s.n < st && !info(s.id).dur) { const k = right ? 1 : Math.min(st - s.n, c.n); s.n += k; c.n -= k; if (!c.n) this.cursor = null; }
      else { arr[i] = c; this.cursor = s; }
    }
    sfx('click'); this.renderInventory(); this.refreshHotbar();
  }
  quickMove(arr, i) {
    // tap-friendly: move a stack between container and inventory, or between hotbar and backpack
    const s = arr[i]; if (!s) return;
    const p = this.game.player;
    if (this.container && arr === this.container.items) { arr[i] = null; const left = p.give(s.id, s.n); if (left) arr[i] = { id: s.id, n: left, dur: s.dur }; }
    else if (this.container) { arr[i] = null; const ci = this.container.items; for (let k = 0; k < ci.length && s.n; k++) { if (ci[k] && ci[k].id === s.id && ci[k].n < 64 && !info(s.id).dur) { const m = Math.min(64 - ci[k].n, s.n); ci[k].n += m; s.n -= m; } } for (let k = 0; k < ci.length && s.n; k++) if (!ci[k]) { ci[k] = s; s.n = 0; break; } if (s.n) arr[i] = s; }
    else { const range = i < 9 ? [9, 36] : [0, 9]; arr[i] = null; for (let k = range[0]; k < range[1]; k++) if (!arr[k]) { arr[k] = s; break; } if (!arr.includes(s)) arr[i] = s; }
    sfx('click'); this.renderInventory(); this.refreshHotbar();
  }
  renderInventory() {
    const p = this.game.player;
    const mk = (grid, arr, from, to) => {
      grid.innerHTML = '';
      for (let i = from; i < to; i++) {
        const el = document.createElement('div'); el.className = 'slot'; this.fillSlot(el, arr[i], 30);
        let lastTap = 0;
        el.onmousedown = (e) => { e.preventDefault(); if (e.shiftKey) this.quickMove(arr, i); else this.clickSlot(arr, i, e.button === 2); };
        el.oncontextmenu = e => e.preventDefault();
        el.ontouchstart = (e) => { e.preventDefault(); const now = performance.now(); if (now - lastTap < 300) { this.quickMove(arr, i); lastTap = 0; } else { this.clickSlot(arr, i, false); lastTap = now; } };
        grid.appendChild(el);
      }
    };
    mk($('invGrid'), p.inv, 9, 36); mk($('invHotbar'), p.inv, 0, 9);
    if (this.container) mk($('containerGrid'), this.container.items, 0, this.container.items.length);
    // cursor
    const cur = $('cursorItem'); this.fillSlot(cur, this.cursor, 30); cur.className = this.cursor ? 'slot' : '';
    this.renderRecipes();
  }
  renderRecipes() {
    const list = $('recipeList'), p = this.game.player; list.innerHTML = '';
    const items = RECIPES.map(r => ({ r, can: this.canCraft(r) }));
    items.sort((a, b) => (b.can - a.can));
    for (const { r, can } of items) {
      if (!can && !this.knows(r)) continue;
      const row = document.createElement('div'); row.className = 'recipe ' + (can ? 'can' : 'cant');
      const sl = document.createElement('div'); sl.className = 'slot'; this.fillSlot(sl, { id: idOf(r.out), n: r.n }, 26); row.appendChild(sl);
      const txt = document.createElement('div');
      txt.innerHTML = `<b>${info(idOf(r.out)).label}</b> ×${r.n}<div class="ing">${r.ins.map(([n, k]) => (k < 1 ? 'fuel' : k + '× ' + this.ingName(n))).join(', ')}${r.station ? ' · needs ' + (r.station === 'fire' ? 'campfire or furnace' : r.station) : ''}</div>`;
      row.appendChild(txt);
      row.onclick = () => { if (this.canCraft(r)) this.craft(r); };
      list.appendChild(row);
    }
  }
  ingName(n) { if (n === '*planks') return 'any planks'; if (n === '*log') return 'any log'; return info(idOf(n)).label; }
  matcher(n) { if (n === '*planks') return id => !isItem(id) && BLOCKS[id].name.endsWith('_planks'); if (n === '*log') return id => !isItem(id) && BLOCKS[id].name.endsWith('_log'); const want = idOf(n); return id => id === want; }
  knows(r) { const p = this.game.player; return r.ins.some(([n, k]) => k >= 1 && p.count(this.matcher(n)) > 0); }
  canCraft(r) {
    const p = this.game.player, st = this.station || {};
    if (r.station === 'bench' && !st.bench) return false;
    if (r.station === 'furnace' && !st.furnace) return false;
    if (r.station === 'fire' && !st.furnace && !st.fire) return false;
    for (const [n, k] of r.ins) {
      if (k < 1) { if (p.fuel < k && p.count(this.matcher('coal')) < 1 && p.count(id => !isItem(id) && /_log$|_planks$/.test(BLOCKS[id].name)) < 1) return false; continue; }
      if (p.count(this.matcher(n)) < k) return false;
    }
    return true;
  }
  craft(r) {
    const p = this.game.player;
    for (const [n, k] of r.ins) {
      if (k < 1) { if (p.fuel < k) { if (p.count(this.matcher('coal')) >= 1) { p.take(this.matcher('coal'), 1); p.fuel += 1; } else { p.take(id => !isItem(id) && /_log$|_planks$/.test(BLOCKS[id].name), 1); p.fuel += 0.5; } } p.fuel -= k; continue; }
      p.take(this.matcher(n), k);
    }
    const left = p.give(r.out, r.n);
    if (left) this.game.dropItem(r.out, left, p.pos.x, p.pos.y + 1, p.pos.z);
    sfx('craft'); this.renderInventory();
  }
}

// ---------- input ----------
export function setupInput(game) {
  const canvas = $('game'), p = () => game.player;
  const keys = {};
  let lastW = 0;
  const touchMode = () => game.settings.touchControls === 'On' || (game.settings.touchControls === 'Auto' && IS_TOUCH);
  game.touchMode = touchMode;
  document.addEventListener('keydown', e => {
    if (!game.playing) return;
    const k = e.code; const pl = p();
    if (k === 'Escape') { if (!$('inventory').classList.contains('hidden')) game.ui.closeInventory(); return; }
    if (k === 'KeyE') { if ($('inventory').classList.contains('hidden')) { if (!game.paused) { document.exitPointerLock && document.exitPointerLock(); game.ui.openInventory(); } } else game.ui.closeInventory(); return; }
    if (game.paused) return;
    if (keys[k]) return; keys[k] = true;
    if (k === 'KeyW') { const now = performance.now(); if (game.settings.sprintDoubleTap && now - lastW < 280) pl.input.sprint = true; lastW = now; pl.input.f = 1; }
    if (k === 'KeyS') pl.input.b = 1; if (k === 'KeyA') pl.input.l = 1; if (k === 'KeyD') pl.input.r = 1;
    if (k === 'Space') { pl.input.jump = true; e.preventDefault(); }
    if (k === 'ShiftLeft' || k === 'ShiftRight') pl.input.sneak = game.settings.toggleSneak ? !pl.input.sneak : true;
    if (k === 'ControlLeft') pl.input.sprint = true;
    if (k.startsWith('Digit')) { const n = +k.slice(5); if (n >= 1 && n <= 9) { pl.sel = n - 1; game.ui.refreshHotbar(); game.ui.showName(); } }
    if (k === 'F5' || k === 'KeyV') { pl.thirdPerson = !pl.thirdPerson; e.preventDefault(); }
    if (k === 'KeyQ') game.dropHeld();
    if (k === 'F3') { game.settings.showFps = !game.settings.showFps; e.preventDefault(); }
  });
  document.addEventListener('keyup', e => {
    const k = e.code; keys[k] = false; if (!game.player) return; const pl = p();
    if (k === 'KeyW') { pl.input.f = 0; pl.input.sprint = false; }
    if (k === 'KeyS') pl.input.b = 0; if (k === 'KeyA') pl.input.l = 0; if (k === 'KeyD') pl.input.r = 0;
    if (k === 'Space') pl.input.jump = false;
    if ((k === 'ShiftLeft' || k === 'ShiftRight') && !game.settings.toggleSneak) pl.input.sneak = false;
    if (k === 'ControlLeft') pl.input.sprint = false;
  });
  // mouse
  canvas.addEventListener('mousedown', e => {
    unlockAudio();
    if (!game.playing || game.paused || touchMode()) return;
    if (document.pointerLockElement !== canvas) { game.lockPointer(); return; }
    if (e.button === 0) p().input.attack = true;
    if (e.button === 2) p().tryUse(game.world);
  });
  document.addEventListener('mouseup', e => { if (e.button === 0 && game.player) p().input.attack = false; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('mousemove', e => {
    if (document.pointerLockElement !== canvas || !game.player) return;
    const s = 0.0022 * game.settings.sensitivity;
    p().yaw -= e.movementX * s; p().pitch -= e.movementY * s * (game.settings.invertY ? -1 : 1);
    p().pitch = Math.max(-1.55, Math.min(1.55, p().pitch));
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== canvas && game.playing && !game.paused && !touchMode() && !(game.player && game.player.dead) && $('inventory').classList.contains('hidden')) game.setPaused(true, 'menu');
  });
  document.addEventListener('wheel', e => { if (!game.playing || game.paused) return; const pl = p(); pl.sel = (pl.sel + (e.deltaY > 0 ? 1 : 8)) % 9; game.ui.refreshHotbar(); game.ui.showName(); }, { passive: true });

  // ---------- touch ----------
  const look = new Map();
  canvas.addEventListener('touchstart', e => {
    unlockAudio();
    if (!game.playing || game.paused) return;
    e.preventDefault();
    for (const t of e.changedTouches) look.set(t.identifier, { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, t0: performance.now(), moved: 0, breaking: false });
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    if (!game.playing || game.paused) return; e.preventDefault();
    for (const t of e.changedTouches) {
      const L = look.get(t.identifier); if (!L) continue;
      const dx = t.clientX - L.x, dy = t.clientY - L.y; L.x = t.clientX; L.y = t.clientY; L.moved += Math.abs(dx) + Math.abs(dy);
      const s = 0.0055 * game.settings.touchSensitivity;
      p().yaw -= dx * s; p().pitch -= dy * s * (game.settings.invertY ? -1 : 1); p().pitch = Math.max(-1.55, Math.min(1.55, p().pitch));
    }
  }, { passive: false });
  const endTouch = e => {
    for (const t of e.changedTouches) {
      const L = look.get(t.identifier); if (!L) continue; look.delete(t.identifier);
      if (L.breaking) { p().input.attack = false; continue; }
      if (L.moved < 14 && performance.now() - L.t0 < game.settings.holdToBreak) {
        // tap: attack a creature if aimed at one, otherwise use / place
        const tg = p().target(game.world);
        if (tg && tg.mob) p().attackMob(tg.mob); else p().tryUse(game.world);
      }
    }
  };
  canvas.addEventListener('touchend', endTouch); canvas.addEventListener('touchcancel', endTouch);
  game.touchHoldCheck = () => {
    for (const L of look.values()) if (!L.breaking && L.moved < 14 && performance.now() - L.t0 > game.settings.holdToBreak) { L.breaking = true; p().input.attack = true; }
  };
  // D-pad + buttons
  const bindHold = (el, down, up) => {
    const on = e => { e.preventDefault(); e.stopPropagation(); unlockAudio(); el.classList.add('active'); down(); };
    const off = e => { e.preventDefault(); e.stopPropagation(); el.classList.remove('active'); up && up(); };
    el.addEventListener('touchstart', on, { passive: false }); el.addEventListener('touchend', off, { passive: false }); el.addEventListener('touchcancel', off, { passive: false });
    el.addEventListener('mousedown', on); el.addEventListener('mouseup', off); el.addEventListener('mouseleave', e => { if (el.classList.contains('active')) off(e); });
  };
  document.querySelectorAll('#dpad .dp').forEach(b => {
    const k = b.dataset.k;
    if (k === 'sneak') { bindHold(b, () => { p().input.sneak = !p().input.sneak; b.classList.toggle('on', p().input.sneak); sfx('click'); }, null); return; }
    bindHold(b, () => { p().input[k] = 1; if (k === 'f' && game.settings.dpadSprint) p().input.sprint = true; }, () => { p().input[k] = 0; if (k === 'f') p().input.sprint = false; });
  });
  // sliding between D-pad arrows
  const dpad = $('dpad');
  dpad.addEventListener('touchmove', e => {
    e.preventDefault();
    const t = e.touches[0]; const el = document.elementFromPoint(t.clientX, t.clientY);
    for (const k of ['f', 'b', 'l', 'r']) p().input[k] = 0;
    document.querySelectorAll('#dpad .dp').forEach(b => { if (b.dataset.k !== 'sneak') b.classList.remove('active'); });
    if (el && el.dataset && el.dataset.k && el.dataset.k !== 'sneak') { p().input[el.dataset.k] = 1; el.classList.add('active'); }
  }, { passive: false });
  bindHold($('jumpBtn'), () => p().input.jump = true, () => p().input.jump = false);
  bindHold($('breakBtn'), () => p().input.attack = true, () => p().input.attack = false);
  bindHold($('placeBtn'), () => p().tryUse(game.world), null);
  bindHold($('invBtn'), () => { if ($('inventory').classList.contains('hidden')) game.ui.openInventory(); else game.ui.closeInventory(); }, null);
  bindHold($('pauseBtn'), () => game.setPaused(true, 'menu'), null);
  bindHold($('viewBtn'), () => p().thirdPerson = !p().thirdPerson, null);
  $('btnCloseInv').onclick = () => game.ui.closeInventory();
  document.addEventListener('mousemove', e => { const c = $('cursorItem'); c.style.left = (e.clientX - 22) + 'px'; c.style.top = (e.clientY - 22) + 'px'; });
  document.addEventListener('touchmove', e => { const c = $('cursorItem'); const t = e.touches[0]; if (t) { c.style.left = (t.clientX - 22) + 'px'; c.style.top = (t.clientY - 60) + 'px'; } }, { passive: true });
}

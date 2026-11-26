// Chunk storage, flood-fill lighting, greedy-free face meshing with smooth light + AO, chunk streaming.
import * as THREE from 'three';
import { BLOCKS, B, SHAPES } from './blocks.js';
import { Generator, CS, H, SEA } from './gen.js';

const M = 8;                 // padding for light / neighbors
const P = CS + 2 * M;        // padded width
const PP = P * P;
const NB = BLOCKS.length;

// lookup tables
const OPAQUE = new Uint8Array(256); const SOLID = new Uint8Array(256); const LIGHT = new Uint8Array(256);
const ATTEN = new Uint8Array(256); const KIND = new Uint8Array(256); // 0 air,1 cube,2 box,3 cross,4 liquid
const TRANSP = new Uint8Array(256);
for (const d of BLOCKS) {
  OPAQUE[d.id] = d.opaque && d.shape === 'cube' ? 1 : 0;
  SOLID[d.id] = d.solid ? 1 : 0;
  LIGHT[d.id] = d.light || 0;
  ATTEN[d.id] = d.liquid ? 2 : (d.cutout && d.shape === 'cube') ? 1 : (d.transparent ? 1 : 0);
  KIND[d.id] = d.id === 0 ? 0 : d.liquid ? 4 : d.shape === 'cross' ? 3 : d.shape === 'cube' ? 1 : 2;
  TRANSP[d.id] = d.liquid || d.transparent ? 1 : 0;
}
OPAQUE[255] = 1; SOLID[255] = 1;
export { OPAQUE, SOLID, KIND };

// face table: normal, corners (BL, BR, TR, TL)
const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], tex: 1, shade: 0.72 },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], tex: 1, shade: 0.72 },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], tex: 0, shade: 1.0 },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], tex: 2, shade: 0.5 },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], tex: 1, shade: 0.86, front: true },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], tex: 1, shade: 0.86 },
];
const AO_CURVE = [0.42, 0.62, 0.8, 1.0];
const LCURVE = new Float32Array(16); for (let i = 0; i < 16; i++) LCURVE[i] = i === 0 ? 0 : Math.pow(0.82, 15 - i);

export const chunkKey = (cx, cz) => cx + ',' + cz;

export class World {
  constructor(scene, atlas, settings, seed) {
    this.scene = scene; this.atlas = atlas; this.settings = settings;
    this.seed = seed;
    this.gen = new Generator(seed);
    this.gen.spawn = this.gen.findSpawn();
    this.chunks = new Map();
    this.edits = new Map();
    this.containers = new Map();
    this.dirty = new Set();
    this.genQueue = [];
    this.renderDist = settings.renderDistance;
    this.pad = new Uint8Array(PP * H);
    this.sky = new Uint8Array(PP * H);
    this.blk = new Uint8Array(PP * H);
    this.queue = new Int32Array(PP * H);
    this.group = new THREE.Group(); scene.add(this.group);
    this.makeMaterials();
  }

  makeMaterials() {
    const tex = new THREE.CanvasTexture(this.atlas.canvas);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace;
    this.texture = tex;
    this.uniforms = {
      uAtlas: { value: tex }, uDay: { value: 1 }, uSkyTint: { value: new THREE.Color(1, 1, 1) },
      uFogColor: { value: new THREE.Color(0.6, 0.75, 0.9) }, uFogNear: { value: 40 }, uFogFar: { value: 80 },
      uMin: { value: 0.03 }, uBright: { value: 1 }, uTime: { value: 0 }, uTorch: { value: new THREE.Color(1.0, 0.78, 0.5) },
    };
    const vs = `
      attribute vec3 lt; varying vec2 vUv; varying vec3 vLt; varying float vDist; varying float vY;
      uniform float uTime; attribute float wave;
      void main(){ vUv = uv; vLt = lt; vec3 p = position;
        if (wave > 0.5) { vec4 wp0 = modelMatrix * vec4(p,1.0); p.x += sin(uTime*1.6 + wp0.z*0.6 + wp0.y)*0.05*wave; p.z += cos(uTime*1.3 + wp0.x*0.6)*0.05*wave; }
        if (wave < -0.5) { vec4 wp1 = modelMatrix * vec4(p,1.0); p.y += sin(uTime*1.5 + wp1.x*0.8 + wp1.z*0.7)*0.04 - 0.04; }
        vec4 mv = modelViewMatrix * vec4(p,1.0); vDist = length(mv.xyz); gl_Position = projectionMatrix * mv; }`;
    const fs = (transparent) => `
      uniform sampler2D uAtlas; uniform float uDay; uniform vec3 uSkyTint; uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar;
      uniform float uMin; uniform float uBright; uniform vec3 uTorch; uniform float uTime;
      varying vec2 vUv; varying vec3 vLt; varying float vDist;
      void main(){ vec4 c = texture2D(uAtlas, vUv);
        ${transparent ? 'if (c.a < 0.02) discard;' : 'if (c.a < 0.5) discard;'}
        vec3 sky = vec3(vLt.x * uDay) * uSkyTint; vec3 bl = uTorch * vLt.y * (0.95 + 0.05*sin(uTime*7.0));
        vec3 l = max(sky, bl); l = max(l, vec3(uMin)); l = pow(l, vec3(1.0/uBright)) * vLt.z;
        vec3 col = c.rgb * l;
        float f = smoothstep(uFogNear, uFogFar, vDist);
        gl_FragColor = vec4(mix(col, uFogColor, f), ${transparent ? 'c.a * 0.85 + 0.1' : '1.0'});
        #include <colorspace_fragment>
      }`;
    this.matOpaque = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vs, fragmentShader: fs(false), side: THREE.FrontSide });
    this.matTrans = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vs, fragmentShader: fs(true), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  }

  // ---------- block access ----------
  getChunk(cx, cz) { return this.chunks.get(chunkKey(cx, cz)); }
  getBlock(x, y, z) {
    if (y < 0) return B.bedrock; if (y >= H) return 0;
    const cx = Math.floor(x / CS), cz = Math.floor(z / CS);
    const c = this.chunks.get(chunkKey(cx, cz));
    if (!c) return 255;
    return c.data[(x - cx * CS) + CS * ((z - cz * CS) + CS * y)];
  }
  setBlock(x, y, z, id) {
    if (y < 1 || y >= H) return false;
    const cx = Math.floor(x / CS), cz = Math.floor(z / CS);
    const k = chunkKey(cx, cz), c = this.chunks.get(k);
    if (!c) return false;
    const i = (x - cx * CS) + CS * ((z - cz * CS) + CS * y);
    const old = c.data[i];
    c.data[i] = id;
    let e = this.edits.get(k); if (!e) { e = new Map(); this.edits.set(k, e); }
    e.set(i, id);
    const lx = x - cx * CS, lz = z - cz * CS;
    const reach = (LIGHT[id] || LIGHT[old]) ? 15 : (OPAQUE[id] !== OPAQUE[old] ? 15 : 1);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (dx === -1 && lx >= reach) continue; if (dx === 1 && lx < CS - reach) continue;
      if (dz === -1 && lz >= reach) continue; if (dz === 1 && lz < CS - reach) continue;
      const n = this.chunks.get(chunkKey(cx + dx, cz + dz)); if (n) n.urgent = true, this.dirty.add(n);
    }
    c.urgent = true; this.dirty.add(c);
    return true;
  }
  columnTop(x, z) { for (let y = H - 1; y > 0; y--) { const b = this.getBlock(x, y, z); if (b !== 0 && b !== 255 && SOLID[b]) return y; } return 0; }

  // ---------- streaming ----------
  update(px, pz, budgetMs = 7) {
    const t0 = performance.now();
    const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS);
    const R = this.renderDist;
    // urgent remeshes first
    for (const c of this.dirty) { if (c.urgent && c.mesh !== undefined && this.hasNeighbors(c)) { this.mesh(c); this.dirty.delete(c); c.urgent = false; } }
    // generate missing chunks nearest first
    if (!this._order || this._order.R !== R) {
      const o = []; for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++) if (dx * dx + dz * dz <= (R + 1.5) * (R + 1.5)) o.push([dx, dz, dx * dx + dz * dz]);
      o.sort((a, b) => a[2] - b[2]); this._order = o; o.R = R;
    }
    for (const [dx, dz, d2] of this._order) {
      if (performance.now() - t0 > budgetMs) break;
      const cx = pcx + dx, cz = pcz + dz, k = chunkKey(cx, cz);
      let c = this.chunks.get(k);
      if (!c) { c = this.generate(cx, cz); continue; }
      if (d2 <= (R + 0.5) * (R + 0.5) && (c.mesh === null || this.dirty.has(c)) && this.hasNeighbors(c)) { this.mesh(c); this.dirty.delete(c); }
    }
    // unload far chunks
    if (Math.random() < 0.05) for (const [k, c] of this.chunks) {
      if (Math.abs(c.cx - pcx) > R + 3 || Math.abs(c.cz - pcz) > R + 3) { this.disposeMesh(c); this.chunks.delete(k); this.dirty.delete(c); }
    }
    // frustum-free visibility by distance
    for (const c of this.chunks.values()) if (c.mesh) { const v = Math.abs(c.cx - pcx) <= R && Math.abs(c.cz - pcz) <= R; c.mesh.visible = v; if (c.tmesh) c.tmesh.visible = v; }
  }
  hasNeighbors(c) { for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (!this.chunks.has(chunkKey(c.cx + dx, c.cz + dz))) return false; return true; }
  generate(cx, cz) {
    const data = this.gen.generate(cx, cz);
    const k = chunkKey(cx, cz);
    const e = this.edits.get(k); if (e) for (const [i, id] of e) data[i] = id;
    const c = { cx, cz, data, mesh: null, tmesh: null, urgent: false };
    this.chunks.set(k, c);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const n = this.chunks.get(chunkKey(cx + dx, cz + dz)); if (n && n !== c && n.mesh) this.dirty.add(n); }
    if (this.onChunkGenerated) this.onChunkGenerated(c);
    return c;
  }
  disposeMesh(c) {
    if (c.mesh) { this.group.remove(c.mesh); c.mesh.geometry.dispose(); }
    if (c.tmesh) { this.group.remove(c.tmesh); c.tmesh.geometry.dispose(); }
    c.mesh = null; c.tmesh = null;
  }
  // ensure chunks around a point exist synchronously (spawn)
  ensure(px, pz, r) { const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS); for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!this.chunks.has(chunkKey(pcx + dx, pcz + dz))) this.generate(pcx + dx, pcz + dz); }

  // ---------- meshing ----------
  buildPad(c) {
    const pad = this.pad;
    pad.fill(255);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const n = this.chunks.get(chunkKey(c.cx + dx, c.cz + dz)); if (!n) continue;
      const d = n.data;
      // overlap range in padded coords
      const px0 = Math.max(0, M + dx * CS), px1 = Math.min(P, M + dx * CS + CS);
      const pz0 = Math.max(0, M + dz * CS), pz1 = Math.min(P, M + dz * CS + CS);
      const sx0 = px0 - (M + dx * CS);
      for (let y = 0; y < H; y++) for (let pz = pz0; pz < pz1; pz++) {
        const sz = pz - (M + dz * CS);
        const src = sx0 + CS * (sz + CS * y), dst = px0 + P * (pz + P * y);
        pad.set(d.subarray(src, src + (px1 - px0)), dst);
      }
    }
  }
  computeLight() {
    const pad = this.pad, sky = this.sky, blk = this.blk, q = this.queue;
    sky.fill(0); blk.fill(0);
    const tops = new Int16Array(PP);
    let qh = 0, qt = 0;
    for (let z = 0; z < P; z++) for (let x = 0; x < P; x++) {
      let l = 15, y = H - 1;
      for (; y >= 0; y--) {
        const i = x + P * (z + P * y), b = pad[i];
        if (OPAQUE[b]) break;
        l -= ATTEN[b]; if (l <= 0) break;
        sky[i] = l;
      }
      tops[x + z * P] = y;
    }
    // seeds: sky cells next to shaded columns
    for (let z = 1; z < P - 1; z++) for (let x = 1; x < P - 1; x++) {
      const t = tops[x + z * P];
      const mt = Math.max(tops[x + 1 + z * P], tops[x - 1 + z * P], tops[x + (z + 1) * P], tops[x + (z - 1) * P]);
      for (let y = t + 1; y <= mt + 1 && y < H; y++) { const i = x + P * (z + P * y); if (sky[i] > 1) q[qt++] = i; }
    }
    this.flood(sky, q, qh, qt);
    // block light
    qt = 0;
    for (let i = 0; i < pad.length; i++) { const L = LIGHT[pad[i]]; if (L) { blk[i] = L; q[qt++] = i; } }
    if (qt) this.flood(blk, q, 0, qt);
  }
  flood(L, q, qh, qt) {
    const pad = this.pad, cap = q.length;
    while (qh !== qt) {
      const i = q[qh++]; if (qh === cap) qh = 0;
      const l = L[i]; if (l <= 1) continue;
      const x = i % P, z = ((i / P) | 0) % P, y = (i / PP) | 0;
      const nl = l - 1;
      // 6 neighbours
      if (x > 0) { const n = i - 1; if (!OPAQUE[pad[n]] && L[n] < nl - ATTEN[pad[n]]) { L[n] = nl - ATTEN[pad[n]]; q[qt++] = n; if (qt === cap) qt = 0; } }
      if (x < P - 1) { const n = i + 1; if (!OPAQUE[pad[n]] && L[n] < nl - ATTEN[pad[n]]) { L[n] = nl - ATTEN[pad[n]]; q[qt++] = n; if (qt === cap) qt = 0; } }
      if (z > 0) { const n = i - P; if (!OPAQUE[pad[n]] && L[n] < nl - ATTEN[pad[n]]) { L[n] = nl - ATTEN[pad[n]]; q[qt++] = n; if (qt === cap) qt = 0; } }
      if (z < P - 1) { const n = i + P; if (!OPAQUE[pad[n]] && L[n] < nl - ATTEN[pad[n]]) { L[n] = nl - ATTEN[pad[n]]; q[qt++] = n; if (qt === cap) qt = 0; } }
      if (y > 0) { const n = i - PP; if (!OPAQUE[pad[n]] && L[n] < nl - ATTEN[pad[n]]) { L[n] = nl - ATTEN[pad[n]]; q[qt++] = n; if (qt === cap) qt = 0; } }
      if (y < H - 1) { const n = i + PP; if (!OPAQUE[pad[n]] && L[n] < nl - ATTEN[pad[n]]) { L[n] = nl - ATTEN[pad[n]]; q[qt++] = n; if (qt === cap) qt = 0; } }
    }
  }

  mesh(c) {
    this.buildPad(c);
    this.computeLight();
    const pad = this.pad, sky = this.sky, blk = this.blk;
    const fancy = this.settings.fancyLeaves;
    const A = this.atlas, cols = A.cols, rows = A.rows;
    const tu = 1 / cols, tv = 1 / rows, eps = 0.0008;
    const O = { pos: [], uv: [], lt: [], wave: [], idx: [] }, T = { pos: [], uv: [], lt: [], wave: [], idx: [] };
    const tileUV = (t) => [(t % cols) * tu + eps, ((t / cols) | 0) * tv + eps, ((t % cols) + 1) * tu - eps, (((t / cols) | 0) + 1) * tv - eps];
    const at = (x, y, z) => (y < 0 ? B.bedrock : y >= H ? 0 : pad[x + P * (z + P * y)]);
    const L = (x, y, z) => { if (y >= H) return [1, 0]; if (y < 0) return [0, 0]; const i = x + P * (z + P * y); return [LCURVE[sky[i]], LCURVE[blk[i]]]; };
    const ymax = this.maxY(c);
    for (let y = 0; y <= ymax; y++) for (let z = M; z < M + CS; z++) for (let x = M; x < M + CS; x++) {
      const id = pad[x + P * (z + P * y)];
      if (id === 0 || id === 255) continue;
      const d = BLOCKS[id], kind = KIND[id];
      const lx = x - M, lz = z - M;
      if (kind === 1 || kind === 4) {
        const out = TRANSP[id] ? T : O;
        const isLeaf = d.cutout;
        for (let f = 0; f < 6; f++) {
          const F = FACES[f], nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
          const nb = at(nx, ny, nz);
          if (OPAQUE[nb]) continue;
          if (nb === id && (TRANSP[id] || (isLeaf && !fancy))) continue;
          if (kind === 4 && KIND[nb] === 4) continue;
          if (kind === 1 && TRANSP[id] && KIND[nb] === 4) { /* ice next to water: draw */ }
          let tile = d.faces[F.tex];
          if (F.front && d.frontTile >= 0) tile = d.frontTile;
          const [u0, v0, u1, v1] = tileUV(tile);
          const uvs = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
          const base = out.pos.length / 3;
          const aos = [];
          const topLow = kind === 4 && at(x, y + 1, z) !== id ? 0.875 : 1;
          for (let k = 0; k < 4; k++) {
            const cc = F.c[k];
            let py = cc[1]; if (py === 1) py = topLow;
            out.pos.push(lx + cc[0], y + py, lz + cc[2]);
            out.uv.push(uvs[k][0], uvs[k][1]);
            // smooth light + AO
            const ax = [0, 0, 0], bx = [0, 0, 0];
            if (F.n[0] !== 0) { ax[1] = cc[1] ? 1 : -1; bx[2] = cc[2] ? 1 : -1; }
            else if (F.n[1] !== 0) { ax[0] = cc[0] ? 1 : -1; bx[2] = cc[2] ? 1 : -1; }
            else { ax[0] = cc[0] ? 1 : -1; bx[1] = cc[1] ? 1 : -1; }
            const s1 = at(nx + ax[0], ny + ax[1], nz + ax[2]), s2 = at(nx + bx[0], ny + bx[1], nz + bx[2]), co = at(nx + ax[0] + bx[0], ny + ax[1] + bx[1], nz + ax[2] + bx[2]);
            const o1 = OPAQUE[s1], o2 = OPAQUE[s2], o3 = OPAQUE[co];
            const ao = (o1 && o2) ? 0 : 3 - (o1 + o2 + o3);
            let [sl, bl] = L(nx, ny, nz); let cnt = 1;
            if (!o1) { const l2 = L(nx + ax[0], ny + ax[1], nz + ax[2]); sl += l2[0]; bl += l2[1]; cnt++; }
            if (!o2) { const l2 = L(nx + bx[0], ny + bx[1], nz + bx[2]); sl += l2[0]; bl += l2[1]; cnt++; }
            if (!o3 && !(o1 && o2)) { const l2 = L(nx + ax[0] + bx[0], ny + ax[1] + bx[1], nz + ax[2] + bx[2]); sl += l2[0]; bl += l2[1]; cnt++; }
            aos.push(ao);
            out.lt.push(sl / cnt, bl / cnt, F.shade * (kind === 4 ? 1 : AO_CURVE[ao]));
            out.wave.push(kind === 4 && F.n[1] === 1 ? -1 : (isLeaf ? 0.6 : 0));
          }
          if (aos[0] + aos[2] < aos[1] + aos[3]) out.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
          else out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      } else if (kind === 3) {
        const [u0, v0, u1, v1] = tileUV(d.faces[0]);
        const [sl, bl] = L(x, y, z);
        const quads = [[[0.15, 0.15], [0.85, 0.85]], [[0.15, 0.85], [0.85, 0.15]]];
        const wave = d.name === 'tall_grass' || d.name === 'fern' || d.name === 'wheat' || d.name.startsWith('flower') || d.name === 'snow_grass' ? 1 : 0;
        for (const [a, b] of quads) for (const flip of [false, true]) {
          const base = O.pos.length / 3;
          const p = [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 1, b[1]], [a[0], 1, a[1]]];
          const uvq = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
          for (let k = 0; k < 4; k++) { O.pos.push(lx + p[k][0], y + p[k][1], lz + p[k][2]); O.uv.push(uvq[k][0], uvq[k][1]); O.lt.push(sl, bl, 0.9); O.wave.push(p[k][1] > 0 ? wave : 0); }
          if (flip) O.idx.push(base, base + 2, base + 1, base, base + 3, base + 2); else O.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      } else if (kind === 2) {
        const boxes = SHAPES[d.shape];
        const [sl0, bl0] = L(x, y, z);
        const emissive = LIGHT[id] ? 1 : 0;
        for (const bx of boxes) {
          for (let f = 0; f < 6; f++) {
            const F = FACES[f];
            // cull faces flush with opaque neighbours
            const flush = (F.n[0] === 1 && bx[3] >= 1) || (F.n[0] === -1 && bx[0] <= 0) || (F.n[1] === 1 && bx[4] >= 1) || (F.n[1] === -1 && bx[1] <= 0) || (F.n[2] === 1 && bx[5] >= 1) || (F.n[2] === -1 && bx[2] <= 0);
            let sl = sl0, bl = bl0;
            if (flush) { const nb = at(x + F.n[0], y + F.n[1], z + F.n[2]); if (OPAQUE[nb]) continue; const l2 = L(x + F.n[0], y + F.n[1], z + F.n[2]); sl = Math.max(sl, l2[0]); bl = Math.max(bl, l2[1]); }
            const [u0, v0, u1, v1] = tileUV(d.faces[F.tex]);
            const base = O.pos.length / 3;
            for (let k = 0; k < 4; k++) {
              const cc = F.c[k];
              const px = cc[0] ? bx[3] : bx[0], py = cc[1] ? bx[4] : bx[1], pz = cc[2] ? bx[5] : bx[2];
              O.pos.push(lx + px, y + py, lz + pz);
              // uv from the two in-plane axes
              let uu, vv;
              if (F.n[1] !== 0) { uu = px; vv = pz; } else if (F.n[0] !== 0) { uu = pz; vv = 1 - py; } else { uu = px; vv = 1 - py; }
              uu = Math.min(1, Math.max(0, uu)); vv = Math.min(1, Math.max(0, vv));
              O.uv.push(u0 + (u1 - u0) * uu, v0 + (v1 - v0) * vv);
              O.lt.push(sl, emissive ? 1 : bl, emissive ? 1.0 : F.shade);
              O.wave.push(0);
            }
            O.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
          }
        }
      }
    }
    this.disposeMesh(c);
    const mk = (D, mat) => {
      if (!D.idx.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(D.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(D.uv, 2));
      g.setAttribute('lt', new THREE.Float32BufferAttribute(D.lt, 3));
      g.setAttribute('wave', new THREE.Float32BufferAttribute(D.wave, 1));
      g.setIndex(D.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(D.idx, 1) : new THREE.Uint16BufferAttribute(D.idx, 1));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.position.set(c.cx * CS, 0, c.cz * CS);
      m.matrixAutoUpdate = false; m.updateMatrix();
      this.group.add(m);
      return m;
    };
    c.mesh = mk(O, this.matOpaque) || new THREE.Object3D();
    if (!c.mesh.isMesh) { c.mesh.matrixAutoUpdate = false; this.group.add(c.mesh); }
    c.tmesh = mk(T, this.matTrans);
    if (c.tmesh) c.tmesh.renderOrder = 1;
  }
  maxY(c) { const d = c.data; for (let y = H - 1; y > 0; y--) { const o = CS * CS * y; for (let i = 0; i < CS * CS; i++) if (d[o + i]) return Math.min(H - 1, y); } return 1; }

  // light level at a world point (0..1), used for mob tint + spawning
  lightAt(x, y, z, daylight) {
    const b = this.getBlock(Math.floor(x), Math.floor(y), Math.floor(z));
    // cheap estimate: open sky?
    let sky = 1; for (let yy = Math.floor(y) + 1; yy < Math.min(H, Math.floor(y) + 40); yy++) { const id = this.getBlock(Math.floor(x), yy, Math.floor(z)); if (OPAQUE[id]) { sky = 0.15; break; } }
    return sky * daylight;
  }

  serialize() { const o = {}; for (const [k, m] of this.edits) o[k] = [...m]; return o; }
  load(obj) { for (const k in obj) this.edits.set(k, new Map(obj[k])); }
}

export { CS, H, SEA };

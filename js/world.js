// SURGE Voxel World: Uint16 chunks (unlimited blocks), flood-fill lighting, smooth AO meshing, mystical shaders.
import * as THREE from 'three';
import { BLOCKS, B, SHAPES } from './blocks.js';
import { Generator, CS, H, SEA } from './gen.js';

export const UNLOADED = 65535;
const M = 8;
const P = CS + 2 * M;
const PP = P * P;
const TABLE_SIZE = Math.max(512, BLOCKS.length + 16);

// Lookup tables sized dynamically for Uint16 block IDs
const OPAQUE = new Uint8Array(TABLE_SIZE);
const SOLID = new Uint8Array(TABLE_SIZE);
const LIGHT = new Uint8Array(TABLE_SIZE);
const ATTEN = new Uint8Array(TABLE_SIZE);
const KIND = new Uint8Array(TABLE_SIZE); // 0 air, 1 cube, 2 box, 3 cross, 4 liquid
const TRANSP = new Uint8Array(TABLE_SIZE);
const MAGIC = new Uint8Array(TABLE_SIZE);

for (const d of BLOCKS) {
  OPAQUE[d.id] = d.opaque && d.shape === 'cube' ? 1 : 0;
  SOLID[d.id] = d.solid ? 1 : 0;
  LIGHT[d.id] = d.light || 0;
  ATTEN[d.id] = d.liquid ? 2 : (d.cutout && d.shape === 'cube') ? 1 : (d.transparent ? 1 : 0);
  KIND[d.id] = d.id === 0 ? 0 : d.liquid ? 4 : d.shape === 'cross' ? 3 : d.shape === 'cube' ? 1 : 2;
  TRANSP[d.id] = d.liquid || d.transparent ? 1 : 0;
  MAGIC[d.id] = d.magic ? 1 : 0;
}
export { OPAQUE, SOLID, KIND, LIGHT };

const isOpaque = (id) => id === UNLOADED ? 1 : (OPAQUE[id] || 0);
const isSolid = (id) => id === UNLOADED ? 1 : (SOLID[id] || 0);
const getAtten = (id) => id === UNLOADED ? 15 : (ATTEN[id] || 0);
const getLight = (id) => id === UNLOADED ? 0 : (LIGHT[id] || 0);

const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], tex: 1, shade: 0.74 },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], tex: 1, shade: 0.74 },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], tex: 0, shade: 1.0 },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], tex: 2, shade: 0.52 },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], tex: 1, shade: 0.87, front: true },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], tex: 1, shade: 0.87 },
];
const AO_CURVE = [0.44, 0.64, 0.82, 1.0];
const LCURVE = new Float32Array(16);
for (let i = 0; i < 16; i++) LCURVE[i] = i === 0 ? 0 : Math.pow(0.82, 15 - i);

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
    this.renderDist = settings.renderDistance;
    this.pad = new Uint16Array(PP * H);
    this.sky = new Uint8Array(PP * H);
    this.blk = new Uint8Array(PP * H);
    this.queue = new Int32Array(PP * H);
    this.group = new THREE.Group();
    scene.add(this.group);
    this.makeMaterials();
  }

  makeMaterials() {
    const tex = new THREE.CanvasTexture(this.atlas.canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texture = tex;

    this.uniforms = {
      uAtlas: { value: tex },
      uDay: { value: 1 },
      uSkyTint: { value: new THREE.Color(1, 1, 1) },
      uFogColor: { value: new THREE.Color(0.6, 0.75, 0.9) },
      uFogNear: { value: 40 },
      uFogFar: { value: 85 },
      uMin: { value: 0.035 },
      uBright: { value: 1.15 },
      uTime: { value: 0 },
      uTorch: { value: new THREE.Color(1.0, 0.8, 0.54) },
      uMagicGlow: { value: new THREE.Color(0.55, 0.92, 1.0) },
      uLeafWave: { value: 1.0 },
      uWaterWave: { value: 1.0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.85, 0.25).normalize() },
      uDynPos: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0)) },
      uDynCol: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0)) },
    };

    const vs = `
      attribute vec3 lt;
      attribute float wave;
      attribute vec3 tint;
      attribute vec3 norm;
      varying vec2 vUv;
      varying vec3 vLt;
      varying vec3 vTint;
      varying vec3 vNorm;
      varying float vDist;
      varying float vWave;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform float uLeafWave;
      uniform float uWaterWave;
      void main() {
        vUv = uv;
        vLt = lt;
        vTint = tint;
        vNorm = norm;
        vWave = wave;
        vec3 p = position;
        vec4 wp0 = modelMatrix * vec4(p, 1.0);
        if (wave > 0.5 && wave < 1.5 && uLeafWave > 0.5) {
          p.x += sin(uTime * 1.7 + wp0.z * 0.65 + wp0.y * 0.8) * 0.048 * wave;
          p.z += cos(uTime * 1.4 + wp0.x * 0.65) * 0.048 * wave;
        }
        if (wave < -0.5 && uWaterWave > 0.5) {
          p.y += (sin(uTime * 1.8 + wp0.x * 0.75 + wp0.z * 0.65) * 0.045 + cos(uTime * 1.2 + wp0.z * 1.1) * 0.025) - 0.04;
        }
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vDist = length(mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `;

    const fs = (transparent) => `
      uniform sampler2D uAtlas;
      uniform float uDay;
      uniform vec3 uSkyTint;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uMin;
      uniform float uBright;
      uniform vec3 uTorch;
      uniform vec3 uMagicGlow;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec4 uDynPos[8];
      uniform vec3 uDynCol[8];
      varying vec2 vUv;
      varying vec3 vLt;
      varying vec3 vTint;
      varying vec3 vNorm;
      varying float vDist;
      varying float vWave;
      varying vec3 vWorldPos;
      void main() {
        vec4 c = texture2D(uAtlas, vUv);
        ${transparent ? 'if (c.a < 0.02) discard;' : 'if (c.a < 0.5) discard;'}
        c.rgb *= vTint;

        // SURGE 4.0 Directional Sun/Shadow Contrast + Drifting Cloud Ground Shadows (NaN-safe across all GPUs)
        float ndl = dot(normalize(vNorm + vec3(0.0, 0.0001, 0.0)), normalize(uSunDir + vec3(0.0, 0.0001, 0.0)));
        float sunFace = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);
        float cloudShadow = 1.0 - 0.14 * smoothstep(0.32, 0.72, sin(vWorldPos.x * 0.045 + uTime * 0.09) * cos(vWorldPos.z * 0.045 - uTime * 0.06)) * vLt.x * uDay;
        vec3 sunWarmth = mix(vec3(0.82, 0.88, 1.05), vec3(1.12, 1.07, 0.95), sunFace);
        vec3 sky = vec3(vLt.x * uDay * cloudShadow) * uSkyTint * mix(vec3(1.0), sunWarmth, vLt.x * uDay * 0.88);
        float flicker = 0.94 + 0.06 * sin(uTime * 6.5 + vWorldPos.x * 0.4 + vWorldPos.z * 0.4);
        vec3 bl = uTorch * vLt.y * flicker;
        vec3 dyn = vec3(0.0);
        for (int i = 0; i < 8; i++) {
          float rad = uDynPos[i].w;
          if (rad > 0.1) {
            float d = length(vWorldPos - uDynPos[i].xyz);
            if (d < rad) {
              float att = 1.0 - (d / rad);
              dyn += uDynCol[i] * (att * att * 1.18);
            }
          }
        }
        vec3 l = max(max(sky, bl), dyn) + dyn * 0.25;
        l = max(l, vec3(uMin));
        l = pow(l, vec3(1.0 / max(0.35, uBright))) * vLt.z;

        vec3 col = clamp(c.rgb * l, vec3(0.0), vec3(2.4));

        // Mystical emissive pulse for crystals, runes, glowshrooms, spell altars
        if (vWave > 1.5) {
          float pulse = 0.82 + 0.18 * sin(uTime * 2.8 + vWorldPos.x * 0.7 + vWorldPos.z * 0.7);
          col = max(col, c.rgb * (0.85 * pulse)) + c.rgb * uMagicGlow * 0.18 * pulse;
        }

        // Shimmering water surface reflections & animated caustics
        ${transparent ? `
        if (vWave < -0.5) {
          float w1 = sin(vWorldPos.x * 1.45 + uTime * 2.1) * cos(vWorldPos.z * 1.35 - uTime * 1.7);
          float w2 = sin((vWorldPos.x - vWorldPos.z) * 2.2 - uTime * 1.6);
          float shimmer = pow(max(0.0, w1), 3.0) + pow(max(0.0, w2), 5.0) * 0.45;
          vec3 refl = mix(uMagicGlow * 0.45, vec3(0.55, 0.78, 1.0), uDay);
          col += refl * shimmer * (0.28 + 0.42 * uDay);
        }
        ` : ''}

        float f = smoothstep(uFogNear, uFogFar, vDist);
        gl_FragColor = vec4(mix(col, uFogColor, f), ${transparent ? 'c.a * 0.8 + 0.14' : '1.0'});
        #include <colorspace_fragment>
      }
    `;

    this.matOpaque = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vs, fragmentShader: fs(false), side: THREE.FrontSide });
    this.matTrans = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vs, fragmentShader: fs(true), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  }

  getChunk(cx, cz) { return this.chunks.get(chunkKey(cx, cz)); }
  getBlock(x, y, z) {
    if (y < 0) return B.bedrock;
    if (y >= H) return 0;
    const cx = Math.floor(x / CS), cz = Math.floor(z / CS);
    const c = this.chunks.get(chunkKey(cx, cz));
    if (!c) return UNLOADED;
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
    const reach = (getLight(id) || getLight(old)) ? 15 : (isOpaque(id) !== isOpaque(old) ? 15 : 1);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (dx === -1 && lx >= reach) continue; if (dx === 1 && lx < CS - reach) continue;
      if (dz === -1 && lz >= reach) continue; if (dz === 1 && lz < CS - reach) continue;
      const n = this.chunks.get(chunkKey(cx + dx, cz + dz));
      if (n) { n.urgent = true; this.dirty.add(n); }
    }
    c.urgent = true; this.dirty.add(c);
    return true;
  }
  columnTop(x, z) {
    for (let y = H - 1; y > 0; y--) {
      const b = this.getBlock(x, y, z);
      if (b !== 0 && b !== UNLOADED && isSolid(b)) return y;
    }
    return 0;
  }

  update(px, pz, budgetMs = 7) {
    const t0 = performance.now();
    const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS);
    const R = this.renderDist;
    for (const c of this.dirty) {
      if (c.urgent && c.mesh !== undefined && this.hasNeighbors(c)) {
        this.mesh(c); this.dirty.delete(c); c.urgent = false;
      }
    }
    if (!this._order || this._order.R !== R) {
      const o = [];
      for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++)
        if (dx * dx + dz * dz <= (R + 1.5) * (R + 1.5)) o.push([dx, dz, dx * dx + dz * dz]);
      o.sort((a, b) => a[2] - b[2]); this._order = o; o.R = R;
    }
    for (const [dx, dz, d2] of this._order) {
      if (performance.now() - t0 > budgetMs) break;
      const cx = pcx + dx, cz = pcz + dz, k = chunkKey(cx, cz);
      let c = this.chunks.get(k);
      if (!c) { c = this.generate(cx, cz); continue; }
      if (d2 <= (R + 0.5) * (R + 0.5) && (c.mesh === null || this.dirty.has(c)) && this.hasNeighbors(c)) {
        this.mesh(c); this.dirty.delete(c);
      }
    }
    if (Math.random() < 0.05) {
      for (const [k, c] of this.chunks) {
        if (Math.abs(c.cx - pcx) > R + 3 || Math.abs(c.cz - pcz) > R + 3) {
          this.disposeMesh(c); this.chunks.delete(k); this.dirty.delete(c);
        }
      }
    }
    for (const c of this.chunks.values()) {
      if (c.mesh) {
        const v = Math.abs(c.cx - pcx) <= R && Math.abs(c.cz - pcz) <= R;
        c.mesh.visible = v;
        if (c.tmesh) c.tmesh.visible = v;
      }
    }
  }

  hasNeighbors(c) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
      if (!this.chunks.has(chunkKey(c.cx + dx, c.cz + dz))) return false;
    return true;
  }

  generate(cx, cz) {
    const data = this.gen.generate(cx, cz);
    const k = chunkKey(cx, cz);
    const e = this.edits.get(k);
    if (e) for (const [i, id] of e) data[i] = id;
    const c = { cx, cz, data, mesh: null, tmesh: null, urgent: false };
    this.chunks.set(k, c);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const n = this.chunks.get(chunkKey(cx + dx, cz + dz));
      if (n && n !== c && n.mesh) this.dirty.add(n);
    }
    if (this.onChunkGenerated) this.onChunkGenerated(c);
    return c;
  }

  disposeMesh(c) {
    if (c.mesh) { this.group.remove(c.mesh); if (c.mesh.geometry) c.mesh.geometry.dispose(); }
    if (c.tmesh) { this.group.remove(c.tmesh); if (c.tmesh.geometry) c.tmesh.geometry.dispose(); }
    c.mesh = null; c.tmesh = null;
  }

  ensure(px, pz, r) {
    const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS);
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++)
      if (!this.chunks.has(chunkKey(pcx + dx, pcz + dz))) this.generate(pcx + dx, pcz + dz);
  }

  buildPad(c) {
    const pad = this.pad;
    pad.fill(UNLOADED);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const n = this.chunks.get(chunkKey(c.cx + dx, c.cz + dz)); if (!n) continue;
      const d = n.data;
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
        if (isOpaque(b)) break;
        l -= getAtten(b); if (l <= 0) break;
        sky[i] = l;
      }
      tops[x + z * P] = y;
    }
    for (let z = 1; z < P - 1; z++) for (let x = 1; x < P - 1; x++) {
      const t = tops[x + z * P];
      const mt = Math.max(tops[x + 1 + z * P], tops[x - 1 + z * P], tops[x + (z + 1) * P], tops[x + (z - 1) * P]);
      for (let y = t + 1; y <= mt + 1 && y < H; y++) {
        const i = x + P * (z + P * y);
        if (sky[i] > 1) q[qt++] = i;
      }
    }
    this.flood(sky, q, qh, qt);
    qt = 0;
    for (let i = 0; i < pad.length; i++) {
      const L = getLight(pad[i]);
      if (L) { blk[i] = L; q[qt++] = i; }
    }
    if (qt) this.flood(blk, q, 0, qt);
  }

  flood(L, q, qh, qt) {
    const pad = this.pad, cap = q.length;
    while (qh !== qt) {
      const i = q[qh++]; if (qh === cap) qh = 0;
      const l = L[i]; if (l <= 1) continue;
      const x = i % P, z = ((i / P) | 0) % P, y = (i / PP) | 0;
      const nl = l - 1;
      if (x > 0) { const n = i - 1; if (!isOpaque(pad[n])) { const v = nl - getAtten(pad[n]); if (L[n] < v) { L[n] = v; q[qt++] = n; if (qt === cap) qt = 0; } } }
      if (x < P - 1) { const n = i + 1; if (!isOpaque(pad[n])) { const v = nl - getAtten(pad[n]); if (L[n] < v) { L[n] = v; q[qt++] = n; if (qt === cap) qt = 0; } } }
      if (z > 0) { const n = i - P; if (!isOpaque(pad[n])) { const v = nl - getAtten(pad[n]); if (L[n] < v) { L[n] = v; q[qt++] = n; if (qt === cap) qt = 0; } } }
      if (z < P - 1) { const n = i + P; if (!isOpaque(pad[n])) { const v = nl - getAtten(pad[n]); if (L[n] < v) { L[n] = v; q[qt++] = n; if (qt === cap) qt = 0; } } }
      if (y > 0) { const n = i - PP; if (!isOpaque(pad[n])) { const v = nl - getAtten(pad[n]); if (L[n] < v) { L[n] = v; q[qt++] = n; if (qt === cap) qt = 0; } } }
      if (y < H - 1) { const n = i + PP; if (!isOpaque(pad[n])) { const v = nl - getAtten(pad[n]); if (L[n] < v) { L[n] = v; q[qt++] = n; if (qt === cap) qt = 0; } } }
    }
  }

  mesh(c) {
    this.buildPad(c);
    this.computeLight();
    const pad = this.pad, sky = this.sky, blk = this.blk;
    const fancy = this.settings.fancyLeaves;
    const A = this.atlas, cols = A.cols, rows = A.rows;
    const tu = 1 / cols, tv = 1 / rows, eps = 0.0008;
    const O = { pos: [], uv: [], lt: [], tint: [], norm: [], wave: [], idx: [] };
    const T = { pos: [], uv: [], lt: [], tint: [], norm: [], wave: [], idx: [] };
    const tileUV = (t) => [(t % cols) * tu + eps, ((t / cols) | 0) * tv + eps, ((t % cols) + 1) * tu - eps, (((t / cols) | 0) + 1) * tv - eps];
    const at = (x, y, z) => (y < 0 ? B.bedrock : y >= H ? 0 : pad[x + P * (z + P * y)]);
    const L = (x, y, z) => { if (y >= H) return [1, 0]; if (y < 0) return [0, 0]; const i = x + P * (z + P * y); return [LCURVE[sky[i]], LCURVE[blk[i]]]; };
    const ymax = this.maxY(c);

    for (let y = 0; y <= ymax; y++) for (let z = M; z < M + CS; z++) for (let x = M; x < M + CS; x++) {
      const id = pad[x + P * (z + P * y)];
      if (id === 0 || id === UNLOADED || !BLOCKS[id]) continue;
      const d = BLOCKS[id], kind = KIND[id];
      const lx = x - M, lz = z - M;
      const isMagic = MAGIC[id];
      const tr = d.tintRGB ? d.tintRGB[0] : 1, tg = d.tintRGB ? d.tintRGB[1] : 1, tb = d.tintRGB ? d.tintRGB[2] : 1;

      if (kind === 1 || kind === 4) {
        const out = TRANSP[id] ? T : O;
        const isLeaf = d.cutout;
        for (let f = 0; f < 6; f++) {
          const F = FACES[f], nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
          const nb = at(nx, ny, nz);
          if (isOpaque(nb)) continue;
          if (nb === id && (TRANSP[id] || (isLeaf && !fancy))) continue;
          if (kind === 4 && KIND[nb] === 4) continue;
          let tile = d.faces[F.tex];
          if (F.front && d.frontTile >= 0) tile = d.frontTile;
          const [u0, v0, u1, v1] = tileUV(tile);
          const uvs = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
          const base = out.pos.length / 3;
          const aos = [];
          const topLow = kind === 4 && at(x, y + 1, z) !== id ? 0.875 : 1;
          const waveTag = kind === 4 && F.n[1] === 1 ? -1 : (isMagic ? 2.0 : (isLeaf ? 0.65 : 0));
          for (let k = 0; k < 4; k++) {
            const cc = F.c[k];
            let py = cc[1]; if (py === 1) py = topLow;
            out.pos.push(lx + cc[0], y + py, lz + cc[2]);
            out.uv.push(uvs[k][0], uvs[k][1]);
            const ax = [0, 0, 0], bx = [0, 0, 0];
            if (F.n[0] !== 0) { ax[1] = cc[1] ? 1 : -1; bx[2] = cc[2] ? 1 : -1; }
            else if (F.n[1] !== 0) { ax[0] = cc[0] ? 1 : -1; bx[2] = cc[2] ? 1 : -1; }
            else { ax[0] = cc[0] ? 1 : -1; bx[1] = cc[1] ? 1 : -1; }
            const s1 = at(nx + ax[0], ny + ax[1], nz + ax[2]);
            const s2 = at(nx + bx[0], ny + bx[1], nz + bx[2]);
            const co = at(nx + ax[0] + bx[0], ny + ax[1] + bx[1], nz + ax[2] + bx[2]);
            const o1 = isOpaque(s1), o2 = isOpaque(s2), o3 = isOpaque(co);
            const ao = (o1 && o2) ? 0 : 3 - (o1 + o2 + o3);
            let [sl, bl] = L(nx, ny, nz); let cnt = 1;
            if (!o1) { const l2 = L(nx + ax[0], ny + ax[1], nz + ax[2]); sl += l2[0]; bl += l2[1]; cnt++; }
            if (!o2) { const l2 = L(nx + bx[0], ny + bx[1], nz + bx[2]); sl += l2[0]; bl += l2[1]; cnt++; }
            if (!o3 && !(o1 && o2)) { const l2 = L(nx + ax[0] + bx[0], ny + ax[1] + bx[1], nz + ax[2] + bx[2]); sl += l2[0]; bl += l2[1]; cnt++; }
            aos.push(ao);
            out.lt.push(sl / cnt, Math.max(bl / cnt, isMagic ? 0.85 : 0), F.shade * (kind === 4 ? 1 : AO_CURVE[ao]));
            out.tint.push(tr, tg, tb);
            out.norm.push(F.n[0], F.n[1], F.n[2]);
            out.wave.push(waveTag);
          }
          if (aos[0] + aos[2] < aos[1] + aos[3]) out.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
          else out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      } else if (kind === 3) {
        const [u0, v0, u1, v1] = tileUV(d.faces[0]);
        const [sl, bl] = L(x, y, z);
        const quads = [[[0.15, 0.15], [0.85, 0.85]], [[0.15, 0.85], [0.85, 0.15]]];
        const plantWave = d.name === 'tall_grass' || d.name === 'fern' || d.name === 'wheat' || d.name.startsWith('flower') || d.name === 'snow_grass' || d.name === 'moonflower' ? 1 : 0;
        for (const [a, b] of quads) for (const flip of [false, true]) {
          const base = O.pos.length / 3;
          const p = [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 1, b[1]], [a[0], 1, a[1]]];
          const uvq = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
          for (let k = 0; k < 4; k++) {
            O.pos.push(lx + p[k][0], y + p[k][1], lz + p[k][2]);
            O.uv.push(uvq[k][0], uvq[k][1]);
            O.lt.push(sl, Math.max(bl, isMagic ? 0.9 : 0), 0.92);
            O.tint.push(tr, tg, tb);
            O.norm.push(0, 1, 0);
            O.wave.push(isMagic ? 2.0 : (p[k][1] > 0 ? plantWave : 0));
          }
          if (flip) O.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
          else O.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      } else if (kind === 2) {
        const boxes = SHAPES[d.shape];
        if (!Array.isArray(boxes)) continue;
        const [sl0, bl0] = L(x, y, z);
        const emissive = getLight(id) ? 1 : 0;
        for (const bx of boxes) {
          for (let f = 0; f < 6; f++) {
            const F = FACES[f];
            const flush = (F.n[0] === 1 && bx[3] >= 1) || (F.n[0] === -1 && bx[0] <= 0) || (F.n[1] === 1 && bx[4] >= 1) || (F.n[1] === -1 && bx[1] <= 0) || (F.n[2] === 1 && bx[5] >= 1) || (F.n[2] === -1 && bx[2] <= 0);
            let sl = sl0, bl = bl0;
            if (flush) {
              const nb = at(x + F.n[0], y + F.n[1], z + F.n[2]);
              if (isOpaque(nb)) continue;
              const l2 = L(x + F.n[0], y + F.n[1], z + F.n[2]);
              sl = Math.max(sl, l2[0]); bl = Math.max(bl, l2[1]);
            }
            let tile = d.faces[F.tex];
            if (F.front && d.frontTile >= 0) tile = d.frontTile;
            const [u0, v0, u1, v1] = tileUV(tile);
            const base = O.pos.length / 3;
            for (let k = 0; k < 4; k++) {
              const cc = F.c[k];
              const px = cc[0] ? bx[3] : bx[0], py = cc[1] ? bx[4] : bx[1], pz = cc[2] ? bx[5] : bx[2];
              O.pos.push(lx + px, y + py, lz + pz);
              let uu, vv;
              if (F.n[1] !== 0) { uu = px; vv = pz; }
              else if (F.n[0] !== 0) { uu = pz; vv = 1 - py; }
              else { uu = px; vv = 1 - py; }
              uu = Math.min(1, Math.max(0, uu)); vv = Math.min(1, Math.max(0, vv));
              O.uv.push(u0 + (u1 - u0) * uu, v0 + (v1 - v0) * vv);
              O.lt.push(sl, emissive ? 1 : bl, emissive ? 1.0 : F.shade);
              O.tint.push(tr, tg, tb);
              O.norm.push(F.n[0], F.n[1], F.n[2]);
              O.wave.push(isMagic ? 2.0 : 0);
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
      g.setAttribute('tint', new THREE.Float32BufferAttribute(D.tint, 3));
      g.setAttribute('norm', new THREE.Float32BufferAttribute(D.norm, 3));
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

  maxY(c) {
    const d = c.data;
    for (let y = H - 1; y > 0; y--) {
      const o = CS * CS * y;
      for (let i = 0; i < CS * CS; i++) if (d[o + i]) return Math.min(H - 1, y);
    }
    return 1;
  }

  lightAt(x, y, z, daylight) {
    let sky = 1;
    for (let yy = Math.floor(y) + 1; yy < Math.min(H, Math.floor(y) + 40); yy++) {
      const id = this.getBlock(Math.floor(x), yy, Math.floor(z));
      if (isOpaque(id)) { sky = 0.18; break; }
    }
    return sky * daylight;
  }

  serialize() { const o = {}; for (const [k, m] of this.edits) o[k] = [...m]; return o; }
  load(obj) { for (const k in obj) this.edits.set(k, new Map(obj[k])); }
}

export { CS, H, SEA };

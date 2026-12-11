// SURGE Mystical Atmosphere: 3D gradient sky dome, animated aurora borealis, sun/moon, layered clouds, biome particles.
import * as THREE from 'three';
import { mulberry32 } from '../noise.js';
import { BIOME, SEA } from '../gen.js';
import { B } from '../blocks.js';

const MOTE_COUNT = 180;

export class SurgeAtmosphere {
  constructor(scene, dailyTheme) {
    this.scene = scene;
    this.theme = dailyTheme || {
      auroraA: '#3cf2c8',
      auroraB: '#9e62ff',
      moteColor: '#ffe07a',
    };
    this.skyColor = new THREE.Color(0x6da6e2);
    this.fogColor = new THREE.Color(0x8fbce8);
    this.caveF = 1;
    this.daylight = 1;

    this.group = new THREE.Group();
    scene.add(this.group);

    this.buildSkyDome();
    this.buildCelestials();
    this.buildClouds();
    this.buildAmbientMotes();
  }

  buildSkyDome() {
    const geo = new THREE.SphereGeometry(460, 28, 18);
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x28569e) },
      uMidColor: { value: new THREE.Color(0x6da8e2) },
      uHorizonColor: { value: new THREE.Color(0xc8dcf2) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.2).normalize() },
      uSunColor: { value: new THREE.Color(0xffe6a8) },
      uAuroraA: { value: new THREE.Color(this.theme.auroraA) },
      uAuroraB: { value: new THREE.Color(this.theme.auroraB) },
      uAuroraStrength: { value: 0.3 },
      uTime: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uAuroraA;
        uniform vec3 uAuroraB;
        uniform float uAuroraStrength;
        uniform float uTime;
        varying vec3 vDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.36, h));
          col = mix(col, uTopColor, smoothstep(0.28, 0.92, h));

          // Sun corona & golden atmospheric scatter
          float sunDot = max(0.0, dot(d, normalize(uSunDir)));
          float halo = pow(sunDot, 10.0) * 0.32 + pow(sunDot, 80.0) * 0.45;
          col += uSunColor * halo * smoothstep(-0.15, 0.25, uSunDir.y);

          // Mystical Aurora Borealis curtains in upper sky
          if (uAuroraStrength > 0.01 && d.y > 0.05) {
            vec2 uv = d.xz / (d.y + 0.35);
            float wave1 = sin(uv.x * 2.1 + uTime * 0.16 + sin(uv.y * 1.4 - uTime * 0.11));
            float ribbon1 = exp(-abs(uv.y * 0.85 - wave1 * 0.55) * 3.4);
            float curtain = vnoise(vec2(uv.x * 3.8 + uTime * 0.08, uv.y * 1.6 - uTime * 0.14));
            float wave2 = cos(uv.x * 1.6 - uTime * 0.12 + uv.y * 0.8);
            float ribbon2 = exp(-abs(uv.y * 0.65 + 0.5 - wave2 * 0.48) * 3.8);
            float band = smoothstep(0.06, 0.28, d.y) * smoothstep(0.95, 0.42, d.y);
            float a1 = ribbon1 * (0.45 + 0.55 * curtain) * band;
            float a2 = ribbon2 * (0.35 + 0.65 * (1.0 - curtain)) * band;
            vec3 aurora = uAuroraA * a1 + uAuroraB * a2;
            col += aurora * uAuroraStrength * 0.85;
          }

          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
    });
    this.skyDome = new THREE.Mesh(geo, mat);
    this.skyDome.renderOrder = -3;
    this.group.add(this.skyDome);
  }

  buildCelestials() {
    const disc = (inner, mid, size) => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
      g.addColorStop(0, inner);
      g.addColorStop(0.28, mid);
      g.addColorStop(0.55, mid.replace(/[\d.]+\)$/, '0.35)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending });
      const s = new THREE.Sprite(m);
      s.scale.set(size, size, 1);
      s.renderOrder = -2;
      return s;
    };

    this.sun = disc('rgba(255,252,226,1)', 'rgba(255,222,135,1)', 96);
    this.moon = disc('rgba(235,244,255,1)', 'rgba(175,205,255,1)', 60);
    this.group.add(this.sun);
    this.group.add(this.moon);

    // Multi-tinted mystical starfield
    const sg = new THREE.BufferGeometry();
    const pts = [];
    const cols = [];
    const r = mulberry32(17);
    const palette = [
      [1.0, 0.98, 0.92],
      [0.75, 0.88, 1.0],
      [1.0, 0.88, 0.68],
      [0.85, 0.72, 1.0],
      [0.65, 1.0, 0.92],
    ];
    for (let i = 0; i < 1200; i++) {
      const u = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(1 - u * u);
      if (u < 0.02) continue;
      pts.push(rr * Math.cos(a) * 420, u * 420, rr * Math.sin(a) * 420);
      const c = palette[Math.floor(r() * palette.length)];
      const b = 0.65 + r() * 0.35;
      cols.push(c[0] * b, c[1] * b, c[2] * b);
    }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    sg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.stars = new THREE.Points(
      sg,
      new THREE.PointsMaterial({
        size: 2.0,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        fog: false,
        depthWrite: false,
      })
    );
    this.stars.renderOrder = -2;
    this.group.add(this.stars);
  }

  buildClouds() {
    const cg = new THREE.Group();
    this.cloudMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xdceaff),
      emissiveIntensity: 0.52,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
    const r = mulberry32(23);
    for (let i = 0; i < 55; i++) {
      const puff = new THREE.Group();
      const w = 14 + r() * 28;
      const d = 10 + r() * 22;
      const h = 3.2 + r() * 2.5;
      const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.cloudMat);
      puff.add(main);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.7, d * 0.66), this.cloudMat);
      top.position.set((r() - 0.5) * w * 0.2, h * 0.65, (r() - 0.5) * d * 0.2);
      puff.add(top);
      puff.position.set((r() - 0.5) * 640, (r() - 0.5) * 14, (r() - 0.5) * 640);
      cg.add(puff);
    }
    cg.position.y = 172;
    this.clouds = cg;
    this.group.add(cg);
  }

  buildAmbientMotes() {
    const geo = new THREE.BufferGeometry();
    this.motePos = new Float32Array(MOTE_COUNT * 3);
    this.moteVel = new Float32Array(MOTE_COUNT * 3);
    this.motePhase = new Float32Array(MOTE_COUNT);
    const r = mulberry32(77);
    for (let i = 0; i < MOTE_COUNT; i++) {
      this.motePos[i * 3] = (r() - 0.5) * 38;
      this.motePos[i * 3 + 1] = (r() - 0.5) * 18;
      this.motePos[i * 3 + 2] = (r() - 0.5) * 38;
      this.moteVel[i * 3] = (r() - 0.5) * 0.5;
      this.moteVel[i * 3 + 1] = 0.1 + r() * 0.35;
      this.moteVel[i * 3 + 2] = (r() - 0.5) * 0.5;
      this.motePhase[i] = r() * Math.PI * 2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.motePos, 3));

    // Soft glowing sprite texture for fireflies / magic spores / snowflakes
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(c);

    this.moteMat = new THREE.PointsMaterial({
      color: new THREE.Color(this.theme.moteColor),
      map: tex,
      size: 0.42,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.motes = new THREE.Points(geo, this.moteMat);
    this.motes.frustumCulled = false;
    this.scene.add(this.motes);
    this._motesInit = false;
  }

  update(dt, t, game) {
    const s = game.settings;
    if (s.dayCycle) game.time = (game.time + dt / (s.dayLength * 60)) % 1;
    const ang = game.time * Math.PI * 2; // 0.25 = noon
    const sunY = Math.sin(ang);
    const sunX = Math.cos(ang);
    const day = THREE.MathUtils.clamp(sunY * 2.2 + 0.35, 0, 1);
    const night = 1 - day;
    const dusk = Math.max(0, 1 - Math.abs(sunY) * 3.6) * (sunY > -0.35 ? 1 : 0);
    this.daylight = 0.14 + day * 0.86;
    game.daylight = this.daylight;

    // Mystical palette transitions: crisp sky blue -> golden/magenta twilight -> starry indigo aurora night
    const topDay = new THREE.Color(0x2d68b8);
    const topNight = new THREE.Color(0x070a1c);
    const topDusk = new THREE.Color(0x3a245e);
    const midDay = new THREE.Color(0x78b6eb);
    const midNight = new THREE.Color(0x111a36);
    const midDusk = new THREE.Color(0x884c7c);
    const horDay = new THREE.Color(0xd2e7f8);
    const horNight = new THREE.Color(0x1b2748);
    const horDusk = new THREE.Color(0xf49d62);

    const p = game.player;
    const cp = game.camera.position;
    const headId = game.world ? game.world.getBlock(Math.floor(p.pos.x), Math.floor(p.pos.y + p.eyeHeight()), Math.floor(p.pos.z)) : 0;
    const under = headId === B.water;
    const deep = p && p.pos.y < SEA - 12 ? THREE.MathUtils.clamp((SEA - 12 - p.pos.y) / 22, 0, 1) : 0;
    const col = game.world ? game.world.gen.column(Math.floor(p.pos.x), Math.floor(p.pos.z)) : { biome: BIOME.PLAINS, h: 52 };
    const biome = col.biome;

    // Subtle biome atmosphere tinting (magical feel!)
    const su = this.skyUniforms;
    su.uTopColor.value.copy(topNight).lerp(topDay, day).lerp(topDusk, dusk * 0.65);
    su.uMidColor.value.copy(midNight).lerp(midDay, day).lerp(midDusk, dusk * 0.6);
    su.uHorizonColor.value.copy(horNight).lerp(horDay, day).lerp(horDusk, dusk * 0.72);

    if (biome === BIOME.DARK_FOREST) {
      su.uHorizonColor.value.lerp(new THREE.Color(0x3b2f5a), 0.24);
    } else if (biome === BIOME.SNOW || biome === BIOME.PEAKS || biome === BIOME.TUNDRA) {
      su.uHorizonColor.value.lerp(new THREE.Color(0xc4e2ff), 0.2 * day);
    } else if (biome === BIOME.REDWOOD) {
      su.uHorizonColor.value.lerp(new THREE.Color(0xdcb48c), 0.18 * day);
    }

    su.uSunDir.value.set(sunX, sunY, 0.22).normalize();
    su.uSunColor.value.setHex(dusk > 0.25 ? 0xffa65a : 0xfff0c0);
    // Shimmering aurora shines brightly at twilight/night and softly in icy realms
    const coldBoost = (biome === BIOME.SNOW || biome === BIOME.TUNDRA || biome === BIOME.PEAKS) ? 0.35 : 0;
    const auroraVis = s.stars ? Math.min(1, night * 0.95 + dusk * 0.55 + coldBoost * (0.4 + night * 0.6)) : 0;
    su.uAuroraStrength.value = auroraVis;
    su.uTime.value = t;

    this.fogColor.copy(su.uHorizonColor.value);
    if (under) this.fogColor.setHex(0x163d6e);
    if (deep > 0) this.fogColor.lerp(new THREE.Color(0x0b0e1c), deep * 0.85);
    this.scene.background = this.fogColor;

    // Keep sky dome & celestials centered on camera
    this.skyDome.position.copy(cp);
    this.skyDome.visible = !under && deep < 0.75;
    this.sun.position.set(cp.x + sunX * 330, cp.y + sunY * 330, cp.z + 72);
    this.sun.visible = !under && deep < 0.6;
    this.moon.position.set(cp.x - sunX * 330, cp.y - sunY * 330, cp.z - 72);
    this.moon.visible = !under && deep < 0.6;

    this.stars.position.copy(cp);
    this.stars.material.opacity = s.stars && !under ? THREE.MathUtils.clamp((night * 1.15 - 0.1), 0, 0.95) * (1 - deep) : 0;
    this.stars.rotation.z = ang * 0.35;

    this.clouds.visible = s.clouds && !under && deep < 0.6;
    this.clouds.position.x = cp.x - ((t * 1.4) % 640) + 320;
    this.clouds.position.z = cp.z;
    this.cloudMat.color
      .setRGB(0.32 + day * 0.68, 0.34 + day * 0.66, 0.46 + day * 0.54)
      .lerp(new THREE.Color(1.0, 0.78, 0.62), dusk * 0.55);
    this.cloudMat.emissive
      .setRGB(0.18 + day * 0.68, 0.22 + day * 0.68, 0.34 + day * 0.62)
      .lerp(new THREE.Color(0.95, 0.62, 0.48), dusk * 0.6);
    this.cloudMat.emissiveIntensity = 0.28 + day * 0.38 + dusk * 0.22;

    // Update world shader uniforms
    if (game.world && game.world.uniforms) {
      const u = game.world.uniforms;
      u.uDay.value = this.daylight;
      u.uFogColor.value.copy(this.fogColor);
      const far = game.world.renderDist * 16;
      const fd = s.fog ? s.fogDensity : 3.2;
      u.uFogNear.value = under ? 2 : far * 0.56 * fd;
      u.uFogFar.value = under ? 19 : far * 1.04 * Math.max(1, fd);
      u.uSkyTint.value
        .setRGB(0.84 + day * 0.16, 0.88 + day * 0.12, 0.96 + day * 0.04)
        .lerp(new THREE.Color(1.0, 0.76, 0.58), dusk * 0.52)
        .lerp(new THREE.Color(0.68, 0.78, 1.0), night * 0.35);
      u.uBright.value = s.brightness;
      u.uMin.value = 0.035 + (s.brightness - 1) * 0.04;
      u.uTime.value = t;
      u.uLeafWave.value = s.leafSway ? 1.0 : 0.0;
      u.uWaterWave.value = s.waterWaves ? 1.0 : 0.0;
    }

    // Update 3-point entity lights (bright storybook fill + aurora rim so 3D mobs & avatar never crush to black)
    const covered = game.world ? game.world.columnTop(Math.floor(p.pos.x), Math.floor(p.pos.z)) > p.pos.y + 3 : false;
    this.caveF += ((covered ? 0.46 : 1) - this.caveF) * Math.min(1, dt * 2.5);
    game.engine.hemi.intensity = (0.58 + day * 1.12) * this.caveF;
    game.engine.hemi.color.setHex(night > 0.5 ? 0x8cb0ff : 0xe4f3ff);
    game.engine.hemi.groundColor.setHex(covered ? 0x4b425c : 0x82786e);
    game.engine.sunLight.intensity = (0.3 + day * 1.45) * this.caveF;
    game.engine.sunLight.color.setHex(dusk > 0.25 ? 0xffbc7a : 0xfff3d8);
    game.engine.sunLight.position.set(sunX * 100, Math.max(18, sunY * 100), 34);
    game.engine.rimLight.intensity = (0.56 + day * 0.32 + night * 0.36) * this.caveF;
    game.engine.rimLight.color.copy(su.uAuroraA.value).lerp(new THREE.Color(0xc8e4ff), 0.58);

    const wo = document.getElementById('water-overlay');
    if (wo) wo.style.display = under ? 'block' : 'none';

    this.updateMotes(dt, t, p, biome, day, deep, under, s.particles);
  }

  updateMotes(dt, t, p, biome, day, deep, under, enabled) {
    this.motes.visible = !!enabled && !under;
    if (!this.motes.visible || !p) return;

    const snowy = (biome === BIOME.SNOW || biome === BIOME.PEAKS || biome === BIOME.TUNDRA) && deep < 0.3;
    const desert = biome === BIOME.DESERT && deep < 0.3;
    const mysticalCave = deep >= 0.3;

    if (snowy) {
      this.moteMat.color.setHex(0xeef7ff);
      this.moteMat.size = 0.28;
      this.moteMat.opacity = 0.72;
    } else if (mysticalCave) {
      this.moteMat.color.setHex(0x7cf5ff);
      this.moteMat.size = 0.34;
      this.moteMat.opacity = 0.65;
    } else if (desert) {
      this.moteMat.color.setHex(0xf4d28a);
      this.moteMat.size = 0.22;
      this.moteMat.opacity = 0.38;
    } else {
      // Mystical golden/emerald fireflies & forest magic motes (brighter at twilight & night, soft sparkle by day)
      this.moteMat.color.set(this.theme.moteColor);
      this.moteMat.size = 0.3 + (1 - day) * 0.22;
      this.moteMat.opacity = 0.34 + (1 - day) * 0.58;
    }

    const pos = this.motePos;
    const px = p.pos.x, py = p.pos.y + 1.5, pz = p.pos.z;
    if (!this._motesInit) {
      this._motesInit = true;
      for (let i = 0; i < MOTE_COUNT; i++) {
        pos[i * 3] += px;
        pos[i * 3 + 1] += py;
        pos[i * 3 + 2] += pz;
      }
    }
    const R = 20;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const ix = i * 3;
      const ph = this.motePhase[i];
      if (snowy) {
        pos[ix] += (Math.sin(t * 0.8 + ph) * 0.5 + 0.35) * dt;
        pos[ix + 1] -= (1.5 + (ph % 1) * 0.9) * dt;
        pos[ix + 2] += Math.cos(t * 0.7 + ph) * 0.4 * dt;
      } else if (desert) {
        pos[ix] += 1.6 * dt;
        pos[ix + 1] += Math.sin(t * 1.4 + ph) * 0.25 * dt;
        pos[ix + 2] += 0.35 * dt;
      } else {
        pos[ix] += Math.sin(t * 0.9 + ph) * 0.55 * dt;
        pos[ix + 1] += Math.cos(t * 1.3 + ph * 1.7) * 0.32 * dt;
        pos[ix + 2] += Math.cos(t * 0.8 + ph * 1.2) * 0.55 * dt;
      }
      // Wrap around player volume cleanly
      if (pos[ix] < px - R) pos[ix] += R * 2;
      else if (pos[ix] > px + R) pos[ix] -= R * 2;
      if (pos[ix + 1] < py - 9) pos[ix + 1] += 18;
      else if (pos[ix + 1] > py + 9) pos[ix + 1] -= 18;
      if (pos[ix + 2] < pz - R) pos[ix + 2] += R * 2;
      else if (pos[ix + 2] > pz + R) pos[ix + 2] -= R * 2;
    }
    this.motes.geometry.attributes.position.needsUpdate = true;
  }
}

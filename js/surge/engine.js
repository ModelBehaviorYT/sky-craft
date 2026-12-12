// SURGE Engine v2.0 — Custom 3D Voxel & Mystical Fantasy World Engine for Sky Craft.
// Features: ACESFilmic HDR pipeline, 3-point mystical lighting rig, 8-slot real-time GPU dynamic point lights,
// screen shake, smooth sprint/flight FOV, and performance telemetry.
import * as THREE from 'three';

export const SURGE_VERSION = '4.0.0';
export const SURGE_CODENAME = 'Living Realms';
export const MAX_DYN_LIGHTS = 8;

export class SurgeEngine {
  constructor(canvas, settings) {
    this.version = SURGE_VERSION;
    this.codename = SURGE_CODENAME;
    this.canvas = canvas;
    this.settings = settings;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: /shots/.test(location.search),
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !!(settings && settings.shadows);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(settings.fov || 75, innerWidth / innerHeight, 0.08, 680);
    this.scene.add(this.camera);

    // Three-point mystical lighting rig for 3D entities, items, and held tools
    this.hemi = new THREE.HemisphereLight(0xe4f3ff, 0x7e766c, 1.35);
    this.scene.add(this.hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff3d8, 1.65);
    this.sunLight.position.set(60, 110, 35);
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x88d4ff, 0.62);
    this.rimLight.position.set(-50, 45, -45);
    this.scene.add(this.rimLight);

    // Dynamic hand/spell Three.js PointLight so 3D mobs & avatars receive live torch/magic glow
    this.handLight = new THREE.PointLight(0xffcf78, 0, 14, 1.6);
    this.scene.add(this.handLight);

    // 8-slot real-time dynamic lighting pool fed directly into the SURGE voxel chunk shader
    this.dynPos = Array.from({ length: MAX_DYN_LIGHTS }, () => new THREE.Vector4(0, -999, 0, 0));
    this.dynCol = Array.from({ length: MAX_DYN_LIGHTS }, () => new THREE.Vector3(0, 0, 0));
    this._dynCount = 0;

    // Camera polish state (screen shake & dynamic FOV)
    this.shakeAmt = 0;
    this.shakeOffset = new THREE.Vector3();
    this._curFov = settings.fov || 75;

    // Performance & timing telemetry
    this.elapsed = 0;
    this.lastFrame = performance.now();
    this.fpsAcc = 0;
    this.fpsFrames = 0;
    this.fps = 60;
    this.frameMin = 0;
    this._running = false;
    this._tickCb = null;

    this.resize();
    this._onResize = () => this.resize();
    addEventListener('resize', this._onResize);
  }

  resize() {
    const w = Math.max(1, innerWidth);
    const h = Math.max(1, innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  applyVideoSettings(settings) {
    this.settings = settings;
    this._curFov = settings.fov || 75;
    this.camera.fov = this._curFov;
    this.camera.updateProjectionMatrix();
    const pr = Math.min(devicePixelRatio || 1, 2) * (settings.pixelRatio || 1);
    this.renderer.setPixelRatio(Math.max(0.35, Math.min(2, pr)));
    this.resize();
    this.frameMin = settings.maxFps === 'Unlimited' ? 0 : (1000 / (+settings.maxFps) - 1);
    this.renderer.toneMappingExposure = 0.92 + (settings.brightness || 1.15) * 0.14;
    this.renderer.shadowMap.enabled = !!settings.shadows;
  }

  shake(amount = 0.25) {
    this.shakeAmt = Math.min(1.2, Math.max(this.shakeAmt, amount));
  }

  beginDynamicLights() {
    this._dynCount = 0;
    this.handLight.intensity = 0;
  }

  pushDynamicLight(x, y, z, radius, r, g, b, isHand = false) {
    if (isHand) {
      this.handLight.position.set(x, y, z);
      this.handLight.color.setRGB(r, g, b);
      this.handLight.distance = radius * 1.4;
      this.handLight.intensity = 2.1;
    }
    if (this._dynCount >= MAX_DYN_LIGHTS) return;
    const i = this._dynCount++;
    this.dynPos[i].set(x, y, z, radius);
    this.dynCol[i].set(r, g, b);
  }

  commitDynamicLights(uniforms) {
    for (let i = this._dynCount; i < MAX_DYN_LIGHTS; i++) {
      this.dynPos[i].set(0, -999, 0, 0);
      this.dynCol[i].set(0, 0, 0);
    }
    if (uniforms && uniforms.uDynPos && uniforms.uDynCol) {
      uniforms.uDynPos.value = this.dynPos;
      uniforms.uDynCol.value = this.dynCol;
    }
  }

  updateCameraPolish(dt, targetFovBoost = 0) {
    const baseFov = this.settings.fov || 75;
    const wantFov = baseFov + targetFovBoost;
    if (Math.abs(this._curFov - wantFov) > 0.05) {
      this._curFov += (wantFov - this._curFov) * Math.min(1, dt * 8);
      this.camera.fov = this._curFov;
      this.camera.updateProjectionMatrix();
    }
    if (this.shakeAmt > 0.005) {
      this.shakeOffset.set(
        (Math.random() - 0.5) * this.shakeAmt * 0.35,
        (Math.random() - 0.5) * this.shakeAmt * 0.35,
        (Math.random() - 0.5) * this.shakeAmt * 0.2
      );
      this.camera.position.add(this.shakeOffset);
      this.shakeAmt = Math.max(0, this.shakeAmt - dt * 2.4);
    }
  }

  start(onTick) {
    this._tickCb = onTick;
    if (this._running) return;
    this._running = true;
    this.lastFrame = performance.now();
    const step = (now) => {
      if (!this._running) return;
      requestAnimationFrame(step);
      this.stepFrame(now);
    };
    requestAnimationFrame(step);
  }

  stepFrame(now = performance.now()) {
    if (this.frameMin && now - this.lastFrame < this.frameMin) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.elapsed += dt;
    this.fpsAcc += dt;
    this.fpsFrames++;
    if (this.fpsAcc >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsAcc);
      this.fpsAcc = 0;
      this.fpsFrames = 0;
    }
    if (this._tickCb) this._tickCb(dt, this.elapsed);
    this.renderer.render(this.scene, this.camera);
  }

  diagnostics(extra = {}) {
    const info = this.renderer.info;
    return {
      engine: `SURGE ${this.version} (${this.codename})`,
      fps: this.fps,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      dynLights: this._dynCount,
      ...extra,
    };
  }
}

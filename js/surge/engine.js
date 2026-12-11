// SURGE Engine v1.0 — Custom 3D Voxel & Mystical World Engine built for Sky Craft.
import * as THREE from 'three';

export const SURGE_VERSION = '1.0.0';
export const SURGE_CODENAME = 'Arcane Horizon';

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

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(settings.fov || 75, innerWidth / innerHeight, 0.08, 650);
    this.scene.add(this.camera);

    // Three-point mystical lighting rig for 3D entities, items, and held tools
    this.hemi = new THREE.HemisphereLight(0xd8ecff, 0x4b3d52, 1.15);
    this.scene.add(this.hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff1d2, 1.65);
    this.sunLight.position.set(60, 110, 35);
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x78b8ff, 0.42);
    this.rimLight.position.set(-50, 45, -45);
    this.scene.add(this.rimLight);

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
    this.camera.fov = settings.fov;
    this.camera.updateProjectionMatrix();
    const pr = Math.min(devicePixelRatio || 1, 2) * (settings.pixelRatio || 1);
    this.renderer.setPixelRatio(Math.max(0.35, Math.min(2, pr)));
    this.resize();
    this.frameMin = settings.maxFps === 'Unlimited' ? 0 : (1000 / (+settings.maxFps) - 1);
    this.renderer.toneMappingExposure = 0.92 + (settings.brightness || 1.15) * 0.14;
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
      ...extra,
    };
  }
}

// SURGE 4.0 Live 3D Main Menu Backdrop: Floating Medieval Citadel Island, Glowing Crystal Spire,
// Cascading Waterfall, Voxel Trees, Orbiting Arcane Crystals & Animated Soaring 3D Dragon!
import * as THREE from 'three';

export class SurgeMenuBackdrop {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);

    const mat = (col, em = null, rough = 0.85, metal = 0.08) => new THREE.MeshStandardMaterial({
      color: col,
      emissive: em ? new THREE.Color(em) : new THREE.Color(0x000000),
      emissiveIntensity: em ? 0.85 : 0,
      roughness: rough,
      metalness: metal,
    });
    const box = (w, h, d, m, x, y, z, parent = this.root) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };

    const mGrass = mat('#4e8a38');
    const mDirt = mat('#64462c');
    const mStone = mat('#7a7d88');
    const mStoneDark = mat('#4c505e');
    const mRoof = mat('#3c4a74');
    const mGold = mat('#f0c648', '#8a6010', 0.35, 0.65);
    const mGlowCyan = mat('#72f8ff', '#42d8ff', 0.2);
    const mGlowViolet = mat('#c278ff', '#9248ff', 0.2);
    const mWindow = mat('#ffe694', '#ffaa38', 0.2);
    const mLog = mat('#5c3e26');
    const mRedLog = mat('#8a3c24');
    const mLeaf = mat('#3e7836');
    const mWist = mat('#b072d8');
    const mWater = new THREE.MeshStandardMaterial({ color: '#3a98d8', emissive: '#144c78', emissiveIntensity: 0.35, transparent: true, opacity: 0.78, roughness: 0.2 });

    // 1) Floating Voxel Island Base
    this.island = new THREE.Group();
    this.root.add(this.island);
    box(16, 1.4, 16, mGrass, 0, 0, 0, this.island);
    box(14, 2.2, 14, mDirt, 0, -1.8, 0, this.island);
    box(10, 2.8, 10, mStoneDark, 0, -4.2, 0, this.island);
    box(6, 2.8, 6, mStoneDark, 0, -6.8, 0, this.island);
    box(2.5, 3.2, 2.5, mGlowCyan, 0, -9.2, 0, this.island); // Hanging arcane island core crystal

    // Cascading magical waterfall off island rim
    box(2.4, 0.3, 4.5, mWater, 5.5, 0.72, 2.5, this.island);
    box(2.2, 14, 0.8, mWater, 7.8, -6.2, 2.5, this.island);

    // 2) Medieval Citadel Keep & 4 Corner Spires
    box(8.5, 5.2, 8.5, mStone, -0.5, 3.2, -0.5, this.island);
    box(3.2, 8.2, 3.2, mStone, -0.5, 5.8, -0.5, this.island); // Central bell tower
    const centralRoof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4.2, 4), mRoof);
    centralRoof.position.set(-0.5, 11.9, -0.5);
    centralRoof.rotation.y = Math.PI / 4;
    this.island.add(centralRoof);
    box(0.5, 2.2, 0.5, mGlowCyan, -0.5, 14.5, -0.5, this.island);

    for (const [tx, tz] of [[-4.4, -4.4], [3.4, -4.4], [-4.4, 3.4], [3.4, 3.4]]) {
      box(2.4, 6.8, 2.4, mStoneDark, tx, 4.0, tz, this.island);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.0, 3.2, 4), mRoof);
      cone.position.set(tx, 9.0, tz);
      cone.rotation.y = Math.PI / 4;
      this.island.add(cone);
      box(0.45, 0.9, 0.45, mWindow, tx, 5.2, tz + (tz > 0 ? 1.25 : -1.25), this.island);
      box(0.45, 0.9, 0.45, mWindow, tx + (tx > 0 ? 1.25 : -1.25), 5.2, tz, this.island);
    }
    // Glowing arched castle entrance & banners
    box(2.2, 2.8, 0.4, mWindow, -0.5, 2.1, 3.8, this.island);
    box(0.8, 2.2, 0.2, mat('#b82834'), -2.4, 4.2, 3.9, this.island);
    box(0.8, 2.2, 0.2, mat('#b82834'), 1.4, 4.2, 3.9, this.island);
    box(0.6, 0.6, 0.6, mGold, -0.5, 3.8, 3.9, this.island);

    // 3) Voxel Redwood, Oak & Wisteria Trees around the courtyard
    const addTree = (x, z, h, logM, leafM) => {
      box(0.8, h, 0.8, logM, x, 0.7 + h / 2, z, this.island);
      box(2.8, 2.2, 2.8, leafM, x, 0.8 + h, z, this.island);
      box(1.8, 1.4, 1.8, leafM, x, 2.2 + h, z, this.island);
    };
    addTree(-6.2, 2.4, 4.2, mRedLog, mLeaf);
    addTree(5.8, -4.6, 3.4, mLog, mWist);
    addTree(-5.8, -5.8, 3.6, mLog, mLeaf);
    addTree(5.6, 5.6, 2.8, mLog, mWist);

    // 4) Orbiting Floating Arcane Crystals
    this.crystals = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        i % 2 === 0 ? mGlowCyan : mGlowViolet
      );
      this.root.add(m);
      this.crystals.push({ mesh: m, ang: (i / 6) * Math.PI * 2, rad: 12.5 + (i % 2) * 2.5, y: 2 + (i % 3) * 2.5 });
    }

    // 5) Animated Soaring 3D Sky Dragon circling above the citadel
    this.dragon = new THREE.Group();
    const dBody = mat('#4a92d8');
    const dGlow = mat('#8ef8ff', '#48d8ff', 0.2);
    box(1.1, 0.9, 2.8, dBody, 0, 0, 0, this.dragon);
    box(0.7, 0.6, 1.2, dBody, 0, 0.35, 1.7, this.dragon);
    box(0.55, 0.5, 2.2, dBody, 0, -0.1, -2.2, this.dragon);
    box(0.35, 0.35, 0.5, dGlow, 0, 0.4, 2.2, this.dragon);
    this.wingL = new THREE.Group(); this.wingL.position.set(0.55, 0.25, 0.2);
    box(3.4, 0.12, 1.8, dBody, 1.7, 0, -0.2, this.wingL);
    box(2.4, 0.08, 1.2, dGlow, 3.8, 0, -0.35, this.wingL);
    this.dragon.add(this.wingL);
    this.wingR = new THREE.Group(); this.wingR.position.set(-0.55, 0.25, 0.2);
    box(3.4, 0.12, 1.8, dBody, -1.7, 0, -0.2, this.wingR);
    box(2.4, 0.08, 1.2, dGlow, -3.8, 0, -0.35, this.wingR);
    this.dragon.add(this.wingR);
    this.root.add(this.dragon);
  }

  setVisible(on) {
    this.root.visible = !!on;
  }

  update(dt, t, camera, atmosphere, engine) {
    if (!this.root.visible) return;
    // Gentle island bob
    this.island.position.y = Math.sin(t * 0.65) * 0.45;
    // Orbiting arcane crystals
    for (const c of this.crystals) {
      const a = c.ang + t * 0.25;
      c.mesh.position.set(Math.cos(a) * c.rad, c.y + Math.sin(t * 1.4 + c.ang) * 0.7, Math.sin(a) * c.rad);
      c.mesh.rotation.y = t * 1.6;
      c.mesh.rotation.x = Math.sin(t + c.ang) * 0.4;
    }
    // Soaring dragon orbit + graceful wing flaps
    const da = t * 0.32;
    this.dragon.position.set(Math.cos(da) * 16, 13.5 + Math.sin(t * 0.9) * 1.4, Math.sin(da) * 16);
    this.dragon.rotation.y = -da;
    this.dragon.rotation.z = 0.22;
    const flap = Math.sin(t * 3.8) * 0.55;
    this.wingL.rotation.z = flap;
    this.wingR.rotation.z = -flap;

    // Cinematic smooth orbiting camera framing the floating castle slightly below center (strict YXZ with zero roll!)
    const ca = t * 0.11 + 0.55;
    const cx = Math.cos(ca) * 26;
    const cy = 9.5 + Math.sin(t * 0.22) * 1.2;
    const cz = Math.sin(ca) * 26;
    camera.position.set(cx, cy, cz);
    const dy = 3.2 - cy;
    const horiz = Math.hypot(cx, cz);
    camera.rotation.set(Math.atan2(dy, horiz), Math.atan2(cx, cz), 0, 'YXZ');

    // Keep mystical aurora twilight sky dome alive behind the menu!
    if (atmosphere && atmosphere.skyDome) {
      atmosphere.skyDome.position.copy(camera.position);
      atmosphere.skyDome.visible = true;
      const su = atmosphere.skyUniforms;
      su.uTopColor.value.setHex(0x10183a);
      su.uMidColor.value.setHex(0x2d3568);
      su.uHorizonColor.value.setHex(0xc87478);
      su.uSunDir.value.set(0.6, 0.12, -0.5).normalize();
      su.uSunColor.value.setHex(0xffc078);
      su.uAuroraStrength.value = 0.95;
      su.uTime.value = t;
      if (atmosphere.stars) {
        atmosphere.stars.position.copy(camera.position);
        atmosphere.stars.material.opacity = 0.85;
      }
      if (atmosphere.clouds) {
        atmosphere.clouds.visible = true;
        atmosphere.clouds.position.set(camera.position.x - ((t * 1.5) % 660) + 330, 110, camera.position.z);
      }
    }
    if (engine) {
      engine.hemi.intensity = 1.25;
      engine.sunLight.intensity = 1.45;
      engine.sunLight.color.setHex(0xffd296);
      engine.rimLight.intensity = 0.85;
      engine.rimLight.color.setHex(0x72f8ff);
    }
  }
}

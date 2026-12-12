// SURGE 3.0 Animated 3D World Props: floating rotating Spell Altar crystals, Waystone sigils,
// dancing 3D torch/campfire/brazier flames, bubbling cauldron orbs, and ambient sparkle emitters.
import * as THREE from 'three';
import { B } from '../blocks.js';

const MAX_PROPS = 48;

export class SurgeWorldProps {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.active = new Map(); // "x,y,z" -> { kind, mesh, baseY, phase }
    this.scanT = 0;

    // Shared lightweight geometries & materials
    this.geoCrystal = new THREE.OctahedronGeometry(0.18, 0);
    this.geoRing = new THREE.TorusGeometry(0.32, 0.028, 6, 16);
    this.geoFlame = new THREE.ConeGeometry(0.16, 0.42, 5);
    this.geoSmallFlame = new THREE.ConeGeometry(0.07, 0.18, 4);
    this.geoBubble = new THREE.SphereGeometry(0.08, 6, 6);

    this.matCyan = new THREE.MeshBasicMaterial({ color: 0x72f8ff });
    this.matViolet = new THREE.MeshBasicMaterial({ color: 0xc278ff });
    this.matGold = new THREE.MeshBasicMaterial({ color: 0xffd862 });
    this.matOrange = new THREE.MeshBasicMaterial({ color: 0xff7a20 });
    this.matGreen = new THREE.MeshBasicMaterial({ color: 0x4af4a4 });
  }

  makePropMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'altar') {
      const crystal = new THREE.Mesh(this.geoCrystal, this.matCyan);
      const ring = new THREE.Mesh(this.geoRing, this.matViolet);
      ring.rotation.x = Math.PI * 0.5;
      g.add(crystal);
      g.add(ring);
      g.userData = { crystal, ring };
    } else if (kind === 'waystone') {
      const crystal = new THREE.Mesh(this.geoCrystal, this.matCyan);
      crystal.scale.set(1.1, 1.8, 1.1);
      const ring = new THREE.Mesh(this.geoRing, this.matGold);
      ring.rotation.x = Math.PI * 0.45;
      g.add(crystal);
      g.add(ring);
      g.userData = { crystal, ring };
    } else if (kind === 'fire') {
      const outer = new THREE.Mesh(this.geoFlame, this.matOrange);
      const inner = new THREE.Mesh(this.geoFlame, this.matGold);
      inner.scale.set(0.6, 0.72, 0.6);
      inner.position.y = -0.04;
      g.add(outer);
      g.add(inner);
      g.userData = { outer, inner };
    } else if (kind === 'torch') {
      const fl = new THREE.Mesh(this.geoSmallFlame, this.matGold);
      g.add(fl);
      g.userData = { fl };
    } else if (kind === 'cauldron') {
      const b1 = new THREE.Mesh(this.geoBubble, this.matGreen);
      const b2 = new THREE.Mesh(this.geoBubble, this.matCyan);
      b2.scale.setScalar(0.7);
      b1.position.set(-0.12, 0, 0.08);
      b2.position.set(0.14, 0.1, -0.08);
      g.add(b1);
      g.add(b2);
      g.userData = { b1, b2 };
    } else if (kind === 'grimoire') {
      const orb = new THREE.Mesh(this.geoCrystal, this.matViolet);
      orb.scale.setScalar(0.55);
      g.add(orb);
      g.userData = { crystal: orb };
    }
    return g;
  }

  kindFor(id) {
    if (id === B.spell_altar) return { kind: 'altar', oy: 1.42 };
    if (id === B.waystone) return { kind: 'waystone', oy: 1.48 };
    if (id === B.campfire) return { kind: 'fire', oy: 0.48 };
    if (id === B.brazier) return { kind: 'fire', oy: 1.02 };
    if (id === B.torch) return { kind: 'torch', oy: 0.84 };
    if (id === B.cauldron) return { kind: 'cauldron', oy: 0.86 };
    if (id === B.open_grimoire) return { kind: 'grimoire', oy: 1.28 };
    return null;
  }

  clear() {
    for (const p of this.active.values()) this.group.remove(p.mesh);
    this.active.clear();
  }

  update(dt, t, world, player, game) {
    if (!world || !player) return;
    this.scanT -= dt;
    if (this.scanT <= 0) {
      this.scanT = 0.65;
      const px = Math.floor(player.pos.x), py = Math.floor(player.pos.y), pz = Math.floor(player.pos.z);
      const seen = new Set();
      const R = 14;
      for (let dy = -6; dy <= 8; dy++) {
        for (let dz = -R; dz <= R; dz++) {
          for (let dx = -R; dx <= R; dx++) {
            const x = px + dx, y = py + dy, z = pz + dz;
            const id = world.getBlock(x, y, z);
            const info = this.kindFor(id);
            if (!info) continue;
            const k = `${x},${y},${z}`;
            seen.add(k);
            if (!this.active.has(k) && this.active.size < MAX_PROPS) {
              const mesh = this.makePropMesh(info.kind);
              mesh.position.set(x + 0.5, y + info.oy, z + 0.5);
              this.group.add(mesh);
              this.active.set(k, { kind: info.kind, mesh, baseY: y + info.oy, x: x + 0.5, z: z + 0.5, phase: (x * 13 + z * 7) * 0.37 });
            }
          }
        }
      }
      for (const [k, p] of this.active) {
        if (!seen.has(k)) {
          this.group.remove(p.mesh);
          this.active.delete(k);
        }
      }
    }

    // Animate all nearby 3D props smoothly at 60 FPS
    const particlesOn = game && game.settings && game.settings.particles;
    for (const p of this.active.values()) {
      const ph = p.phase;
      const ud = p.mesh.userData;
      if (p.kind === 'altar' || p.kind === 'waystone') {
        p.mesh.position.y = p.baseY + Math.sin(t * 2.4 + ph) * 0.1;
        ud.crystal.rotation.y = t * 1.8 + ph;
        ud.crystal.rotation.x = Math.sin(t * 1.3 + ph) * 0.25;
        ud.ring.rotation.z = -t * 1.4;
        ud.ring.rotation.x = Math.PI * 0.5 + Math.sin(t * 1.6 + ph) * 0.3;
        if (particlesOn && Math.random() < dt * 1.8) {
          game.burst(p.x, p.mesh.position.y, p.z, p.kind === 'altar' ? 0xc078ff : 0x6ef6ff, 1);
        }
      } else if (p.kind === 'fire') {
        const flick = 0.85 + Math.sin(t * 14 + ph) * 0.18 + Math.cos(t * 23 + ph) * 0.1;
        ud.outer.scale.set(0.95 + Math.sin(t * 11 + ph) * 0.1, flick, 0.95 + Math.cos(t * 13 + ph) * 0.1);
        ud.outer.rotation.y = t * 3 + ph;
        ud.inner.scale.set(0.58, flick * 0.78, 0.58);
        if (particlesOn && Math.random() < dt * 2.2) {
          game.burst(p.x, p.baseY + 0.2, p.z, 0xffaa38, 1);
        }
      } else if (p.kind === 'torch') {
        const flick = 0.86 + Math.sin(t * 17 + ph) * 0.18;
        ud.fl.scale.set(0.95, flick, 0.95);
        ud.fl.rotation.y = t * 4 + ph;
      } else if (p.kind === 'cauldron') {
        ud.b1.position.y = ((t * 0.65 + ph) % 0.55);
        ud.b2.position.y = ((t * 0.65 + ph + 0.28) % 0.55);
      } else if (p.kind === 'grimoire') {
        p.mesh.position.y = p.baseY + Math.sin(t * 2.8 + ph) * 0.08;
        ud.crystal.rotation.y = t * 2.2;
      }
    }
  }
}

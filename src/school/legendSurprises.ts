import * as THREE from 'three';

export const FIREWORKS_PEDESTAL_POS = { x: -5.4, z: 15.6 } as const;
export const JETPACK_PAD_POS = { x: -0.6, z: 15.6 } as const;

interface FireworkRocket {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  explodeY: number;
  color: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  baseScale: number;
}

interface WishLantern {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  phase: number;
  speedY: number;
  life: number;
  maxLife: number;
}

class SurpriseSfxEngine {
  private ctx: AudioContext | null = null;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public playRocketLaunch(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(1280, now + 0.42);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playFireworkBurst(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep celebratory boom + sparkle noise crackle
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);

    const dur = 0.24;
    const samples = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < samples; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples, 1.6);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1600, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.08, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
  }

  public playJetpackBoost(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.42);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  }
}

export const surpriseSfx = new SurpriseSfxEngine();

function makePedestalSignTexture(title: string, subtitle: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#081226';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 176);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 34px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(title, 256, 84);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 22px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(subtitle, 256, 140);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Legend-only (`اسطوره نمایشگاه`) surprises in Boys' Courtyard:
 * 1. Shiraz Sky Fireworks & Rising Golden Lanterns Festival Pedestal (visible ONLY at night!)
 * 2. Permanent Low-Gravity High-Jump perk (auto-active on Legend unlock; no ground pad needed!)
 *
 * Completely invisible and non-interactive (`root.visible = false`) until unlocked!
 */
export class LegendSurprisesController {
  public readonly root = new THREE.Group();
  public readonly fireworksHitbox: THREE.Mesh;

  private readonly fireworksGroup: THREE.Group;
  private readonly fireworksBeacon: THREE.Group;
  private readonly fireworksRingMat: THREE.MeshBasicMaterial;
  private readonly fxGroup = new THREE.Group();

  private readonly sparkGeo = new THREE.SphereGeometry(0.11, 7, 6);
  private readonly rocketGeo = new THREE.ConeGeometry(0.09, 0.44, 8);
  private readonly lanternGeo = new THREE.CylinderGeometry(0.16, 0.12, 0.34, 10);

  private unlocked = false;
  private isNight = false;
  private jetpackActive = false;
  private showRemainingSec = 0;
  private nextVolleyCooldown = 0;
  private rockets: FireworkRocket[] = [];
  private sparks: SparkParticle[] = [];
  private lanterns: WishLantern[] = [];

  constructor() {
    this.root.name = 'legend_courtyard_surprises';
    this.root.visible = false;

    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const ringGeo = new THREE.RingGeometry(0.62, 0.86, 28);
    ringGeo.rotateX(-Math.PI / 2);

    // -----------------------------------------------------------------------
    // 1. Fireworks Ceremony Pedestal (open South Boys' Courtyard plaza — visible ONLY at night!)
    // -----------------------------------------------------------------------
    this.fireworksGroup = new THREE.Group();
    const fwGroup = this.fireworksGroup;
    fwGroup.position.set(FIREWORKS_PEDESTAL_POS.x, 0, FIREWORKS_PEDESTAL_POS.z);

    this.fireworksRingMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fwRing = new THREE.Mesh(ringGeo, this.fireworksRingMat);
    fwRing.position.y = 0.04;
    fwGroup.add(fwRing);

    const fwBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.56, 0.92, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 })
    );
    fwBase.position.y = 0.46;
    fwBase.castShadow = true;
    fwGroup.add(fwBase);

    const fwTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.49, 0.49, 0.07, 8),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.7 })
    );
    fwTrim.position.y = 0.93;
    fwGroup.add(fwTrim);

    // Mini golden firework rocket ornament hovering over pedestal
    this.fireworksBeacon = new THREE.Group();
    this.fireworksBeacon.position.y = 1.38;
    const ornBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.45, roughness: 0.3 })
    );
    this.fireworksBeacon.add(ornBody);
    const ornCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.2, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.25 })
    );
    ornCone.position.y = 0.25;
    this.fireworksBeacon.add(ornCone);
    fwGroup.add(this.fireworksBeacon);

    const fwSignTex = makePedestalSignTexture('جشن آتش‌بازی آسمان', 'فقط شب‌ها • کلیک برای جشن!', '#fbbf24');
    const fwSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.44),
      new THREE.MeshStandardMaterial({
        map: fwSignTex,
        emissive: 0xffffff,
        emissiveMap: fwSignTex,
        emissiveIntensity: 0.32,
        roughness: 0.35,
        side: THREE.DoubleSide,
      })
    );
    fwSign.position.set(0, 1.98, 0);
    fwGroup.add(fwSign);

    this.fireworksHitbox = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 2.2, 12), hitMat);
    this.fireworksHitbox.position.set(FIREWORKS_PEDESTAL_POS.x, 1.1, FIREWORKS_PEDESTAL_POS.z);
    this.root.add(this.fireworksGroup);
    this.root.add(this.fireworksHitbox);

    this.root.add(this.fxGroup);
    this.syncVisibility();
  }

  private syncVisibility(): void {
    this.root.visible = this.unlocked;
    // Hide the fireworks pedestal whenever it is NOT nighttime (so it only appears when usable!)
    this.fireworksGroup.visible = this.unlocked && this.isNight;
  }

  public setUnlocked(unlocked: boolean): void {
    this.unlocked = unlocked;
    // High jump (low-gravity jetpack) is a PERMANENT ability activated automatically with `اسطوره نمایشگاه`!
    this.jetpackActive = unlocked;
    this.syncVisibility();
  }

  public setIsNight(isNight: boolean): void {
    this.isNight = isNight;
    this.syncVisibility();
  }

  public isJetpackActive(): boolean {
    return this.unlocked && this.jetpackActive;
  }

  public setJetpackActive(active: boolean, playSfx = true): boolean {
    if (!this.unlocked) {
      this.jetpackActive = false;
      return false;
    }
    // Once unlocked, high jump remains permanently active (cannot be turned off).
    this.jetpackActive = true;
    if (active && playSfx) {
      surpriseSfx.playJetpackBoost();
    }
    return this.jetpackActive;
  }

  public triggerFireworksShow(): void {
    if (!this.unlocked) return;
    this.showRemainingSec = 10.5;
    this.nextVolleyCooldown = 0;
    this.spawnLanternWave();
    this.launchFireworkRocket();
    this.launchFireworkRocket();
  }

  public spawnJetpackBurst(x: number, y: number, z: number): void {
    if (!this.unlocked) return;
    const palette = [0x38bdf8, 0xfacc15, 0xa855f7, 0xffffff];
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 0.45, Math.max(0.15, y - 0.25), z + (Math.random() - 0.5) * 0.45);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.2;
      this.fxGroup.add(mesh);
      this.sparks.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(ang) * spd, -1.6 - Math.random() * 1.5, Math.sin(ang) * spd),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        gravity: 2.5,
        baseScale: 0.72,
      });
    }
    surpriseSfx.playJetpackBoost();
  }

  private launchFireworkRocket(): void {
    const palette = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x4ade80, 0xc084fc, 0xfb923c];
    const color = palette[Math.floor(Math.random() * palette.length)];
    const mesh = new THREE.Mesh(
      this.rocketGeo,
      new THREE.MeshBasicMaterial({ color })
    );
    const startX = -10 + Math.random() * 20;
    const startZ = -10 + Math.random() * 14;
    mesh.position.set(startX, 1.4, startZ);
    this.fxGroup.add(mesh);

    this.rockets.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 2.8, 12.5 + Math.random() * 4.5, (Math.random() - 0.5) * 2.8),
      explodeY: 12.5 + Math.random() * 6.5,
      color,
    });
    surpriseSfx.playRocketLaunch();
  }

  private spawnFireworkBurst(origin: THREE.Vector3, primaryColor: number): void {
    const secondary = [0xffffff, 0xfef08a, primaryColor, 0x7dd3fc];
    const count = 34;
    for (let i = 0; i < count; i++) {
      const col = secondary[i % secondary.length];
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(origin);
      // Fibonacci sphere burst distribution for clean spherical chrysanthemum firework
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const speed = 5.4 + Math.random() * 3.8;
      this.fxGroup.add(mesh);
      this.sparks.push({
        mesh,
        vel: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 1.2,
          Math.sin(phi) * Math.sin(theta) * speed
        ),
        life: 0,
        maxLife: 1.35 + Math.random() * 0.65,
        gravity: 3.4,
        baseScale: 1.45,
      });
    }
    surpriseSfx.playFireworkBurst();
  }

  private spawnLanternWave(): void {
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfde047 : 0xfb923c,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(this.lanternGeo, mat);
      const bx = -12 + Math.random() * 24;
      const bz = -11 + Math.random() * 18;
      mesh.position.set(bx, 2.2 + Math.random() * 2.0, bz);
      this.fxGroup.add(mesh);
      this.lanterns.push({
        mesh,
        baseX: bx,
        baseZ: bz,
        phase: Math.random() * Math.PI * 2,
        speedY: 1.25 + Math.random() * 0.7,
        life: 0,
        maxLife: 9.5 + Math.random() * 3.5,
      });
    }
  }

  public update(dt: number, elapsed: number): void {
    if (!this.unlocked) return;

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4);
    if (this.fireworksGroup.visible) {
      this.fireworksRingMat.opacity = 0.45 + pulse * 0.4;
      this.fireworksBeacon.position.y = 1.38 + Math.sin(elapsed * 2.8) * 0.1;
      this.fireworksBeacon.rotation.y = elapsed * 1.4;
    }

    if (this.showRemainingSec > 0) {
      this.showRemainingSec = Math.max(0, this.showRemainingSec - dt);
      this.nextVolleyCooldown -= dt;
      if (this.nextVolleyCooldown <= 0) {
        this.launchFireworkRocket();
        this.nextVolleyCooldown = 0.82 + Math.random() * 0.45;
      }
    }

    // Update rising rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.mesh.position.addScaledVector(r.vel, dt);
      r.vel.y -= 2.2 * dt;
      if (r.mesh.position.y >= r.explodeY || r.vel.y <= 1.2) {
        const pos = r.mesh.position.clone();
        const col = r.color;
        this.fxGroup.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.rockets.splice(i, 1);
        this.spawnFireworkBurst(pos, col);
      }
    }

    // Update firework & jetpack sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.sparks.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.vel.multiplyScalar(0.985);
      p.mesh.position.addScaledVector(p.vel, dt);
      const frac = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.15, p.baseScale * frac));
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, frac * 1.3);
    }

    // Update rising golden wish lanterns
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.life += dt;
      if (l.life >= l.maxLife) {
        this.fxGroup.remove(l.mesh);
        (l.mesh.material as THREE.Material).dispose();
        this.lanterns.splice(i, 1);
        continue;
      }
      l.mesh.position.y += l.speedY * dt;
      l.mesh.position.x = l.baseX + Math.sin(elapsed * 0.9 + l.phase) * 0.65;
      l.mesh.position.z = l.baseZ + Math.cos(elapsed * 0.7 + l.phase) * 0.55;
      const frac = 1 - l.life / l.maxLife;
      (l.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.92, frac * 2.2);
    }
  }

  public dispose(): void {
    this.sparkGeo.dispose();
    this.rocketGeo.dispose();
    this.lanternGeo.dispose();
  }
}

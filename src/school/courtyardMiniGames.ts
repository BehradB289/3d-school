import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm';
import { normalizeVrmLighting } from './vrmLighting';
import { expDamp } from './physics';
import type { MiniGameFeedbackKind, MiniGameMode, MiniGameSnapshot } from './types';

// Exact Boys' Courtyard North Futsal Goal & North Basketball Hoop Coordinates (from buildSportsAndProps.ts)
export const FUTSAL_SPOT = { x: -16.7, y: 0.14, z: -9.4 } as const;
export const FUTSAL_GOAL = {
  centerX: -16.7,
  zPlane: -16.82,
  halfWidth: 1.44,
  crossbarY: 1.98,
  netDepth: 1.05,
  keeperZ: -16.15,
  keeperHalfWidth: 0.42,
  keeperHeight: 1.48,
} as const;

export const BASKETBALL_SPOT = { x: 12.0, y: 1.52, z: -8.6 } as const;
export const BASKETBALL_HOOP = {
  rimX: 12.0,
  rimY: 3.12,
  rimZ: -13.72,
  rimRadius: 0.25,
  backboardZ: -13.98,
  backboardHalfW: 0.88,
  backboardMinY: 2.78,
  backboardMaxY: 3.92,
} as const;

export interface BallSimState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  elapsed: number;
  outcome: 'flying' | 'score' | 'saved' | 'miss';
  touchedRim: boolean;
}

const GRAVITY = 9.81;

/** Pure deterministic football kick velocity solver (aimAngleRad in [-0.32..+0.32], power01 in [0..1]). */
export function computeFootballShotVelocity(
  aimAngleRad: number,
  power01: number
): { vx: number; vy: number; vz: number } {
  const clampedAim = Math.max(-0.34, Math.min(0.34, aimAngleRad));
  const p = Math.max(0.15, Math.min(1.0, power01));
  const speed = 10.2 + p * 8.6;
  const loft = 2.0 + p * 3.1;
  return {
    vx: Math.sin(clampedAim) * speed,
    vy: loft,
    vz: -Math.cos(clampedAim) * speed,
  };
}

/** Pure football ball integration with gravity, turf bounce, moving keeper save, posts & goal line detection. */
export function stepFootballBall(
  prev: BallSimState,
  dt: number,
  keeperX: number
): BallSimState {
  if (prev.outcome !== 'flying') return prev;

  const next: BallSimState = {
    ...prev,
    elapsed: prev.elapsed + dt,
  };

  next.vy -= GRAVITY * dt;
  next.x += next.vx * dt;
  next.y += next.vy * dt;
  next.z += next.vz * dt;

  // Turf bounce
  if (next.y < 0.14) {
    next.y = 0.14;
    if (next.vy < -0.5) {
      next.vy = -next.vy * 0.56;
    } else {
      next.vy = 0;
    }
    next.vx *= 0.94;
    next.vz *= 0.94;
  }

  // Goalkeeper save check right in front of goal mouth
  if (
    prev.z > FUTSAL_GOAL.keeperZ &&
    next.z <= FUTSAL_GOAL.keeperZ &&
    Math.abs(next.x - keeperX) <= FUTSAL_GOAL.keeperHalfWidth &&
    next.y <= FUTSAL_GOAL.keeperHeight
  ) {
    next.z = FUTSAL_GOAL.keeperZ + 0.08;
    next.vz = Math.abs(next.vz) * 0.45 + 1.8;
    next.vx += (next.x - keeperX) * 3.5;
    next.vy = Math.max(1.5, Math.abs(next.vy) * 0.45);
    next.outcome = 'saved';
    return next;
  }

  // Goal line plane crossing check
  if (prev.z > FUTSAL_GOAL.zPlane && next.z <= FUTSAL_GOAL.zPlane) {
    const dx = Math.abs(next.x - FUTSAL_GOAL.centerX);
    if (dx <= FUTSAL_GOAL.halfWidth - 0.1 && next.y <= FUTSAL_GOAL.crossbarY - 0.1) {
      // GOAL! Damp inside net
      next.vx *= 0.28;
      next.vz *= 0.25;
      next.outcome = 'score';
      return next;
    }
    // Hit goalpost or crossbar -> rebound outward
    if (
      (dx <= FUTSAL_GOAL.halfWidth + 0.16 && next.y <= FUTSAL_GOAL.crossbarY + 0.16) &&
      (dx >= FUTSAL_GOAL.halfWidth - 0.1 || next.y >= FUTSAL_GOAL.crossbarY - 0.1)
    ) {
      next.vz = Math.abs(next.vz) * 0.52 + 1.2;
      next.vy = Math.abs(next.vy) * 0.45 + 1.4;
      next.touchedRim = true;
      next.outcome = 'miss';
      return next;
    }
    // Wide or over the bar
    next.outcome = 'miss';
    return next;
  }

  if (next.z < FUTSAL_GOAL.zPlane - 1.5 || next.elapsed > 2.8) {
    next.outcome = 'miss';
  }
  return next;
}

/**
 * Pure deterministic basketball arc solver.
 * At `aimNormalized = 0` and `power01 ~ 0.62`, the ball passes cleanly through the exact rim center `(12.0, 3.12, -13.72)`!
 */
export function computeBasketballShotVelocity(
  aimNormalized: number,
  power01: number
): { vx: number; vy: number; vz: number } {
  const aim = Math.max(-1, Math.min(1, aimNormalized));
  const p = Math.max(0.15, Math.min(1.0, power01));
  // Ideal flight time ~0.92s to cover dz = -5.12m and dy = +1.60m -> sweet spot around power = 0.62
  const dzTarget = BASKETBALL_HOOP.rimZ - BASKETBALL_SPOT.z; // -5.12
  const powerScale = 0.72 + (p - 0.62) * 0.62 + 0.28; // = 1.0 at p=0.62
  const tFlight = 0.92;
  const baseVz = dzTarget / tFlight; // -5.565
  const baseVy = (BASKETBALL_HOOP.rimY - BASKETBALL_SPOT.y + 0.5 * GRAVITY * tFlight * tFlight) / tFlight; // ~6.25

  return {
    vx: aim * 2.15,
    vy: baseVy * (0.86 + (p - 0.62) * 0.45 + 0.14),
    vz: baseVz * powerScale,
  };
}

/** Pure basketball step with gravity, backboard rebound, rim ring bounce & downward swish detection. */
export function stepBasketballBall(prev: BallSimState, dt: number): BallSimState {
  if (prev.outcome !== 'flying') return prev;

  const next: BallSimState = {
    ...prev,
    elapsed: prev.elapsed + dt,
  };

  next.vy -= GRAVITY * dt;
  next.x += next.vx * dt;
  next.y += next.vy * dt;
  next.z += next.vz * dt;

  // Backboard plane bounce (Z = -13.98)
  if (
    prev.z > BASKETBALL_HOOP.backboardZ + 0.12 &&
    next.z <= BASKETBALL_HOOP.backboardZ + 0.12 &&
    Math.abs(next.x - BASKETBALL_HOOP.rimX) <= BASKETBALL_HOOP.backboardHalfW &&
    next.y >= BASKETBALL_HOOP.backboardMinY &&
    next.y <= BASKETBALL_HOOP.backboardMaxY
  ) {
    next.z = BASKETBALL_HOOP.backboardZ + 0.13;
    next.vz = Math.abs(next.vz) * 0.52;
    next.vx *= 0.75;
    next.vy *= 0.82;
  }

  // Downward crossing through rim plane Y = 3.12!
  if (prev.y >= BASKETBALL_HOOP.rimY && next.y < BASKETBALL_HOOP.rimY && next.vy < 0) {
    const frac = (prev.y - BASKETBALL_HOOP.rimY) / Math.max(0.0001, prev.y - next.y);
    const crossX = prev.x + (next.x - prev.x) * frac;
    const crossZ = prev.z + (next.z - prev.z) * frac;
    const radial = Math.hypot(crossX - BASKETBALL_HOOP.rimX, crossZ - BASKETBALL_HOOP.rimZ);

    if (radial <= BASKETBALL_HOOP.rimRadius + 0.05) {
      // SWISH / BUCKET!
      next.x = BASKETBALL_HOOP.rimX + (crossX - BASKETBALL_HOOP.rimX) * 0.4;
      next.z = BASKETBALL_HOOP.rimZ + (crossZ - BASKETBALL_HOOP.rimZ) * 0.4;
      next.vx *= 0.2;
      next.vz *= 0.2;
      next.vy = -2.2;
      next.outcome = 'score';
      return next;
    }

    // Clank off outer iron rim!
    if (radial <= BASKETBALL_HOOP.rimRadius + 0.24) {
      const nx = (crossX - BASKETBALL_HOOP.rimX) / Math.max(0.001, radial);
      const nz = (crossZ - BASKETBALL_HOOP.rimZ) / Math.max(0.001, radial);
      next.vx = nx * 2.4;
      next.vz = nz * 2.4;
      next.vy = 2.6;
      next.touchedRim = true;
    }
  }

  // Court floor bounce -> finish attempt
  if (next.y <= 0.14) {
    next.y = 0.14;
    next.vy = Math.abs(next.vy) * 0.52;
    next.outcome = 'miss';
    return next;
  }

  if (next.elapsed > 3.2 || next.z < -16.5) {
    next.outcome = 'miss';
  }
  return next;
}

class SportsSfxEngine {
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

  public playKick(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playShoot(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playScoreCheer(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.001, now + i * 0.065);
      gain.gain.linearRampToValueAtTime(0.11, now + i * 0.065 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.36);
    });
  }

  public playMissThud(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.22);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }
}

const sportsSfx = new SportsSfxEngine();

export interface MiniGameCameraPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

/**
 * Interactive 3D Solo Football (penalty shootout vs moving keeper) & Solo Basketball (free-throw swish)
 * mounted cleanly in Boys' Courtyard, unlocked once the player completes the exhibition guide / sits in Avicenna Hall!
 */
export class CourtyardMiniGameController {
  public readonly root = new THREE.Group();
  public readonly footballStarterHitbox: THREE.Mesh;
  public readonly basketballStarterHitbox: THREE.Mesh;

  private readonly footballRingMat: THREE.MeshBasicMaterial;
  private readonly basketballRingMat: THREE.MeshBasicMaterial;
  private readonly footballStarterBall: THREE.Mesh;
  private readonly basketballStarterBall: THREE.Mesh;

  private readonly activeGroup = new THREE.Group();
  private readonly activeSoccerBall: THREE.Mesh;
  private readonly activeBasketBall: THREE.Mesh;
  private readonly goalkeeperGroup = new THREE.Group();
  private readonly keeperFallbackGroup = new THREE.Group();
  private keeperVrm: VRM | null = null;
  private keeperVrmLoading = false;
  private keeperDiveTilt = 0;
  private readonly aimDots: THREE.Mesh[] = [];
  private readonly aimDotMat: THREE.MeshBasicMaterial;

  private mode: MiniGameMode = 'none';
  private phase: 'aiming' | 'flying' | 'result' = 'aiming';
  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private attempts = 0;
  private aimNormalized = 0;
  private power = 0.62;
  private powerDir = 1;
  private powerOscillating = true;
  private feedbackKind: MiniGameFeedbackKind = 'idle';
  private feedbackText = '';
  private resultTimer = 0;
  private keeperX: number = FUTSAL_GOAL.centerX;
  private unlocked = false;

  private ballState: BallSimState | null = null;
  private onSnapshot?: (snap: MiniGameSnapshot) => void;
  private onSportPlayed?: (sport: 'football' | 'basketball') => void;
  private lastEmitKey = '';

  constructor(
    onSnapshot?: (snap: MiniGameSnapshot) => void,
    onSportPlayed?: (sport: 'football' | 'basketball') => void
  ) {
    this.onSnapshot = onSnapshot;
    this.onSportPlayed = onSportPlayed;
    this.root.name = 'courtyard_mini_games';

    // 1. Starter floor rings & clickable 3D balls on Boys' Futsal Pitch & Basketball Court
    const ringGeo = new THREE.RingGeometry(0.55, 0.78, 28);
    ringGeo.rotateX(-Math.PI / 2);

    this.footballRingMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fRing = new THREE.Mesh(ringGeo, this.footballRingMat);
    fRing.position.set(FUTSAL_SPOT.x, 0.04, FUTSAL_SPOT.z);
    this.root.add(fRing);

    this.footballStarterBall = this.createSoccerBallMesh();
    this.footballStarterBall.position.set(FUTSAL_SPOT.x, 0.15, FUTSAL_SPOT.z);
    this.root.add(this.footballStarterBall);

    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.footballStarterHitbox = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.3, 12), hitMat);
    this.footballStarterHitbox.position.set(FUTSAL_SPOT.x, 0.65, FUTSAL_SPOT.z);
    this.root.add(this.footballStarterHitbox);

    this.basketballRingMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bRing = new THREE.Mesh(ringGeo, this.basketballRingMat);
    bRing.position.set(BASKETBALL_SPOT.x, 0.04, BASKETBALL_SPOT.z);
    this.root.add(bRing);

    this.basketballStarterBall = this.createBasketballMesh();
    this.basketballStarterBall.position.set(BASKETBALL_SPOT.x, 0.16, BASKETBALL_SPOT.z);
    this.root.add(this.basketballStarterBall);

    this.basketballStarterHitbox = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.3, 12), hitMat);
    this.basketballStarterHitbox.position.set(BASKETBALL_SPOT.x, 0.65, BASKETBALL_SPOT.z);
    this.root.add(this.basketballStarterHitbox);

    // 2. Active mini-game 3D props (flying balls, animated goalkeeper dummy, dotted trajectory preview)
    this.activeGroup.visible = false;
    this.root.add(this.activeGroup);

    this.activeSoccerBall = this.createSoccerBallMesh();
    this.activeGroup.add(this.activeSoccerBall);

    this.activeBasketBall = this.createBasketballMesh();
    this.activeGroup.add(this.activeBasketBall);

    this.buildGoalkeeper();
    this.activeGroup.add(this.goalkeeperGroup);

    const dotGeo = new THREE.SphereGeometry(0.055, 10, 8);
    this.aimDotMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
    });
    for (let i = 0; i < 14; i++) {
      const dot = new THREE.Mesh(dotGeo, this.aimDotMat);
      dot.visible = false;
      this.activeGroup.add(dot);
      this.aimDots.push(dot);
    }
  }

  private createSoccerBallMesh(): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#0f172a';
      for (let y = 8; y < 64; y += 22) {
        for (let x = (y % 44 === 8 ? 8 : 22); x < 128; x += 28) {
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 18, 14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 })
    );
    mesh.castShadow = true;
    return mesh;
  }

  private createBasketballMesh(): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, 0, 128, 64);
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.lineTo(128, 32);
      ctx.moveTo(32, 0);
      ctx.lineTo(32, 64);
      ctx.moveTo(96, 0);
      ctx.lineTo(96, 64);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 18, 14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
    );
    mesh.castShadow = true;
    return mesh;
  }

  private buildGoalkeeper(): void {
    const jerseyMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.6 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.6 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 });

    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.62, 10), shortsMat);
    leftLeg.position.set(-0.12, 0.31, 0);
    this.keeperFallbackGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.62, 10), shortsMat);
    rightLeg.position.set(0.12, 0.31, 0);
    this.keeperFallbackGroup.add(rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.2), jerseyMat);
    torso.position.y = 0.88;
    this.keeperFallbackGroup.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
    head.position.y = 1.32;
    this.keeperFallbackGroup.add(head);

    const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 6, 8), jerseyMat);
    lArm.position.set(-0.34, 1.02, 0.04);
    lArm.rotation.z = 1.15;
    this.keeperFallbackGroup.add(lArm);

    const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 6, 8), jerseyMat);
    rArm.position.set(0.34, 1.02, 0.04);
    rArm.rotation.z = -1.15;
    this.keeperFallbackGroup.add(rArm);

    const lGlove = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), gloveMat);
    lGlove.position.set(-0.52, 1.1, 0.06);
    this.keeperFallbackGroup.add(lGlove);

    const rGlove = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), gloveMat);
    rGlove.position.set(0.52, 1.1, 0.06);
    this.keeperFallbackGroup.add(rGlove);

    this.goalkeeperGroup.add(this.keeperFallbackGroup);
    this.goalkeeperGroup.position.set(FUTSAL_GOAL.centerX, 0, FUTSAL_GOAL.keeperZ);
  }

  public async loadGoalkeeperVrm(): Promise<void> {
    if (this.keeperVrm || this.keeperVrmLoading) return;
    this.keeperVrmLoading = true;
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    try {
      const gltf = await loader.loadAsync('./vrm/tech_lead.vrm');
      const vrm = gltf.userData.vrm as VRM | undefined;
      if (!vrm) return;

      try {
        VRMUtils.rotateVRM0(vrm);
      } catch {
        // VRM 1.0 already faces +Z toward the penalty spot
      }

      vrm.scene.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(vrm.scene);
      const rawH = Math.max(0.1, rawBox.max.y - rawBox.min.y);
      const rawW = Math.max(rawBox.max.x - rawBox.min.x, rawBox.max.z - rawBox.min.z);
      const isChibi = rawW / rawH > 0.44;
      const targetHeight = isChibi ? 1.38 : 1.66;
      const scale = targetHeight / rawH;
      vrm.scene.scale.setScalar(scale);

      vrm.scene.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(vrm.scene);
      vrm.scene.position.y = -scaledBox.min.y;
      normalizeVrmLighting(vrm, { emissiveFloor: 0.34 });

      this.keeperVrm = vrm;
      this.keeperFallbackGroup.visible = false;
      this.goalkeeperGroup.add(vrm.scene);
    } catch {
      // Keep clean stylized fallback visible if VRM fails to load
    } finally {
      this.keeperVrmLoading = false;
    }
  }

  public setUnlocked(unlocked: boolean): void {
    this.unlocked = unlocked;
  }

  public getMode(): MiniGameMode {
    return this.mode;
  }

  public getSnapshot(): MiniGameSnapshot {
    return {
      mode: this.mode,
      phase: this.phase,
      score: this.score,
      streak: this.streak,
      bestStreak: this.bestStreak,
      attempts: this.attempts,
      aimNormalized: this.aimNormalized,
      power: this.power,
      feedbackKind: this.feedbackKind,
      feedbackText: this.feedbackText,
    };
  }

  public start(mode: 'football' | 'basketball'): MiniGameCameraPose {
    this.mode = mode;
    this.phase = 'aiming';
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.attempts = 0;
    this.aimNormalized = 0;
    this.power = mode === 'basketball' ? 0.62 : 0.68;
    this.powerDir = 1;
    this.powerOscillating = true;
    this.feedbackKind = 'idle';
    this.feedbackText =
      mode === 'football'
        ? 'جهت را تنظیم کن و دکمه شوت (یا Space) را بزن!'
        : 'نشانه را روی حلقه بگیر و در ناحیه سبز پرتاب کن!';
    this.resultTimer = 0;
    this.ballState = null;

    this.activeGroup.visible = true;
    this.footballStarterBall.visible = mode !== 'football';
    this.basketballStarterBall.visible = mode !== 'basketball';
    this.activeSoccerBall.visible = mode === 'football';
    this.activeBasketBall.visible = mode === 'basketball';
    this.goalkeeperGroup.visible = mode === 'football';

    if (mode === 'football') {
      this.activeSoccerBall.position.set(FUTSAL_SPOT.x, FUTSAL_SPOT.y, FUTSAL_SPOT.z);
    } else {
      this.activeBasketBall.position.set(BASKETBALL_SPOT.x, BASKETBALL_SPOT.y, BASKETBALL_SPOT.z);
    }

    this.onSportPlayed?.(mode);
    this.emitSnapshot(true);
    return this.getCameraPose();
  }

  public stop(): void {
    if (this.mode === 'none') return;
    this.mode = 'none';
    this.phase = 'aiming';
    this.ballState = null;
    this.activeGroup.visible = false;
    this.footballStarterBall.visible = true;
    this.basketballStarterBall.visible = true;
    this.aimDots.forEach((d) => {
      d.visible = false;
    });
    this.emitSnapshot(true);
  }

  public getCameraPose(): MiniGameCameraPose {
    if (this.mode === 'football') {
      return {
        x: FUTSAL_SPOT.x,
        y: 1.56,
        z: FUTSAL_SPOT.z + 2.35,
        yaw: 0,
        pitch: -0.05,
      };
    }
    return {
      x: BASKETBALL_SPOT.x,
      y: 1.66,
      z: BASKETBALL_SPOT.z + 1.95,
      yaw: 0,
      pitch: 0.21,
    };
  }

  public nudgeAim(delta: number): void {
    if (this.mode === 'none' || this.phase !== 'aiming') return;
    this.aimNormalized = Math.max(-1, Math.min(1, this.aimNormalized + delta));
    this.emitSnapshot(false);
  }

  public setAim(value: number): void {
    if (this.mode === 'none' || this.phase !== 'aiming') return;
    this.aimNormalized = Math.max(-1, Math.min(1, value));
    this.emitSnapshot(false);
  }

  public setPower(value: number): void {
    if (this.mode === 'none' || this.phase !== 'aiming') return;
    this.powerOscillating = false;
    this.power = Math.max(0.15, Math.min(1.0, value));
    this.emitSnapshot(false);
  }

  public shoot(): boolean {
    if (this.mode === 'none' || this.phase !== 'aiming') return false;
    this.phase = 'flying';
    this.attempts += 1;
    this.feedbackKind = 'idle';
    this.feedbackText = '';

    if (this.mode === 'football') {
      const vel = computeFootballShotVelocity(this.aimNormalized * 0.28, this.power);
      this.ballState = {
        x: FUTSAL_SPOT.x,
        y: FUTSAL_SPOT.y,
        z: FUTSAL_SPOT.z,
        vx: vel.vx,
        vy: vel.vy,
        vz: vel.vz,
        elapsed: 0,
        outcome: 'flying',
        touchedRim: false,
      };
      sportsSfx.playKick();
    } else {
      const vel = computeBasketballShotVelocity(this.aimNormalized, this.power);
      this.ballState = {
        x: BASKETBALL_SPOT.x,
        y: BASKETBALL_SPOT.y,
        z: BASKETBALL_SPOT.z,
        vx: vel.vx,
        vy: vel.vy,
        vz: vel.vz,
        elapsed: 0,
        outcome: 'flying',
        touchedRim: false,
      };
      sportsSfx.playShoot();
    }
    this.emitSnapshot(true);
    return true;
  }

  private updateAimArc(): void {
    const show = this.mode !== 'none' && this.phase === 'aiming';
    if (!show) {
      this.aimDots.forEach((d) => {
        d.visible = false;
      });
      return;
    }

    if (this.mode === 'football') {
      this.aimDotMat.color.setHex(0x38bdf8);
      const vel = computeFootballShotVelocity(this.aimNormalized * 0.28, this.power);
      for (let i = 0; i < this.aimDots.length; i++) {
        const t = (i + 1) * 0.045;
        const x = FUTSAL_SPOT.x + vel.vx * t;
        const y = Math.max(0.12, FUTSAL_SPOT.y + vel.vy * t - 0.5 * GRAVITY * t * t);
        const z = FUTSAL_SPOT.z + vel.vz * t;
        const dot = this.aimDots[i];
        dot.position.set(x, y, z);
        dot.scale.setScalar(1.0 - i * 0.04);
        dot.visible = z > FUTSAL_GOAL.zPlane;
      }
    } else {
      // Match the exact green sweet-spot zone (0.54..0.72) of MiniGameHud!
      const inSweetSpot = this.power >= 0.54 && this.power <= 0.72;
      this.aimDotMat.color.setHex(inSweetSpot ? 0x4ade80 : 0xf59e0b);
      const vel = computeBasketballShotVelocity(this.aimNormalized, this.power);
      for (let i = 0; i < this.aimDots.length; i++) {
        const t = (i + 1) * 0.058;
        const x = BASKETBALL_SPOT.x + vel.vx * t;
        const y = Math.max(0.14, BASKETBALL_SPOT.y + vel.vy * t - 0.5 * GRAVITY * t * t);
        const z = BASKETBALL_SPOT.z + vel.vz * t;
        const dot = this.aimDots[i];
        dot.position.set(x, y, z);
        dot.scale.setScalar(1.0 - i * 0.035);
        dot.visible = z > BASKETBALL_HOOP.backboardZ;
      }
    }
  }

  public update(dt: number, elapsed: number, steerAxis = 0): void {
    // Animate subtle starter floor rings & hover bounce in Boys' Courtyard
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.0);
    this.footballRingMat.opacity = this.unlocked ? 0.55 + pulse * 0.35 : 0.2;
    this.basketballRingMat.opacity = this.unlocked ? 0.55 + pulse * 0.35 : 0.2;
    if (this.mode !== 'football') {
      this.footballStarterBall.position.y = 0.15 + (this.unlocked ? Math.abs(Math.sin(elapsed * 2.6)) * 0.08 : 0);
      this.footballStarterBall.rotation.y = elapsed * 0.9;
    }
    if (this.mode !== 'basketball') {
      this.basketballStarterBall.position.y = 0.16 + (this.unlocked ? Math.abs(Math.sin(elapsed * 2.9 + 1)) * 0.1 : 0);
      this.basketballStarterBall.rotation.y = -elapsed * 1.0;
    }

    if (this.mode === 'none') return;

    // Move & animate VRM goalkeeper smoothly side-to-side during football
    if (this.mode === 'football') {
      const patrolSpeed = 1.45 + Math.min(0.8, this.streak * 0.12);
      const targetKeeperX = FUTSAL_GOAL.centerX + Math.sin(elapsed * patrolSpeed) * 1.02;
      const velX = (targetKeeperX - this.keeperX) * 8;
      this.keeperX = expDamp(this.keeperX, targetKeeperX, 8, dt);
      this.goalkeeperGroup.position.x = this.keeperX;
      this.goalkeeperGroup.position.y = Math.abs(Math.sin(elapsed * 5.2)) * 0.05;

      const diveTarget =
        this.feedbackKind === 'saved' && this.phase === 'result'
          ? Math.max(-0.48, Math.min(0.48, -velX * 0.12))
          : Math.max(-0.14, Math.min(0.14, -velX * 0.04));
      this.keeperDiveTilt = expDamp(this.keeperDiveTilt, diveTarget, 8, dt);
      this.goalkeeperGroup.rotation.z = this.keeperDiveTilt;

      if (this.keeperVrm) {
        const hum = this.keeperVrm.humanoid;
        const lUpper = hum?.getNormalizedBoneNode('leftUpperArm');
        const rUpper = hum?.getNormalizedBoneNode('rightUpperArm');
        const lLower = hum?.getNormalizedBoneNode('leftLowerArm');
        const rLower = hum?.getNormalizedBoneNode('rightLowerArm');
        const spine = hum?.getNormalizedBoneNode('spine');
        const head = hum?.getNormalizedBoneNode('head');
        const armWave = Math.sin(elapsed * 4.2) * 0.12;
        if (lUpper) {
          lUpper.rotation.z = -0.35 + armWave;
          lUpper.rotation.x = -0.32;
        }
        if (rUpper) {
          rUpper.rotation.z = 0.35 - armWave;
          rUpper.rotation.x = -0.32;
        }
        if (lLower) lLower.rotation.y = -0.25;
        if (rLower) rLower.rotation.y = 0.25;
        if (spine) spine.rotation.x = 0.12;
        if (head) {
          const trackBallX = (this.ballState?.x ?? FUTSAL_SPOT.x) - this.keeperX;
          head.rotation.y = Math.max(-0.48, Math.min(0.48, Math.atan2(trackBallX, 6.5)));
        }
        if (this.keeperVrm.expressionManager) {
          this.keeperVrm.expressionManager.setValue(
            'happy',
            this.feedbackKind === 'saved' && this.phase === 'result' ? 0.85 : 0.15
          );
        }
        this.keeperVrm.update(dt);
      }
    }

    if (this.phase === 'aiming') {
      if (Math.abs(steerAxis) > 0.01) {
        this.aimNormalized = Math.max(-1, Math.min(1, this.aimNormalized + steerAxis * dt * 1.15));
      }
      if (this.powerOscillating) {
        const oscSpeed = this.mode === 'basketball' ? 0.85 : 1.05;
        this.power += this.powerDir * oscSpeed * dt;
        if (this.power >= 0.96) {
          this.power = 0.96;
          this.powerDir = -1;
        } else if (this.power <= 0.28) {
          this.power = 0.28;
          this.powerDir = 1;
        }
      }
      this.updateAimArc();
      this.emitSnapshot(false);
    } else if (this.phase === 'flying' && this.ballState) {
      this.aimDots.forEach((d) => {
        d.visible = false;
      });
      const prev = this.ballState;
      const next =
        this.mode === 'football'
          ? stepFootballBall(prev, dt, this.keeperX)
          : stepBasketballBall(prev, dt);
      this.ballState = next;

      const mesh = this.mode === 'football' ? this.activeSoccerBall : this.activeBasketBall;
      mesh.position.set(next.x, next.y, next.z);
      mesh.rotation.x -= dt * 11;
      mesh.rotation.z += next.vx * dt * 1.4;

      if (next.outcome !== 'flying') {
        this.phase = 'result';
        this.resultTimer = 1.25;
        if (next.outcome === 'score') {
          this.score += 1;
          this.streak += 1;
          this.bestStreak = Math.max(this.bestStreak, this.streak);
          this.feedbackKind = 'score';
          this.feedbackText =
            this.mode === 'football' ? 'گل فوق‌العاده! ⚽' : 'سوئیش عالی! توپ رفت توی سبد! 🏀';
          sportsSfx.playScoreCheer();
        } else if (next.outcome === 'saved') {
          this.streak = 0;
          this.feedbackKind = 'saved';
          this.feedbackText = 'دروازه‌بان توپ را مهار کرد! دوباره شوت بزن';
          sportsSfx.playMissThud();
        } else {
          this.streak = 0;
          this.feedbackKind = next.touchedRim ? 'rim' : 'miss';
          this.feedbackText = next.touchedRim
            ? this.mode === 'football'
              ? 'توپ به تیرک دروازه خورد!'
              : 'توپ به حلقه خورد و بیرون افتاد!'
            : 'بیرون رفت! کمی دقیق‌تر نشانه بگیر';
          sportsSfx.playMissThud();
        }
        this.emitSnapshot(true);
      }
    } else if (this.phase === 'result') {
      // Gentle post-shot roll
      if (this.ballState) {
        const mesh = this.mode === 'football' ? this.activeSoccerBall : this.activeBasketBall;
        this.ballState.vy -= GRAVITY * dt;
        this.ballState.x += this.ballState.vx * dt;
        this.ballState.y = Math.max(0.14, this.ballState.y + this.ballState.vy * dt);
        this.ballState.z += this.ballState.vz * dt;
        this.ballState.vx *= 0.92;
        this.ballState.vz *= 0.92;
        mesh.position.set(this.ballState.x, this.ballState.y, this.ballState.z);
      }

      this.resultTimer -= dt;
      if (this.resultTimer <= 0) {
        this.phase = 'aiming';
        this.ballState = null;
        this.powerOscillating = true;
        if (this.mode === 'football') {
          this.activeSoccerBall.position.set(FUTSAL_SPOT.x, FUTSAL_SPOT.y, FUTSAL_SPOT.z);
        } else {
          this.activeBasketBall.position.set(BASKETBALL_SPOT.x, BASKETBALL_SPOT.y, BASKETBALL_SPOT.z);
        }
        this.emitSnapshot(true);
      }
    }
  }

  private emitSnapshot(force: boolean): void {
    const snap = this.getSnapshot();
    const key = `${snap.mode}:${snap.phase}:${snap.score}:${snap.streak}:${snap.attempts}:${Math.round(snap.aimNormalized * 20)}:${Math.round(snap.power * 25)}:${snap.feedbackKind}`;
    if (!force && key === this.lastEmitKey) return;
    this.lastEmitKey = key;
    this.onSnapshot?.(snap);
  }
}

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm';
import { normalizeVrmLighting } from './vrmLighting';
import { expDamp } from './physics';
import type { BuffetItemConfig, BuffetItemId, HeldSnackState } from './types';

export const BUFFET_ITEMS: BuffetItemConfig[] = [
  {
    id: 'donut',
    name: 'دونات شکلاتی بوفه',
    subtitle: 'دونات تازه با روکش شکلات داغ و ترافل رنگی',
    cost: 10,
    maxBites: 3,
    actionVerb: 'گاز بزن!',
    accentHex: '#f59e0b',
  },
  {
    id: 'sandwich',
    name: 'ساندویچ گرم مدرسه',
    subtitle: 'ساندویچ خانگی برشته با پنیر، کاهو و گوجه‌فرنگی تازه',
    cost: 15,
    maxBites: 3,
    actionVerb: 'گاز بزن!',
    accentHex: '#ef4444',
  },
  {
    id: 'juice',
    name: 'آبمیوه طبیعی پرتقال',
    subtitle: 'لیوان خنک آب پرتقال تازه با نی راه‌راه',
    cost: 5,
    maxBites: 3,
    actionVerb: 'بنوش!',
    accentHex: '#fb923c',
  },
];

export function getBuffetItemById(id: BuffetItemId): BuffetItemConfig {
  return BUFFET_ITEMS.find((item) => item.id === id) ?? BUFFET_ITEMS[0];
}

class BuffetSfxEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public playCashRegister(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [880, 1174.66, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.055 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.055 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.26);
    });
  }

  public playCrunch(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Two snappy filtered-noise crunch bursts!
    [0, 0.11].forEach((offset, idx) => {
      const dur = 0.095;
      const sampleCount = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        const env = Math.pow(1 - i / sampleCount, 1.5);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(idx === 0 ? 1180 : 1520, now + offset);
      filter.Q.setValueAtTime(1.8, now + offset);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now + offset);
    });
  }

  public playSip(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.26);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playFinishedChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.075, now + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.06 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.3);
    });
  }
}

export const buffetSfx = new BuffetSfxEngine();

/**
 * Loads a real VRM character (`./vrm/defender.vrm`) as the friendly Donut Buffet shopkeeper
 * behind the serving window, with idle breathing, customer head-tracking, and greeting waves.
 */
export class BuffetVendorController {
  public readonly root = new THREE.Group();
  private vrm: VRM | null = null;
  private fallbackGroup: THREE.Group;
  private fallbackRightArm: THREE.Object3D;
  private fallbackHead: THREE.Object3D;
  private waveTimer = 0;
  private lookYaw = 0;
  private disposed = false;

  constructor(anchor: [number, number, number]) {
    this.root.name = 'buffet_vrm_vendor';
    // Raised slightly inside the booth so chibi VRM torso, head & waving hand appear right in the serving window!
    this.root.position.set(anchor[0], anchor[1] + 0.14, anchor[2]);
    // Face North (-Z) directly out of the serving window into Boys' Courtyard
    this.root.rotation.y = Math.PI;

    const fb = this.buildFallbackVendor();
    this.fallbackGroup = fb.group;
    this.fallbackRightArm = fb.rightArm;
    this.fallbackHead = fb.head;
    this.root.add(this.fallbackGroup);
  }

  private buildFallbackVendor(): {
    group: THREE.Group;
    rightArm: THREE.Object3D;
    head: THREE.Object3D;
  } {
    const group = new THREE.Group();
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.65 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.8 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.52, 12), apronMat);
    torso.position.y = 0.64;
    group.add(torso);

    const head = new THREE.Group();
    head.position.y = 1.05;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), skinMat);
    head.add(skull);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 12), apronMat);
    cap.position.y = 0.12;
    head.add(cap);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    hair.position.y = 0.03;
    head.add(hair);
    group.add(head);

    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 6, 8), shirtMat);
    leftArm.position.set(-0.24, 0.72, 0.04);
    leftArm.rotation.z = 0.24;
    group.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.24, 0.82, 0.04);
    const rightLimb = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 6, 8), shirtMat);
    rightLimb.position.y = -0.14;
    rightArm.add(rightLimb);
    group.add(rightArm);

    return { group, rightArm, head };
  }

  public async loadVrm(): Promise<void> {
    if (this.disposed) return;
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    try {
      const gltf = await loader.loadAsync('./vrm/defender.vrm');
      if (this.disposed) return;
      const vrm = gltf.userData.vrm as VRM | undefined;
      if (!vrm) return;

      try {
        VRMUtils.rotateVRM0(vrm);
      } catch {
        // VRM 1.0 already faces +Z
      }

      vrm.scene.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(vrm.scene);
      const rawH = Math.max(0.1, rawBox.max.y - rawBox.min.y);
      const rawW = Math.max(rawBox.max.x - rawBox.min.x, rawBox.max.z - rawBox.min.z);
      const isChibi = rawW / rawH > 0.44;
      const targetHeight = isChibi ? 1.24 : 1.56;
      const scale = targetHeight / rawH;
      vrm.scene.scale.setScalar(scale);

      vrm.scene.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(vrm.scene);
      // Align feet cleanly onto behind-counter platform
      vrm.scene.position.y = -scaledBox.min.y + (isChibi ? 0.06 : -0.14);

      normalizeVrmLighting(vrm, { emissiveFloor: 0.36 });

      this.vrm = vrm;
      this.fallbackGroup.visible = false;
      this.root.add(vrm.scene);
    } catch {
      // Keep clean stylized procedural fallback visible if VRM unavailable
    }
  }

  public triggerGreetingWave(): void {
    this.waveTimer = 2.4;
  }

  public update(dt: number, elapsed: number, playerX: number, playerZ: number): void {
    if (this.disposed) return;
    if (this.waveTimer > 0) {
      this.waveTimer = Math.max(0, this.waveTimer - dt);
    }

    const dx = playerX - this.root.position.x;
    const dz = playerZ - this.root.position.z;
    const dist = Math.hypot(dx, dz);
    const customerNear = dist < 6.5 && dz < 0.8;
    const desiredHeadYaw = customerNear
      ? Math.max(-0.55, Math.min(0.55, Math.atan2(-dx, Math.max(0.6, -dz))))
      : Math.sin(elapsed * 0.55) * 0.16;
    this.lookYaw = expDamp(this.lookYaw, desiredHeadYaw, 5.5, dt);

    const waving = this.waveTimer > 0 || (customerNear && Math.sin(elapsed * 0.65) > 0.55);
    const waveOsc = Math.sin(elapsed * 7.2) * 0.34;
    const breathe = Math.sin(elapsed * 2.1) * 0.03;

    if (this.vrm) {
      const hum = this.vrm.humanoid;
      const head = hum?.getNormalizedBoneNode('head');
      const spine = hum?.getNormalizedBoneNode('spine');
      const rUpper = hum?.getNormalizedBoneNode('rightUpperArm');
      const rLower = hum?.getNormalizedBoneNode('rightLowerArm');
      const lUpper = hum?.getNormalizedBoneNode('leftUpperArm');
      const lLower = hum?.getNormalizedBoneNode('leftLowerArm');

      if (head) {
        head.rotation.y = this.lookYaw;
        head.rotation.x = Math.sin(elapsed * 1.4) * 0.04;
      }
      if (spine) {
        spine.rotation.x = breathe;
      }
      if (lUpper) {
        lUpper.rotation.z = -1.12;
        lUpper.rotation.x = 0.22;
      }
      if (lLower) {
        lLower.rotation.y = -0.35;
      }
      if (rUpper) {
        if (waving) {
          rUpper.rotation.z = expDamp(rUpper.rotation.z, 0.32 + waveOsc * 0.45, 9, dt);
          rUpper.rotation.x = expDamp(rUpper.rotation.x, -0.58, 9, dt);
        } else {
          rUpper.rotation.z = expDamp(rUpper.rotation.z, 1.08, 7, dt);
          rUpper.rotation.x = expDamp(rUpper.rotation.x, 0.18, 7, dt);
        }
      }
      if (rLower) {
        rLower.rotation.z = waving ? 0.55 + waveOsc * 0.6 : 0.25;
      }

      if (this.vrm.expressionManager) {
        this.vrm.expressionManager.setValue('happy', customerNear || this.waveTimer > 0 ? 0.72 : 0.25);
        const blink = Math.sin(elapsed * 0.85) > 0.96 ? 1 : 0;
        this.vrm.expressionManager.setValue('blink', blink);
      }
      this.vrm.update(dt);
    } else {
      this.fallbackHead.rotation.y = this.lookYaw;
      this.fallbackRightArm.rotation.z = waving ? 2.4 + waveOsc : -0.22;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.vrm = null;
  }
}

interface CrumbParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

/**
 * First-person camera-mounted 3D edible snack controller.
 * Renders a detailed 3D Chocolate Donut, School Sandwich, or Orange Juice cup in hand,
 * animates real bite/sip lifts to the mouth, progressively shrinks/empties the food,
 * bursts 3D crumbs/droplets, and triggers WebAudio crunch/sip SFX.
 */
export class FirstPersonSnackController {
  public readonly root = new THREE.Group();
  private readonly holder = new THREE.Group();
  private readonly crumbGroup = new THREE.Group();
  private foodMeshGroup: THREE.Group | null = null;
  private crumbs: CrumbParticle[] = [];

  private currentItem: BuffetItemConfig | null = null;
  private bitesLeft = 0;
  private eatAnimTimer = 0;
  private eatAnimDuration = 0.58;
  private biteCommittedInAnim = false;
  private suppressed = false;
  private onStateChange?: (state: HeldSnackState | null) => void;
  private onFinished?: (item: BuffetItemConfig) => void;

  private readonly restPos = new THREE.Vector3(0.25, -0.21, -0.48);
  private readonly mouthPos = new THREE.Vector3(0.05, -0.11, -0.29);

  constructor(
    onStateChange?: (state: HeldSnackState | null) => void,
    onFinished?: (item: BuffetItemConfig) => void
  ) {
    this.onStateChange = onStateChange;
    this.onFinished = onFinished;
    this.root.name = 'fp_edible_snack_rig';
    this.holder.position.copy(this.restPos);
    this.holder.scale.setScalar(0.76);
    this.root.add(this.holder);
    this.root.add(this.crumbGroup);
    this.root.visible = false;
  }

  public setSuppressed(hidden: boolean): void {
    this.suppressed = hidden;
    if (hidden) {
      this.root.visible = false;
    } else if (this.currentItem || this.crumbs.length > 0) {
      this.root.visible = true;
    }
  }

  public getState(): HeldSnackState | null {
    if (!this.currentItem || this.bitesLeft <= 0) return null;
    return {
      itemId: this.currentItem.id,
      name: this.currentItem.name,
      bitesLeft: this.bitesLeft,
      maxBites: this.currentItem.maxBites,
      actionVerb: this.currentItem.actionVerb,
      isEating: this.eatAnimTimer > 0,
    };
  }

  public equip(itemId: BuffetItemId): void {
    const item = getBuffetItemById(itemId);
    this.currentItem = item;
    this.bitesLeft = item.maxBites;
    this.eatAnimTimer = 0;
    this.biteCommittedInAnim = false;
    this.rebuildFoodGeometry();
    this.root.visible = true;
    buffetSfx.playCashRegister();
    this.emitState();
  }

  public clear(): void {
    this.currentItem = null;
    this.bitesLeft = 0;
    this.eatAnimTimer = 0;
    this.biteCommittedInAnim = false;
    this.disposeFoodMeshes();
    this.root.visible = false;
    this.emitState();
  }

  public takeBite(): boolean {
    if (!this.currentItem || this.bitesLeft <= 0 || this.eatAnimTimer > 0) return false;
    this.eatAnimTimer = this.eatAnimDuration;
    this.biteCommittedInAnim = false;
    this.emitState();
    return true;
  }

  private emitState(): void {
    this.onStateChange?.(this.getState());
  }

  private disposeFoodMeshes(): void {
    if (!this.foodMeshGroup) return;
    this.foodMeshGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.holder.remove(this.foodMeshGroup);
    this.foodMeshGroup = null;
  }

  private rebuildFoodGeometry(): void {
    this.disposeFoodMeshes();
    if (!this.currentItem || this.bitesLeft <= 0) return;

    const grp = new THREE.Group();
    const frac = this.bitesLeft / this.currentItem.maxBites; // 1.0 -> 0.67 -> 0.33

    if (this.currentItem.id === 'donut') {
      // Progressive eaten torus arc facing viewer (+Z glossy chocolate side clearly visible!)
      const arc =
        this.bitesLeft === 3
          ? Math.PI * 2
          : this.bitesLeft === 2
            ? Math.PI * 1.44
            : Math.PI * 0.86;
      const missingArc = Math.PI * 2 - arc;
      // Rotate bite gap directly onto the upper-left mouth edge!
      const startAngleOffset = Math.PI * 0.72 + missingArc * 0.5;
      const doughMat = new THREE.MeshStandardMaterial({ color: 0xe6a856, roughness: 0.72 });
      const glazeMat = new THREE.MeshStandardMaterial({
        color: 0x4a2511,
        roughness: 0.24,
        metalness: 0.08,
      });

      const dough = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.028, 12, 24, arc), doughMat);
      dough.rotation.z = startAngleOffset;
      grp.add(dough);

      const glaze = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0245, 10, 22, arc), glazeMat);
      glaze.rotation.z = startAngleOffset;
      glaze.position.z = 0.011;
      grp.add(glaze);

      // Sprinkles seated squarely on the front (+Z) chocolate glaze face — never in the hole!
      const sprinkleColors = [0xfef08a, 0xf472b6, 0x38bdf8, 0x4ade80, 0xffffff];
      const sprinkleCount = Math.round(14 * frac);
      for (let i = 0; i < sprinkleCount; i++) {
        const ang = startAngleOffset + (i / Math.max(1, sprinkleCount)) * arc * 0.9 + 0.08;
        const sp = new THREE.Mesh(
          new THREE.BoxGeometry(0.011, 0.0038, 0.0038),
          new THREE.MeshStandardMaterial({
            color: sprinkleColors[i % sprinkleColors.length],
            roughness: 0.32,
          })
        );
        const r = 0.068 + ((i % 3) - 1) * 0.01;
        sp.position.set(Math.cos(ang) * r, Math.sin(ang) * r, 0.033);
        sp.rotation.set(0, 0, ang + 0.65);
        grp.add(sp);
      }
      // Slight natural tilt toward viewer's eyes & left mouth direction
      grp.rotation.set(-0.32, -0.34, 0.12);
    } else if (this.currentItem.id === 'sandwich') {
      // Multi-layer sesame school sandwich held by paper-wrapped LOWER-RIGHT end (+X),
      // while the appetizing open fillings & toasted bun point UP-LEFT (-X) toward your mouth!
      const fullLen = 0.185;
      const len = fullLen * (0.38 + 0.62 * frac);
      // Anchor right (+X) wrapped end fixed in your hand so bites clearly disappear from the left mouth end!
      const rightAnchorX = fullLen * 0.42;
      const centerX = rightAnchorX - len * 0.5;

      const breadMat = new THREE.MeshStandardMaterial({ color: 0xdfa255, roughness: 0.78 });
      const sesameMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
      const lettuceMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 });
      const tomatoMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.42 });
      const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
      const pattyMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.75 });
      const wrapMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });

      const bottomBun = new THREE.Mesh(new THREE.BoxGeometry(len, 0.024, 0.078), breadMat);
      bottomBun.position.set(centerX, -0.024, 0);
      grp.add(bottomBun);

      const patty = new THREE.Mesh(new THREE.BoxGeometry(len * 0.94, 0.016, 0.074), pattyMat);
      patty.position.set(centerX - len * 0.02, -0.004, 0);
      grp.add(patty);

      const cheese = new THREE.Mesh(new THREE.BoxGeometry(len * 0.92, 0.006, 0.08), cheeseMat);
      cheese.position.set(centerX - len * 0.02, 0.007, 0.001);
      grp.add(cheese);

      const lettuce = new THREE.Mesh(new THREE.BoxGeometry(len * 0.93, 0.009, 0.084), lettuceMat);
      lettuce.position.set(centerX - len * 0.025, 0.014, 0.002);
      grp.add(lettuce);

      // Visible red tomato slices peeking cleanly near the front mouth edge!
      const tomatoCount = this.bitesLeft === 3 ? 2 : 1;
      for (let ti = 0; ti < tomatoCount; ti++) {
        const tomato = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, 0.006, 12),
          tomatoMat
        );
        tomato.position.set(centerX - len * 0.24 + ti * 0.036, 0.02, 0.016);
        grp.add(tomato);
      }

      const topBun = new THREE.Mesh(new THREE.BoxGeometry(len, 0.028, 0.08), breadMat);
      topBun.position.set(centerX, 0.032, 0);
      grp.add(topBun);

      // Tiny sesame seeds along top toasted bun
      const seedCount = Math.max(3, Math.round(8 * frac));
      for (let si = 0; si < seedCount; si++) {
        const seed = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.003, 0.004), sesameMat);
        seed.position.set(
          centerX - len * 0.36 + (si / Math.max(1, seedCount - 1)) * len * 0.72,
          0.047,
          ((si % 3) - 1) * 0.018
        );
        grp.add(seed);
      }

      // Paper wrapper stays FIRMLY around the lower-right held end (+X) — cleanly enclosing all fillings!
      const wrapLen = Math.min(0.056, len * 0.58);
      const wrapper = new THREE.Mesh(
        new THREE.BoxGeometry(wrapLen, 0.098, 0.098),
        wrapMat
      );
      wrapper.position.set(rightAnchorX - wrapLen * 0.5 + 0.004, 0.004, 0);
      grp.add(wrapper);

      // Tilt top bun toward viewer's eyes (+X rotation) & open mouth-end (-X) up-left toward mouth
      grp.rotation.set(0.28, -0.26, -0.34);
    } else {
      // Fresh Orange Juice cup whose bright liquid column lowers cleanly on each sip!
      const cupMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.36,
        roughness: 0.14,
      });
      const juiceMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xc2410c,
        emissiveIntensity: 0.18,
        roughness: 0.22,
      });
      const lidMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
      const strawMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.38 });

      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.033, 0.135, 16, 1, true),
        cupMat
      );
      grp.add(cup);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.006, 16), lidMat);
      base.position.y = -0.066;
      grp.add(base);

      const liquidH = 0.105 * (0.22 + 0.78 * frac);
      const topR = 0.032 + (0.041 - 0.032) * (liquidH / 0.12);
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(topR, 0.031, liquidH, 16), juiceMat);
      liquid.position.y = -0.062 + liquidH / 2;
      grp.add(liquid);

      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.009, 16), lidMat);
      lid.position.y = 0.069;
      grp.add(lid);

      // Red straw angled cleanly up-left toward the viewer's mouth!
      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.17, 8), strawMat);
      straw.position.set(-0.008, 0.056, 0.012);
      straw.rotation.x = 0.22;
      straw.rotation.z = 0.18;
      grp.add(straw);
      grp.rotation.set(-0.08, -0.22, 0.06);
    }

    this.foodMeshGroup = grp;
    this.holder.add(grp);
  }

  private spawnCrumbs(itemId: BuffetItemId): void {
    const color =
      itemId === 'donut' ? 0x6b3518 : itemId === 'sandwich' ? 0xeab308 : 0xfb923c;
    const count = itemId === 'juice' ? 10 : 14;
    for (let i = 0; i < count; i++) {
      const geo =
        itemId === 'juice'
          ? new THREE.SphereGeometry(0.0045 + Math.random() * 0.003, 6, 6)
          : new THREE.BoxGeometry(0.007, 0.007, 0.007);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        this.mouthPos.x + (Math.random() - 0.5) * 0.05,
        this.mouthPos.y + (Math.random() - 0.5) * 0.04,
        this.mouthPos.z - 0.03
      );
      this.crumbGroup.add(mesh);
      this.crumbs.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.42,
          0.08 + Math.random() * 0.24,
          -0.08 - Math.random() * 0.18
        ),
        life: 0,
        maxLife: 0.45 + Math.random() * 0.28,
      });
    }
  }

  public update(dt: number, elapsed: number): void {
    // Update crumb particles even right after the last bite finishes
    for (let i = this.crumbs.length - 1; i >= 0; i--) {
      const p = this.crumbs[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.crumbGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.crumbs.splice(i, 1);
        continue;
      }
      p.vel.y -= 1.45 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += 7 * dt;
      p.mesh.rotation.y += 5 * dt;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 1 - p.life / p.maxLife;
    }

    if (this.suppressed || (!this.currentItem && this.crumbs.length === 0)) {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;

    if (!this.currentItem) return;

    const bobX = Math.sin(elapsed * 2.4) * 0.005;
    const bobY = Math.cos(elapsed * 3.1) * 0.006;

    if (this.eatAnimTimer > 0) {
      this.eatAnimTimer = Math.max(0, this.eatAnimTimer - dt);
      const progress = 1 - this.eatAnimTimer / this.eatAnimDuration;
      // Smooth raise -> bite hold -> lower curve
      const lift = Math.sin(Math.min(1, progress) * Math.PI);
      const easeLift = lift * lift * (3 - 2 * lift);
      this.holder.position.lerpVectors(this.restPos, this.mouthPos, easeLift);
      if (this.currentItem.id === 'juice') {
        this.holder.rotation.x = easeLift * 0.24;
        this.holder.rotation.z = easeLift * 0.12;
      } else if (this.currentItem.id === 'donut') {
        this.holder.rotation.x = easeLift * -0.18;
        this.holder.rotation.z = easeLift * 0.14;
      } else {
        this.holder.rotation.x = easeLift * -0.1;
        this.holder.rotation.z = easeLift * -0.18;
      }

      if (!this.biteCommittedInAnim && progress >= 0.46) {
        this.biteCommittedInAnim = true;
        if (this.currentItem.id === 'juice') {
          buffetSfx.playSip();
        } else {
          buffetSfx.playCrunch();
        }
        this.spawnCrumbs(this.currentItem.id);
        this.bitesLeft = Math.max(0, this.bitesLeft - 1);
        if (this.bitesLeft > 0) {
          this.rebuildFoodGeometry();
          this.emitState();
        } else {
          const finished = this.currentItem;
          this.disposeFoodMeshes();
          this.currentItem = null;
          buffetSfx.playFinishedChime();
          this.emitState();
          this.onFinished?.(finished);
        }
      }

      if (this.eatAnimTimer === 0 && this.currentItem) {
        this.emitState();
      }
    } else {
      this.holder.position.set(this.restPos.x + bobX, this.restPos.y + bobY, this.restPos.z);
      this.holder.rotation.set(0, Math.sin(elapsed * 1.4) * 0.05, 0);
    }
  }

  public dispose(): void {
    this.disposeFoodMeshes();
    for (const p of this.crumbs) {
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    }
    this.crumbs = [];
  }
}

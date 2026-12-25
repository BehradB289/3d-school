import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, type VRM } from '@pixiv/three-vrm';
import type { SadraDialogueBeat } from './types';

export interface SadraCharacterConfig {
  id: string;
  fileName: string;
  name: string;
  role: string;
  callsign: string;
  accentHex: string;
  suitColor: number;
  shirtColor: number;
  skinColor: number;
  hairColor: number;
  /** Waypoints from Sadra doorway (-16.20, -37.15) to their briefing seat or lectern position. */
  waypoints: Array<[number, number]>;
  finalPose: 'standing' | 'seated';
  finalYaw: number;
  entryDelaySec: number;
}

/**
 * Exact 5 VRM character slots loaded automatically from `public/vrm/<fileName>`.
 * If a `.vrm` file has not been uploaded yet, an articulated stylized 3D tactical agent stands in seamlessly!
 */
export const SADRA_CHARACTERS: SadraCharacterConfig[] = [
  {
    id: 'commander',
    fileName: 'commander.vrm',
    name: 'فرمانده عملیات',
    role: 'فرمانده تیم دفاع نمایشگاه',
    callsign: 'ALPHA-1',
    accentHex: '#f59e0b',
    suitColor: 0x1e293b,
    shirtColor: 0xe2e8f0,
    skinColor: 0xe8be9e,
    hairColor: 0x1c1917,
    waypoints: [
      [-16.2, -37.2],
      [-16.2, -38.4],
      [-15.85, -42.0],
    ],
    finalPose: 'standing',
    finalYaw: -Math.PI / 2 + 0.45,
    entryDelaySec: 0.15,
  },
  {
    id: 'analyst',
    fileName: 'analyst.vrm',
    name: 'تحلیل‌گر امنیت',
    role: 'متخصص رصد کلون‌های جعلی',
    callsign: 'CYBER-2',
    accentHex: '#38bdf8',
    suitColor: 0x0f2744,
    shirtColor: 0xcbeafe,
    skinColor: 0xf0c9ab,
    hairColor: 0x271e18,
    waypoints: [
      [-16.2, -37.2],
      [-16.2, -38.35],
      [-16.3, -42.3],
      [-18.3, -42.3],
      [-18.3, -41.7],
    ],
    finalPose: 'seated',
    finalYaw: 0.42,
    entryDelaySec: 0.55,
  },
  {
    id: 'tech_lead',
    fileName: 'tech_lead.vrm',
    name: 'مدیر فنی سه‌بعدی',
    role: 'معمار اصلی نمایشگاه مدرسه',
    callsign: 'ENGINE-3',
    accentHex: '#a78bfa',
    suitColor: 0x27203d,
    shirtColor: 0xede9fe,
    skinColor: 0xe5b894,
    hairColor: 0x18181b,
    waypoints: [
      [-16.2, -37.2],
      [-16.4, -38.35],
      [-18.3, -38.35],
      [-18.3, -39.1],
    ],
    finalPose: 'seated',
    finalYaw: Math.PI - 0.42,
    entryDelaySec: 0.95,
  },
  {
    id: 'intel',
    fileName: 'intel.vrm',
    name: 'مسئول ردیابی',
    role: 'واحد اطلاعات و مختصات هدف',
    callsign: 'RADAR-4',
    accentHex: '#22d3ee',
    suitColor: 0x11323b,
    shirtColor: 0xcffafe,
    skinColor: 0xedc4a3,
    hairColor: 0x3b2a1e,
    waypoints: [
      [-16.2, -37.2],
      [-16.2, -38.35],
      [-16.3, -42.3],
      [-21.2, -42.3],
      [-21.2, -41.7],
    ],
    finalPose: 'seated',
    finalYaw: 0.52,
    entryDelaySec: 1.35,
  },
  {
    id: 'defender',
    fileName: 'defender.vrm',
    name: 'عضو تیم دفاع',
    role: 'اپراتور سامانه موشک سایبری',
    callsign: 'SHIELD-5',
    accentHex: '#34d399',
    suitColor: 0x14332a,
    shirtColor: 0xd1fae5,
    skinColor: 0xe2b490,
    hairColor: 0x201815,
    waypoints: [
      [-16.2, -37.2],
      [-16.4, -38.35],
      [-21.2, -38.35],
      [-21.2, -39.1],
    ],
    finalPose: 'seated',
    finalYaw: Math.PI - 0.52,
    entryDelaySec: 1.75,
  },
];

export const SADRA_DIALOGUE_BEATS: SadraDialogueBeat[] = [
  {
    id: 'beat_1',
    speakerId: 'commander',
    speakerName: 'فرمانده عملیات',
    speakerRole: 'فرمانده تیم دفاع نمایشگاه',
    callsign: 'ALPHA-1',
    accentHex: '#f59e0b',
    text: 'خوش آمدید همرزم! درها بسته شد و نور اتاق عملیات کم شد. یک گزارش اضطراری روی تخته پرژکتور داریم...',
    projectorMode: 'alert',
    durationSec: 4.5,
  },
  {
    id: 'beat_2',
    speakerId: 'analyst',
    speakerName: 'تحلیل‌گر امنیت',
    speakerRole: 'متخصص رصد کلون‌های جعلی',
    callsign: 'CYBER-2',
    accentHex: '#38bdf8',
    text: 'گروهی بدون کوچک‌ترین هماهنگی از روی پروژه سه‌بعدی مدرسه ما یک کلون فیک ساخته‌اند و به اسم نمایشگاه اصلی جا زده‌اند!',
    projectorMode: 'alert',
    durationSec: 5.0,
  },
  {
    id: 'beat_3',
    speakerId: 'tech_lead',
    speakerName: 'مدیر فنی سه‌بعدی',
    speakerRole: 'معمار اصلی نمایشگاه مدرسه',
    callsign: 'ENGINE-3',
    accentHex: '#a78bfa',
    text: 'مدل‌ها و ایده ما را کپی کرده‌اند، اما در سرور نسخه جعلی‌شان یک حفره بزرگ پیدا کردیم که اجازه پاک‌سازی کاملش را می‌دهد.',
    projectorMode: 'tracking',
    durationSec: 5.0,
  },
  {
    id: 'beat_4',
    speakerId: 'intel',
    speakerName: 'مسئول ردیابی',
    speakerRole: 'واحد اطلاعات و مختصات هدف',
    callsign: 'RADAR-4',
    accentHex: '#22d3ee',
    text: 'تخته را ببینید! ماهواره دقیقاً روی سرور نسخه فیک قفل شد — مختصات کلون جعلی همین الان روی رادار مشخص است.',
    projectorMode: 'tracking',
    durationSec: 4.8,
  },
  {
    id: 'beat_5',
    speakerId: 'defender',
    speakerName: 'عضو تیم دفاع',
    speakerRole: 'اپراتور سامانه موشک سایبری',
    callsign: 'SHIELD-5',
    accentHex: '#34d399',
    text: 'موشک سایبری پاک‌سازی مسلح شد! کنسول قرمز شلیک روی میز دقیقاً جلوی شما فعال شده است.',
    projectorMode: 'armed',
    durationSec: 4.6,
  },
  {
    id: 'beat_6',
    speakerId: 'commander',
    speakerName: 'فرمانده عملیات',
    speakerRole: 'فرمانده تیم دفاع نمایشگاه',
    callsign: 'ALPHA-1',
    accentHex: '#ef4444',
    text: 'نوبت شماست! دکمه قرمز شلیک را بزنید، نسخه فیک را برای همیشه نابود کنید و از افتخار نمایشگاه علوم پزشکی شیراز دفاع کنید!',
    projectorMode: 'armed',
    durationSec: 4.5,
  },
];

interface ProceduralRigParts {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  speakRing: THREE.Mesh;
}

function createProceduralAgentRig(cfg: SadraCharacterConfig): ProceduralRigParts {
  const root = new THREE.Group();
  root.name = `sadra_agent_${cfg.id}`;

  const suitMat = new THREE.MeshStandardMaterial({ color: cfg.suitColor, roughness: 0.45, metalness: 0.12 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: cfg.shirtColor, roughness: 0.5 });
  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skinColor, roughness: 0.52 });
  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hairColor, roughness: 0.62 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.accentHex),
    emissive: new THREE.Color(cfg.accentHex),
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.2 });

  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  // Pelvis / Belt
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.2), suitMat);
  hips.add(pelvis);

  // Legs
  const buildLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, -0.04, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.44, 10), suitMat);
    thigh.position.y = -0.22;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.046, 0.4, 10), suitMat);
    shin.position.y = -0.62;
    leg.add(shin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.22), shoeMat);
    shoe.position.set(0, -0.82, 0.04);
    leg.add(shoe);
    hips.add(leg);
    return leg;
  };
  const leftLeg = buildLeg(-0.1);
  const rightLeg = buildLeg(0.1);

  // Torso (Suit jacket + shirt V + glowing tactical collar/tie badge)
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.22), suitMat);
  chest.position.y = 0.24;
  torso.add(chest);

  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.36, 0.23), shirtMat);
  shirtFront.position.set(0, 0.28, 0.006);
  torso.add(shirtFront);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.24), accentMat);
  tie.position.set(0, 0.26, 0.01);
  torso.add(tie);

  // Arms
  const buildArm = (xOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOff, 0.44, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.3, 10), suitMat);
    upper.position.y = -0.15;
    arm.add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.28, 10), suitMat);
    fore.position.y = -0.42;
    arm.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), skinMat);
    hand.position.y = -0.58;
    arm.add(hand);
    torso.add(arm);
    return arm;
  };
  const leftArm = buildArm(-0.24);
  const rightArm = buildArm(0.24);

  // Head + Hair + Tactical Visor Eyes
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.1, 10), skinMat);
  neck.position.y = -0.02;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), skinMat);
  skull.position.y = 0.11;
  skull.scale.set(0.95, 1.08, 0.96);
  head.add(skull);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.142, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 0.13, -0.012);
  head.add(hair);

  // Glowing Tactical Visor / Eyepiece (Call-of-Duty cyber-ops vibe!)
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.042, 0.06), accentMat);
  visor.position.set(0, 0.125, 0.11);
  head.add(visor);

  // Subtle glowing ring at feet/base that pulses when this character is speaking
  const speakRing = new THREE.Mesh(
    new THREE.RingGeometry(0.26, 0.34, 24),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(cfg.accentHex),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  speakRing.rotation.x = -Math.PI / 2;
  speakRing.position.y = 0.03;
  root.add(speakRing);

  return { root, hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, speakRing };
}

export type ActorPoseMode = 'hidden' | 'walking' | 'standing' | 'seated' | 'celebrating';

export class SadraCharacterActor {
  public readonly config: SadraCharacterConfig;
  public readonly container: THREE.Group;
  private readonly fallback: ProceduralRigParts;
  private vrm: VRM | null = null;
  public vrmLoaded = false;

  private readonly floorY = -1.4;
  private walkDistance = 0;
  private totalPathLen = 0;
  private segmentLens: number[] = [];

  constructor(config: SadraCharacterConfig) {
    this.config = config;
    this.container = new THREE.Group();
    this.container.name = `sadra_actor_slot_${config.id}`;
    this.container.visible = false;

    this.fallback = createProceduralAgentRig(config);
    this.container.add(this.fallback.root);

    // Precompute waypoint lengths for smooth constant-speed entry walk
    const pts = config.waypoints;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      this.segmentLens.push(len);
      this.totalPathLen += len;
    }
    if (pts.length > 0) {
      this.container.position.set(pts[0][0], this.floorY, pts[0][1]);
    }
  }

  public attachVrm(vrm: VRM): void {
    if (this.vrm) {
      this.container.remove(this.vrm.scene);
    }
    this.vrm = vrm;
    this.vrmLoaded = true;

    // Normalize VRM scale to ~1.68m tall and ground cleanly on Y = 0 local floor
    const box = new THREE.Box3().setFromObject(vrm.scene);
    const height = box.max.y - box.min.y;
    if (height > 0.25 && height < 6.0) {
      const scale = 1.68 / height;
      vrm.scene.scale.setScalar(scale);
    }
    box.setFromObject(vrm.scene);
    vrm.scene.position.y -= box.min.y;

    this.fallback.root.visible = false;
    this.container.add(vrm.scene);
  }

  public resetToDoorway(): void {
    this.walkDistance = 0;
    const start = this.config.waypoints[0];
    if (start) {
      this.container.position.set(start[0], this.floorY, start[1]);
    }
    this.container.rotation.y = Math.PI;
    this.container.visible = false;
  }

  /**
   * Advances entry walk along waypoints. Returns true once the character has reached their final seat/lectern.
   */
  public stepEntryWalk(missionTime: number, dt: number, elapsed: number): boolean {
    if (missionTime < this.config.entryDelaySec) {
      this.container.visible = false;
      return false;
    }
    this.container.visible = true;
    const speed = 2.65;
    this.walkDistance = Math.min(this.totalPathLen, this.walkDistance + speed * dt);

    const pts = this.config.waypoints;
    let rem = this.walkDistance;
    let x = pts[pts.length - 1][0];
    let z = pts[pts.length - 1][1];
    let yaw = this.config.finalYaw;

    for (let i = 0; i < this.segmentLens.length; i++) {
      const seg = this.segmentLens[i];
      if (rem <= seg || i === this.segmentLens.length - 1) {
        const frac = seg > 0.001 ? Math.min(1, rem / seg) : 1;
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[i + 1];
        x = x0 + (x1 - x0) * frac;
        z = z0 + (z1 - z0) * frac;
        yaw = Math.atan2(x1 - x0, z1 - z0);
        break;
      }
      rem -= seg;
    }

    const arrived = this.walkDistance >= this.totalPathLen - 0.02;
    this.container.position.set(x, this.floorY, z);
    if (arrived) {
      this.container.rotation.y = this.config.finalYaw;
      this.animatePose(this.config.finalPose, dt, elapsed, false);
    } else {
      this.container.rotation.y = yaw;
      this.animatePose('walking', dt, elapsed, false);
    }
    return arrived;
  }

  public snapToFinalStation(): void {
    this.walkDistance = this.totalPathLen;
    const end = this.config.waypoints[this.config.waypoints.length - 1];
    if (end) {
      this.container.position.set(end[0], this.floorY, end[1]);
    }
    this.container.rotation.y = this.config.finalYaw;
    this.container.visible = true;
  }

  public animatePose(pose: ActorPoseMode, dt: number, elapsed: number, isSpeaking: boolean): void {
    if (pose === 'hidden') {
      this.container.visible = false;
      return;
    }
    this.container.visible = true;

    const ringMat = this.fallback.speakRing.material as THREE.MeshBasicMaterial;
    ringMat.opacity = isSpeaking ? 0.55 + Math.sin(elapsed * 7.0) * 0.25 : 0;

    if (this.vrm) {
      this.animateVrmHumanoid(this.vrm, pose, dt, elapsed, isSpeaking);
      return;
    }

    // Smooth Articulated Procedural Agent Animation
    const f = this.fallback;
    const breath = Math.sin(elapsed * 2.4 + this.config.entryDelaySec * 3) * 0.015;

    if (pose === 'walking') {
      const stride = Math.sin(elapsed * 9.5 + this.config.entryDelaySec * 4);
      f.hips.position.y = 0.88 + Math.abs(stride) * 0.035;
      f.leftLeg.rotation.x = stride * 0.55;
      f.rightLeg.rotation.x = -stride * 0.55;
      f.leftArm.rotation.x = -stride * 0.45;
      f.rightArm.rotation.x = stride * 0.45;
      f.leftArm.rotation.z = 0.08;
      f.rightArm.rotation.z = -0.08;
      f.torso.rotation.x = 0.06;
      f.head.rotation.y = 0;
    } else if (pose === 'seated') {
      f.hips.position.y = 0.54;
      f.leftLeg.rotation.x = -1.38;
      f.rightLeg.rotation.x = -1.38;
      f.torso.rotation.x = 0.06 + breath;
      if (isSpeaking) {
        f.rightArm.rotation.x = -0.85 + Math.sin(elapsed * 6.5) * 0.22;
        f.rightArm.rotation.z = -0.22;
        f.leftArm.rotation.x = -0.55 + Math.cos(elapsed * 5.2) * 0.14;
        f.leftArm.rotation.z = 0.18;
        f.head.rotation.y = Math.sin(elapsed * 2.6) * 0.24;
        f.head.rotation.x = Math.sin(elapsed * 4.2) * 0.07;
      } else {
        f.leftArm.rotation.x = -0.42;
        f.rightArm.rotation.x = -0.42;
        f.leftArm.rotation.z = 0.1;
        f.rightArm.rotation.z = -0.1;
        f.head.rotation.y = Math.sin(elapsed * 0.8 + this.config.entryDelaySec) * 0.12;
        f.head.rotation.x = 0;
      }
    } else if (pose === 'celebrating') {
      f.hips.position.y = this.config.finalPose === 'seated' ? 0.58 : 0.9 + Math.abs(Math.sin(elapsed * 6.5)) * 0.06;
      f.leftLeg.rotation.x = this.config.finalPose === 'seated' ? -1.3 : 0;
      f.rightLeg.rotation.x = this.config.finalPose === 'seated' ? -1.3 : 0;
      f.leftArm.rotation.x = -2.45 + Math.sin(elapsed * 8.0) * 0.22;
      f.rightArm.rotation.x = -2.45 - Math.sin(elapsed * 8.0) * 0.22;
      f.leftArm.rotation.z = 0.35;
      f.rightArm.rotation.z = -0.35;
      f.head.rotation.y = Math.sin(elapsed * 3.0) * 0.2;
    } else {
      // Standing Commander Briefing Pose
      f.hips.position.y = 0.88 + breath;
      f.leftLeg.rotation.x = 0;
      f.rightLeg.rotation.x = 0;
      f.torso.rotation.x = 0.02 + breath;
      if (isSpeaking) {
        f.rightArm.rotation.x = -1.05 + Math.sin(elapsed * 5.5) * 0.24;
        f.rightArm.rotation.z = -0.32;
        f.leftArm.rotation.x = -0.35 + Math.cos(elapsed * 4.2) * 0.14;
        f.leftArm.rotation.z = 0.15;
        f.head.rotation.y = Math.sin(elapsed * 2.0) * 0.28;
      } else {
        f.leftArm.rotation.x = -0.18;
        f.rightArm.rotation.x = -0.18;
        f.leftArm.rotation.z = 0.12;
        f.rightArm.rotation.z = -0.12;
        f.head.rotation.y = Math.sin(elapsed * 0.9) * 0.14;
      }
    }
  }

  private animateVrmHumanoid(
    vrm: VRM,
    pose: ActorPoseMode,
    dt: number,
    elapsed: number,
    isSpeaking: boolean
  ): void {
    const hum = vrm.humanoid;
    if (hum) {
      const hips = hum.getNormalizedBoneNode('hips');
      const spine = hum.getNormalizedBoneNode('spine');
      const head = hum.getNormalizedBoneNode('head');
      const lUpperArm = hum.getNormalizedBoneNode('leftUpperArm');
      const rUpperArm = hum.getNormalizedBoneNode('rightUpperArm');
      const lLowerArm = hum.getNormalizedBoneNode('leftLowerArm');
      const rLowerArm = hum.getNormalizedBoneNode('rightLowerArm');
      const lUpperLeg = hum.getNormalizedBoneNode('leftUpperLeg');
      const rUpperLeg = hum.getNormalizedBoneNode('rightUpperLeg');
      const lLowerLeg = hum.getNormalizedBoneNode('leftLowerLeg');
      const rLowerLeg = hum.getNormalizedBoneNode('rightLowerLeg');

      if (pose === 'walking') {
        const stride = Math.sin(elapsed * 9.0 + this.config.entryDelaySec * 4);
        if (hips) hips.position.y = 0.92 + Math.abs(stride) * 0.03;
        if (lUpperLeg) lUpperLeg.rotation.x = stride * 0.45;
        if (rUpperLeg) rUpperLeg.rotation.x = -stride * 0.45;
        if (lLowerLeg) lLowerLeg.rotation.x = Math.max(0, -stride * 0.45);
        if (rLowerLeg) rLowerLeg.rotation.x = Math.max(0, stride * 0.45);
        if (lUpperArm) {
          lUpperArm.rotation.z = 1.15;
          lUpperArm.rotation.x = -stride * 0.35;
        }
        if (rUpperArm) {
          rUpperArm.rotation.z = -1.15;
          rUpperArm.rotation.x = stride * 0.35;
        }
      } else if (pose === 'seated') {
        if (hips) hips.position.y = 0.56;
        if (lUpperLeg) lUpperLeg.rotation.x = -1.35;
        if (rUpperLeg) rUpperLeg.rotation.x = -1.35;
        if (lLowerLeg) lLowerLeg.rotation.x = 1.35;
        if (rLowerLeg) rLowerLeg.rotation.x = 1.35;
        if (lUpperArm) {
          lUpperArm.rotation.z = 1.05;
          lUpperArm.rotation.x = isSpeaking ? -0.45 + Math.cos(elapsed * 5.0) * 0.14 : -0.3;
        }
        if (rUpperArm) {
          rUpperArm.rotation.z = -1.05;
          rUpperArm.rotation.x = isSpeaking ? -0.68 + Math.sin(elapsed * 6.2) * 0.2 : -0.3;
        }
        if (lLowerArm) lLowerArm.rotation.y = 0.35;
        if (rLowerArm) rLowerArm.rotation.y = -0.35;
      } else if (pose === 'celebrating') {
        if (hips) hips.position.y = this.config.finalPose === 'seated' ? 0.58 : 0.94;
        if (lUpperArm) {
          lUpperArm.rotation.z = -0.45 + Math.sin(elapsed * 7.5) * 0.18;
          lUpperArm.rotation.x = -0.4;
        }
        if (rUpperArm) {
          rUpperArm.rotation.z = 0.45 - Math.sin(elapsed * 7.5) * 0.18;
          rUpperArm.rotation.x = -0.4;
        }
      } else {
        if (hips) hips.position.y = 0.92;
        if (lUpperLeg) lUpperLeg.rotation.x = 0;
        if (rUpperLeg) rUpperLeg.rotation.x = 0;
        if (lLowerLeg) lLowerLeg.rotation.x = 0;
        if (rLowerLeg) rLowerLeg.rotation.x = 0;
        if (lUpperArm) {
          lUpperArm.rotation.z = 1.18;
          lUpperArm.rotation.x = isSpeaking ? -0.35 : -0.1;
        }
        if (rUpperArm) {
          rUpperArm.rotation.z = -1.18;
          rUpperArm.rotation.x = isSpeaking ? -0.82 + Math.sin(elapsed * 5.5) * 0.2 : -0.1;
        }
      }

      if (spine) spine.rotation.x = 0.03 + Math.sin(elapsed * 2.2) * 0.015;
      if (head) {
        head.rotation.y = isSpeaking ? Math.sin(elapsed * 2.6) * 0.24 : Math.sin(elapsed * 0.8) * 0.1;
      }
    }

    // Subtle lip-sync mouth movement on real VRM expressions when speaking!
    if (vrm.expressionManager) {
      const mouth = isSpeaking ? Math.max(0, Math.sin(elapsed * 14.0) * 0.55 + 0.25) : 0;
      vrm.expressionManager.setValue('aa', mouth);
      vrm.expressionManager.setValue('happy', pose === 'celebrating' ? 0.9 : 0);
    }

    vrm.update(dt);
  }
}

export interface SadraActorSquad {
  group: THREE.Group;
  actors: SadraCharacterActor[];
  getVrmLoadedCount: () => number;
  tryLoadUserVrms: () => void;
}

export function createSadraActorSquad(parentGroup: THREE.Group): SadraActorSquad {
  const group = new THREE.Group();
  group.name = 'sadra_vrm_squad';
  parentGroup.add(group);

  const actors = SADRA_CHARACTERS.map((cfg) => {
    const actor = new SadraCharacterActor(cfg);
    group.add(actor.container);
    return actor;
  });

  let loadTriggered = false;

  const tryLoadUserVrms = () => {
    if (loadTriggered) return;
    loadTriggered = true;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    actors.forEach((actor) => {
      // Relative path `./vrm/<name>.vrm` works seamlessly on BOTH localhost and GitHub Pages subpaths!
      const url = `./vrm/${actor.config.fileName}`;
      fetch(url, { method: 'HEAD' })
        .then((res) => {
          const contentType = res.headers.get('content-type') || '';
          // Ensure Vite dev server doesn't return SPA index.html for missing files
          if (!res.ok || contentType.includes('text/html')) return;
          loader.load(
            url,
            (gltf) => {
              const vrm = gltf.userData.vrm as VRM | undefined;
              if (vrm) {
                actor.attachVrm(vrm);
              }
            },
            undefined,
            () => {
              // Keep stylized 3D agent rig silently on any malformed VRM
            }
          );
        })
        .catch(() => {
          // Keep stylized 3D agent rig silently if file does not exist yet
        });
    });
  };

  return {
    group,
    actors,
    getVrmLoadedCount: () => actors.filter((a) => a.vrmLoaded).length,
    tryLoadUserVrms,
  };
}

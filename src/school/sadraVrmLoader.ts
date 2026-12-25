import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm';
import { normalizeVrmLighting } from './vrmLighting';
import { expDamp } from './physics';
import type { SadraDialogueBeat, SeatPoint } from './types';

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
  /** Default waypoints from Sadra doorway (-16.20, -37.20) to their briefing seat or lectern position. */
  waypoints: Array<[number, number]>;
  finalPose: 'standing' | 'seated';
  finalYaw: number;
  entryDelaySec: number;
}

/**
 * Exact 5 VRM character slots loaded automatically from `public/vrm/<fileName>`.
 * If a `.vrm` file has not been uploaded yet, an articulated stylized 3D tactical agent stands in seamlessly.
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
      [-16.2, -35.85],
      [-16.2, -37.38],
      [-17.65, -37.45],
      [-16.15, -38.65],
      [-15.75, -42.05],
    ],
    finalPose: 'standing',
    finalYaw: -Math.PI / 2 + 0.42,
    entryDelaySec: 0.35,
  },
  {
    id: 'analyst',
    fileName: 'analyst.vrm',
    name: 'تحلیل‌گر امنیت',
    role: 'متخصص شناسایی نمایشگاه‌های جعلی',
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
      [-18.3, -41.58],
    ],
    finalPose: 'seated',
    finalYaw: 0.45,
    entryDelaySec: 0.55,
  },
  {
    id: 'tech_lead',
    fileName: 'tech_lead.vrm',
    name: 'مدیر فنی سه‌بعدی',
    role: 'معمار سامانه نمایشگاه مدرسه',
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
      [-18.3, -39.22],
    ],
    finalPose: 'seated',
    finalYaw: Math.PI - 0.45,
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
      [-21.2, -41.58],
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
      [-21.2, -39.22],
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
    text: 'خوش آمدید همرزم! درها بسته شد، چراغ‌ها خاموش شد و پرژکتور اتاق عملیات روشن شد. یک پرونده فوری روی تخته داریم...',
    projectorMode: 'alert',
    durationSec: 4.8,
  },
  {
    id: 'beat_2',
    speakerId: 'analyst',
    speakerName: 'تحلیل‌گر امنیت',
    speakerRole: 'متخصص شناسایی نمایشگاه‌های جعلی',
    callsign: 'CYBER-2',
    accentHex: '#38bdf8',
    text: 'گروهی غیرمجاز یک نمایشگاه مجازی جعلی به نام مجتمع آموزشی علوم پزشکی شیراز راه انداخته‌اند و می‌خواهند بازدیدکنندگان را به سایت تقلبی خودشان بکشانند!',
    projectorMode: 'alert',
    durationSec: 5.2,
  },
  {
    id: 'beat_3',
    speakerId: 'tech_lead',
    speakerName: 'مدیر فنی سه‌بعدی',
    speakerRole: 'معمار سامانه نمایشگاه مدرسه',
    callsign: 'ENGINE-3',
    accentHex: '#a78bfa',
    text: 'سامانه امنیتی ما سرور نمایشگاه جعلی را بررسی کرد و دقیقاً همان نقطه ضعفی را یافت که با یک فرمان پاک‌سازی، کل سایت تقلبی را از دسترس خارج می‌کند.',
    projectorMode: 'tracking',
    durationSec: 5.2,
  },
  {
    id: 'beat_4',
    speakerId: 'intel',
    speakerName: 'مسئول ردیابی',
    speakerRole: 'واحد اطلاعات و مختصات هدف',
    callsign: 'RADAR-4',
    accentHex: '#22d3ee',
    text: 'تخته پرژکتور را ببینید! ماهواره دقیقاً روی سرور نمایشگاه جعلی قفل شد — مختصات هدف همین الان روی رادار مشخص است.',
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
    text: 'موشک سایبری دفاعی مسلح شد! کنسول قرمز شلیک روی میز دقیقاً روبه‌روی صندلی شما فعال شده است.',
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
    text: 'تصمیم با شماست! دکمه قرمز شلیک را بزنید تا سایت جعلی برای همیشه غیرفعال شود و از افتخار نمایشگاه علوم پزشکی شیراز دفاع کنید!',
    projectorMode: 'armed',
    durationSec: 4.8,
  },
];

export interface DynamicAgentStation {
  waypoints: Array<[number, number]>;
  finalPose: 'standing' | 'seated';
  finalYaw: number;
  switchWaypointIndex?: number;
}

export interface SadraSeatBriefingLayout {
  playerCamPos: [number, number, number];
  launchConsolePos: [number, number, number];
  launchConsoleYaw: number;
  commanderLightSwitchPos: [number, number];
  commanderStandPos: [number, number];
  stationsById: Record<string, DynamicAgentStation>;
}

const WHITEBOARD_X = -14.58;
const WHITEBOARD_Z = -40.25;
const TABLE_TOP_Y = -1.4 + 0.76 + 0.025;
// Start outside in the corridor (Z = -35.85) and walk straight through the fully-open doorway center (-16.20, -37.35) — ZERO door-leaf clipping!
const DOOR_CORRIDOR_Z = -35.85;
const DOOR_ENTRY_X = -16.2;
const DOOR_ENTRY_Z = -37.38;
// Light switch sits on the handle (West) side of the doorway, 2m+ clear of the open East-hinged door leaf & clear of squad lanes!
const LIGHT_SWITCH_POS: [number, number] = [-17.65, -37.45];
const COMMANDER_REENTRY_AISLE: [number, number] = [-16.15, -38.65];

interface CandidateChair {
  x: number;
  z: number;
  side: 'north' | 'south';
}

const EXECUTIVE_CHAIRS: CandidateChair[] = [
  // North executive chairs along table (Z = -41.58)
  { x: -18.3, z: -41.58, side: 'north' },
  { x: -19.95, z: -41.58, side: 'north' },
  { x: -21.6, z: -41.58, side: 'north' },
  { x: -23.25, z: -41.58, side: 'north' },
  { x: -24.9, z: -41.58, side: 'north' },
  { x: -26.55, z: -41.58, side: 'north' },
  // South executive chairs along table (Z = -39.22)
  { x: -18.3, z: -39.22, side: 'south' },
  { x: -19.95, z: -39.22, side: 'south' },
  { x: -21.6, z: -39.22, side: 'south' },
  { x: -23.25, z: -39.22, side: 'south' },
  { x: -24.9, z: -39.22, side: 'south' },
  { x: -26.55, z: -39.22, side: 'south' },
];

function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { dist: number; t: number } {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return { dist: Math.hypot(px - ax, pz - az), t: 0 };
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return { dist: Math.hypot(px - cx, pz - cz), t };
}

function buildChairWaypoints(chair: CandidateChair): Array<[number, number]> {
  if (chair.side === 'north') {
    return [
      [DOOR_ENTRY_X, DOOR_CORRIDOR_Z],
      [DOOR_ENTRY_X, DOOR_ENTRY_Z],
      [-16.15, -38.35],
      [-16.15, -42.32],
      [chair.x, -42.32],
      [chair.x, chair.z],
    ];
  }
  return [
    [DOOR_ENTRY_X, DOOR_CORRIDOR_Z],
    [DOOR_ENTRY_X, DOOR_ENTRY_Z],
    [-16.4, -38.38],
    [chair.x, -38.38],
    [chair.x, chair.z],
  ];
}

/**
 * Pure, unit-testable choreographer that seats the player on ANY Sadra Hall chair they clicked
 * while automatically placing all 5 VRM characters and the 3D red missile launch console so
 * ZERO heads block the player's sightline to the glowing East projector whiteboard!
 */
export function computeBriefingLayoutForSeat(seat: SeatPoint): SadraSeatBriefingLayout {
  // Natural seated adult eye level above executive chair backs & walnut tabletop
  const camY = seat.y + 1.38;
  // Sit directly in the player's chosen chair!
  const camX = seat.x;
  const camZ = seat.z;

  // Commander stands proudly right beside the glowing East whiteboard on the opposite Z flank so screen stays 100% clear
  const playerOnNorth = camZ < -40.4;
  const commanderStandPos: [number, number] = playerOnNorth ? [-16.05, -39.1] : [-16.05, -41.55];
  const commanderYaw = Math.atan2(camX - commanderStandPos[0], camZ - commanderStandPos[1]);

  // Filter candidate executive chairs so NO agent takes the player's chair, clips camera edge, or blocks whiteboard sightline!
  const scoredChairs = EXECUTIVE_CHAIRS.filter((c) => {
    const distToPlayer = Math.hypot(c.x - camX, c.z - camZ);
    if (distToPlayer < 1.85) return false;
    const seg = pointToSegmentDist(c.x, c.z, camX, camZ, WHITEBOARD_X, WHITEBOARD_Z);
    // Reject any chair directly between the player and the East whiteboard
    if (seg.t > 0.03 && seg.t < 0.96 && seg.dist < 0.92) return false;
    return true;
  }).sort((a, b) => {
    // Prefer chairs visibly ahead/across from the player toward the East whiteboard, balanced across North & South
    const score = (c: CandidateChair) => {
      const forwardBonus = c.x > camX - 0.8 && c.x < -17.5 ? -3.4 : 0;
      const distFromWB = Math.abs(c.x - -20.5);
      const oppositeSideBonus = (playerOnNorth && c.side === 'south') || (!playerOnNorth && c.side === 'north') ? -1.8 : 0;
      return forwardBonus + distFromWB * 0.45 + oppositeSideBonus;
    };
    return score(a) - score(b);
  });

  // Pick up to 4 well-spaced chairs (prefer balanced spread >= 1.55m apart)
  const chosen: CandidateChair[] = [];
  for (const cand of scoredChairs) {
    if (chosen.length >= 4) break;
    if (chosen.some((p) => Math.hypot(p.x - cand.x, p.z - cand.z) < 1.55)) continue;
    chosen.push(cand);
  }
  // Fallback in rare corner case: fill any remaining from non-player chairs
  for (const cand of EXECUTIVE_CHAIRS) {
    if (chosen.length >= 4) break;
    if (Math.hypot(cand.x - camX, cand.z - camZ) < 1.35) continue;
    if (chosen.some((p) => Math.hypot(p.x - cand.x, p.z - cand.z) < 1.2)) continue;
    chosen.push(cand);
  }

  const seatedIds = ['analyst', 'tech_lead', 'intel', 'defender'];
  const stationsById: Record<string, DynamicAgentStation> = {
    commander: {
      waypoints: [
        [DOOR_ENTRY_X, DOOR_CORRIDOR_Z],
        [DOOR_ENTRY_X, DOOR_ENTRY_Z],
        LIGHT_SWITCH_POS,
        COMMANDER_REENTRY_AISLE,
        commanderStandPos,
      ],
      finalPose: 'standing',
      finalYaw: commanderYaw,
      switchWaypointIndex: 2,
    },
  };

  seatedIds.forEach((id, idx) => {
    const ch = chosen[idx] ?? EXECUTIVE_CHAIRS[idx];
    // Face smoothly inward toward the table & slightly angled toward the East whiteboard!
    const lookTargetX = Math.min(WHITEBOARD_X, ch.x + 2.8);
    const lookTargetZ = -40.4;
    const yaw = Math.atan2(lookTargetX - ch.x, lookTargetZ - ch.z);
    stationsById[id] = {
      waypoints: buildChairWaypoints(ch),
      finalPose: 'seated',
      finalYaw: yaw,
    };
  });

  // Position the 3D Red Missile Launch Console neatly on the conference table right in front of the player's sightline!
  // Compute a point ~1.45m along the player->whiteboard vector clamped safely onto the walnut tabletop.
  const dirX = WHITEBOARD_X - camX;
  const dirZ = WHITEBOARD_Z - camZ;
  const dirLen = Math.max(0.01, Math.hypot(dirX, dirZ));
  const ux = dirX / dirLen;
  const uz = dirZ / dirLen;

  let consoleX = camX + ux * 1.55;
  let consoleZ = camZ + uz * 1.55;
  // Clamp onto the walnut conference table footprint (X: -28.0..-17.1, Z: -41.28..-39.52)
  consoleX = Math.max(-27.9, Math.min(-17.2, consoleX));
  consoleZ = Math.max(-41.22, Math.min(-39.58, consoleZ));
  const consoleYaw = Math.atan2(camX - consoleX, camZ - consoleZ);

  return {
    playerCamPos: [camX, camY, camZ],
    launchConsolePos: [consoleX, TABLE_TOP_Y, consoleZ],
    launchConsoleYaw: consoleYaw,
    commanderLightSwitchPos: LIGHT_SWITCH_POS,
    commanderStandPos,
    stationsById,
  };
}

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
  hips.position.y = 0.86;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.13, 0.19), suitMat);
  hips.add(pelvis);

  const buildLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, -0.04, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.42, 10), suitMat);
    thigh.position.y = -0.21;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.044, 0.38, 10), suitMat);
    shin.position.y = -0.6;
    leg.add(shin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.2), shoeMat);
    shoe.position.set(0, -0.8, 0.038);
    leg.add(shoe);
    hips.add(leg);
    return leg;
  };
  const leftLeg = buildLeg(-0.095);
  const rightLeg = buildLeg(0.095);

  const torso = new THREE.Group();
  torso.position.y = 0.07;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.21), suitMat);
  chest.position.y = 0.23;
  torso.add(chest);

  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.22), shirtMat);
  shirtFront.position.set(0, 0.27, 0.006);
  torso.add(shirtFront);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.26, 0.23), accentMat);
  tie.position.set(0, 0.25, 0.01);
  torso.add(tie);

  const buildArm = (xOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOff, 0.42, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.28, 10), suitMat);
    upper.position.y = -0.14;
    arm.add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.26, 10), suitMat);
    fore.position.y = -0.4;
    arm.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), skinMat);
    hand.position.y = -0.55;
    arm.add(hand);
    torso.add(arm);
    return arm;
  };
  const leftArm = buildArm(-0.23);
  const rightArm = buildArm(0.23);

  const head = new THREE.Group();
  head.position.set(0, 0.54, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.09, 10), skinMat);
  neck.position.y = -0.02;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.128, 16, 14), skinMat);
  skull.position.y = 0.1;
  skull.scale.set(0.95, 1.08, 0.96);
  head.add(skull);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.134, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 0.12, -0.012);
  head.add(hair);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.055), accentMat);
  visor.position.set(0, 0.115, 0.105);
  head.add(visor);

  const speakRing = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.32, 24),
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

export type ActorPoseMode = 'hidden' | 'walking' | 'flipping_switch' | 'standing' | 'seated' | 'celebrating';

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export class SadraCharacterActor {
  public readonly config: SadraCharacterConfig;
  public readonly container: THREE.Group;
  private readonly fallback: ProceduralRigParts;
  private vrm: VRM | null = null;
  public vrmLoaded = false;

  private readonly floorY = -1.4;
  private activeWaypoints: Array<[number, number]>;
  public activeFinalPose: 'standing' | 'seated';
  public switchWaypointIndex: number | undefined;
  private activeFinalYaw: number;

  private walkDistance = 0;
  private totalPathLen = 0;
  private segmentLens: number[] = [];
  private currentYaw = Math.PI;

  // VRM proportional calibration (handles both chibi & human VRM proportions cleanly!)
  private vrmBaseY = 0;
  private vrmIsChibi = false;
  private vrmStandingHipsY = 0.85;
  private vrmSitOffsetY = 0;

  constructor(config: SadraCharacterConfig) {
    this.config = config;
    this.activeWaypoints = config.waypoints;
    this.activeFinalPose = config.finalPose;
    this.activeFinalYaw = config.finalYaw;

    this.container = new THREE.Group();
    this.container.name = `sadra_actor_slot_${config.id}`;
    this.container.visible = false;

    this.fallback = createProceduralAgentRig(config);
    this.container.add(this.fallback.root);
    this.rebuildPathMetrics();
  }

  private rebuildPathMetrics(): void {
    this.segmentLens = [];
    this.totalPathLen = 0;
    const pts = this.activeWaypoints;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      this.segmentLens.push(len);
      this.totalPathLen += len;
    }
    if (pts.length > 0) {
      this.container.position.set(pts[0][0], this.floorY, pts[0][1]);
    }
  }

  public setDynamicStation(station: DynamicAgentStation): void {
    this.activeWaypoints = station.waypoints;
    this.activeFinalPose = station.finalPose;
    this.activeFinalYaw = station.finalYaw;
    this.switchWaypointIndex = station.switchWaypointIndex;
    this.rebuildPathMetrics();
  }

  public attachVrm(vrm: VRM): void {
    if (this.vrm) {
      this.container.remove(this.vrm.scene);
    }
    this.vrm = vrm;
    this.vrmLoaded = true;

    // Normalize VRM 0.x facing direction (+Z forward) so characters NEVER walk backward or face away!
    try {
      VRMUtils.rotateVRM0(vrm);
    } catch {
      // VRM 1.0 or already normalized
    }

    // Measure raw proportions to distinguish chibi avatars (wide head/body ratio) from realistic humanoids
    vrm.scene.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(vrm.scene);
    const rawH = Math.max(0.1, rawBox.max.y - rawBox.min.y);
    const rawW = Math.max(rawBox.max.x - rawBox.min.x, rawBox.max.z - rawBox.min.z);
    this.vrmIsChibi = rawW / rawH > 0.44;

    // Chibi avatars look expressive & clearly visible above executive chairs at ~1.22m tall!
    const targetHeight = this.vrmIsChibi ? 1.22 : 1.62;
    const scale = targetHeight / rawH;
    vrm.scene.scale.setScalar(scale);

    vrm.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(vrm.scene);
    this.vrmBaseY = -box.min.y;
    vrm.scene.position.y = this.vrmBaseY;

    const hips = vrm.humanoid?.getNormalizedBoneNode('hips');
    this.vrmStandingHipsY = hips ? Math.max(0.25, hips.position.y) : 0.82;
    // Lift seated chibi avatars cleanly onto the executive leather cushion so face & gesturing arms clear the tabletop & backrest!
    this.vrmSitOffsetY = this.vrmIsChibi ? 0.30 : -0.04;

    normalizeVrmLighting(vrm, { emissiveFloor: 0.36 });

    this.fallback.root.visible = false;
    this.container.add(vrm.scene);
  }

  public resetToDoorway(): void {
    this.walkDistance = 0;
    const start = this.activeWaypoints[0];
    if (start) {
      this.container.position.set(start[0], this.floorY, start[1]);
    }
    this.currentYaw = Math.PI;
    this.container.rotation.y = this.currentYaw;
    this.container.visible = false;
  }

  /**
   * Walks character up to a specific waypoint index (used so Commander pauses right at the light switch!).
   */
  public stepWalkToWaypoint(
    missionTime: number,
    dt: number,
    elapsed: number,
    maxWaypointIndex?: number
  ): boolean {
    if (missionTime < this.config.entryDelaySec) {
      this.container.visible = false;
      return false;
    }
    this.container.visible = true;

    const pts = this.activeWaypoints;
    const limitIdx =
      maxWaypointIndex !== undefined ? Math.min(pts.length - 1, maxWaypointIndex) : pts.length - 1;
    let targetLen = 0;
    for (let i = 0; i < limitIdx; i++) {
      targetLen += this.segmentLens[i] ?? 0;
    }

    const speed = 2.45;
    this.walkDistance = Math.min(targetLen, this.walkDistance + speed * dt);

    let rem = this.walkDistance;
    let x = pts[limitIdx][0];
    let z = pts[limitIdx][1];
    let desiredYaw = this.activeFinalYaw;

    for (let i = 0; i < this.segmentLens.length; i++) {
      const seg = this.segmentLens[i];
      if (rem <= seg || i === this.segmentLens.length - 1) {
        const frac = seg > 0.001 ? Math.min(1, rem / seg) : 1;
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[i + 1];
        x = x0 + (x1 - x0) * frac;
        z = z0 + (z1 - z0) * frac;
        if (Math.hypot(x1 - x0, z1 - z0) > 0.02) {
          desiredYaw = Math.atan2(x1 - x0, z1 - z0);
        }
        break;
      }
      rem -= seg;
    }

    const arrivedAtTarget = this.walkDistance >= targetLen - 0.02;
    const arrivedFinal = limitIdx === pts.length - 1 && arrivedAtTarget;

    // Smooth vertical transition when easing into a chair!
    const targetContainerY =
      arrivedFinal && this.activeFinalPose === 'seated' && this.vrm
        ? this.floorY + this.vrmSitOffsetY
        : this.floorY;
    this.container.position.x = x;
    this.container.position.z = z;
    this.container.position.y = expDamp(this.container.position.y, targetContainerY, 7.0, dt);

    // Face the South wall light switch (angled slightly inward) while waiting/flipping it!
    const targetYaw = arrivedFinal
      ? this.activeFinalYaw
      : arrivedAtTarget
        ? -0.22
        : desiredYaw;
    this.currentYaw = dampAngle(this.currentYaw, targetYaw, 9.5, dt);
    this.container.rotation.y = this.currentYaw;

    if (arrivedFinal) {
      this.animatePose(this.activeFinalPose, dt, elapsed, false);
    } else if (arrivedAtTarget) {
      // Waiting at light switch!
      this.animatePose('flipping_switch', dt, elapsed, false);
    } else {
      this.animatePose('walking', dt, elapsed, false);
    }
    return arrivedAtTarget;
  }

  public snapToFinalStation(): void {
    this.walkDistance = this.totalPathLen;
    const end = this.activeWaypoints[this.activeWaypoints.length - 1];
    const y =
      this.activeFinalPose === 'seated' && this.vrm
        ? this.floorY + this.vrmSitOffsetY
        : this.floorY;
    if (end) {
      this.container.position.set(end[0], y, end[1]);
    }
    this.currentYaw = this.activeFinalYaw;
    this.container.rotation.y = this.currentYaw;
    this.container.visible = true;
  }

  public animatePose(pose: ActorPoseMode, dt: number, elapsed: number, isSpeaking: boolean): void {
    if (pose === 'hidden') {
      this.container.visible = false;
      return;
    }
    this.container.visible = true;

    // Smoothly keep yaw aligned with station and vertical seat height damped
    const desiredY =
      (pose === 'seated' || (pose === 'celebrating' && this.activeFinalPose === 'seated')) && this.vrm
        ? this.floorY + this.vrmSitOffsetY
        : this.floorY;
    this.container.position.y = expDamp(this.container.position.y, desiredY, 7.5, dt);

    const ringMat = this.fallback.speakRing.material as THREE.MeshBasicMaterial;
    ringMat.opacity = isSpeaking ? 0.55 + Math.sin(elapsed * 7.0) * 0.25 : 0;

    if (this.vrm) {
      this.animateVrmHumanoid(this.vrm, pose, dt, elapsed, isSpeaking);
      return;
    }

    // Smooth damped Procedural Agent Fallback Animation
    const f = this.fallback;
    const phase = this.config.entryDelaySec * 3.1;
    const breath = Math.sin(elapsed * 2.4 + phase) * 0.015;
    let hipsY = 0.86 + breath;
    let lLegX = 0;
    let rLegX = 0;
    let lArmX = -0.15;
    let rArmX = -0.15;
    let lArmZ = 0.1;
    let rArmZ = -0.1;
    let torsoX = 0.02 + breath;
    let headY = Math.sin(elapsed * 0.9 + phase) * 0.14;
    let headX = 0;

    if (pose === 'walking') {
      const stride = Math.sin(elapsed * 9.2 + phase);
      hipsY = 0.86 + Math.abs(stride) * 0.032;
      lLegX = stride * 0.52;
      rLegX = -stride * 0.52;
      lArmX = -stride * 0.42;
      rArmX = stride * 0.42;
      torsoX = 0.06;
      headY = 0;
    } else if (pose === 'flipping_switch') {
      hipsY = 0.86 + breath;
      rArmX = -1.25 + Math.sin(elapsed * 7.0) * 0.12;
      rArmZ = -0.18;
      lArmX = -0.2;
      headY = -0.25;
    } else if (pose === 'seated') {
      hipsY = 0.52;
      lLegX = -1.38;
      rLegX = -1.38;
      torsoX = 0.06 + breath;
      if (isSpeaking) {
        rArmX = -0.82 + Math.sin(elapsed * 6.0) * 0.2;
        rArmZ = -0.22;
        lArmX = -0.52 + Math.cos(elapsed * 4.8) * 0.14;
        lArmZ = 0.18;
        headY = Math.sin(elapsed * 2.4) * 0.24;
        headX = Math.sin(elapsed * 4.0) * 0.07;
      } else {
        lArmX = -0.4;
        rArmX = -0.4;
      }
    } else if (pose === 'celebrating') {
      hipsY = this.activeFinalPose === 'seated' ? 0.56 : 0.88 + Math.abs(Math.sin(elapsed * 6.5)) * 0.055;
      lLegX = this.activeFinalPose === 'seated' ? -1.3 : 0;
      rLegX = this.activeFinalPose === 'seated' ? -1.3 : 0;
      lArmX = -2.4 + Math.sin(elapsed * 8.0 + phase) * 0.22;
      rArmX = -2.4 - Math.sin(elapsed * 8.0 + phase) * 0.22;
      lArmZ = 0.35;
      rArmZ = -0.35;
      headY = Math.sin(elapsed * 3.0 + phase) * 0.2;
    } else if (isSpeaking) {
      rArmX = -1.0 + Math.sin(elapsed * 5.2) * 0.22;
      rArmZ = -0.3;
      lArmX = -0.35 + Math.cos(elapsed * 4.0) * 0.14;
      lArmZ = 0.15;
      headY = Math.sin(elapsed * 2.0) * 0.26;
    }

    const k = 10.5;
    f.hips.position.y = expDamp(f.hips.position.y, hipsY, k, dt);
    f.leftLeg.rotation.x = expDamp(f.leftLeg.rotation.x, lLegX, k, dt);
    f.rightLeg.rotation.x = expDamp(f.rightLeg.rotation.x, rLegX, k, dt);
    f.leftArm.rotation.x = expDamp(f.leftArm.rotation.x, lArmX, k, dt);
    f.rightArm.rotation.x = expDamp(f.rightArm.rotation.x, rArmX, k, dt);
    f.leftArm.rotation.z = expDamp(f.leftArm.rotation.z, lArmZ, k, dt);
    f.rightArm.rotation.z = expDamp(f.rightArm.rotation.z, rArmZ, k, dt);
    f.torso.rotation.x = expDamp(f.torso.rotation.x, torsoX, k, dt);
    f.head.rotation.y = expDamp(f.head.rotation.y, headY, k, dt);
    f.head.rotation.x = expDamp(f.head.rotation.x, headX, k, dt);
  }

  private animateVrmHumanoid(
    vrm: VRM,
    pose: ActorPoseMode,
    dt: number,
    elapsed: number,
    isSpeaking: boolean
  ): void {
    const hum = vrm.humanoid;
    const phase = this.config.entryDelaySec * 3.7;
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

      const standH = this.vrmStandingHipsY;
      const sitH = this.vrmIsChibi ? standH * 0.78 : standH * 0.62;

      let tHipsY = standH;
      let tLLegX = 0;
      let tRLegX = 0;
      let tLShinX = 0;
      let tRShinX = 0;
      let tLArmZ = 1.12;
      let tRArmZ = -1.12;
      let tLArmX = -0.1;
      let tRArmX = -0.1;
      let tLForeY = 0.12;
      let tRForeY = -0.12;
      let tSpineX = 0.03 + Math.sin(elapsed * 2.2 + phase) * 0.018;
      let tHeadY = Math.sin(elapsed * 0.9 + phase) * 0.12;
      let tHeadX = Math.sin(elapsed * 1.4 + phase) * 0.03;

      if (pose === 'walking') {
        const stride = Math.sin(elapsed * 8.6 + phase);
        tHipsY = standH + Math.abs(stride) * (this.vrmIsChibi ? 0.025 : 0.035);
        tLLegX = stride * 0.44;
        tRLegX = -stride * 0.44;
        tLShinX = Math.max(0, -stride * 0.42);
        tRShinX = Math.max(0, stride * 0.42);
        tLArmZ = 1.16;
        tRArmZ = -1.16;
        tLArmX = -stride * 0.36;
        tRArmX = stride * 0.36;
        tSpineX = 0.06;
        tHeadY = Math.sin(elapsed * 2.0 + phase) * 0.06;
      } else if (pose === 'flipping_switch') {
        tHipsY = standH;
        tRArmZ = -0.55;
        tRArmX = -1.1 + Math.sin(elapsed * 8.0) * 0.12;
        tRForeY = -0.25;
        tLArmZ = 1.12;
        tLArmX = -0.12;
        tHeadY = -0.22;
      } else if (pose === 'seated') {
        tHipsY = sitH;
        tLLegX = -1.28;
        tRLegX = -1.28;
        tLShinX = 1.24;
        tRShinX = 1.24;
        tLArmZ = 0.98;
        tRArmZ = -0.98;
        tLForeY = 0.36;
        tRForeY = -0.36;
        if (isSpeaking) {
          tLArmX = -0.42 + Math.cos(elapsed * 4.8 + phase) * 0.14;
          tRArmX = -0.68 + Math.sin(elapsed * 5.8 + phase) * 0.22;
          tSpineX = 0.08 + Math.sin(elapsed * 3.0) * 0.025;
          tHeadY = Math.sin(elapsed * 2.4) * 0.22;
          tHeadX = Math.sin(elapsed * 4.2) * 0.06;
        } else {
          tLArmX = -0.28;
          tRArmX = -0.28;
        }
      } else if (pose === 'celebrating') {
        const bounce = Math.abs(Math.sin(elapsed * 6.8 + phase));
        tHipsY = (this.activeFinalPose === 'seated' ? sitH : standH) + bounce * 0.04;
        tLLegX = this.activeFinalPose === 'seated' ? -1.22 : 0;
        tRLegX = this.activeFinalPose === 'seated' ? -1.22 : 0;
        tLShinX = this.activeFinalPose === 'seated' ? 1.18 : 0;
        tRShinX = this.activeFinalPose === 'seated' ? 1.18 : 0;
        tLArmZ = -0.45 + Math.sin(elapsed * 7.8 + phase) * 0.22;
        tRArmZ = 0.45 - Math.sin(elapsed * 7.8 + phase) * 0.22;
        tLArmX = -0.42;
        tRArmX = -0.42;
        tHeadY = Math.sin(elapsed * 3.2 + phase) * 0.18;
      } else {
        // Standing Commander briefing posture
        tHipsY = standH + Math.sin(elapsed * 2.2) * 0.008;
        if (isSpeaking) {
          tLArmZ = 1.05;
          tLArmX = -0.35 + Math.cos(elapsed * 4.2) * 0.14;
          tRArmZ = -0.78;
          tRArmX = -0.88 + Math.sin(elapsed * 5.2) * 0.22;
          tHeadY = Math.sin(elapsed * 2.1) * 0.25;
          tHeadX = Math.sin(elapsed * 3.5) * 0.05;
        }
      }

      // Smooth exponential damping on every single bone for buttery fluid animation!
      const k = 9.5;
      if (hips) hips.position.y = expDamp(hips.position.y, tHipsY, k, dt);
      if (lUpperLeg) lUpperLeg.rotation.x = expDamp(lUpperLeg.rotation.x, tLLegX, k, dt);
      if (rUpperLeg) rUpperLeg.rotation.x = expDamp(rUpperLeg.rotation.x, tRLegX, k, dt);
      if (lLowerLeg) lLowerLeg.rotation.x = expDamp(lLowerLeg.rotation.x, tLShinX, k, dt);
      if (rLowerLeg) rLowerLeg.rotation.x = expDamp(rLowerLeg.rotation.x, tRShinX, k, dt);
      if (lUpperArm) {
        lUpperArm.rotation.z = expDamp(lUpperArm.rotation.z, tLArmZ, k, dt);
        lUpperArm.rotation.x = expDamp(lUpperArm.rotation.x, tLArmX, k, dt);
      }
      if (rUpperArm) {
        rUpperArm.rotation.z = expDamp(rUpperArm.rotation.z, tRArmZ, k, dt);
        rUpperArm.rotation.x = expDamp(rUpperArm.rotation.x, tRArmX, k, dt);
      }
      if (lLowerArm) lLowerArm.rotation.y = expDamp(lLowerArm.rotation.y, tLForeY, k, dt);
      if (rLowerArm) rLowerArm.rotation.y = expDamp(rLowerArm.rotation.y, tRForeY, k, dt);
      if (spine) spine.rotation.x = expDamp(spine.rotation.x, tSpineX, k, dt);
      if (head) {
        head.rotation.y = expDamp(head.rotation.y, tHeadY, k, dt);
        head.rotation.x = expDamp(head.rotation.x, tHeadX, k, dt);
      }
    }

    // Expressive VRM face animation: natural blinking, smooth lip-sync, and joyful celebration!
    if (vrm.expressionManager) {
      const mouth = isSpeaking ? Math.max(0, Math.sin(elapsed * 13.5 + phase) * 0.5 + 0.22) : 0;
      const blinkCycle = (elapsed + phase * 1.3) % 4.1;
      const blink = blinkCycle > 3.92 ? Math.sin(((blinkCycle - 3.92) / 0.18) * Math.PI) : 0;
      vrm.expressionManager.setValue('aa', mouth);
      vrm.expressionManager.setValue('blink', blink);
      vrm.expressionManager.setValue('happy', pose === 'celebrating' ? 0.92 : isSpeaking ? 0.2 : 0.05);
    }

    vrm.update(dt);
  }
}

export interface SadraActorSquad {
  group: THREE.Group;
  actors: SadraCharacterActor[];
  getVrmLoadedCount: () => number;
  isVrmLoadComplete: () => boolean;
  ensureVrmsLoaded: () => Promise<number>;
  applySeatLayout: (seat: SeatPoint) => SadraSeatBriefingLayout;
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

  let loadPromise: Promise<number> | null = null;
  let loadCompleted = false;

  const ensureVrmsLoaded = (): Promise<number> => {
    if (loadPromise) return loadPromise;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    const tasks = actors.map(
      (actor) =>
        new Promise<void>((resolve) => {
          // Relative path `./vrm/<name>.vrm` works seamlessly on BOTH localhost and GitHub Pages!
          const url = `./vrm/${actor.config.fileName}`;
          fetch(url, { method: 'HEAD' })
            .then((res) => {
              const contentType = res.headers.get('content-type') || '';
              if (!res.ok || contentType.includes('text/html')) {
                resolve();
                return;
              }
              loader.load(
                url,
                (gltf) => {
                  const vrm = gltf.userData.vrm as VRM | undefined;
                  if (vrm) {
                    actor.attachVrm(vrm);
                  }
                  resolve();
                },
                undefined,
                () => resolve()
              );
            })
            .catch(() => resolve());
        })
    );

    loadPromise = Promise.all(tasks).then(() => {
      loadCompleted = true;
      return actors.filter((a) => a.vrmLoaded).length;
    });
    return loadPromise;
  };

  const applySeatLayout = (seat: SeatPoint): SadraSeatBriefingLayout => {
    const layout = computeBriefingLayoutForSeat(seat);
    actors.forEach((actor) => {
      const station = layout.stationsById[actor.config.id];
      if (station) {
        actor.setDynamicStation(station);
      }
    });
    return layout;
  };

  return {
    group,
    actors,
    getVrmLoadedCount: () => actors.filter((a) => a.vrmLoaded).length,
    isVrmLoadComplete: () => loadCompleted,
    ensureVrmsLoaded,
    applySeatLayout,
  };
}

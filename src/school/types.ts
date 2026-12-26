export type ViewpointId =
  | 'center'
  | 'boys_expo'
  | 'lobby'
  | 'avicenna'
  | 'avicenna_inside'
  | 'girls_yard'
  | 'girls_expo'
  | 'girls_passage'
  | 'girls_hs_yard'
  | 'girls_hs_expo'
  | 'girls_hs_passage'
  | 'buffet'
  | 'tech'
  | 'highschool'
  | 'basketball'
  | 'futsal'
  | 'mosque'
  | 'basement'
  | 'basement_central'
  | 'sadra_hall';

export type ActiveZone = 'outside' | 'lobby' | 'avicenna' | 'basement' | 'sadra';

export type LightingMode = 'iran-live' | 'morning' | 'sunny' | 'golden' | 'night';

export type CameraMode = 'walk' | 'aerial';

export type QualityMode = 'light' | 'high';

export type PortalSequencePhase = 'idle' | 'opening' | 'suction' | 'welcome' | 'ready';

export type SadraMissionPhase =
  | 'idle'
  | 'preparing'
  | 'knocking'
  | 'entering'
  | 'lights_out'
  | 'briefing'
  | 'launch_ready'
  | 'launching'
  | 'victory';

export type SadraProjectorMode =
  | 'standby'
  | 'alert'
  | 'tracking'
  | 'armed'
  | 'strike'
  | 'victory';

export interface SadraDialogueBeat {
  id: string;
  speakerId: string;
  speakerName: string;
  speakerRole: string;
  callsign: string;
  accentHex: string;
  text: string;
  projectorMode: SadraProjectorMode;
  durationSec: number;
}

export interface SadraMissionSnapshot {
  phase: SadraMissionPhase;
  beatIndex: number;
  totalBeats: number;
  currentBeat: SadraDialogueBeat | null;
  launchProgress: number;
  vrmLoadedCount: number;
  vrmReady: boolean;
}

export type SportModeId = 'football' | 'basketball';
export type LegendEasterEggId = 'fireworks' | 'jetpack';

export interface ExhibitionProgressState {
  points: number;
  spentPoints: number;
  viewedBoothIds: string[];
  gatesEnabled: boolean;
  legendAwarded: boolean;
  funActivitiesUnlocked: boolean;
  exhibitionCompleted: boolean;
  sadraCompleted: boolean;
  replayAnimations: boolean;
  eatenFoodIds: BuffetItemId[];
  playedSports: SportModeId[];
  discoveredEasterEggs: LegendEasterEggId[];
  peerlessAwarded: boolean;
}

export interface PeerlessProgress {
  boothsViewed: number;
  boothsTotal: number;
  legendDone: boolean;
  foodsEaten: number;
  foodsTotal: number;
  sportsPlayed: number;
  sportsTotal: number;
  easterEggsFound: number;
  easterEggsTotal: number;
  completedCategories: number;
  totalCategories: number;
}

export type BuffetItemId = 'donut' | 'sandwich' | 'juice';

export interface BuffetItemConfig {
  id: BuffetItemId;
  name: string;
  subtitle: string;
  cost: number;
  maxBites: number;
  actionVerb: string;
  accentHex: string;
}

export interface HeldSnackState {
  itemId: BuffetItemId;
  name: string;
  bitesLeft: number;
  maxBites: number;
  actionVerb: string;
  isEating: boolean;
}

export type MiniGameMode = 'none' | 'football' | 'basketball';

export type MiniGameFeedbackKind = 'idle' | 'score' | 'miss' | 'saved' | 'rim';

export interface MiniGameSnapshot {
  mode: MiniGameMode;
  phase: 'aiming' | 'flying' | 'result';
  score: number;
  streak: number;
  bestStreak: number;
  attempts: number;
  aimNormalized: number; // -1 (left) .. +1 (right)
  power: number; // 0 .. 1
  feedbackKind: MiniGameFeedbackKind;
  feedbackText: string;
}

export interface HallLockInfo {
  hall: 'avicenna' | 'sadra';
  requiredPoints: number;
  currentPoints: number;
  remainingPoints: number;
  title: string;
  message: string;
}

export type StoryChapterId =
  | 'boys_kids_tour'
  | 'boys_sec_tour'
  | 'girls_school_tour'
  | 'girls_hs_tour'
  | 'enter_avicenna'
  | 'sit_and_portal';

export type SchoolDivision =
  | 'boys-secondary'
  | 'boys-kids'
  | 'girls-secondary'
  | 'girls-kids';

export type ExhibitionPropType = 'laptop' | 'space' | 'lab' | 'diorama' | 'engineering';

export interface ProjectHighlight {
  id: string;
  title: string;
  description: string;
}

export interface ProjectCreator {
  fullName: string;
  monogram: string;
  gradeAndMajor: string;
  festivalSection: string;
  role: string;
  bio: string;
}

export interface ExhibitionProject {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  categoryLabel: string;
  gradeLevel: string;
  schoolDivision: SchoolDivision;
  badgeLabel: string;
  author: string;
  detailHeading: string;
  detailHook: string;
  overviewParagraphs: string[];
  highlights: ProjectHighlight[];
  capabilities: string[];
  creator: ProjectCreator;
  primaryHex: string;
  secondaryHex: string;
  propType: ExhibitionPropType;
}

export interface ExhibitionBoothPlacement {
  index: number;
  project: ExhibitionProject;
  x: number;
  z: number;
  /** Y-axis rotation in radians: +PI/2 faces East (+X), -PI/2 faces West (-X). */
  facing: number;
  rowId: string;
}

export interface ExhibitionArchwayConfig {
  id: string;
  division: SchoolDivision;
  title: string;
  subtitle: string;
  xLeft: number;
  xRight: number;
  z: number;
  primaryHex: string;
  accentHex: string;
}

export interface ViewpointConfig {
  id: ViewpointId;
  label: string;
  pos: [number, number];
  /** Optional spawn floor elevation (e.g. -1.4 for underground Basement & Sadra Hall viewpoints). */
  spawnY?: number;
  yaw: number;
  pitch: number;
}

export interface SeatPoint {
  id: number;
  row: number;
  col: number;
  side: 'north' | 'south';
  x: number;
  y: number;
  z: number;
  aisleX: number;
  aisleZ: number;
  yaw: number;
  /** Optional Persian display label shown in the sit/stand HUD bar. */
  label?: string;
  /** Optional eye height above floor elevation `y` while seated (defaults to 1.04m). */
  sitEyeHeight?: number;
  /** True only for Avicenna Hall seats that trigger the 3-Act Stage Portal Vortex sequence. */
  triggersPortal?: boolean;
  /** True for Sadra Conference Hall seats that trigger the Warzone-style Tactical Briefing Mission. */
  triggersSadraMission?: boolean;
}

export interface AABBCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Optional height cap — if the player is standing at or above this Y, they pass over it. */
  maxY?: number;
  /** Optional minimum Y — if the player is standing below this Y, collider is ignored (for upper stories). */
  minY?: number;
}

export interface StructuralBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  category: 'building' | 'wall' | 'kiosk' | 'prop' | 'tree';
}

export interface WalkableZone {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Multi-level floor tag: 'basement' only applies underground, 'transition' connects stories, default is surface/lobby. */
  level?: 'surface' | 'basement' | 'transition';
  heightAt: (x: number, z: number) => number;
}

export interface MoveResult {
  x: number;
  z: number;
  groundY: number;
}

export interface LightSlotConfig {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
  decay: number;
}


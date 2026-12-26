import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildAvicennaHall, type AvicennaPortalRig } from './builders/buildAvicennaHall';
import {
  buildBasementCentral,
  type SingleSwingDoorRig,
  type SlidingGlassDoorRig,
} from './builders/buildBasementCentral';
import { buildExhibitionBooths } from './builders/buildExhibitionBooths';
import { buildGirlsHighSchool } from './builders/buildGirlsHighSchool';
import { buildGirlsSchool } from './builders/buildGirlsSchool';
import { buildGround } from './builders/buildGround';
import {
  buildMainBuildings,
  type AnimatedFlagRef,
  type EntranceDoorRig,
} from './builders/buildMainBuildings';
import { buildMainInterior } from './builders/buildMainInterior';
import { buildMosqueAndWest } from './builders/buildMosqueAndWest';
import { buildSadraHall, type SadraBriefingRig } from './builders/buildSadraHall';
import { buildSouthEastZone } from './builders/buildSouthEastZone';
import { buildSportsAndProps } from './builders/buildSportsAndProps';
import { buildTrees } from './builders/buildTrees';
import {
  BOYS_EXHIBITION_BOOTHS,
  GIRLS_EXHIBITION_BOOTHS,
  GIRLS_HS_EXHIBITION_BOOTHS,
} from './exhibitionProjects';
import {
  computeIranSkyLighting,
  getEffectiveHour,
  getTehranTimeInfo,
  isNightLightingMode,
  type TehranTimeInfo,
} from './iranTimeLighting';
import { CAMPUS_COLLIDERS, PLAYER_EYE_HEIGHT, VIEWPOINTS } from './layoutData';
import { createSchoolMaterials, type SchoolMaterials } from './materials';
import {
  computeBidirectionalDoorStep,
  evaluatePortalVisibility,
  expDamp,
  getGroundHeight,
  resolvePlayerPosition,
  type PortalVisibilityResult,
} from './physics';
import {
  BuffetVendorController,
  FirstPersonSnackController,
} from './buffetSystem';
import { CourtyardMiniGameController } from './courtyardMiniGames';
import { LegendSurprisesController } from './legendSurprises';
import {
  canEnterAvicenna,
  canPlayFunActivities,
  createDefaultProgress,
  getActiveGateColliders,
  getHallLockInfo,
  shouldPlayAvicennaPortalAnimation,
  shouldPlaySadraCutscene,
  shouldShowStoryGuide,
} from './progression';
import { sadraAudio } from './sadraAudio';
import { SADRA_DIALOGUE_BEATS, type SadraSeatBriefingLayout } from './sadraVrmLoader';
import {
  evaluateStoryProgress,
  getStoryPathPoints,
  sampleDashedPath,
  STORY_CHAPTERS,
  type DashedPathSample,
} from './storyline';
import { createSchoolTextures, type SchoolTextures } from './textures';
import type {
  AABBCollider,
  ActiveZone,
  BuffetItemConfig,
  BuffetItemId,
  CameraMode,
  ExhibitionProgressState,
  ExhibitionProject,
  HallLockInfo,
  HeldSnackState,
  LegendEasterEggId,
  LightingMode,
  LightSlotConfig,
  MiniGameSnapshot,
  PortalSequencePhase,
  QualityMode,
  SadraMissionPhase,
  SadraMissionSnapshot,
  SadraProjectorMode,
  SeatPoint,
  SportModeId,
  ViewpointId,
} from './types';

export type { ActiveZone, TehranTimeInfo };

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface SceneCallbacks {
  onProgress?: (percent: number, label: string) => void;
  onReady?: () => void;
  onError?: (message: string) => void;
  onContextLost?: (lost: boolean) => void;
  onSeatChange?: (seat: SeatPoint | null) => void;
  onPortalPhaseChange?: (phase: PortalSequencePhase) => void;
  onZoneChange?: (zone: ActiveZone) => void;
  onProjectSelect?: (project: ExhibitionProject) => void;
  onProjectHover?: (project: ExhibitionProject | null) => void;
  onStoryChapterChange?: (chapterIndex: number) => void;
  onIranTimeUpdate?: (info: TehranTimeInfo) => void;
  onHallLocked?: (info: HallLockInfo) => void;
  onSadraMissionChange?: (snapshot: SadraMissionSnapshot) => void;
  onSadraVictory?: () => void;
  onExhibitionCompleted?: () => void;
  onOpenBuffet?: () => void;
  onHeldSnackChange?: (snack: HeldSnackState | null) => void;
  onSnackFinished?: (item: BuffetItemConfig) => void;
  onMiniGameChange?: (snapshot: MiniGameSnapshot) => void;
  onSportPlayed?: (sport: SportModeId) => void;
  onFireworksBlockedDaytime?: () => void;
  onEasterEggTriggered?: (egg: LegendEasterEggId, active: boolean) => void;
}

export class SchoolSceneController {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private envTexture: THREE.Texture | null = null;
  private textures!: SchoolTextures;
  private materials!: SchoolMaterials;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fillLight!: THREE.DirectionalLight;
  private baseSunIntensity = 1.38;
  private baseHemiIntensity = 0.74;
  private baseFillIntensity = 0.36;
  private targetSunIntensity = 1.38;
  private targetHemiIntensity = 0.74;
  private targetFillIntensity = 0.36;
  private skyMat!: THREE.ShaderMaterial;
  private skyMesh!: THREE.Mesh;

  // Visibility-culled zone groups:
  // - exteriorCampusGroup: Boys' Yard + Boys' 29 booths (culled indoors & deep inside Girls' Yards!)
  // - girlsCampusGroup: Girls' Elementary + Girls' Kids 10 booths (culled indoors, Boys' Yard & deep inside Girls' HS!)
  // - girlsHsCampusGroup: Girls' High School + Girls' Secondary 11 booths (culled indoors & East of Girls' Elementary!)
  // - sharedCampusGroup: Shared Mosque + Boys/Girls dividing wall (visible outdoors across Boys' & Girls' Elem!)
  private exteriorCampusGroup!: THREE.Group;
  private girlsCampusGroup!: THREE.Group;
  private girlsHsCampusGroup!: THREE.Group;
  private sharedCampusGroup!: THREE.Group;
  private mainBuildingsGroup!: THREE.Group;
  private interiorExteriorShells!: THREE.Group;
  private lobbyGroup!: THREE.Group;
  private avicennaGroup!: THREE.Group;
  private basementGroup!: THREE.Group;
  private basementExteriorStairsGroup!: THREE.Group;
  private sadraGroup!: THREE.Group;

  // Dedicated Portal Door Groups (mounted at scene root so doors NEVER vanish when walking away!)
  private mainEntrancePortalGroup!: THREE.Group;
  private avicennaDoorPortalGroup!: THREE.Group;
  private basementSlidingPortalGroup!: THREE.Group;
  private sadraDoorPortalGroup!: THREE.Group;
  private girlsHsGatePortalGroup!: THREE.Group;
  private entranceInteriorOccluder: THREE.Mesh | null = null;
  private entranceExteriorOccluder: THREE.Mesh | null = null;
  private passageOccluder: THREE.Mesh | null = null;
  private girlsHsGateOccluder: THREE.Mesh | null = null;
  private basementInteriorOccluder: THREE.Mesh | null = null;
  private basementExteriorOccluder: THREE.Mesh | null = null;

  private avicennaBackDoorBackdrop: THREE.Mesh | null = null;
  private avicennaLockSign: THREE.Mesh | null = null;
  private stageScreenMat: THREE.MeshStandardMaterial | null = null;
  private portalRig: AvicennaPortalRig | null = null;
  private sadraBriefingRig: SadraBriefingRig | null = null;

  // Score-Gate Progression & Active Colliders (Avicenna 50pts locked at door; Sadra 100pts secret Easter Egg!)
  private progressState: ExhibitionProgressState = createDefaultProgress();
  private activeColliders: AABBCollider[] = [...CAMPUS_COLLIDERS];
  private lastLockNoticeMs = 0;

  // Fixed 5-Slot Zero-Recompile Pooled Interior PointLight Rig (NUM_POINT_LIGHTS stays constant = 5 forever!)
  private readonly lightPool: THREE.PointLight[] = [];
  private readonly lightPoolTargetIntensities: number[] = [0, 0, 0, 0, 0];
  private lobbyLightConfigs: LightSlotConfig[] = [];
  private avicennaLightConfigs: LightSlotConfig[] = [];
  private basementLightConfigs: LightSlotConfig[] = [];
  private sadraLightConfigs: LightSlotConfig[] = [];
  private avicennaDimFactor = 1.0;
  private sadraDimFactor = 1.0;
  private sadraProjectorLightIntensity = 0;
  private sadraProjectorLightColor = 0x38bdf8;
  private portalLightIntensity = 0;
  private currentZone: ActiveZone = 'outside';

  // Sadra Hall 7-Act Cinematic Easter-Egg Mission State
  private sadraMissionPhase: SadraMissionPhase = 'idle';
  private sadraMissionTime = 0;
  private sadraActTime = 0;
  private sadraBeatIndex = 0;
  private sadraBeatElapsed = 0;
  private sadraLaunchElapsed = 0;
  private sadraConsoleReveal = 0;
  private sadraKnockPlayed = false;
  private sadraSwitchPlayed = false;
  private sadraProjectorBooted = false;
  private sadraSeatLayout: SadraSeatBriefingLayout | null = null;
  private readonly sadraCameraTargetPos = new THREE.Vector3(-25.15, -1.4 + 1.24, -40.4);
  private readonly sadraLookTarget = new THREE.Vector3(-14.58, -1.4 + 1.46, -40.25);
  private sadraLastSnapshotKey = '';

  private walkableSurfaces: THREE.Object3D[] = [];
  private targetRing!: THREE.Mesh;
  private animatedFlags: AnimatedFlagRef[] = [];
  private entranceDoors: EntranceDoorRig | null = null;
  private avicennaDoors: EntranceDoorRig | null = null;
  private passageDoors: EntranceDoorRig | null = null;
  private basementSlidingDoors: SlidingGlassDoorRig | null = null;
  private sadraDoor: SingleSwingDoorRig | null = null;
  private girlsHsGate: SingleSwingDoorRig | null = null;
  private doorOpenAngle = 0;
  private doorLockedDir = 0;
  private avDoorOpenAngle = 0;
  private avDoorLockedDir = 0;
  private passDoorOpenAngle = 0;
  private passDoorLockedDir = 0;
  private girlsHsGateAngle = 0;
  private girlsHsGateLockedDir = 0;
  private basementSlideProgress = 0;
  private sadraDoorAngle = 0;
  private sadraDoorLockedDir = 0;

  // Universal Campus Seating Registries (sit-able chairs & benches across all 9 culled zones) + Avicenna Portal Vortex
  private seatRegistries: Array<{
    group: THREE.Group;
    meshes: THREE.Object3D[];
    seats: SeatPoint[];
    maxDist: number;
  }> = [];
  private seatedSeat: SeatPoint | null = null;
  private stagePortalGlow = 0;
  private portalPhase: PortalSequencePhase = 'idle';
  private portalSeqTime = 0;
  private portalStartMs = 0;
  private readonly suctionStartPos = new THREE.Vector3();
  private suctionStartYaw = -Math.PI / 2;
  private suctionStartPitch = 0;
  private readonly portalSparkDummy = new THREE.Object3D();

  // Interactive 50-Project Exhibition Booths (split cleanly across Boys', Girls' Elementary & Girls' High School!)
  private boysBoothHitboxMesh: THREE.InstancedMesh | null = null;
  private girlsBoothHitboxMesh: THREE.InstancedMesh | null = null;
  private girlsHsBoothHitboxMesh: THREE.InstancedMesh | null = null;
  private boothScreenMaterials: THREE.MeshStandardMaterial[] = [];
  private exhibitionTextures: THREE.Texture[] = [];
  private hoveredProjectId: string | null = null;
  private hoveringSeat = false;
  private lastHoverCheck = 0;

  // Boys' Courtyard Donut Buffet (Rolling Shutter + Real VRM Vendor + 3D Edible Snacks), Sports & Legend Surprises
  private buffetHitboxMesh: THREE.Mesh | null = null;
  private buffetShutterPivot: THREE.Group | null = null;
  private buffetCounterSnacksGroup: THREE.Group | null = null;
  private buffetShutterOpen = 0;
  private buffetVendor: BuffetVendorController | null = null;
  private snackController: FirstPersonSnackController | null = null;
  private miniGameController: CourtyardMiniGameController | null = null;
  private legendSurprises: LegendSurprisesController | null = null;
  private jumpOffsetY = 0;
  private jumpVelY = 0;

  // Guided 5-Chapter Storyline + Animated 3D Dashed Floor Trail
  private storyGuideGroup!: THREE.Group;
  private storyDashMesh!: THREE.InstancedMesh;
  private storyBeaconGroup!: THREE.Group;
  private storyBeaconRing!: THREE.Mesh;
  private storyBeaconCore!: THREE.Mesh;
  private storyGuideVisible = true;
  private storyChapterIndex = 0;
  private storyRouteKey = '';
  private storyDashSamples: DashedPathSample[] = [];
  private readonly storyDashDummy = new THREE.Object3D();
  private readonly storyColorScratch = new THREE.Color();
  private readonly storyBaseColor = new THREE.Color(0x38bdf8);
  private readonly storyPulseColor = new THREE.Color(0xfef08a);

  // Dynamic Graphics Quality, Real-Time Iran Clock & Shadows State
  private qualityMode: QualityMode = 'light';
  private shadowsEnabled = true;
  private currentLightMode: LightingMode = 'iran-live';
  private currentNightFactor = 0;
  private iranClockTimer: number | null = null;

  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsed = 0;

  // Reusable scratch objects (zero GC in render loop)
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly pos = new THREE.Vector3(-1.5, PLAYER_EYE_HEIGHT, 7.5);
  private readonly vel = new THREE.Vector3();
  private readonly orbitTarget = new THREE.Vector3(-34.0, 1.5, -2.0);
  private autoTarget: THREE.Vector3 | null = null;
  private currentGroundY = 0;

  // Camera & Input State
  private mode: CameraMode = 'walk';
  private yaw = 0;
  private pitch = 0.04;
  private targetYaw = 0;
  private targetPitch = 0.04;
  private orbitRadius = 86;
  private targetOrbitRadius = 86;
  private orbitTheta = 0.34;
  private targetOrbitTheta = 0.34;
  private orbitPhi = 0.92;
  private targetOrbitPhi = 0.92;

  private readonly keys: Record<string, boolean> = {};
  private joyX = 0;
  private joyY = 0;
  private isDragging = false;
  private activePointerId: number | null = null;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastTapTime = 0;

  // Bound event listeners for clean teardown
  private readonly onKeyDown: (e: KeyboardEvent) => void;
  private readonly onKeyUp: (e: KeyboardEvent) => void;
  private readonly onPointerDown: (e: PointerEvent) => void;
  private readonly onPointerMove: (e: PointerEvent) => void;
  private readonly onPointerUp: (e: PointerEvent) => void;
  private readonly onWheel: (e: WheelEvent) => void;
  private readonly onDblClick: (e: MouseEvent) => void;
  private readonly onTouchEnd: (e: TouchEvent) => void;
  private readonly onResize: () => void;
  private readonly onWebglLost: (e: Event) => void;
  private readonly onWebglRestored: () => void;

  constructor(container: HTMLElement, callbacks: SceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.onKeyDown = (e) => {
      this.keys[e.code] = true;
      const isMoveKey = [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ].includes(e.code);

      if (this.sadraMissionPhase !== 'idle') {
        if (e.code === 'Escape') {
          this.standUp();
        } else if (e.code === 'Space' && this.sadraMissionPhase === 'launch_ready') {
          this.triggerSadraLaunch();
        }
        return;
      }

      if (this.miniGameController && this.miniGameController.getMode() !== 'none') {
        if (e.code === 'Escape') {
          this.exitMiniGame();
        } else if (e.code === 'Space') {
          e.preventDefault();
          this.miniGameController.shoot();
        }
        return;
      }

      if (e.code === 'KeyE' && this.snackController?.getState()) {
        this.snackController.takeBite();
        return;
      }

      if (isMoveKey) {
        this.autoTarget = null;
        if (this.seatedSeat) {
          this.standUp();
        }
      } else if ((e.code === 'Space' || e.code === 'Escape') && this.seatedSeat) {
        this.standUp();
      } else if (
        e.code === 'Space' &&
        !this.seatedSeat &&
        this.mode === 'walk' &&
        this.currentZone === 'outside' &&
        this.legendSurprises?.isJetpackActive() &&
        this.jumpOffsetY < 0.1
      ) {
        e.preventDefault();
        this.jumpVelY = 7.4;
        this.legendSurprises.spawnJetpackBurst(this.pos.x, this.currentGroundY + 0.4, this.pos.z);
        this.callbacks.onEasterEggTriggered?.('jetpack', true);
      }
    };

    this.onKeyUp = (e) => {
      this.keys[e.code] = false;
    };

    this.onPointerDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (this.activePointerId !== null) return;
      this.activePointerId = e.pointerId;
      this.isDragging = true;
      this.pointerDownX = e.clientX;
      this.pointerDownY = e.clientY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };

    this.onPointerMove = (e) => {
      if (this.isDragging) {
        if (e.pointerId !== this.activePointerId) return;
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;

        // Lock camera during Sadra Warzone cinematic briefing (except free look during launch!) or active courtyard mini-games!
        if (
          (this.sadraMissionPhase !== 'idle' && this.sadraMissionPhase !== 'launching') ||
          (this.miniGameController && this.miniGameController.getMode() !== 'none')
        ) {
          return;
        }

        if (this.mode === 'walk') {
          this.targetYaw -= dx * 0.0042;
          const minPitch = this.sadraMissionPhase === 'launching' ? -0.85 : -0.62;
          const maxPitch = this.sadraMissionPhase === 'launching' ? 0.95 : 0.68;
          this.targetPitch = Math.max(minPitch, Math.min(maxPitch, this.targetPitch - dy * 0.0036));
        } else {
          this.targetOrbitTheta -= dx * 0.006;
          this.targetOrbitPhi = Math.max(0.28, Math.min(1.42, this.targetOrbitPhi - dy * 0.005));
        }
        return;
      }

      // Lightweight throttled desktop hover check for visible 3D exhibition booths & sit-able chairs/benches
      if (
        e.pointerType === 'mouse' &&
        (this.mode === 'walk' ||
          this.boysBoothHitboxMesh ||
          this.girlsBoothHitboxMesh ||
          this.girlsHsBoothHitboxMesh)
      ) {
        const now = performance.now();
        if (now - this.lastHoverCheck > 45) {
          this.lastHoverCheck = now;
          this.checkPointerHover(e.clientX, e.clientY);
        }
      }
    };

    this.onPointerUp = (e) => {
      if (!this.isDragging || e.pointerId !== this.activePointerId) return;
      this.isDragging = false;
      this.activePointerId = null;
      const dragDist = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
      if (dragDist < 7) {
        // Priority 0: Clicking the physical 3D red launch button on Sadra desk fires the missile!
        if (this.sadraMissionPhase === 'launch_ready' && this.tryClickSadraLaunchButton(e.clientX, e.clientY)) {
          return;
        }
        if (
          this.sadraMissionPhase !== 'idle' ||
          (this.miniGameController && this.miniGameController.getMode() !== 'none')
        ) {
          return;
        }
        // Priority 1: Clicking any of the 50 3D project exhibition booths opens its detail modal!
        if (this.trySelectProjectAtPointer(e.clientX, e.clientY)) {
          return;
        }
        // Priority 1b: Clicking Donut Buffet window or Boys' Courtyard Futsal/Basketball starter balls!
        if (this.mode === 'walk' && this.tryInteractCourtyardActivity(e.clientX, e.clientY)) {
          return;
        }
        // Priority 2: Clicking any chair or bench across the entire campus sits down smoothly
        if (this.mode === 'walk') {
          this.trySitAtPointer(e.clientX, e.clientY);
        }
      }
    };

    this.onWheel = (e) => {
      if (this.mode === 'aerial') {
        e.preventDefault();
        this.targetOrbitRadius = Math.max(20, Math.min(165, this.targetOrbitRadius + e.deltaY * 0.045));
      }
    };

    this.onDblClick = (e) => {
      if (!this.seatedSeat) {
        this.triggerGroundWalk(e.clientX, e.clientY);
      }
    };

    this.onTouchEnd = (e) => {
      if (e.changedTouches.length === 1) {
        const now = Date.now();
        if (now - this.lastTapTime < 300 && !this.seatedSeat) {
          this.triggerGroundWalk(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
        }
        this.lastTapTime = now;
      }
    };

    this.onResize = () => {
      if (this.disposed || !this.renderer || !this.camera) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    this.onWebglLost = (e) => {
      e.preventDefault();
      this.callbacks.onContextLost?.(true);
    };

    this.onWebglRestored = () => {
      this.callbacks.onContextLost?.(false);
    };

    this.init();
  }

  private yieldFrame(): Promise<void> {
    return new Promise((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  }

  private reportProgress(percent: number, label: string): void {
    if (!this.disposed) {
      this.callbacks.onProgress?.(percent, label);
    }
  }

  private collectDynamicRoots(): Set<THREE.Object3D> {
    const dyn = new Set<THREE.Object3D>();
    const add = (obj?: THREE.Object3D | null) => {
      if (obj) dyn.add(obj);
    };
    add(this.camera);
    add(this.targetRing);
    add(this.storyGuideGroup);
    add(this.portalRig?.root);
    add(this.skyMesh);
    add(this.sunLight);
    add(this.hemiLight);
    add(this.fillLight);
    for (const l of this.lightPool) add(l);
    for (const f of this.animatedFlags) add(f.mesh);
    add(this.entranceDoors?.leftPivot);
    add(this.entranceDoors?.rightPivot);
    add(this.avicennaDoors?.leftPivot);
    add(this.avicennaDoors?.rightPivot);
    add(this.passageDoors?.leftPivot);
    add(this.passageDoors?.rightPivot);
    add(this.basementSlidingDoors?.northLeaf);
    add(this.basementSlidingDoors?.southLeaf);
    add(this.sadraDoor?.pivot);
    add(this.girlsHsGate?.pivot);
    add(this.sadraBriefingRig?.actorSquad.group);
    add(this.sadraBriefingRig?.launchConsoleGroup);
    add(this.sadraBriefingRig?.projectorBeamMesh);
    add(this.buffetShutterPivot);
    add(this.buffetCounterSnacksGroup);
    add(this.buffetVendor?.root);
    add(this.miniGameController?.root);
    add(this.legendSurprises?.root);
    return dyn;
  }

  /**
   * Freezes world matrices on all static architectural geometry once after build
   * so Three.js spends near-zero CPU traversing static buildings every frame.
   */
  private freezeStaticMatrices(): void {
    this.scene.updateMatrixWorld(true);
    const dynamicRoots = this.collectDynamicRoots();
    const visit = (obj: THREE.Object3D, insideDynamic: boolean) => {
      const isDyn = insideDynamic || dynamicRoots.has(obj);
      if (!isDyn && obj !== this.scene) {
        obj.matrixAutoUpdate = false;
      }
      for (let i = 0; i < obj.children.length; i++) {
        visit(obj.children[i], isDyn);
      }
    };
    visit(this.scene, false);
  }

  /**
   * Pre-uploads every procedural CanvasTexture and exhibition graphic to GPU VRAM during initial load
   * so first-time entry into any school wing, corridor, or hall has ZERO texture-upload frame spikes.
   */
  private uploadAllTexturesToGpu(): void {
    const uploaded = new Set<THREE.Texture>();
    const initTex = (tex: unknown) => {
      if (tex instanceof THREE.Texture && !uploaded.has(tex)) {
        uploaded.add(tex);
        this.renderer.initTexture(tex);
      }
    };
    Object.values(this.textures).forEach(initTex);
    this.exhibitionTextures.forEach(initTex);
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (let i = 0; i < mats.length; i++) {
          const m = mats[i] as Record<string, unknown> | undefined;
          if (!m) continue;
          initTex(m.map);
          initTex(m.emissiveMap);
          initTex(m.roughnessMap);
          initTex(m.bumpMap);
          initTex(m.alphaMap);
        }
      }
    });
  }

  private async init(): Promise<void> {
    try {
      this.reportProgress(6, 'راه‌اندازی موتور گرافیک سه‌بعدی...');
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 340);
      this.scene.add(this.camera);

      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.06;
      this.shadowsEnabled = !this.isSoftwareGl;
      this.renderer.shadowMap.enabled = this.shadowsEnabled;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.container.appendChild(this.renderer.domElement);

      // Studio PBR Environment Reflections
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
      this.scene.environment = this.envTexture;
      this.scene.environmentIntensity = 0.94;
      roomEnv.dispose();
      pmrem.dispose();

      // Stage 1: Procedural Textures, Shared PBR Materials, Sky & Fixed 5-Slot Interior Light Pool
      this.reportProgress(16, 'ساخت بافت‌ها و نورپردازی محیط مجتمع...');
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.textures = createSchoolTextures(maxAniso);
      this.materials = createSchoolMaterials(this.textures);
      this.buildSkyAndLights();
      await this.yieldFrame();
      if (this.disposed) return;

      // Dedicated Smart Culling Groups:
      this.exteriorCampusGroup = new THREE.Group();
      this.exteriorCampusGroup.name = 'zone_boys_exterior_campus';
      this.scene.add(this.exteriorCampusGroup);

      this.girlsCampusGroup = new THREE.Group();
      this.girlsCampusGroup.name = 'zone_girls_exterior_campus';
      this.scene.add(this.girlsCampusGroup);

      this.girlsHsCampusGroup = new THREE.Group();
      this.girlsHsCampusGroup.name = 'zone_girls_hs_exterior_campus';
      this.scene.add(this.girlsHsCampusGroup);

      this.sharedCampusGroup = new THREE.Group();
      this.sharedCampusGroup.name = 'zone_shared_perimeter';
      this.scene.add(this.sharedCampusGroup);

      this.mainBuildingsGroup = new THREE.Group();
      this.mainBuildingsGroup.name = 'zone_main_buildings';
      this.scene.add(this.mainBuildingsGroup);

      this.interiorExteriorShells = new THREE.Group();
      this.interiorExteriorShells.name = 'zone_interior_exterior_shells';
      this.scene.add(this.interiorExteriorShells);

      const extSceneProxy = this.exteriorCampusGroup as unknown as THREE.Scene;
      const girlsSceneProxy = this.girlsCampusGroup as unknown as THREE.Scene;
      const girlsHsSceneProxy = this.girlsHsCampusGroup as unknown as THREE.Scene;
      const sharedSceneProxy = this.sharedCampusGroup as unknown as THREE.Scene;
      const mainSceneProxy = this.mainBuildingsGroup as unknown as THREE.Scene;

      // Stage 2: Boys' & Girls' Campus Architecture, Grounds, Mosque, Sports & Landscaping
      this.reportProgress(34, 'مدل‌سازی حیاط و ساختمان‌های مدارس پسرانه و دخترانه...');
      const groundRes = buildGround(extSceneProxy, this.textures, this.materials);
      this.walkableSurfaces = [groundRes.walkableGround];
      this.targetRing = groundRes.targetRing;
      this.scene.add(this.targetRing);

      const mainRes = buildMainBuildings(mainSceneProxy, this.textures, this.materials);
      this.animatedFlags = mainRes.animatedFlags;
      this.entranceDoors = mainRes.entranceDoors;
      this.mainEntrancePortalGroup = mainRes.entrancePortalGroup;
      this.entranceInteriorOccluder = mainRes.entranceInteriorOccluder;
      this.entranceExteriorOccluder = mainRes.entranceExteriorOccluder;
      this.scene.add(this.mainEntrancePortalGroup);

      this.passageDoors = mainRes.passageDoors;
      this.passageOccluder = mainRes.passageOccluder;
      this.sharedCampusGroup.add(mainRes.sharedBoundaryGroup);

      const seRes = buildSouthEastZone(extSceneProxy, this.textures, this.materials);
      this.buffetHitboxMesh = seRes.buffetHitboxMesh;
      this.buffetShutterPivot = seRes.buffetShutterPivot;
      this.buffetCounterSnacksGroup = seRes.buffetCounterSnacksGroup;

      const initiallyUnlocked = canPlayFunActivities(this.progressState);
      this.buffetShutterOpen = initiallyUnlocked ? 1 : 0;
      this.buffetShutterPivot.scale.y = initiallyUnlocked ? 0.06 : 1.0;
      this.buffetCounterSnacksGroup.visible = initiallyUnlocked;

      // Mount real VRM Donut Buffet shopkeeper behind serving window + 1st-person 3D edible snack rig + Boys' Courtyard mini-games & Legend surprises!
      this.buffetVendor = new BuffetVendorController(seRes.buffetVendorAnchor);
      this.buffetVendor.root.visible = initiallyUnlocked;
      this.exteriorCampusGroup.add(this.buffetVendor.root);
      void this.buffetVendor.loadVrm();

      this.snackController = new FirstPersonSnackController(
        (snack) => this.callbacks.onHeldSnackChange?.(snack),
        (item) => this.callbacks.onSnackFinished?.(item)
      );
      this.camera.add(this.snackController.root);

      this.miniGameController = new CourtyardMiniGameController(
        (snap) => this.callbacks.onMiniGameChange?.(snap),
        (sport) => this.callbacks.onSportPlayed?.(sport)
      );
      this.miniGameController.setUnlocked(initiallyUnlocked);
      this.exteriorCampusGroup.add(this.miniGameController.root);
      void this.miniGameController.loadGoalkeeperVrm();

      this.legendSurprises = new LegendSurprisesController();
      this.legendSurprises.setUnlocked(initiallyUnlocked);
      this.legendSurprises.setIsNight(this.isNightTime());
      this.exteriorCampusGroup.add(this.legendSurprises.root);

      const mosqueRes = buildMosqueAndWest(sharedSceneProxy, this.textures, this.materials);
      const sportsRes = buildSportsAndProps(extSceneProxy, this.materials);
      buildTrees(extSceneProxy, this.textures, this.materials);

      const girlsRes = buildGirlsSchool(girlsSceneProxy, this.textures, this.materials);
      this.walkableSurfaces.push(girlsRes.walkableGround);
      this.animatedFlags.push(...girlsRes.animatedFlags);

      const girlsHsRes = buildGirlsHighSchool(girlsHsSceneProxy, this.textures, this.materials);
      this.walkableSurfaces.push(girlsHsRes.walkableGround);
      this.animatedFlags.push(...girlsHsRes.animatedFlags);
      this.girlsHsGatePortalGroup = girlsHsRes.connectingGatePortalGroup;
      this.girlsHsGate = girlsHsRes.connectingGate;
      this.girlsHsGateOccluder = girlsHsRes.connectingGateOccluder;
      this.scene.add(this.girlsHsGatePortalGroup);
      await this.yieldFrame();
      if (this.disposed) return;

      // Stage 3: 50 School-Differentiated 3D Project Exhibition Booths + 4 Pavilion Archways
      this.reportProgress(54, 'آماده‌سازی ۵۰ غرفه نمایشگاه پروژه‌های دانش‌آموزی...');
      const expoRes = buildExhibitionBooths(
        this.exteriorCampusGroup,
        this.girlsCampusGroup,
        this.girlsHsCampusGroup,
        maxAniso
      );
      this.boysBoothHitboxMesh = expoRes.boysHitboxMesh;
      this.girlsBoothHitboxMesh = expoRes.girlsHitboxMesh;
      this.girlsHsBoothHitboxMesh = expoRes.girlsHsHitboxMesh;
      this.boothScreenMaterials = expoRes.screenMaterials;
      this.exhibitionTextures = expoRes.textures;
      await this.yieldFrame();
      if (this.disposed) return;

      // Stage 4: Main Lobby, Avicenna Hall, Underground Basement Central Wing & Executive Sadra Hall
      this.reportProgress(72, 'مدل‌سازی لابی، سالن ابن‌سینا و بخش مرکزی زیرزمین...');
      const interiorRes = buildMainInterior(this.scene, this.textures, this.materials);
      this.lobbyGroup = interiorRes.group;
      this.lobbyLightConfigs = interiorRes.lightConfigs;
      this.avicennaDoors = interiorRes.avicennaDoors;
      this.avicennaLockSign = interiorRes.avicennaLockSign;
      this.avicennaLockSign.visible = !canEnterAvicenna(this.progressState);
      this.avicennaDoorPortalGroup = interiorRes.avicennaDoorPortalGroup;
      this.scene.add(this.avicennaDoorPortalGroup);
      this.walkableSurfaces.push(...interiorRes.walkableMeshes);
      this.interiorExteriorShells.add(interiorRes.exteriorShell);

      const avHallRes = buildAvicennaHall(this.scene, this.textures, this.materials);
      this.avicennaGroup = avHallRes.group;
      this.avicennaBackDoorBackdrop = avHallRes.backDoorBackdrop;
      if (this.avicennaBackDoorBackdrop) {
        this.avicennaBackDoorBackdrop.visible = false;
      }
      this.stageScreenMat = avHallRes.stageScreenMat;
      this.portalRig = avHallRes.portalRig;
      this.avicennaLightConfigs = avHallRes.lightConfigs;
      this.walkableSurfaces.push(...avHallRes.walkableMeshes);
      this.interiorExteriorShells.add(avHallRes.exteriorShell);

      const basementRes = buildBasementCentral(this.textures, this.materials);
      this.basementGroup = basementRes.group;
      this.basementExteriorStairsGroup = basementRes.exteriorStairsGroup;
      this.basementSlidingPortalGroup = basementRes.slidingDoorsPortalGroup;
      this.basementInteriorOccluder = basementRes.basementInteriorOccluder;
      this.basementExteriorOccluder = basementRes.basementExteriorOccluder;
      this.sadraDoorPortalGroup = basementRes.sadraDoorPortalGroup;
      this.basementLightConfigs = basementRes.lightConfigs;
      this.basementSlidingDoors = basementRes.slidingDoors;
      this.sadraDoor = basementRes.sadraDoor;
      this.scene.add(this.basementGroup);
      this.scene.add(this.basementExteriorStairsGroup);
      this.scene.add(this.basementSlidingPortalGroup);
      this.scene.add(this.sadraDoorPortalGroup);
      this.walkableSurfaces.push(...basementRes.walkableMeshes);

      const sadraRes = buildSadraHall(this.textures, this.materials);
      this.sadraGroup = sadraRes.group;
      this.sadraLightConfigs = sadraRes.lightConfigs;
      this.sadraBriefingRig = sadraRes.briefingRig;
      this.scene.add(this.sadraGroup);
      this.walkableSurfaces.push(...sadraRes.walkableMeshes);
      // Preload all 5 VRM character models smoothly in the background right away so they are ready before animation starts!
      void this.sadraBriefingRig.actorSquad.ensureVrmsLoaded();

      // Register all 8 visibility-culled seat registries (324 sit-able chairs & benches across the entire campus!)
      this.seatRegistries = [
        {
          group: this.avicennaGroup,
          meshes: avHallRes.seatInteractiveMeshes,
          seats: avHallRes.seats,
          maxDist: 32,
        },
        {
          group: this.sadraGroup,
          meshes: sadraRes.seatHitboxMesh ? [sadraRes.seatHitboxMesh] : [],
          seats: sadraRes.seats,
          maxDist: 18,
        },
        {
          group: this.basementGroup,
          meshes: basementRes.seatHitboxMesh ? [basementRes.seatHitboxMesh] : [],
          seats: basementRes.seats,
          maxDist: 16,
        },
        {
          group: this.lobbyGroup,
          meshes: interiorRes.seatHitboxMesh ? [interiorRes.seatHitboxMesh] : [],
          seats: interiorRes.seats,
          maxDist: 16,
        },
        {
          group: this.exteriorCampusGroup,
          meshes: sportsRes.seatHitboxMesh ? [sportsRes.seatHitboxMesh] : [],
          seats: sportsRes.seats,
          maxDist: 18,
        },
        {
          group: this.mainBuildingsGroup,
          meshes: mainRes.canopySeatHitboxMesh ? [mainRes.canopySeatHitboxMesh] : [],
          seats: mainRes.canopySeats,
          maxDist: 18,
        },
        {
          group: this.girlsCampusGroup,
          meshes: girlsRes.seatHitboxMesh ? [girlsRes.seatHitboxMesh] : [],
          seats: girlsRes.seats,
          maxDist: 18,
        },
        {
          group: this.girlsHsCampusGroup,
          meshes: girlsHsRes.seatHitboxMesh ? [girlsHsRes.seatHitboxMesh] : [],
          seats: girlsHsRes.seats,
          maxDist: 18,
        },
        {
          group: this.sharedCampusGroup,
          meshes: mosqueRes.seatHitboxMesh ? [mosqueRes.seatHitboxMesh] : [],
          seats: mosqueRes.seats,
          maxDist: 18,
        },
      ];

      this.buildStoryGuideMeshes();
      await this.yieldFrame();
      if (this.disposed) return;

      // Stage 5: Initial Viewpoint, Real-Time Iran Lighting, Static Matrix Freeze & Full GPU Texture Pre-Upload
      this.reportProgress(86, 'بارگذاری کامل بافت‌ها و هندسه‌ها در حافظه گرافیکی...');
      this.setLightingMode('iran-live');
      this.jumpToView('center');
      this.rebuildStoryPath(true);
      this.callbacks.onStoryChapterChange?.(this.storyChapterIndex);

      this.iranClockTimer = window.setInterval(() => {
        if (this.disposed) return;
        this.callbacks.onIranTimeUpdate?.(getTehranTimeInfo());
        if (this.currentLightMode === 'iran-live') {
          this.setLightingMode('iran-live');
        }
      }, 30000);

      this.freezeStaticMatrices();
      this.uploadAllTexturesToGpu();
      await this.yieldFrame();
      if (this.disposed) return;

      // Stage 6: Pre-Compile ALL Shaders & Warm Up GPU VBOs Across All Zones Before First Frame!
      this.reportProgress(96, 'کامپایل شیدرها برای جابه‌جایی کاملاً روان و بدون لگ...');
      if (!this.isSoftwareGl) {
        this.exteriorCampusGroup.visible = true;
        this.girlsCampusGroup.visible = true;
        this.girlsHsCampusGroup.visible = true;
        this.sharedCampusGroup.visible = true;
        this.mainBuildingsGroup.visible = true;
        this.interiorExteriorShells.visible = true;
        this.lobbyGroup.visible = true;
        this.avicennaGroup.visible = true;
        this.basementGroup.visible = true;
        this.basementExteriorStairsGroup.visible = true;
        this.sadraGroup.visible = true;
        this.mainEntrancePortalGroup.visible = true;
        this.avicennaDoorPortalGroup.visible = true;
        this.basementSlidingPortalGroup.visible = true;
        this.sadraDoorPortalGroup.visible = true;
        this.girlsHsGatePortalGroup.visible = true;
        if (this.portalRig) this.portalRig.root.visible = true;

        this.renderer.compile(this.scene, this.camera);
        // 1-frame GPU warm-up upload so vertex buffers & shadow maps are 100% resident in VRAM before entry
        this.renderer.render(this.scene, this.camera);
        if (this.portalRig) this.portalRig.root.visible = false;
      }

      // Snap exact portal culling & pooled interior lights for starting viewpoint
      this.updateZoneCulling(true);
      this.reportProgress(100, 'همه بخش‌ها آماده بازدید هستند');

      this.attachEvents();
      this.lastTimestamp = performance.now();
      this.callbacks.onReady?.();
      this.tick();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'خطای غیرمنتظره در راه‌اندازی موتور گرافیک سه‌بعدی.';
      this.callbacks.onError?.(msg);
    }
  }

  private buildSkyAndLights(): void {
    const skyGeo = new THREE.SphereGeometry(235, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x1659b5) },
        midColor: { value: new THREE.Color(0x4b93df) },
        horizonColor: { value: new THREE.Color(0xb8ddf8) },
        bottomColor: { value: new THREE.Color(0xdbeafe) },
        sunDir: { value: new THREE.Vector3(28, 44, 24).normalize() },
        sunColor: { value: new THREE.Color(0xfff6e0) },
        cloudTint: { value: new THREE.Color(0xffffff) },
        cloudOpacity: { value: 0.24 },
        uStarIntensity: { value: 0.0 },
        uTime: { value: 0.0 },
        uUltra: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        uniform vec3 cloudTint;
        uniform float cloudOpacity;
        uniform float uStarIntensity;
        uniform float uTime;
        uniform float uUltra;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * vnoise(p);
            p = p * 2.07 + vec2(13.1, 7.4);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col;
          if (h >= 0.0) {
            float t1 = smoothstep(0.0, 0.26, h);
            float t2 = smoothstep(0.20, 0.86, h);
            col = mix(horizonColor, midColor, t1);
            col = mix(col, topColor, t2);

            float sunAmt = max(dot(dir, normalize(sunDir)), 0.0);

            // Ultra Mode: photorealistic Rayleigh horizon warmth + layered sunlit volumetric clouds
            if (uUltra > 0.5) {
              float horizonGlow = pow(1.0 - clamp(h, 0.0, 1.0), 3.4);
              col = mix(col, mix(horizonColor, sunColor, 0.34), horizonGlow * 0.42);
              col += sunColor * pow(sunAmt, 4.5) * 0.14;
            }

            // Crisp twinkling Shiraz night starfield during dusk & night hours
            if (uStarIntensity > 0.02 && h > 0.06) {
              vec2 starUv = dir.xz / (h + 0.38) * 78.0;
              vec2 cell = floor(starUv);
              vec2 local = fract(starUv) - 0.5;
              float rnd = hash21(cell);
              if (rnd > 0.968) {
                float d = length(local);
                float twinkle = 0.65 + 0.35 * sin(uTime * (2.2 + rnd * 4.5) + rnd * 60.0);
                float star = smoothstep(0.24, 0.03, d) * twinkle * smoothstep(0.06, 0.24, h);
                vec3 starCol = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.94, 0.82), fract(rnd * 17.3));
                col += starCol * star * uStarIntensity * 1.15;
              }
            }

            if (h > 0.05 && cloudOpacity > 0.01) {
              vec2 uv = dir.xz / (h + 0.16) * 0.65;
              float n = fbm(uv + vec2(1.4, -0.8));
              float wispy = smoothstep(0.52, 0.84, n) * smoothstep(0.05, 0.25, h) * (1.0 - smoothstep(0.72, 0.96, h));
              if (uUltra > 0.5) {
                float n2 = fbm(uv * 1.85 + vec2(-3.1, 2.2));
                float detail = smoothstep(0.46, 0.80, n * 0.68 + n2 * 0.32);
                float silverLining = pow(sunAmt, 6.0) * detail * 0.45;
                vec3 cloudShade = mix(cloudTint * 0.90, cloudTint + sunColor * 0.22, detail);
                col = mix(col, cloudShade + sunColor * silverLining, wispy * min(0.75, cloudOpacity * 1.48));
              } else {
                col = mix(col, cloudTint, wispy * cloudOpacity);
              }
            }

            col += sunColor * pow(sunAmt, 14.0) * (0.20 + uUltra * 0.12);
            col += sunColor * pow(sunAmt, 180.0) * (0.72 + uUltra * 0.40);
          } else {
            col = mix(horizonColor, bottomColor, clamp(-h * 3.0, 0.0, 1.0));
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyMesh);

    this.hemiLight = new THREE.HemisphereLight(0xd6ecff, 0x4e6347, 0.74);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff3de, 1.38);
    this.sunLight.position.set(28, 44, 24);
    this.sunLight.castShadow = this.shadowsEnabled;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 180;
    this.sunLight.shadow.camera.left = -74;
    this.sunLight.shadow.camera.right = 46;
    this.sunLight.shadow.camera.top = 46;
    this.sunLight.shadow.camera.bottom = -46;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0xb2d4ff, 0.36);
    this.fillLight.position.set(-28, 18, -22);
    this.scene.add(this.fillLight);

    // Fixed 5-Slot Pooled Interior PointLight Rig: permanently mounted & visible=true so WebGL NEVER recompiles shaders!
    for (let i = 0; i < 5; i++) {
      const slotLight = new THREE.PointLight(0xfff5e4, 0, 24, 1.5);
      slotLight.position.set(0, -100, 0);
      slotLight.visible = true;
      this.scene.add(slotLight);
      this.lightPool.push(slotLight);
      this.lightPoolTargetIntensities[i] = 0;
    }

    this.scene.fog = new THREE.FogExp2(0xb2d8f5, 0.0034);
  }

  /**
   * Assigns the Fixed 5-Slot Pooled Interior PointLight Rig cleanly for the active zone
   * without ever toggling `light.visible` (zero shader recompilation stutters!).
   */
  private applyPooledInteriorLights(vis: PortalVisibilityResult, snap: boolean): void {
    const slots: Array<LightSlotConfig | null> = [null, null, null, null, null];

    if (vis.zone === 'sadra') {
      for (let i = 0; i < Math.min(4, this.sadraLightConfigs.length); i++) {
        const base = this.sadraLightConfigs[i];
        slots[i] = { ...base, intensity: base.intensity * this.sadraDimFactor };
      }
      if (this.sadraProjectorLightIntensity > 0.02) {
        slots[4] = {
          x: -16.15,
          y: 0.15,
          z: -40.25,
          color: this.sadraProjectorLightColor,
          intensity: this.sadraProjectorLightIntensity,
          distance: 15.0,
          decay: 1.35,
        };
      } else if (vis.showBasement && this.basementLightConfigs[3]) {
        slots[4] = this.basementLightConfigs[3];
      }
    } else if (vis.zone === 'basement') {
      for (let i = 0; i < Math.min(5, this.basementLightConfigs.length); i++) {
        slots[i] = this.basementLightConfigs[i];
      }
      // When peeking into open Sadra Hall from the West corridor, reallocate far East slot to illuminate Sadra!
      if (vis.showSadra && this.pos.x < -12.0 && this.sadraLightConfigs[0]) {
        slots[2] = this.sadraLightConfigs[0];
      }
    } else if (vis.zone === 'avicenna') {
      for (let i = 0; i < Math.min(3, this.avicennaLightConfigs.length); i++) {
        const base = this.avicennaLightConfigs[i];
        slots[i] = { ...base, intensity: base.intensity * this.avicennaDimFactor };
      }
      if (vis.showLobby && this.lobbyLightConfigs[1]) {
        slots[3] = this.lobbyLightConfigs[1];
      }
      if (this.portalRig && this.portalLightIntensity > 0.01) {
        const [px, py, pz] = this.portalRig.portalLightPos;
        slots[4] = {
          x: px,
          y: py,
          z: pz,
          color: 0x56d8ff,
          intensity: this.portalLightIntensity,
          distance: 26,
          decay: 1.25,
        };
      }
    } else if (vis.zone === 'lobby') {
      for (let i = 0; i < Math.min(3, this.lobbyLightConfigs.length); i++) {
        slots[i] = this.lobbyLightConfigs[i];
      }
      if (vis.showAvicenna && this.pos.x > -0.8 && this.avicennaLightConfigs[0]) {
        slots[3] = this.avicennaLightConfigs[0];
      } else if (this.basementLightConfigs[4]) {
        slots[3] = this.basementLightConfigs[4];
      }
      if (vis.showBasement && this.basementLightConfigs[1]) {
        slots[4] = this.basementLightConfigs[1];
      }
    } else {
      // Outdoors: illuminate visible Lobby or Basement entrances smoothly when approaching glass doors!
      if (vis.showLobby && this.lobbyLightConfigs[0]) {
        slots[0] = { ...this.lobbyLightConfigs[0], intensity: this.lobbyLightConfigs[0].intensity * 0.78 };
      }
      if (vis.showBasement && this.basementLightConfigs[0]) {
        slots[1] = {
          ...this.basementLightConfigs[0],
          intensity: this.basementLightConfigs[0].intensity * 0.78,
        };
      }
    }

    for (let i = 0; i < this.lightPool.length; i++) {
      const light = this.lightPool[i];
      const cfg = slots[i];
      if (cfg) {
        light.position.set(cfg.x, cfg.y, cfg.z);
        light.color.setHex(cfg.color);
        light.distance = cfg.distance;
        light.decay = cfg.decay;
        this.lightPoolTargetIntensities[i] = cfg.intensity;
      } else {
        this.lightPoolTargetIntensities[i] = 0;
      }
      if (snap) {
        light.intensity = this.lightPoolTargetIntensities[i];
      }
    }
  }

  /**
   * Game-Engine Portal Visibility Culling:
   * - Dedicated doorway portal groups stay visible from BOTH adjacent zones regardless of camera distance
   *   so doors NEVER vanish or turn black!
   * - Distant rooms behind closed doors are culled cleanly; softly lit frosted occluders appear ONLY
   *   when a glass doorway is closed AND the opposite room is culled.
   */
  private updateZoneCulling(snapLights = false): void {
    const vis = evaluatePortalVisibility({
      mode: this.mode,
      x: this.pos.x,
      z: this.pos.z,
      y: this.currentGroundY,
      mainDoorAngle: this.doorOpenAngle,
      avDoorAngle: this.avDoorOpenAngle,
      passDoorAngle: this.passDoorOpenAngle,
      girlsHsGateAngle: this.girlsHsGateAngle,
      basementSlideProgress: this.basementSlideProgress,
      sadraDoorAngle: this.sadraDoorAngle,
    });

    this.exteriorCampusGroup.visible = vis.showBoysExterior;
    this.girlsCampusGroup.visible = vis.showGirlsExterior;
    this.girlsHsCampusGroup.visible = vis.showGirlsHsExterior;
    this.sharedCampusGroup.visible = vis.showSharedCampus;
    this.mainBuildingsGroup.visible = vis.showMainBuildings;
    this.interiorExteriorShells.visible = vis.showInteriorShells;
    this.skyMesh.visible = vis.showSky;
    this.lobbyGroup.visible = vis.showLobby;
    this.avicennaGroup.visible = vis.showAvicenna;
    this.basementGroup.visible = vis.showBasement;
    this.basementExteriorStairsGroup.visible = vis.showBasementExtStairs;
    this.sadraGroup.visible = vis.showSadra;

    this.mainEntrancePortalGroup.visible = vis.showMainEntrancePortal;
    if (this.entranceInteriorOccluder) {
      this.entranceInteriorOccluder.visible = vis.showEntranceInteriorOccluder;
    }
    if (this.entranceExteriorOccluder) {
      this.entranceExteriorOccluder.visible = vis.showEntranceExteriorOccluder;
    }
    this.avicennaDoorPortalGroup.visible = vis.showAvicennaDoorPortal;
    if (this.avicennaBackDoorBackdrop) {
      this.avicennaBackDoorBackdrop.visible = false;
    }
    if (this.passageOccluder) {
      this.passageOccluder.visible = vis.showPassageOccluder;
    }
    if (this.girlsHsGatePortalGroup) {
      this.girlsHsGatePortalGroup.visible = vis.showGirlsHsGatePortal;
    }
    if (this.girlsHsGateOccluder) {
      this.girlsHsGateOccluder.visible = vis.showGirlsHsGateOccluder;
    }
    this.basementSlidingPortalGroup.visible = vis.showBasementSlidingPortal;
    if (this.basementInteriorOccluder) {
      this.basementInteriorOccluder.visible = vis.showBasementInteriorOccluder;
    }
    if (this.basementExteriorOccluder) {
      this.basementExteriorOccluder.visible = vis.showBasementExteriorOccluder;
    }
    this.sadraDoorPortalGroup.visible = vis.showSadraDoorPortal;

    this.applyPooledInteriorLights(vis, snapLights);

    const nextZone = vis.zone;
    if (nextZone === 'sadra') {
      this.targetSunIntensity = 0.06 * this.sadraDimFactor;
      this.targetHemiIntensity = 0.09 + 0.25 * this.sadraDimFactor;
      this.targetFillIntensity = 0.08 * this.sadraDimFactor;
    } else if (nextZone === 'basement') {
      this.targetSunIntensity = 0.09;
      this.targetHemiIntensity = 0.38;
      this.targetFillIntensity = 0.09;
    } else if (nextZone === 'avicenna') {
      this.targetSunIntensity = 0.1;
      this.targetHemiIntensity = 0.38;
      this.targetFillIntensity = 0.1;
    } else if (nextZone === 'lobby') {
      this.targetSunIntensity = 0.24;
      this.targetHemiIntensity = 0.48;
      this.targetFillIntensity = 0.14;
    } else {
      this.targetSunIntensity = this.baseSunIntensity;
      this.targetHemiIntensity = this.baseHemiIntensity;
      this.targetFillIntensity = this.baseFillIntensity;
    }

    if (snapLights) {
      this.sunLight.intensity = this.targetSunIntensity;
      this.hemiLight.intensity = this.targetHemiIntensity;
      this.fillLight.intensity = this.targetFillIntensity;
    }

    // Hide the outdoor/Avicenna storyline floor trail automatically inside Basement & Sadra Hall
    if (this.storyGuideGroup) {
      const hideStoryInUnderground = nextZone === 'basement' || nextZone === 'sadra';
      this.storyGuideGroup.visible =
        this.storyGuideVisible && !this.seatedSeat && !hideStoryInUnderground;
    }

    if (nextZone !== this.currentZone) {
      this.currentZone = nextZone;
      if (nextZone !== 'outside' && this.hoveredProjectId) {
        this.hoveredProjectId = null;
        this.container.style.cursor = '';
        this.callbacks.onProjectHover?.(null);
      }
      this.callbacks.onZoneChange?.(nextZone);
    }
  }

  private buildStoryGuideMeshes(): void {
    this.storyGuideGroup = new THREE.Group();
    this.storyGuideGroup.name = 'storyline_dashed_guide';

    const MAX_DASHES = 150;
    const dashGeo = new THREE.BoxGeometry(0.22, 0.036, 0.62);
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.storyDashMesh = new THREE.InstancedMesh(dashGeo, dashMat, MAX_DASHES);
    this.storyDashMesh.frustumCulled = false;
    this.storyDashMesh.count = 0;
    this.storyGuideGroup.add(this.storyDashMesh);

    this.storyBeaconGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.45, 0.68, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.storyBeaconRing = new THREE.Mesh(ringGeo, ringMat);
    this.storyBeaconGroup.add(this.storyBeaconRing);

    const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.92,
    });
    this.storyBeaconCore = new THREE.Mesh(coreGeo, coreMat);
    this.storyBeaconCore.position.y = 1.15;
    this.storyBeaconGroup.add(this.storyBeaconCore);

    this.storyGuideGroup.add(this.storyBeaconGroup);
    this.scene.add(this.storyGuideGroup);
  }

  private rebuildStoryPath(force = false): void {
    if (!this.storyDashMesh || !this.storyBeaconGroup) return;
    const chapter = STORY_CHAPTERS[this.storyChapterIndex] ?? STORY_CHAPTERS[0];
    const campusSide = this.pos.x < -64.7 ? 'H' : this.pos.x < -27.5 ? 'G' : 'B';
    const routeKey = `${chapter.id}_${this.currentZone}_${campusSide}`;
    if (!force && routeKey === this.storyRouteKey) return;
    this.storyRouteKey = routeKey;

    const poly = getStoryPathPoints(chapter.id, this.pos.x, this.pos.z, this.currentZone);
    this.storyDashSamples = sampleDashedPath(poly, 1.02, 150);
    this.storyBaseColor.set(chapter.accentHex);

    const count = this.storyDashSamples.length;
    this.storyDashMesh.count = count;
    for (let i = 0; i < count; i++) {
      const s = this.storyDashSamples[i];
      const gy = getGroundHeight(s.x, s.z);
      this.storyDashDummy.position.set(s.x, gy + 0.055, s.z);
      this.storyDashDummy.rotation.set(0, s.yaw, 0);
      this.storyDashDummy.scale.set(1, 1, 1);
      this.storyDashDummy.updateMatrix();
      this.storyDashMesh.setMatrixAt(i, this.storyDashDummy.matrix);
      this.storyDashMesh.setColorAt(i, this.storyBaseColor);
    }
    this.storyDashMesh.instanceMatrix.needsUpdate = true;
    if (this.storyDashMesh.instanceColor) {
      this.storyDashMesh.instanceColor.needsUpdate = true;
    }

    const [bx, bz] = chapter.beaconPos;
    const by = getGroundHeight(bx, bz);
    this.storyBeaconGroup.position.set(bx, by + 0.08, bz);
    (this.storyBeaconRing.material as THREE.MeshBasicMaterial).color.set(chapter.accentHex);
  }

  public setStoryGuideVisible(visible: boolean): void {
    this.storyGuideVisible = visible;
    if (this.storyGuideGroup) {
      const inUnderground = this.currentZone === 'basement' || this.currentZone === 'sadra';
      this.storyGuideGroup.visible = visible && !this.seatedSeat && !inUnderground;
    }
  }

  public setStoryChapter(index: number): void {
    const clamped = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, index));
    if (clamped !== this.storyChapterIndex) {
      this.storyChapterIndex = clamped;
      this.rebuildStoryPath(true);
      this.callbacks.onStoryChapterChange?.(clamped);
    }
  }

  public jumpToStoryChapter(index: number): void {
    const clamped = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, index));
    this.storyChapterIndex = clamped;
    const chapter = STORY_CHAPTERS[clamped];
    this.jumpToView(chapter.viewpointId);
    this.rebuildStoryPath(true);
    this.callbacks.onStoryChapterChange?.(clamped);
  }

  public setLightingMode(mode: LightingMode): void {
    this.currentLightMode = mode;
    if (!this.skyMat) return;
    const fog = this.scene.fog as THREE.FogExp2;
    const isUltra = this.qualityMode === 'high';
    this.skyMat.uniforms.uUltra.value = isUltra ? 1.0 : 0.0;

    const tehran = getTehranTimeInfo();
    this.callbacks.onIranTimeUpdate?.(tehran);

    const effectiveHour = getEffectiveHour(mode);
    const preset = computeIranSkyLighting(effectiveHour, isUltra);
    this.currentNightFactor = preset.nightFactor;
    this.legendSurprises?.setIsNight(this.isNightTime());

    this.skyMat.uniforms.topColor.value.setHex(preset.topColor);
    this.skyMat.uniforms.midColor.value.setHex(preset.midColor);
    this.skyMat.uniforms.horizonColor.value.setHex(preset.horizonColor);
    this.skyMat.uniforms.bottomColor.value.setHex(preset.bottomColor);
    this.skyMat.uniforms.sunColor.value.setHex(preset.sunColor);
    this.skyMat.uniforms.cloudTint.value.setHex(preset.cloudTint);
    this.skyMat.uniforms.cloudOpacity.value = preset.cloudOpacity;
    this.skyMat.uniforms.uStarIntensity.value = preset.starIntensity;

    this.sunLight.color.setHex(preset.sunLightColor);
    this.baseSunIntensity = preset.sunIntensity;
    this.sunLight.position.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]);
    this.skyMat.uniforms.sunDir.value.copy(this.sunLight.position).normalize();

    this.hemiLight.color.setHex(preset.hemiSkyColor);
    this.hemiLight.groundColor.setHex(preset.hemiGroundColor);
    this.baseHemiIntensity = preset.hemiIntensity;

    this.fillLight.color.setHex(preset.fillColor);
    this.baseFillIntensity = preset.fillIntensity;

    fog.color.setHex(preset.fogColor);
    fog.density = preset.fogDensity;

    if (this.renderer) {
      this.renderer.toneMappingExposure = preset.exposure;
    }

    // Crisp anti-glare monitor screens by day, gently luminous glowing displays against the starry night!
    const screenEmissive = (isUltra ? 0.14 : 0.08) + this.currentNightFactor * 0.36;
    for (let i = 0; i < this.boothScreenMaterials.length; i++) {
      this.boothScreenMaterials[i].emissiveIntensity = screenEmissive;
    }

    // Tint frosted exterior doorway occluders cleanly to match current Iran daylight/dusk/night (NEVER pitch black!)
    const extTint = new THREE.Color(preset.horizonColor);
    const dayBlend = new THREE.Color(0xf4f9ff);
    const nightFloor = new THREE.Color(0x1f3354);
    if (preset.nightFactor > 0.55) {
      extTint.lerp(nightFloor, 0.55);
    } else {
      extTint.lerp(dayBlend, 0.32 * (1 - preset.nightFactor));
    }
    const setOccColor = (mesh: THREE.Mesh | null, col: THREE.Color) => {
      if (mesh && mesh.material instanceof THREE.MeshBasicMaterial) {
        mesh.material.color.copy(col);
      }
    };
    setOccColor(this.entranceExteriorOccluder, extTint);
    setOccColor(this.passageOccluder, extTint);
    setOccColor(this.basementExteriorOccluder, extTint);

    const intTint = new THREE.Color(0xd5dee8).lerp(new THREE.Color(0x889cb4), preset.nightFactor * 0.65);
    setOccColor(this.entranceInteriorOccluder, intTint);
    setOccColor(this.basementInteriorOccluder, intTint);

    this.updateZoneCulling(true);
  }

  public setQualityMode(mode: QualityMode): void {
    this.qualityMode = mode;
    if (!this.renderer || !this.sunLight) return;

    const isUltra = mode === 'high';
    const dprCap = isUltra ? 2.0 : 1.25;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap));
    this.scene.environmentIntensity = isUltra ? 1.05 : 0.85;

    const shadowSize = isUltra ? 2048 : 1024;
    if (this.sunLight.shadow.mapSize.width !== shadowSize) {
      this.sunLight.shadow.mapSize.width = shadowSize;
      this.sunLight.shadow.mapSize.height = shadowSize;
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
      this.sunLight.shadow.needsUpdate = true;
    }

    if (isUltra && !this.isSoftwareGl && !this.shadowsEnabled) {
      this.setShadowsEnabled(true);
    }

    this.setLightingMode(this.currentLightMode);
  }

  public setShadowsEnabled(enabled: boolean): void {
    this.shadowsEnabled = enabled;
    if (!this.renderer || !this.sunLight) return;
    const allow = enabled && !this.isSoftwareGl;
    this.renderer.shadowMap.enabled = allow;
    this.sunLight.castShadow = allow;
    this.renderer.shadowMap.needsUpdate = true;
  }

  public setMode(mode: CameraMode): void {
    if (this.seatedSeat && mode === 'aerial') {
      this.standUp();
    }
    this.mode = mode;
    if (mode === 'aerial') {
      this.autoTarget = null;
    }
    this.updateZoneCulling(true);
  }

  private resetStagePortal(): void {
    this.portalPhase = 'idle';
    this.portalSeqTime = 0;
    this.stagePortalGlow = 0;
    this.portalLightIntensity = 0;
    this.avicennaDimFactor = 1.0;
    if (this.stageScreenMat) {
      this.stageScreenMat.emissiveIntensity = 0;
    }
    if (this.portalRig) {
      this.portalRig.root.visible = false;
      this.portalRig.root.scale.setScalar(0.001);
      this.portalRig.vortexMat.uniforms.uOpen.value = 0;
    }
    if (this.camera) {
      this.camera.fov = 58;
      this.camera.rotation.z = 0;
      this.camera.updateProjectionMatrix();
    }
    if (this.storyGuideGroup) {
      this.storyGuideGroup.visible = this.storyGuideVisible;
    }
    this.callbacks.onPortalPhaseChange?.('idle');
  }

  public setProgressState(progress: ExhibitionProgressState): void {
    this.progressState = progress;
    this.activeColliders = [...CAMPUS_COLLIDERS, ...getActiveGateColliders(progress)];
    if (this.avicennaLockSign) {
      this.avicennaLockSign.visible = !canEnterAvicenna(progress);
    }
    const funUnlocked = canPlayFunActivities(progress);
    if (this.miniGameController) {
      this.miniGameController.setUnlocked(funUnlocked);
    }
    if (this.legendSurprises) {
      this.legendSurprises.setUnlocked(funUnlocked);
    }
    if (this.buffetVendor) {
      this.buffetVendor.root.visible = funUnlocked;
    }
    if (this.buffetCounterSnacksGroup) {
      this.buffetCounterSnacksGroup.visible = funUnlocked;
    }
    if (this.storyGuideGroup) {
      const inUnderground = this.currentZone === 'basement' || this.currentZone === 'sadra';
      this.storyGuideGroup.visible =
        this.storyGuideVisible && shouldShowStoryGuide(progress) && !this.seatedSeat && !inUnderground;
    }
  }

  private emitSadraMissionSnapshot(force = false): void {
    const currentBeat =
      this.sadraMissionPhase === 'briefing'
        ? SADRA_DIALOGUE_BEATS[this.sadraBeatIndex] ?? null
        : null;
    const launchProgress =
      this.sadraMissionPhase === 'launching'
        ? Math.min(1, this.sadraLaunchElapsed / 4.4)
        : this.sadraMissionPhase === 'victory'
          ? 1
          : 0;
    const vrmLoadedCount = this.sadraBriefingRig?.actorSquad.getVrmLoadedCount() ?? 0;
    const vrmReady = this.sadraBriefingRig?.actorSquad.isVrmLoadComplete() ?? false;
    const roundedLaunch = Math.round(launchProgress * 25);
    const key = `${this.sadraMissionPhase}|${this.sadraBeatIndex}|${roundedLaunch}|${vrmLoadedCount}|${vrmReady}`;
    if (!force && key === this.sadraLastSnapshotKey) return;
    this.sadraLastSnapshotKey = key;
    this.callbacks.onSadraMissionChange?.({
      phase: this.sadraMissionPhase,
      beatIndex: this.sadraBeatIndex,
      totalBeats: SADRA_DIALOGUE_BEATS.length,
      currentBeat,
      launchProgress,
      vrmLoadedCount,
      vrmReady,
    });
  }

  private resetSadraMission(): void {
    const wasActive = this.sadraMissionPhase !== 'idle';
    this.sadraMissionPhase = 'idle';
    this.sadraMissionTime = 0;
    this.sadraActTime = 0;
    this.sadraBeatIndex = 0;
    this.sadraBeatElapsed = 0;
    this.sadraLaunchElapsed = 0;
    this.sadraConsoleReveal = 0;
    this.sadraKnockPlayed = false;
    this.sadraSwitchPlayed = false;
    this.sadraProjectorBooted = false;
    this.sadraSeatLayout = null;
    this.sadraDimFactor = 1.0;
    this.sadraProjectorLightIntensity = 0;
    this.sadraProjectorLightColor = 0x38bdf8;
    if (this.scene) {
      this.scene.environmentIntensity = 0.94;
    }
    if (this.sadraBriefingRig) {
      const rig = this.sadraBriefingRig;
      rig.projectorBeamMesh.visible = false;
      rig.projectorBeamMat.opacity = 0;
      rig.projectorLensMat.emissiveIntensity = 0.2;
      rig.whiteboardMat.emissiveIntensity = 0.06;
      rig.warmCoveMat.emissiveIntensity = 1.15;
      rig.downlightMat.emissiveIntensity = 1.4;
      rig.deskScreenMat.emissiveIntensity = 0.25;
      rig.launchConsoleGroup.visible = false;
      rig.launchConsoleGroup.scale.setScalar(1);
      rig.projectorScreen.renderFrame('standby', this.elapsed, 0);
      rig.actorSquad.actors.forEach((a) => a.resetToDoorway());
    }
    if (wasActive) {
      this.emitSadraMissionSnapshot(true);
    }
  }

  private beginSadraKnockingAct(): void {
    this.sadraMissionPhase = 'knocking';
    this.sadraActTime = 0;
    this.sadraMissionTime = 0;
    this.sadraKnockPlayed = false;
    this.sadraSwitchPlayed = false;
    this.sadraProjectorBooted = false;
    this.sadraDimFactor = 1.0;
    this.sadraProjectorLightIntensity = 0;
    this.emitSadraMissionSnapshot(true);
  }

  private startSadraMission(seat: SeatPoint): void {
    this.resetStagePortal();
    this.sadraMissionTime = 0;
    this.sadraActTime = 0;
    this.sadraBeatIndex = 0;
    this.sadraBeatElapsed = 0;
    this.sadraLaunchElapsed = 0;
    this.sadraConsoleReveal = 0;
    this.sadraKnockPlayed = false;
    this.sadraSwitchPlayed = false;
    this.sadraProjectorBooted = false;
    this.sadraDimFactor = 1.0;
    this.sadraProjectorLightIntensity = 0;
    this.sadraProjectorLightColor = 0x38bdf8;

    if (this.sadraBriefingRig) {
      const rig = this.sadraBriefingRig;
      // Dynamically seat the player in THEIR chosen chair & arrange all 5 VRM characters + 3D console with ZERO sightline obstruction!
      const layout = rig.actorSquad.applySeatLayout(seat);
      this.sadraSeatLayout = layout;
      this.sadraCameraTargetPos.set(...layout.playerCamPos);
      this.sadraLookTarget.set(...rig.whiteboardTargetPos);

      rig.actorSquad.actors.forEach((a) => a.resetToDoorway());
      rig.projectorBeamMesh.visible = false;
      rig.projectorBeamMat.opacity = 0;
      rig.whiteboardMat.emissiveIntensity = 0.06;
      rig.launchConsoleGroup.visible = false;
      rig.launchConsoleGroup.position.set(...layout.launchConsolePos);
      rig.launchConsoleGroup.rotation.y = layout.launchConsoleYaw;
      rig.launchConsoleGroup.scale.set(0.01, 0.01, 0.01);
      rig.projectorScreen.renderFrame('standby', this.elapsed, 0);

      // Wait until ALL 5 VRM models have finished downloading before starting the knock & walk-in animation!
      if (rig.actorSquad.isVrmLoadComplete()) {
        this.beginSadraKnockingAct();
      } else {
        this.sadraMissionPhase = 'preparing';
        this.emitSadraMissionSnapshot(true);
        void rig.actorSquad.ensureVrmsLoaded().then(() => {
          if (!this.disposed && this.sadraMissionPhase === 'preparing') {
            this.beginSadraKnockingAct();
          }
        });
      }
    }

    this.updateZoneCulling(true);
    this.emitSadraMissionSnapshot(true);
  }

  public advanceSadraDialogue(): void {
    if (this.sadraMissionPhase !== 'briefing') return;
    if (this.sadraBeatIndex < SADRA_DIALOGUE_BEATS.length - 1) {
      this.sadraBeatIndex += 1;
      this.sadraBeatElapsed = 0;
      sadraAudio.playCommBeep();
      this.emitSadraMissionSnapshot(true);
    } else {
      this.enterSadraLaunchReady();
    }
  }

  public skipSadraToLaunch(): void {
    if (
      this.sadraMissionPhase !== 'knocking' &&
      this.sadraMissionPhase !== 'entering' &&
      this.sadraMissionPhase !== 'lights_out' &&
      this.sadraMissionPhase !== 'briefing'
    ) {
      return;
    }
    if (this.sadraBriefingRig) {
      this.sadraBriefingRig.actorSquad.actors.forEach((a) => a.snapToFinalStation());
      this.sadraBriefingRig.projectorBeamMesh.visible = true;
    }
    this.enterSadraLaunchReady();
  }

  private enterSadraLaunchReady(): void {
    this.sadraMissionPhase = 'launch_ready';
    this.sadraActTime = 0;
    this.sadraConsoleReveal = 0;
    this.sadraDimFactor = 0.14;
    this.sadraProjectorLightIntensity = 3.2;
    this.sadraProjectorLightColor = 0xef4444;
    if (this.sadraBriefingRig) {
      this.sadraBriefingRig.launchConsoleGroup.visible = true;
    }
    sadraAudio.playArmedAlert();
    this.emitSadraMissionSnapshot(true);
  }

  public triggerSadraLaunch(): void {
    if (this.sadraMissionPhase !== 'launch_ready') return;
    this.sadraMissionPhase = 'launching';
    this.sadraActTime = 0;
    this.sadraLaunchElapsed = 0;
    // Sync free-look targets to the current cinematic angle so launch never snaps the camera
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    sadraAudio.playMissileStrike();
    this.emitSadraMissionSnapshot(true);
  }

  public replaySadraMission(): void {
    if (!this.seatedSeat) return;
    this.startSadraMission(this.seatedSeat);
  }

  public resetStoryReplayState(): void {
    const seat = this.seatedSeat;
    this.seatedSeat = null;
    this.autoTarget = null;
    this.vel.set(0, 0, 0);
    this.resetStagePortal();
    this.resetSadraMission();
    if (seat) {
      const aisleY = getGroundHeight(seat.aisleX, seat.aisleZ, seat.y);
      this.currentGroundY = aisleY;
      this.pos.set(seat.aisleX, aisleY + PLAYER_EYE_HEIGHT, seat.aisleZ);
      this.yaw = this.targetYaw = seat.yaw;
      this.pitch = this.targetPitch = 0;
    }
    this.storyGuideVisible = true;
    this.storyChapterIndex = 0;
    this.rebuildStoryPath(true);
    this.updateZoneCulling(true);
    if (seat) {
      this.callbacks.onSeatChange?.(null);
    }
  }

  private tryClickSadraLaunchButton(clientX: number, clientY: number): boolean {
    if (!this.sadraBriefingRig?.launchConsoleGroup.visible) return false;
    const rect = this.container.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObject(this.sadraBriefingRig.launchConsoleGroup, true);
    if (hits.length > 0 && hits[0].distance < 10) {
      this.triggerSadraLaunch();
      return true;
    }
    return false;
  }

  private updateSadraMission(dt: number): { shakeX: number; shakeY: number; roll: number } {
    const res = { shakeX: 0, shakeY: 0, roll: 0 };
    if (this.sadraMissionPhase === 'idle' || !this.sadraBriefingRig) return res;

    const rig = this.sadraBriefingRig;
    this.sadraMissionTime += dt;
    this.sadraActTime += dt;

    let targetDim = 1.0;
    let targetProjLight = 0;
    let targetProjColor = 0x38bdf8;
    let projMode: SadraProjectorMode = 'standby';
    let strikeProgress = 0;
    let projectorOn = false;
    let desiredLookX = rig.whiteboardTargetPos[0];
    let desiredLookY = rig.whiteboardTargetPos[1];
    let desiredLookZ = rig.whiteboardTargetPos[2];

    if (this.sadraMissionPhase === 'preparing') {
      // Waiting cleanly for all 5 VRM character files to finish downloading!
      targetDim = 1.0;
      projMode = 'standby';
      this.emitSadraMissionSnapshot(false);
    } else if (this.sadraMissionPhase === 'knocking') {
      // ACT 1: Calm room -> Knock! Knock! Knock! on Sadra door -> Camera glances toward entrance -> Door opens!
      targetDim = 1.0;
      projMode = 'standby';

      if (!this.sadraKnockPlayed && this.sadraActTime >= 0.42) {
        this.sadraKnockPlayed = true;
        sadraAudio.playDoorKnock();
      }
      if (this.sadraActTime >= 0.48) {
        // Smooth camera glance toward Sadra wooden entrance door (-16.2, -0.25, -36.9)
        desiredLookX = -16.2;
        desiredLookY = -1.4 + 1.25;
        desiredLookZ = -36.95;
      }
      if (this.sadraActTime >= 2.5) {
        this.sadraMissionPhase = 'entering';
        this.sadraActTime = 0;
        this.sadraMissionTime = 0;
        this.emitSadraMissionSnapshot(true);
      }
    } else if (this.sadraMissionPhase === 'entering') {
      // ACT 2: Door stays open while all 5 VRM models smoothly walk in!
      // Commander stops beside the wall light switch near the doorway; the 4 agents glide smoothly into their chairs!
      targetDim = 1.0;
      projMode = 'standby';

      const doorFocus = Math.max(0, 1 - this.sadraActTime / 3.4);
      desiredLookX = rig.whiteboardTargetPos[0] * (1 - doorFocus) + -16.2 * doorFocus;
      desiredLookY = rig.whiteboardTargetPos[1] * (1 - doorFocus) + (-1.4 + 1.15) * doorFocus;
      desiredLookZ = rig.whiteboardTargetPos[2] * (1 - doorFocus) + -37.8 * doorFocus;

      let allPositioned = true;
      for (let i = 0; i < rig.actorSquad.actors.length; i++) {
        const actor = rig.actorSquad.actors[i];
        const maxWp = actor.config.id === 'commander' ? actor.switchWaypointIndex : undefined;
        const done = actor.stepWalkToWaypoint(this.sadraActTime, dt, this.elapsed, maxWp);
        if (!done) allPositioned = false;
      }

      if (allPositioned || this.sadraActTime >= 5.6) {
        this.sadraMissionPhase = 'lights_out';
        this.sadraActTime = 0;
        this.sadraSwitchPlayed = false;
        this.sadraProjectorBooted = false;
        this.emitSadraMissionSnapshot(true);
      }
    } else if (this.sadraMissionPhase === 'lights_out') {
      // ACT 3: Commander flips the wall light switches OFF -> Ceiling LEDs flicker off -> Projector powers ON with cyan beam!
      const lightsSwitchedOff = this.sadraActTime >= 0.35;
      const projBooted = this.sadraActTime >= 1.25;

      if (lightsSwitchedOff && !this.sadraSwitchPlayed) {
        this.sadraSwitchPlayed = true;
        sadraAudio.playLightSwitchClick();
      }
      if (projBooted && !this.sadraProjectorBooted) {
        this.sadraProjectorBooted = true;
        sadraAudio.playProjectorBoot();
      }

      // Dramatic fluorescent flicker for 0.35s right after light switch click
      if (!lightsSwitchedOff) {
        targetDim = 1.0;
      } else if (this.sadraActTime < 0.72) {
        targetDim = Math.sin(this.sadraActTime * 58) > 0 ? 0.55 : 0.14;
      } else {
        targetDim = 0.15;
      }

      if (projBooted) {
        projectorOn = true;
        projMode = 'alert';
        const bootT = Math.min(1, (this.sadraActTime - 1.25) / 1.1);
        targetProjLight = bootT * 2.55;
      } else {
        projMode = 'standby';
      }

      // Commander finishes walking from light switch to whiteboard; other 4 settle smoothly in their chairs
      for (let i = 0; i < rig.actorSquad.actors.length; i++) {
        const actor = rig.actorSquad.actors[i];
        if (actor.config.id === 'commander') {
          if (this.sadraActTime < 0.55) {
            actor.animatePose('flipping_switch', dt, this.elapsed, false);
          } else {
            actor.stepWalkToWaypoint(10, dt, this.elapsed);
          }
        } else {
          actor.stepWalkToWaypoint(10, dt, this.elapsed);
        }
      }

      // Look briefly toward Commander at the West-side wall light switch, then sweep smoothly onto the glowing whiteboard!
      if (!projBooted) {
        desiredLookX = -17.65;
        desiredLookY = -1.4 + 1.25;
        desiredLookZ = -37.25;
      }

      if (this.sadraActTime >= 2.8) {
        rig.actorSquad.actors.forEach((a) => a.snapToFinalStation());
        this.sadraMissionPhase = 'briefing';
        this.sadraActTime = 0;
        this.sadraBeatIndex = 0;
        this.sadraBeatElapsed = 0;
        sadraAudio.playCommBeep();
        this.emitSadraMissionSnapshot(true);
      }
    } else if (this.sadraMissionPhase === 'briefing') {
      // ACT 4: 6-beat tactical briefing with smooth speaker animations & live radar updates!
      projectorOn = true;
      const beat = SADRA_DIALOGUE_BEATS[this.sadraBeatIndex];
      projMode = beat?.projectorMode ?? 'alert';
      targetDim = 0.15;
      targetProjLight = projMode === 'armed' ? 3.0 : 2.55;
      targetProjColor = projMode === 'armed' ? 0xf59e0b : 0x38bdf8;

      this.sadraBeatElapsed += dt;
      for (let i = 0; i < rig.actorSquad.actors.length; i++) {
        const actor = rig.actorSquad.actors[i];
        const isSpeaker = beat?.speakerId === actor.config.id;
        actor.animatePose(actor.activeFinalPose, dt, this.elapsed, isSpeaker);
        if (isSpeaker) {
          // Subtle cinematic glance (22% blend toward the speaking VRM agent while keeping whiteboard framed!)
          desiredLookX = desiredLookX * 0.78 + actor.container.position.x * 0.22;
          desiredLookZ = desiredLookZ * 0.78 + actor.container.position.z * 0.22;
        }
      }
    } else if (this.sadraMissionPhase === 'launch_ready') {
      // ACT 5: Crimson alert! 3D red missile launch console rises smoothly out of the conference table right in front of the player!
      projectorOn = true;
      projMode = 'armed';
      targetDim = 0.13;
      targetProjLight = 2.85 + Math.sin(this.elapsed * 6.0) * 0.75;
      targetProjColor = 0xef4444;
      rig.launchConsoleGroup.visible = true;
      this.sadraConsoleReveal = Math.min(1, this.sadraConsoleReveal + dt * 2.8);
      const easeOut = 1 - Math.pow(1 - this.sadraConsoleReveal, 3);
      rig.launchConsoleGroup.scale.set(0.25 + easeOut * 0.75, 0.05 + easeOut * 0.95, 0.25 + easeOut * 0.75);

      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 7.5);
      rig.launchButtonMat.emissiveIntensity = 1.1 + pulse * 1.6;
      rig.launchRingMat.opacity = 0.35 + pulse * 0.55;

      // Gently tilt camera so BOTH the glowing 3D launch console on the table AND the armed whiteboard sit cleanly in frame!
      if (this.sadraSeatLayout) {
        const [cx, cy, cz] = this.sadraSeatLayout.launchConsolePos;
        desiredLookX = rig.whiteboardTargetPos[0] * 0.45 + cx * 0.55;
        desiredLookY = rig.whiteboardTargetPos[1] * 0.36 + (cy + 0.14) * 0.64;
        desiredLookZ = rig.whiteboardTargetPos[2] * 0.45 + cz * 0.55;
      }

      for (let i = 0; i < rig.actorSquad.actors.length; i++) {
        const actor = rig.actorSquad.actors[i];
        actor.animatePose(actor.activeFinalPose, dt, this.elapsed, actor.config.id === 'commander');
      }
    } else if (this.sadraMissionPhase === 'launching') {
      // ACT 6: Cyber-missile launch, flight trajectory, camera shake, impact shockwave & team celebration!
      projectorOn = true;
      this.sadraLaunchElapsed += dt;
      strikeProgress = Math.min(1, this.sadraLaunchElapsed / 4.4);
      projMode = 'strike';
      const impact = strikeProgress >= 0.68;
      targetDim = impact ? 0.45 : 0.12;
      targetProjLight = impact ? 6.5 : 3.6;
      targetProjColor = impact ? 0xfbbf24 : 0xef4444;
      rig.launchConsoleGroup.visible = true;
      rig.launchConsoleGroup.scale.setScalar(1);
      rig.launchButtonMesh.position.y = 0.105;
      rig.launchButtonMat.emissiveIntensity = 2.8;

      const shakeAmt = impact
        ? Math.max(0, 1 - (strikeProgress - 0.68) / 0.32) * 0.085
        : 0.012;
      res.shakeX = Math.sin(this.elapsed * 46) * shakeAmt;
      res.shakeY = Math.cos(this.elapsed * 39) * shakeAmt;
      res.roll = Math.sin(this.elapsed * 31) * shakeAmt * 0.65;

      for (let i = 0; i < rig.actorSquad.actors.length; i++) {
        const actor = rig.actorSquad.actors[i];
        actor.animatePose(impact ? 'celebrating' : actor.activeFinalPose, dt, this.elapsed, false);
      }

      this.emitSadraMissionSnapshot(false);

      if (strikeProgress >= 1) {
        this.sadraMissionPhase = 'victory';
        this.sadraActTime = 0;
        rig.launchButtonMesh.position.y = 0.135;
        sadraAudio.playVictoryFanfare();
        this.callbacks.onSadraVictory?.();
        this.emitSadraMissionSnapshot(true);
      }
    } else if (this.sadraMissionPhase === 'victory') {
      // ACT 7: Warm golden lights return & Legend Trophy Ceremony!
      projectorOn = true;
      projMode = 'victory';
      targetDim = 0.88;
      targetProjLight = 2.4;
      targetProjColor = 0xfbbf24;
      rig.launchConsoleGroup.visible = false;
      for (let i = 0; i < rig.actorSquad.actors.length; i++) {
        rig.actorSquad.actors[i].animatePose('celebrating', dt, this.elapsed, false);
      }
    }

    // Smoothly damp camera look target across acts so panning between door, switch, speakers & whiteboard feels like a cinema camera!
    this.sadraLookTarget.x = expDamp(this.sadraLookTarget.x, desiredLookX, 4.5, dt);
    this.sadraLookTarget.y = expDamp(this.sadraLookTarget.y, desiredLookY, 4.5, dt);
    this.sadraLookTarget.z = expDamp(this.sadraLookTarget.z, desiredLookZ, 4.5, dt);

    // Smoothly apply dark-ops room dimming, ceiling downlights, projector beam & live canvas texture
    this.sadraDimFactor = expDamp(this.sadraDimFactor, targetDim, 5.2, dt);
    this.sadraProjectorLightIntensity = expDamp(this.sadraProjectorLightIntensity, targetProjLight, 5.5, dt);
    this.sadraProjectorLightColor = targetProjColor;
    this.scene.environmentIntensity = 0.2 + this.sadraDimFactor * 0.74;

    rig.warmCoveMat.emissiveIntensity = 0.1 + this.sadraDimFactor * 1.05;
    rig.downlightMat.emissiveIntensity = 0.06 + this.sadraDimFactor * 1.34;
    rig.deskScreenMat.emissiveIntensity = projectorOn ? 0.65 : 0.22;
    rig.whiteboardMat.emissiveIntensity = projectorOn
      ? 0.96 + Math.sin(this.elapsed * 4.0) * 0.05
      : 0.06;
    rig.projectorLensMat.emissiveIntensity = projectorOn ? 2.6 : 0.2;
    rig.projectorBeamMesh.visible = projectorOn;
    rig.projectorBeamMat.color.setHex(targetProjColor);
    rig.projectorBeamMat.opacity = !projectorOn
      ? 0
      : this.sadraMissionPhase === 'victory'
        ? 0.08
        : 0.105 + Math.sin(this.elapsed * 5.0) * 0.02;

    rig.projectorScreen.renderFrame(projMode, this.elapsed, strikeProgress);
    return res;
  }

  public jumpToView(id: ViewpointId): void {
    const vp = VIEWPOINTS.find((v) => v.id === id);
    if (!vp) return;
    if (this.seatedSeat || this.portalPhase !== 'idle' || this.sadraMissionPhase !== 'idle') {
      this.seatedSeat = null;
      this.resetStagePortal();
      this.resetSadraMission();
      this.callbacks.onSeatChange?.(null);
    }
    if (this.hoveredProjectId) {
      this.hoveredProjectId = null;
      this.container.style.cursor = '';
      this.callbacks.onProjectHover?.(null);
    }
    this.mode = 'walk';
    this.autoTarget = null;
    const gy = vp.spawnY !== undefined ? vp.spawnY : getGroundHeight(vp.pos[0], vp.pos[1]);
    this.currentGroundY = gy;
    this.pos.set(vp.pos[0], gy + PLAYER_EYE_HEIGHT, vp.pos[1]);
    this.vel.set(0, 0, 0);
    this.yaw = this.targetYaw = vp.yaw;
    this.pitch = this.targetPitch = vp.pitch;
    this.camera.position.copy(this.pos);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;
    this.camera.updateMatrixWorld();
    this.updateZoneCulling(true);
    this.rebuildStoryPath(false);
  }

  public sitOnSeat(seat: SeatPoint): void {
    this.exitMiniGame();
    this.mode = 'walk';
    this.autoTarget = null;
    this.vel.set(0, 0, 0);
    this.seatedSeat = seat;
    this.currentGroundY = seat.y;

    if (seat.triggersPortal) {
      this.resetSadraMission();
      this.callbacks.onExhibitionCompleted?.();
      this.setStoryChapter(STORY_CHAPTERS.length - 1);

      // Play the 3-Act Stage Portal animation on the first completion or when Replay Animations is ON in Settings!
      if (shouldPlayAvicennaPortalAnimation(this.progressState)) {
        this.pos.set(seat.x + 0.14, seat.y + (seat.sitEyeHeight ?? 1.02) + 0.28, seat.z);
        this.yaw = this.targetYaw = seat.yaw;
        this.pitch = this.targetPitch = 0.04;

        this.portalPhase = 'opening';
        this.portalSeqTime = 0;
        this.portalStartMs = performance.now();
        this.portalLightIntensity = 5.5;
        this.avicennaDimFactor = 0.72;
        if (this.portalRig) {
          this.portalRig.root.visible = true;
          this.portalRig.root.scale.setScalar(0.45);
          this.portalRig.vortexMat.uniforms.uOpen.value = 0.65;
        }
        if (this.storyGuideGroup) {
          this.storyGuideGroup.visible = false;
        }

        this.updateZoneCulling(true);
        this.callbacks.onSeatChange?.(seat);
        this.callbacks.onPortalPhaseChange?.('opening');
        return;
      }

      // Already completed once & Replay is OFF -> show ready link panel immediately without replaying the vortex cutscene!
      this.pos.set(seat.x + 0.14, seat.y + (seat.sitEyeHeight ?? 1.02) + 0.18, seat.z);
      this.yaw = this.targetYaw = seat.yaw;
      this.pitch = this.targetPitch = 0.02;
      this.portalPhase = 'ready';
      this.updateZoneCulling(true);
      this.callbacks.onSeatChange?.(seat);
      this.callbacks.onPortalPhaseChange?.('ready');
      return;
    }

    if (seat.triggersSadraMission && shouldPlaySadraCutscene(this.progressState)) {
      // Secret 100-Point Easter Egg Unlocked (first run OR Replay Animations enabled in Settings) -> Run 7-Act Sadra Briefing!
      this.startSadraMission(seat);
      this.callbacks.onSeatChange?.(seat);
      this.callbacks.onPortalPhaseChange?.('idle');
      return;
    }

    // Standard Campus Chair or Bench -> Clean Seated View with Free 360° Look-Around (NO portal vortex!)
    this.resetStagePortal();
    this.resetSadraMission();
    this.pos.set(seat.x, seat.y + (seat.sitEyeHeight ?? 1.04), seat.z);
    this.yaw = this.targetYaw = seat.yaw;
    this.pitch = this.targetPitch = 0.02;
    this.updateZoneCulling(true);
    this.callbacks.onSeatChange?.(seat);
    this.callbacks.onPortalPhaseChange?.('idle');
  }

  public standUp(): void {
    if (!this.seatedSeat && this.portalPhase === 'idle' && this.sadraMissionPhase === 'idle') return;
    const seat = this.seatedSeat;
    this.seatedSeat = null;
    this.autoTarget = null;
    this.vel.set(0, 0, 0);
    this.resetStagePortal();
    this.resetSadraMission();
    if (seat) {
      const aisleY = getGroundHeight(seat.aisleX, seat.aisleZ, seat.y);
      this.currentGroundY = aisleY;
      this.pos.set(seat.aisleX, aisleY + PLAYER_EYE_HEIGHT, seat.aisleZ);
      this.yaw = this.targetYaw = seat.yaw;
      this.pitch = this.targetPitch = 0;
    }
    this.updateZoneCulling(true);
    this.callbacks.onSeatChange?.(null);
  }

  public setJoystick(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
    if (Math.abs(x) > 0.05 || Math.abs(y) > 0.05) {
      this.autoTarget = null;
      if (this.seatedSeat) {
        this.standUp();
      }
    }
  }

  private raycastBoothAtPointer(clientX: number, clientY: number): ExhibitionProject | null {
    const checkBoys = Boolean(this.boysBoothHitboxMesh && this.exteriorCampusGroup?.visible);
    const checkGirls = Boolean(this.girlsBoothHitboxMesh && this.girlsCampusGroup?.visible);
    const checkGirlsHs = Boolean(this.girlsHsBoothHitboxMesh && this.girlsHsCampusGroup?.visible);
    if (!checkBoys && !checkGirls && !checkGirlsHs) return null;

    const rect = this.container.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const maxDist = this.mode === 'aerial' ? 195 : 22;
    let bestDist = maxDist;
    let bestProject: ExhibitionProject | null = null;

    if (checkBoys && this.boysBoothHitboxMesh) {
      const hits = this.raycaster.intersectObject(this.boysBoothHitboxMesh, false);
      if (hits.length > 0 && hits[0].instanceId !== undefined && hits[0].distance <= bestDist) {
        bestDist = hits[0].distance;
        bestProject = BOYS_EXHIBITION_BOOTHS[hits[0].instanceId]?.project ?? null;
      }
    }

    if (checkGirls && this.girlsBoothHitboxMesh) {
      const hits = this.raycaster.intersectObject(this.girlsBoothHitboxMesh, false);
      if (hits.length > 0 && hits[0].instanceId !== undefined && hits[0].distance <= bestDist) {
        bestDist = hits[0].distance;
        bestProject = GIRLS_EXHIBITION_BOOTHS[hits[0].instanceId]?.project ?? null;
      }
    }

    if (checkGirlsHs && this.girlsHsBoothHitboxMesh) {
      const hits = this.raycaster.intersectObject(this.girlsHsBoothHitboxMesh, false);
      if (hits.length > 0 && hits[0].instanceId !== undefined && hits[0].distance <= bestDist) {
        bestDist = hits[0].distance;
        bestProject = GIRLS_HS_EXHIBITION_BOOTHS[hits[0].instanceId]?.project ?? null;
      }
    }

    return bestProject;
  }

  private trySelectProjectAtPointer(clientX: number, clientY: number): boolean {
    const project = this.raycastBoothAtPointer(clientX, clientY);
    if (project) {
      const nextChapter = evaluateStoryProgress(
        this.storyChapterIndex,
        this.pos.x,
        this.pos.z,
        this.currentZone,
        Boolean(this.seatedSeat?.triggersPortal),
        project.schoolDivision
      );
      if (nextChapter !== this.storyChapterIndex) {
        this.setStoryChapter(nextChapter);
      }
      this.callbacks.onProjectSelect?.(project);
      return true;
    }
    return false;
  }

  private raycastSeatAtPointer(clientX: number, clientY: number): SeatPoint | null {
    if (this.mode !== 'walk' || this.seatRegistries.length === 0) return null;
    const rect = this.container.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    let bestDist = Infinity;
    let bestSeat: SeatPoint | null = null;
    for (let i = 0; i < this.seatRegistries.length; i++) {
      const reg = this.seatRegistries[i];
      if (!reg.group?.visible || reg.meshes.length === 0) continue;
      const hits = this.raycaster.intersectObjects(reg.meshes, false);
      if (hits.length > 0) {
        const hit = hits[0];
        if (hit.instanceId !== undefined && hit.distance <= reg.maxDist && hit.distance < bestDist) {
          const seat = reg.seats[hit.instanceId];
          if (seat) {
            bestDist = hit.distance;
            bestSeat = seat;
          }
        }
      }
    }
    return bestSeat;
  }

  public equipBuffetSnack(itemId: BuffetItemId): void {
    this.buffetVendor?.triggerGreetingWave();
    this.snackController?.equip(itemId);
  }

  public eatHeldSnack(): void {
    this.snackController?.takeBite();
  }

  public discardHeldSnack(): void {
    this.snackController?.clear();
  }

  public startMiniGame(mode: 'football' | 'basketball'): boolean {
    if (!this.miniGameController) return false;
    if (!canPlayFunActivities(this.progressState)) {
      return false;
    }
    if (this.seatedSeat) {
      this.standUp();
    }
    this.mode = 'walk';
    this.autoTarget = null;
    this.vel.set(0, 0, 0);
    this.jumpOffsetY = 0;
    this.jumpVelY = 0;
    this.currentGroundY = 0;
    const pose = this.miniGameController.start(mode);
    this.pos.set(pose.x, pose.y, pose.z);
    this.yaw = this.targetYaw = pose.yaw;
    this.pitch = this.targetPitch = pose.pitch;
    this.camera.position.copy(this.pos);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;
    this.camera.updateMatrixWorld();
    this.updateZoneCulling(true);
    return true;
  }

  public exitMiniGame(): void {
    if (!this.miniGameController || this.miniGameController.getMode() === 'none') return;
    this.miniGameController.stop();
    this.pitch = this.targetPitch = 0;
  }

  public nudgeMiniGameAim(delta: number): void {
    this.miniGameController?.nudgeAim(delta);
  }

  public setMiniGameAimAndPower(aim: number, power: number): void {
    this.miniGameController?.setAim(aim);
    this.miniGameController?.setPower(power);
  }

  public shootMiniGame(): void {
    this.miniGameController?.shoot();
  }

  public isNightTime(): boolean {
    return isNightLightingMode(this.currentLightMode);
  }

  public triggerFireworksSurprise(): boolean {
    if (!this.legendSurprises || !canPlayFunActivities(this.progressState)) return false;
    if (!this.isNightTime()) {
      this.callbacks.onFireworksBlockedDaytime?.();
      return false;
    }
    this.legendSurprises.triggerFireworksShow();
    this.callbacks.onEasterEggTriggered?.('fireworks', true);
    return true;
  }

  public toggleJetpackSurprise(): boolean {
    if (!this.legendSurprises || !canPlayFunActivities(this.progressState)) return false;
    // High jump is a permanent passive ability once Legend trophy is earned.
    const active = this.legendSurprises.setJetpackActive(true, true);
    this.callbacks.onEasterEggTriggered?.('jetpack', active);
    return active;
  }

  public sitOnSampleSeat(kind: 'avicenna' | 'sadra'): boolean {
    for (const reg of this.seatRegistries) {
      const found = reg.seats.find((s) =>
        kind === 'avicenna' ? Boolean(s.triggersPortal) : Boolean(s.triggersSadraMission)
      );
      if (found) {
        this.sitOnSeat(found);
        return true;
      }
    }
    return false;
  }

  private raycastCourtyardActivity(
    clientX: number,
    clientY: number
  ): 'buffet' | 'football' | 'basketball' | 'fireworks' | null {
    // Completely non-interactive & invisible surprise until `اسطوره نمایشگاه` is earned!
    if (!this.exteriorCampusGroup?.visible || !canPlayFunActivities(this.progressState)) return null;
    const targets: THREE.Object3D[] = [];
    if (this.buffetHitboxMesh) targets.push(this.buffetHitboxMesh);
    if (this.miniGameController) {
      targets.push(
        this.miniGameController.footballStarterHitbox,
        this.miniGameController.basketballStarterHitbox
      );
    }
    if (this.legendSurprises && this.isNightTime()) {
      targets.push(this.legendSurprises.fireworksHitbox);
    }
    if (targets.length === 0) return null;

    const rect = this.container.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length === 0 || hits[0].distance > 18) return null;
    const hitObj = hits[0].object;
    if (hitObj === this.buffetHitboxMesh) return 'buffet';
    if (hitObj === this.miniGameController?.footballStarterHitbox) return 'football';
    if (hitObj === this.miniGameController?.basketballStarterHitbox) return 'basketball';
    if (hitObj === this.legendSurprises?.fireworksHitbox) return 'fireworks';
    return null;
  }

  private tryInteractCourtyardActivity(clientX: number, clientY: number): boolean {
    const activity = this.raycastCourtyardActivity(clientX, clientY);
    if (!activity) return false;
    if (activity === 'buffet') {
      this.buffetVendor?.triggerGreetingWave();
      this.callbacks.onOpenBuffet?.();
      return true;
    }
    if (activity === 'fireworks') {
      this.triggerFireworksSurprise();
      return true;
    }
    this.startMiniGame(activity);
    return true;
  }

  private checkPointerHover(clientX: number, clientY: number): void {
    const project = this.raycastBoothAtPointer(clientX, clientY);
    const nextId = project?.id ?? null;
    const activityHit =
      !nextId && this.mode === 'walk' ? Boolean(this.raycastCourtyardActivity(clientX, clientY)) : false;
    const seatHit =
      !nextId && !activityHit && this.mode === 'walk'
        ? Boolean(this.raycastSeatAtPointer(clientX, clientY))
        : false;

    if (nextId !== this.hoveredProjectId) {
      this.hoveredProjectId = nextId;
      this.callbacks.onProjectHover?.(project);
    }
    const interactive = Boolean(nextId) || activityHit || seatHit;
    if (interactive !== this.hoveringSeat) {
      this.hoveringSeat = interactive;
      this.container.style.cursor = interactive ? 'pointer' : '';
    }
  }

  private trySitAtPointer(clientX: number, clientY: number): void {
    const seat = this.raycastSeatAtPointer(clientX, clientY);
    if (seat) {
      this.sitOnSeat(seat);
    }
  }

  private triggerGroundWalk(clientX: number, clientY: number): void {
    if (this.mode !== 'walk' || this.walkableSurfaces.length === 0) return;
    const rect = this.container.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    // Only raycast visible walkable surfaces so culled outdoor ground is ignored indoors
    const activeWalkables = this.walkableSurfaces.filter((obj) => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    });
    const hits = this.raycaster.intersectObjects(activeWalkables, false);
    if (hits.length > 0) {
      const hitPt = hits[0].point;
      const res = resolvePlayerPosition(
        this.pos.x,
        this.pos.z,
        hitPt.x,
        hitPt.z,
        this.currentGroundY,
        this.activeColliders
      );
      this.autoTarget = new THREE.Vector3(res.x, 0, res.z);
      const ringMat = this.targetRing.material as THREE.MeshBasicMaterial;
      this.targetRing.position.set(res.x, res.groundY + 0.05, res.z);
      ringMat.opacity = 0.85;
    }
  }

  private attachEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('resize', this.onResize);
    this.container.addEventListener('pointerdown', this.onPointerDown);
    this.container.addEventListener('wheel', this.onWheel, { passive: false });
    this.container.addEventListener('dblclick', this.onDblClick);
    this.container.addEventListener('touchend', this.onTouchEnd);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onWebglLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onWebglRestored);
  }

  private updateFlags(elapsed: number): void {
    if (
      !this.mainBuildingsGroup?.visible &&
      !this.exteriorCampusGroup?.visible &&
      !this.girlsCampusGroup?.visible &&
      !this.girlsHsCampusGroup?.visible
    ) {
      return;
    }
    for (let f = 0; f < this.animatedFlags.length; f++) {
      const ref = this.animatedFlags[f];
      const posAttr = ref.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const orig = ref.origPositions;
      for (let i = 0; i < arr.length; i += 3) {
        const x = orig[i];
        const y = orig[i + 1];
        const wave = Math.sin(x * 3.8 - elapsed * 4.2 + ref.phaseOffset + y * 1.2) * 0.08 * x;
        arr[i + 2] = orig[i + 2] + wave;
      }
      posAttr.needsUpdate = true;
    }
  }

  private updateSimulation(dt: number, cutsceneDt: number = dt): void {
    this.elapsed += dt;
    this.updateFlags(this.elapsed);

    // 1. Bi-Directional Main Entrance Glass Double Doors (always animated while portal is visible!)
    if (this.entranceDoors && this.mainEntrancePortalGroup.visible) {
      const distToDoor = Math.hypot(
        this.pos.x - this.entranceDoors.centerX,
        this.pos.z - this.entranceDoors.centerZ
      );
      const approachSign = this.pos.z >= this.entranceDoors.centerZ ? 1 : -1;
      const step = computeBidirectionalDoorStep(
        this.doorOpenAngle,
        this.doorLockedDir,
        this.mode === 'walk',
        distToDoor,
        approachSign,
        3.4,
        1.38,
        dt
      );
      this.doorOpenAngle = step.angle;
      this.doorLockedDir = step.lockedDir;
      this.entranceDoors.leftPivot.rotation.y = this.doorOpenAngle;
      this.entranceDoors.rightPivot.rotation.y = -this.doorOpenAngle;
    }

    // 2. Bi-Directional Avicenna Hall Quilted Double Doors (score-gated at 50 pts when enabled!)
    if (this.avicennaDoors && this.avicennaDoorPortalGroup.visible) {
      const distToAv = Math.hypot(
        this.pos.x - this.avicennaDoors.centerX,
        this.pos.z - this.avicennaDoors.centerZ
      );
      const avUnlocked = canEnterAvicenna(this.progressState);
      if (!avUnlocked && this.mode === 'walk' && distToAv < 2.2 && this.pos.x < 3.0) {
        const now = performance.now();
        if (now - this.lastLockNoticeMs > 2400) {
          this.lastLockNoticeMs = now;
          this.callbacks.onHallLocked?.(getHallLockInfo(this.progressState, 'avicenna'));
        }
      }
      const approachSign = this.pos.x <= this.avicennaDoors.centerX ? 1 : -1;
      const step = computeBidirectionalDoorStep(
        this.avDoorOpenAngle,
        this.avDoorLockedDir,
        this.mode === 'walk' && avUnlocked,
        distToAv,
        approachSign,
        3.1,
        1.42,
        dt
      );
      this.avDoorOpenAngle = step.angle;
      this.avDoorLockedDir = step.lockedDir;
      this.avicennaDoors.leftPivot.rotation.y = this.avDoorOpenAngle;
      this.avicennaDoors.rightPivot.rotation.y = -this.avDoorOpenAngle;
    }

    // 3. Bi-Directional Connecting Passage Double Doors (mounted inside sharedCampusGroup!)
    if (this.passageDoors && this.sharedCampusGroup.visible) {
      const distToPass = Math.hypot(
        this.pos.x - this.passageDoors.centerX,
        this.pos.z - this.passageDoors.centerZ
      );
      const approachSign = this.pos.x <= this.passageDoors.centerX ? 1 : -1;
      const step = computeBidirectionalDoorStep(
        this.passDoorOpenAngle,
        this.passDoorLockedDir,
        this.mode === 'walk',
        distToPass,
        approachSign,
        3.8,
        1.38,
        dt
      );
      this.passDoorOpenAngle = step.angle;
      this.passDoorLockedDir = step.lockedDir;
      this.passageDoors.leftPivot.rotation.y = this.passDoorOpenAngle;
      this.passageDoors.rightPivot.rotation.y = -this.passDoorOpenAngle;
    }

    // 3b. Bi-Directional White Metal Connecting Gate (Girls' Elementary NW <-> Girls' High School NE)
    if (this.girlsHsGate && this.girlsHsGatePortalGroup?.visible) {
      const distToHsGate = Math.hypot(
        this.pos.x - this.girlsHsGate.centerX,
        this.pos.z - this.girlsHsGate.centerZ
      );
      // Leaf extends +Z from North hinge: -Y swings West (into HS), +Y swings East (into Elem)
      const approachSign = this.pos.x >= this.girlsHsGate.centerX ? -1 : 1;
      const step = computeBidirectionalDoorStep(
        this.girlsHsGateAngle,
        this.girlsHsGateLockedDir,
        this.mode === 'walk',
        distToHsGate,
        approachSign,
        3.6,
        1.42,
        dt
      );
      this.girlsHsGateAngle = step.angle;
      this.girlsHsGateLockedDir = step.lockedDir;
      this.girlsHsGate.pivot.rotation.y = this.girlsHsGateAngle;
    }

    // 3a. Automatic Black-Framed Glass Sliding Doors at Exterior Basement Entrance (`حوزه مرکزی`)
    if (this.basementSlidingDoors && this.basementSlidingPortalGroup.visible) {
      const sd = this.basementSlidingDoors;
      const distSlide = Math.hypot(this.pos.x - sd.centerX, this.pos.z - sd.centerZ);
      const nearLevel = Math.abs(this.currentGroundY - sd.centerY) < 1.55;
      const targetSlide = this.mode === 'walk' && nearLevel && distSlide < 3.4 ? 1 : 0;
      this.basementSlideProgress = expDamp(this.basementSlideProgress, targetSlide, 7.2, dt);
      sd.northLeaf.position.z = sd.northClosedZ - sd.maxSlide * this.basementSlideProgress;
      sd.southLeaf.position.z = sd.southClosedZ + sd.maxSlide * this.basementSlideProgress;
    }

    // 3ab. Bi-Directional Executive Sadra Conference Hall Door (ALWAYS opens freely; swings 100% wide open BEFORE squad enters so first VRM never clips!)
    if (this.sadraDoor && this.sadraDoorPortalGroup.visible) {
      const distSadra = Math.hypot(
        this.pos.x - this.sadraDoor.centerX,
        this.pos.z - this.sadraDoor.centerZ
      );
      const nearBasementLevel = this.currentGroundY < -0.5;
      const squadDoorOpen =
        (this.sadraMissionPhase === 'knocking' && this.sadraActTime >= 1.2) ||
        (this.sadraMissionPhase === 'entering' && this.sadraActTime < 4.6);
      const approachSign = squadDoorOpen ? -1 : this.pos.z >= this.sadraDoor.centerZ ? -1 : 1;
      const step = computeBidirectionalDoorStep(
        this.sadraDoorAngle,
        this.sadraDoorLockedDir,
        squadDoorOpen || (this.mode === 'walk' && nearBasementLevel),
        squadDoorOpen ? 0.25 : distSadra,
        approachSign,
        2.85,
        squadDoorOpen ? 1.66 : 1.42,
        dt
      );
      this.sadraDoorAngle = step.angle;
      this.sadraDoorLockedDir = step.lockedDir;
      this.sadraDoor.pivot.rotation.y = this.sadraDoorAngle;
    }

    // 3b. Animate Starfield Twinkle Time & Marching Glow Along 3D Dashed Storyline Floor Path
    if (this.skyMat) {
      this.skyMat.uniforms.uTime.value = this.elapsed;
    }
    if (this.storyGuideGroup?.visible && this.storyDashMesh && this.storyDashSamples.length > 0) {
      const count = this.storyDashSamples.length;
      const waveHead = (this.elapsed * 0.42) % 1.0;
      for (let i = 0; i < count; i++) {
        const s = this.storyDashSamples[i];
        let delta = waveHead - s.t;
        if (delta < 0) delta += 1.0;
        const pulse = Math.max(0, 1 - delta * 4.5);
        this.storyColorScratch.copy(this.storyBaseColor).lerp(this.storyPulseColor, pulse * 0.85);
        this.storyDashMesh.setColorAt(i, this.storyColorScratch);
      }
      if (this.storyDashMesh.instanceColor) {
        this.storyDashMesh.instanceColor.needsUpdate = true;
      }
      if (this.storyBeaconRing && this.storyBeaconCore) {
        const bPulse = 1 + Math.sin(this.elapsed * 4.2) * 0.14;
        this.storyBeaconRing.scale.setScalar(bPulse);
        this.storyBeaconCore.position.y = 1.15 + Math.sin(this.elapsed * 3.4) * 0.18;
        this.storyBeaconCore.rotation.y = this.elapsed * 2.1;
      }
    }

    // 4. 3-Act Dramatic 3D Stage Portal Opening & Vortex Suction Sequence (Avicenna Auditorium seats ONLY!)
    let cameraRoll = 0;
    if (this.seatedSeat?.triggersPortal && this.mode === 'walk') {
      this.portalSeqTime = Math.max(0, (performance.now() - this.portalStartMs) / 1000);
      const t = this.portalSeqTime;

      // Animate 3D stage portal vortex, counter-rotating energy rings & spiraling stardust sparks
      if (this.portalRig) {
        this.portalRig.vortexMat.uniforms.uTime.value = t;
        this.portalRig.outerRing.rotation.z = t * 1.9;
        this.portalRig.innerRing.rotation.z = -t * 2.8;

        const openT = Math.min(1, t / 1.1);
        const openEase = 1 - Math.pow(1 - openT, 3);
        const suctionBoost = this.portalPhase === 'suction' ? Math.min(1, (t - 2.0) / 1.6) : 0;
        const scale = Math.max(0.35, openEase * 1.18 + suctionBoost * 0.45);
        this.portalRig.root.scale.setScalar(scale);
        this.portalRig.vortexMat.uniforms.uOpen.value = Math.max(0.55, openEase);
        this.portalLightIntensity = Math.max(4.0, openEase * (9.5 + Math.sin(t * 9.0) * 1.4));

        const spCount = this.portalRig.sparkCount;
        for (let i = 0; i < spCount; i++) {
          const frac = i / spCount;
          const ang = frac * Math.PI * 2 + t * (2.6 + (i % 3) * 0.7);
          const radialPull = (frac + t * (0.45 + suctionBoost * 0.9)) % 1.0;
          const radius = (1.0 - radialPull * 0.72) * 2.35;
          const zStream = (1.0 - radialPull) * (3.6 + suctionBoost * 5.0);
          this.portalSparkDummy.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, zStream);
          this.portalSparkDummy.rotation.set(t * 3 + i, t * 2, 0);
          const spScale = (0.55 + Math.sin(radialPull * Math.PI) * 0.95) * Math.max(0.45, openEase);
          this.portalSparkDummy.scale.setScalar(spScale);
          this.portalSparkDummy.updateMatrix();
          this.portalRig.sparksMesh.setMatrixAt(i, this.portalSparkDummy.matrix);
        }
        this.portalRig.sparksMesh.instanceMatrix.needsUpdate = true;
      }

      // Dim auditorium house lights dramatically so the cyan-violet stage portal commands the theater
      this.avicennaDimFactor = 1.0 - Math.min(1, t / 1.1) * 0.72;

      if (this.stageScreenMat) {
        this.stagePortalGlow = expDamp(this.stagePortalGlow, 1.5, 4.5, dt);
        this.stageScreenMat.emissiveIntensity = this.stagePortalGlow;
      }

      if (this.portalPhase === 'opening' && t >= 2.0) {
        this.suctionStartPos.copy(this.pos);
        this.suctionStartYaw = this.yaw;
        this.suctionStartPitch = this.pitch;
        this.portalPhase = 'suction';
        this.callbacks.onPortalPhaseChange?.('suction');
      } else if (this.portalPhase === 'suction' && t >= 3.6) {
        this.portalPhase = 'welcome';
        this.callbacks.onPortalPhaseChange?.('welcome');
      }
    } else {
      if (Math.abs(this.camera.fov - 58) > 0.05) {
        this.camera.fov = expDamp(this.camera.fov, 58, 5.0, dt);
        this.camera.updateProjectionMatrix();
      }
      if (this.stageScreenMat && this.stagePortalGlow > 0.005) {
        this.stagePortalGlow = expDamp(this.stagePortalGlow, 0.0, 5.0, dt);
        this.stageScreenMat.emissiveIntensity = this.stagePortalGlow;
      }
    }

    // 4b. Sadra Hall Warzone-Style 5-Act Tactical Briefing Mission Update!
    const sadraShake = this.updateSadraMission(cutsceneDt);
    cameraRoll += sadraShake.roll;

    // 4c. Update Boys' Courtyard Donut Buffet Rolling Shutter, VRM Vendor, 1st-person 3D Snack, Sports & Legend Surprises
    const funUnlocked = canPlayFunActivities(this.progressState);
    if (this.buffetShutterPivot && this.exteriorCampusGroup?.visible) {
      this.buffetShutterOpen = expDamp(this.buffetShutterOpen, funUnlocked ? 1 : 0, 5.2, dt);
      this.buffetShutterPivot.scale.y = Math.max(0.06, 1 - this.buffetShutterOpen * 0.94);
    }
    if (this.buffetVendor && this.exteriorCampusGroup?.visible && funUnlocked) {
      this.buffetVendor.update(dt, this.elapsed, this.pos.x, this.pos.z);
    }
    if (this.legendSurprises && this.exteriorCampusGroup?.visible) {
      this.legendSurprises.update(Math.min(cutsceneDt, 0.16), this.elapsed);
    }
    const activeMiniGame = Boolean(this.miniGameController && this.miniGameController.getMode() !== 'none');
    if (this.snackController) {
      this.snackController.setSuppressed(
        activeMiniGame || Boolean(this.seatedSeat) || this.sadraMissionPhase !== 'idle'
      );
      this.snackController.update(Math.min(cutsceneDt, 0.16), this.elapsed);
    }
    if (this.miniGameController && this.exteriorCampusGroup?.visible) {
      let steer = 0;
      if (activeMiniGame) {
        if (this.keys['KeyD'] || this.keys['ArrowRight']) steer += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) steer -= 1;
      }
      // Sub-step real-time ball physics cleanly (<= 25ms per step) so shots feel identical on 60fps GPUs & low-FPS devices!
      let rem = Math.min(cutsceneDt, 0.25);
      while (rem > 0.0001) {
        const step = Math.min(rem, 0.025);
        this.miniGameController.update(step, this.elapsed, steer);
        rem -= step;
      }
    }

    if (this.mode === 'walk') {
      if (activeMiniGame && this.miniGameController) {
        const pose = this.miniGameController.getCameraPose();
        this.pos.x = expDamp(this.pos.x, pose.x, 10, dt);
        this.pos.y = expDamp(this.pos.y, pose.y, 10, dt);
        this.pos.z = expDamp(this.pos.z, pose.z, 10, dt);
        this.yaw = expDamp(this.yaw, pose.yaw, 10, dt);
        this.pitch = expDamp(this.pitch, pose.pitch, 10, dt);
      } else if (this.seatedSeat) {
        const seat = this.seatedSeat;
        if (seat.triggersPortal && this.portalPhase === 'opening') {
          // Act 1: Settle into the velvet chair while watching the 3D portal erupt open on stage!
          this.yaw = expDamp(this.yaw, seat.yaw, 9, dt);
          this.pitch = expDamp(this.pitch, 0.04, 9, dt);
          this.pos.x = expDamp(this.pos.x, seat.x + 0.12, 9, dt);
          this.pos.y = expDamp(this.pos.y, seat.y + 1.02, 9, dt);
          this.pos.z = expDamp(this.pos.z, seat.z, 9, dt);
          const openFov = 58 - Math.min(1, this.portalSeqTime / 2.0) * 6;
          this.camera.fov = expDamp(this.camera.fov, openFov, 6, dt);
          this.camera.updateProjectionMatrix();
        } else if (seat.triggersPortal && this.portalPhase === 'suction') {
          // Act 2: Gravitational Vortex Pull straight down Avicenna Hall INTO the blazing stage portal!
          const p = Math.max(0, Math.min(1, (this.portalSeqTime - 2.0) / 1.6));
          const accel = p * p * (0.45 + 0.55 * p);
          const centerEase = 1 - Math.pow(1 - p, 2.2);
          this.pos.x = this.suctionStartPos.x + (27.3 - this.suctionStartPos.x) * accel;
          this.pos.y = this.suctionStartPos.y + (3.35 - this.suctionStartPos.y) * centerEase;
          this.pos.z = this.suctionStartPos.z + (-35.6 - this.suctionStartPos.z) * centerEase;
          this.yaw = this.suctionStartYaw + (-Math.PI / 2 - this.suctionStartYaw) * centerEase;
          this.pitch = this.suctionStartPitch + (0.02 - this.suctionStartPitch) * centerEase;
          cameraRoll = Math.sin(p * Math.PI * 3.5) * 0.12 * p;
          this.camera.fov = 52 + accel * 48;
          this.camera.updateProjectionMatrix();
        } else if (seat.triggersSadraMission && this.sadraMissionPhase !== 'idle' && this.sadraBriefingRig) {
          if (this.sadraMissionPhase === 'launching') {
            // Free 360° head look during missile launch while staying seated with impact shake!
            this.yaw = expDamp(this.yaw, this.targetYaw, 14, dt);
            this.pitch = expDamp(this.pitch, this.targetPitch, 14, dt);
          } else {
            // Locked Cinematic Camera from the EXACT Sadra Chair the user chose!
            // Smoothly pans between the entrance door (knocking), light switch (lights_out), speaking VRM agents, whiteboard & 3D red button!
            const dx = this.sadraLookTarget.x - this.sadraCameraTargetPos.x;
            const dz = this.sadraLookTarget.z - this.sadraCameraTargetPos.z;
            const dy = this.sadraLookTarget.y - this.sadraCameraTargetPos.y;
            const distXZ = Math.max(0.1, Math.hypot(dx, dz));
            const desiredYaw = Math.atan2(-dx, -dz);
            const desiredPitch = Math.max(-0.55, Math.min(0.45, Math.atan2(dy, distXZ)));

            let dYaw = desiredYaw - this.yaw;
            while (dYaw > Math.PI) dYaw -= Math.PI * 2;
            while (dYaw < -Math.PI) dYaw += Math.PI * 2;
            this.yaw = expDamp(this.yaw, this.yaw + dYaw, 6.5, dt);
            this.pitch = expDamp(this.pitch, desiredPitch, 6.5, dt);
          }

          this.pos.x = expDamp(this.pos.x, this.sadraCameraTargetPos.x + sadraShake.shakeX, 8, dt);
          this.pos.y = expDamp(this.pos.y, this.sadraCameraTargetPos.y + sadraShake.shakeY, 8, dt);
          this.pos.z = expDamp(this.pos.z, this.sadraCameraTargetPos.z, 8, dt);
        } else if (!seat.triggersPortal) {
          // Standard Campus Chair or Bench: Smooth seated eye position + full 360° free look-around!
          this.yaw = expDamp(this.yaw, this.targetYaw, 14, dt);
          this.pitch = expDamp(this.pitch, this.targetPitch, 14, dt);
          this.pos.x = expDamp(this.pos.x, seat.x, 10, dt);
          this.pos.y = expDamp(this.pos.y, seat.y + (seat.sitEyeHeight ?? 1.04), 10, dt);
          this.pos.z = expDamp(this.pos.z, seat.z, 10, dt);
        }
      } else {
        this.yaw = expDamp(this.yaw, this.targetYaw, 14, dt);
        this.pitch = expDamp(this.pitch, this.targetPitch, 14, dt);

        let fwd = 0;
        let strafe = 0;
        if (this.keys['KeyW'] || this.keys['ArrowUp']) fwd += 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) fwd -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) strafe += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) strafe -= 1;
        fwd += this.joyY;
        strafe += this.joyX;

        const sprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'] ? 1.65 : 1.0;
        const moveSpeed = 5.4 * sprint;

        let desiredVX = 0;
        let desiredVZ = 0;
        const inputMag = Math.hypot(fwd, strafe);
        if (inputMag > 0.02) {
          const clamped = Math.min(1, inputMag);
          const nf = (fwd / inputMag) * clamped;
          const ns = (strafe / inputMag) * clamped;
          const sinY = Math.sin(this.yaw);
          const cosY = Math.cos(this.yaw);
          desiredVX = (-sinY * nf + cosY * ns) * moveSpeed;
          desiredVZ = (-cosY * nf - sinY * ns) * moveSpeed;
        } else if (this.autoTarget) {
          const dx = this.autoTarget.x - this.pos.x;
          const dz = this.autoTarget.z - this.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.35) {
            this.autoTarget = null;
          } else {
            const spd = Math.min(5.2, dist * 3.0);
            desiredVX = (dx / dist) * spd;
            desiredVZ = (dz / dist) * spd;
          }
        }

        this.vel.x = expDamp(this.vel.x, desiredVX, 10, dt);
        this.vel.z = expDamp(this.vel.z, desiredVZ, 10, dt);

        const resolved = resolvePlayerPosition(
          this.pos.x,
          this.pos.z,
          this.pos.x + this.vel.x * dt,
          this.pos.z + this.vel.z * dt,
          this.currentGroundY,
          this.activeColliders
        );
        this.pos.x = resolved.x;
        this.pos.z = resolved.z;
        this.currentGroundY = resolved.groundY;

        if (this.jumpOffsetY > 0 || this.jumpVelY > 0) {
          this.jumpVelY -= 6.2 * dt;
          this.jumpOffsetY += this.jumpVelY * dt;
          if (this.jumpOffsetY <= 0) {
            this.jumpOffsetY = 0;
            this.jumpVelY = 0;
          }
        }
        const speedNow = Math.hypot(this.vel.x, this.vel.z);
        const bob =
          this.jumpOffsetY > 0.02
            ? 0
            : speedNow > 0.25
              ? Math.sin(this.elapsed * 9.5) * 0.03 * Math.min(1, speedNow / 4)
              : 0;
        const targetY = this.currentGroundY + PLAYER_EYE_HEIGHT + bob + this.jumpOffsetY;
        this.pos.y = this.jumpOffsetY > 0.02 ? targetY : expDamp(this.pos.y, targetY, 12, dt);
      }

      this.camera.position.copy(this.pos);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = cameraRoll;

      const ringMat = this.targetRing.material as THREE.MeshBasicMaterial;
      if (ringMat.opacity > 0) {
        ringMat.opacity = Math.max(0, ringMat.opacity - dt * 0.65);
        this.targetRing.scale.setScalar(1 + (1 - ringMat.opacity) * 0.35);
      }
    } else {
      this.orbitTheta = expDamp(this.orbitTheta, this.targetOrbitTheta, 8, dt);
      this.orbitPhi = expDamp(this.orbitPhi, this.targetOrbitPhi, 8, dt);
      this.orbitRadius = expDamp(this.orbitRadius, this.targetOrbitRadius, 8, dt);

      const r = this.orbitRadius;
      this.camera.position.set(
        this.orbitTarget.x + r * Math.sin(this.orbitPhi) * Math.sin(this.orbitTheta),
        this.orbitTarget.y + r * Math.cos(this.orbitPhi),
        this.orbitTarget.z + r * Math.sin(this.orbitPhi) * Math.cos(this.orbitTheta)
      );
      this.camera.lookAt(this.orbitTarget);
    }

    this.updateZoneCulling(false);

    // Evaluate guided storyline progression (keep Basement & Sadra completely outside the storyline!)
    if (!this.seatedSeat && this.currentZone !== 'basement' && this.currentZone !== 'sadra') {
      const nextChapter = evaluateStoryProgress(
        this.storyChapterIndex,
        this.pos.x,
        this.pos.z,
        this.currentZone,
        false
      );
      if (nextChapter !== this.storyChapterIndex) {
        this.setStoryChapter(nextChapter);
      } else {
        this.rebuildStoryPath(false);
      }
    }

    // Smoothly blend outdoor/indoor lighting & pooled interior PointLights with zero frame hitch
    this.sunLight.intensity = expDamp(this.sunLight.intensity, this.targetSunIntensity, 7.5, dt);
    this.hemiLight.intensity = expDamp(this.hemiLight.intensity, this.targetHemiIntensity, 7.5, dt);
    this.fillLight.intensity = expDamp(this.fillLight.intensity, this.targetFillIntensity, 7.5, dt);
    for (let i = 0; i < this.lightPool.length; i++) {
      this.lightPool[i].intensity = expDamp(
        this.lightPool[i].intensity,
        this.lightPoolTargetIntensities[i],
        9.0,
        dt
      );
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private readonly tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTimestamp) / 1000);
    const dt = Math.min(rawDt, 0.05);
    const cutsceneDt = Math.min(rawDt, 0.35);
    this.lastTimestamp = now;

    this.updateSimulation(dt, cutsceneDt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    if (this.iranClockTimer !== null) {
      window.clearInterval(this.iranClockTimer);
      this.iranClockTimer = null;
    }

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);
    this.container.removeEventListener('pointerdown', this.onPointerDown);
    this.container.removeEventListener('wheel', this.onWheel);
    this.container.removeEventListener('dblclick', this.onDblClick);
    this.container.removeEventListener('touchend', this.onTouchEnd);

    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.onWebglLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.onWebglRestored);
    }

    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    }

    if (this.textures) {
      Object.values(this.textures).forEach((tex) => tex.dispose());
    }
    this.exhibitionTextures.forEach((tex) => tex.dispose());
    this.sadraBriefingRig?.projectorScreen.dispose();
    this.buffetVendor?.dispose();
    this.snackController?.dispose();
    this.legendSurprises?.dispose();
    this.envTexture?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}

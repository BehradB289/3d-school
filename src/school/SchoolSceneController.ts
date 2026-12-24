import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildAvicennaHall, type AvicennaPortalRig } from './builders/buildAvicennaHall';
import { buildExhibitionBooths } from './builders/buildExhibitionBooths';
import { buildGirlsSchool } from './builders/buildGirlsSchool';
import { buildGround } from './builders/buildGround';
import {
  buildMainBuildings,
  type AnimatedFlagRef,
  type EntranceDoorRig,
} from './builders/buildMainBuildings';
import { buildMainInterior } from './builders/buildMainInterior';
import { buildMosqueAndWest } from './builders/buildMosqueAndWest';
import { buildSouthEastZone } from './builders/buildSouthEastZone';
import { buildSportsAndProps } from './builders/buildSportsAndProps';
import { buildTrees } from './builders/buildTrees';
import {
  BOYS_EXHIBITION_BOOTHS,
  GIRLS_EXHIBITION_BOOTHS,
} from './exhibitionProjects';
import {
  computeIranSkyLighting,
  getEffectiveHour,
  getTehranTimeInfo,
  type TehranTimeInfo,
} from './iranTimeLighting';
import { PLAYER_EYE_HEIGHT, VIEWPOINTS } from './layoutData';
import { createSchoolMaterials, type SchoolMaterials } from './materials';
import {
  computeBidirectionalDoorStep,
  expDamp,
  getActiveZone,
  getGroundHeight,
  resolvePlayerPosition,
  shouldRenderBoysCampus,
  shouldRenderGirlsCampus,
} from './physics';
import {
  evaluateStoryProgress,
  getStoryPathPoints,
  sampleDashedPath,
  STORY_CHAPTERS,
  type DashedPathSample,
} from './storyline';
import { createSchoolTextures, type SchoolTextures } from './textures';
import type {
  ActiveZone,
  CameraMode,
  ExhibitionProject,
  LightingMode,
  PortalSequencePhase,
  QualityMode,
  SeatPoint,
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
  // - exteriorCampusGroup: Boys' Yard + Boys' 29 booths (culled indoors & deep inside Girls' Yard!)
  // - girlsCampusGroup: Girls' School + Girls' 21 booths (culled indoors & in Boys' Yard!)
  // - sharedCampusGroup: Shared Mosque + dividing wall (visible outdoors across both yards!)
  private exteriorCampusGroup!: THREE.Group;
  private girlsCampusGroup!: THREE.Group;
  private sharedCampusGroup!: THREE.Group;
  private mainBuildingsGroup!: THREE.Group;
  private interiorExteriorShells!: THREE.Group;
  private lobbyGroup!: THREE.Group;
  private avicennaGroup!: THREE.Group;
  private avicennaBackDoorBackdrop: THREE.Mesh | null = null;
  private stageScreenMat: THREE.MeshStandardMaterial | null = null;
  private portalRig: AvicennaPortalRig | null = null;
  private lobbyLights: THREE.PointLight[] = [];
  private avicennaLights: THREE.PointLight[] = [];
  private avicennaBaseLightIntensities: number[] = [];
  private currentZone: ActiveZone = 'outside';

  private walkableSurfaces: THREE.Object3D[] = [];
  private targetRing!: THREE.Mesh;
  private animatedFlags: AnimatedFlagRef[] = [];
  private entranceDoors: EntranceDoorRig | null = null;
  private avicennaDoors: EntranceDoorRig | null = null;
  private passageDoors: EntranceDoorRig | null = null;
  private doorOpenAngle = 0;
  private doorLockedDir = 0;
  private avDoorOpenAngle = 0;
  private avDoorLockedDir = 0;
  private passDoorOpenAngle = 0;
  private passDoorLockedDir = 0;

  // Interactive Auditorium Seating & 3-Act Stage Portal Vortex Sequence
  private seatInteractiveMeshes: THREE.InstancedMesh[] = [];
  private seats: SeatPoint[] = [];
  private seatedSeat: SeatPoint | null = null;
  private stagePortalGlow = 0;
  private portalPhase: PortalSequencePhase = 'idle';
  private portalSeqTime = 0;
  private portalStartMs = 0;
  private readonly suctionStartPos = new THREE.Vector3();
  private suctionStartYaw = -Math.PI / 2;
  private suctionStartPitch = 0;
  private readonly portalSparkDummy = new THREE.Object3D();

  // Interactive 50-Project Exhibition Booths (split cleanly between Boys' & Girls' culled groups!)
  private boysBoothHitboxMesh: THREE.InstancedMesh | null = null;
  private girlsBoothHitboxMesh: THREE.InstancedMesh | null = null;
  private boothScreenMaterials: THREE.MeshStandardMaterial[] = [];
  private exhibitionTextures: THREE.Texture[] = [];
  private hoveredProjectId: string | null = null;
  private lastHoverCheck = 0;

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
  private readonly orbitTarget = new THREE.Vector3(-14.0, 1.5, -2.0);
  private autoTarget: THREE.Vector3 | null = null;
  private currentGroundY = 0;

  // Camera & Input State
  private mode: CameraMode = 'walk';
  private yaw = 0;
  private pitch = 0.04;
  private targetYaw = 0;
  private targetPitch = 0.04;
  private orbitRadius = 68;
  private targetOrbitRadius = 68;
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

      if (isMoveKey) {
        this.autoTarget = null;
        if (this.seatedSeat) {
          this.standUp();
        }
      } else if ((e.code === 'Space' || e.code === 'Escape') && this.seatedSeat) {
        this.standUp();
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

        if (this.mode === 'walk') {
          this.targetYaw -= dx * 0.0042;
          this.targetPitch = Math.max(-0.62, Math.min(0.68, this.targetPitch - dy * 0.0036));
        } else {
          this.targetOrbitTheta -= dx * 0.006;
          this.targetOrbitPhi = Math.max(0.28, Math.min(1.42, this.targetOrbitPhi - dy * 0.005));
        }
        return;
      }

      // Lightweight throttled desktop hover check for visible 3D exhibition booths
      if (
        e.pointerType === 'mouse' &&
        ((this.boysBoothHitboxMesh && this.exteriorCampusGroup?.visible) ||
          (this.girlsBoothHitboxMesh && this.girlsCampusGroup?.visible))
      ) {
        const now = performance.now();
        if (now - this.lastHoverCheck > 45) {
          this.lastHoverCheck = now;
          this.checkProjectHover(e.clientX, e.clientY);
        }
      }
    };

    this.onPointerUp = (e) => {
      if (!this.isDragging || e.pointerId !== this.activePointerId) return;
      this.isDragging = false;
      this.activePointerId = null;
      const dragDist = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
      if (dragDist < 7) {
        // Priority 1: Clicking any of the 50 3D project exhibition booths opens its detail modal!
        if (this.trySelectProjectAtPointer(e.clientX, e.clientY)) {
          return;
        }
        // Priority 2: Clicking an Avicenna Hall chair sits down smoothly
        if (this.mode === 'walk') {
          this.trySitAtPointer(e.clientX, e.clientY);
        }
      }
    };

    this.onWheel = (e) => {
      if (this.mode === 'aerial') {
        e.preventDefault();
        this.targetOrbitRadius = Math.max(20, Math.min(118, this.targetOrbitRadius + e.deltaY * 0.045));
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

  private init(): void {
    try {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(58, w / h, 0.14, 340);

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

      // Build Textures, Shared Materials & Modular Zone-Grouped Geometry
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.textures = createSchoolTextures(maxAniso);
      this.materials = createSchoolMaterials(this.textures);

      this.buildSkyAndLights();

      // Dedicated Smart Culling Groups:
      // 1. Boys' Exterior Campus Group (Boys' courtyard, courts, trees, kiosks, SE building, Boys' 29 booths)
      this.exteriorCampusGroup = new THREE.Group();
      this.exteriorCampusGroup.name = 'zone_boys_exterior_campus';
      this.scene.add(this.exteriorCampusGroup);

      // 2. Girls' School Campus Group (Girls' yard, buildings, rockery, sports, Girls' 21 booths -> culled in Boys' yard!)
      this.girlsCampusGroup = new THREE.Group();
      this.girlsCampusGroup.name = 'zone_girls_exterior_campus';
      this.scene.add(this.girlsCampusGroup);

      // 3. Shared Perimeter Group (Shared Mosque + West dividing wall -> visible outdoors from both yards!)
      this.sharedCampusGroup = new THREE.Group();
      this.sharedCampusGroup.name = 'zone_shared_perimeter';
      this.scene.add(this.sharedCampusGroup);

      // 4. Main Buildings Exterior Group (front brick facade, portal doors, passage doors, HS & NW wings)
      this.mainBuildingsGroup = new THREE.Group();
      this.mainBuildingsGroup.name = 'zone_main_buildings';
      this.scene.add(this.mainBuildingsGroup);

      // 5. Exterior brick shells for rear lobby & Avicenna Hall (shown only outdoors / aerial!)
      this.interiorExteriorShells = new THREE.Group();
      this.interiorExteriorShells.name = 'zone_interior_exterior_shells';
      this.scene.add(this.interiorExteriorShells);

      const extSceneProxy = this.exteriorCampusGroup as unknown as THREE.Scene;
      const girlsSceneProxy = this.girlsCampusGroup as unknown as THREE.Scene;
      const sharedSceneProxy = this.sharedCampusGroup as unknown as THREE.Scene;
      const mainSceneProxy = this.mainBuildingsGroup as unknown as THREE.Scene;

      const groundRes = buildGround(extSceneProxy, this.textures, this.materials);
      this.walkableSurfaces = [groundRes.walkableGround];
      this.targetRing = groundRes.targetRing;
      // Keep targetRing directly in scene so double-click walk indicator works both outdoors & indoors!
      this.scene.add(this.targetRing);

      const mainRes = buildMainBuildings(mainSceneProxy, this.textures, this.materials);
      this.animatedFlags = mainRes.animatedFlags;
      this.entranceDoors = mainRes.entranceDoors;
      this.passageDoors = mainRes.passageDoors;
      // Mount NW Wing + Connecting Doorway + Copy-Shop Wall into sharedCampusGroup so it NEVER vanishes from Girls' Yard!
      this.sharedCampusGroup.add(mainRes.sharedBoundaryGroup);

      buildSouthEastZone(extSceneProxy, this.textures, this.materials);
      buildMosqueAndWest(sharedSceneProxy, this.textures, this.materials);
      buildSportsAndProps(extSceneProxy, this.materials);
      buildTrees(extSceneProxy, this.textures, this.materials);

      // Connected Girls' Elementary & Secondary School (isolated in girlsCampusGroup for zero idle GPU load!)
      const girlsRes = buildGirlsSchool(girlsSceneProxy, this.textures, this.materials);
      this.walkableSurfaces.push(girlsRes.walkableGround);
      this.animatedFlags.push(...girlsRes.animatedFlags);

      // 50 School-Differentiated 3D Project Exhibition Booths + 4 Pavilion Archways
      // Mounted strictly into Boys' (29 booths) and Girls' (21 booths) culled campus groups!
      const expoRes = buildExhibitionBooths(
        this.exteriorCampusGroup,
        this.girlsCampusGroup,
        maxAniso
      );
      this.boysBoothHitboxMesh = expoRes.boysHitboxMesh;
      this.girlsBoothHitboxMesh = expoRes.girlsHitboxMesh;
      this.boothScreenMaterials = expoRes.screenMaterials;
      this.exhibitionTextures = expoRes.textures;

      // 6. Main Interior Lobby (with upgraded Grand Staircase & animated Avicenna Hall doors!)
      const interiorRes = buildMainInterior(this.scene, this.textures, this.materials);
      this.lobbyGroup = interiorRes.group;
      this.lobbyLights = interiorRes.lights;
      this.avicennaDoors = interiorRes.avicennaDoors;
      this.walkableSurfaces.push(...interiorRes.walkableMeshes);
      this.interiorExteriorShells.add(interiorRes.exteriorShell);

      // 7. Connected Avicenna Hall Auditorium (with 168 grounded interactive seats & 3D stage portal rig!)
      const avHallRes = buildAvicennaHall(this.scene, this.textures, this.materials);
      this.avicennaGroup = avHallRes.group;
      this.avicennaBackDoorBackdrop = avHallRes.backDoorBackdrop;
      this.stageScreenMat = avHallRes.stageScreenMat;
      this.portalRig = avHallRes.portalRig;
      this.avicennaLights = avHallRes.lights;
      this.avicennaBaseLightIntensities = avHallRes.lights.map((l) => l.intensity);
      this.seatInteractiveMeshes = avHallRes.seatInteractiveMeshes;
      this.seats = avHallRes.seats;
      this.walkableSurfaces.push(...avHallRes.walkableMeshes);
      this.interiorExteriorShells.add(avHallRes.exteriorShell);

      // 8. Build Lightweight 3D Animated Dashed Storyline Guide & Floating Destination Beacon
      this.buildStoryGuideMeshes();

      // Initial Viewpoint & Real-Time Iran Lighting Setup
      this.setLightingMode('iran-live');
      this.jumpToView('center');
      this.rebuildStoryPath(true);
      this.callbacks.onStoryChapterChange?.(this.storyChapterIndex);

      // Refresh Iran live lighting & Tehran clock cleanly every 30 seconds
      this.iranClockTimer = window.setInterval(() => {
        if (this.disposed) return;
        this.callbacks.onIranTimeUpdate?.(getTehranTimeInfo());
        if (this.currentLightMode === 'iran-live') {
          this.setLightingMode('iran-live');
        }
      }, 30000);

      // Pre-compile ALL zone shaders while visible so crossing any doorway never hitches!
      if (!this.isSoftwareGl) {
        this.exteriorCampusGroup.visible = true;
        this.girlsCampusGroup.visible = true;
        this.sharedCampusGroup.visible = true;
        this.mainBuildingsGroup.visible = true;
        this.interiorExteriorShells.visible = true;
        this.lobbyGroup.visible = true;
        this.avicennaGroup.visible = true;
        for (let i = 0; i < this.lobbyLights.length; i++) this.lobbyLights[i].visible = true;
        for (let i = 0; i < this.avicennaLights.length; i++) this.avicennaLights[i].visible = true;
        this.renderer.compile(this.scene, this.camera);
      }

      // Snap initial culling and light intensities for starting viewpoint
      this.updateZoneCulling(true);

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

    this.scene.fog = new THREE.FogExp2(0xb2d8f5, 0.0034);
  }

  /**
   * Smart Multi-Zone Visibility Culling:
   * 1. Inside Main Lobby or Avicenna Hall -> Boys' & Girls' outdoor campuses are 100% hidden!
   * 2. In Boys' Yard (x > -20.5) -> Girls' School & Girls' 21 booths are 100% hidden until approaching passage!
   * 3. Deep inside Girls' Yard (x < -33.5) -> Boys' Yard & Boys' 29 booths are 100% hidden!
   * 4. Shared Mosque + dividing wall stays visible outdoors across both campuses!
   */
  private updateZoneCulling(snapLights = false): void {
    let nextZone: ActiveZone = 'outside';

    if (this.mode === 'aerial') {
      this.exteriorCampusGroup.visible = true;
      this.girlsCampusGroup.visible = true;
      this.sharedCampusGroup.visible = true;
      this.mainBuildingsGroup.visible = true;
      this.interiorExteriorShells.visible = true;
      this.skyMesh.visible = true;
      this.lobbyGroup.visible = false;
      this.avicennaGroup.visible = false;
      nextZone = 'outside';
    } else {
      const x = this.pos.x;
      const z = this.pos.z;
      const zone = getActiveZone(x, z);

      if (zone === 'avicenna') {
        nextZone = 'avicenna';
        this.exteriorCampusGroup.visible = false;
        this.girlsCampusGroup.visible = false;
        this.sharedCampusGroup.visible = false;
        this.mainBuildingsGroup.visible = false;
        this.interiorExteriorShells.visible = false;
        this.skyMesh.visible = false;
        this.avicennaGroup.visible = true;
        this.lobbyGroup.visible = x < 7.2;
        if (this.avicennaBackDoorBackdrop) {
          this.avicennaBackDoorBackdrop.visible = !this.lobbyGroup.visible;
        }
      } else if (zone === 'lobby') {
        if (this.avicennaBackDoorBackdrop) {
          this.avicennaBackDoorBackdrop.visible = false;
        }
        nextZone = 'lobby';
        this.exteriorCampusGroup.visible = false;
        this.girlsCampusGroup.visible = false;
        this.sharedCampusGroup.visible = false;
        this.interiorExteriorShells.visible = false;
        const nearFrontGlass = z > -27.2;
        this.mainBuildingsGroup.visible = nearFrontGlass;
        this.skyMesh.visible = nearFrontGlass;
        this.lobbyGroup.visible = true;
        this.avicennaGroup.visible = x > -2.2 && z < -30.5;
      } else {
        nextZone = 'outside';
        const showBoys = shouldRenderBoysCampus(this.mode, zone, x, z);
        const showGirls = shouldRenderGirlsCampus(this.mode, zone, x, z);
        this.exteriorCampusGroup.visible = showBoys;
        this.girlsCampusGroup.visible = showGirls;
        this.sharedCampusGroup.visible = true;
        this.mainBuildingsGroup.visible = showBoys;
        this.interiorExteriorShells.visible = showBoys;
        this.skyMesh.visible = true;
        this.lobbyGroup.visible = showBoys && z < -10.0 && x > -9.5 && x < 6.5;
        this.avicennaGroup.visible = false;
      }
    }

    // Sync interior PointLights & set target outdoor daylight levels for smooth indoor/outdoor blending!
    for (let i = 0; i < this.lobbyLights.length; i++) {
      this.lobbyLights[i].visible = this.lobbyGroup.visible;
    }
    for (let i = 0; i < this.avicennaLights.length; i++) {
      this.avicennaLights[i].visible = this.avicennaGroup.visible;
    }

    if (nextZone === 'avicenna') {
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
    const inGirlsSide = this.pos.x < -27.5 ? 'G' : 'B';
    const routeKey = `${chapter.id}_${this.currentZone}_${inGirlsSide}`;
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
      this.storyGuideGroup.visible = visible && !this.seatedSeat;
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
    if (this.stageScreenMat) {
      this.stageScreenMat.emissiveIntensity = 0;
    }
    if (this.portalRig) {
      this.portalRig.root.visible = false;
      this.portalRig.root.scale.setScalar(0.001);
      this.portalRig.vortexMat.uniforms.uOpen.value = 0;
      this.portalRig.portalLight.intensity = 0;
      this.portalRig.portalLight.visible = false;
    }
    for (let i = 0; i < this.avicennaLights.length; i++) {
      this.avicennaLights[i].intensity = this.avicennaBaseLightIntensities[i] ?? 1.7;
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

  public jumpToView(id: ViewpointId): void {
    const vp = VIEWPOINTS.find((v) => v.id === id);
    if (!vp) return;
    if (this.seatedSeat || this.portalPhase !== 'idle') {
      this.seatedSeat = null;
      this.resetStagePortal();
      this.callbacks.onSeatChange?.(null);
    }
    if (this.hoveredProjectId) {
      this.hoveredProjectId = null;
      this.container.style.cursor = '';
      this.callbacks.onProjectHover?.(null);
    }
    this.mode = 'walk';
    this.autoTarget = null;
    const gy = getGroundHeight(vp.pos[0], vp.pos[1]);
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
    this.mode = 'walk';
    this.autoTarget = null;
    this.vel.set(0, 0, 0);
    this.seatedSeat = seat;
    this.currentGroundY = seat.y;
    // Place camera cleanly over the selected seat facing the stage where the 3D portal erupts!
    this.pos.set(seat.x + 0.14, seat.y + 1.3, seat.z);
    this.yaw = this.targetYaw = seat.yaw;
    this.pitch = this.targetPitch = 0.04;

    // Begin Act 1: 3D Dimensional Stage Portal Opening (real wall-clock driven!)
    this.portalPhase = 'opening';
    this.portalSeqTime = 0;
    this.portalStartMs = performance.now();
    if (this.portalRig) {
      this.portalRig.root.visible = true;
      this.portalRig.root.scale.setScalar(0.45);
      this.portalRig.vortexMat.uniforms.uOpen.value = 0.65;
      this.portalRig.portalLight.visible = true;
      this.portalRig.portalLight.intensity = 5.5;
    }
    if (this.storyGuideGroup) {
      this.storyGuideGroup.visible = false;
    }

    this.setStoryChapter(STORY_CHAPTERS.length - 1);
    this.updateZoneCulling(true);
    this.callbacks.onSeatChange?.(seat);
    this.callbacks.onPortalPhaseChange?.('opening');
  }

  public standUp(): void {
    if (!this.seatedSeat && this.portalPhase === 'idle') return;
    const seat = this.seatedSeat;
    this.seatedSeat = null;
    this.autoTarget = null;
    this.vel.set(0, 0, 0);
    this.resetStagePortal();
    if (seat) {
      const aisleY = getGroundHeight(seat.aisleX, seat.aisleZ);
      this.currentGroundY = aisleY;
      this.pos.set(seat.aisleX, aisleY + PLAYER_EYE_HEIGHT, seat.aisleZ);
      this.yaw = this.targetYaw = seat.yaw;
      this.pitch = this.targetPitch = 0;
    }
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
    if (!checkBoys && !checkGirls) return null;

    const rect = this.container.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const maxDist = this.mode === 'aerial' ? 145 : 22;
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
        bestProject = GIRLS_EXHIBITION_BOOTHS[hits[0].instanceId]?.project ?? null;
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
        Boolean(this.seatedSeat),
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

  private checkProjectHover(clientX: number, clientY: number): void {
    const project = this.raycastBoothAtPointer(clientX, clientY);
    const nextId = project?.id ?? null;
    if (nextId !== this.hoveredProjectId) {
      this.hoveredProjectId = nextId;
      this.container.style.cursor = nextId ? 'pointer' : '';
      this.callbacks.onProjectHover?.(project);
    }
  }

  private trySitAtPointer(clientX: number, clientY: number): void {
    if (!this.avicennaGroup?.visible || this.seatInteractiveMeshes.length === 0) return;
    const rect = this.container.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const hits = this.raycaster.intersectObjects(this.seatInteractiveMeshes, false);
    if (hits.length > 0) {
      const hit = hits[0];
      if (hit.instanceId !== undefined && hit.distance < 32) {
        const seat = this.seats[hit.instanceId];
        if (seat) {
          this.sitOnSeat(seat);
        }
      }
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
      const res = resolvePlayerPosition(this.pos.x, this.pos.z, hitPt.x, hitPt.z, this.currentGroundY);
      this.autoTarget = new THREE.Vector3(res.x, 0, res.z);
      const ringMat = this.targetRing.material as THREE.MeshBasicMaterial;
      this.targetRing.position.set(res.x, getGroundHeight(res.x, res.z) + 0.05, res.z);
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
      !this.girlsCampusGroup?.visible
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

  private updateSimulation(dt: number): void {
    this.elapsed += dt;
    this.updateFlags(this.elapsed);

    // 1. Bi-Directional Main Entrance Glass Double Doors (swings AWAY from whichever side player approaches!)
    if (this.entranceDoors && this.mainBuildingsGroup.visible) {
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

    // 2. Bi-Directional Avicenna Hall Quilted Double Doors (swings AWAY from West lobby OR East hall!)
    if (this.avicennaDoors && this.lobbyGroup.visible) {
      const distToAv = Math.hypot(
        this.pos.x - this.avicennaDoors.centerX,
        this.pos.z - this.avicennaDoors.centerZ
      );
      const approachSign = this.pos.x <= this.avicennaDoors.centerX ? 1 : -1;
      const step = computeBidirectionalDoorStep(
        this.avDoorOpenAngle,
        this.avDoorLockedDir,
        this.mode === 'walk',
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

    // 4. 3-Act Dramatic 3D Stage Portal Opening & Vortex Suction Sequence!
    let cameraRoll = 0;
    if (this.seatedSeat && this.mode === 'walk') {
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
        this.portalRig.portalLight.intensity = Math.max(4.0, openEase * (9.5 + Math.sin(t * 9.0) * 1.4));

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
      const dimFactor = 1.0 - Math.min(1, t / 1.1) * 0.72;
      for (let i = 0; i < this.avicennaLights.length; i++) {
        this.avicennaLights[i].intensity = (this.avicennaBaseLightIntensities[i] ?? 1.7) * dimFactor;
      }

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

    if (this.mode === 'walk') {
      if (this.seatedSeat) {
        const seat = this.seatedSeat;
        if (this.portalPhase === 'opening') {
          // Act 1: Settle into the velvet chair while watching the 3D portal erupt open on stage!
          this.yaw = expDamp(this.yaw, seat.yaw, 9, dt);
          this.pitch = expDamp(this.pitch, 0.04, 9, dt);
          this.pos.x = expDamp(this.pos.x, seat.x + 0.12, 9, dt);
          this.pos.y = expDamp(this.pos.y, seat.y + 1.02, 9, dt);
          this.pos.z = expDamp(this.pos.z, seat.z, 9, dt);
          const openFov = 58 - Math.min(1, this.portalSeqTime / 2.0) * 6;
          this.camera.fov = expDamp(this.camera.fov, openFov, 6, dt);
          this.camera.updateProjectionMatrix();
        } else if (this.portalPhase === 'suction') {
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
          this.currentGroundY
        );
        this.pos.x = resolved.x;
        this.pos.z = resolved.z;
        this.currentGroundY = resolved.groundY;

        const speedNow = Math.hypot(this.vel.x, this.vel.z);
        const bob =
          speedNow > 0.25 ? Math.sin(this.elapsed * 9.5) * 0.03 * Math.min(1, speedNow / 4) : 0;
        const targetY = this.currentGroundY + PLAYER_EYE_HEIGHT + bob;
        this.pos.y = expDamp(this.pos.y, targetY, 12, dt);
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

    // Evaluate guided storyline progression & keep dashed path synced across campuses/zones
    if (!this.seatedSeat) {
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

    // Smoothly blend outdoor/indoor lighting intensities so doorway crossings feel silky with zero snap
    this.sunLight.intensity = expDamp(this.sunLight.intensity, this.targetSunIntensity, 7.5, dt);
    this.hemiLight.intensity = expDamp(this.hemiLight.intensity, this.targetHemiIntensity, 7.5, dt);
    this.fillLight.intensity = expDamp(this.fillLight.intensity, this.targetFillIntensity, 7.5, dt);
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
    const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = now;

    this.updateSimulation(dt);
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
    this.envTexture?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}

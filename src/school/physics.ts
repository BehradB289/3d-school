import {
  CAMPUS_BOUNDS,
  CAMPUS_COLLIDERS,
  MAX_STEP_UP,
  PLAYER_RADIUS,
  STRUCTURAL_BOXES,
  WALKABLE_ZONES,
} from './layoutData';
import type { AABBCollider, ActiveZone, MoveResult, StructuralBox } from './types';

/**
 * Strictly classifies whether world coordinate (x, z, y) is inside Sadra Conference Hall,
 * Basement Central Wing, Avicenna Hall, Main Lobby, or outdoors.
 * Prevents outdoor corridors at Z < -20.55 from ever falsely triggering indoor culling,
 * and cleanly separates underground Y=-1.40 spaces from ground-floor/lobby spaces directly overhead!
 */
export function getActiveZone(x: number, z: number, y = 0): ActiveZone {
  // 0. Underground Level (Y <= -0.35): Sadra Conference Hall & Basement Central Wing (including BOTH Left & Right Corridors!)
  if (y <= -0.35) {
    if (x >= -30.7 && x <= -14.5 && z >= -44.05 && z <= -36.85) {
      return 'sadra';
    }
    const inBasementHall = x >= -10.5 && x <= 2.85 && z >= -42.55 && z <= -21.8;
    const inLeftCorridor = x > 2.85 && x <= 10.35 && z >= -36.9 && z <= -34.0;
    const inRightSadraCorridor = x >= -25.35 && x < -10.5 && z >= -36.9 && z <= -34.0;
    if (inBasementHall || inLeftCorridor || inRightSadraCorridor) {
      return 'basement';
    }
    // Exterior descending stairs (X: -13.55..-10.50, Z: -26.55..-24.55) remain 'outside' until crossing the glass doors!
    return 'outside';
  }

  // 0b. Central Descending Basement Flight (directly under Lobby grand stairs, Y: 0.0 -> -1.4)
  if (x >= -3.22 && x <= 0.22 && z >= -40.45 && z <= -36.75 && y <= 0.25) {
    return 'basement';
  }

  // 1. Inside Expanded Avicenna Hall (X: 2.95..30.2, Z: -40.7..-30.7)
  if (x >= 2.95 && x <= 30.2 && z >= -40.75 && z <= -30.65) {
    return 'avicenna';
  }
  // 2. Inside Main Lobby, Grand Stairwell, or West/East Interior Side Corridors
  const inMainLobby = x >= -5.85 && x <= 2.95 && z >= -43.0 && z <= -20.55;
  const inWestInteriorCorr = x >= -10.5 && x < -5.85 && z >= -37.0 && z <= -33.0;
  const inEastInteriorCorr = x > 2.95 && x <= 10.4 && z >= -30.65 && z <= -28.0;
  if (inMainLobby || inWestInteriorCorr || inEastInteriorCorr) {
    return 'lobby';
  }
  // 3. Everywhere else (Boys' Courtyard, NW Back Corridor, Connecting Passage, Girls' School Yard)
  return 'outside';
}

/**
 * Returns the walkable floor/stair height at world coordinate (x, z) for the player's current elevation.
 * When `currentY` is omitted, queries surface/lobby zones (preserving outdoor storyline & spawn queries).
 */
export function getGroundHeight(x: number, z: number, currentY?: number): number {
  if (currentY === undefined) {
    let best = 0;
    for (let i = 0; i < WALKABLE_ZONES.length; i++) {
      const zone = WALKABLE_ZONES[i];
      if (zone.level === 'basement') continue;
      if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
        const h = zone.heightAt(x, z);
        if (h > best) best = h;
      }
    }
    return best;
  }

  if (currentY < -0.35) {
    // Underground level: match only basement & stair transition zones, picking closest elevation
    let found = false;
    let bestH = -1.4;
    let bestDist = Infinity;
    for (let i = 0; i < WALKABLE_ZONES.length; i++) {
      const zone = WALKABLE_ZONES[i];
      if (zone.level !== 'basement' && zone.level !== 'transition') continue;
      if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
        const h = zone.heightAt(x, z);
        const dist = Math.abs(h - currentY);
        if (!found || dist < bestDist) {
          found = true;
          bestH = h;
          bestDist = dist;
        }
      }
    }
    return found ? bestH : currentY;
  }

  // Surface / Lobby / Avicenna / Transition Stairs: ignore pure underground basement floors
  let found = false;
  let best = -Infinity;
  for (let i = 0; i < WALKABLE_ZONES.length; i++) {
    const zone = WALKABLE_ZONES[i];
    if (zone.level === 'basement') continue;
    if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
      const h = zone.heightAt(x, z);
      if (!found || h > best) {
        found = true;
        best = h;
      }
    }
  }
  return found ? best : 0;
}

/**
 * Resolves AABB collisions and prevents stepping up sheer vertical drops (> MAX_STEP_UP),
 * while allowing smooth multi-level stair climbing & descent from open approaches.
 */
export function resolvePlayerPosition(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
  currentGroundY: number,
  colliders: readonly AABBCollider[] = CAMPUS_COLLIDERS
): MoveResult {
  let x = Math.max(CAMPUS_BOUNDS.minX, Math.min(CAMPUS_BOUNDS.maxX, nextX));
  let z = Math.max(CAMPUS_BOUNDS.minZ, Math.min(CAMPUS_BOUNDS.maxZ, nextZ));

  // Enforce step-up limit so player cannot teleport up the sheer front/side face of a 1.4m stage
  const candidateHeight = getGroundHeight(x, z, currentGroundY);
  if (candidateHeight - currentGroundY > MAX_STEP_UP) {
    // Allow sliding along whichever axis does not violate step-up
    const tryXHeight = getGroundHeight(x, prevZ, currentGroundY);
    const tryZHeight = getGroundHeight(prevX, z, currentGroundY);
    if (tryXHeight - currentGroundY <= MAX_STEP_UP) {
      z = prevZ;
    } else if (tryZHeight - currentGroundY <= MAX_STEP_UP) {
      x = prevX;
    } else {
      x = prevX;
      z = prevZ;
    }
  }

  // Two-pass level-aware AABB push-out for crisp corner sliding
  const r = PLAYER_RADIUS;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (b.maxY !== undefined && currentGroundY >= b.maxY) continue;
      if (b.minY !== undefined && currentGroundY < b.minY) continue;
      if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) {
        const penL = x + r - b.minX;
        const penR = b.maxX - (x - r);
        const penT = z + r - b.minZ;
        const penB = b.maxZ - (z - r);
        const minP = Math.min(penL, penR, penT, penB);
        if (minP === penL) x = b.minX - r;
        else if (minP === penR) x = b.maxX + r;
        else if (minP === penT) z = b.minZ - r;
        else z = b.maxZ + r;
      }
    }
  }

  x = Math.max(CAMPUS_BOUNDS.minX, Math.min(CAMPUS_BOUNDS.maxX, x));
  z = Math.max(CAMPUS_BOUNDS.minZ, Math.min(CAMPUS_BOUNDS.maxZ, z));

  return {
    x,
    z,
    groundY: getGroundHeight(x, z, currentGroundY),
  };
}

/**
 * Exponential frame-rate independent damping helper.
 */
export function expDamp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export interface OverlapDefect {
  a: string;
  b: string;
  overlapX: number;
  overlapY: number;
  overlapZ: number;
}

/**
 * Pure geometric auditor that checks every pair of structural boxes for interpenetration.
 * Touching butt joints (overlap <= epsilon) are valid; any penetration > epsilon is flagged.
 */
export function auditStructuralOverlaps(
  boxes: readonly StructuralBox[] = STRUCTURAL_BOXES,
  epsilon = 0.005
): OverlapDefect[] {
  const defects: OverlapDefect[] = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const oy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
      const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      if (ox > epsilon && oy > epsilon && oz > epsilon) {
        defects.push({ a: a.id, b: b.id, overlapX: ox, overlapY: oy, overlapZ: oz });
      }
    }
  }
  return defects;
}

/**
 * Checks whether a 2D point (x, z) at elevation `currentY` is clear of all colliders by at least `margin`.
 */
export function isPointClear(
  x: number,
  z: number,
  margin = PLAYER_RADIUS,
  colliders: readonly AABBCollider[] = CAMPUS_COLLIDERS,
  currentY = 0
): boolean {
  if (
    x < CAMPUS_BOUNDS.minX ||
    x > CAMPUS_BOUNDS.maxX ||
    z < CAMPUS_BOUNDS.minZ ||
    z > CAMPUS_BOUNDS.maxZ
  ) {
    return false;
  }
  for (let i = 0; i < colliders.length; i++) {
    const b = colliders[i];
    if (b.maxY !== undefined && currentY >= b.maxY) continue;
    if (b.minY !== undefined && currentY < b.minY) continue;
    if (x + margin > b.minX && x - margin < b.maxX && z + margin > b.minZ && z - margin < b.maxZ) {
      return false;
    }
  }
  return true;
}

/**
 * Determines whether the Girls' Elementary School campus & its 10 exhibition booths should be rendered.
 * Culled completely while in Boys' Yard (x > -20.5), deep inside Girls' High School (x < -72.0), or indoors!
 */
export function shouldRenderGirlsCampus(
  mode: 'walk' | 'aerial',
  zone: ActiveZone,
  x: number,
  z: number
): boolean {
  if (mode === 'aerial') return true;
  if (zone !== 'outside') return false;
  if (x < -72.0) return false;
  if (x <= -26.8) return true;
  // Activate smoothly as player approaches the back connecting door (X=-27.1, Z=-25.85)
  return x <= -20.5 && z <= -18.5;
}

/**
 * Determines whether the Girls' First-Cycle High School campus & its 11 secondary booths should be rendered.
 * Culled completely in Boys' Yard, indoors, and East side of Girls' Elementary; activates smoothly
 * when approaching the NW connecting gate (X=-64.7, Z=-25.85) or in aerial overview!
 */
export function shouldRenderGirlsHighSchool(
  mode: 'walk' | 'aerial',
  zone: ActiveZone,
  x: number,
  _z: number
): boolean {
  if (mode === 'aerial') return true;
  if (zone !== 'outside') return false;
  return x <= -56.5;
}

/**
 * Determines whether the Boys' School courtyard & its 29 exhibition booths should be rendered.
 * Culled completely deep inside Girls' Yard (x < -33.5) or indoors; active near passage or in Boys' Yard.
 */
export function shouldRenderBoysCampus(
  mode: 'walk' | 'aerial',
  zone: ActiveZone,
  x: number,
  _z: number
): boolean {
  if (mode === 'aerial') return true;
  if (zone !== 'outside') return false;
  return x >= -33.5;
}

export interface BidirectionalDoorStep {
  angle: number;
  lockedDir: number;
}

/**
 * Computes smooth bi-directional swinging door state:
 * swings AWAY from whichever side (`approachSign`: +1 or -1) the player approaches from,
 * and locks the swing direction while open so passing through the threshold never snaps!
 */
export function computeBidirectionalDoorStep(
  currentAngle: number,
  lockedDir: number,
  canOpen: boolean,
  distToDoor: number,
  approachSign: number,
  openDist: number,
  maxAngle: number,
  dt: number
): BidirectionalDoorStep {
  let dir = lockedDir;
  const shouldOpen = canOpen && distToDoor < openDist;

  if (shouldOpen) {
    // Only pick/flip swing direction when the door is nearly closed
    if (Math.abs(currentAngle) < 0.08 || dir === 0) {
      dir = approachSign >= 0 ? 1 : -1;
    }
  } else if (Math.abs(currentAngle) < 0.05) {
    dir = 0;
  }

  const target = shouldOpen ? dir * maxAngle : 0;
  const nextAngle = expDamp(currentAngle, target, 6.8, dt);
  return { angle: nextAngle, lockedDir: dir };
}

export interface PortalVisibilityInput {
  mode: 'walk' | 'aerial';
  x: number;
  z: number;
  y: number;
  mainDoorAngle: number;
  avDoorAngle: number;
  passDoorAngle: number;
  girlsHsGateAngle?: number;
  basementSlideProgress: number;
  sadraDoorAngle: number;
}

export interface PortalVisibilityResult {
  zone: ActiveZone;
  showBoysExterior: boolean;
  showGirlsExterior: boolean;
  showGirlsHsExterior: boolean;
  showSharedCampus: boolean;
  showMainBuildings: boolean;
  showInteriorShells: boolean;
  showSky: boolean;
  showLobby: boolean;
  showAvicenna: boolean;
  showBasement: boolean;
  showBasementExtStairs: boolean;
  showSadra: boolean;
  // Dedicated portal door assemblies (NEVER disappear from any adjacent room regardless of distance!)
  showMainEntrancePortal: boolean;
  showEntranceInteriorOccluder: boolean;
  showEntranceExteriorOccluder: boolean;
  showAvicennaDoorPortal: boolean;
  showPassageOccluder: boolean;
  showGirlsHsGatePortal: boolean;
  showGirlsHsGateOccluder: boolean;
  showBasementSlidingPortal: boolean;
  showBasementInteriorOccluder: boolean;
  showBasementExteriorOccluder: boolean;
  showSadraDoorPortal: boolean;
}

/**
 * Game-engine portal occlusion solver:
 * - Every doorway assembly lives in its own lightweight portal group and stays visible from BOTH adjacent zones
 *   regardless of camera distance (doors NEVER vanish or turn black!).
 * - Rooms behind a closed doorway are culled when far away; glass portals swap in a softly lit frosted occluder
 *   ONLY while the door is closed AND the opposite room is culled (never while open!).
 */
export function evaluatePortalVisibility(input: PortalVisibilityInput): PortalVisibilityResult {
  const {
    mode,
    x,
    z,
    y,
    mainDoorAngle,
    avDoorAngle,
    passDoorAngle,
    girlsHsGateAngle = 0,
    basementSlideProgress,
    sadraDoorAngle,
  } = input;

  const mainDoorOpen = Math.abs(mainDoorAngle) > 0.025;
  const avDoorOpen = Math.abs(avDoorAngle) > 0.025;
  const passDoorOpen = Math.abs(passDoorAngle) > 0.025;
  const girlsHsGateOpen = Math.abs(girlsHsGateAngle) > 0.025;
  const basementDoorOpen = basementSlideProgress > 0.025;
  const sadraDoorOpen = Math.abs(sadraDoorAngle) > 0.025;

  if (mode === 'aerial') {
    return {
      zone: 'outside',
      showBoysExterior: true,
      showGirlsExterior: true,
      showGirlsHsExterior: true,
      showSharedCampus: true,
      showMainBuildings: true,
      showInteriorShells: true,
      showSky: true,
      showLobby: false,
      showAvicenna: false,
      showBasement: false,
      showBasementExtStairs: true,
      showSadra: false,
      showMainEntrancePortal: true,
      showEntranceInteriorOccluder: true,
      showEntranceExteriorOccluder: false,
      showAvicennaDoorPortal: false,
      showPassageOccluder: false,
      showGirlsHsGatePortal: true,
      showGirlsHsGateOccluder: false,
      showBasementSlidingPortal: true,
      showBasementInteriorOccluder: true,
      showBasementExteriorOccluder: false,
      showSadraDoorPortal: false,
    };
  }

  const zone = getActiveZone(x, z, y);

  if (zone === 'sadra') {
    const showBasement = (x > -19.5 && z > -39.8) || sadraDoorOpen;
    return {
      zone,
      showBoysExterior: false,
      showGirlsExterior: false,
      showGirlsHsExterior: false,
      showSharedCampus: false,
      showMainBuildings: false,
      showInteriorShells: false,
      showSky: false,
      showLobby: false,
      showAvicenna: false,
      showBasement,
      showBasementExtStairs: false,
      showSadra: true,
      showMainEntrancePortal: false,
      showEntranceInteriorOccluder: false,
      showEntranceExteriorOccluder: false,
      showAvicennaDoorPortal: false,
      showPassageOccluder: false,
      showGirlsHsGatePortal: false,
      showGirlsHsGateOccluder: false,
      showBasementSlidingPortal: showBasement,
      showBasementInteriorOccluder: false,
      showBasementExteriorOccluder: showBasement,
      showSadraDoorPortal: true,
    };
  }

  if (zone === 'basement') {
    const showSadra = (x < -11.5 && z < -33.2) || sadraDoorOpen;
    const showLobby = (z < -34.2 && y > -1.38) || (x > -6.5 && x < 3.5 && z < -34.8);
    const showBasementExtStairs = true;
    return {
      zone,
      showBoysExterior: false,
      showGirlsExterior: false,
      showGirlsHsExterior: false,
      showSharedCampus: false,
      showMainBuildings: false,
      showInteriorShells: false,
      showSky: false,
      showLobby,
      showAvicenna: false,
      showBasement: true,
      showBasementExtStairs,
      showSadra,
      showMainEntrancePortal: showLobby,
      showEntranceInteriorOccluder: false,
      showEntranceExteriorOccluder: showLobby,
      showAvicennaDoorPortal: showLobby,
      showPassageOccluder: false,
      showGirlsHsGatePortal: false,
      showGirlsHsGateOccluder: false,
      showBasementSlidingPortal: true,
      showBasementInteriorOccluder: false,
      showBasementExteriorOccluder: !basementDoorOpen && x > -5.5,
      showSadraDoorPortal: true,
    };
  }

  if (zone === 'avicenna') {
    const showLobby = x < 7.2 || avDoorOpen;
    return {
      zone,
      showBoysExterior: false,
      showGirlsExterior: false,
      showGirlsHsExterior: false,
      showSharedCampus: false,
      showMainBuildings: false,
      showInteriorShells: false,
      showSky: false,
      showLobby,
      showAvicenna: true,
      showBasement: false,
      showBasementExtStairs: false,
      showSadra: false,
      showMainEntrancePortal: showLobby,
      showEntranceInteriorOccluder: false,
      showEntranceExteriorOccluder: showLobby,
      showAvicennaDoorPortal: true,
      showPassageOccluder: false,
      showGirlsHsGatePortal: false,
      showGirlsHsGateOccluder: false,
      showBasementSlidingPortal: false,
      showBasementInteriorOccluder: false,
      showBasementExteriorOccluder: false,
      showSadraDoorPortal: false,
    };
  }

  if (zone === 'lobby') {
    const showMainBuildings = z > -27.2 || mainDoorOpen;
    const showAvicenna = (x > -2.2 && z < -30.5) || avDoorOpen;
    const showBasement = true;
    return {
      zone,
      showBoysExterior: false,
      showGirlsExterior: false,
      showGirlsHsExterior: false,
      showSharedCampus: false,
      showMainBuildings,
      showInteriorShells: false,
      showSky: showMainBuildings,
      showLobby: true,
      showAvicenna,
      showBasement,
      showBasementExtStairs: false,
      showSadra: false,
      showMainEntrancePortal: true,
      showEntranceInteriorOccluder: false,
      showEntranceExteriorOccluder: !showMainBuildings && !mainDoorOpen,
      showAvicennaDoorPortal: true,
      showPassageOccluder: false,
      showGirlsHsGatePortal: false,
      showGirlsHsGateOccluder: false,
      showBasementSlidingPortal: false,
      showBasementInteriorOccluder: false,
      showBasementExteriorOccluder: false,
      showSadraDoorPortal: false,
    };
  }

  // Outdoors ('outside')
  const showBoysExterior = shouldRenderBoysCampus(mode, zone, x, z) || passDoorOpen;
  const showGirlsExterior =
    shouldRenderGirlsCampus(mode, zone, x, z) || passDoorOpen || girlsHsGateOpen;
  const showGirlsHsExterior = shouldRenderGirlsHighSchool(mode, zone, x, z) || girlsHsGateOpen;
  const showLobby = (showBoysExterior && z < -10.0 && x > -9.5 && x < 6.5) || mainDoorOpen;
  const showBasement =
    (showBoysExterior && x > -17.5 && x < -8.0 && z > -28.5 && z < -21.5) || basementDoorOpen;

  return {
    zone: 'outside',
    showBoysExterior,
    showGirlsExterior,
    showGirlsHsExterior,
    showSharedCampus: showBoysExterior || showGirlsExterior,
    showMainBuildings: showBoysExterior,
    showInteriorShells: showBoysExterior,
    showSky: true,
    showLobby,
    showAvicenna: false,
    showBasement,
    showBasementExtStairs: showBoysExterior,
    showSadra: false,
    showMainEntrancePortal: showBoysExterior,
    showEntranceInteriorOccluder: showBoysExterior && !showLobby && !mainDoorOpen,
    showEntranceExteriorOccluder: false,
    showAvicennaDoorPortal: false,
    showPassageOccluder: (!showBoysExterior || !showGirlsExterior) && !passDoorOpen,
    showGirlsHsGatePortal: showGirlsExterior || showGirlsHsExterior,
    showGirlsHsGateOccluder: (!showGirlsExterior || !showGirlsHsExterior) && !girlsHsGateOpen,
    showBasementSlidingPortal: showBoysExterior,
    showBasementInteriorOccluder: showBoysExterior && !showBasement && !basementDoorOpen,
    showBasementExteriorOccluder: false,
    showSadraDoorPortal: false,
  };
}



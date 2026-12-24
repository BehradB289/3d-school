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
 * Strictly classifies whether world coordinate (x, z) is inside the Main Lobby, inside Avicenna Hall,
 * or outdoors (Boys' Yard, NW back corridor, connecting passage, or Girls' School Yard).
 * Prevents outdoor corridors at Z < -20.55 from ever falsely triggering indoor culling!
 */
export function getActiveZone(x: number, z: number): ActiveZone {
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
  // 3. Everywhere else (Boys' Courtyard, NW Back Corridor, Copy-Shop Passage, Girls' School Yard)
  return 'outside';
}

/**
 * Returns the walkable floor/stair height at world coordinate (x, z).
 */
export function getGroundHeight(x: number, z: number): number {
  let best = 0;
  for (let i = 0; i < WALKABLE_ZONES.length; i++) {
    const zone = WALKABLE_ZONES[i];
    if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
      const h = zone.heightAt(x, z);
      if (h > best) best = h;
    }
  }
  return best;
}

/**
 * Resolves AABB collisions and prevents stepping up sheer vertical drops (> MAX_STEP_UP),
 * while allowing smooth stair climbing from open approaches.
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
  const candidateHeight = getGroundHeight(x, z);
  if (candidateHeight - currentGroundY > MAX_STEP_UP) {
    // Allow sliding along whichever axis does not violate step-up
    const tryXHeight = getGroundHeight(x, prevZ);
    const tryZHeight = getGroundHeight(prevX, z);
    if (tryXHeight - currentGroundY <= MAX_STEP_UP) {
      z = prevZ;
    } else if (tryZHeight - currentGroundY <= MAX_STEP_UP) {
      x = prevX;
    } else {
      x = prevX;
      z = prevZ;
    }
  }

  // Two-pass AABB push-out for crisp corner sliding
  const r = PLAYER_RADIUS;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (b.maxY !== undefined && currentGroundY >= b.maxY) continue;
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
    groundY: getGroundHeight(x, z),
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
 * Checks whether a 2D point (x, z) is clear of all colliders by at least `margin`.
 */
export function isPointClear(
  x: number,
  z: number,
  margin = PLAYER_RADIUS,
  colliders: readonly AABBCollider[] = CAMPUS_COLLIDERS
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
    if (x + margin > b.minX && x - margin < b.maxX && z + margin > b.minZ && z - margin < b.maxZ) {
      return false;
    }
  }
  return true;
}

/**
 * Determines whether the Girls' School campus & its 21 exhibition booths should be rendered.
 * Culled completely while in Boys' Yard (x > -20.5) or indoors to keep GPU load minimal,
 * and smoothly activated BEFORE reaching the connecting passage door or in aerial overview!
 */
export function shouldRenderGirlsCampus(
  mode: 'walk' | 'aerial',
  zone: ActiveZone,
  x: number,
  z: number
): boolean {
  if (mode === 'aerial') return true;
  if (zone !== 'outside') return false;
  if (x <= -26.8) return true;
  // Activate smoothly as player approaches the back connecting door (X=-27.1, Z=-25.85)
  return x <= -20.5 && z <= -18.5;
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


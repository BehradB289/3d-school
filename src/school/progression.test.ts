import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOYS_EXHIBITION_BOOTHS,
  GIRLS_EXHIBITION_BOOTHS,
  GIRLS_HS_EXHIBITION_BOOTHS,
} from './exhibitionProjects';
import { isNightHour, isNightLightingMode } from './iranTimeLighting';
import { CAMPUS_COLLIDERS, STRUCTURAL_BOXES } from './layoutData';
import { FIREWORKS_PEDESTAL_POS } from './legendSurprises';
import { resolvePlayerPosition } from './physics';
import {
  AVICENNA_GATE_COLLIDER,
  AVICENNA_UNLOCK_POINTS,
  awardLegendTrophy,
  canAccessViewpoint,
  canEnterAvicenna,
  canPlayFunActivities,
  canTriggerSadraEasterEgg,
  createDefaultProgress,
  getActiveGateColliders,
  getHallLockInfo,
  getPeerlessProgress,
  getRequiredHallForViewpoint,
  getSpendablePoints,
  isPeerlessEligible,
  markExhibitionCompleted,
  POINTS_PER_BOOTH,
  purchaseBuffetItem,
  recordBoothVisit,
  recordEasterEgg,
  recordFoodEaten,
  recordSportPlayed,
  resetStoryForReplay,
  SADRA_UNLOCK_POINTS,
  shouldPlayAvicennaPortalAnimation,
  shouldPlaySadraCutscene,
  shouldShowStoryGuide,
  toggleReplayAnimations,
  toggleScoreGates,
  TOTAL_EXHIBITION_BOOTHS,
} from './progression';
import {
  computeBriefingLayoutForSeat,
  SADRA_DIALOGUE_BEATS,
} from './sadraVrmLoader';
import type { SeatPoint } from './types';

test('booth visits award 5 points once per unique booth; Avicenna opens at 50 and secret Easter Egg unlocks at 100', () => {
  let state = createDefaultProgress();
  assert.equal(POINTS_PER_BOOTH, 5);
  assert.equal(AVICENNA_UNLOCK_POINTS, 50);
  assert.equal(SADRA_UNLOCK_POINTS, 100);
  assert.equal(canEnterAvicenna(state), false);
  // Sadra Hall door itself is ALWAYS open! Only the secret chair Easter Egg needs 100 pts.
  assert.equal(canTriggerSadraEasterEgg(state), false);
  assert.equal(canAccessViewpoint(state, 'avicenna_inside'), false);
  assert.equal(canAccessViewpoint(state, 'sadra_hall'), true);
  assert.equal(getRequiredHallForViewpoint('sadra_hall'), null);
  assert.equal(getRequiredHallForViewpoint('avicenna_inside'), 'avicenna');
  assert.equal(canAccessViewpoint(state, 'center'), true);

  // Visit first booth -> +5 points
  const first = recordBoothVisit(state, 'booth-1');
  assert.equal(first.awardedPoints, 5);
  assert.equal(first.nextState.points, 5);
  assert.equal(first.newlyUnlockedAvicenna, false);
  assert.equal(first.newlyUnlockedSadra, false);
  state = first.nextState;

  // Re-visiting same booth -> 0 extra points
  const dup = recordBoothVisit(state, 'booth-1');
  assert.equal(dup.awardedPoints, 0);
  assert.equal(dup.nextState.points, 5);

  // Visit booths 2..10 -> hits 50 points and unlocks Avicenna exactly once
  for (let i = 2; i <= 9; i++) {
    const res = recordBoothVisit(state, `booth-${i}`);
    assert.equal(res.newlyUnlockedAvicenna, false);
    state = res.nextState;
  }
  assert.equal(state.points, 45);
  assert.equal(canEnterAvicenna(state), false);

  const tenth = recordBoothVisit(state, 'booth-10');
  assert.equal(tenth.nextState.points, 50);
  assert.equal(tenth.newlyUnlockedAvicenna, true);
  assert.equal(tenth.newlyUnlockedSadra, false);
  state = tenth.nextState;
  assert.equal(canEnterAvicenna(state), true);
  assert.equal(canAccessViewpoint(state, 'avicenna_inside'), true);
  assert.equal(canTriggerSadraEasterEgg(state), false);

  // Visit booths 11..20 -> hits 100 points and unlocks secret Sadra Easter Egg
  for (let i = 11; i <= 19; i++) {
    const res = recordBoothVisit(state, `booth-${i}`);
    assert.equal(res.newlyUnlockedSadra, false);
    state = res.nextState;
  }
  assert.equal(state.points, 95);
  const twentieth = recordBoothVisit(state, 'booth-20');
  assert.equal(twentieth.nextState.points, 100);
  assert.equal(twentieth.newlyUnlockedAvicenna, false);
  assert.equal(twentieth.newlyUnlockedSadra, true);
  state = twentieth.nextState;
  assert.equal(canTriggerSadraEasterEgg(state), true);
});

test('toggling score gates off unlocks Avicenna and Sadra Easter Egg; Avicenna is the ONLY physical door gate', () => {
  const locked = createDefaultProgress();
  assert.deepEqual(
    getActiveGateColliders(locked).map((c) => c.id),
    [AVICENNA_GATE_COLLIDER.id]
  );

  const lockInfo = getHallLockInfo(locked, 'avicenna');
  assert.equal(lockInfo.requiredPoints, 50);
  assert.equal(lockInfo.remainingPoints, 50);
  assert.equal(lockInfo.message.includes('تنظیمات'), false, 'Avicenna lock message must NOT mention Settings');

  const unlocked = toggleScoreGates(locked, false);
  assert.equal(canEnterAvicenna(unlocked), true);
  assert.equal(canTriggerSadraEasterEgg(unlocked), true);
  assert.equal(canAccessViewpoint(unlocked, 'avicenna_inside'), true);
  assert.equal(canAccessViewpoint(unlocked, 'sadra_hall'), true);
  assert.deepEqual(getActiveGateColliders(unlocked), []);

  // Re-enabling gates re-locks Avicenna and secret Sadra trigger when points < threshold
  const relocked = toggleScoreGates(unlocked, true);
  assert.equal(canEnterAvicenna(relocked), false);
  assert.equal(canAccessViewpoint(relocked, 'sadra_hall'), true);
  assert.equal(canTriggerSadraEasterEgg(relocked), false);
});

test('Avicenna door physically blocks entry when locked while Sadra doorway always remains physically open', () => {
  const lockedColliders = [...CAMPUS_COLLIDERS, ...getActiveGateColliders(createDefaultProgress())];

  // Attempt to walk through Avicenna doorway from Lobby (X: 1.5 -> 4.2, Z: -35.6, Y: 1.4)
  let ax = 1.5;
  const az = -35.6;
  let ay = 1.4;
  for (let i = 0; i < 20; i++) {
    const step = resolvePlayerPosition(ax, az, ax + 0.2, az, ay, lockedColliders);
    ax = step.x;
    ay = step.groundY;
  }
  assert.ok(ax < 2.65, `Expected Avicenna gate collider to block player before X=2.65, stopped at x=${ax}`);

  // Walk through Sadra doorway from Right Corridor EVEN WITH 0 POINTS & GATES ON (X: -16.2, Z: -35.45 -> -39.0, Y: -1.4)
  const sx = -16.2;
  let sz = -35.45;
  let sy = -1.4;
  for (let i = 0; i < 20; i++) {
    const step = resolvePlayerPosition(sx, sz, sx, sz - 0.2, sy, lockedColliders);
    sz = step.z;
    sy = step.groundY;
  }
  assert.ok(sz < -38.0, `Expected Sadra doorway to ALWAYS remain open even at 0 points, stopped at z=${sz}`);
});

test('awardLegendTrophy marks legendAwarded & unlocks fun activities, and one-time completions respect replayAnimations toggle', () => {
  const initial = createDefaultProgress();
  assert.equal(initial.legendAwarded, false);
  assert.equal(canPlayFunActivities(initial), false);
  assert.equal(shouldShowStoryGuide(initial), true);
  assert.equal(shouldPlayAvicennaPortalAnimation(initial), true);

  // Completing the exhibition once hides the story guide & portal animation unless replayAnimations is turned ON
  const completed = markExhibitionCompleted(initial);
  assert.equal(shouldShowStoryGuide(completed), false);
  assert.equal(shouldPlayAvicennaPortalAnimation(completed), false);

  const replaying = toggleReplayAnimations(completed, true);
  assert.equal(shouldShowStoryGuide(replaying), true);
  assert.equal(shouldPlayAvicennaPortalAnimation(replaying), true);

  // Sadra cutscene plays once at 100 points, then stops until replayAnimations is enabled
  const readyForSadra = { ...initial, points: 100 };
  assert.equal(shouldPlaySadraCutscene(readyForSadra), true);

  const won = awardLegendTrophy(readyForSadra);
  assert.equal(won.legendAwarded, true);
  assert.equal(won.sadraCompleted, true);
  assert.equal(canPlayFunActivities(won), true);
  assert.equal(shouldPlaySadraCutscene(won), false);
  assert.equal(shouldPlaySadraCutscene(toggleReplayAnimations(won, true)), true);
});

test('Peerless rank (بی‌همتا) unlocks ONLY after all 50 booths, Legend trophy, 3 foods, 2 sports, and 2 Legend easter eggs', () => {
  let state = createDefaultProgress();
  assert.equal(isPeerlessEligible(state), false);
  assert.equal(state.peerlessAwarded, false);

  // Visit all 50 booths
  for (let i = 1; i <= TOTAL_EXHIBITION_BOOTHS; i++) {
    const res = recordBoothVisit(state, `booth-${i}`);
    state = res.nextState;
    assert.equal(res.newlyAwardedPeerless, false);
  }
  assert.equal(state.viewedBoothIds.length, 50);

  // Earn Legend trophy
  state = awardLegendTrophy(state);
  assert.equal(state.peerlessAwarded, false);

  // Eat all 3 buffet foods
  state = recordFoodEaten(state, 'donut').nextState;
  state = recordFoodEaten(state, 'sandwich').nextState;
  state = recordFoodEaten(state, 'juice').nextState;
  assert.equal(state.peerlessAwarded, false);

  // Play both sports
  state = recordSportPlayed(state, 'football').nextState;
  state = recordSportPlayed(state, 'basketball').nextState;
  assert.equal(state.peerlessAwarded, false);

  // Trigger first easter egg (still 1 left)
  const egg1 = recordEasterEgg(state, 'fireworks');
  state = egg1.nextState;
  assert.equal(egg1.newlyAwardedPeerless, false);
  assert.equal(state.peerlessAwarded, false);

  // Trigger final easter egg -> Peerless awarded!
  const egg2 = recordEasterEgg(state, 'jetpack');
  state = egg2.nextState;
  assert.equal(egg2.newlyAwardedPeerless, true);
  assert.equal(state.peerlessAwarded, true);
  assert.equal(isPeerlessEligible(state), true);
  const summary = getPeerlessProgress(state);
  assert.equal(summary.completedCategories, 5);
});

test('Sadra dialogue never uses "copied from us" wording', () => {
  assert.equal(SADRA_DIALOGUE_BEATS.length, 6);
  for (const beat of SADRA_DIALOGUE_BEATS) {
    assert.equal(beat.text.includes('کپی'), false, `Unexpected 'کپی' in beat ${beat.id}`);
    assert.equal(beat.text.includes('از روی'), false, `Unexpected 'از روی' in beat ${beat.id}`);
    assert.equal(beat.speakerRole.includes('کلون'), false, `Unexpected 'کلون' in role ${beat.id}`);
  }
});

test('computeBriefingLayoutForSeat cleanly supports West head, North side, and South side Sadra chairs without blocking the whiteboard', () => {
  const sampleSeats: SeatPoint[] = [
    {
      id: 101,
      row: 0,
      col: 0,
      side: 'north',
      x: -27.78,
      y: -1.4,
      z: -40.88,
      aisleX: -28.4,
      aisleZ: -40.88,
      yaw: -Math.PI / 2,
      triggersSadraMission: true,
    },
    {
      id: 102,
      row: 1,
      col: 2,
      side: 'north',
      x: -23.25,
      y: -1.4,
      z: -41.58,
      aisleX: -23.25,
      aisleZ: -42.3,
      yaw: Math.PI,
      triggersSadraMission: true,
    },
    {
      id: 103,
      row: 2,
      col: 1,
      side: 'south',
      x: -19.95,
      y: -1.4,
      z: -39.22,
      aisleX: -19.95,
      aisleZ: -38.4,
      yaw: 0,
      triggersSadraMission: true,
    },
  ];

  const wbX = -14.58;
  const wbZ = -40.25;

  for (const seat of sampleSeats) {
    const layout = computeBriefingLayoutForSeat(seat);

    // Camera stays right at the exact chosen chair
    assert.ok(
      Math.hypot(layout.playerCamPos[0] - seat.x, layout.playerCamPos[2] - seat.z) < 0.05,
      `Expected camera at chosen chair ${seat.id}, got ${layout.playerCamPos}`
    );

    // All 5 agents assigned stations (1 standing commander + 4 seated squad members)
    const stationEntries = Object.entries(layout.stationsById);
    assert.equal(stationEntries.length, 5);
    const seatedEntries = stationEntries.filter(([, st]) => st.finalPose === 'seated');
    assert.equal(seatedEntries.length, 4);

    for (const [id, station] of seatedEntries) {
      const [ax, az] = station.waypoints[station.waypoints.length - 1];
      // Never sit on top of the player's chair
      assert.ok(
        Math.hypot(ax - seat.x, az - seat.z) > 0.75,
        `Agent ${id} too close to player seat ${seat.id}`
      );
      // Never block the sightline corridor from player eye to East whiteboard
      const vx = wbX - seat.x;
      const vz = wbZ - seat.z;
      const lenSq = vx * vx + vz * vz;
      const t = Math.max(0, Math.min(1, ((ax - seat.x) * vx + (az - seat.z) * vz) / lenSq));
      const px = seat.x + vx * t;
      const pz = seat.z + vz * t;
      const rayDist = Math.hypot(ax - px, az - pz);
      assert.ok(
        t < 0.06 || t > 0.96 || rayDist > 0.65,
        `Agent ${id} obstructs whiteboard sightline from ${seat.id} (dist=${rayDist.toFixed(2)})`
      );
    }

    // 3D launch console sits on the walnut conference table footprint (X in [-27.2, -17.3], Z in [-41.3, -39.5])
    assert.ok(
      layout.launchConsolePos[0] >= -27.2 && layout.launchConsolePos[0] <= -17.3,
      `consoleX=${layout.launchConsolePos[0]}`
    );
    assert.ok(
      layout.launchConsolePos[2] >= -41.3 && layout.launchConsolePos[2] <= -39.5,
      `consoleZ=${layout.launchConsolePos[2]}`
    );
  }
});

test('Sadra Commander steps clear of open door leaf onto handle side so all squad members pass freely', () => {
  const sampleSeat: SeatPoint = {
    id: 101,
    row: 0,
    col: 0,
    side: 'north',
    x: -27.78,
    y: -1.4,
    z: -40.88,
    aisleX: -28.4,
    aisleZ: -40.88,
    yaw: -Math.PI / 2,
    triggersSadraMission: true,
  };
  const layout = computeBriefingLayoutForSeat(sampleSeat);
  const commander = layout.stationsById.commander;
  assert.ok(commander && commander.switchWaypointIndex !== undefined);

  const [sx, sz] = commander.waypoints[commander.switchWaypointIndex];
  const distToSeg = (px: number, pz: number, ax: number, az: number, bx: number, bz: number) => {
    const vx = bx - ax;
    const vz = bz - az;
    const lenSq = vx * vx + vz * vz;
    const t = lenSq < 1e-6 ? 0 : Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
    return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
  };

  // Must stand well clear of the East-hinged open door leaf (-15.58,-36.85 -> -15.47,-38.09)
  assert.ok(
    distToSeg(sx, sz, -15.58, -36.85, -15.47, -38.09) > 1.5,
    `Commander switch pos (${sx}, ${sz}) is too close to the open door leaf`
  );
  // Must stand clear of the doorway center (-16.20, -37.38)
  assert.ok(
    Math.hypot(sx - -16.2, sz - -37.38) > 1.2,
    `Commander switch pos (${sx}, ${sz}) blocks doorway center`
  );
  // Must NOT block any seated agent walking from inside doorway to their chair
  for (const [id, st] of Object.entries(layout.stationsById)) {
    if (id === 'commander') continue;
    for (let i = 1; i < st.waypoints.length - 1; i++) {
      const [ax, az] = st.waypoints[i];
      const [bx, bz] = st.waypoints[i + 1];
      const d = distToSeg(sx, sz, ax, az, bx, bz);
      assert.ok(
        d >= 0.75,
        `Commander switch pos (${sx}, ${sz}) obstructs ${id} segment (${ax},${az})->(${bx},${bz}), dist=${d.toFixed(2)}`
      );
    }
  }
  // Commander's return path from switch to standing position must stay clear of conference table (X: -28.5..-16.9, Z: -41.5..-39.3)
  for (let i = commander.switchWaypointIndex; i < commander.waypoints.length - 1; i++) {
    const [ax, az] = commander.waypoints[i];
    const [bx, bz] = commander.waypoints[i + 1];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const insideTable = px > -28.5 && px < -16.9 && pz > -41.5 && pz < -39.3;
      assert.equal(insideTable, false, `Commander return path clips table at (${px.toFixed(2)}, ${pz.toFixed(2)})`);
    }
  }
});

function pointToAabbDist(
  px: number,
  pz: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number
): number {
  const dx = Math.max(minX - px, 0, px - maxX);
  const dz = Math.max(minZ - pz, 0, pz - maxZ);
  return Math.hypot(dx, dz);
}

test('Fireworks pedestal has generous open courtyard clearance from walls, colliders, and booths', () => {
  const pos = FIREWORKS_PEDESTAL_POS;
  const name = 'Fireworks pedestal';

  for (const c of CAMPUS_COLLIDERS) {
    if (c.maxY !== undefined && c.maxY < -0.2) continue;
    if (c.minY !== undefined && c.minY > 3.2) continue;
    const d = pointToAabbDist(pos.x, pos.z, c.minX, c.maxX, c.minZ, c.maxZ);
    assert.ok(
      d >= 3.0,
      `${name} (${pos.x}, ${pos.z}) is only ${d.toFixed(2)}m from collider ${c.id}`
    );
  }

  for (const b of STRUCTURAL_BOXES) {
    if (b.maxY < -0.2 || b.minY > 3.2) continue;
    const d = pointToAabbDist(pos.x, pos.z, b.minX, b.maxX, b.minZ, b.maxZ);
    assert.ok(
      d >= 3.0,
      `${name} (${pos.x}, ${pos.z}) is only ${d.toFixed(2)}m from structural box ${b.id}`
    );
  }

  for (const booth of BOYS_EXHIBITION_BOOTHS) {
    const d = Math.hypot(pos.x - booth.x, pos.z - booth.z);
    assert.ok(
      d >= 3.0,
      `${name} (${pos.x}, ${pos.z}) is only ${d.toFixed(2)}m from booth ${booth.project.id}`
    );
  }
});

test('isNightHour and isNightLightingMode restrict fireworks strictly to nighttime', () => {
  assert.equal(isNightLightingMode('morning'), false);
  assert.equal(isNightLightingMode('sunny'), false);
  assert.equal(isNightLightingMode('golden'), false);
  assert.equal(isNightLightingMode('night'), true);

  assert.equal(isNightHour(0.5), true);
  assert.equal(isNightHour(5.29), true);
  assert.equal(isNightHour(5.3), false);
  assert.equal(isNightHour(12.0), false);
  assert.equal(isNightHour(19.59), false);
  assert.equal(isNightHour(19.6), true);
  assert.equal(isNightHour(23.9), true);
});

test('all 50 exhibition booths have unique IDs and re-visiting any booth after spending at buffet awards 0 points', () => {
  const allIds = [
    ...BOYS_EXHIBITION_BOOTHS,
    ...GIRLS_EXHIBITION_BOOTHS,
    ...GIRLS_HS_EXHIBITION_BOOTHS,
  ].map((b) => b.project.id);
  assert.equal(allIds.length, TOTAL_EXHIBITION_BOOTHS);
  assert.equal(new Set(allIds).size, TOTAL_EXHIBITION_BOOTHS);

  let state = createDefaultProgress();
  for (let i = 0; i < 20; i++) {
    state = recordBoothVisit(state, allIds[i]).nextState;
  }
  assert.equal(state.points, 100);
  assert.equal(getSpendablePoints(state), 100);

  // Earn Legend and spend 15 points at buffet
  state = awardLegendTrophy(state);
  const bought = purchaseBuffetItem(state, 15);
  assert.equal(bought.success, true);
  state = bought.nextState;
  assert.equal(getSpendablePoints(state), 85);

  // Re-visiting ANY already viewed booth grants 0 points and leaves spendable balance untouched
  for (let i = 0; i < 20; i++) {
    const dup = recordBoothVisit(state, allIds[i]);
    assert.equal(dup.awardedPoints, 0);
    assert.equal(getSpendablePoints(dup.nextState), 85);
    assert.equal(dup.nextState.points, 100);
  }
});

test('resetStoryForReplay re-enables story guide, Avicenna portal, and rocket launch cutscene while preserving points', () => {
  let state = createDefaultProgress();
  for (let i = 1; i <= 20; i++) {
    state = recordBoothVisit(state, `story-b-${i}`).nextState;
  }
  state = purchaseBuffetItem(state, 10).nextState;
  state = markExhibitionCompleted(state);
  state = awardLegendTrophy(state);

  assert.equal(shouldShowStoryGuide(state), false);
  assert.equal(shouldPlayAvicennaPortalAnimation(state), false);
  assert.equal(shouldPlaySadraCutscene(state), false);

  const reset = resetStoryForReplay(state);
  assert.equal(reset.exhibitionCompleted, false);
  assert.equal(reset.sadraCompleted, false);
  assert.equal(reset.replayAnimations, true);
  assert.equal(shouldShowStoryGuide(reset), true);
  assert.equal(shouldPlayAvicennaPortalAnimation(reset), true);
  assert.equal(shouldPlaySadraCutscene(reset), true);
  // Points, spent balance, and viewed booths are safely preserved for instant testing!
  assert.equal(reset.points, 100);
  assert.equal(reset.spentPoints, 10);
  assert.equal(getSpendablePoints(reset), 90);
  assert.equal(reset.viewedBoothIds.length, 20);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { CAMPUS_COLLIDERS } from './layoutData';
import { resolvePlayerPosition } from './physics';
import {
  AVICENNA_GATE_COLLIDER,
  AVICENNA_UNLOCK_POINTS,
  awardLegendTrophy,
  canAccessViewpoint,
  canEnterAvicenna,
  canTriggerSadraEasterEgg,
  createDefaultProgress,
  getActiveGateColliders,
  getHallLockInfo,
  getRequiredHallForViewpoint,
  POINTS_PER_BOOTH,
  recordBoothVisit,
  SADRA_UNLOCK_POINTS,
  toggleScoreGates,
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

test('awardLegendTrophy marks legendAwarded idempotently', () => {
  const initial = createDefaultProgress();
  assert.equal(initial.legendAwarded, false);
  const won = awardLegendTrophy(initial);
  assert.equal(won.legendAwarded, true);
  assert.equal(awardLegendTrophy(won), won);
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

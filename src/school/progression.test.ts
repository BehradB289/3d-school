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
  canEnterSadra,
  createDefaultProgress,
  getActiveGateColliders,
  getHallLockInfo,
  POINTS_PER_BOOTH,
  recordBoothVisit,
  SADRA_GATE_COLLIDER,
  SADRA_UNLOCK_POINTS,
  toggleScoreGates,
} from './progression';

test('booth visits award 5 points once per unique booth and unlock Avicenna at 50 and Sadra at 100', () => {
  let state = createDefaultProgress();
  assert.equal(POINTS_PER_BOOTH, 5);
  assert.equal(AVICENNA_UNLOCK_POINTS, 50);
  assert.equal(SADRA_UNLOCK_POINTS, 100);
  assert.equal(canEnterAvicenna(state), false);
  assert.equal(canEnterSadra(state), false);
  assert.equal(canAccessViewpoint(state, 'avicenna_inside'), false);
  assert.equal(canAccessViewpoint(state, 'sadra_hall'), false);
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
  assert.equal(canEnterSadra(state), false);

  // Visit booths 11..20 -> hits 100 points and unlocks Sadra exactly once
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
  assert.equal(canEnterSadra(state), true);
  assert.equal(canAccessViewpoint(state, 'sadra_hall'), true);
});

test('toggling score gates off immediately unlocks both halls and clears dynamic gate colliders', () => {
  const locked = createDefaultProgress();
  assert.deepEqual(
    getActiveGateColliders(locked).map((c) => c.id),
    [AVICENNA_GATE_COLLIDER.id, SADRA_GATE_COLLIDER.id]
  );

  const lockInfo = getHallLockInfo(locked, 'sadra');
  assert.equal(lockInfo.requiredPoints, 100);
  assert.equal(lockInfo.remainingPoints, 100);

  const unlocked = toggleScoreGates(locked, false);
  assert.equal(canEnterAvicenna(unlocked), true);
  assert.equal(canEnterSadra(unlocked), true);
  assert.equal(canAccessViewpoint(unlocked, 'avicenna_inside'), true);
  assert.equal(canAccessViewpoint(unlocked, 'sadra_hall'), true);
  assert.deepEqual(getActiveGateColliders(unlocked), []);

  // Re-enabling gates re-locks halls when points < threshold
  const relocked = toggleScoreGates(unlocked, true);
  assert.equal(canEnterAvicenna(relocked), false);
  assert.equal(canEnterSadra(relocked), false);
});

test('dynamic Avicenna & Sadra gate colliders physically block entry when locked and pass cleanly when unlocked', () => {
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

  // Attempt to walk through Sadra doorway from Right Corridor (X: -16.2, Z: -35.45 -> -39.0, Y: -1.4)
  const sx = -16.2;
  let sz = -35.45;
  let sy = -1.4;
  for (let i = 0; i < 20; i++) {
    const step = resolvePlayerPosition(sx, sz, sx, sz - 0.2, sy, lockedColliders);
    sz = step.z;
    sy = step.groundY;
  }
  assert.ok(sz > -36.55, `Expected Sadra gate collider to block player before Z=-36.55, stopped at z=${sz}`);

  // With gates disabled, Sadra entry passes straight through to Z < -38.0
  const unlockedColliders = [
    ...CAMPUS_COLLIDERS,
    ...getActiveGateColliders(toggleScoreGates(createDefaultProgress(), false)),
  ];
  let usz = -35.45;
  let usy = -1.4;
  for (let i = 0; i < 20; i++) {
    const step = resolvePlayerPosition(sx, usz, sx, usz - 0.2, usy, unlockedColliders);
    usz = step.z;
    usy = step.groundY;
  }
  assert.ok(usz < -38.0, `Expected unlocked Sadra doorway to allow entry, stopped at z=${usz}`);
});

test('awardLegendTrophy marks legendAwarded idempotently', () => {
  const initial = createDefaultProgress();
  assert.equal(initial.legendAwarded, false);
  const won = awardLegendTrophy(initial);
  assert.equal(won.legendAwarded, true);
  assert.equal(awardLegendTrophy(won), won);
});

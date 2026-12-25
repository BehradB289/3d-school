import assert from 'node:assert/strict';
import test from 'node:test';
import { BUFFET_ITEMS } from './buffetSystem';
import {
  BASKETBALL_SPOT,
  computeBasketballShotVelocity,
  computeFootballShotVelocity,
  FUTSAL_GOAL,
  FUTSAL_SPOT,
  stepBasketballBall,
  stepFootballBall,
  type BallSimState,
} from './courtyardMiniGames';
import {
  awardLegendTrophy,
  canEnterAvicenna,
  canPlayFunActivities,
  canTriggerSadraEasterEgg,
  createDefaultProgress,
  getSpendablePoints,
  purchaseBuffetItem,
  recordBoothVisit,
  toggleScoreGates,
  unlockFunActivities,
} from './progression';

test('Buffet catalog has 3 edible items, requires Legend trophy to unlock, and spending points never reduces total hall unlock points', () => {
  assert.equal(BUFFET_ITEMS.length, 3);
  let state = createDefaultProgress();
  assert.equal(canPlayFunActivities(state), false);

  // Earn 100 points from 20 booths
  for (let i = 1; i <= 20; i++) {
    state = recordBoothVisit(state, `b-${i}`).nextState;
  }
  assert.equal(state.points, 100);
  assert.equal(getSpendablePoints(state), 100);
  assert.equal(canEnterAvicenna(state), true);
  assert.equal(canTriggerSadraEasterEgg(state), true);

  // Still locked even with funActivitiesUnlocked flag until Legend trophy is earned!
  assert.equal(canPlayFunActivities(unlockFunActivities(state)), false);
  state = awardLegendTrophy(state);
  assert.equal(canPlayFunActivities(state), true);

  // Buy Donut (10), Sandwich (15), Orange Juice (5) -> 30 spent, 70 spendable left, 100 total preserved!
  for (const item of BUFFET_ITEMS) {
    const res = purchaseBuffetItem(state, item.cost);
    assert.equal(res.success, true, `Expected purchase of ${item.id} to succeed`);
    state = res.nextState;
  }
  assert.equal(state.points, 100, 'Total earned points must NEVER decrease when spending at buffet');
  assert.equal(getSpendablePoints(state), 70);
  assert.equal(canEnterAvicenna(state), true);
  assert.equal(canTriggerSadraEasterEgg(state), true);

  // Insufficient spendable balance rejects cleanly
  const fail = purchaseBuffetItem(state, 999);
  assert.equal(fail.success, false);
  assert.equal(getSpendablePoints(fail.nextState), 70);

  // Toggling gates off unlocks fun activities even from fresh progress
  const freeState = toggleScoreGates(createDefaultProgress(), false);
  assert.equal(canPlayFunActivities(freeState), true);
});

test('Solo Football physics detects clean corner goals, goalkeeper saves, and wide misses', () => {
  // 1. Shoot cleanly to right corner while keeper is on the far left -> GOAL!
  const goalVel = computeFootballShotVelocity(0.14, 0.72);
  let ball: BallSimState = {
    x: FUTSAL_SPOT.x,
    y: FUTSAL_SPOT.y,
    z: FUTSAL_SPOT.z,
    ...goalVel,
    elapsed: 0,
    outcome: 'flying',
    touchedRim: false,
  };
  for (let i = 0; i < 120 && ball.outcome === 'flying'; i++) {
    ball = stepFootballBall(ball, 1 / 60, FUTSAL_GOAL.centerX - 1.0);
  }
  assert.equal(ball.outcome, 'score', `Expected clean corner goal, got ${ball.outcome} at (${ball.x.toFixed(2)}, ${ball.y.toFixed(2)}, ${ball.z.toFixed(2)})`);

  // 2. Shoot straight at keeper standing at goal center -> SAVED!
  const centerVel = computeFootballShotVelocity(0, 0.55);
  let savedBall: BallSimState = {
    x: FUTSAL_SPOT.x,
    y: FUTSAL_SPOT.y,
    z: FUTSAL_SPOT.z,
    ...centerVel,
    elapsed: 0,
    outcome: 'flying',
    touchedRim: false,
  };
  for (let i = 0; i < 120 && savedBall.outcome === 'flying'; i++) {
    savedBall = stepFootballBall(savedBall, 1 / 60, FUTSAL_GOAL.centerX);
  }
  assert.equal(savedBall.outcome, 'saved', `Expected goalkeeper save, got ${savedBall.outcome}`);

  // 3. Shoot far wide -> MISS!
  const wideVel = computeFootballShotVelocity(0.34, 0.85);
  let wideBall: BallSimState = {
    x: FUTSAL_SPOT.x,
    y: FUTSAL_SPOT.y,
    z: FUTSAL_SPOT.z,
    ...wideVel,
    elapsed: 0,
    outcome: 'flying',
    touchedRim: false,
  };
  for (let i = 0; i < 120 && wideBall.outcome === 'flying'; i++) {
    wideBall = stepFootballBall(wideBall, 1 / 60, FUTSAL_GOAL.centerX - 1.0);
  }
  assert.equal(wideBall.outcome, 'miss', `Expected wide miss, got ${wideBall.outcome}`);
});

test('Solo Basketball physics swishes sweet-spot shots and misses off-target throws', () => {
  // 1. Center aim + sweet-spot power (0.62) -> SWISH SCORE!
  const swishVel = computeBasketballShotVelocity(0, 0.62);
  let swishBall: BallSimState = {
    x: BASKETBALL_SPOT.x,
    y: BASKETBALL_SPOT.y,
    z: BASKETBALL_SPOT.z,
    ...swishVel,
    elapsed: 0,
    outcome: 'flying',
    touchedRim: false,
  };
  for (let i = 0; i < 180 && swishBall.outcome === 'flying'; i++) {
    swishBall = stepBasketballBall(swishBall, 1 / 60);
  }
  assert.equal(
    swishBall.outcome,
    'score',
    `Expected clean basketball swish, got ${swishBall.outcome} at (${swishBall.x.toFixed(2)}, ${swishBall.y.toFixed(2)}, ${swishBall.z.toFixed(2)})`
  );

  // 2. Hard off-aim throw -> MISS!
  const missVel = computeBasketballShotVelocity(0.95, 0.35);
  let missBall: BallSimState = {
    x: BASKETBALL_SPOT.x,
    y: BASKETBALL_SPOT.y,
    z: BASKETBALL_SPOT.z,
    ...missVel,
    elapsed: 0,
    outcome: 'flying',
    touchedRim: false,
  };
  for (let i = 0; i < 180 && missBall.outcome === 'flying'; i++) {
    missBall = stepBasketballBall(missBall, 1 / 60);
  }
  assert.equal(missBall.outcome, 'miss', `Expected off-target miss, got ${missBall.outcome}`);
});

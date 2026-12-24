import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOTH_DEPTH,
  BOOTH_WIDTH,
  BOYS_EXHIBITION_BOOTHS,
  EXHIBITION_ARCHWAYS,
  EXHIBITION_BOOTHS,
  GIRLS_EXHIBITION_BOOTHS,
  VETREN_2D_URL,
  VETREN_3D_WORLD_URL,
} from './exhibitionProjects';
import {
  computeIranSkyLighting,
  getEffectiveHour,
  getTehranTimeInfo,
} from './iranTimeLighting';
import { PLAYER_EYE_HEIGHT, STRUCTURAL_BOXES, VIEWPOINTS } from './layoutData';
import {
  auditStructuralOverlaps,
  computeBidirectionalDoorStep,
  expDamp,
  getActiveZone,
  getGroundHeight,
  isPointClear,
  resolvePlayerPosition,
  shouldRenderBoysCampus,
  shouldRenderGirlsCampus,
} from './physics';
import {
  evaluateStoryProgress,
  getStoryPathPoints,
  sampleDashedPath,
  STORY_CHAPTERS,
} from './storyline';

test('zero structural buildings, walls, or kiosks interpenetrate each other across both schools', () => {
  const overlaps = auditStructuralOverlaps(STRUCTURAL_BOXES);
  assert.deepEqual(
    overlaps,
    [],
    `Found structural overlaps: ${JSON.stringify(overlaps, null, 2)}`
  );
});

test('all 15 viewpoints spawn within bounds and outside every solid collider', () => {
  assert.equal(VIEWPOINTS.length, 15);
  for (const vp of VIEWPOINTS) {
    const [x, z] = vp.pos;
    assert.equal(
      isPointClear(x, z),
      true,
      `Viewpoint "${vp.id}" at (${x}, ${z}) intersects a collider or is out of bounds`
    );
  }
  const passageVp = VIEWPOINTS.find((v) => v.id === 'girls_passage');
  assert.equal(passageVp?.label, 'ورودی مدرسه دخترانه');
});

test('getActiveZone strictly isolates indoor Lobby/Avicenna from outdoor NW corridor & Girls School', () => {
  // Regression test for invisible ground/buildings behind Boys NW green hedge (Z < -20.55 outdoors!)
  assert.equal(getActiveZone(-18.0, -25.5), 'outside', 'Boys NW back corridor must stay outside');
  assert.equal(getActiveZone(-27.1, -25.85), 'outside', 'Copy-shop connecting passage must stay outside');
  assert.equal(getActiveZone(-43.5, -24.5), 'outside', 'Girls School North stage must stay outside');
  assert.equal(getActiveZone(-43.5, -3.5), 'outside', 'Girls School courtyard must stay outside');
  assert.equal(getActiveZone(-2.0, 11.8), 'outside', 'Boys School courtyard must stay outside');

  // True indoor spaces
  assert.equal(getActiveZone(-1.5, -25.0), 'lobby', 'Main Lobby must classify as lobby');
  assert.equal(getActiveZone(-8.0, -35.0), 'lobby', 'West interior corridor must classify as lobby');
  assert.equal(getActiveZone(6.0, -29.2), 'lobby', 'East interior corridor must classify as lobby');
  assert.equal(getActiveZone(4.6, -35.6), 'avicenna', 'Avicenna Hall rear entry must classify as avicenna');
  assert.equal(getActiveZone(24.0, -35.6), 'avicenna', 'Expanded Avicenna Hall front apron must classify as avicenna');
});

test('main entrance stairs smoothly ascend from courtyard to stage height (1.4m)', () => {
  assert.equal(getGroundHeight(-7.4, -17.2), 0);
  const midLeft = getGroundHeight(-5.85, -17.2);
  assert.ok(midLeft > 0.65 && midLeft < 0.75, `Expected ~0.7m mid-stair, got ${midLeft}`);
  assert.equal(getGroundHeight(-1.5, -17.2), 1.4);

  const midRight = getGroundHeight(2.85, -17.2);
  assert.ok(midRight > 0.65 && midRight < 0.75, `Expected ~0.7m mid-right-stair, got ${midRight}`);
});

test('high school stairs, SE veranda, mosque stairs, and Girls School stairs return exact elevations', () => {
  assert.equal(getGroundHeight(24.2, -17.5), 1.32);
  const hsMid = getGroundHeight(21.6, -17.5);
  assert.ok(hsMid > 0.6 && hsMid < 0.72, `Expected ~0.66m on HS stairs, got ${hsMid}`);

  assert.equal(getGroundHeight(27.0, 15.3), 0.18);
  assert.equal(getGroundHeight(27.0, 16.6), 0.36);
  assert.equal(getGroundHeight(24.5, 20.5), 0.36);

  const mosqueMid = getGroundHeight(-24.3, 18.1);
  assert.ok(mosqueMid > 0.5 && mosqueMid < 0.6, `Expected ~0.55m on Boys mosque stairs, got ${mosqueMid}`);

  const girlsMosqueMid = getGroundHeight(-40.3, 12.3);
  assert.ok(girlsMosqueMid > 0.5 && girlsMosqueMid < 0.6, `Expected ~0.55m on Girls mosque stairs, got ${girlsMosqueMid}`);

  const girlsStairMid = getGroundHeight(-47.8, -24.05);
  assert.ok(girlsStairMid > 0.65 && girlsStairMid < 0.75, `Expected ~0.7m on Girls west stairs, got ${girlsStairMid}`);
  assert.equal(getGroundHeight(-43.5, -24.5), 1.4);
});

test('player walks seamlessly from Boys NW corridor through Copy-Shop passage into Girls School courtyard', () => {
  let x = -23.0;
  let z = -25.85;
  let y = 0;

  for (let i = 0; i < 40; i++) {
    const res = resolvePlayerPosition(x, z, x - 0.25, z, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
    assert.equal(getActiveZone(x, z), 'outside', `Player must stay outside at x=${x}`);
  }
  assert.ok(x < -31.5, `Expected player to pass cleanly through Copy-Shop doorway into Girls Yard, stopped at x=${x}`);
});

test('player smoothly climbs Girls School purple-railed West staircase up to 1.4m main stage', () => {
  let x = -49.6;
  const z = -24.05;
  let y = 0;
  for (let i = 0; i < 22; i++) {
    const res = resolvePlayerPosition(x, z, x + 0.3, z, y);
    x = res.x;
    y = res.groundY;
  }
  assert.ok(x > -45.0, `Expected player on Girls School main stage top, ended at x=${x}`);
  assert.equal(y, 1.4);
});

test('player cannot teleport up sheer vertical stage face from ground level', () => {
  const res = resolvePlayerPosition(-1.5, -13.0, -1.5, -16.5, 0);
  assert.equal(res.groundY, 0);
  assert.ok(res.z > -15.9, `Player should be blocked from jumping straight onto stage, z=${res.z}`);
});

test('player smoothly climbs left main staircase step by step', () => {
  let x = -7.6;
  const z = -17.2;
  let y = 0;
  for (let i = 0; i < 20; i++) {
    const res = resolvePlayerPosition(x, z, x + 0.3, z, y);
    x = res.x;
    y = res.groundY;
  }
  assert.ok(x > -2.5, `Expected player to reach main stage top, ended at x=${x}`);
  assert.equal(y, 1.4);
});

test('player walks seamlessly from exterior main stage into lobby and is strictly blocked from climbing grand stairs', () => {
  let x = -1.5;
  let z = -18.0;
  let y = getGroundHeight(x, z);
  assert.equal(y, 1.4);

  for (let i = 0; i < 95; i++) {
    const res = resolvePlayerPosition(x, z, x, z - 0.25, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }
  assert.ok(z >= -36.75 && z <= -36.5, `Expected player blocked at grand stair base, stopped at z=${z}`);
  assert.equal(y, 1.4, `Expected player to remain on ground floor Y=1.4m, got ${y}`);
});

test('player walks seamlessly from lobby down all 14 stepped tiers of expanded Avicenna Hall to front apron', () => {
  let x = 1.0;
  let z = -35.6;
  let y = getGroundHeight(x, z);
  assert.equal(y, 1.4);

  for (let i = 0; i < 110; i++) {
    const res = resolvePlayerPosition(x, z, x + 0.24, z, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }
  assert.ok(x > 24.8 && x < 25.8, `Expected player at expanded front apron in front of stage, stopped at x=${x}`);
  assert.equal(y, 0.07, `Expected expanded front orchestra apron elevation 0.07m, got ${y}`);

  // Seat banks on North and South sides of center aisle must block walking through chairs
  assert.equal(isPointClear(14.0, -38.4), false, 'North auditorium seat bank must be solid');
  assert.equal(isPointClear(14.0, -32.8), false, 'South auditorium seat bank must be solid');
  assert.equal(isPointClear(14.0, -35.6), true, 'Auditorium center aisle must remain clear');
});

test('interior vitrines, reception desk, and lobby walls block clipping while Avicenna Hall approach stays open', () => {
  assert.equal(isPointClear(-5.4, -25.0), false, 'West glass vitrines should be solid');
  assert.equal(isPointClear(2.4, -22.5), false, 'East reception desk should be solid');
  assert.equal(isPointClear(-1.5, -38.5), false, 'Grand staircase must be blocked');
  assert.equal(isPointClear(-4.5, -39.0), false, 'Left descending stairwell rail should block falling');
  assert.equal(isPointClear(1.5, -39.0), false, 'Right descending stairwell rail should block falling');
  assert.equal(isPointClear(1.6, -35.6), true, 'Space directly in front of Avicenna Hall door must be clear');
});

test('player is blocked by solid building walls, Girls School rockery, kiosks, and ping-pong tables', () => {
  const hitMain = resolvePlayerPosition(10.0, -19.5, 10.0, -21.5, 0);
  assert.ok(hitMain.z >= -20.19, `Player clipped into Main Building: z=${hitMain.z}`);

  const hitRockery = resolvePlayerPosition(-33.0, -19.0, -29.5, -19.0, 0);
  assert.ok(hitRockery.x <= -31.5, `Player clipped into Girls School Rockery: x=${hitRockery.x}`);

  const hitBuffet = resolvePlayerPosition(5.8, 21.0, 5.8, 23.0, 0);
  assert.ok(hitBuffet.z <= 21.79, `Player clipped into Buffet: z=${hitBuffet.z}`);

  const hitPP = resolvePlayerPosition(18.6, 15.8, 18.6, 17.2, 0);
  assert.ok(hitPP.z <= 16.14, `Player clipped into Ping-Pong table: z=${hitPP.z}`);
});

test('center Boys volleyball net is removed so the grand exhibition plaza stays wide open', () => {
  assert.equal(isPointClear(-6.2, 1.5), true, 'Old west volleyball pole position must be clear');
  assert.equal(isPointClear(2.2, 1.5), true, 'Old east volleyball pole position must be clear');
  assert.equal(isPointClear(-3.0, 1.5), true, 'Center Boys plaza archway lane must be wide open');
});

test('arched canopy pavilion sits tightly in the left-stair recess clear of the red futsal track and stairs', () => {
  assert.equal(isPointClear(-8.5, -19.5), false, 'Recessed arched canopy seating pad must be solid');
  assert.equal(isPointClear(-7.5, -17.9), true, 'Red futsal track in front of canopy must stay completely clear');
  assert.equal(isPointClear(-7.5, -17.2), true, 'Left main staircase approach must stay clear');
});

test('character eye height is lowered slightly to 1.52m and Girls entrance walk-out stays completely clear', () => {
  assert.equal(PLAYER_EYE_HEIGHT, 1.52);
  // Wide open concrete apron right outside the Girls School connecting doorway
  assert.equal(isPointClear(-28.5, -25.85), true, 'Girls doorway immediate landing must be open');
  assert.equal(isPointClear(-29.2, -25.85), true, 'Girls doorway approach must have no garden bed blocking it');
  assert.equal(isPointClear(-31.5, -25.85), true, 'Path straight west past NE planter must stay unobstructed');
});

test('all courtyard trees, planters, fences, nets, canopy columns, and aligned Girls sports props are solid', () => {
  // Boys courtyard trees & nets
  assert.equal(isPointClear(7.8, -19.1), false, 'North cypress trunk must block walking');
  assert.equal(isPointClear(30.1, -3.6), false, 'East wall autumn tree must block walking');
  assert.equal(isPointClear(-25.4, -6.2), false, 'West wall autumn tree must block walking');
  assert.equal(isPointClear(-13.8, 22.1), false, 'South wall autumn tree must block walking');
  assert.equal(isPointClear(25.2, 0.0), false, 'East mini-tennis net must block walking');

  // Girls planters, rockery fence, columns & aligned sports layout
  assert.equal(isPointClear(-33.4, -26.7), false, 'Girls NE planter & cypress must block walking');
  assert.equal(isPointClear(-55.6, -26.7), false, 'Girls NW planter & orange tree must block walking');
  assert.equal(isPointClear(-30.9, -19.0), false, 'Girls rockery purple picket fence must block walking');
  assert.equal(isPointClear(-30.58, -8.32), false, 'Girls east canopy column must block walking');
  assert.equal(isPointClear(-61.22, -7.48), false, 'Girls west veranda column must block walking');
  assert.equal(isPointClear(-48.6, -19.2), false, 'Girls forward North basketball hoop must block walking');
  assert.equal(isPointClear(-57.5, -24.6), false, 'Girls North mini futsal goal (X=-57.5) must block walking');
  assert.equal(isPointClear(-57.5, 16.0), false, 'Girls South mini futsal goal (X=-57.5) must block walking');
});

test('expDamp converges smoothly without overshoot', () => {
  let v = 0;
  for (let i = 0; i < 120; i++) {
    v = expDamp(v, 10, 10, 1 / 60);
  }
  assert.ok(v > 9.99 && v <= 10, `Expected convergence near 10, got ${v}`);
});

test('all 50 exhibition projects are placed by school division with zero overlaps and solid row colliders', () => {
  assert.equal(EXHIBITION_BOOTHS.length, 50);
  assert.equal(VETREN_2D_URL, 'https://behradb289.github.io/vetren/');

  const counts = { 'boys-secondary': 0, 'boys-kids': 0, 'girls-secondary': 0, 'girls-kids': 0 };
  for (const b of EXHIBITION_BOOTHS) {
    counts[b.project.schoolDivision]++;
    // Boys divisions must reside in Boys' campus (X > -27); Girls divisions in Girls' campus (X < -28)
    if (b.project.schoolDivision.startsWith('boys')) {
      assert.ok(b.x > -27, `Boys booth ${b.project.id} placed outside Boys yard at x=${b.x}`);
    } else {
      assert.ok(b.x < -28, `Girls booth ${b.project.id} placed outside Girls yard at x=${b.x}`);
    }
    // Booth center must be blocked by its solid exhibition row collider
    assert.equal(
      isPointClear(b.x, b.z),
      false,
      `Booth ${b.project.id} at (${b.x}, ${b.z}) must be solid`
    );

    // Zero overlap with any structural building, wall, or kiosk (respecting horizontal vs vertical booth rotation!)
    const isHorizontal = Math.abs(Math.sin(b.facing)) < 0.5;
    const halfX = (isHorizontal ? BOOTH_WIDTH : BOOTH_DEPTH) / 2;
    const halfZ = (isHorizontal ? BOOTH_DEPTH : BOOTH_WIDTH) / 2;
    const bMinX = b.x - halfX;
    const bMaxX = b.x + halfX;
    const bMinZ = b.z - halfZ;
    const bMaxZ = b.z + halfZ;
    for (const s of STRUCTURAL_BOXES) {
      const ox = Math.min(bMaxX, s.maxX) - Math.max(bMinX, s.minX);
      const oz = Math.min(bMaxZ, s.maxZ) - Math.max(bMinZ, s.minZ);
      assert.ok(
        !(ox > 0.01 && oz > 0.01),
        `Booth ${b.project.id} overlaps structural box ${s.id}`
      );
    }
  }

  assert.deepEqual(counts, {
    'boys-secondary': 13,
    'boys-kids': 16,
    'girls-secondary': 11,
    'girls-kids': 10,
  });

  // Zero pairwise overlap between any two booths (exact rotated half-extents)
  for (let i = 0; i < EXHIBITION_BOOTHS.length; i++) {
    for (let j = i + 1; j < EXHIBITION_BOOTHS.length; j++) {
      const a = EXHIBITION_BOOTHS[i];
      const b = EXHIBITION_BOOTHS[j];
      const aH = Math.abs(Math.sin(a.facing)) < 0.5;
      const bH = Math.abs(Math.sin(b.facing)) < 0.5;
      const sumHalfX = ((aH ? BOOTH_WIDTH : BOOTH_DEPTH) + (bH ? BOOTH_WIDTH : BOOTH_DEPTH)) / 2;
      const sumHalfZ = ((aH ? BOOTH_DEPTH : BOOTH_WIDTH) + (bH ? BOOTH_DEPTH : BOOTH_WIDTH)) / 2;
      const dx = Math.abs(a.x - b.x);
      const dz = Math.abs(a.z - b.z);
      assert.ok(
        !(dx < sumHalfX - 0.01 && dz < sumHalfZ - 0.01),
        `Booths ${a.project.id} and ${b.project.id} overlap!`
      );
    }
  }

  // Central Boys & Girls exhibition promenades must stay completely clear for walking
  assert.equal(isPointClear(-3.0, -5.0), true, 'Boys secondary U-plaza center must be walkable');
  assert.equal(isPointClear(-6.65, 8.4), true, 'Boys kids West gallery aisle must be walkable');
  assert.equal(isPointClear(0.65, 8.4), true, 'Boys kids East gallery aisle must be walkable');
  assert.equal(isPointClear(-42.4, -10.0), true, 'Girls secondary exhibition aisle must be walkable');
  assert.equal(isPointClear(-42.4, 2.5), true, 'Girls kids exhibition aisle must be walkable');
});

test('Girls campus and its 21 booths stay culled in Boys yard and activate near passage or aerial', () => {
  assert.equal(BOYS_EXHIBITION_BOOTHS.length, 29);
  assert.equal(GIRLS_EXHIBITION_BOOTHS.length, 21);
  assert.equal(VETREN_3D_WORLD_URL, 'https://behradb289.github.io/3d-v');

  const boysKidsArch = EXHIBITION_ARCHWAYS.find((a) => a.id === 'boys_kids');
  const boysSecArch = EXHIBITION_ARCHWAYS.find((a) => a.id === 'boys_sec');
  assert.ok(boysKidsArch && boysSecArch, 'Both Boys archways must exist');
  assert.ok(boysKidsArch.z > 13.5, `Expected Boys Kids archway at South plaza entrance, got Z=${boysKidsArch.z}`);
  assert.ok(Math.abs(boysSecArch.z - 1.4) < 0.2, `Expected Boys Secondary archway at Z=1.4, got Z=${boysSecArch.z}`);

  // Girls campus hidden in Boys Yard and indoors
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', -1.5, 7.5), false);
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', 12.0, -5.0), false);
  assert.equal(shouldRenderGirlsCampus('walk', 'lobby', -1.5, -25.0), false);
  assert.equal(shouldRenderGirlsCampus('walk', 'avicenna', 14.0, -35.6), false);

  // Girls campus activates smoothly approaching connecting passage & inside Girls Yard & aerial
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', -23.0, -25.85), true);
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', -43.5, -3.5), true);
  assert.equal(shouldRenderGirlsCampus('aerial', 'outside', -1.5, 7.5), true);

  // Boys campus hidden deep inside Girls Yard and indoors
  assert.equal(shouldRenderBoysCampus('walk', 'outside', -43.5, -3.5), false);
  assert.equal(shouldRenderBoysCampus('walk', 'outside', -28.0, -25.85), true);
  assert.equal(shouldRenderBoysCampus('walk', 'outside', -1.5, 7.5), true);
  assert.equal(shouldRenderBoysCampus('walk', 'lobby', -1.5, -25.0), false);
});

test('bi-directional doors swing away from either side and stay locked while passing through', () => {
  // Approach from +1 side -> opens toward +angle
  let angle = 0;
  let dir = 0;
  for (let i = 0; i < 30; i++) {
    const s = computeBidirectionalDoorStep(angle, dir, true, 1.8, 1, 3.4, 1.38, 1 / 60);
    angle = s.angle;
    dir = s.lockedDir;
  }
  assert.ok(angle > 1.0, `Expected positive swing when approached from +1 side, got ${angle}`);
  assert.equal(dir, 1);

  // Crossing threshold so approachSign flips to -1 while open -> MUST NOT snap!
  const midCross = computeBidirectionalDoorStep(angle, dir, true, 0.4, -1, 3.4, 1.38, 1 / 60);
  assert.equal(midCross.lockedDir, 1, 'Door swing direction must stay locked while passing through');
  assert.ok(midCross.angle > 1.0, 'Door must not snap backward mid-crossing');

  // Walk far away -> closes cleanly and unlocks
  for (let i = 0; i < 90; i++) {
    const s = computeBidirectionalDoorStep(angle, dir, true, 6.0, -1, 3.4, 1.38, 1 / 60);
    angle = s.angle;
    dir = s.lockedDir;
  }
  assert.ok(Math.abs(angle) < 0.05, `Expected door to close, got ${angle}`);
  assert.equal(dir, 0);

  // Now approach from opposite (-1) side -> swings in opposite (-angle) direction!
  for (let i = 0; i < 30; i++) {
    const s = computeBidirectionalDoorStep(angle, dir, true, 1.8, -1, 3.4, 1.38, 1 / 60);
    angle = s.angle;
    dir = s.lockedDir;
  }
  assert.ok(angle < -1.0, `Expected negative swing when approached from -1 side, got ${angle}`);
  assert.equal(dir, -1);
});

test('Iran time-of-day sky solver computes valid Tehran clock, solar arc, and starry night', () => {
  // 2026-06-15 09:00 UTC == 12:30 Asia/Tehran (UTC+3:30)
  const noonUtc = new Date('2026-06-15T09:00:00Z');
  const tehranNoon = getTehranTimeInfo(noonUtc);
  assert.equal(tehranNoon.hour, 12);
  assert.equal(tehranNoon.minute, 30);
  assert.equal(tehranNoon.isNight, false);
  assert.equal(tehranNoon.formattedTime, '۱۲:۳۰');

  const noonSky = computeIranSkyLighting(getEffectiveHour('sunny'), false);
  assert.equal(noonSky.starIntensity, 0, 'Midday sky must have zero stars');
  assert.ok(noonSky.sunIntensity > 1.1, 'Midday sun intensity should be bright');

  const goldenSky = computeIranSkyLighting(getEffectiveHour('golden'), true);
  assert.ok(goldenSky.sunPos[0] < -10, 'Golden hour sun should be low in the West');

  const nightSky = computeIranSkyLighting(getEffectiveHour('night'), false);
  assert.ok(nightSky.starIntensity > 0.85, 'Night sky must display twinkling stars');
  assert.ok(nightSky.nightFactor > 0.9, 'Night factor must approach 1.0');
  assert.ok(nightSky.sunIntensity < 0.5, 'Night moonlight must be softer than midday sun');
});

test('5-chapter storyline dashed floor paths stay completely obstacle-free and advance accurately', () => {
  assert.equal(STORY_CHAPTERS.length, 5);

  const scenarios: Array<{ id: (typeof STORY_CHAPTERS)[number]['id']; px: number; pz: number; zone: 'outside' | 'lobby' | 'avicenna' }> = [
    { id: 'boys_kids_tour', px: -3.0, pz: 17.5, zone: 'outside' },
    { id: 'boys_sec_tour', px: -6.65, pz: 8.4, zone: 'outside' },
    { id: 'girls_school_tour', px: -3.0, pz: -7.2, zone: 'outside' },
    { id: 'enter_avicenna', px: -42.4, pz: -7.5, zone: 'outside' },
    { id: 'enter_avicenna', px: -1.5, pz: -24.0, zone: 'lobby' },
    { id: 'sit_and_portal', px: 4.6, pz: -35.6, zone: 'avicenna' },
  ];

  for (const sc of scenarios) {
    const poly = getStoryPathPoints(sc.id, sc.px, sc.pz, sc.zone);
    const dashes = sampleDashedPath(poly, 1.05, 150);
    assert.ok(dashes.length >= 2, `Expected dashes for ${sc.id}`);
    for (const d of dashes) {
      assert.equal(
        isPointClear(d.x, d.z),
        true,
        `Storyline dash for ${sc.id} at (${d.x.toFixed(2)}, ${d.z.toFixed(2)}) intersects a solid collider!`
      );
    }
  }

  // Clicking a Boys Kids booth advances Chapter 0 -> Chapter 1
  assert.equal(evaluateStoryProgress(0, -3.0, 17.5, 'outside', false, 'boys-kids'), 1);
  // Reaching Boys Secondary plaza advances Chapter 1 -> Chapter 2
  assert.equal(evaluateStoryProgress(1, -3.0, -7.0, 'outside', false), 2);
  // Clicking a Girls booth advances Chapter 2 -> Chapter 3
  assert.equal(evaluateStoryProgress(2, -42.4, -7.5, 'outside', false, 'girls-kids'), 3);
  // Entering Avicenna Hall advances Chapter 3 -> Chapter 4
  assert.equal(evaluateStoryProgress(3, 5.2, -35.6, 'avicenna', false), 4);
  // Sitting on any chair jumps to final chapter
  assert.equal(evaluateStoryProgress(0, 12.0, -35.6, 'avicenna', true), 4);
});


import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOTH_DEPTH,
  BOOTH_WIDTH,
  BOYS_EXHIBITION_BOOTHS,
  EXHIBITION_ARCHWAYS,
  EXHIBITION_BOOTHS,
  GIRLS_EXHIBITION_BOOTHS,
  GIRLS_HS_EXHIBITION_BOOTHS,
  VETREN_2D_URL,
  VETREN_3D_WORLD_URL,
} from './exhibitionProjects';
import {
  computeIranSkyLighting,
  getEffectiveHour,
  getTehranTimeInfo,
} from './iranTimeLighting';
import { CAMPUS_COLLIDERS, PLAYER_EYE_HEIGHT, PLAYER_RADIUS, STRUCTURAL_BOXES, VIEWPOINTS } from './layoutData';
import {
  auditStructuralOverlaps,
  computeBidirectionalDoorStep,
  evaluatePortalVisibility,
  expDamp,
  getActiveZone,
  getGroundHeight,
  isPointClear,
  resolvePlayerPosition,
  shouldRenderBoysCampus,
  shouldRenderGirlsCampus,
  shouldRenderGirlsHighSchool,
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

test('all 20 viewpoints spawn within bounds and outside every solid collider at their spawn elevation', () => {
  assert.equal(VIEWPOINTS.length, 20);
  for (const vp of VIEWPOINTS) {
    const [x, z] = vp.pos;
    const y = vp.spawnY ?? 0;
    assert.equal(
      isPointClear(x, z, PLAYER_RADIUS, CAMPUS_COLLIDERS, y),
      true,
      `Viewpoint "${vp.id}" at (${x}, ${z}, y=${y}) intersects a collider or is out of bounds`
    );
  }
  const passageVp = VIEWPOINTS.find((v) => v.id === 'girls_passage');
  assert.equal(passageVp?.label, 'ورودی مدرسه دخترانه');
  const hsPassageVp = VIEWPOINTS.find((v) => v.id === 'girls_hs_passage');
  assert.ok(hsPassageVp, 'Girls High School passage viewpoint must exist');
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

test('player walks seamlessly from Girls Elementary flush NW gate through NE vestibule, 4 East steps, elevated Y=0.68m L-shaped porch & BOTH alleys into Girls High School', () => {
  // 1. Walk straight West from Girls' Elementary NW gate apron (-62.4, -26.16) through flush-to-North-wall white gate onto Y=0.15m raised turf threshold
  let x = -62.4;
  let z = -26.16;
  let y = getGroundHeight(x, z);
  assert.equal(y, 0.15, 'Gate turf apron should sit flush at Y=0.15m');
  for (let i = 0; i < 22; i++) {
    const res = resolvePlayerPosition(x, z, x - 0.24, z, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
    assert.equal(getActiveZone(x, z, y), 'outside', `Must stay outside through Girls HS gate at x=${x}`);
  }
  assert.ok(x < -67.2, `Expected player inside NE turf vestibule, stopped at x=${x}`);

  // 2. Step South off the Y=0.15m threshold down to lower NE vestibule floor (Y=0) at X=-67.55, Z=-22.75
  x = -67.55;
  z = -26.0;
  y = 0.15;
  for (let i = 0; i < 16; i++) {
    const res = resolvePlayerPosition(x, z, x, z + 0.22, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }
  assert.ok(z > -23.0, `Expected player aligned with 4 East steps, got z=${z}`);
  assert.equal(y, 0, 'Lower NE vestibule floor must be Y=0');

  // 3. Climb the 4 sandwiched East green-turf steps (X: -70.35 -> -71.75) onto the Y=0.68m elevated East door landing!
  for (let i = 0; i < 24; i++) {
    const res = resolvePlayerPosition(x, z, x - 0.22, z, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }
  assert.ok(x < -72.0, `Expected player on elevated East door landing, stopped at x=${x}`);
  assert.equal(y, 0.68, `Expected elevated L-shaped platform height Y=0.68m, got ${y}`);

  // 4. Walk South along continuous Y=0.68m elevated ivy-palm corridor -> turn West onto Grand Main Entrance Porch -> descend 4 South steps to courtyard Y=0!
  for (let i = 0; i < 24; i++) {
    const res = resolvePlayerPosition(x, z, x, z + 0.22, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }
  assert.ok(z > -18.4 && z < -17.1, `Expected player on elevated Grand Entrance porch, got z=${z}`);
  assert.equal(y, 0.68, 'Continuous L-shaped Grand Entrance porch must remain Y=0.68m');
  for (let i = 0; i < 16; i++) {
    const res = resolvePlayerPosition(x, z, x - 0.22, z, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }
  assert.ok(x < -75.0, `Expected player centered in front of Grand Entrance doors, got x=${x}`);
  assert.equal(y, 0.68);
  for (let i = 0; i < 15; i++) {
    const res = resolvePlayerPosition(x, z, x, z + 0.22, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }
  assert.ok(z > -15.7, `Expected player descended 4 South steps into courtyard, got z=${z}`);
  assert.equal(y, 0, 'Courtyard floor after descending South steps must be Y=0');

  // 5. Walk straight West off the Main Entrance Porch (-76.3, -18.32) down the sloped green-turf ramp behind the West palm planter & NW garden corridor!
  let wx = -78.5;
  let wz = -18.32;
  let wy = getGroundHeight(wx, wz);
  assert.equal(wy, 0.68, 'West edge of Main Entrance porch must sit at Y=0.68m');
  for (let i = 0; i < 60; i++) {
    const res = resolvePlayerPosition(wx, wz, wx - 0.28, wz, wy);
    wx = res.x;
    wz = res.z;
    wy = res.groundY;
  }
  assert.ok(wx < -94.0, `Expected player to walk unobstructed all the way down West green-turf corridor behind NW garden, stopped at x=${wx}`);
  assert.equal(wy, 0, 'NW green-turf corridor after ramp must reach courtyard Y=0');

  // 6. Verify BOTH green-turf alleys + West corridor are walkable while planters, mulberry, fountain & directly-opposite futsal goals stay solid!
  assert.equal(isPointClear(-72.45, -20.0), true, 'West elevated ivy-palm turf alley (Photo 5024) must be walkable');
  assert.equal(isPointClear(-67.55, -20.0), true, 'East fountain-chiller turf alley (1.20m wide) must be walkable');
  assert.equal(isPointClear(-80.9, -18.32), true, 'West green-turf walkway corridor behind West palm planter (Photo 5025) must be walkable');
  assert.equal(isPointClear(-80.9, -16.75), false, 'Shifted West 1-palm travertine planter must be solid');
  assert.equal(isPointClear(-70.3, -25.2), false, 'North 1-palm travertine planter must be solid');
  assert.equal(isPointClear(-68.42, -25.15), true, 'Removed NE vestibule mulberry leaves entry walkway completely unobstructed');
  assert.equal(isPointClear(-69.95, -19.15), false, 'East 2-palm travertine planter must be solid');
  assert.equal(isPointClear(-66.0, -23.45), false, 'U-shaped 5-tap travertine drinking fountain & chiller must be solid');
  assert.equal(isPointClear(-91.0, -9.0), false, 'West red futsal goal aligned at Z=-9.0 must be solid');
  assert.equal(isPointClear(-65.5, -9.0), false, 'East red futsal goal opposite at Z=-9.0 must be solid');
  assert.equal(isPointClear(-91.0, -13.2), true, 'Old misaligned West goal position (-91, -13.2) must now be open');
  assert.equal(isPointClear(-77.5, 4.0), false, 'North-South volleyball net must be solid');

  // 7. Climb iconic South-Center black-and-white exterior steel staircase (West -> East) up to 2nd-floor landing Y=3.20m
  let sx = -90.8;
  const sz = 19.3;
  let sy = 0;
  for (let i = 0; i < 36; i++) {
    const res = resolvePlayerPosition(sx, sz, sx + 0.22, sz, sy);
    sx = res.x;
    sy = res.groundY;
  }
  assert.ok(sx > -84.4, `Expected player on Girls HS exterior stair top landing, stopped at x=${sx}`);
  assert.equal(sy, 3.2, `Expected Girls HS 2nd-floor stair landing Y=3.2m, got ${sy}`);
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

test('interior vitrines, reception desk, and ascending grand stairs stay solid while BOTH Left & Right descending stairwells and Avicenna approach stay open', () => {
  assert.equal(isPointClear(-5.4, -25.0, PLAYER_RADIUS, CAMPUS_COLLIDERS, 1.4), false, 'West glass vitrines should be solid');
  assert.equal(isPointClear(2.4, -22.5, PLAYER_RADIUS, CAMPUS_COLLIDERS, 1.4), false, 'East reception desk should be solid');
  assert.equal(isPointClear(-1.5, -38.5, PLAYER_RADIUS, CAMPUS_COLLIDERS, 1.4), false, 'Central ascending grand staircase must stay blocked at Lobby level');
  assert.equal(isPointClear(-4.55, -39.0, PLAYER_RADIUS, CAMPUS_COLLIDERS, 1.4), true, 'Left descending stairwell to Basement Central must be open');
  assert.equal(isPointClear(1.55, -39.0, PLAYER_RADIUS, CAMPUS_COLLIDERS, 1.4), true, 'Right descending stairwell to Basement Central must also be open');
  assert.equal(isPointClear(1.6, -35.6, PLAYER_RADIUS, CAMPUS_COLLIDERS, 1.4), true, 'Space directly in front of Avicenna Hall door must be clear');
});

test('player is blocked by solid building walls, Girls School rockery, kiosks, and ping-pong tables', () => {
  const hitMain = resolvePlayerPosition(10.0, -19.5, 10.0, -21.5, 0);
  assert.ok(hitMain.z >= -20.19, `Player clipped into Main Building: z=${hitMain.z}`);

  const hitRockery = resolvePlayerPosition(-33.0, -19.0, -29.5, -19.0, 0);
  assert.ok(hitRockery.x <= -31.5, `Player clipped into Girls School Rockery: x=${hitRockery.x}`);

  const hitBuffet = resolvePlayerPosition(5.8, 21.0, 5.8, 23.0, 0);
  assert.ok(hitBuffet.z <= 21.79, `Player clipped into Buffet: z=${hitBuffet.z}`);

  // Ping-Pong tables were relocated in front of middle Blue Conex (X=12.55, Z=17.5 & 20.1)
  const hitPP = resolvePlayerPosition(12.55, 15.8, 12.55, 17.2, 0);
  assert.ok(hitPP.z <= 16.32, `Player clipped into Ping-Pong table: z=${hitPP.z}`);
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
  // Boys courtyard trees & nets (shifted cleanly clear of benches!)
  assert.equal(isPointClear(7.8, -19.1), false, 'North cypress trunk must block walking');
  assert.equal(isPointClear(30.25, -4.15), false, 'East wall autumn tree must block walking');
  assert.equal(isPointClear(-25.4, -6.2), false, 'West wall autumn tree must block walking');
  assert.equal(isPointClear(-14.65, 21.65), false, 'South wall autumn tree must block walking');
  assert.equal(isPointClear(25.2, 0.0), false, 'East mini-tennis net must block walking');

  // Solid exterior staircase railings (HS, Main Stage, Mosque & Girls School) prevent clipping through handrails
  assert.equal(isPointClear(22.1, -16.15, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0.6), false, 'HS stair south handrail must be solid');
  assert.equal(isPointClear(-5.8, -15.85, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0.6), false, 'Main left stair south handrail must be solid');
  assert.equal(isPointClear(-11.4, -24.15, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0.2), false, 'Basement exterior stair north curb/rail must be solid');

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
    // Boys divisions -> Boys' campus (X > -27); Girls Kids -> Girls' Elementary (-65 < X < -28); Girls Secondary -> Girls' High School (X < -65)
    if (b.project.schoolDivision.startsWith('boys')) {
      assert.ok(b.x > -27, `Boys booth ${b.project.id} placed outside Boys yard at x=${b.x}`);
    } else if (b.project.schoolDivision === 'girls-kids') {
      assert.ok(b.x < -28 && b.x > -65, `Girls kids booth ${b.project.id} placed outside Girls Elementary at x=${b.x}`);
    } else {
      assert.ok(b.x < -65, `Girls secondary booth ${b.project.id} placed outside Girls High School at x=${b.x}`);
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

  // Central Boys, Girls Elementary & Girls High School exhibition promenades must stay completely clear for walking
  assert.equal(isPointClear(-3.0, -5.0), true, 'Boys secondary U-plaza center must be walkable');
  assert.equal(isPointClear(-6.65, 8.4), true, 'Boys kids West gallery aisle must be walkable');
  assert.equal(isPointClear(0.65, 8.4), true, 'Boys kids East gallery aisle must be walkable');
  assert.equal(isPointClear(-42.4, 2.5), true, 'Girls kids exhibition aisle must be walkable');
  assert.equal(isPointClear(-77.3, -8.4), true, 'Girls High School secondary exhibition central vista must be walkable');
  assert.equal(isPointClear(-77.3, 11.4), true, 'Girls High School South exhibition promenade must be walkable');
});

test('Girls Elementary (10 booths) and Girls High School (11 booths) cull cleanly across all 3 campuses', () => {
  assert.equal(BOYS_EXHIBITION_BOOTHS.length, 29);
  assert.equal(GIRLS_EXHIBITION_BOOTHS.length, 10);
  assert.equal(GIRLS_HS_EXHIBITION_BOOTHS.length, 11);
  assert.equal(VETREN_3D_WORLD_URL, 'https://behradb289.github.io/3d-v');

  const boysKidsArch = EXHIBITION_ARCHWAYS.find((a) => a.id === 'boys_kids');
  const boysSecArch = EXHIBITION_ARCHWAYS.find((a) => a.id === 'boys_sec');
  const girlsSecArch = EXHIBITION_ARCHWAYS.find((a) => a.id === 'girls_sec');
  assert.ok(boysKidsArch && boysSecArch && girlsSecArch, 'All pavilion archways must exist');
  assert.ok(boysKidsArch.z > 13.5, `Expected Boys Kids archway at South plaza entrance, got Z=${boysKidsArch.z}`);
  assert.ok(Math.abs(boysSecArch.z - 1.4) < 0.2, `Expected Boys Secondary archway at Z=1.4, got Z=${boysSecArch.z}`);
  assert.ok(girlsSecArch.xLeft < -65 && girlsSecArch.xRight < -65, 'Girls Secondary archway must sit inside Girls High School');

  // Girls Elementary hidden in Boys Yard, deep inside Girls High School, and indoors
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', -1.5, 7.5), false);
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', 12.0, -5.0), false);
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', -85.0, 0.0), false);
  assert.equal(shouldRenderGirlsCampus('walk', 'lobby', -1.5, -25.0), false);
  assert.equal(shouldRenderGirlsCampus('walk', 'avicenna', 14.0, -35.6), false);

  // Girls Elementary activates smoothly approaching either gate, inside Girls Elem, & aerial
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', -23.0, -25.85), true);
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', -43.5, -3.5), true);
  assert.equal(shouldRenderGirlsCampus('walk', 'outside', -66.0, -25.85), true);
  assert.equal(shouldRenderGirlsCampus('aerial', 'outside', -1.5, 7.5), true);

  // Girls High School hidden in Boys Yard, East Girls Elementary & indoors; activates near NW gate, inside HS & aerial
  assert.equal(shouldRenderGirlsHighSchool('walk', 'outside', -1.5, 7.5), false);
  assert.equal(shouldRenderGirlsHighSchool('walk', 'outside', -43.5, -3.5), false);
  assert.equal(shouldRenderGirlsHighSchool('walk', 'lobby', -1.5, -25.0), false);
  assert.equal(shouldRenderGirlsHighSchool('walk', 'outside', -60.0, -25.85), true);
  assert.equal(shouldRenderGirlsHighSchool('walk', 'outside', -84.0, -8.0), true);
  assert.equal(shouldRenderGirlsHighSchool('aerial', 'outside', -1.5, 7.5), true);

  // Boys campus hidden deep inside Girls Yard and indoors
  assert.equal(shouldRenderBoysCampus('walk', 'outside', -43.5, -3.5), false);
  assert.equal(shouldRenderBoysCampus('walk', 'outside', -84.0, -8.0), false);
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

test('6-chapter storyline dashed floor paths stay completely obstacle-free and advance accurately', () => {
  assert.equal(STORY_CHAPTERS.length, 6);

  const scenarios: Array<{ id: (typeof STORY_CHAPTERS)[number]['id']; px: number; pz: number; zone: 'outside' | 'lobby' | 'avicenna' }> = [
    { id: 'boys_kids_tour', px: -3.0, pz: 17.5, zone: 'outside' },
    { id: 'boys_sec_tour', px: -6.65, pz: 8.4, zone: 'outside' },
    { id: 'girls_school_tour', px: -3.0, pz: -7.2, zone: 'outside' },
    { id: 'girls_hs_tour', px: -42.4, pz: 2.5, zone: 'outside' },
    { id: 'girls_hs_tour', px: -66.5, pz: -25.85, zone: 'outside' },
    { id: 'enter_avicenna', px: -77.3, pz: -8.4, zone: 'outside' },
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
        `Storyline dash for ${sc.id} (from ${sc.px},${sc.pz}) at (${d.x.toFixed(2)}, ${d.z.toFixed(2)}) intersects a solid collider!`
      );
    }
  }

  // Clicking a Boys Kids booth advances Chapter 0 -> Chapter 1
  assert.equal(evaluateStoryProgress(0, -3.0, 17.5, 'outside', false, 'boys-kids'), 1);
  // Reaching Boys Secondary plaza advances Chapter 1 -> Chapter 2
  assert.equal(evaluateStoryProgress(1, -3.0, -7.0, 'outside', false), 2);
  // Clicking a Girls Elementary (girls-kids) booth advances Chapter 2 -> Chapter 3 (girls_hs_tour)
  assert.equal(evaluateStoryProgress(2, -42.4, 2.5, 'outside', false, 'girls-kids'), 3);
  // Clicking a Girls High School (girls-secondary) booth advances Chapter 3 -> Chapter 4 (enter_avicenna)
  assert.equal(evaluateStoryProgress(3, -78.6, -10.5, 'outside', false, 'girls-secondary'), 4);
  // Entering Avicenna Hall advances Chapter 4 -> Chapter 5 (sit_and_portal)
  assert.equal(evaluateStoryProgress(4, 5.2, -35.6, 'avicenna', false), 5);
  // Sitting on any portal chair jumps to final chapter (5)
  assert.equal(evaluateStoryProgress(0, 12.0, -35.6, 'avicenna', true), 5);
});

test('player walks seamlessly down exterior حوزه مرکزی stairs through flush SW glass doors into Basement Central Hall', () => {
  let x = -14.8;
  let z = -25.55;
  let y = 0;

  for (let i = 0; i < 42; i++) {
    const res = resolvePlayerPosition(x, z, x + 0.25, z, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }

  assert.ok(x > -6.5, `Expected player deep inside Basement Central Hall, stopped at x=${x}`);
  assert.equal(y, -1.4, `Expected Basement Central elevation -1.4m, got ${y}`);
  assert.equal(getActiveZone(x, z, y), 'basement');

  // Verify outdoor campuses are culled when inside Basement or Sadra Hall
  assert.equal(shouldRenderBoysCampus('walk', 'basement', x, z), false);
  assert.equal(shouldRenderGirlsCampus('walk', 'basement', x, z), false);
  assert.equal(shouldRenderBoysCampus('walk', 'sadra', -22.6, -40.4), false);
  assert.equal(shouldRenderGirlsCampus('walk', 'sadra', -22.6, -40.4), false);
});

test('BOTH Left and Right Main Lobby descending stairs converge onto checkered mid-landing and descend central flight into Basement', () => {
  for (const startX of [-4.55, 1.55]) {
    let x = startX;
    let z = -36.5;
    let y = 1.4;

    // 1. Descend Side Flight North (Z: -36.5 -> -41.4, Y: 1.4 -> 0.0)
    for (let i = 0; i < 24; i++) {
      const res = resolvePlayerPosition(x, z, x, z - 0.22, y);
      x = res.x;
      z = res.z;
      y = res.groundY;
    }
    assert.ok(z < -40.8, `Side startX=${startX}: expected checkered mid-landing, stopped at z=${z}`);
    assert.equal(y, 0.0, `Side startX=${startX}: expected mid-landing elevation 0.0m, got ${y}`);

    // 2. Walk across full-width checkered mid-landing toward center X = -1.50
    const stepX = startX < -1.5 ? 0.2 : -0.2;
    for (let i = 0; i < 16; i++) {
      const nextX = Math.abs(x - -1.5) < 0.2 ? -1.5 : x + stepX;
      const res = resolvePlayerPosition(x, z, nextX, z, y);
      x = res.x;
      z = res.z;
      y = res.groundY;
    }
    assert.ok(Math.abs(x - -1.5) < 0.25, `Side startX=${startX}: expected aligned with central flight X=-1.5, got x=${x}`);
    assert.equal(y, 0.0);

    // 3. Descend wide central flight South directly under grand stairs into Basement Central Hall (Y: 0.0 -> -1.4)
    for (let i = 0; i < 32; i++) {
      const res = resolvePlayerPosition(x, z, x, z + 0.22, y);
      x = res.x;
      z = res.z;
      y = res.groundY;
    }
    assert.ok(z > -36.2, `Side startX=${startX}: expected inside Basement Central Hall, stopped at z=${z}`);
    assert.equal(y, -1.4, `Side startX=${startX}: expected Basement floor -1.4m, got ${y}`);
    assert.equal(getActiveZone(x, z, y), 'basement');
  }
});

test('Left (East) Corridor has Bank ATM in corridor path while keeping 1.9m walkway clear, and Right (West) Corridor enters Sadra Hall', () => {
  // 1. ATM stands solid INSIDE the South entrance path of the Left Corridor while Left Corridor walkway stays wide open!
  assert.equal(isPointClear(3.24, -34.48, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'ATM inside Left Corridor path must be solid');
  let lx = 0.8;
  let lz = -35.85;
  let ly = -1.4;
  for (let i = 0; i < 42; i++) {
    const res = resolvePlayerPosition(lx, lz, lx + 0.22, lz, ly);
    lx = res.x;
    lz = res.z;
    ly = res.groundY;
  }
  assert.ok(lx > 8.2, `Expected player to walk deep into Left (East) Corridor past ATM, stopped at x=${lx}`);
  assert.equal(ly, -1.4);
  assert.equal(getActiveZone(lx, lz, ly), 'basement');

  // 2. Walk West down Right (Sadra) Corridor (Z = -35.45) to Sadra doorway X = -16.20
  let x = -7.0;
  let z = -35.45;
  let y = -1.4;
  for (let i = 0; i < 42; i++) {
    const res = resolvePlayerPosition(x, z, x - 0.22, z, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }
  assert.ok(x < -15.8 && x > -16.6, `Expected player near Sadra doorway X=-16.2, got x=${x}`);
  assert.equal(y, -1.4);
  assert.equal(getActiveZone(x, z, y), 'basement');

  // 3. Step North through the animated `سالن جلسات صدرا (2P13)` doorway into Sadra Hall
  for (let i = 0; i < 16; i++) {
    const res = resolvePlayerPosition(x, z, x, z - 0.2, y);
    x = res.x;
    z = res.z;
    y = res.groundY;
  }
  assert.ok(z < -38.0, `Expected player inside Sadra Conference Hall, stopped at z=${z}`);
  assert.equal(y, -1.4);
  assert.equal(getActiveZone(x, z, y), 'sadra');

  // 4. Verify relocated Sadra executive conference table is solid while aisles remain wide open
  assert.equal(isPointClear(-22.6, -40.4, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'Sadra conference table must be solid');
  assert.equal(isPointClear(-22.6, -38.35, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), true, 'Sadra South aisle must be clear');
  assert.equal(isPointClear(-22.6, -42.45, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), true, 'Sadra North aisle must be clear');
  assert.equal(isPointClear(-16.1, -38.3, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), true, 'Sadra entry vestibule must be clear');

  // 5. Multi-level isolation: walking in Basement under Main Lobby (X=-4, Z=-26) NEVER snaps up to Y=+1.4!
  const underLobby = resolvePlayerPosition(-5.0, -26.0, -4.0, -26.0, -1.4);
  assert.equal(underLobby.groundY, -1.4, 'Walking under Main Lobby in Basement must stay at Y=-1.4m');
  assert.equal(getActiveZone(underLobby.x, underLobby.z, underLobby.groundY), 'basement');
  // And directly above at Y=+1.4m classifies as Main Lobby!
  assert.equal(getActiveZone(-4.0, -26.0, 1.4), 'lobby');
});

test('portal visibility culling keeps every door visible from adjacent zones and never hides open rooms', () => {
  const closed = {
    mode: 'walk' as const,
    mainDoorAngle: 0,
    avDoorAngle: 0,
    passDoorAngle: 0,
    basementSlideProgress: 0,
    sadraDoorAngle: 0,
  };

  // 1. Stepping far back outdoors in Boys Yard -> Basement sliding doors & Main Entrance doors STAY visible!
  const farBoys = evaluatePortalVisibility({ ...closed, x: -19.5, z: -20.0, y: 0 });
  assert.equal(farBoys.showBasementSlidingPortal, true, 'Basement sliding door must NOT vanish when stepping away');
  assert.equal(farBoys.showMainEntrancePortal, true, 'Main entrance door must NOT vanish when stepping away');
  assert.equal(farBoys.showBasement, false, 'Distant basement interior should still be culled behind closed glass');
  assert.equal(farBoys.showBasementInteriorOccluder, true, 'Frosted interior occluder backs closed culled basement glass');

  // 2. When Basement sliding door is open -> Basement interior MUST stay visible and occluder MUST be off!
  const openBasement = evaluatePortalVisibility({
    ...closed,
    x: -13.5,
    z: -25.55,
    y: -0.4,
    basementSlideProgress: 0.65,
  });
  assert.equal(openBasement.showBasementSlidingPortal, true);
  assert.equal(openBasement.showBasement, true, 'Open basement door must NEVER cull basement interior');
  assert.equal(openBasement.showBasementInteriorOccluder, false, 'Occluder must NEVER show when door is open');

  // 3. Standing deep inside Main Lobby -> Main Entrance doors STAY visible with bright frosted exterior occluder!
  const deepLobby = evaluatePortalVisibility({ ...closed, x: -1.5, z: -34.0, y: 1.4 });
  assert.equal(deepLobby.showMainEntrancePortal, true, 'Main entrance door must stay visible from deep inside lobby');
  assert.equal(deepLobby.showAvicennaDoorPortal, true, 'Avicenna door must stay visible from anywhere inside lobby');
  assert.equal(deepLobby.showMainBuildings, false, 'Exterior buildings culled deep inside lobby');
  assert.equal(deepLobby.showEntranceExteriorOccluder, true, 'Frosted daylight occluder backs closed culled lobby doors');

  // 4. Standing far West inside Sadra Hall -> Sadra door STAYS visible while distant corridor culls!
  const farSadra = evaluatePortalVisibility({ ...closed, x: -29.0, z: -41.5, y: -1.4 });
  assert.equal(farSadra.zone, 'sadra');
  assert.equal(farSadra.showSadraDoorPortal, true, 'Sadra door must stay visible from far West of Sadra Hall');
  assert.equal(farSadra.showBasement, false, 'Far corridor culled behind closed Sadra door');

  // 5. Standing far East inside Avicenna Hall -> Avicenna doors STAY visible!
  const farAvicenna = evaluatePortalVisibility({ ...closed, x: 24.0, z: -35.6, y: 0.07 });
  assert.equal(farAvicenna.zone, 'avicenna');
  assert.equal(farAvicenna.showAvicennaDoorPortal, true, 'Avicenna rear doors must stay visible from stage');
  assert.equal(farAvicenna.showLobby, false, 'Lobby culled when far inside Avicenna Hall');
});

test('all newly solidified furniture, benches, bins, plants, heaters & flags block walking while aisles & stand-up levels stay clear', () => {
  // 1. Main Lobby West Corridor wood bench (solid at Y=+1.4, clear underneath at Y=-1.4!)
  assert.equal(isPointClear(-7.5, -33.9, PLAYER_RADIUS, CAMPUS_COLLIDERS, 1.4), false, 'Lobby West bench must be solid at Y=+1.4');
  assert.equal(isPointClear(-7.5, -34.85, PLAYER_RADIUS, CAMPUS_COLLIDERS, 1.4), true, 'Lobby West bench stand-up aisle must be clear');

  // 2. Basement Central, Left Corridor & Right Corridor solid props
  assert.equal(isPointClear(-10.2, -28.5, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'Basement west plant must be solid');
  assert.equal(isPointClear(2.5, -31.5, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'Basement east plants/bin must be solid');
  assert.equal(isPointClear(9.9, -36.4, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'Left corridor heater must be solid');
  assert.equal(isPointClear(-11.4, -34.4, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'Right corridor south plant must be solid');
  assert.equal(isPointClear(-14.2, -36.5, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'Right corridor north plant must be solid');
  assert.equal(isPointClear(-16.15, -34.48, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'Right corridor waiting chair must be solid');

  // 3. Sadra Hall standing flags
  assert.equal(isPointClear(-30.25, -38.25, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'Sadra SW flag must be solid');
  assert.equal(isPointClear(-30.25, -42.55, PLAYER_RADIUS, CAMPUS_COLLIDERS, -1.4), false, 'Sadra NW flag must be solid');

  // 4. Boys Courtyard benches, bins, HS orange bin & SE WC screen
  assert.equal(isPointClear(3.1, -14.8, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0), false, 'Main front bench must be solid');
  assert.equal(isPointClear(29.8, 2.2, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0), false, 'East courtyard bench must be solid');
  assert.equal(isPointClear(-10.4, 22.25, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0), false, 'South courtyard trash bin must be solid');
  assert.equal(isPointClear(26.05, -17.45, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0), false, 'HS orange recycling bin must be solid');
  assert.equal(isPointClear(25.38, 18.93, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0), false, 'SE WC privacy screen must be solid');

  // 5. Girls Courtyard 4 purple trash bins
  assert.equal(isPointClear(-30.95, -15.55, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0), false, 'Girls rockery purple bin must be solid');
  assert.equal(isPointClear(-61.5, -23.8, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0), false, 'Girls west north bin must be solid');
  assert.equal(isPointClear(-61.5, 12.8, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0), false, 'Girls west south bin must be solid');
  assert.equal(isPointClear(-33.18, 10.68, PLAYER_RADIUS, CAMPUS_COLLIDERS, 0), false, 'Girls fountain purple bin must be solid');

  // 6. Standing up from Basement or Sadra chairs keeps ground elevation strictly at Y=-1.4m (never snaps up to Lobby!)
  assert.equal(getGroundHeight(-8.7, -33.2, -1.4), -1.4, 'Basement chair stand-up aisle must stay at Y=-1.4');
  assert.equal(getGroundHeight(-22.6, -38.35, -1.4), -1.4, 'Sadra Hall chair stand-up aisle must stay at Y=-1.4');
});



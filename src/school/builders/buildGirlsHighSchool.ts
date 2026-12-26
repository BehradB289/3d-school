import * as THREE from 'three';
import {
  buildSeatHitboxMesh,
  createACUnit,
  createContactShadow,
  createFramedBarredWindow,
  createGoalNetGeometry,
} from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';
import type { SeatPoint } from '../types';
import type { SingleSwingDoorRig } from './buildBasementCentral';
import type { AnimatedFlagRef } from './buildMainBuildings';

export interface GirlsHighSchoolResult {
  walkableGround: THREE.Mesh;
  animatedFlags: AnimatedFlagRef[];
  seats: SeatPoint[];
  seatHitboxMesh: THREE.InstancedMesh | null;
  connectingGatePortalGroup: THREE.Group;
  connectingGate: SingleSwingDoorRig;
  connectingGateOccluder: THREE.Mesh;
}

/**
 * Builds the connected Girls' First-Cycle High School (دبیرستان دوره اول دخترانه علوم پزشکی شیراز)
 * directly West of Girls' Elementary School (X: -102.0..-65.0, Z: -33.5..+25.0).
 *
 * Rebuilt 100% faithfully from all 42 site photographs (4984-5025):
 * 1. NE Turf Entry Vestibule (X: -73.2..-65.0, Z: -27.1..-21.0):
 *    - White single-swing connecting gate at NW corner of Girls' Elementary (-64.7, -25.85)
 *      with vertical slats on upper half & 4 horizontal ribs on lower half (no brick header above)
 *    - Rear 2-story Girls'-Elementary-aligned brick facade on North (Z = -27.1) + North travertine palm planter
 *    - East-facing protruding wing wall (X = -73.2) with shallow brick arch, twin silver wrought-iron double doors & 3 turf steps
 *    - Travertine 5-tap drinking fountain facing West under curved terracotta/ochre dome + scalloped white valance,
 *      backed by a pass-through stainless water chiller behind dual white vertical-bar grill gates
 *    - Huge East 2-palm travertine planter (rear palm ivy-wrapped, front palm towering, orange corner bumpers)
 *      + 3 white flagpoles with orange padded sleeves, flanked by BOTH walkable East & West green-turf alleys
 * 2. Protruding 2-Story Cream-Brick North Main Building (X: -102.0..-73.2, Z: -27.1..-19.0):
 *    - Grand arched entrance on East third (X = -76.3) with 4 green-turf steps + orange stair nosings,
 *      twin curved matte-black waterfall/ivy niches, 4-panel ornate wrought-iron glass doors + bright foyer backdrop,
 *      shallow brick arch & cobalt-blue Persian ceramic mosaic tile sign
 *    - West travertine 1-palm planter with orange corner bumpers + 3 curved tubular 2-seater benches (Orange-Blue-Orange)
 *    - NW orange-black striped curb garden (purple barberry, golden thuja, citrus, weeping mulberry, tall deciduous tree)
 *      & recessed NW white-barred security doorway + far-NW white side gate
 * 3. Courtyard Sports Surfaces (Exact aerial layout from Photo 5017):
 *    - West vivid cobalt-blue modular basketball court (X: -101.4..-91.4, Z: -16.85..+18.2) with pink-red/sky-blue keys & 2 hoops
 *    - White plastered-brick West boundary wall (X = -101.4) with 4 orange pilasters & small SW recessed window
 *    - North emerald-green acrylic futsal court (X: -91.4..-65.0, Z: -16.85..-1.2) with West & East red futsal goals
 *    - South-Center terracotta-bordered emerald-green volleyball court (X: -87.4..-67.6, Z: -1.2..+9.2)
 *      with NORTH-SOUTH volleyball net (X = -77.5) & 4m beige concrete strip (with faint blue hopscotch grid) on West
 * 4. East Shared Wall Sequence (X = -65.0, North -> South):
 *    - North twin arched-roof dugout -> East red futsal goal + red-lid bin -> South twin arched-roof dugout
 *    - Long corrugated-roof veranda gallery with 5 red-padded columns & continuous two-tone bench -> SE white double gate
 * 5. South Zone (South-East 2-Story Building + South-Center Black/White Stairs + South-West Treed Brick Wall):
 *    - 2-story SE building (X: -83.0..-65.0, Z: +17.8..+25.0) with orange-padded porch columns, open 6-tap washbasin trough,
 *      barred ground window, AC condenser, horn loudspeakers & 2nd-floor West exit door
 *    - Iconic black-and-white exterior steel staircase (X: -90.4..-83.0) climbing West -> East up to 2nd-floor West door,
 *      white panelled under-stair wall with black framing, black bench, red-lidded bin & corrugated privacy fence behind
 *    - SW cream-brick perimeter wall (Z = +21.0) fronted by orange-black striped curb & lush tree row behind South hoop
 *    - Festive overhead Iranian-flag triangular pennant strings & NW turquoise-roofed neighbor house beyond West wall
 */
export function buildGirlsHighSchool(
  scene: THREE.Scene,
  T: SchoolTextures,
  M: SchoolMaterials
): GirlsHighSchoolResult {
  const group = new THREE.Group();
  group.name = 'girls_first_cycle_high_school';
  const animatedFlags: AnimatedFlagRef[] = [];
  const seats: SeatPoint[] = [];

  // Shared Girls' High School Signature Materials
  const silverMetalMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7df,
    roughness: 0.28,
    metalness: 0.72,
  });
  const roofDeckMat = new THREE.MeshStandardMaterial({
    color: 0xc4c7cc,
    roughness: 0.94,
    metalness: 0.02,
  });
  const blueCourtMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hsBlueCourtTile,
    roughness: 0.62,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const greenCourtMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hsGreenCourt,
    roughness: 0.78,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const terracottaApronMat = new THREE.MeshStandardMaterial({
    color: 0xb64f3b,
    roughness: 0.82,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const pinkKeyMat = new THREE.MeshBasicMaterial({
    color: 0xe9465e,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const skyKeyMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const courtLineMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const faintBlueLineMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const whiteBrickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hsWhiteBrick,
    roughness: 0.84,
    metalness: 0.02,
  });
  const orangePilasterMat = new THREE.MeshStandardMaterial({
    color: 0xe85a2a,
    roughness: 0.68,
    metalness: 0.04,
  });
  const orangePadMat = new THREE.MeshStandardMaterial({
    color: 0xf05223,
    roughness: 0.56,
    metalness: 0.06,
  });
  const crimsonPadMat = new THREE.MeshStandardMaterial({
    color: 0xc83745,
    roughness: 0.6,
    metalness: 0.06,
  });
  const travertineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hsTravertineStone,
    roughness: 0.78,
    metalness: 0.03,
  });
  const orangeBlackCurbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hsOrangeBlackCurb,
    roughness: 0.82,
    metalness: 0.02,
  });
  const glossBlackNicheMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.24,
    metalness: 0.22,
  });
  const charcoalSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.46,
    metalness: 0.55,
  });
  const redFrameMat = new THREE.MeshStandardMaterial({
    color: 0xc82d38,
    roughness: 0.44,
    metalness: 0.26,
  });
  const benchOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.48,
    metalness: 0.2,
  });
  const benchBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.48,
    metalness: 0.2,
  });
  const corrugatedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hsCorrugatedRoof,
    roughness: 0.56,
    metalness: 0.34,
  });
  const translucentCanopyMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.36,
    metalness: 0.08,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const terracottaDomeMat = new THREE.MeshStandardMaterial({
    color: 0xd9843b,
    roughness: 0.42,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const darkTurfMat = new THREE.MeshStandardMaterial({
    color: 0x1f643e,
    roughness: 0.92,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const brownDadoMat = new THREE.MeshStandardMaterial({
    color: 0x76645a,
    roughness: 0.68,
    metalness: 0.04,
  });
  const warmStuccoMat = new THREE.MeshStandardMaterial({
    color: 0xd8cfc2,
    roughness: 0.86,
    metalness: 0.02,
  });
  const makeLeafClusterMat = (hex: number) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      map: T.hsFoliageCluster,
      alphaTest: 0.38,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
  const ivyDarkMat = makeLeafClusterMat(0x286b35);
  const barberryMat = makeLeafClusterMat(0x732941);
  const goldenThujaMat = makeLeafClusterMat(0xbaa633);
  const autumnTreeMat = makeLeafClusterMat(0xd69638);
  const leafDarkMat = makeLeafClusterMat(0x2e6f38);
  const leafMidMat = makeLeafClusterMat(0x478a44);
  const brightCloverMat = makeLeafClusterMat(0x3f9642);
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x594230,
    roughness: 0.95,
    metalness: 0.0,
  });
  const palmTrunkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hsPalmBark,
    roughness: 0.92,
    metalness: 0.0,
  });
  const palmFrondMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hsPalmFrond,
    alphaTest: 0.32,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const weepingCurtainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hsWeepingCanopy,
    alphaTest: 0.34,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const netMeshMat = new THREE.MeshBasicMaterial({
    color: 0x111827,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    metalness: 0.2,
  });
  const foyerBackdropMat = new THREE.MeshBasicMaterial({
    color: 0xe6dfd2,
  });

  // Helper: add a box cleanly
  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    parent: THREE.Object3D = group,
    castShadow = false,
    receiveShadow = true
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  };

  // Helper: build a realistic curved & V-folded feathered date-palm frond geometry
  const createCurvedPalmFrondGeo = (width: number, length: number, archHeight: number, droopAmt: number) => {
    const geo = new THREE.PlaneGeometry(width, length, 2, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i); // -width/2 .. +width/2
      const ly = pos.getY(i); // -length/2 (base) .. +length/2 (tip)
      const t = (ly + length / 2) / length; // 0 at trunk -> 1 at frond tip
      // Parabolic outward sweep + natural graceful gravity droop at outer tip
      const zOut = t * length * 0.94;
      const yArc = Math.sin(t * Math.PI * 0.82) * archHeight - t * t * droopAmt;
      // Realistic V-shaped leaflet fold along central rachis midrib
      const edgeFrac = Math.abs(lx) / (width * 0.5);
      const vFold = -edgeFrac * (0.14 + t * 0.1);
      pos.setXYZ(i, lx, yArc + vFold, zOut);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const palmFrondUpperGeo = createCurvedPalmFrondGeo(1.05, 2.35, 1.35, 0.45);
  const palmFrondMidGeo = createCurvedPalmFrondGeo(1.18, 2.95, 0.92, 0.92);
  const palmFrondLowerGeo = createCurvedPalmFrondGeo(1.12, 2.75, 0.42, 1.32);

  // Helper: organic multi-card leafy shrub tuft (replaces smooth plastic spheres!)
  const addLeafyShrub = (
    x: number,
    baseY: number,
    z: number,
    radius: number,
    mat: THREE.Material,
    parent: THREE.Object3D = group
  ) => {
    const shrub = new THREE.Group();
    shrub.position.set(x, baseY + radius * 0.56, z);
    const cardGeo = new THREE.PlaneGeometry(radius * 2.15, radius * 1.95);
    for (let k = 0; k < 4; k++) {
      const card = new THREE.Mesh(cardGeo, mat);
      card.rotation.y = (k / 4) * Math.PI + (x * 0.7);
      card.rotation.x = ((k % 2) - 0.5) * 0.24;
      shrub.add(card);
    }
    const topCard = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.0, radius * 2.0), mat);
    topCard.rotation.x = -Math.PI / 2 + 0.12;
    topCard.position.y = radius * 0.28;
    shrub.add(topCard);
    parent.add(shrub);
  };

  // Helper: realistic Shiraz Date Palm with diamond-cut bark, 26 feathered curved pinnate fronds & optional organic ivy wrap
  const addDatePalm = (x: number, baseY: number, z: number, height: number, ivyWrapped = false) => {
    const palm = new THREE.Group();
    palm.position.set(x, baseY, z);

    // Tapered diamond-cut palm trunk
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.41, height, 12),
      palmTrunkMat
    );
    trunk.position.y = height / 2;
    trunk.castShadow = true;
    palm.add(trunk);

    // Fibrous swollen palm crown-shaft base just under the fronds
    const crownCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.29, 0.52, 12),
      palmTrunkMat
    );
    crownCollar.position.y = height - 0.16;
    palm.add(crownCollar);

    // Organic climbing English ivy foliage cards wrapping naturally around trunk (Photos 4985, 5023, 5024)
    if (ivyWrapped) {
      const ivyCardGeo = new THREE.PlaneGeometry(0.95, 0.95);
      for (let i = 0; i < 18; i++) {
        const ang = i * 1.15;
        const hPos = 0.35 + (i / 18) * (height * 0.78);
        const card = new THREE.Mesh(ivyCardGeo, ivyDarkMat);
        card.position.set(Math.cos(ang) * 0.42, hPos, Math.sin(ang) * 0.42);
        card.rotation.y = -ang + Math.PI / 2 + (i % 2 === 0 ? 0.22 : -0.22);
        card.rotation.x = (i % 3 - 1) * 0.25;
        palm.add(card);
      }
    }

    // 26 natural phyllotactic arched feathered date-palm fronds in 3 tiers
    const tiers = [
      { count: 7, geo: palmFrondUpperGeo, yOff: 0.14, pitch: -0.28, twist: 0.1 },
      { count: 10, geo: palmFrondMidGeo, yOff: 0.0, pitch: 0.04, twist: 0.35 },
      { count: 9, geo: palmFrondLowerGeo, yOff: -0.14, pitch: 0.24, twist: 0.62 },
    ];
    for (const tier of tiers) {
      for (let i = 0; i < tier.count; i++) {
        const yaw = (i / tier.count) * Math.PI * 2 + tier.twist + (x * 0.3);
        const frond = new THREE.Mesh(tier.geo, palmFrondMat);
        frond.position.set(0, height + tier.yOff, 0);
        frond.rotation.order = 'YXZ';
        frond.rotation.y = yaw;
        frond.rotation.x = tier.pitch + ((i % 3) - 1) * 0.06;
        frond.rotation.z = ((i % 2) - 0.5) * 0.14;
        palm.add(frond);
      }
    }
    group.add(palm);
  };

  // Helper: hooded dark-charcoal/orange-red school trash bin (Photos 4997, 5003, 5008, 5013, 5019)
  const addSchoolTrashBin = (x: number, z: number, rotY = 0) => {
    const bin = new THREE.Group();
    bin.position.set(x, 0, z);
    bin.rotation.y = rotY;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.27, 0.72, 12),
      charcoalSteelMat
    );
    body.position.y = 0.36;
    bin.add(body);
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      orangePadMat
    );
    hood.position.y = 0.72;
    bin.add(hood);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.12), charcoalSteelMat);
    mouth.position.set(0, 0.76, 0.16);
    bin.add(mouth);
    group.add(bin);
  };

  // Helper: natural multi-branch courtyard tree with lush layered alpha-tested leafy foliage cards!
  const addCourtyardTree = (
    x: number,
    baseY: number,
    z: number,
    trunkH: number,
    crownR: number,
    foliageMat: THREE.Material
  ) => {
    const tree = new THREE.Group();
    tree.position.set(x, baseY, z);
    // Tapered woody trunk + 3 natural forked boughs reaching into the leafy crown
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.15, trunkH, 8),
      M.bark
    );
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    tree.add(trunk);
    for (let b = 0; b < 3; b++) {
      const ang = (b / 3) * Math.PI * 2 + x * 0.4;
      const boughLen = crownR * 0.62;
      const bough = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.06, boughLen, 6), M.bark);
      bough.position.set(
        Math.cos(ang) * boughLen * 0.28,
        trunkH + boughLen * 0.28,
        Math.sin(ang) * boughLen * 0.28
      );
      bough.rotation.z = -Math.cos(ang) * 0.52;
      bough.rotation.x = Math.sin(ang) * 0.52;
      tree.add(bough);
    }

    // Lush layered foliage cluster cards arranged organically in 3D (dappled sunlit crown, zero bowling-ball look!)
    const clusterOffsets: Array<[number, number, number, number]> = [
      [0, trunkH + crownR * 0.68, 0, crownR * 1.15],
      [-crownR * 0.52, trunkH + crownR * 0.36, crownR * 0.28, crownR * 0.92],
      [crownR * 0.5, trunkH + crownR * 0.42, -crownR * 0.24, crownR * 0.9],
      [0.14, trunkH + crownR * 1.05, 0.14, crownR * 0.85],
      [-0.22, trunkH + crownR * 0.55, -crownR * 0.48, crownR * 0.86],
      [0.24, trunkH + crownR * 0.32, crownR * 0.48, crownR * 0.84],
    ];
    for (let ci = 0; ci < clusterOffsets.length; ci++) {
      const [ox, oy, oz, cr] = clusterOffsets[ci];
      const subGeo = new THREE.PlaneGeometry(cr * 1.75, cr * 1.65);
      for (let k = 0; k < 3; k++) {
        const card = new THREE.Mesh(subGeo, foliageMat);
        card.position.set(ox, oy, oz);
        card.rotation.y = (k / 3) * Math.PI + ci * 0.55;
        card.rotation.x = ((k % 2) - 0.5) * 0.42;
        tree.add(card);
      }
    }
    group.add(tree);
  };

  // Curved arching weeping-branch ribbon geometry (arches out from crown & drapes downward organically — zero geometric cone/lampshade!)
  const createWeepingRibbonGeo = (width: number, radiusOut: number, dropH: number) => {
    const geo = new THREE.PlaneGeometry(width, 1, 2, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i); // +0.5 = UV top (canvas y=0, crown attach) -> -0.5 = UV bottom (canvas y=256, wispy tips)
      const t = 0.5 - ly; // 0 at crown -> 1 at hanging tip
      const zOut = Math.sin(Math.min(1, t * 1.45) * (Math.PI / 2)) * radiusOut + t * 0.14;
      const yPos = Math.sin(t * Math.PI * 0.65) * 0.24 - Math.pow(t, 1.38) * dropH;
      const cup = -Math.abs(lx) * 0.16;
      pos.setXYZ(i, lx, yPos, zOut + cup);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const weepingRibbonLongGeo = createWeepingRibbonGeo(0.92, 0.92, 1.48);
  const weepingRibbonShortGeo = createWeepingRibbonGeo(0.84, 0.68, 1.12);

  // Helper: graceful weeping mulberry tree matching Photo 5003 (arching cascading wispy branch dome — zero lampshade cone or stick-figure rods!)
  const addWeepingMulberry = (x: number, baseY: number, z: number) => {
    const mul = new THREE.Group();
    mul.position.set(x, baseY, z);
    // Natural slightly curved tapered trunk + short crown fork
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 1.55, 8), M.bark);
    trunk.position.set(0, 0.77, 0);
    trunk.rotation.z = -0.06;
    trunk.castShadow = true;
    mul.add(trunk);

    // Organic crown cap of crossed feathery olive-leaf clusters
    const capMat = makeLeafClusterMat(0x6c873f);
    const capGeo = new THREE.PlaneGeometry(1.18, 1.05);
    for (let k = 0; k < 4; k++) {
      const topCap = new THREE.Mesh(capGeo, capMat);
      topCap.position.set(0.04, 1.72 + (k % 2) * 0.08, 0);
      topCap.rotation.y = (k / 4) * Math.PI + x * 0.3;
      topCap.rotation.x = 0.52;
      mul.add(topCap);
    }

    // 16 layered arching drooping weeping curtains at varied heights & radii for a natural wispy umbrella silhouette
    for (let i = 0; i < 10; i++) {
      const yaw = (i / 10) * Math.PI * 2 + x * 0.5;
      const ribbon = new THREE.Mesh(weepingRibbonLongGeo, weepingCurtainMat);
      ribbon.position.set(0.04, 1.66 + ((i % 3) - 1) * 0.08, 0);
      ribbon.rotation.y = yaw;
      ribbon.scale.set(0.92 + (i % 3) * 0.1, 0.88 + ((i * 7) % 4) * 0.09, 0.92 + (i % 2) * 0.14);
      mul.add(ribbon);
    }
    for (let i = 0; i < 6; i++) {
      const yaw = (i / 6) * Math.PI * 2 + 0.32 + x * 0.2;
      const ribbon = new THREE.Mesh(weepingRibbonShortGeo, weepingCurtainMat);
      ribbon.position.set(0.04, 1.76 + (i % 2) * 0.07, 0);
      ribbon.rotation.y = yaw;
      mul.add(ribbon);
    }

    group.add(mul);
  };

  // Helper: 2-seater curved tubular steel bench (Orange-Blue-Orange row, Photos 4999, 5000, 5003)
  const addTubularBench = (
    x: number,
    z: number,
    rotY: number,
    mat: THREE.Material,
    seatLabel: string
  ) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = rotY;
    // Two contoured seats + backrests
    for (const dx of [-0.4, 0.4]) {
      addBox(0.72, 0.06, 0.42, dx, 0.44, 0.03, mat, bench, true);
      const back = addBox(0.72, 0.36, 0.06, dx, 0.68, -0.17, mat, bench, true);
      back.rotation.x = -0.14;
    }
    // Tubular side armrests & legs
    for (const lx of [-0.77, 0, 0.77]) {
      addBox(0.05, 0.44, 0.44, lx, 0.22, 0, mat, bench, false);
    }
    group.add(bench);
    seats.push({
      id: 700 + seats.length,
      row: 0,
      col: seats.length,
      side: 'south',
      x,
      y: 0,
      z,
      aisleX: x + Math.sin(rotY) * 0.85,
      aisleZ: z + Math.cos(rotY) * 0.85,
      yaw: rotY,
      label: seatLabel,
    });
  };

  // Helper: red-framed futsal goal with crisp white net (Photos 5014, 5015, 5017, 5019, 5020)
  const addRedFutsalGoal = (x: number, z: number, rotY: number) => {
    const goal = new THREE.Group();
    goal.position.set(x, 0, z);
    goal.rotation.y = rotY;
    const gw = 2.6;
    const gh = 1.92;
    const gd = 0.96;
    const r = 0.048;
    // Front posts & crossbar
    const postGeo = new THREE.CylinderGeometry(r, r, gh, 10);
    for (const sx of [-gw / 2, gw / 2]) {
      const post = new THREE.Mesh(postGeo, redFrameMat);
      post.position.set(sx, gh / 2, gd / 2);
      post.castShadow = true;
      goal.add(post);
      // Back diagonal support
      addBox(0.05, 0.05, gd, sx, 0.04, 0, redFrameMat, goal);
      addBox(0.05, 0.05, gd * 0.72, sx, gh, 0.14, redFrameMat, goal);
      const rear = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, gh + 0.12, 8),
        redFrameMat
      );
      rear.position.set(sx, gh / 2, -gd / 2 + 0.1);
      rear.rotation.x = 0.14;
      goal.add(rear);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, gw + r * 2, 10), redFrameMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, gh, gd / 2);
    bar.castShadow = true;
    goal.add(bar);
    // White net mesh
    const netGeo = createGoalNetGeometry(gw, gh, gd * 0.52, gd);
    const net = new THREE.Mesh(netGeo, M.netWhite);
    net.position.set(0, 0, gd / 2);
    goal.add(net);
    group.add(goal);
  };

  // Helper: orange-padded steel basketball hoop (Photos 5001, 5004, 5006, 5007, 5008, 5009, 5011)
  const addBasketballHoop = (x: number, z: number, facingSouth: boolean) => {
    const hoop = new THREE.Group();
    hoop.position.set(x, 0, z);
    hoop.rotation.y = facingSouth ? 0 : Math.PI;
    // Orange padded lower cylindrical column
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.12, 2.05, 14), orangePadMat);
    pad.position.y = 1.025;
    pad.castShadow = true;
    hoop.add(pad);
    // Upper black steel mast + angled cantilever arm
    addBox(0.12, 1.55, 0.12, 0, 2.75, 0, charcoalSteelMat, hoop, true);
    addBox(0.1, 0.12, 0.92, 0, 3.35, 0.44, charcoalSteelMat, hoop, true);
    const brace = addBox(0.08, 0.08, 0.85, 0, 2.98, 0.36, charcoalSteelMat, hoop);
    brace.rotation.x = -0.68;
    // Crisp white rectangular backboard with black outer frame & shooter's inner square
    addBox(1.82, 1.12, 0.06, 0, 3.42, 0.88, charcoalSteelMat, hoop, true);
    addBox(1.72, 1.02, 0.07, 0, 3.42, 0.885, whiteTrimMat, hoop, false);
    // Inner black shooter's box (4 thin bars)
    addBox(0.56, 0.04, 0.08, 0, 3.48, 0.89, charcoalSteelMat, hoop);
    addBox(0.56, 0.04, 0.08, 0, 3.06, 0.89, charcoalSteelMat, hoop);
    addBox(0.04, 0.42, 0.08, -0.26, 3.27, 0.89, charcoalSteelMat, hoop);
    addBox(0.04, 0.42, 0.08, 0.26, 3.27, 0.89, charcoalSteelMat, hoop);
    // Red steel rim + white hanging cord net
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 20), redFrameMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 3.02, 1.15);
    hoop.add(rim);
    const netCone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.14, 0.42, 12, 4, true),
      M.netWhite
    );
    netCone.position.set(0, 2.81, 1.15);
    hoop.add(netCone);
    group.add(hoop);
  };

  // =========================================================================
  // 1. COURTYARD BASE GROUND, NE TURF VESTIBULE & ALL 3 SPORTS COURTS (Photo 5017)
  // =========================================================================
  // Master walkable concrete apron covering entire courtyard + NE vestibule
  const walkableGround = new THREE.Mesh(
    new THREE.PlaneGeometry(37.6, 52.6),
    M.concrete
  );
  walkableGround.rotation.x = -Math.PI / 2;
  walkableGround.position.set(-83.4, 0, -2.8);
  walkableGround.receiveShadow = true;
  walkableGround.name = 'girls_hs_ground';
  group.add(walkableGround);

  // Dark-green artificial turf floor carpeting the NE Entry Vestibule + East & West Palm Alleys + Entrance Apron
  const vestibuleTurf = new THREE.Mesh(new THREE.PlaneGeometry(8.3, 10.6), darkTurfMat);
  vestibuleTurf.rotation.x = -Math.PI / 2;
  vestibuleTurf.position.set(-69.1, 0.008, -21.85);
  vestibuleTurf.receiveShadow = true;
  group.add(vestibuleTurf);

  // Turf strip carpeting the entire NW building-side corridor & planter apron (Z: -19.0..-15.85)
  const northTurfMargin = new THREE.Mesh(new THREE.PlaneGeometry(28.2, 3.15), darkTurfMat);
  northTurfMargin.rotation.x = -Math.PI / 2;
  northTurfMargin.position.set(-87.3, 0.008, -17.425);
  northTurfMargin.receiveShadow = true;
  group.add(northTurfMargin);

  // 1A. WEST VIVID COBALT-BLUE MODULAR BASKETBALL COURT (X: -101.4..-91.4, Z: -15.85..+18.2)
  const blueCourtW = 10.0;
  const blueCourtL = 34.05;
  const blueCourtX = -96.4;
  const blueCourtZ = 1.175;
  const blueCourt = new THREE.Mesh(
    new THREE.PlaneGeometry(blueCourtW, blueCourtL),
    blueCourtMat
  );
  blueCourt.rotation.x = -Math.PI / 2;
  blueCourt.position.set(blueCourtX, 0.012, blueCourtZ);
  blueCourt.receiveShadow = true;
  group.add(blueCourt);

  // White court perimeter & center line on Blue Court
  const addLine = (w: number, l: number, x: number, z: number, mat: THREE.Material = courtLineMat, y = 0.018) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    group.add(m);
  };
  addLine(0.11, blueCourtL - 0.8, -100.9, blueCourtZ);
  addLine(0.11, blueCourtL - 0.8, -91.85, blueCourtZ);
  addLine(blueCourtW - 0.9, 0.11, blueCourtX, -15.35);
  addLine(blueCourtW - 0.9, 0.11, blueCourtX, 17.7);
  addLine(blueCourtW - 0.9, 0.1, blueCourtX, blueCourtZ);

  // Iconic Pink-Red & Sky-Blue Modular Key Lanes at North & South Hoops (Photos 5004, 5006, 5007, 5009, 5011, 5017)
  for (const [keyEndZ, dir] of [
    [-15.35, 1],
    [17.7, -1],
  ] as Array<[number, number]>) {
    const keyLen = 5.4;
    const keyW = 4.2;
    const midZ = keyEndZ + dir * (keyLen / 2);
    // Two bold pink-red longitudinal key borders
    addLine(0.36, keyLen, -96.2 - keyW / 2, midZ, pinkKeyMat, 0.016);
    addLine(0.36, keyLen, -96.2 + keyW / 2, midZ, pinkKeyMat, 0.016);
    // Sky-blue free-throw transverse stripe
    addLine(keyW - 0.3, 0.42, -96.2, keyEndZ + dir * (keyLen - 0.24), skyKeyMat, 0.016);
    // Alternating sky-blue & pink-red baseline tick squares (Photo 5004, 5007)
    addLine(0.45, 0.32, -97.3, keyEndZ + dir * 0.26, pinkKeyMat, 0.016);
    addLine(0.45, 0.32, -96.8, keyEndZ + dir * 0.26, skyKeyMat, 0.016);
    addLine(0.45, 0.32, -95.6, keyEndZ + dir * 0.26, skyKeyMat, 0.016);
    addLine(0.45, 0.32, -95.1, keyEndZ + dir * 0.26, pinkKeyMat, 0.016);
  }

  // Two Basketball Hoops (North facing South, South facing North)
  addBasketballHoop(-96.2, -15.35, true);
  addBasketballHoop(-96.2, 17.65, false);

  // 1B. NORTH EMERALD-GREEN ACRYLIC FUTSAL COURT (X: -91.4..-65.0, Z: -15.85..-1.2)
  const greenFutsal = new THREE.Mesh(new THREE.PlaneGeometry(26.4, 14.65), greenCourtMat);
  greenFutsal.rotation.x = -Math.PI / 2;
  greenFutsal.position.set(-78.2, 0.012, -8.525);
  greenFutsal.receiveShadow = true;
  group.add(greenFutsal);

  // Futsal Court White Markings (Symmetric around exact goal center axis Z = -9.0!)
  addLine(24.6, 0.09, -78.2, -15.5);
  addLine(24.6, 0.09, -78.2, -2.5);
  addLine(0.09, 13.0, -90.5, -9.0);
  addLine(0.09, 13.0, -65.9, -9.0);
  addLine(0.09, 13.0, -78.2, -9.0);
  const futsalCenterRing = new THREE.Mesh(
    new THREE.RingGeometry(2.15, 2.25, 32),
    courtLineMat
  );
  futsalCenterRing.rotation.x = -Math.PI / 2;
  futsalCenterRing.position.set(-78.2, 0.018, -9.0);
  group.add(futsalCenterRing);

  // East & West semicircular penalty arcs aligned symmetrically at Z = -9.0!
  const eastArc = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.3, 28, 1, Math.PI / 2, Math.PI),
    courtLineMat
  );
  eastArc.rotation.x = -Math.PI / 2;
  eastArc.position.set(-65.9, 0.018, -9.0);
  group.add(eastArc);

  const westArc = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.3, 28, 1, -Math.PI / 2, Math.PI),
    courtLineMat
  );
  westArc.rotation.x = -Math.PI / 2;
  westArc.position.set(-90.5, 0.018, -9.0);
  group.add(westArc);

  // West & East Red Futsal Goals directly opposite each other on Z = -9.0!
  addRedFutsalGoal(-91.0, -9.0, Math.PI / 2); // West edge on Blue/Green seam, facing East
  addRedFutsalGoal(-65.5, -9.0, -Math.PI / 2); // Against East dividing wall between dugouts, facing West

  // 1C. SOUTH-CENTER TERRACOTTA-BORDERED EMERALD VOLLEYBALL COURT (X: -87.4..-67.6, Z: -1.2..+9.2)
  const vbTerracotta = new THREE.Mesh(
    new THREE.PlaneGeometry(19.8, 10.4),
    terracottaApronMat
  );
  vbTerracotta.rotation.x = -Math.PI / 2;
  vbTerracotta.position.set(-77.5, 0.013, 4.0);
  vbTerracotta.receiveShadow = true;
  group.add(vbTerracotta);

  const vbGreen = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 8.0), greenCourtMat);
  vbGreen.rotation.x = -Math.PI / 2;
  vbGreen.position.set(-77.5, 0.016, 4.0);
  vbGreen.receiveShadow = true;
  group.add(vbGreen);

  // Crisp White Volleyball Court Lines (East-West play across the NORTH-SOUTH net at X = -77.5!)
  addLine(17.2, 0.08, -77.5, 0.1, courtLineMat, 0.02);
  addLine(17.2, 0.08, -77.5, 7.9, courtLineMat, 0.02);
  addLine(0.08, 7.8, -86.1, 4.0, courtLineMat, 0.02);
  addLine(0.08, 7.8, -68.9, 4.0, courtLineMat, 0.02);
  addLine(0.08, 7.8, -77.5, 4.0, courtLineMat, 0.02); // Center line under net
  addLine(0.07, 7.8, -80.5, 4.0, courtLineMat, 0.02); // West 3m attack line
  addLine(0.07, 7.8, -74.5, 4.0, courtLineMat, 0.02); // East 3m attack line

  // NORTH-SOUTH Volleyball Net with Orange-Padded Poles (Photos 5010, 5014, 5015, 5017, 5020)
  for (const poleZ of [-0.35, 8.35]) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 1.85, 10), orangePadMat);
    pad.position.set(-77.5, 0.925, poleZ);
    pad.castShadow = true;
    group.add(pad);
    const upperPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.72, 10),
      whiteTrimMat
    );
    upperPole.position.set(-77.5, 2.2, poleZ);
    group.add(upperPole);
  }
  const vbNetLen = 8.6;
  const vbNetMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(vbNetLen, 0.92, 24, 5),
    netMeshMat
  );
  vbNetMesh.rotation.y = Math.PI / 2;
  vbNetMesh.position.set(-77.5, 1.92, 4.0);
  group.add(vbNetMesh);
  addBox(0.04, 0.075, vbNetLen, -77.5, 2.38, 4.0, whiteTrimMat); // Crisp white top net tape
  addBox(0.03, 0.05, vbNetLen, -77.5, 1.46, 4.0, whiteTrimMat); // Crisp white bottom tape

  // Faint sky-blue painted game/hopscotch grid on the 4m concrete strip between Blue & Volleyball courts (Photos 5008, 5015, 5017)
  for (let gx = -90.6; gx <= -88.2; gx += 1.2) {
    addLine(0.06, 7.2, gx, 4.0, faintBlueLineMat, 0.016);
  }
  for (let gz = 0.4; gz <= 7.6; gz += 1.8) {
    addLine(2.4, 0.06, -89.4, gz, faintBlueLineMat, 0.016);
  }

  // =========================================================================
  // 2. REAR NORTH WING & PROTRUDING 2-STORY NORTH MAIN BUILDING (Photos 4984-5004, 5014-5017, 5022-5025)
  // =========================================================================
  // 2A. Rear North 2-Story Wing aligned seamlessly with Girls' Elementary (X: -102.0..-65.0, Z: -33.5..-27.1)
  addBox(37.0, 8.6, 6.4, -83.5, 4.3, -30.3, M.brick, group, true, true);
  addBox(37.2, 0.52, 6.7, -83.5, 8.6, -30.3, M.brick, group, false, true);
  addBox(36.8, 0.14, 6.2, -83.5, 8.85, -30.3, roofDeckMat);

  // Barred windows & AC units on the exposed NE vestibule North wall (X: -73.2..-65.0, Z = -27.1, Photos 4987, 4992, 5024)
  for (const wx of [-71.2, -67.8]) {
    const win1 = createFramedBarredWindow(2.15, 1.35, M);
    win1.position.set(wx, 2.05, -27.06);
    group.add(win1);
    const win2 = createFramedBarredWindow(2.15, 1.35, M);
    win2.position.set(wx, 5.55, -27.06);
    group.add(win2);
  }
  const neAc1 = createACUnit(M);
  neAc1.position.set(-72.4, 2.75, -26.82);
  group.add(neAc1);
  const neAc2 = createACUnit(M);
  neAc2.position.set(-72.55, 0.45, -26.78);
  group.add(neAc2);

  // 2B. Protruding 2-Story Cream-Brick Main Building (X: -102.0..-73.2, Z: -27.1..-19.0)
  //     Cleanly carved around the Main Entrance doorway bay (X: -78.28..-74.32, Y: 0.68..3.66, Z: -20.6..-19.0)
  //     so the real 3D sunlit interior foyer & marble staircase show through the open right-center door leaf!
  addBox(23.72, 8.6, 8.1, -90.14, 4.3, -23.05, M.brick, group, true, true); // West wing (X: -102.0..-78.28)
  addBox(1.12, 8.6, 8.1, -73.76, 4.3, -23.05, M.brick, group, true, true); // East bay pier (X: -74.32..-73.2)
  addBox(3.96, 8.6, 6.5, -76.3, 4.3, -23.85, M.brick, group, true, true); // Rear core behind foyer (Z: -27.1..-20.6)
  addBox(3.96, 4.94, 1.6, -76.3, 6.13, -19.8, M.brick, group, true, true); // Upper facade wall above foyer (Y: 3.66..8.6)
  addBox(3.96, 0.68, 1.6, -76.3, 0.34, -19.8, M.brick, group, false, true); // Plinth below foyer (Y: 0..0.68)
  // Signature overhanging cream-brick parapet roof cornice (Photos 5003, 5004, 5015, 5017)
  addBox(29.2, 0.95, 8.65, -87.6, 8.32, -22.85, M.brick, group, true, true);
  addBox(29.3, 0.16, 8.75, -87.6, 8.84, -22.85, charcoalSteelMat);
  addBox(28.6, 0.14, 7.9, -87.6, 8.8, -23.05, roofDeckMat);

  // Vertical brick pilasters rhythmically articulating the South facade (Z = -18.92)
  for (const px of [-101.2, -96.5, -91.8, -87.1, -82.4, -73.4]) {
    addBox(0.36, 7.8, 0.2, px, 3.9, -18.96, M.brick);
  }

  // 2nd-floor horizontally barred classroom windows across North Main Building (skipping Grand Entrance mosaic sign bay!)
  const upperWinXs = [-99.4, -97.6, -94.6, -92.8, -90.0, -88.2, -85.2, -83.4, -80.4];
  for (const wx of upperWinXs) {
    const w = createFramedBarredWindow(1.55, 1.28, M);
    w.position.set(wx, 5.75, -18.95);
    group.add(w);
  }
  // Ground-floor barred windows West of Main Entrance
  for (const wx of [-98.8, -93.4, -90.2, -88.2, -85.2, -83.4]) {
    const w = createFramedBarredWindow(1.62, 1.38, M);
    w.position.set(wx, 1.95, -18.95);
    group.add(w);
  }
  // Recessed NW ground doorway with white barred security door (Photo 5004)
  addBox(1.85, 2.55, 0.25, -95.2, 1.28, -19.0, charcoalSteelMat);
  const nwSecDoor = createFramedBarredWindow(1.5, 2.3, M);
  nwSecDoor.position.set(-95.2, 1.22, -18.9);
  group.add(nwSecDoor);
  // Far-NW white metal side-passage door meeting white West wall (Photos 5004, 5006)
  addBox(1.15, 2.25, 0.12, -100.8, 1.12, -18.96, whiteTrimMat);
  // Wall-mounted AC units & black floodlight on South facade (Photo 5003)
  for (const acX of [-91.2, -87.4]) {
    const ac = createACUnit(M);
    ac.position.set(acX, 2.45, -18.72);
    group.add(ac);
  }
  addBox(0.32, 0.22, 0.14, -90.5, 4.65, -18.88, charcoalSteelMat);

  // =========================================================================
  // 3. GRAND ARCHED MAIN ENTRANCE & CONTINUOUS L-SHAPED ELEVATED GREEN-TURF PLATFORM
  //    (Exact match to Photos 4985, 4991, 4992, 5022, 5023, 5024, 5025!)
  // =========================================================================
  const entX = -76.3;
  const platY = 0.68;

  // 3A. Wide Deep Elevated Green-Turf Main Entrance Porch (X: -79.4..-71.75, Z: -19.0..-17.05, Y = 0.68m — Photo 5022, 5025)
  addBox(7.65, platY - 0.03, 1.95, -75.575, (platY - 0.03) / 2, -18.025, travertineMat, group, false, true);
  addBox(7.68, 0.04, 1.98, -75.575, platY - 0.01, -18.025, darkTurfMat, group, false, true);
  // Vivid orange-red rubber safety edge strip along top porch lip (Photo 5022)
  addBox(7.52, 0.06, 0.1, -75.64, platY - 0.005, -17.0, orangePadMat);

  // 4 wide plush green-turf steps descending South from porch into green futsal courtyard (Z: -17.05..-15.85)
  for (let s = 0; s < 4; s++) {
    const stepH = platY / 4;
    const stepTop = (s + 1) * stepH;
    const depth = 1.2 - s * 0.3;
    const stepZ = -17.05 + depth / 2;
    addBox(7.4, stepH - 0.025, depth, -75.7, stepTop - stepH / 2 - 0.01, stepZ, travertineMat, group, false, true);
    addBox(7.42, 0.03, depth + 0.02, -75.7, stepTop - 0.015, stepZ, darkTurfMat, group, false, true);
  }

  // 3B. Continuous Elevated Green-Turf East Door Landing & Ivy-Palm Corridor (X: -73.2..-71.75, Z: -26.15..-19.0, Y = 0.68m — Photos 4991, 4992, 5023, 5024!)
  addBox(1.45, platY - 0.03, 7.15, -72.475, (platY - 0.03) / 2, -22.575, travertineMat, group, false, true);
  addBox(1.48, 0.04, 7.18, -72.475, platY - 0.01, -22.575, darkTurfMat, group, false, true);

  // 3C. Real 3D Sunlit Interior Foyer Recess behind Open Main Entrance Leaf (Photos 5022, 5025!)
  const foyerGroup = new THREE.Group();
  foyerGroup.position.set(entX, platY, -19.0);
  // Bright cream tiled foyer floor, side walls & warm sunlit back wall recessed 1.5m into facade
  addBox(3.9, 0.06, 1.6, 0, 0.02, -0.78, foyerBackdropMat, foyerGroup);
  addBox(3.9, 2.85, 0.08, 0, 1.44, -1.52, new THREE.MeshBasicMaterial({ color: 0xf1ece1 }), foyerGroup);
  addBox(0.08, 2.85, 1.6, -1.92, 1.44, -0.78, foyerBackdropMat, foyerGroup);
  addBox(0.08, 2.85, 1.6, 1.92, 1.44, -0.78, foyerBackdropMat, foyerGroup);
  // Hint of rising central marble indoor staircase & white hallway radiator visible through open door (Photos 5022, 5025!)
  for (let st = 0; st < 7; st++) {
    addBox(1.55, 0.16, 0.24, -0.1, 0.12 + st * 0.16, -0.72 - st * 0.11, new THREE.MeshBasicMaterial({ color: 0xd8cfc2 }), foyerGroup);
  }
  addBox(0.65, 0.45, 0.1, -1.35, 0.48, -1.02, whiteTrimMat, foyerGroup); // Hallway radiator
  group.add(foyerGroup);

  // 3D. Wide 4-Leaf Silver Wrought-Iron Scrollwork Glass Main Entrance Doors (Cleanly CLOSED!)
  const doorTexMat = new THREE.MeshStandardMaterial({
    map: T.hsOrnateIronDoor,
    roughness: 0.36,
    metalness: 0.44,
    side: THREE.DoubleSide,
  });
  // Symmetric closed Left & Right double leaves (X: entX-1.92 .. entX+1.92)
  const leftDoubleDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.52), doorTexMat);
  leftDoubleDoor.position.set(entX - 0.96, platY + 1.28, -18.92);
  group.add(leftDoubleDoor);
  const rightDoubleDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.52), doorTexMat);
  rightDoubleDoor.position.set(entX + 0.96, platY + 1.28, -18.92);
  group.add(rightDoubleDoor);
  addBox(0.08, 2.54, 0.14, entX, platY + 1.28, -18.92, whiteTrimMat); // Crisp vertical center meeting stile

  // Crisp silver-white steel door surround + wide rectangular glazed/LED transom header box above doors (Photos 5022, 5025)
  addBox(4.12, 0.14, 0.18, entX, platY + 2.98, -18.92, whiteTrimMat);
  addBox(4.06, 0.1, 0.16, entX, platY + 2.54, -18.92, whiteTrimMat);
  addBox(3.45, 0.38, 0.12, entX, platY + 2.76, -18.93, M.windowGlass);
  addBox(0.14, 3.02, 0.18, entX - 1.98, platY + 1.51, -18.92, whiteTrimMat);
  addBox(0.14, 3.02, 0.18, entX + 1.98, platY + 1.51, -18.92, whiteTrimMat);

  // 3E. Twin REAL Concave Open Glossy-Black Waterfall/Ivy Alcove Niches flanking the doors (Photos 5022, 5023, 5025!)
  const concaveBlackMat = new THREE.MeshStandardMaterial({
    color: 0x0f141c,
    roughness: 0.22,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const nx = entX + side * 2.52;
    const nicheGroup = new THREE.Group();
    nicheGroup.position.set(nx, platY, -18.88);
    // Open concave curved glossy-black rear & side shell (open facing South +Z!)
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 2.45, 18, 1, true, Math.PI * 0.5, Math.PI),
      concaveBlackMat
    );
    shell.position.set(0, 1.24, 0.56);
    nicheGroup.add(shell);
    // Curved glossy-black top cap & slim vertical outer side cheeks framing the concave opening
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.64, 0.14, 18, 1, false, Math.PI * 0.5, Math.PI),
      concaveBlackMat
    );
    cap.position.set(0, 2.46, 0.56);
    nicheGroup.add(cap);
    addBox(0.08, 2.48, 0.58, -0.6, 1.24, 0.28, concaveBlackMat, nicheGroup);
    addBox(0.08, 2.48, 0.58, 0.6, 1.24, 0.28, concaveBlackMat, nicheGroup);
    // Thin vertical chrome waterfall pipe running down center of concave black back wall (Photo 5023!)
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.15, 8), silverMetalMat);
    pipe.position.set(0, 1.32, 0.04);
    nicheGroup.add(pipe);
    // Curved black lower planter trough + lush green ivy bed inside the alcove (Photos 5022, 5023)
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.32, 16, 1, false, Math.PI * 0.5, Math.PI),
      concaveBlackMat
    );
    basin.position.set(0, 0.16, 0.56);
    nicheGroup.add(basin);
    for (let k = -2; k <= 2; k++) {
      addLeafyShrub(k * 0.22, 0.24, 0.26 + (k === 0 ? 0.06 : 0), 0.19, ivyDarkMat, nicheGroup);
    }
    group.add(nicheGroup);
  }

  // 3F. Deep Stepped Cream-Brick Arch Vault with Soft Sage-Mint Curved Soffit + PA Horn & Cameras (Photos 5022, 5023)
  const archHood = new THREE.Mesh(
    new THREE.TorusGeometry(2.92, 0.32, 8, 26, Math.PI),
    M.brick
  );
  archHood.scale.set(1.04, 0.35, 1.15);
  archHood.position.set(entX, platY + 2.96, -18.72);
  group.add(archHood);
  const archSoffit = new THREE.Mesh(
    new THREE.TorusGeometry(2.68, 0.2, 8, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xcbdcc4, roughness: 0.78 })
  );
  archSoffit.scale.set(1.04, 0.33, 1.15);
  archSoffit.position.set(entX, platY + 2.94, -18.76);
  group.add(archSoffit);
  // PA horn loudspeaker on upper-left brick corner + small white security dome cameras (Photo 5022, 5023)
  addBox(0.28, 0.22, 0.32, entX - 2.45, platY + 3.98, -18.76, whiteTrimMat);
  for (const camX of [entX - 2.65, entX + 2.85]) {
    const cam = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), whiteTrimMat);
    cam.position.set(camX, platY + 2.95, -18.85);
    group.add(cam);
  }

  // Iconic Cobalt-Blue Persian Ceramic Mosaic Tile Sign positioned cleanly ABOVE the brick arch (Photos 4995, 4998, 5022)
  const tileSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 1.4),
    new THREE.MeshStandardMaterial({
      map: T.hsMainTileSign,
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  tileSign.position.set(entX, 6.18, -18.88);
  group.add(tileSign);
  addBox(4.64, 1.52, 0.08, entX, 6.18, -18.94, whiteTrimMat);

  // 3G. Continuous West Green-Turf Walkway Corridor behind West Palm Planter & NW Garden (Photo 5025 & Photo 5003!)
  //     Smooth sloped green-turf ramp descending West from Main Entrance Porch (X=-79.4, Y=0.68 -> X=-82.4, Y=0.00, Z: -19.0..-17.65, width 1.35m!)
  const rampRun = 3.0;
  const rampAngle = Math.atan2(platY, rampRun);
  const rampSlopeLen = Math.hypot(rampRun, platY);
  const rampTurf = addBox(rampSlopeLen, 0.05, 1.35, -80.9, platY / 2 - 0.02, -18.325, darkTurfMat, group, false, true);
  rampTurf.rotation.z = rampAngle;
  const rampWedgeShape = new THREE.Shape();
  rampWedgeShape.moveTo(0, 0);
  rampWedgeShape.lineTo(rampRun, 0);
  rampWedgeShape.lineTo(rampRun, platY - 0.03);
  rampWedgeShape.closePath();
  const rampBase = new THREE.Mesh(
    new THREE.ExtrudeGeometry(rampWedgeShape, { depth: 1.35, bevelEnabled: false }),
    travertineMat
  );
  rampBase.position.set(-82.4, 0, -19.0);
  rampBase.receiveShadow = true;
  group.add(rampBase);

  // West Travertine 1-Palm Planter shifted cleanly South of the 1.35m green-turf walkway corridor (X: -82.4..-79.4, Z: -17.65..-15.85 — Photo 5025!)
  addBox(3.0, 0.96, 1.8, -80.9, 0.48, -16.75, travertineMat, group, true, true);
  addBox(3.08, 0.1, 1.88, -80.9, 0.98, -16.75, travertineMat);
  addBox(2.76, 0.14, 1.56, -80.9, 0.96, -16.75, soilMat);
  addBox(0.16, 0.96, 0.16, -82.38, 0.48, -15.87, orangePadMat);
  addBox(0.16, 0.96, 0.16, -79.42, 0.48, -15.87, orangePadMat);
  addDatePalm(-80.9, 0.98, -16.78, 3.15, false); // Bare textured diamond-cut palm trunk (Photo 5025!)
  for (let i = 0; i < 8; i++) {
    addLeafyShrub(-82.0 + i * 0.32, 0.96, -16.22 - (i % 2) * 0.85, 0.36, ivyDarkMat);
  }

  // =========================================================================
  // 4. NE ENTRY VESTIBULE: TWIN EAST DOUBLE DOORS, 4 SANDWICHED TURF STEPS,
  //    NORTH & EAST TRAVERTINE PALM PLANTERS, TURF-ROOTED WEEPING MULBERRY,
  //    U-SHAPED 5-TAP TRAVERTINE FOUNTAIN + DUAL CHILLER + AUTUMN LEAVES
  //    (100% Exact match to Photos 4984-4993, 5023, 5024!)
  // =========================================================================
  // 4A. Twin Side-by-Side Silver Wrought-Iron Double Glass Doors on East Wall (X = -73.2, Y = 0.68..3.33m, Photo 4991!)
  for (const doorZ of [-24.85, -22.65]) {
    const eDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 2.62), doorTexMat);
    eDoor.rotation.y = Math.PI / 2;
    eDoor.position.set(-73.15, platY + 1.32, doorZ);
    group.add(eDoor);
    // Slim silver perimeter frame around each twin door bay
    addBox(0.12, 2.68, 0.08, -73.16, platY + 1.34, doorZ - 0.88, whiteTrimMat);
    addBox(0.12, 2.68, 0.08, -73.16, platY + 1.34, doorZ + 0.88, whiteTrimMat);
    addBox(0.12, 0.08, 1.82, -73.16, platY + 2.66, doorZ, whiteTrimMat);
  }
  // Shallow wide cream-brick arch framing BOTH side-by-side East double doors (Z = -23.75, Photo 4991!)
  const eastArch = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.24, 8, 22, Math.PI),
    M.brick
  );
  eastArch.rotation.y = Math.PI / 2;
  eastArch.scale.set(1.0, 0.36, 0.85);
  eastArch.position.set(-73.12, platY + 2.75, -23.75);
  group.add(eastArch);
  const eastArchCam = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), whiteTrimMat);
  eastArchCam.position.set(-73.1, platY + 2.55, -25.85);
  group.add(eastArchCam);

  // 2nd-floor barred windows on East wall of protruding wing
  for (const ez of [-25.0, -21.2]) {
    const ew = createFramedBarredWindow(1.85, 1.28, M);
    ew.rotation.y = Math.PI / 2;
    ew.position.set(-73.15, 5.65, ez);
    group.add(ew);
  }

  // 4B. 4 Wide Green-Turf Steps with Travertine Risers Sandwiched Tightly Between North & East Planters!
  //     (X: -71.75..-70.35, Z: -24.1..-21.35 — Exact match to Photos 4985, 4991, 4992!)
  for (let s = 0; s < 4; s++) {
    const stepH = platY / 4;
    const stepTop = (s + 1) * stepH;
    const stepW = 1.4 - s * 0.35;
    const stepX = -71.75 + stepW / 2;
    addBox(stepW, stepH - 0.025, 2.75, stepX, stepTop - stepH / 2 - 0.01, -22.725, travertineMat, group, false, true);
    addBox(stepW + 0.02, 0.03, 2.75, stepX, stepTop - 0.015, -22.725, darkTurfMat, group, false, true);
  }

  // 4C. Raised Green-Turf Entry Threshold Landing right inside White Connecting Gate (X: -68.2..-64.7, Z: -27.1..-25.25 — Photos 4989, 4993!)
  addBox(3.5, 0.15, 1.85, -66.45, 0.075, -26.175, darkTurfMat, group, false, true);

  // 4D. North Travertine 1-Palm Planter (X: -71.75..-68.9, Z: -26.35..-24.1 — walkway completely clear!)
  addBox(2.85, 0.94, 2.25, -70.325, 0.47, -25.225, travertineMat, group, true, true);
  addBox(2.94, 0.09, 2.34, -70.325, 0.96, -25.225, travertineMat);
  addBox(2.62, 0.12, 2.02, -70.325, 0.94, -25.225, soilMat);
  addDatePalm(-70.35, 0.96, -25.25, 3.45, false); // Thick bare diamond-cut palm trunk (Photos 4987, 4991, 4992!)
  // Lush bright-green clover/mint leafy groundcover blanketing the top of the North planter
  for (let i = 0; i < 10; i++) {
    addLeafyShrub(-71.35 + (i % 5) * 0.5, 0.94, -24.5 - Math.floor(i / 5) * 1.4, 0.34, brightCloverMat);
  }

  // 4E. Huge East Travertine 2-Palm Planter + 3 Orange-Sleeved Flagpoles (X: -71.75..-68.15, Z: -21.35..-16.95 — Photos 4985, 5023, 5024!)
  //     Forms South border of East steps, East border of elevated ivy-palm alley (X=-71.75), & leaves 1.20m walkable East Fountain Alley (X:-68.15..-66.95)!
  addBox(3.6, 0.96, 4.4, -69.95, 0.48, -19.15, travertineMat, group, true, true);
  addBox(3.68, 0.1, 4.48, -69.95, 0.98, -19.15, travertineMat);
  addBox(3.36, 0.12, 4.14, -69.95, 0.96, -19.15, soilMat);
  // Bold orange corner safety pads facing courtyard (Photos 4995, 4997, 5015, 5019)
  addBox(0.16, 0.96, 0.16, -71.72, 0.48, -16.97, orangePadMat);
  addBox(0.16, 0.96, 0.16, -68.18, 0.48, -16.97, orangePadMat);
  // TWO towering date palms: Rear/North palm thickly cloaked in dark English ivy, Front/South palm bare diamond trunk (Photo 5023!)
  addDatePalm(-70.1, 0.98, -20.15, 3.45, true);
  addDatePalm(-69.65, 0.98, -18.0, 3.2, false);
  // Dense dark-green trailing English ivy leafy tufts spilling generously over the travertine edges (Photos 4985, 5023, 5024!)
  for (let i = 0; i < 16; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    addLeafyShrub(-71.42 + col * 0.98, 0.96, -17.3 - row * 1.22, 0.42, ivyDarkMat);
  }

  // Three White Flagpoles with Tall Orange Padded Lower Sleeves in front of East Palm Planter (Photos 4995, 4997, 5017, 5019)
  const hsFlagSpecs: Array<{ x: number; h: number; tex: THREE.Texture }> = [
    { x: -71.15, h: 6.4, tex: T.iranFlag },
    { x: -69.95, h: 7.1, tex: T.iranFlag },
    { x: -68.75, h: 6.4, tex: T.uniFlag },
  ];
  for (const fs of hsFlagSpecs) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 1.95, 10), orangePadMat);
    pad.position.set(fs.x, 0.975, -16.72);
    group.add(pad);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.038, fs.h, 10),
      whiteTrimMat
    );
    pole.position.set(fs.x, fs.h / 2, -16.72);
    group.add(pole);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), silverMetalMat);
    finial.position.set(fs.x, fs.h + 0.04, -16.72);
    group.add(finial);

    const flagGeo = new THREE.PlaneGeometry(1.18, 0.72, 10, 4);
    const flagMat = new THREE.MeshStandardMaterial({
      map: fs.tex,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(fs.x + 0.6, fs.h - 0.44, -16.72);
    group.add(flagMesh);
    animatedFlags.push({
      mesh: flagMesh,
      origPositions: new Float32Array(flagGeo.attributes.position.array),
      phaseOffset: fs.x * 0.7,
    });
  }

  // 4F. U-Shaped Solid Travertine 5-Tap Drinking Fountain + Pass-Through Dual-Chiller Alcove + Curved Dome & Scalloped Valance
  //     (X: -66.95..-65.0, Z: -24.75..-22.15 — Exact architectural match to Photos 4988, 4989, 4993!)
  const fZ = -23.45;
  const fLen = 2.6;
  // Thick U-shaped solid mottled travertine stone alcove facing WEST (Photo 4993!)
  addBox(0.95, 0.84, fLen, -66.44, 0.42, fZ, travertineMat, group, true, true); // Lower stone basin body
  addBox(0.24, 1.94, fLen, -66.08, 0.97, fZ, travertineMat, group, true, true); // Solid travertine back wall
  addBox(0.96, 1.94, 0.24, -66.44, 0.97, fZ - fLen / 2 + 0.12, travertineMat, group, true, true); // Thick North stone cheek wall (Photo 4988!)
  addBox(0.96, 1.94, 0.24, -66.44, 0.97, fZ + fLen / 2 - 0.12, travertineMat, group, true, true); // Thick South stone cheek wall
  // Recessed inner stone trough ledge + 5 brass/chrome drinking taps mounted directly on travertine back wall (Photo 4993!)
  addBox(0.46, 0.08, fLen - 0.48, -66.46, 0.82, fZ, brownDadoMat);
  for (let t = 0; t < 5; t++) {
    const tz = fZ - 0.84 + t * 0.42;
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), silverMetalMat);
    tap.rotation.z = Math.PI / 2;
    tap.position.set(-66.26, 1.12, tz);
    group.add(tap);
  }
  // Small dark-blue enamel drinking-water plaque centered under West scalloped valance (Photo 4993)
  addBox(0.04, 0.16, 0.22, -66.92, 1.88, fZ, benchBlueMat);

  // Curved Terracotta-Ochre Barrel-Vault Dome Awning spanning cleanly over BOTH Fountain & Chiller Alcove (X: -66.94..-65.02, Photos 4988, 4989, 4993!)
  // Axis along Z (via rotation.x = PI/2), arch curving UPWARD (+Y via theta in [PI/2, 1.5*PI])!
  const domeCanopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, fLen + 0.08, 20, 1, true, Math.PI / 2, Math.PI),
    terracottaDomeMat
  );
  domeCanopy.rotation.x = Math.PI / 2;
  domeCanopy.position.set(-65.98, 1.96, fZ);
  group.add(domeCanopy);
  // Solid semicircular terracotta-ochre end caps on North & South faces of the barrel dome (Photo 4988!)
  const domeEndCapGeo = new THREE.CircleGeometry(0.95, 20, 0, Math.PI);
  for (const cz of [fZ - fLen / 2 - 0.04, fZ + fLen / 2 + 0.04]) {
    const cap = new THREE.Mesh(domeEndCapGeo, terracottaDomeMat);
    cap.position.set(-65.98, 1.96, cz);
    group.add(cap);
  }
  // Crisp White Scalloped / Wavy Fabric Valance along West Front AND North/South Chiller Openings (Photos 4988, 4989, 4993!)
  const valanceWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f3ef,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  addBox(0.05, 0.14, fLen + 0.08, -66.93, 1.96, fZ, whiteTrimMat);
  const scallopGeo = new THREE.CircleGeometry(0.115, 10, Math.PI, Math.PI);
  for (let sc = 0; sc < 11; sc++) {
    const sMesh = new THREE.Mesh(scallopGeo, valanceWhiteMat);
    sMesh.rotation.y = Math.PI / 2;
    sMesh.position.set(-66.935, 1.9, fZ - 1.15 + sc * 0.23);
    group.add(sMesh);
  }
  // North & South scalloped end valances over chiller gates (Photo 4988!)
  for (const ez of [fZ - fLen / 2 - 0.04, fZ + fLen / 2 + 0.04]) {
    addBox(1.9, 0.14, 0.05, -65.98, 1.96, ez, whiteTrimMat);
    for (let sc = 0; sc < 8; sc++) {
      const sEnd = new THREE.Mesh(scallopGeo, valanceWhiteMat);
      sEnd.position.set(-66.8 + sc * 0.235, 1.9, ez + (ez < fZ ? -0.028 : 0.028));
      group.add(sEnd);
    }
  }

  // Pass-Through Dual Stainless Water Chiller Alcove behind Fountain (X: -65.92..-65.0, Photo 4988!)
  addBox(0.94, 0.14, fLen, -65.47, 0.07, fZ, travertineMat); // Low travertine threshold sill step
  // Two gleaming stainless steel industrial water chillers inside the alcove
  for (const cz of [fZ - 0.62, fZ + 0.56]) {
    addBox(0.56, 1.24, 0.72, -65.46, 0.76, cz, silverMetalMat);
    // Horizontal ventilation louver slats on lower chiller panel
    for (let ly = 0.28; ly <= 0.56; ly += 0.07) {
      addBox(0.42, 0.025, 0.74, -65.46, ly, cz, charcoalSteelMat);
    }
  }
  // White electrical switchbox & vertical conduit mounted on East brick wall next to North chiller gate (Photo 4988)
  addBox(0.12, 0.16, 0.18, -65.06, 1.76, fZ - fLen / 2 - 0.14, whiteTrimMat);
  addBox(0.05, 1.15, 0.05, -65.04, 1.18, fZ - fLen / 2 - 0.14, whiteTrimMat);
  // White 3-Bar Vertical Metal Grill Gates enclosing BOTH North (Z = -24.75) & South (Z = -22.15) Chiller Openings (Photo 4988!)
  for (const gz of [fZ - fLen / 2, fZ + fLen / 2]) {
    addBox(0.94, 0.05, 0.04, -65.47, 1.82, gz, whiteTrimMat);
    addBox(0.94, 0.05, 0.04, -65.47, 0.16, gz, whiteTrimMat);
    for (let bx = -65.92; bx <= -65.02; bx += 0.225) {
      addBox(0.032, 1.68, 0.032, bx, 0.99, gz, whiteTrimMat);
    }
  }
  // Hooded school trash bin tucked neatly just outside the South chiller grill (Photo 4997)
  addSchoolTrashBin(-65.42, -21.72, Math.PI);

  // 4G. Scattered Golden-Brown Autumn Plane-Tree Leaves on NE Vestibule Turf (Photos 4984, 4985, 4986, 4988, 4989, 4991, 4993!)
  const leafGeo = new THREE.PlaneGeometry(0.13, 0.11);
  leafGeo.rotateX(-Math.PI / 2);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xb67b3c,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const autumnLeaves = new THREE.InstancedMesh(leafGeo, leafMat, 88);
  const leafDummy = new THREE.Object3D();
  const leafColor = new THREE.Color();
  const leafPalette = [0xb67b3c, 0x9c5f2b, 0xc99642, 0x824c24];
  for (let i = 0; i < 88; i++) {
    // Deterministic pseudo-random spread across the NE turf vestibule, gate step & East fountain alley
    const h1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 78.233 + 1.3) * 19341.123) % 1;
    const lx = -70.4 + h1 * 5.2;
    const lz = -26.8 + h2 * 7.6;
    const ly = lz < -25.25 && lx > -68.2 ? 0.162 : 0.018;
    leafDummy.position.set(lx, ly, lz);
    leafDummy.rotation.set(0, h1 * Math.PI * 2, 0);
    const sc = 0.72 + h2 * 0.65;
    leafDummy.scale.set(sc, 1, sc);
    leafDummy.updateMatrix();
    autumnLeaves.setMatrixAt(i, leafDummy.matrix);
    leafColor.setHex(leafPalette[i % leafPalette.length]);
    autumnLeaves.setColorAt(i, leafColor);
  }
  autumnLeaves.instanceMatrix.needsUpdate = true;
  if (autumnLeaves.instanceColor) autumnLeaves.instanceColor.needsUpdate = true;
  group.add(autumnLeaves);

  // =========================================================================
  // 5. NW ORANGE-BLACK CURB GARDEN & 3 CURVED BENCHES (ORANGE-BLUE-ORANGE, Photos 4999-5006)
  //    Positioned South of the 1.35m building-side green-turf walkway corridor (Z: -17.65..-15.85)!
  // =========================================================================
  // Signature alternating Orange-Black striped concrete curb flush with West Palm Planter front (X: -101.4..-82.4, Z = -15.92)
  addBox(19.0, 0.22, 0.22, -91.9, 0.11, -15.92, orangeBlackCurbMat, group, false, true);
  // Soil planting bed behind curb (Z: -17.58..-16.02, leaving Z: -19.0..-17.65 100% open as green-turf walkway!)
  addBox(19.0, 0.08, 1.56, -91.9, 0.04, -16.8, soilMat);

  // Authentic plant palette from Photos 4999, 5001, 5003, 5004, 5006
  addCourtyardTree(-86.5, 0.08, -16.82, 2.8, 1.65, autumnTreeMat); // Tall deciduous tree
  addCourtyardTree(-84.9, 0.08, -16.88, 1.35, 0.85, leafDarkMat); // Citrus/orange tree
  addWeepingMulberry(-89.3, 0.08, -16.82);
  addWeepingMulberry(-96.8, 0.08, -16.8);
  addCourtyardTree(-99.2, 0.08, -16.82, 1.4, 1.15, goldenThujaMat); // Lush golden thuja at NW corner
  addCourtyardTree(-93.6, 0.08, -16.82, 1.25, 0.85, leafDarkMat);

  // Organic leafy golden thuja & burgundy-purple barberry bushes lining the curb (Photo 5003)
  const nwShrubs: Array<[number, number, number, THREE.Material]> = [
    [-83.3, -16.72, 0.62, goldenThujaMat],
    [-88.3, -16.68, 0.58, goldenThujaMat],
    [-91.5, -16.68, 0.62, barberryMat],
    [-92.7, -16.68, 0.6, barberryMat],
    [-94.2, -16.68, 0.55, barberryMat],
  ];
  for (const [sx, sz, sr, smat] of nwShrubs) {
    addLeafyShrub(sx, 0.08, sz, sr, smat);
  }
  // Hooded black/orange trash bin right on the Blue/Green court curb seam (Photo 5003)
  addSchoolTrashBin(-90.4, -16.15, 0);

  // Three Iconic 2-Seater Curved Tubular Benches: ORANGE — BLUE — ORANGE (Photos 4999, 5000, 5003)
  addTubularBench(-83.3, -15.42, 0, benchOrangeMat, 'نیمکت نارنجی حیاط دبیرستان');
  addTubularBench(-85.1, -15.42, 0, benchBlueMat, 'نیمکت آبی حیاط دبیرستان');
  addTubularBench(-86.9, -15.42, 0, benchOrangeMat, 'نیمکت نارنجی غربی دبیرستان');

  // =========================================================================
  // 6. WHITE BRICK WEST BOUNDARY WALL WITH ORANGE PILASTERS & SW WINDOW (Photos 5004-5011, 5017)
  // =========================================================================
  addBox(0.6, 3.0, 40.6, -101.7, 1.5, 1.3, whiteBrickMat, group, true, true);
  addBox(0.7, 0.14, 40.7, -101.7, 3.04, 1.3, whiteTrimMat);
  // 4 Bold Vivid Orange Vertical Pilasters along the East face of the West wall
  for (const pz of [-13.0, -3.5, 6.0, 15.5]) {
    addBox(0.24, 3.02, 0.78, -101.38, 1.51, pz, orangePilasterMat, group, true, true);
  }
  // Small recessed square white-framed window near the SW corner (Photos 5005, 5007, 5009, 5011)
  addBox(0.16, 0.82, 0.86, -101.36, 1.92, 18.2, whiteTrimMat);
  addBox(0.18, 0.68, 0.72, -101.34, 1.92, 18.2, M.windowGlass);

  // =========================================================================
  // 7. EAST SHARED WALL FEATURES (X = -65.0, NORTH -> SOUTH — Photos 5014, 5016, 5019, 5021)
  // =========================================================================
  // Helper: twin-bay covered dugout bench shelter with arched translucent roof & red steel posts (Photo 5019)
  const addTwinDugout = (zStart: number, zEnd: number, labelPrefix: string) => {
    const len = zEnd - zStart;
    const zMid = (zStart + zEnd) / 2;
    const depth = 1.45;
    // White back panel against East brick wall
    addBox(0.08, 2.08, len - 0.12, -65.06, 1.06, zMid, whiteTrimMat);
    // Arched translucent polycarbonate roof resting cleanly atop the red frame (Y: 2.25m front -> 2.67m East wall)
    const archR = 2.65;
    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(archR, archR, len + 0.12, 16, 1, true, Math.PI, 0.57),
      translucentCanopyMat
    );
    roof.rotation.x = Math.PI / 2;
    roof.position.set(-65.0, 0.02, zMid);
    group.add(roof);
    // Red steel perimeter frame & 3 red front columns
    for (const pz of [zStart + 0.08, zMid, zEnd - 0.08]) {
      addBox(0.08, 2.25, 0.08, -66.45, 1.125, pz, redFrameMat, group, true);
      addBox(depth, 0.07, 0.07, -65.72, 2.24, pz, redFrameMat);
    }
    addBox(0.08, 0.08, len, -66.45, 2.24, zMid, redFrameMat);
    // Continuous dark-blue wooden bench inside dugout
    addBox(0.46, 0.07, len - 0.24, -65.38, 0.45, zMid, benchBlueMat);
    addBox(0.06, 0.42, len - 0.24, -65.16, 0.72, zMid, benchBlueMat);
    // Register 2 interactive seats facing West (-Math.PI / 2)
    for (const dz of [-len * 0.25, len * 0.25]) {
      seats.push({
        id: 700 + seats.length,
        row: 1,
        col: seats.length,
        side: 'south',
        x: -65.42,
        y: 0,
        z: zMid + dz,
        aisleX: -67.15,
        aisleZ: zMid + dz,
        yaw: -Math.PI / 2,
        label: labelPrefix,
      });
    }
  };

  // North Twin Dugout (Z: -15.4..-10.6) & South Twin Dugout (Z: -6.9..-1.8) flanking East Futsal Goal!
  addTwinDugout(-15.4, -10.6, 'نیمکت سرپوشیده شمالی دبیرستان');
  addSchoolTrashBin(-65.45, -7.22, -Math.PI / 2); // Red-lidded bin right between East goal & South dugout (Photo 5019)
  addTwinDugout(-6.9, -1.8, 'نیمکت سرپوشیده میانی دبیرستان');

  // Long Corrugated-Roofed Veranda Gallery (Z: -1.5..+14.8, Photos 5014, 5016, 5021)
  const verLen = 16.3;
  const verMidZ = 6.65;
  addBox(2.34, 0.14, verLen, -66.17, 2.74, verMidZ, corrugatedMat, group, true, true);
  addBox(0.12, 0.62, verLen + 0.08, -67.32, 2.98, verMidZ, corrugatedMat, group, true); // Deep corrugated front fascia!
  // 5 Red-Padded Steel Veranda Columns (Photo 5021)
  for (let i = 0; i < 5; i++) {
    const cz = -1.2 + i * 3.9;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.72, 12), crimsonPadMat);
    col.position.set(-67.15, 1.36, cz);
    col.castShadow = true;
    group.add(col);
  }
  // Continuous Long Wooden Bench mounted against East Brick Wall (Blue-Purple North half, Red South half — Photo 5021)
  addBox(0.48, 0.08, 8.1, -65.28, 0.46, 2.6, benchBlueMat);
  addBox(0.48, 0.08, 8.0, -65.28, 0.46, 10.65, crimsonPadMat);
  for (let sz = 0.2; sz <= 13.8; sz += 3.4) {
    seats.push({
      id: 700 + seats.length,
      row: 2,
      col: seats.length,
      side: 'south',
      x: -65.34,
      y: 0,
      z: sz,
      aisleX: -67.85,
      aisleZ: sz,
      yaw: -Math.PI / 2,
      label: 'نیمکت سایبان شرقی دبیرستان',
    });
  }

  // SE White Double Metal Gate mounted flush on East Brick Wall between East Veranda & South Building (Z: +15.0..+17.6, Photo 5016!)
  addBox(0.12, 2.68, 2.52, -65.06, 1.34, 16.3, whiteTrimMat);
  addBox(0.14, 2.68, 0.06, -65.08, 1.34, 16.3, charcoalSteelMat); // Center leaf seam
  addBox(0.24, 2.85, 0.34, -65.12, 1.425, 14.95, M.brick); // Brick pier North of SE gate
  addBox(0.24, 2.85, 0.34, -65.12, 1.425, 17.65, M.brick); // Brick pier South of SE gate

  // =========================================================================
  // 8. SOUTH ZONE: 2-STORY SE BUILDING, BLACK-WHITE EXTERIOR STAIRS & SW TREED WALL
  //    (Exact match to Photos 5007-5018!)
  // =========================================================================
  // 8A. 2-Story South-East Building (X: -83.0..-65.0, Z: +17.8..+25.0)
  // Upper 2nd floor block overhanging slightly to Z = +17.55 (Y: 3.2..7.2)
  addBox(18.0, 4.0, 7.45, -74.0, 5.2, 21.275, M.brick, group, true, true);
  addBox(18.3, 0.82, 7.75, -74.0, 6.9, 21.18, M.brick, group, true, true); // Overhanging roof parapet cornice
  addBox(17.8, 0.14, 7.0, -74.0, 7.34, 21.3, roofDeckMat);

  // 4 Horizontally Barred 2nd-Floor Windows facing North into the courtyard (Photos 5010, 5016, 5018)
  for (const wx of [-80.4, -76.0, -71.5, -67.2]) {
    const w = createFramedBarredWindow(1.85, 1.32, M);
    w.rotation.y = Math.PI;
    w.position.set(wx, 5.05, 17.52);
    group.add(w);
  }
  // Two horn loudspeakers / floodlights & AC condenser mounted under 2nd-floor overhang (Photo 5018)
  for (const lx of [-81.6, -77.3]) {
    addBox(0.28, 0.22, 0.24, lx, 3.22, 17.62, charcoalSteelMat);
  }
  const southAc = createACUnit(M);
  southAc.rotation.y = Math.PI;
  southAc.position.set(-78.4, 2.75, 17.65);
  group.add(southAc);

  // Ground Floor West 35% Enclosed Room (X: -83.0..-77.6, Z: +17.8..+25.0, Y: 0..3.2, Photos 5010, 5018)
  addBox(5.4, 3.2, 7.2, -80.3, 1.6, 21.4, warmStuccoMat, group, true, true);
  // Brown ceramic dado tile band along lower wall
  addBox(5.46, 1.35, 0.12, -80.3, 0.675, 17.78, brownDadoMat);
  // Wide white-barred ground window on North face (Photo 5018)
  const sGroundWin = createFramedBarredWindow(2.35, 1.35, M);
  sGroundWin.rotation.y = Math.PI;
  sGroundWin.position.set(-80.2, 1.85, 17.75);
  group.add(sGroundWin);
  // West End Wall Ground Window, Service Door & 2nd-Floor Exit Door at Top of Stairs (Photos 5008, 5013)
  const sWestWin = createFramedBarredWindow(1.65, 1.25, M);
  sWestWin.rotation.y = -Math.PI / 2;
  sWestWin.position.set(-83.04, 1.85, 19.6);
  group.add(sWestWin);
  addBox(0.12, 2.25, 0.95, -83.04, 1.125, 21.3, whiteTrimMat);
  // 2nd-floor white-barred exit door accessed by exterior stairs (X = -83.0, Z = +19.3, Y = 3.2..5.45)
  const sUpperDoor = createFramedBarredWindow(1.05, 2.15, M);
  sUpperDoor.rotation.y = -Math.PI / 2;
  sUpperDoor.position.set(-83.04, 4.35, 19.3);
  group.add(sUpperDoor);

  // Ground Floor East 65% Open Recessed Washbasin & Restroom Porch (X: -77.6..-65.0, Photos 5010, 5016, 5018)
  // Back wall recessed 2.8m inward (Z = +20.6..+25.0)
  addBox(12.6, 3.2, 4.4, -71.3, 1.6, 22.8, warmStuccoMat, group, true, true);
  // Green turf porch mat strip on floor (Z: +17.8..+20.6)
  const porchTurf = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 2.8), darkTurfMat);
  porchTurf.rotation.x = -Math.PI / 2;
  porchTurf.position.set(-71.3, 0.014, 19.2);
  group.add(porchTurf);
  // Recessed center service doorway with white horizontal transom bars (X = -77.0, Photo 5018)
  addBox(1.15, 2.95, 0.2, -77.0, 1.475, 17.9, charcoalSteelMat);
  for (let ty = 2.4; ty <= 2.95; ty += 0.16) {
    addBox(1.15, 0.04, 0.24, -77.0, ty, 17.88, whiteTrimMat);
  }
  // Long tiled multi-tap washbasin trough along recessed back wall (6 chrome faucets, Photo 5016, 5018)
  addBox(9.8, 0.85, 0.65, -71.2, 0.425, 20.25, whiteTrimMat);
  addBox(9.6, 0.14, 0.56, -71.2, 0.88, 20.25, silverMetalMat);
  for (let f = 0; f < 6; f++) {
    const fx = -75.2 + f * 1.6;
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), silverMetalMat);
    tap.rotation.x = Math.PI / 2;
    tap.position.set(fx, 1.14, 20.42);
    group.add(tap);
  }
  // Dark restroom entry openings behind washbasin porch
  for (const dx of [-73.2, -68.8]) {
    addBox(1.65, 1.75, 0.12, dx, 2.1, 20.56, charcoalSteelMat);
  }
  // Iconic Bold Orange-Padded Square Structural Porch Columns along Z = +17.9 (Photos 5010, 5016, 5018)
  for (const cx of [-82.8, -77.6, -76.2, -72.8, -69.2, -65.5]) {
    addBox(0.32, 3.2, 0.32, cx, 1.6, 17.9, warmStuccoMat, group, true);
    addBox(0.42, 2.05, 0.42, cx, 1.025, 17.9, orangePadMat, group, true);
  }

  // 8B. Iconic Black-and-White Exterior Steel Staircase (X: -90.4..-83.0, Z: +18.4..+20.2, Photos 5007-5018)
  // Climbs smoothly from WEST (X = -90.4, Y = 0) UP to EAST top landing (X = -84.4..-83.0, Y = 3.20m)
  const stairSteps = 18;
  const stairRun = 6.0;
  const stairRise = 3.2;
  const stepRun = stairRun / stairSteps;
  const stepRise = stairRise / stairSteps;
  for (let i = 0; i < stairSteps; i++) {
    const sx = -90.4 + (i + 0.5) * stepRun;
    const sy = (i + 1) * stepRise;
    // Black steel tread & riser
    addBox(stepRun + 0.03, 0.09, 1.65, sx, sy - 0.045, 19.3, charcoalSteelMat, group, true, true);
    // White panel infill beneath the stairs (creates iconic triangular white under-stair facade with black frame!)
    if (sy > 0.22) {
      addBox(stepRun + 0.02, sy - 0.1, 1.56, sx, (sy - 0.1) / 2, 19.3, whiteTrimMat, group, false, true);
    }
  }
  // Top steel landing deck (X: -84.4..-83.0, Y = 3.20m) + white paneled box underneath
  addBox(1.4, 0.14, 1.72, -83.7, 3.13, 19.3, charcoalSteelMat, group, true, true);
  addBox(1.36, 3.06, 1.56, -83.7, 1.53, 19.3, whiteTrimMat, group, false, true);

  // Crisp Black Structural Framing Grid on the North White Under-Stair Facade (Photos 5008, 5012, 5013, 5018)
  for (const fx of [-88.4, -86.4, -84.4]) {
    const colH = Math.min(3.15, ((fx - -90.4) / stairRun) * stairRise);
    addBox(0.08, colH, 0.08, fx, colH / 2, 18.48, charcoalSteelMat);
  }
  addBox(4.0, 0.08, 0.08, -85.0, 1.85, 18.48, charcoalSteelMat);
  // Slanted Black Steel Stringer Beam along stair slope
  const slopeLen = Math.hypot(stairRun, stairRise);
  const slopeAng = Math.atan2(stairRise, stairRun);
  const stringer = addBox(slopeLen + 0.1, 0.24, 0.1, -87.4, 1.6, 18.46, charcoalSteelMat);
  stringer.rotation.z = slopeAng;

  // White Multi-Bar Slanted Steel Handrail along North edge of stairs & landing (Photos 5008, 5013, 5017)
  for (const rOff of [0.28, 0.56, 0.84, 1.06]) {
    const railMat = rOff > 1.0 ? charcoalSteelMat : whiteTrimMat;
    const bar = addBox(slopeLen, 0.045, 0.045, -87.4, 1.6 + rOff, 18.46, railMat);
    bar.rotation.z = slopeAng;
    addBox(1.42, 0.045, 0.045, -83.7, 3.2 + rOff, 18.46, railMat);
  }
  for (const postX of [-90.3, -88.4, -86.4, -84.4, -83.1]) {
    const baseH = postX >= -84.4 ? 3.2 : ((postX - -90.4) / stairRun) * stairRise;
    addBox(0.055, 1.08, 0.055, postX, baseH + 0.54, 18.46, charcoalSteelMat);
  }

  // Tall White Corrugated Galvanized Metal Privacy Screen rising behind the stairs (Photos 5008, 5012, 5013)
  addBox(7.4, 3.4, 0.1, -86.7, 4.3, 20.22, corrugatedMat, group, true);
  // Black 2-seater bench & red-lidded trash bin tucked in front of the white under-stair wall (Photos 5008, 5013)
  addTubularBench(-85.1, 18.08, Math.PI, charcoalSteelMat, 'نیمکت زیر پله بیرونی دبیرستان');
  addSchoolTrashBin(-87.35, 18.08, Math.PI);

  // Orange-Black Striped Curb along SW tree bed (leaves open step-up apron at X: -91.6..-90.4) & under-stair wall
  addBox(9.8, 0.22, 0.22, -96.5, 0.11, 18.32, orangeBlackCurbMat);
  addBox(7.4, 0.22, 0.22, -86.7, 0.11, 18.32, orangeBlackCurbMat);

  // 8C. SW Cream-Brick Perimeter Wall & Lush Tree Row behind South Basketball Hoop (X: -101.4..-83.0, Z = +21.0..+21.6)
  addBox(19.0, 3.3, 0.6, -92.5, 1.65, 21.3, M.brick, group, true, true);
  addBox(9.8, 0.08, 2.55, -96.5, 0.04, 19.65, soilMat);
  // Dense low evergreen hedge strip along SW brick wall
  addBox(9.6, 0.78, 0.72, -96.5, 0.39, 20.52, ivyDarkMat);
  // 5 tall lush leafy trees + golden autumn accent tree next to stairs (Photos 5007, 5008, 5011, 5012)
  addCourtyardTree(-92.1, 0.08, 19.55, 2.1, 1.65, autumnTreeMat);
  addCourtyardTree(-94.0, 0.08, 19.65, 2.3, 1.65, leafDarkMat);
  addCourtyardTree(-96.0, 0.08, 19.75, 2.5, 1.85, leafMidMat);
  addCourtyardTree(-98.1, 0.08, 19.75, 2.7, 1.75, leafDarkMat);
  addCourtyardTree(-100.1, 0.08, 19.55, 1.9, 1.35, leafMidMat);
  // Red-lidded trash bin tucked in the SW tree planter behind South hoop (Photos 5007, 5009, 5011)
  addSchoolTrashBin(-97.2, 18.85, Math.PI);

  // =========================================================================
  // 9. FESTIVE OVERHEAD IRANIAN-FLAG PENNANT STRINGS (Photos 5010, 5014, 5015, 5017, 5020)
  // =========================================================================
  const addPennantString = (
    p1: [number, number, number],
    p2: [number, number, number],
    count: number
  ) => {
    const start = new THREE.Vector3(...p1);
    const end = new THREE.Vector3(...p2);
    const len = start.distanceTo(end);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, len, 5),
      charcoalSteelMat
    );
    rope.position.copy(mid);
    rope.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      end.clone().sub(start).normalize()
    );
    group.add(rope);

    const triGeo = new THREE.ConeGeometry(0.2, 0.42, 3);
    const dir = end.clone().sub(start);
    const yaw = Math.atan2(dir.x, dir.z);
    const triMats = [
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 }),
    ];
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const pos = start.clone().lerp(end, t);
      pos.y -= Math.sin(t * Math.PI) * 0.55; // Natural catenary sag
      const flag = new THREE.Mesh(triGeo, triMats[i % 3]);
      flag.position.set(pos.x, pos.y - 0.22, pos.z);
      flag.rotation.z = Math.PI;
      flag.rotation.y = yaw;
      group.add(flag);
    }
  };

  addPennantString([-83.0, 5.9, 17.6], [-80.4, 5.9, -18.9], 26);
  addPennantString([-83.0, 5.7, 17.6], [-65.4, 4.1, 4.0], 16);
  addPennantString([-101.2, 4.8, -3.5], [-65.2, 4.8, -3.5], 22);

  // =========================================================================
  // 10. CONTEXTUAL NW NEIGHBOR HOUSE WITH TURQUOISE PITCHED ROOF (Photos 5004, 5015, 5017)
  // =========================================================================
  const neighborGroup = new THREE.Group();
  neighborGroup.position.set(-108.5, 0, -22.2);
  addBox(9.2, 6.8, 10.5, 0, 3.4, 0, whiteTrimMat, neighborGroup);
  const turqRoofMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.55 });
  const roofPitch = new THREE.Mesh(new THREE.ConeGeometry(7.4, 2.8, 4), turqRoofMat);
  roofPitch.position.y = 8.2;
  roofPitch.rotation.y = Math.PI / 4;
  neighborGroup.add(roofPitch);
  addCourtyardTree(-103.1, 0, -20.7, 4.2, 2.4, leafMidMat);
  group.add(neighborGroup);

  // Subtle architectural ground contact shadows along main building & planters
  const shNorth = createContactShadow(14.4, 1.2, M);
  shNorth.position.set(-87.6, 0.015, -18.1);
  group.add(shNorth);
  const shSouth = createContactShadow(9.0, 1.2, M);
  shSouth.position.set(-74.0, 0.015, 16.9);
  group.add(shSouth);

  scene.add(group);

  // =========================================================================
  // 11. ANIMATED SOLID-PANELLED WHITE CONNECTING GATE FLUSH WITH NORTH WALL (-64.7, Z: -27.05..-25.25)
  //     Exact match to Photos 4984, 4986, 4989, 4990:
  //     - NO brick pier North of the gate (North steel jamb touches North building wall Z=-27.1 directly!)
  //     - Solid cream-white metal door with 6 vertical recessed panels top & 4 horizontal panels bottom
  //     - Girls' Elementary side green-turf approach + framed river mural + basement louver + AC unit!
  // =========================================================================
  const connectingGatePortalGroup = new THREE.Group();
  connectingGatePortalGroup.name = 'girls_hs_connecting_gate_portal';

  // Shared 3.4m Cream-Brick Dividing Wall starting cleanly South of the White Gate (Z: -25.25..+19.5)
  // Mounted in connectingGatePortalGroup so it stays 100% solid & visible from BOTH campuses!
  addBox(0.6, 3.4, 44.75, -64.7, 1.7, -2.875, M.brick, connectingGatePortalGroup, true, true);
  addBox(0.66, 0.12, 44.8, -64.7, 3.44, -2.875, M.concrete, connectingGatePortalGroup, false, true);

  // Girls' Elementary Side Raised Green-Turf Approach flush with gate bottom (Y = 0.15m) + Scenic River Mural + Basement Louver + Wall AC (Photos 4989, 4990!)
  addBox(2.5, 0.15, 1.85, -63.45, 0.075, -26.175, darkTurfMat, connectingGatePortalGroup, false, true);
  const elemTurfApproach = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.85), darkTurfMat);
  elemTurfApproach.rotation.x = -Math.PI / 2;
  elemTurfApproach.position.set(-61.65, 0.025, -26.175);
  elemTurfApproach.receiveShadow = true;
  connectingGatePortalGroup.add(elemTurfApproach);

  const riverMural = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 0.96),
    new THREE.MeshStandardMaterial({ map: T.hsEntryRiverMural, roughness: 0.72 })
  );
  riverMural.position.set(-63.15, 1.65, -27.04);
  connectingGatePortalGroup.add(riverMural);
  addBox(1.85, 0.28, 0.08, -63.15, 0.26, -27.05, charcoalSteelMat, connectingGatePortalGroup); // Basement louver vent
  const gateAc = createACUnit(M);
  gateAc.position.set(-63.82, 2.94, -26.82);
  connectingGatePortalGroup.add(gateAc);

  // Thin white steel doorway jambs & top transom bar (North jamb flush against North building wall Z=-27.04, open sky above!)
  addBox(0.12, 2.48, 0.1, -64.7, 1.24, -27.04, whiteTrimMat, connectingGatePortalGroup);
  addBox(0.12, 2.48, 0.1, -64.7, 1.24, -25.28, whiteTrimMat, connectingGatePortalGroup);
  addBox(0.14, 0.1, 1.86, -64.7, 2.46, -26.16, whiteTrimMat, connectingGatePortalGroup);

  // Double-sided directional signs mounted cleanly on the South brick dividing wall top beside the gate
  const signToHs = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.66),
    new THREE.MeshStandardMaterial({ map: T.hsGateSignToHs, roughness: 0.42 })
  );
  signToHs.rotation.y = Math.PI / 2;
  signToHs.position.set(-64.36, 2.95, -24.45);
  connectingGatePortalGroup.add(signToHs);

  const signToElem = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.66),
    new THREE.MeshStandardMaterial({ map: T.hsGateSignToElem, roughness: 0.42 })
  );
  signToElem.rotation.y = -Math.PI / 2;
  signToElem.position.set(-65.04, 2.95, -24.45);
  connectingGatePortalGroup.add(signToElem);

  // Hinged Single-Swing SOLID PANELLED Cream-White Metal Gate Leaf (hinged on North jamb Z = -26.98, swings West/inward!)
  const gatePivot = new THREE.Group();
  gatePivot.position.set(-64.7, 0.15, -26.98);
  const leafW = 1.62;
  const leafH = 2.24;
  // Solid cream-white steel backing sheet (Photos 4984, 4986, 4989, 4990 — NOT see-through bars!)
  addBox(0.036, leafH, leafW, 0, leafH / 2, leafW / 2, whiteTrimMat, gatePivot, true);
  // Raised outer perimeter & mid-rail frame
  addBox(0.068, leafH, 0.07, 0, leafH / 2, 0.035, whiteTrimMat, gatePivot, true);
  addBox(0.068, leafH, 0.07, 0, leafH / 2, leafW - 0.035, whiteTrimMat, gatePivot, true);
  addBox(0.068, 0.07, leafW, 0, leafH - 0.035, leafW / 2, whiteTrimMat, gatePivot);
  addBox(0.068, 0.08, leafW, 0, leafH * 0.48, leafW / 2, whiteTrimMat, gatePivot);
  addBox(0.068, 0.07, leafW, 0, 0.035, leafW / 2, whiteTrimMat, gatePivot);
  // Bottom half: 4 horizontal raised frame ribs forming 4 recessed solid horizontal panels (Photo 4984, 4989, 4990)
  for (let ry = 0.25; ry <= 0.92; ry += 0.22) {
    addBox(0.062, 0.045, leafW - 0.12, 0, ry, leafW / 2, silverMetalMat, gatePivot);
  }
  // Upper half: 5 vertical raised frame mullions forming 6 crisp recessed vertical panels (Photo 4984, 4986, 4989, 4990)
  for (let p = 1; p <= 5; p++) {
    addBox(0.062, leafH * 0.48 - 0.08, 0.045, 0, leafH * 0.74, (p / 6) * leafW, silverMetalMat, gatePivot);
  }
  // Silver lever handles on both sides
  addBox(0.16, 0.04, 0.12, 0, 0.98, leafW - 0.16, silverMetalMat, gatePivot);
  connectingGatePortalGroup.add(gatePivot);

  // Subtle occluder plane backing the gate when the opposite campus is culled
  const connectingGateOccluder = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 2.42),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide })
  );
  connectingGateOccluder.rotation.y = Math.PI / 2;
  connectingGateOccluder.position.set(-64.7, 1.24, -26.16);
  connectingGateOccluder.visible = false;
  connectingGatePortalGroup.add(connectingGateOccluder);

  const seatHitboxMesh = buildSeatHitboxMesh(seats);
  if (seatHitboxMesh) {
    group.add(seatHitboxMesh);
  }

  return {
    walkableGround,
    animatedFlags,
    seats,
    seatHitboxMesh,
    connectingGatePortalGroup,
    connectingGate: {
      pivot: gatePivot,
      centerX: -64.7,
      centerY: 1.2,
      centerZ: -26.16,
    },
    connectingGateOccluder,
  };
}

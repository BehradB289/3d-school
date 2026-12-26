import * as THREE from 'three';
import { buildSeatHitboxMesh, createFramedBarredWindow, createStairRailing } from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';
import type { SeatPoint } from '../types';

export interface MosqueAndWestResult {
  seats: SeatPoint[];
  seatHitboxMesh: THREE.InstancedMesh | null;
}

export function buildMosqueAndWest(
  scene: THREE.Scene,
  T: SchoolTextures,
  M: SchoolMaterials
): MosqueAndWestResult {
  const group = new THREE.Group();
  group.name = 'mosque_west_and_south';
  const seats: SeatPoint[] = [];

  // =========================================================================
  // A. SHARED MOSQUE (نمازخانه) FACING BOYS' YARD (EAST) & GIRLS' YARD (SPACIOUS 8.8m NORTH + WEST)
  //    (Exact butt joints: mosque_body X: -39.2..-25.4, Z: 11.2..21.2 + NW tower X: -39.2..-35.6, Y: 6.2..8.4)
  // =========================================================================
  const mosqueGroup = new THREE.Group();

  const mBody = new THREE.Mesh(new THREE.BoxGeometry(13.8, 6.2, 10.0), M.brick);
  mBody.position.set(-32.3, 3.1, 16.2);
  mBody.castShadow = true;
  mBody.receiveShadow = true;
  mosqueGroup.add(mBody);

  // White stone lower plinth wrapping exposed Girls' North & West faces (Photos 962, 965 & 971)
  const mPlinthN = new THREE.Mesh(new THREE.BoxGeometry(8.84, 0.96, 0.1), M.stoneCurb);
  mPlinthN.position.set(-34.82, 0.48, 11.17);
  mosqueGroup.add(mPlinthN);
  const mPlinthW = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.96, 10.06), M.stoneCurb);
  mPlinthW.position.set(-39.22, 0.48, 16.2);
  mosqueGroup.add(mPlinthW);

  // Top Turquoise Tile Cornice Frieze (Y: 5.82..6.56) + Clean Flat Roof Terrace Cap
  const mFrieze = new THREE.Mesh(new THREE.BoxGeometry(14.1, 0.74, 10.3), M.mosqueTile);
  mFrieze.position.set(-32.3, 6.18, 16.2);
  mFrieze.castShadow = true;
  mosqueGroup.add(mFrieze);
  const mRoofCap = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.08, 9.8), M.concrete);
  mRoofCap.position.set(-32.3, 6.56, 16.2);
  mosqueGroup.add(mRoofCap);

  // Iconic Elevated North-West Mosque Corner Tower (Photos 962, 965, 971 — X: -39.2..-35.6, Y: 6.2..8.4, Z: 11.2..15.2)
  const nwTower = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 4.0), M.brick);
  nwTower.position.set(-37.4, 7.3, 13.2);
  nwTower.castShadow = true;
  mosqueGroup.add(nwTower);
  const nwTowerFrieze = new THREE.Mesh(new THREE.BoxGeometry(3.86, 0.58, 4.26), M.mosqueTile);
  nwTowerFrieze.position.set(-37.4, 8.22, 13.2);
  mosqueGroup.add(nwTowerFrieze);
  const nwTowerCap = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.08, 3.86), M.concrete);
  nwTowerCap.position.set(-37.4, 8.52, 13.2);
  mosqueGroup.add(nwTowerCap);

  // Turquoise Tile Portal Surround around Mosque Entrance (Z = 18.1, cleanly proud of X = -25.4 at X = -25.36)
  const portalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.mosqueTile,
    roughness: 0.34,
    metalness: 0.16,
  });
  const portalTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 4.2), portalMat);
  portalTop.position.set(-25.36, 4.7, 18.1);
  mosqueGroup.add(portalTop);
  [-1.6, 1.6].forEach((dz) => {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.7, 1.0), portalMat);
    pilaster.position.set(-25.36, 2.45, 18.1 + dz);
    mosqueGroup.add(pilaster);
  });

  // Carved Wooden Double Doors cleanly framed between pilasters (X = -25.32, Y: 1.1..3.45)
  const mDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.45, 2.05), M.stoneCurb);
  mDoorFrame.position.set(-25.34, 2.3, 18.1);
  mosqueGroup.add(mDoorFrame);

  const mDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 2.3, 1.85),
    [
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.mosqueDoor, roughness: 0.52 }),
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
    ]
  );
  mDoor.position.set(-25.28, 2.25, 18.1);
  mosqueGroup.add(mDoor);

  // Warm Entrance Lantern above Mosque Door
  const mLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
  );
  mLamp.position.set(-25.16, 3.62, 18.1);
  mosqueGroup.add(mLamp);

  // Upper 3D Framed Mosque Windows (mounted cleanly at X = -25.32)
  [18.1, 15.0, 12.6].forEach((wz) => {
    const win = createFramedBarredWindow(1.12, 1.12, M, 4);
    win.rotation.y = Math.PI / 2;
    win.position.set(-25.32, 4.82, wz);
    mosqueGroup.add(win);
  });

  // Walkable Green Turf-Covered Mosque Steps (X: -25.4..-23.2, Z: 16.8..19.4 — exact match to WALKABLE_ZONES)
  const greenStepMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.turf, roughness: 0.9 });
  const stepCount = 6;
  const stepDepth = 2.2 / stepCount;
  for (let s = 0; s < stepCount; s++) {
    const sh = ((s + 1) / stepCount) * 1.1;
    const st = new THREE.Mesh(new THREE.BoxGeometry(stepDepth + 0.015, sh, 2.6), greenStepMat);
    st.position.set(-23.2 - (s + 0.5) * stepDepth, sh / 2, 18.1);
    st.castShadow = true;
    st.receiveShadow = true;
    mosqueGroup.add(st);

    // Crisp aluminum step nosing strip
    const nosing = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 2.6), M.whiteMetal);
    nosing.position.set(-23.2 - s * stepDepth, sh, 18.1);
    mosqueGroup.add(nosing);
  }

  // Exact Handrails flanking Mosque Stairs
  mosqueGroup.add(
    createStairRailing(new THREE.Vector3(-23.2, 0.06, 16.86), new THREE.Vector3(-25.3, 1.1, 16.86), 0.88, 3, M.whiteMetal)
  );
  mosqueGroup.add(
    createStairRailing(new THREE.Vector3(-23.2, 0.06, 19.34), new THREE.Vector3(-25.3, 1.1, 19.34), 0.88, 3, M.whiteMetal)
  );

  // Protruding Brick Wall North of Mosque Steps with Painted Landscape Mural (X: -25.4..-23.6, Z: 11.2..15.6)
  const muralWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.6, 4.4), M.brick);
  muralWall.position.set(-24.5, 1.8, 13.4);
  muralWall.castShadow = true;
  muralWall.receiveShadow = true;
  mosqueGroup.add(muralWall);

  const muralCoping = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 4.48), M.stoneCurb);
  muralCoping.position.set(-24.5, 3.66, 13.4);
  mosqueGroup.add(muralCoping);

  const muralFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.7, 1.85),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.mosqueMural, roughness: 0.78 })
  );
  muralFace.rotation.y = Math.PI / 2;
  muralFace.position.set(-23.56, 1.42, 13.4);
  mosqueGroup.add(muralFace);

  // Two Iconic Golden Minarets (گلدسته طلایی) seated cleanly on Mosque roof (Y = 6.2)
  [14.8, 18.2].forEach((mz) => {
    const mg = new THREE.Group();
    mg.position.set(-28.4, 6.2, mz);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.6, 1.8, 14), M.gold);
    base.position.y = 0.9;
    base.castShadow = true;
    mg.add(base);

    const balc = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.54, 0.55, 14), M.gold);
    balc.position.y = 2.05;
    mg.add(balc);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 2.5, 14), M.gold);
    shaft.position.y = 3.55;
    shaft.castShadow = true;
    mg.add(shaft);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.36, 0.4, 14), M.gold);
    crown.position.y = 4.95;
    mg.add(crown);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.7, 14), M.gold);
    spire.position.y = 6.0;
    mg.add(spire);

    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), M.gold);
    finial.position.y = 7.1;
    mg.add(finial);

    mosqueGroup.add(mg);
  });

  // =========================================================================
  // A2. MOSQUE NORTH & WEST FACADES FACING THE GIRLS' ELEMENTARY SCHOOL YARD
  //     (Spacious 8.8m North facade X: -39.2..-30.4 — 1-to-1 match to Photos 962, 965, 970, 971, ZERO overlap!)
  // =========================================================================
  const archWinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.girlsMosqueArchWin,
    roughness: 0.42,
    metalness: 0.12,
  });
  const purpleMetalMat = new THREE.MeshStandardMaterial({
    color: 0xa278a8,
    roughness: 0.36,
    metalness: 0.38,
  });
  const lilacBinMat = new THREE.MeshStandardMaterial({
    color: 0xc9a8d6,
    roughness: 0.54,
    metalness: 0.1,
  });

  // Upper Center Vertical Blue Tile Band (X = -34.80, runs cleanly ABOVE the portrait banner Y: 2.75..5.82!)
  const nCenterBand = new THREE.Mesh(new THREE.BoxGeometry(0.58, 3.06, 0.08), portalMat);
  nCenterBand.position.set(-34.8, 4.28, 11.16);
  mosqueGroup.add(nCenterBand);

  // 4 Arched Tiled Upper Windows & 4 Rectangular Tiled Lower Windows cleanly paired flanking the wide center bay!
  // East pair: -31.25, -32.75 (cleanly above drinking fountain awning!) | West pair: -36.80, -38.30 (under NW tower!)
  [-31.25, -32.75, -36.8, -38.3].forEach((wx) => {
    const upArch = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.46), archWinMat);
    upArch.rotation.y = Math.PI;
    upArch.position.set(wx, 4.72, 11.15);
    mosqueGroup.add(upArch);

    const lowTileFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.54, 0.07), portalMat);
    lowTileFrame.position.set(wx, 2.72, 11.16);
    mosqueGroup.add(lowTileFrame);

    const lowWin = createFramedBarredWindow(0.92, 1.24, M, 4);
    lowWin.rotation.y = Math.PI;
    lowWin.position.set(wx, 2.72, 11.12);
    mosqueGroup.add(lowWin);
  });

  // Recessed Horizontal Basement Vent Grilles along the White Stone Lower Plinth (Photos 962 & 965!)
  [-34.4, -36.6, -38.2].forEach((vx) => {
    const vent = createFramedBarredWindow(0.76, 0.38, M, 4);
    vent.rotation.y = Math.PI;
    vent.position.set(vx, 0.38, 11.11);
    mosqueGroup.add(vent);
  });

  // Student Honor Portrait Banner centered cleanly on the wide blank center bay (X: -35.80..-33.80, Y: 1.32..2.62)
  // 100% clear of East windows (-32.75), Drinking Fountain (-32.85), AND West windows (-36.80)!
  const girlsMosqueBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.96, 1.28),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.girlsMosquePhotos, roughness: 0.48 })
  );
  girlsMosqueBanner.rotation.y = Math.PI;
  girlsMosqueBanner.position.set(-34.8, 1.97, 11.11);
  mosqueGroup.add(girlsMosqueBanner);

  // Protective Orange Safety Pad on the brick corner pillar beside the fountain/banner (visible in Photos 962 & 965!)
  const plinthPad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.04, 0.18), M.orangePad);
  plinthPad.position.set(-33.62, 0.52, 11.08);
  mosqueGroup.add(plinthPad);

  // Girls' Courtyard Stone Drinking Fountain (آبخوری) tucked neatly below East windows (X: -32.85..-30.70, Z: 10.18..11.18)
  const gStoneFntMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.stoneFountain,
    bumpMap: T.stoneBump,
    bumpScale: 0.03,
    roughness: 0.72,
  });
  const gFntBody = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.24, 0.84), gStoneFntMat);
  gFntBody.position.set(-31.78, 0.62, 10.74);
  gFntBody.castShadow = true;
  mosqueGroup.add(gFntBody);

  // Blue ceramic tile splashback plaque & chrome spigots inside drinking fountain (Photo 962!)
  const gFntTile = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.48),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, map: T.mosqueTile, roughness: 0.35 })
  );
  gFntTile.rotation.y = Math.PI;
  gFntTile.position.set(-31.78, 1.28, 11.09);
  mosqueGroup.add(gFntTile);
  [-32.15, -31.78, -31.4].forEach((tx) => {
    const tap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.14), M.chrome);
    tap.position.set(tx, 0.96, 10.28);
    mosqueGroup.add(tap);
  });

  // Soft Lilac-White Scalloped Awning cleanly below lower windows (Y = 1.76, lower window bottom = 1.95 -> ZERO overlap!)
  const gFntCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.2, 1.06),
    new THREE.MeshStandardMaterial({ color: 0xdccae3, roughness: 0.46 })
  );
  gFntCanopy.position.set(-31.78, 1.76, 10.65);
  gFntCanopy.castShadow = true;
  mosqueGroup.add(gFntCanopy);
  [-32.78, -30.78].forEach((px) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.66, 0.2), M.orangePad);
    pad.position.set(px, 0.83, 10.24);
    pad.castShadow = true;
    mosqueGroup.add(pad);
  });

  // Small Lilac Hooded Trash Bin right beside the West orange pillar of the drinking fountain (Photo 962!)
  const fntBinBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.56, 10), lilacBinMat);
  fntBinBody.position.set(-33.18, 0.28, 10.68);
  mosqueGroup.add(fntBinBody);
  const fntBinDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    lilacBinMat
  );
  fntBinDome.position.set(-33.18, 0.56, 10.68);
  mosqueGroup.add(fntBinDome);

  // Basketball Hoop mounted cleanly at far-West end of Mosque North Face (X = -38.35, Photo 962 & 965 — ZERO overlap!)
  const mbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.55, 8), M.orangePad);
  mbPole.position.set(-38.35, 1.275, 10.56);
  mbPole.castShadow = true;
  mosqueGroup.add(mbPole);
  const mbBoard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.78, 0.06), M.whiteMetal);
  mbBoard.position.set(-38.35, 2.52, 10.48);
  mbBoard.castShadow = true;
  mosqueGroup.add(mbBoard);
  const mbTargetOuter = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.02), M.redPipe);
  mbTargetOuter.position.set(-38.35, 2.38, 10.44);
  mosqueGroup.add(mbTargetOuter);
  const mbTargetInner = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.024), M.whiteMetal);
  mbTargetInner.position.set(-38.35, 2.38, 10.436);
  mosqueGroup.add(mbTargetInner);
  const mbRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.018, 6, 14),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 })
  );
  mbRim.rotation.x = Math.PI / 2;
  mbRim.position.set(-38.35, 2.26, 10.25);
  mosqueGroup.add(mbRim);
  const mbNetGeo = new THREE.CylinderGeometry(0.18, 0.11, 0.34, 12, 1, true);
  const mbNetUv = mbNetGeo.attributes.uv;
  for (let i = 0; i < mbNetUv.count; i++) {
    mbNetUv.setXY(i, mbNetUv.getX(i) * 3.0, mbNetUv.getY(i) * 1.4);
  }
  const mbNet = new THREE.Mesh(mbNetGeo, M.netWhite);
  mbNet.position.set(-38.35, 2.09, 10.25);
  mosqueGroup.add(mbNet);

  // West Face of Mosque (X = -39.2, facing West -X into Girls' Courtyard — exact match to Photo 971!)
  const wCenterBand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.95, 0.62), portalMat);
  wCenterBand.position.set(-39.24, 3.4, 16.45);
  mosqueGroup.add(wCenterBand);

  // Arched Upper Window on Elevated NW Tower West Face (Z = 13.2, Y = 6.85)
  const towerArchWin = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.52), archWinMat);
  towerArchWin.rotation.y = -Math.PI / 2;
  towerArchWin.position.set(-39.24, 6.85, 13.2);
  mosqueGroup.add(towerArchWin);

  // Two Arched Upper & Two Lower Tiled Windows on SW Mosque West Face (Z = 18.1, 19.75)
  [18.1, 19.75].forEach((wz) => {
    const upArch = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.46), archWinMat);
    upArch.rotation.y = -Math.PI / 2;
    upArch.position.set(-39.24, 4.72, wz);
    mosqueGroup.add(upArch);

    const lowTileFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.64, 1.28), portalMat);
    lowTileFrame.position.set(-39.24, 2.65, wz);
    mosqueGroup.add(lowTileFrame);

    const lowWin = createFramedBarredWindow(0.92, 1.32, M, 4);
    lowWin.rotation.y = -Math.PI / 2;
    lowWin.position.set(-39.28, 2.65, wz);
    mosqueGroup.add(lowWin);
  });

  // Girls' Side Mosque Elevated Entrance Doorway & Walkable Purple-Railed Stairs (X: -41.4..-39.2, Z: 11.4..13.2)
  const gMosqueDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.38, 1.42), portalMat);
  gMosqueDoorFrame.position.set(-39.24, 2.29, 12.3);
  mosqueGroup.add(gMosqueDoorFrame);
  const gMosqueDoor = createFramedBarredWindow(1.06, 2.08, M, 4);
  gMosqueDoor.rotation.y = -Math.PI / 2;
  gMosqueDoor.position.set(-39.29, 2.18, 12.3);
  mosqueGroup.add(gMosqueDoor);

  const gStepCount = 6;
  const gStepD = 2.2 / gStepCount;
  for (let s = 0; s < gStepCount; s++) {
    const sh = ((s + 1) / gStepCount) * 1.1;
    const st = new THREE.Mesh(new THREE.BoxGeometry(gStepD + 0.015, sh, 1.8), M.concrete);
    st.position.set(-41.4 + (s + 0.5) * gStepD, sh / 2, 12.3);
    st.castShadow = true;
    st.receiveShadow = true;
    mosqueGroup.add(st);
  }
  mosqueGroup.add(
    createStairRailing(new THREE.Vector3(-41.4, 0.06, 11.46), new THREE.Vector3(-39.3, 1.1, 11.46), 0.88, 3, purpleMetalMat)
  );
  mosqueGroup.add(
    createStairRailing(new THREE.Vector3(-41.4, 0.06, 13.14), new THREE.Vector3(-39.3, 1.1, 13.14), 0.88, 3, purpleMetalMat)
  );

  // 3 Colorful 3-Seater Benches tucked neatly along Mosque West Plinth (Photo 971: green/red/yellow!)
  const benchColors = [0x15803d, 0xb91c1c, 0xdca508];
  [15.3, 17.5, 19.7].forEach((bz, bi) => {
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.08, 1.38),
      new THREE.MeshStandardMaterial({ color: benchColors[bi % 3], roughness: 0.5 })
    );
    seat.position.set(-39.62, 0.44, bz);
    mosqueGroup.add(seat);
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.44, 1.38),
      new THREE.MeshStandardMaterial({ color: benchColors[(bi + 1) % 3], roughness: 0.5 })
    );
    back.position.set(-39.42, 0.68, bz);
    mosqueGroup.add(back);
    [-0.56, 0.56].forEach((dz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.06), M.darkMetal);
      leg.position.set(-39.62, 0.21, bz + dz);
      mosqueGroup.add(leg);
    });
    [-0.36, 0.36].forEach((dz, idx) => {
      seats.push({
        id: seats.length,
        row: 0,
        col: idx,
        side: 'south',
        x: -39.62,
        y: 0,
        z: bz + dz,
        aisleX: -40.55,
        aisleZ: bz + dz,
        yaw: Math.PI / 2,
        label: 'نیمکت کنار نمازخانه',
        sitEyeHeight: 1.02,
        triggersPortal: false,
      });
    });
  });

  group.add(mosqueGroup);

  // =========================================================================
  // B. GUARDHOUSE, FRONT ENTRANCE GATE, UTILITY ROOM (BITA) & RESTROOMS
  //    (Zero overlap — exact butt joints matching Photo 31!)
  // =========================================================================
  // Guardhouse (X: -27.4..-23.8, Z: 21.2..24.2)
  const guardRoom = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.1, 3.0), M.brick);
  guardRoom.position.set(-25.6, 1.55, 22.7);
  guardRoom.castShadow = true;
  guardRoom.receiveShadow = true;
  group.add(guardRoom);

  const guardFrieze = new THREE.Mesh(new THREE.BoxGeometry(3.68, 0.4, 3.08), M.mosqueTile);
  guardFrieze.position.set(-25.6, 2.95, 22.7);
  group.add(guardFrieze);

  const guardWin = createFramedBarredWindow(1.1, 1.25, M, 3);
  guardWin.rotation.y = Math.PI / 2;
  guardWin.position.set(-23.8, 1.65, 22.4);
  group.add(guardWin);

  // Cream Double-Leaf Front School Gate (X: -23.8..-20.2, Z: 23.7..24.3)
  const gateArch = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 0.6), M.brick);
  gateArch.position.set(-22.0, 3.15, 24.0);
  gateArch.castShadow = true;
  group.add(gateArch);

  const gateFrieze = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.36, 0.66), M.mosqueTile);
  gateFrieze.position.set(-22.0, 3.45, 24.0);
  group.add(gateFrieze);

  const gateLeafMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.52 });
  const gateBody = new THREE.Mesh(new THREE.BoxGeometry(3.56, 2.7, 0.16), gateLeafMat);
  gateBody.position.set(-22.0, 1.35, 24.0);
  gateBody.castShadow = true;
  group.add(gateBody);

  const gateSplit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.7, 0.2), M.darkMetal);
  gateSplit.position.set(-22.0, 1.35, 24.0);
  group.add(gateSplit);

  // Utility Room with BITA White Double Door & Red Goodbin (X: -20.2..-17.6, Z: 22.8..25.6)
  const utilRoom = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.1, 2.8), M.brick);
  utilRoom.position.set(-18.9, 1.55, 24.2);
  utilRoom.castShadow = true;
  utilRoom.receiveShadow = true;
  group.add(utilRoom);

  const bitaDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 2.15),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.bitaDoor, roughness: 0.45 })
  );
  bitaDoor.rotation.y = -Math.PI / 2;
  bitaDoor.position.set(-20.24, 1.15, 23.65);
  group.add(bitaDoor);

  // Red "Goodbin" Trash Bin neatly beside Utility Room
  const goodbin = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.86, 0.54),
    new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.46 })
  );
  goodbin.position.set(-19.55, 0.43, 22.35);
  goodbin.castShadow = true;
  group.add(goodbin);
  const goodbinLid = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.58), M.darkMetal);
  goodbinLid.position.set(-19.55, 0.9, 22.35);
  group.add(goodbinLid);

  // South Restroom Block (X: -17.6..2.0, Z: 23.3..25.6) — carved around 3 REAL 1.45m-deep recessed tiled open restroom vestibules!
  const restroomBack = new THREE.Mesh(new THREE.BoxGeometry(19.6, 3.2, 0.9), M.brick);
  restroomBack.position.set(-7.8, 1.6, 25.15);
  restroomBack.castShadow = true;
  restroomBack.receiveShadow = true;
  group.add(restroomBack);

  const restroomUpper = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.9, 1.42), M.brick);
  restroomUpper.position.set(-7.8, 2.75, 24.01);
  restroomUpper.castShadow = true;
  restroomUpper.receiveShadow = true;
  group.add(restroomUpper);

  // Solid brick piers between the 3 open restroom doorways (X = -15.0, -10.5, -4.6; each opening 1.44m wide)
  const rrPiers: Array<[number, number]> = [
    [-17.6, -15.72],
    [-14.28, -11.22],
    [-9.78, -5.32],
    [-3.88, 2.0],
  ];
  rrPiers.forEach(([x0, x1]) => {
    const w = x1 - x0;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(w, 2.3, 1.42), M.brick);
    pier.position.set((x0 + x1) / 2, 1.15, 24.01);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);
  });

  const restroomCoping = new THREE.Mesh(new THREE.BoxGeometry(19.62, 0.12, 2.38), M.stoneCurb);
  restroomCoping.position.set(-7.8, 3.26, 24.45);
  group.add(restroomCoping);

  // Real 3D Recessed Tiled Open Restroom Alcoves (white glazed ceramic walls, warm ceiling lamp, stall door, mirror & sink!)
  const tileWallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.corridorTile, roughness: 0.34, metalness: 0.06 });
  const tileFloorMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.44 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.08 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcbe4f9, roughness: 0.08, metalness: 0.72 });
  const stallDoorMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.38, metalness: 0.18 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff4d6,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const wcPlaqueMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.techSign, roughness: 0.45 });

  [-15.0, -10.5, -4.6].forEach((rx) => {
    const alcoveG = new THREE.Group();
    alcoveG.position.set(rx, 0, 23.3);

    // Tiled floor & warm white ceiling inside the 1.40m deep vestibule
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.06, 1.44), tileFloorMat);
    floor.position.set(0, 0.03, 0.7);
    alcoveG.add(floor);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.06, 1.44), ceramicMat);
    ceil.position.set(0, 2.27, 0.7);
    alcoveG.add(ceil);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.16), lampGlowMat);
    lamp.position.set(0, 2.22, 0.65);
    alcoveG.add(lamp);

    // Tiled interior back & side walls
    const backTile = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 2.28), tileWallMat);
    backTile.rotation.y = Math.PI;
    backTile.position.set(0, 1.14, 1.38);
    alcoveG.add(backTile);
    [-0.71, 0.71].forEach((sx) => {
      const sideTile = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 2.28), tileWallMat);
      sideTile.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      sideTile.position.set(sx, 1.14, 0.7);
      alcoveG.add(sideTile);
    });

    // Recessed blue aluminum stall door at rear right + ceramic washbasin, chrome faucet & mirror on left wall!
    const stallDoor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.96, 0.05), stallDoorMat);
    stallDoor.position.set(0.22, 1.02, 1.32);
    alcoveG.add(stallDoor);
    const stallHandle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.04), M.chrome);
    stallHandle.position.set(-0.08, 0.98, 1.28);
    alcoveG.add(stallHandle);

    const basin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.44), ceramicMat);
    basin.position.set(-0.54, 0.86, 0.66);
    alcoveG.add(basin);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.76, 8), ceramicMat);
    ped.position.set(-0.56, 0.42, 0.66);
    alcoveG.add(ped);
    const faucet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.03), M.chrome);
    faucet.position.set(-0.62, 0.98, 0.66);
    alcoveG.add(faucet);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.64, 0.46), mirrorMat);
    mirror.position.set(-0.68, 1.46, 0.66);
    alcoveG.add(mirror);

    // Clean stone doorway lintel + blue `سرویس بهداشتی` plaque above opening
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 0.22), M.stoneCurb);
    frameTop.position.set(0, 2.34, 0.0);
    alcoveG.add(frameTop);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.24), wcPlaqueMat);
    plaque.rotation.y = Math.PI;
    plaque.position.set(0, 2.62, -0.02);
    alcoveG.add(plaque);

    group.add(alcoveG);
  });

  // White paneled utility door right next to turquoise buffet gate (seen in Photo 15!)
  const whiteUtilDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.15, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xeff3f7, roughness: 0.42 })
  );
  whiteUtilDoor.position.set(0.65, 1.12, 23.26);
  group.add(whiteUtilDoor);
  const whiteUtilFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 0.2), M.stoneCurb);
  whiteUtilFrame.position.set(0.65, 2.25, 23.26);
  group.add(whiteUtilFrame);

  // Colorful Red/White/Blue/Yellow Painted Curb along Restroom Wall Base (Single Instanced Draw Call!)
  const southCurbColors = [
    new THREE.Color(0xb91c1c),
    new THREE.Color(0xf1f5f9),
    new THREE.Color(0x1d4ed8),
    new THREE.Color(0xdca508),
  ];
  const southCurbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
  const southCurbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 0.16, 0.24), southCurbMat, 20);
  southCurbInst.receiveShadow = true;
  const curbDummy = new THREE.Object3D();
  let curbIdx = 0;
  for (let ci = 0; ci < 20; ci++) {
    const cx = -16.8 + ci * 0.94;
    if (Math.abs(cx - -15.0) < 1.1) continue; // Keep clear of concrete entry slab
    curbDummy.position.set(cx, 0.08, 23.16);
    curbDummy.updateMatrix();
    southCurbInst.setMatrixAt(curbIdx, curbDummy.matrix);
    southCurbInst.setColorAt(curbIdx, southCurbColors[ci % 4]);
    curbIdx++;
  }
  southCurbInst.count = curbIdx;
  southCurbInst.instanceMatrix.needsUpdate = true;
  if (southCurbInst.instanceColor) southCurbInst.instanceColor.needsUpdate = true;
  southCurbInst.computeBoundingSphere();
  group.add(southCurbInst);

  // Concrete Entry Slab & Coiled Blue Garden Hose (matching Photo 30!)
  const hoseSlab = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 1.2), M.concrete);
  hoseSlab.position.set(-15.0, 0.07, 22.65);
  hoseSlab.receiveShadow = true;
  group.add(hoseSlab);

  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x1d68b8, roughness: 0.38 });
  for (let r = 0.22; r <= 0.44; r += 0.07) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 6, 18), hoseMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(-13.5, 0.075, 22.68);
    group.add(coil);
  }

  // South Perimeter Back Wall (X: -23.8..31.7, Z: 25.6..26.2 — strictly behind ALL structures!)
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(55.5, 3.2, 0.6), M.brick);
  southWall.position.set(3.95, 1.6, 25.9);
  southWall.castShadow = true;
  group.add(southWall);

  // =========================================================================
  // C. WEST PERIMETER WALL BEHIND FUTSAL PITCH + GREEN HEDGE & IVY SCREEN
  //    (X: -27.4..-26.8, Z: -22.2..11.2 — zero overlap with Mosque or Back Wall!)
  // =========================================================================
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.4, 33.4), M.brick);
  westWall.position.set(-27.1, 1.7, -5.5);
  westWall.castShadow = true;
  westWall.receiveShadow = true;
  group.add(westWall);

  // Upper artificial green ivy panel mounted cleanly on East face of West Wall (X = -26.72)
  const westIvy = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.05, 24.5), M.ivyWall);
  westIvy.position.set(-26.72, 2.38, -8.5);
  group.add(westIvy);

  // Neat trimmed evergreen hedge along base of West Wall (X: -26.8..-25.8, Z: -22.0..11.0)
  const westHedge = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 33.0), M.ivyWall);
  westHedge.position.set(-26.3, 0.55, -5.5);
  westHedge.castShadow = true;
  westHedge.receiveShadow = true;
  group.add(westHedge);

  // =========================================================================
  // D. DISTANT SHIRAZ HORIZON BUILDINGS & ZAGROS MOUNTAIN RIDGE (Lightweight!)
  // =========================================================================
  const distantMat = new THREE.MeshStandardMaterial({ color: 0xbac2cb, map: T.distantFacade, roughness: 0.92 });
  const distantLight = new THREE.MeshStandardMaterial({ color: 0xefe9dd, map: T.distantFacade, roughness: 0.92 });
  const distantWarm = new THREE.MeshStandardMaterial({ color: 0xe3d7c3, map: T.distantFacade, roughness: 0.94 });

  // 1. Tall White Hospital Building East-North-East ("بیمارستان امتیاز" seen in Photos 1, 16, 32)
  const hospGroup = new THREE.Group();
  hospGroup.position.set(58, 0, -18);
  const bgHospital = new THREE.Mesh(new THREE.BoxGeometry(18, 22, 14), distantLight);
  bgHospital.position.y = 11;
  hospGroup.add(bgHospital);
  const hospCrown = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.8, 14.4), M.stoneCurb);
  hospCrown.position.y = 22.2;
  hospGroup.add(hospCrown);
  // Iconic red steel rooftop sign frame (seen at top of hospital in Photo 1 & 16!)
  const hospSignBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 1.8, 10.5),
    new THREE.MeshStandardMaterial({ color: 0xb93838, roughness: 0.65 })
  );
  hospSignBar.position.set(-8.6, 23.4, 0);
  hospGroup.add(hospSignBar);
  group.add(hospGroup);

  // 2. Gray Concrete Multi-Story Building East-South-East (seen behind Stone Fountain in Photos 1, 2, 17!)
  const eastAptGroup = new THREE.Group();
  eastAptGroup.position.set(54, 0, 16);
  const bgEastApt = new THREE.Mesh(new THREE.BoxGeometry(16, 19.5, 14.5), distantMat);
  bgEastApt.position.y = 9.75;
  eastAptGroup.add(bgEastApt);
  // Rooftop mechanical tower & turquoise cooling grille seen in Photos 2 & 14!
  const roofTower = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 4.5), distantMat);
  roofTower.position.set(-2.5, 21.1, -3.2);
  eastAptGroup.add(roofTower);
  const roofTurqScreen = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 3.6, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x3895ab, roughness: 0.6 })
  );
  roofTurqScreen.position.set(-4.8, 21.3, 4.6);
  eastAptGroup.add(roofTurqScreen);
  group.add(eastAptGroup);

  // 3. Distant Shiraz Residential Silhouettes & Background Construction Cranes (safely outside Girls' High School West wall X=-102!)
  const bgWestApt = new THREE.Mesh(new THREE.BoxGeometry(14, 14.5, 22), distantWarm);
  bgWestApt.position.set(-126, 7.25, 2);
  group.add(bgWestApt);

  const bgSouthApt = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 12), distantWarm);
  bgSouthApt.position.set(-14, 6, 58);
  group.add(bgSouthApt);

  const bgGirlsSouthApt = new THREE.Mesh(new THREE.BoxGeometry(26, 13.5, 14), distantMat);
  bgGirlsSouthApt.position.set(-56, 6.75, 56);
  group.add(bgGirlsSouthApt);

  // Iconic Shiraz Horizon Tower Crane Silhouettes seen behind Girls' South Annex & High School SW corner
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xc29842, roughness: 0.65, metalness: 0.35 });
  [
    [-118, 30, 28, 0.45],
    [-42, 56, 24, -0.35],
  ].forEach(([cx, cz, ch, rot]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    cg.rotation.y = rot;
    const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, ch, 1.1), craneMat);
    mast.position.y = ch / 2;
    cg.add(mast);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(22, 0.9, 0.9), craneMat);
    jib.position.set(5.5, ch - 0.8, 0);
    cg.add(jib);
    group.add(cg);
  });

  // 4. Sculpted Shiraz Zagros Mountain Horizon Silhouette (Single Draw Call centered across all 3 campuses!)
  const mtRadius = 210;
  const mtGeo = new THREE.CylinderGeometry(mtRadius, mtRadius, 36, 72, 1, true);
  const mtPos = mtGeo.attributes.position;
  for (let i = 0; i < mtPos.count; i++) {
    const y = mtPos.getY(i);
    if (y > 0) {
      const vx = mtPos.getX(i);
      const vz = mtPos.getZ(i);
      const ang = Math.atan2(vz, vx);
      // Natural undulating Zagros ridgeline visible behind Shiraz school yards
      const ridge =
        Math.sin(ang * 3.0 + 0.5) * 6.5 +
        Math.sin(ang * 7.0 - 1.1) * 3.8 +
        Math.cos(ang * 13.0 + 0.8) * 1.9 +
        Math.sin(ang * 21.0) * 0.9;
      mtPos.setY(i, Math.max(4.5, 13.0 + ridge));
    } else {
      mtPos.setY(i, -4.0);
    }
  }
  mtGeo.computeVertexNormals();
  const mountainRing = new THREE.Mesh(
    mtGeo,
    new THREE.MeshBasicMaterial({
      color: 0x9ab0c7,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.72,
      fog: true,
      depthWrite: false,
    })
  );
  mountainRing.position.set(-32, 0, 0);
  group.add(mountainRing);

  const seatHitboxMesh = buildSeatHitboxMesh(seats, 'mosque_bench_seat_hitboxes');
  if (seatHitboxMesh) {
    group.add(seatHitboxMesh);
  }

  scene.add(group);
  return { seats, seatHitboxMesh };
}

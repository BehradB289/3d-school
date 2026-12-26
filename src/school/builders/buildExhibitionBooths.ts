import * as THREE from 'three';
import {
  BOOTH_DEPTH,
  BOOTH_WIDTH,
  BOYS_EXHIBITION_BOOTHS,
  EXHIBITION_ARCHWAYS,
  GIRLS_EXHIBITION_BOOTHS,
  GIRLS_HS_EXHIBITION_BOOTHS,
  SCHOOL_DIVISION_META,
} from '../exhibitionProjects';
import type { ExhibitionArchwayConfig, ExhibitionBoothPlacement } from '../types';

export interface ExhibitionBuildResult {
  boysGroup: THREE.Group;
  girlsGroup: THREE.Group;
  girlsHsGroup: THREE.Group;
  boysHitboxMesh: THREE.InstancedMesh;
  girlsHitboxMesh: THREE.InstancedMesh;
  girlsHsHitboxMesh: THREE.InstancedMesh;
  screenMaterials: THREE.MeshStandardMaterial[];
  textures: THREE.Texture[];
}

function wrapPersianText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = '';

  for (let i = 0; i < words.length; i++) {
    const candidate = cur ? `${cur} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= maxWidth || !cur) {
      cur = candidate;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let clipped = rest;
        while (clipped.length > 4 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1).trimEnd();
        }
        lines.push(clipped.length < rest.length ? `${clipped}…` : clipped);
        return lines;
      }
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

/**
 * Generates a subtle woven tablecloth fabric texture with soft vertical drapery pleats.
 */
function createTableclothTexture(aniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x++) {
    const fold = Math.sin((x / 256) * Math.PI * 10) * 14 + Math.cos((x / 256) * Math.PI * 22) * 5;
    const v = Math.max(198, Math.min(252, Math.round(232 + fold)));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, 256);
  }

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.18)');
  grad.addColorStop(0.14, 'rgba(255,255,255,0)');
  grad.addColorStop(0.82, 'rgba(0,0,0,0.03)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(aniso, 4);
  return tex;
}

/**
 * Soft contact shadow radial texture for crisp table grounding.
 */
function createSoftShadowTex(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(8, 15, 28, 0.50)');
  g.addColorStop(0.65, 'rgba(8, 15, 28, 0.24)');
  g.addColorStop(1, 'rgba(8, 15, 28, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Packs up to 30 sleek luminous monitor screens into one crisp 6x5 Canvas Atlas (3072x1536, each cell 512x307 = 1.667:1).
 * Rounded glass-bezel card UI styling makes every booth look like a modern interactive exhibition display!
 */
function createMonitorAtlasTexture(
  booths: ExhibitionBoothPlacement[],
  cols: number,
  rows: number,
  aniso: number
): THREE.CanvasTexture {
  const cellW = 512;
  const cellH = 307;
  const width = cols * cellW;
  const height = rows * cellH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070c17';
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < booths.length && i < cols * rows; i++) {
    const { project } = booths[i];
    const divMeta = SCHOOL_DIVISION_META[project.schoolDivision];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const ox = col * cellW;
    const oy = row * cellH;
    const pad = 20;

    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, cellW, cellH);
    ctx.clip();

    // Sleek crisp light-glass digital display UI background
    const bgGrad = ctx.createLinearGradient(ox, oy, ox + cellW, oy + cellH);
    bgGrad.addColorStop(0, '#f8fafc');
    bgGrad.addColorStop(0.6, '#ffffff');
    bgGrad.addColorStop(1, '#e8eef7');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(ox, oy, cellW, cellH);

    // Subtle soft ambient accent glow in top-left corner of display
    const glow = ctx.createRadialGradient(ox + 60, oy + 70, 10, ox + 60, oy + 70, 180);
    glow.addColorStop(0, `${project.primaryHex || divMeta.accentHex}28`);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ox, oy, cellW, cellH);

    // Top school-division metallic header bar
    const headerH = 66;
    const hdrGrad = ctx.createLinearGradient(ox, oy, ox + cellW, oy + headerH);
    hdrGrad.addColorStop(0, divMeta.bannerBgHex);
    hdrGrad.addColorStop(1, divMeta.skirtHex);
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(ox, oy, cellW, headerH);

    // Glowing luminous divider stripe
    const rimGrad = ctx.createLinearGradient(ox, oy + headerH, ox + cellW, oy + headerH);
    rimGrad.addColorStop(0, divMeta.trimHex);
    rimGrad.addColorStop(0.5, project.primaryHex || divMeta.accentHex);
    rimGrad.addColorStop(1, divMeta.trimHex);
    ctx.fillStyle = rimGrad;
    ctx.fillRect(ox, oy + headerH, cellW, 6);

    // Header school label & category (RTL)
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(divMeta.shortLabel, ox + cellW / 2, oy + 24);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '600 15px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(`${project.categoryLabel}  •  ${project.badgeLabel}`, ox + cellW / 2, oy + 49);

    // Project Title
    ctx.fillStyle = '#0b1324';
    ctx.font = '800 24px Vazirmatn, Tahoma, sans-serif';
    const titleLines = wrapPersianText(ctx, project.title, cellW - pad * 2.2, 2);
    let yCur = oy + headerH + 34;
    for (const line of titleLines) {
      ctx.fillText(line, ox + cellW / 2, yCur);
      yCur += 30;
    }

    // Subtitle / Hook
    ctx.fillStyle = '#334155';
    ctx.font = '500 16px Vazirmatn, Tahoma, sans-serif';
    const subLines = wrapPersianText(ctx, project.subtitle, cellW - pad * 2.4, 2);
    yCur += 4;
    for (const line of subLines) {
      ctx.fillText(line, ox + cellW / 2, yCur);
      yCur += 22;
    }

    // Subtle UI divider
    ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
    ctx.fillRect(ox + 28, oy + cellH - 76, cellW - 56, 2);

    // Author
    ctx.fillStyle = divMeta.bannerBgHex;
    ctx.font = '700 17px Vazirmatn, Tahoma, sans-serif';
    const authorLine = wrapPersianText(ctx, `پژوهشگر: ${project.author}`, cellW - pad * 2, 1)[0];
    ctx.fillText(authorLine, ox + cellW / 2, oy + cellH - 54);

    // Sleek rounded pill CTA strip at bottom of screen
    const pillX = ox + 36;
    const pillY = oy + cellH - 37;
    const pillW = cellW - 72;
    const pillH = 27;
    ctx.fillStyle = divMeta.skirtHex;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 10);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('کلیک برای مشاهده پروژه و نمایشگاه ۲بعدی', ox + cellW / 2, pillY + pillH / 2 + 1);

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(aniso, 8);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a high-DPI Persian overhead archway banner texture (1536x192 = exact 8:1 aspect ratio).
 */
function createArchBannerTexture(arch: ExhibitionArchwayConfig, aniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1536, 192);
  grad.addColorStop(0, arch.primaryHex);
  grad.addColorStop(0.5, SCHOOL_DIVISION_META[arch.division].skirtHex);
  grad.addColorStop(1, arch.primaryHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1536, 192);

  ctx.fillStyle = arch.accentHex;
  ctx.fillRect(0, 0, 1536, 8);
  ctx.fillRect(0, 178, 1536, 14);

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(36, 36, 12, 114);
  ctx.fillRect(1488, 36, 12, 114);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(arch.title, 768, 72);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 27px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(arch.subtitle, 768, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(aniso, 8);
  return tex;
}

function createAtlasScreenGeometry(
  localIdx: number,
  cols: number,
  rows: number,
  width: number,
  height: number
): THREE.PlaneGeometry {
  const col = localIdx % cols;
  const row = Math.floor(localIdx / cols);
  const eps = 0.003;
  const u0 = col / cols + eps;
  const u1 = (col + 1) / cols - eps;
  const v1 = 1 - row / rows - eps;
  const v0 = 1 - (row + 1) / rows + eps;

  const geo = new THREE.PlaneGeometry(width, height);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  uv.setXY(0, u0, v1);
  uv.setXY(1, u1, v1);
  uv.setXY(2, u0, v0);
  uv.setXY(3, u1, v0);
  uv.needsUpdate = true;
  return geo;
}

interface CampusSectionMaterials {
  skirtMat: THREE.MeshStandardMaterial;
  tabletopMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  metalFrameMat: THREE.MeshStandardMaterial;
  anodizedSilverMat: THREE.MeshStandardMaterial;
  glowStripMat: THREE.MeshStandardMaterial;
  contactMat: THREE.MeshBasicMaterial;
}

/**
 * Builds one campus's complete exhibition booths (Boys: 29 booths; Girls: 21 booths)
 * into an isolated THREE.Group so Girls' School booths are 100% culled when in Boys' Yard!
 */
function buildCampusBoothSection(
  name: string,
  booths: ExhibitionBoothPlacement[],
  archways: ExhibitionArchwayConfig[],
  sharedMats: CampusSectionMaterials,
  maxAnisotropy: number,
  textures: THREE.Texture[],
  screenMaterials: THREE.MeshStandardMaterial[]
): { group: THREE.Group; hitboxMesh: THREE.InstancedMesh } {
  const group = new THREE.Group();
  group.name = name;
  const count = booths.length;

  // ---------------------------------------------------------------------------
  // 1. Sleek Modern Exhibition Tables & Studio-Display Curved-Look Monitors
  //    - Brushed silver anodized back shell + rear school-color LED accent bar
  //      (looks awesome from BOTH front aisle AND rear Basketball/Futsal courts!)
  //    - Central tapered aluminum Studio-Display pedestal stand (ZERO side struts!)
  // ---------------------------------------------------------------------------
  const skirtGeo = new THREE.BoxGeometry(BOOTH_WIDTH - 0.04, 0.74, BOOTH_DEPTH - 0.06);
  const tabletopGeo = new THREE.BoxGeometry(BOOTH_WIDTH, 0.045, BOOTH_DEPTH);
  const trimGeo = new THREE.BoxGeometry(BOOTH_WIDTH + 0.012, 0.048, BOOTH_DEPTH + 0.012);
  const legGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.77, 8);
  const contactGeo = new THREE.PlaneGeometry(BOOTH_WIDTH + 0.34, BOOTH_DEPTH + 0.34);

  // Sleek slim monitor chassis + silver rear curved-profile shell + glowing LED accent bars
  const monitorBezelGeo = new THREE.BoxGeometry(1.14, 0.70, 0.028);
  const monitorBackShellGeo = new THREE.BoxGeometry(1.10, 0.66, 0.026);
  const monitorBackLedGeo = new THREE.BoxGeometry(0.86, 0.036, 0.014);
  const monitorChinGeo = new THREE.BoxGeometry(1.14, 0.036, 0.032);
  const standNeckGeo = new THREE.BoxGeometry(0.11, 0.30, 0.036);
  const standBaseGeo = new THREE.BoxGeometry(0.32, 0.016, 0.18);
  const hitboxGeo = new THREE.BoxGeometry(BOOTH_WIDTH + 0.04, 1.66, BOOTH_DEPTH + 0.08);

  const skirtMesh = new THREE.InstancedMesh(skirtGeo, sharedMats.skirtMat, count);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;

  const tabletopMesh = new THREE.InstancedMesh(tabletopGeo, sharedMats.tabletopMat, count);
  tabletopMesh.castShadow = true;
  tabletopMesh.receiveShadow = true;

  const trimMesh = new THREE.InstancedMesh(trimGeo, sharedMats.trimMat, count);
  trimMesh.receiveShadow = true;

  const legMesh = new THREE.InstancedMesh(legGeo, sharedMats.metalFrameMat, count * 4);
  const contactMesh = new THREE.InstancedMesh(contactGeo, sharedMats.contactMat, count);
  contactMesh.renderOrder = 1;

  const monitorBezelMesh = new THREE.InstancedMesh(monitorBezelGeo, sharedMats.metalFrameMat, count);
  monitorBezelMesh.castShadow = true;
  monitorBezelMesh.receiveShadow = true;

  const monitorBackShellMesh = new THREE.InstancedMesh(
    monitorBackShellGeo,
    sharedMats.anodizedSilverMat,
    count
  );
  monitorBackShellMesh.castShadow = true;
  monitorBackShellMesh.receiveShadow = true;

  const monitorBackLedMesh = new THREE.InstancedMesh(
    monitorBackLedGeo,
    sharedMats.glowStripMat,
    count
  );

  const monitorChinMesh = new THREE.InstancedMesh(
    monitorChinGeo,
    sharedMats.anodizedSilverMat,
    count
  );

  const standNeckMesh = new THREE.InstancedMesh(standNeckGeo, sharedMats.anodizedSilverMat, count);
  standNeckMesh.castShadow = true;

  const standBaseMesh = new THREE.InstancedMesh(standBaseGeo, sharedMats.anodizedSilverMat, count);
  standBaseMesh.receiveShadow = true;

  const hitboxMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });
  const hitboxMesh = new THREE.InstancedMesh(hitboxGeo, hitboxMat, count);
  hitboxMesh.name = `${name}_hitboxes`;

  const dummy = new THREE.Object3D();
  const baseMat4 = new THREE.Matrix4();
  const localMat4 = new THREE.Matrix4();
  const finalMat4 = new THREE.Matrix4();
  const colorScratch = new THREE.Color();

  const laptopBooths: ExhibitionBoothPlacement[] = [];
  const spaceBooths: ExhibitionBoothPlacement[] = [];
  const labBooths: ExhibitionBoothPlacement[] = [];
  const dioramaBooths: ExhibitionBoothPlacement[] = [];
  const engBooths: ExhibitionBoothPlacement[] = [];

  for (let i = 0; i < count; i++) {
    const b = booths[i];
    const divMeta = SCHOOL_DIVISION_META[b.project.schoolDivision];

    if (b.project.propType === 'laptop') laptopBooths.push(b);
    else if (b.project.propType === 'space') spaceBooths.push(b);
    else if (b.project.propType === 'lab') labBooths.push(b);
    else if (b.project.propType === 'diorama') dioramaBooths.push(b);
    else engBooths.push(b);

    dummy.position.set(b.x, 0, b.z);
    dummy.rotation.set(0, b.facing, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baseMat4.copy(dummy.matrix);

    // Contact shadow
    dummy.position.set(0, 0.015, 0);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    contactMesh.setMatrixAt(i, finalMat4);

    // Draped tablecloth skirt
    dummy.position.set(0, 0.4, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    skirtMesh.setMatrixAt(i, finalMat4);
    colorScratch.set(divMeta.skirtHex);
    skirtMesh.setColorAt(i, colorScratch);

    // White laminated tabletop
    dummy.position.set(0, 0.7925, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    tabletopMesh.setMatrixAt(i, finalMat4);

    // Wrap-around school accent rim strip (looks crisp from ALL 4 sides!)
    dummy.position.set(0, 0.766, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    trimMesh.setMatrixAt(i, finalMat4);
    colorScratch.set(divMeta.trimHex);
    trimMesh.setColorAt(i, colorScratch);

    // 4 steel legs
    const lx = BOOTH_WIDTH / 2 - 0.06;
    const lz = BOOTH_DEPTH / 2 - 0.06;
    const legOffsets: Array<[number, number]> = [
      [-lx, -lz],
      [lx, -lz],
      [-lx, lz],
      [lx, lz],
    ];
    for (let l = 0; l < 4; l++) {
      dummy.position.set(legOffsets[l][0], 0.385, legOffsets[l][1]);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
      legMesh.setMatrixAt(i * 4 + l, finalMat4);
    }

    // Sleek Studio-Display Monitor Chassis (elevated cleanly on central pedestal at Y = 1.25m, gentle -0.08 rad tilt!)
    dummy.position.set(0, 1.26, -0.20);
    dummy.rotation.set(-0.08, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    monitorBezelMesh.setMatrixAt(i, finalMat4);

    // Brushed metallic aluminum rear shell (clean modern look from Basketball/Futsal side!)
    dummy.position.set(0, 1.26, -0.224);
    dummy.rotation.set(-0.08, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    monitorBackShellMesh.setMatrixAt(i, finalMat4);

    // Glowing school-colored rear LED accent bar on monitor back
    dummy.position.set(0, 1.44, -0.242);
    dummy.rotation.set(-0.08, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    monitorBackLedMesh.setMatrixAt(i, finalMat4);
    colorScratch.set(divMeta.trimHex);
    monitorBackLedMesh.setColorAt(i, colorScratch);

    // Sleek bottom silver aluminum chin bar
    dummy.position.set(0, 0.90, -0.172);
    dummy.rotation.set(-0.08, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    monitorChinMesh.setMatrixAt(i, finalMat4);

    // Central tapered aluminum monitor neck & weighted desk baseplate (100% BEHIND monitor, ZERO clipping!)
    dummy.position.set(0, 0.97, -0.248);
    dummy.rotation.set(-0.14, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    standNeckMesh.setMatrixAt(i, finalMat4);

    dummy.position.set(0, 0.823, -0.23);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    standBaseMesh.setMatrixAt(i, finalMat4);

    // Clickable hitbox
    dummy.position.set(0, 0.84, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    hitboxMesh.setMatrixAt(i, finalMat4);
  }

  [
    skirtMesh,
    tabletopMesh,
    trimMesh,
    legMesh,
    contactMesh,
    monitorBezelMesh,
    monitorBackShellMesh,
    monitorBackLedMesh,
    monitorChinMesh,
    standNeckMesh,
    standBaseMesh,
    hitboxMesh,
  ].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  group.add(
    contactMesh,
    skirtMesh,
    tabletopMesh,
    trimMesh,
    legMesh,
    monitorBezelMesh,
    monitorBackShellMesh,
    monitorBackLedMesh,
    monitorChinMesh,
    standNeckMesh,
    standBaseMesh,
    hitboxMesh
  );

  // ---------------------------------------------------------------------------
  // 2. Luminous Crisp Persian Monitor Screens (1 shared 6x5 Atlas per campus!)
  // ---------------------------------------------------------------------------
  const cols = 6;
  const rows = 5;
  const atlasTex = createMonitorAtlasTexture(booths, cols, rows, maxAnisotropy);
  textures.push(atlasTex);

  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: atlasTex,
    emissive: 0xffffff,
    emissiveMap: atlasTex,
    emissiveIntensity: 0.08,
    roughness: 0.62,
    metalness: 0.02,
  });
  screenMaterials.push(screenMat);

  for (let i = 0; i < count; i++) {
    const b = booths[i];
    const geo = createAtlasScreenGeometry(i, cols, rows, 1.08, 0.648);
    const mesh = new THREE.Mesh(geo, screenMat);

    dummy.position.set(b.x, 0, b.z);
    dummy.rotation.set(0, b.facing, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baseMat4.copy(dummy.matrix);

    // Flush +0.018m in front of bezel front face -> crisp glossy LCD display with ZERO Z-fighting!
    dummy.position.set(0, 1.26, -0.181);
    dummy.rotation.set(-0.08, 0, 0);
    dummy.updateMatrix();
    localMat4.copy(dummy.matrix);

    finalMat4.multiplyMatrices(baseMat4, localMat4);
    mesh.applyMatrix4(finalMat4);
    group.add(mesh);
  }

  // ---------------------------------------------------------------------------
  // 3. Lightweight Domain-Specific 3D Tabletop Props (Grounded at Y = 0.815!)
  // ---------------------------------------------------------------------------
  const deskY = 0.815;
  const setLocalInst = (
    mesh: THREE.InstancedMesh,
    idx: number,
    b: ExhibitionBoothPlacement,
    lx: number,
    ly: number,
    lz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1
  ) => {
    dummy.position.set(b.x, 0, b.z);
    dummy.rotation.set(0, b.facing, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baseMat4.copy(dummy.matrix);

    dummy.position.set(lx, ly, lz);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    finalMat4.multiplyMatrices(baseMat4, dummy.matrix);
    mesh.setMatrixAt(idx, finalMat4);
  };

  if (laptopBooths.length > 0) {
    const n = laptopBooths.length;
    const laptopBase = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.36, 0.018, 0.24),
      sharedMats.anodizedSilverMat,
      n
    );
    const laptopLid = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.36, 0.23, 0.014),
      sharedMats.metalFrameMat,
      n
    );
    const laptopScreen = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.33, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      n
    );
    const mouseMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.055, 0.022, 0.085),
      sharedMats.metalFrameMat,
      n
    );
    for (let i = 0; i < n; i++) {
      const b = laptopBooths[i];
      setLocalInst(laptopBase, i, b, -0.08, deskY + 0.009, 0.14, 0, 0.08, 0);
      setLocalInst(laptopLid, i, b, -0.09, deskY + 0.12, 0.02, -0.22, 0.08, 0);
      setLocalInst(laptopScreen, i, b, -0.088, deskY + 0.12, 0.03, -0.22, 0.08, 0);
      setLocalInst(mouseMesh, i, b, 0.22, deskY + 0.011, 0.16, 0, -0.1, 0);
      colorScratch.set(b.project.primaryHex || '#38bdf8');
      laptopScreen.setColorAt(i, colorScratch);
    }
    [laptopBase, laptopLid, laptopScreen, mouseMesh].forEach((m) => {
      m.castShadow = m !== laptopScreen;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
    group.add(laptopBase, laptopLid, laptopScreen, mouseMesh);
  }

  if (spaceBooths.length > 0) {
    const n = spaceBooths.length;
    const padMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.024, 14),
      sharedMats.metalFrameMat,
      n
    );
    const rocketBody = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.036, 0.044, 0.24, 12),
      sharedMats.tabletopMat,
      n
    );
    const rocketCone = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.038, 0.09, 12),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 }),
      n
    );
    const planetOrb = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.075, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }),
      n
    );
    const planetRing = new THREE.InstancedMesh(
      new THREE.TorusGeometry(0.115, 0.011, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }),
      n
    );
    const planetStem = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.01, 0.03, 0.12, 8),
      sharedMats.metalFrameMat,
      n
    );
    for (let i = 0; i < n; i++) {
      const b = spaceBooths[i];
      setLocalInst(padMesh, i, b, -0.24, deskY + 0.012, 0.14);
      setLocalInst(rocketBody, i, b, -0.24, deskY + 0.144, 0.14);
      setLocalInst(rocketCone, i, b, -0.24, deskY + 0.308, 0.14);
      setLocalInst(planetStem, i, b, 0.2, deskY + 0.06, 0.15);
      setLocalInst(planetOrb, i, b, 0.2, deskY + 0.175, 0.15);
      setLocalInst(planetRing, i, b, 0.2, deskY + 0.175, 0.15, 1.15, 0.25, 0.2);
    }
    [padMesh, rocketBody, rocketCone, planetOrb, planetRing, planetStem].forEach((m) => {
      m.castShadow = true;
      m.instanceMatrix.needsUpdate = true;
    });
    group.add(padMesh, rocketBody, rocketCone, planetOrb, planetRing, planetStem);
  }

  if (labBooths.length > 0) {
    const n = labBooths.length;
    const trayMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.1,
    });
    const trayMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.022, 0.14), trayMat, n);
    const tubeMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.19, 10),
      glassMat,
      n * 3
    );
    const flaskMesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.075, 0.18, 12),
      glassMat,
      n
    );
    const tubeColors = [0x38bdf8, 0x34d399, 0xf43f5e];
    for (let i = 0; i < n; i++) {
      const b = labBooths[i];
      setLocalInst(trayMesh, i, b, -0.14, deskY + 0.011, 0.15);
      for (let t = 0; t < 3; t++) {
        setLocalInst(tubeMesh, i * 3 + t, b, -0.22 + t * 0.08, deskY + 0.115, 0.15);
        colorScratch.setHex(tubeColors[t]);
        tubeMesh.setColorAt(i * 3 + t, colorScratch);
      }
      setLocalInst(flaskMesh, i, b, 0.2, deskY + 0.09, 0.15);
      colorScratch.set(b.project.primaryHex || '#a855f7');
      flaskMesh.setColorAt(i, colorScratch);
    }
    [trayMesh, tubeMesh, flaskMesh].forEach((m) => {
      m.castShadow = true;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
    group.add(trayMesh, tubeMesh, flaskMesh);
  }

  if (dioramaBooths.length > 0) {
    const n = dioramaBooths.length;
    const baseWood = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.42, 0.03, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.68 }),
      n
    );
    const grassMound = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.36, 0.036, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }),
      n
    );
    const specimenMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.068, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }),
      n
    );
    const miniTree = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.055, 0.15, 8),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 }),
      n
    );
    for (let i = 0; i < n; i++) {
      const b = dioramaBooths[i];
      setLocalInst(baseWood, i, b, 0, deskY + 0.015, 0.15);
      setLocalInst(grassMound, i, b, 0, deskY + 0.045, 0.15);
      setLocalInst(specimenMesh, i, b, -0.06, deskY + 0.11, 0.16, 0, 0.4, 0, 1.25, 0.9, 0.85);
      setLocalInst(miniTree, i, b, 0.12, deskY + 0.135, 0.13);
      colorScratch.set(b.project.primaryHex || '#f59e0b');
      specimenMesh.setColorAt(i, colorScratch);
    }
    [baseWood, grassMound, specimenMesh, miniTree].forEach((m) => {
      m.castShadow = true;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
    group.add(baseWood, grassMound, specimenMesh, miniTree);
  }

  if (engBooths.length > 0) {
    const n = engBooths.length;
    const deck = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.42, 0.026, 0.24),
      sharedMats.metalFrameMat,
      n
    );
    const towerA = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.052, 0.06, 0.19, 12),
      sharedMats.anodizedSilverMat,
      n
    );
    const coreGlow = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.14, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      n
    );
    const moduleBox = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.11, 0.13),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.25 }),
      n
    );
    for (let i = 0; i < n; i++) {
      const b = engBooths[i];
      setLocalInst(deck, i, b, 0, deskY + 0.013, 0.15);
      setLocalInst(towerA, i, b, -0.11, deskY + 0.12, 0.14);
      setLocalInst(coreGlow, i, b, 0.02, deskY + 0.095, 0.15);
      setLocalInst(moduleBox, i, b, 0.13, deskY + 0.08, 0.15);
      colorScratch.set(b.project.primaryHex || '#38bdf8');
      coreGlow.setColorAt(i, colorScratch);
    }
    [deck, towerA, coreGlow, moduleBox].forEach((m) => {
      m.castShadow = true;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
    group.add(deck, towerA, coreGlow, moduleBox);
  }

  // ---------------------------------------------------------------------------
  // 4. Overhead School Pavilion Archways for this Campus
  // ---------------------------------------------------------------------------
  const postGeo = new THREE.BoxGeometry(0.24, 3.85, 0.24);
  const footGeo = new THREE.BoxGeometry(0.42, 0.12, 0.42);
  const accentStripGeo = new THREE.BoxGeometry(0.26, 2.9, 0.07);

  for (const arch of archways) {
    const archGroup = new THREE.Group();
    archGroup.name = `exhibition_arch_${arch.id}`;

    const span = arch.xRight - arch.xLeft;
    const centerX = (arch.xLeft + arch.xRight) / 2;
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(arch.accentHex),
      emissive: new THREE.Color(arch.accentHex),
      emissiveIntensity: 0.25,
      roughness: 0.32,
      metalness: 0.2,
    });

    for (const px of [arch.xLeft, arch.xRight]) {
      const foot = new THREE.Mesh(footGeo, sharedMats.metalFrameMat);
      foot.position.set(px, 0.06, arch.z);
      foot.castShadow = true;
      foot.receiveShadow = true;
      archGroup.add(foot);

      const post = new THREE.Mesh(postGeo, sharedMats.anodizedSilverMat);
      post.position.set(px, 1.98, arch.z);
      post.castShadow = true;
      post.receiveShadow = true;
      archGroup.add(post);

      const strip = new THREE.Mesh(accentStripGeo, accentMat);
      strip.position.set(px, 1.72, arch.z + 0.11);
      archGroup.add(strip);
      const stripBack = new THREE.Mesh(accentStripGeo, accentMat);
      stripBack.position.set(px, 1.72, arch.z - 0.11);
      archGroup.add(stripBack);
    }

    const beamWidth = span + 0.48;
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(beamWidth, 1.02, 0.28),
      sharedMats.metalFrameMat
    );
    beam.position.set(centerX, 3.92, arch.z);
    beam.castShadow = true;
    archGroup.add(beam);

    const bannerTex = createArchBannerTexture(arch, maxAnisotropy);
    textures.push(bannerTex);
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bannerTex,
      emissive: 0xffffff,
      emissiveMap: bannerTex,
      emissiveIntensity: 0.05,
      roughness: 0.84,
      metalness: 0.0,
    });
    const bannerGeo = new THREE.PlaneGeometry(7.2, 0.9);

    const frontBanner = new THREE.Mesh(bannerGeo, bannerMat);
    frontBanner.position.set(centerX, 3.92, arch.z + 0.15);
    archGroup.add(frontBanner);

    const backBanner = new THREE.Mesh(bannerGeo, bannerMat);
    backBanner.position.set(centerX, 3.92, arch.z - 0.15);
    backBanner.rotation.y = Math.PI;
    archGroup.add(backBanner);

    group.add(archGroup);
  }

  return { group, hitboxMesh };
}

/**
 * Builds all 50 exhibition booths split cleanly into independent Boys' & Girls' Campus Groups
 * so Girls' School booths are 100% culled while standing in Boys' Yard (zero wasted GPU work!).
 */
export function buildExhibitionBooths(
  boysParent: THREE.Object3D,
  girlsParent: THREE.Object3D,
  girlsHsParent: THREE.Object3D,
  maxAnisotropy: number
): ExhibitionBuildResult {
  const textures: THREE.Texture[] = [];
  const screenMaterials: THREE.MeshStandardMaterial[] = [];

  const clothTex = createTableclothTexture(maxAnisotropy);
  const contactTex = createSoftShadowTex();
  textures.push(clothTex, contactTex);

  const sharedMats: CampusSectionMaterials = {
    skirtMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: clothTex,
      roughness: 0.82,
      metalness: 0.02,
    }),
    tabletopMat: new THREE.MeshStandardMaterial({
      color: 0xf7f4ee,
      roughness: 0.36,
      metalness: 0.06,
    }),
    trimMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.28,
    }),
    metalFrameMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.32,
      metalness: 0.65,
    }),
    anodizedSilverMat: new THREE.MeshStandardMaterial({
      color: 0xdbe4ef,
      roughness: 0.26,
      metalness: 0.68,
    }),
    glowStripMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    }),
    contactMat: new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  };

  const boysArchways = EXHIBITION_ARCHWAYS.filter((a) => a.division.startsWith('boys'));
  const girlsArchways = EXHIBITION_ARCHWAYS.filter((a) => a.division === 'girls-kids');
  const girlsHsArchways = EXHIBITION_ARCHWAYS.filter((a) => a.division === 'girls-secondary');

  const boysBuilt = buildCampusBoothSection(
    'boys_exhibition_booths',
    BOYS_EXHIBITION_BOOTHS,
    boysArchways,
    sharedMats,
    maxAnisotropy,
    textures,
    screenMaterials
  );
  boysParent.add(boysBuilt.group);

  const girlsBuilt = buildCampusBoothSection(
    'girls_exhibition_booths',
    GIRLS_EXHIBITION_BOOTHS,
    girlsArchways,
    sharedMats,
    maxAnisotropy,
    textures,
    screenMaterials
  );
  girlsParent.add(girlsBuilt.group);

  const girlsHsBuilt = buildCampusBoothSection(
    'girls_hs_exhibition_booths',
    GIRLS_HS_EXHIBITION_BOOTHS,
    girlsHsArchways,
    sharedMats,
    maxAnisotropy,
    textures,
    screenMaterials
  );
  girlsHsParent.add(girlsHsBuilt.group);

  return {
    boysGroup: boysBuilt.group,
    girlsGroup: girlsBuilt.group,
    girlsHsGroup: girlsHsBuilt.group,
    boysHitboxMesh: boysBuilt.hitboxMesh,
    girlsHitboxMesh: girlsBuilt.hitboxMesh,
    girlsHsHitboxMesh: girlsHsBuilt.hitboxMesh,
    screenMaterials,
    textures,
  };
}

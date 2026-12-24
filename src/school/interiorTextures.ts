import * as THREE from 'three';

export interface InteriorTextures {
  lobbyFloorTile: THREE.CanvasTexture;
  lobbyFloorBump: THREE.CanvasTexture;
  stairTurf: THREE.CanvasTexture;
  woodDado: THREE.CanvasTexture;
  whiteWallPanel: THREE.CanvasTexture;
  ceramicMainSign: THREE.CanvasTexture;
  ornateDoorPane: THREE.CanvasTexture;
  ledMarquee: THREE.CanvasTexture;
  avicennaDoor: THREE.CanvasTexture;
  avicennaPlaque: THREE.CanvasTexture;
  exitSign: THREE.CanvasTexture;
  wallClock: THREE.CanvasTexture;
  readingStationSign: THREE.CanvasTexture;
  pointsBanner: THREE.CanvasTexture;
  honorRollBanner: THREE.CanvasTexture;
  posterGallery: THREE.CanvasTexture;
  iranPennant: THREE.CanvasTexture;
  aquariumGlass: THREE.CanvasTexture;
  corridorTile: THREE.CanvasTexture;
  travertineRiser: THREE.CanvasTexture;
  aquariumWindow: THREE.CanvasTexture;
  parquetFloor: THREE.CanvasTexture;
  burgundyCurtain: THREE.CanvasTexture;
  acousticStripes: THREE.CanvasTexture;
  stageWoodApron: THREE.CanvasTexture;
  stagePlaque: THREE.CanvasTexture;
  hallBrick: THREE.CanvasTexture;
  hallPhotoFrame: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function makeTex(
  canvas: HTMLCanvasElement,
  aniso: number,
  repX = 1,
  repY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

export function createInteriorTextures(aniso: number): InteriorTextures {
  // 1. Lobby Mosaic Floor Tiles (cool gray tiles + scattered black & peach-terracotta accent squares)
  const [flC, flCtx] = makeCanvas(512, 512);
  const [flBC, flBCtx] = makeCanvas(256, 256);
  flCtx.fillStyle = '#a5aba9';
  flCtx.fillRect(0, 0, 512, 512);
  flBCtx.fillStyle = '#c8c8c8';
  flBCtx.fillRect(0, 0, 256, 256);

  // 8x8 tile pattern matching the iconic Shiraz school lobby floor
  const tileGrid = [
    [0, 1, 0, 0, 2, 0, 0, 1],
    [0, 0, 2, 0, 0, 1, 0, 0],
    [2, 0, 0, 1, 0, 0, 2, 0],
    [0, 0, 0, 0, 2, 0, 0, 0],
    [0, 2, 0, 0, 1, 0, 2, 0],
    [1, 0, 0, 2, 0, 0, 0, 1],
    [0, 0, 1, 0, 0, 2, 0, 0],
    [0, 2, 0, 0, 0, 0, 1, 0],
  ];
  const cell = 64;
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      const code = tileGrid[gy][gx];
      const base =
        code === 1
          ? '#242426'
          : code === 2
            ? '#d98c6e'
            : (gx + gy) % 2 === 0
              ? '#b4b9b8'
              : '#a9b0af';
      flCtx.fillStyle = base;
      flCtx.fillRect(gx * cell + 2, gy * cell + 2, cell - 4, cell - 4);
      // Subtle ceramic reflection sheen
      flCtx.fillStyle = 'rgba(255,255,255,0.06)';
      flCtx.fillRect(gx * cell + 4, gy * cell + 4, cell - 8, 12);
      // Grout lines
      flCtx.strokeStyle = '#6f7574';
      flCtx.lineWidth = 2;
      flCtx.strokeRect(gx * cell + 1, gy * cell + 1, cell - 2, cell - 2);

      flBCtx.strokeStyle = '#383838';
      flBCtx.lineWidth = 2;
      flBCtx.strokeRect(gx * 32 + 1, gy * 32 + 1, 30, 30);
    }
  }
  const lobbyFloorTile = makeTex(flC, aniso, 2.4, 4.6, true);
  const lobbyFloorBump = makeTex(flBC, aniso, 2.4, 4.6, false);

  // 2. Indoor Deep Olive-Forest Green Artificial Stair Turf (matches real stairwell photo)
  const [stC, stCtx] = makeCanvas(256, 128);
  const stGrad = stCtx.createLinearGradient(0, 0, 0, 128);
  stGrad.addColorStop(0, '#1e3e17');
  stGrad.addColorStop(0.55, '#274d1d');
  stGrad.addColorStop(1, '#193312');
  stCtx.fillStyle = stGrad;
  stCtx.fillRect(0, 0, 256, 128);
  let seed = 4219;
  const nextR = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 5200; i++) {
    const r = nextR();
    stCtx.fillStyle = r > 0.68 ? '#365e24' : r < 0.34 ? '#132a0d' : '#26491b';
    stCtx.fillRect(nextR() * 256, nextR() * 128, 2, 2);
  }
  const stairTurf = makeTex(stC, aniso, 3.2, 1, true);

  // 3. Lower Wall Vertical Fluted Dark-Brown Wood Wainscoting (matches photos!)
  const [wdC, wdCtx] = makeCanvas(256, 256);
  const slatW = 32;
  for (let sx = 0; sx < 256; sx += slatW) {
    const g = wdCtx.createLinearGradient(sx, 0, sx + slatW, 0);
    g.addColorStop(0, '#3e2314');
    g.addColorStop(0.15, '#663c24');
    g.addColorStop(0.55, '#59331e');
    g.addColorStop(0.88, '#4a2917');
    g.addColorStop(1, '#2b160c');
    wdCtx.fillStyle = g;
    wdCtx.fillRect(sx, 0, slatW, 256);
    // Fine vertical wood grain
    wdCtx.fillStyle = 'rgba(255,220,185,0.05)';
    wdCtx.fillRect(sx + 7, 0, 3, 256);
    wdCtx.fillStyle = 'rgba(20,8,2,0.14)';
    wdCtx.fillRect(sx + slatW - 3, 0, 3, 256);
  }
  const woodDado = makeTex(wdC, aniso, 5, 1, true);

  // 4. Upper Wall Vertical Fluted Off-White PVC Paneling (matches photos!)
  const [wpC, wpCtx] = makeCanvas(256, 256);
  wpCtx.fillStyle = '#ecebe5';
  wpCtx.fillRect(0, 0, 256, 256);
  for (let sx = 0; sx < 256; sx += 32) {
    const g = wpCtx.createLinearGradient(sx, 0, sx + 32, 0);
    g.addColorStop(0, '#dcdad2');
    g.addColorStop(0.12, '#f5f4ef');
    g.addColorStop(0.88, '#eceae3');
    g.addColorStop(1, '#ceccc2');
    wpCtx.fillStyle = g;
    wpCtx.fillRect(sx, 0, 32, 256);
    wpCtx.fillStyle = 'rgba(120,115,105,0.32)';
    wpCtx.fillRect(sx + 30, 0, 2, 256);
  }
  const whiteWallPanel = makeTex(wpC, aniso, 5, 1, true);

  // 5. Ornate Traditional Blue-and-Floral Ceramic Entrance Plaque (Photo 5866339892688785937!)
  const [cmC, cmCtx] = makeCanvas(768, 224);
  cmCtx.fillStyle = '#d3dfed';
  cmCtx.fillRect(0, 0, 768, 224);
  // Tile mosaic grid lines
  cmCtx.strokeStyle = 'rgba(20, 52, 118, 0.22)';
  cmCtx.lineWidth = 1.2;
  for (let x = 0; x < 768; x += 24) {
    cmCtx.beginPath();
    cmCtx.moveTo(x, 0);
    cmCtx.lineTo(x, 224);
    cmCtx.stroke();
  }
  for (let y = 0; y < 224; y += 24) {
    cmCtx.beginPath();
    cmCtx.moveTo(0, y);
    cmCtx.lineTo(768, y);
    cmCtx.stroke();
  }
  // Outer turquoise & cobalt arabesque border
  cmCtx.strokeStyle = '#153b75';
  cmCtx.lineWidth = 11;
  cmCtx.strokeRect(7, 7, 754, 210);
  cmCtx.strokeStyle = '#2d8db5';
  cmCtx.lineWidth = 4;
  cmCtx.strokeRect(16, 16, 736, 192);
  // Decorative corner floral rosettes
  const rosettePts = [
    [62, 56],
    [706, 56],
    [62, 168],
    [706, 168],
  ];
  rosettePts.forEach(([rx, ry]) => {
    cmCtx.fillStyle = '#184487';
    cmCtx.beginPath();
    cmCtx.arc(rx, ry, 24, 0, Math.PI * 2);
    cmCtx.fill();
    cmCtx.fillStyle = '#d97706';
    cmCtx.beginPath();
    cmCtx.arc(rx, ry, 11, 0, Math.PI * 2);
    cmCtx.fill();
    cmCtx.fillStyle = '#b91c1c';
    cmCtx.beginPath();
    cmCtx.arc(rx, ry, 5, 0, Math.PI * 2);
    cmCtx.fill();
  });
  // Central Persian Cobalt-Blue Medallion Cartouche
  cmCtx.fillStyle = '#0e2860';
  cmCtx.beginPath();
  cmCtx.moveTo(106, 112);
  cmCtx.quadraticCurveTo(146, 22, 228, 22);
  cmCtx.lineTo(540, 22);
  cmCtx.quadraticCurveTo(622, 22, 662, 112);
  cmCtx.quadraticCurveTo(622, 202, 540, 202);
  cmCtx.lineTo(228, 202);
  cmCtx.quadraticCurveTo(146, 202, 106, 112);
  cmCtx.closePath();
  cmCtx.fill();
  cmCtx.strokeStyle = '#7dd3fc';
  cmCtx.lineWidth = 4;
  cmCtx.stroke();

  cmCtx.fillStyle = '#ffffff';
  cmCtx.textAlign = 'center';
  cmCtx.textBaseline = 'middle';
  cmCtx.font = 'bold 29px Vazirmatn, Tahoma, sans-serif';
  cmCtx.fillText('مجتمع آموزشی دانشگاه علوم پزشکی شیراز', 384, 96, 470);
  cmCtx.fillStyle = '#fde68a';
  cmCtx.font = 'bold 21px Vazirmatn, Tahoma, sans-serif';
  cmCtx.fillText('ساختمان شماره (۲) • دبیرستان دوره اول پسرانه', 384, 154, 440);
  const ceramicMainSign = makeTex(cmC, aniso, 1, 1, true);

  // 6. Ornate White Wrought-Iron Scrollwork Entrance Glass Pane (Alpha-blended glass + bright white lattice)
  const [odC, odCtx] = makeCanvas(256, 256);
  // Soft tinted reflective glass base
  const glassG = odCtx.createLinearGradient(0, 0, 256, 256);
  glassG.addColorStop(0, 'rgba(165, 205, 232, 0.34)');
  glassG.addColorStop(0.5, 'rgba(220, 238, 250, 0.24)');
  glassG.addColorStop(1, 'rgba(115, 160, 192, 0.36)');
  odCtx.fillStyle = glassG;
  odCtx.fillRect(0, 0, 256, 256);

  // Outer white iron frame
  odCtx.strokeStyle = '#f8fafc';
  odCtx.lineWidth = 10;
  odCtx.strokeRect(10, 10, 236, 236);
  // Central vertical & horizontal bars + symmetrical ornamental scrollwork
  odCtx.lineWidth = 5;
  odCtx.beginPath();
  odCtx.moveTo(128, 12);
  odCtx.lineTo(128, 244);
  odCtx.moveTo(12, 128);
  odCtx.lineTo(244, 128);
  odCtx.stroke();
  // Symmetrical ornamental spirals in each quadrant
  const quadCenters = [
    [72, 72],
    [184, 72],
    [72, 184],
    [184, 184],
  ];
  quadCenters.forEach(([qx, qy]) => {
    odCtx.beginPath();
    odCtx.arc(qx, qy, 32, 0, Math.PI * 1.75);
    odCtx.stroke();
    odCtx.beginPath();
    odCtx.arc(qx, qy, 16, Math.PI * 0.4, Math.PI * 2.1);
    odCtx.stroke();
  });
  // Center diamond ornament
  odCtx.beginPath();
  odCtx.moveTo(128, 84);
  odCtx.lineTo(172, 128);
  odCtx.lineTo(128, 172);
  odCtx.lineTo(84, 128);
  odCtx.closePath();
  odCtx.stroke();
  const ornateDoorPane = makeTex(odC, aniso, 1, 1, true);

  // 7. Horizontal Entrance LED Scrolling Marquee
  const [lmC, lmCtx] = makeCanvas(512, 96);
  lmCtx.fillStyle = '#141921';
  lmCtx.fillRect(0, 0, 512, 96);
  // Dot matrix grid texture
  lmCtx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 8; y < 88; y += 8) {
    for (let x = 8; x < 504; x += 8) {
      lmCtx.fillRect(x, y, 3, 3);
    }
  }
  lmCtx.fillStyle = '#fb7185';
  lmCtx.font = 'bold 26px Vazirmatn, Tahoma, sans-serif';
  lmCtx.textAlign = 'center';
  lmCtx.textBaseline = 'middle';
  lmCtx.fillText('خوش آمدید • دبیرستان دوره اول علوم پزشکی شیراز', 256, 48);
  lmCtx.strokeStyle = '#cbd5e1';
  lmCtx.lineWidth = 6;
  lmCtx.strokeRect(3, 3, 506, 90);
  const ledMarquee = makeTex(lmC, aniso, 1, 1, true);

  // 8. Avicenna Hall Double-Leaf Dark-Brown Diamond-Quilted Padded Leatherette Door (Photo 5866339892688785948!)
  const [avC, avCtx] = makeCanvas(512, 640);
  const leatherG = avCtx.createLinearGradient(0, 0, 512, 640);
  leatherG.addColorStop(0, '#3e332d');
  leatherG.addColorStop(0.48, '#4a3d36');
  leatherG.addColorStop(1, '#312722');
  avCtx.fillStyle = leatherG;
  avCtx.fillRect(0, 0, 512, 640);

  // Diamond tufted quilting lines & padded highlights on both door leaves
  const dStep = 36;
  avCtx.lineWidth = 1.6;
  for (let i = -640; i < 640 + 512; i += dStep) {
    avCtx.strokeStyle = 'rgba(20, 14, 11, 0.55)';
    avCtx.beginPath();
    avCtx.moveTo(i, 0);
    avCtx.lineTo(i + 640, 640);
    avCtx.stroke();
    avCtx.beginPath();
    avCtx.moveTo(i, 0);
    avCtx.lineTo(i - 640, 640);
    avCtx.stroke();

    avCtx.strokeStyle = 'rgba(255, 232, 215, 0.08)';
    avCtx.beginPath();
    avCtx.moveTo(i + 2, 0);
    avCtx.lineTo(i + 642, 640);
    avCtx.stroke();
  }
  // Subtle leatherette button dots at diamond intersections
  for (let y = 0; y < 640; y += dStep) {
    for (let x = 0; x < 512; x += dStep) {
      avCtx.fillStyle = 'rgba(18, 12, 9, 0.5)';
      avCtx.beginPath();
      avCtx.arc(x, y, 2.1, 0, Math.PI * 2);
      avCtx.fill();
    }
  }
  // Crisp center split seam between the two double-door leaves
  avCtx.fillStyle = '#1b1411';
  avCtx.fillRect(253, 0, 6, 640);
  avCtx.fillStyle = 'rgba(255,255,255,0.12)';
  avCtx.fillRect(259, 0, 2, 640);
  const avicennaDoor = makeTex(avC, aniso, 1, 1, true);

  // 9. Avicenna Hall Plaque ("سالن ابن سینا")
  const [apC, apCtx] = makeCanvas(384, 112);
  const apG = apCtx.createLinearGradient(0, 0, 384, 112);
  apG.addColorStop(0, '#163560');
  apG.addColorStop(0.5, '#1e4a85');
  apG.addColorStop(1, '#122b4f');
  apCtx.fillStyle = apG;
  apCtx.fillRect(0, 0, 384, 112);
  apCtx.strokeStyle = '#e5c158';
  apCtx.lineWidth = 6;
  apCtx.strokeRect(6, 6, 372, 100);
  apCtx.fillStyle = '#ffffff';
  apCtx.font = 'bold 42px Vazirmatn, Tahoma, sans-serif';
  apCtx.textAlign = 'center';
  apCtx.textBaseline = 'middle';
  apCtx.fillText('سالن ابن سینا', 192, 56);
  const avicennaPlaque = makeTex(apC, aniso, 1, 1, true);

  // 10. Green Emergency Exit Sign ("خروج / EMERGENCY EXIT")
  const [exC, exCtx] = makeCanvas(256, 128);
  exCtx.fillStyle = '#f8fafc';
  exCtx.fillRect(0, 0, 256, 128);
  exCtx.fillStyle = '#1e7a44';
  exCtx.fillRect(8, 8, 240, 112);
  // White directional arrow on left + running figure on right
  exCtx.fillStyle = '#ffffff';
  exCtx.beginPath();
  exCtx.moveTo(28, 72);
  exCtx.lineTo(66, 44);
  exCtx.lineTo(66, 60);
  exCtx.lineTo(106, 60);
  exCtx.lineTo(106, 84);
  exCtx.lineTo(66, 84);
  exCtx.lineTo(66, 100);
  exCtx.closePath();
  exCtx.fill();
  // Door outline & running stick figure
  exCtx.fillRect(156, 20, 68, 88);
  exCtx.fillStyle = '#1e7a44';
  exCtx.beginPath();
  exCtx.arc(194, 38, 9, 0, Math.PI * 2);
  exCtx.fill();
  exCtx.lineWidth = 7;
  exCtx.strokeStyle = '#1e7a44';
  exCtx.beginPath();
  exCtx.moveTo(192, 50);
  exCtx.lineTo(184, 76);
  exCtx.lineTo(168, 96);
  exCtx.moveTo(184, 76);
  exCtx.lineTo(204, 96);
  exCtx.moveTo(190, 56);
  exCtx.lineTo(170, 62);
  exCtx.moveTo(190, 56);
  exCtx.lineTo(212, 66);
  exCtx.stroke();
  exCtx.fillStyle = '#ffffff';
  exCtx.font = 'bold 20px Vazirmatn, Tahoma, sans-serif';
  exCtx.textAlign = 'center';
  exCtx.fillText('خروج', 70, 34);
  const exitSign = makeTex(exC, aniso, 1, 1, true);

  // 11. Round White Wall Clock
  const [clC, clCtx] = makeCanvas(256, 256);
  clCtx.fillStyle = '#e2e8f0';
  clCtx.beginPath();
  clCtx.arc(128, 128, 124, 0, Math.PI * 2);
  clCtx.fill();
  clCtx.fillStyle = '#ffffff';
  clCtx.beginPath();
  clCtx.arc(128, 128, 110, 0, Math.PI * 2);
  clCtx.fill();
  clCtx.strokeStyle = '#334155';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    clCtx.lineWidth = i % 3 === 0 ? 5 : 2.5;
    clCtx.beginPath();
    clCtx.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88);
    clCtx.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
    clCtx.stroke();
  }
  clCtx.fillStyle = '#0f172a';
  clCtx.font = 'bold 24px sans-serif';
  clCtx.textAlign = 'center';
  clCtx.textBaseline = 'middle';
  clCtx.fillText('12', 128, 46);
  clCtx.fillText('3', 208, 128);
  clCtx.fillText('6', 128, 210);
  clCtx.fillText('9', 48, 128);
  // Hour & minute hands (10:10)
  clCtx.strokeStyle = '#0f172a';
  clCtx.lineWidth = 7;
  clCtx.lineCap = 'round';
  clCtx.beginPath();
  clCtx.moveTo(128, 128);
  clCtx.lineTo(82, 96);
  clCtx.stroke();
  clCtx.lineWidth = 5;
  clCtx.beginPath();
  clCtx.moveTo(128, 128);
  clCtx.lineTo(182, 86);
  clCtx.stroke();
  clCtx.fillStyle = '#dc2626';
  clCtx.beginPath();
  clCtx.arc(128, 128, 7, 0, Math.PI * 2);
  clCtx.fill();
  const wallClock = makeTex(clC, aniso, 1, 1, true);

  // 12. "ایستگاه مطالعه" Reading Station Sign
  const [rsC, rsCtx] = makeCanvas(384, 112);
  rsCtx.fillStyle = '#f5ead6';
  rsCtx.fillRect(0, 0, 384, 112);
  rsCtx.strokeStyle = '#8b5a2b';
  rsCtx.lineWidth = 8;
  rsCtx.strokeRect(6, 6, 372, 100);
  rsCtx.fillStyle = '#1e3a5f';
  rsCtx.font = 'bold 38px Vazirmatn, Tahoma, sans-serif';
  rsCtx.textAlign = 'center';
  rsCtx.textBaseline = 'middle';
  rsCtx.fillText('ایستگاه مطالعه', 192, 56);
  const readingStationSign = makeTex(rsC, aniso, 1, 1, true);

  // 13. Student Points Chart Banner ("شیوه کسب امتیاز دانش‌آموزان")
  const [ptC, ptCtx] = makeCanvas(512, 256);
  const ptG = ptCtx.createLinearGradient(0, 0, 512, 256);
  ptG.addColorStop(0, '#0f3f85');
  ptG.addColorStop(1, '#1d6ec2');
  ptCtx.fillStyle = ptG;
  ptCtx.fillRect(0, 0, 512, 256);
  ptCtx.strokeStyle = '#facc15';
  ptCtx.lineWidth = 7;
  ptCtx.strokeRect(8, 8, 496, 240);
  ptCtx.fillStyle = '#fef08a';
  ptCtx.font = 'bold 28px Vazirmatn, Tahoma, sans-serif';
  ptCtx.textAlign = 'center';
  ptCtx.fillText('شیوه کسب امتیاز دانش‌آموزان', 256, 46);
  const rowColors = ['#38bdf8', '#4ade80', '#fbbf24', '#f472b6'];
  for (let r = 0; r < 4; r++) {
    const ry = 76 + r * 40;
    ptCtx.fillStyle = 'rgba(255,255,255,0.14)';
    ptCtx.fillRect(28, ry, 456, 30);
    ptCtx.fillStyle = rowColors[r];
    ptCtx.fillRect(450, ry, 34, 30);
    ptCtx.fillStyle = '#ffffff';
    ptCtx.fillRect(54, ry + 11, 290 - r * 28, 8);
  }
  const pointsBanner = makeTex(ptC, aniso, 1, 1, true);

  // 14. Honor Roll Student Portrait Banner (East wall near Avicenna Hall)
  const [hrC, hrCtx] = makeCanvas(640, 320);
  const hrG = hrCtx.createLinearGradient(0, 0, 640, 320);
  hrG.addColorStop(0, '#e8f4fc');
  hrG.addColorStop(0.5, '#f8fbff');
  hrG.addColorStop(1, '#dceefb');
  hrCtx.fillStyle = hrG;
  hrCtx.fillRect(0, 0, 640, 320);
  hrCtx.strokeStyle = '#1e4e8c';
  hrCtx.lineWidth = 10;
  hrCtx.strokeRect(8, 8, 624, 304);
  hrCtx.fillStyle = '#163f78';
  hrCtx.fillRect(14, 14, 612, 58);
  hrCtx.fillStyle = '#ffffff';
  hrCtx.font = 'bold 25px Vazirmatn, Tahoma, sans-serif';
  hrCtx.textAlign = 'center';
  hrCtx.textBaseline = 'middle';
  hrCtx.fillText('افتخارآفرینان و پذیرفته‌شدگان آزمون‌های علمی', 320, 44);
  // Two neat rows of 8 student portrait cards
  const shirtCols = ['#1e3a5f', '#2563eb', '#334155', '#0f766e', '#1d4ed8', '#374151'];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      const px = 34 + col * 73;
      const py = 90 + row * 106;
      hrCtx.fillStyle = '#ffffff';
      hrCtx.fillRect(px, py, 60, 88);
      hrCtx.strokeStyle = '#93c5fd';
      hrCtx.lineWidth = 2;
      hrCtx.strokeRect(px, py, 60, 88);
      // Sky portrait background + head & shoulders silhouette
      hrCtx.fillStyle = '#dbeafe';
      hrCtx.fillRect(px + 5, py + 5, 50, 58);
      hrCtx.fillStyle = shirtCols[(row * 8 + col) % shirtCols.length];
      hrCtx.beginPath();
      hrCtx.arc(px + 30, py + 62, 18, Math.PI, 0);
      hrCtx.fill();
      hrCtx.fillStyle = '#e5b896';
      hrCtx.beginPath();
      hrCtx.arc(px + 30, py + 30, 11, 0, Math.PI * 2);
      hrCtx.fill();
      hrCtx.fillStyle = '#1e293b';
      hrCtx.beginPath();
      hrCtx.arc(px + 30, py + 24, 10, Math.PI, 0);
      hrCtx.fill();
      // Name bar
      hrCtx.fillStyle = '#475569';
      hrCtx.fillRect(px + 10, py + 72, 40, 5);
    }
  }
  const honorRollBanner = makeTex(hrC, aniso, 1, 1, true);

  // 15. Educational Poster Artwork (Colorful framed wall posters)
  const [pgC, pgCtx] = makeCanvas(256, 320);
  const pgGrad = pgCtx.createLinearGradient(0, 0, 256, 320);
  pgGrad.addColorStop(0, '#fef9c3');
  pgGrad.addColorStop(1, '#e0f2fe');
  pgCtx.fillStyle = pgGrad;
  pgCtx.fillRect(0, 0, 256, 320);
  pgCtx.fillStyle = '#0369a1';
  pgCtx.fillRect(0, 0, 256, 56);
  pgCtx.fillStyle = '#ffffff';
  pgCtx.font = 'bold 20px Vazirmatn, Tahoma, sans-serif';
  pgCtx.textAlign = 'center';
  pgCtx.fillText('اخلاق و علم‌آموزی', 128, 36);
  pgCtx.fillStyle = '#0284c7';
  pgCtx.beginPath();
  pgCtx.arc(128, 134, 48, 0, Math.PI * 2);
  pgCtx.fill();
  pgCtx.fillStyle = '#fde047';
  pgCtx.beginPath();
  pgCtx.arc(128, 134, 24, 0, Math.PI * 2);
  pgCtx.fill();
  pgCtx.fillStyle = '#334155';
  for (let i = 0; i < 4; i++) {
    pgCtx.fillRect(36, 206 + i * 22, 184, 9);
  }
  const posterGallery = makeTex(pgC, aniso, 1, 1, true);

  // 16. Triangular Iranian Flag Ceiling Pennant with Yellow Trim
  const [ipC, ipCtx] = makeCanvas(128, 160);
  ipCtx.clearRect(0, 0, 128, 160);
  ipCtx.save();
  ipCtx.beginPath();
  ipCtx.moveTo(8, 6);
  ipCtx.lineTo(120, 6);
  ipCtx.lineTo(64, 152);
  ipCtx.closePath();
  ipCtx.clip();
  ipCtx.fillStyle = '#239f40';
  ipCtx.fillRect(0, 0, 128, 54);
  ipCtx.fillStyle = '#ffffff';
  ipCtx.fillRect(0, 54, 128, 48);
  ipCtx.fillStyle = '#da0000';
  ipCtx.fillRect(0, 102, 128, 58);
  ipCtx.fillStyle = '#da0000';
  ipCtx.beginPath();
  ipCtx.arc(64, 78, 10, 0, Math.PI * 2);
  ipCtx.fill();
  ipCtx.restore();
  ipCtx.strokeStyle = '#facc15';
  ipCtx.lineWidth = 6;
  ipCtx.beginPath();
  ipCtx.moveTo(8, 6);
  ipCtx.lineTo(120, 6);
  ipCtx.lineTo(64, 152);
  ipCtx.closePath();
  ipCtx.stroke();
  const iranPennant = makeTex(ipC, aniso, 1, 1, true);

  // 17. Glowing Illuminated Blue Fish Aquarium (rich deep-cobalt contrast matching real photo!)
  const [aqC, aqCtx] = makeCanvas(512, 256);
  const aqG = aqCtx.createLinearGradient(0, 0, 0, 256);
  aqG.addColorStop(0, '#2ea4d8');
  aqG.addColorStop(0.28, '#106694');
  aqG.addColorStop(0.72, '#093c5e');
  aqG.addColorStop(1, '#062238');
  aqCtx.fillStyle = aqG;
  aqCtx.fillRect(0, 0, 512, 256);
  // Subtle fluorescent light shimmer along top water surface
  aqCtx.fillStyle = 'rgba(186, 236, 255, 0.45)';
  aqCtx.fillRect(0, 0, 512, 14);
  // Dark substrate gravel & rocks
  aqCtx.fillStyle = '#263038';
  aqCtx.fillRect(0, 214, 512, 42);
  aqCtx.fillStyle = '#475569';
  aqCtx.beginPath();
  aqCtx.ellipse(140, 212, 56, 22, 0, Math.PI, 0);
  aqCtx.fill();
  aqCtx.beginPath();
  aqCtx.ellipse(360, 214, 68, 26, 0, Math.PI, 0);
  aqCtx.fill();
  // Lush green aquatic plants
  const plantXs = [52, 86, 178, 315, 422, 464];
  plantXs.forEach((px, idx) => {
    aqCtx.strokeStyle = idx % 2 === 0 ? '#22c55e' : '#15803d';
    aqCtx.lineWidth = 7;
    for (let s = -1; s <= 1; s++) {
      aqCtx.beginPath();
      aqCtx.moveTo(px, 216);
      aqCtx.quadraticCurveTo(px + s * 18, 155, px + s * 10, 108 + (idx % 3) * 14);
      aqCtx.stroke();
    }
  });
  // Colorful swimming goldfish & tropical fish
  const fishes: Array<[number, number, string, number]> = [
    [135, 118, '#fb923c', 1],
    [245, 96, '#facc15', -1],
    [325, 138, '#f97316', 1],
    [205, 160, '#fde047', 1],
    [392, 105, '#fb7185', -1],
    [282, 128, '#38bdf8', -1],
  ];
  fishes.forEach(([fx, fy, col, dir]) => {
    aqCtx.fillStyle = col;
    aqCtx.beginPath();
    aqCtx.ellipse(fx, fy, 18, 9, 0, 0, Math.PI * 2);
    aqCtx.fill();
    aqCtx.beginPath();
    aqCtx.moveTo(fx - dir * 16, fy);
    aqCtx.lineTo(fx - dir * 28, fy - 9);
    aqCtx.lineTo(fx - dir * 28, fy + 9);
    aqCtx.closePath();
    aqCtx.fill();
  });
  // Rising oxygen bubbles
  aqCtx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let b = 0; b < 24; b++) {
    aqCtx.beginPath();
    aqCtx.arc(40 + ((b * 97) % 440), 26 + ((b * 43) % 175), 2.5 + (b % 3), 0, Math.PI * 2);
    aqCtx.fill();
  }
  const aquariumGlass = makeTex(aqC, aniso, 1, 1, true);

  // 18. Corridor & Basement Stairwell Ceramic Wall Tiles (Cream tiles with horizontal brown accent bands, Photos 946 & 947!)
  const [ctC, ctCtx] = makeCanvas(256, 256);
  ctCtx.fillStyle = '#ddd7cb';
  ctCtx.fillRect(0, 0, 256, 256);
  ctCtx.fillStyle = '#4a3123';
  ctCtx.fillRect(0, 74, 256, 30);
  ctCtx.fillRect(0, 176, 256, 28);
  ctCtx.strokeStyle = 'rgba(70, 62, 54, 0.34)';
  ctCtx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    ctCtx.beginPath();
    ctCtx.moveTo(0, y);
    ctCtx.lineTo(256, y);
    ctCtx.stroke();
  }
  for (let x = 0; x < 256; x += 64) {
    ctCtx.beginPath();
    ctCtx.moveTo(x, 0);
    ctCtx.lineTo(x, 256);
    ctCtx.stroke();
  }
  const corridorTile = makeTex(ctC, aniso, 2.5, 1.5, true);

  // 19. Veined Warm Beige Travertine Marble Stair Risers (authentic stone look from real stairwell photo!)
  const [trC, trCtx] = makeCanvas(512, 128);
  const trGrad = trCtx.createLinearGradient(0, 0, 0, 128);
  trGrad.addColorStop(0, '#9d8568');
  trGrad.addColorStop(0.18, '#c5b093');
  trGrad.addColorStop(0.65, '#baa383');
  trGrad.addColorStop(1, '#9c8467');
  trCtx.fillStyle = trGrad;
  trCtx.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 42; i++) {
    const vy = (i * 3.1) % 128;
    trCtx.strokeStyle = i % 3 === 0 ? 'rgba(95, 72, 48, 0.28)' : 'rgba(244, 232, 212, 0.22)';
    trCtx.lineWidth = 1.5 + (i % 3);
    trCtx.beginPath();
    trCtx.moveTo(0, vy);
    trCtx.bezierCurveTo(160, vy + ((i % 5) - 2) * 5, 340, vy - ((i % 4) - 1) * 5, 512, vy);
    trCtx.stroke();
  }
  // Subtle dark shadow immediately beneath the carpet lip at the top of each riser
  const trLip = trCtx.createLinearGradient(0, 0, 0, 24);
  trLip.addColorStop(0, 'rgba(20, 14, 8, 0.52)');
  trLip.addColorStop(1, 'rgba(20, 14, 8, 0.0)');
  trCtx.fillStyle = trLip;
  trCtx.fillRect(0, 0, 512, 24);
  const travertineRiser = makeTex(trC, aniso, 1.5, 1, true);

  // 20. Multi-Pane Sunlit Stairwell Window with Sky Blue Tint, Soft Outdoor Foliage & Aluminum Mullions
  const [awC, awCtx] = makeCanvas(512, 256);
  const awSky = awCtx.createLinearGradient(0, 0, 0, 256);
  awSky.addColorStop(0, '#9bd0ff');
  awSky.addColorStop(0.55, '#d8eeff');
  awSky.addColorStop(1, '#eef7ff');
  awCtx.fillStyle = awSky;
  awCtx.fillRect(0, 0, 512, 256);
  // Soft sunlit Shiraz courtyard tree foliage outside the frosted panes
  const foliageBlobs = [
    [95, 195, 72, 'rgba(92, 148, 86, 0.34)'],
    [168, 172, 56, 'rgba(105, 162, 92, 0.26)'],
    [358, 188, 78, 'rgba(84, 138, 78, 0.30)'],
    [435, 165, 62, 'rgba(110, 164, 96, 0.24)'],
  ] as const;
  foliageBlobs.forEach(([fx, fy, fr, col]) => {
    awCtx.fillStyle = col;
    awCtx.beginPath();
    awCtx.arc(fx, fy, fr, 0, Math.PI * 2);
    awCtx.fill();
  });
  // Crisp anodized aluminum sliding sash mullions (3 panes)
  awCtx.strokeStyle = '#6f7c8a';
  awCtx.lineWidth = 10;
  awCtx.strokeRect(5, 5, 502, 246);
  awCtx.fillStyle = '#8b97a4';
  awCtx.fillRect(168, 0, 12, 256);
  awCtx.fillRect(336, 0, 12, 256);
  awCtx.fillStyle = 'rgba(255,255,255,0.45)';
  awCtx.fillRect(171, 0, 3, 256);
  awCtx.fillRect(339, 0, 3, 256);
  // Inner top shadow cast by recessed window reveal
  const awRecess = awCtx.createLinearGradient(0, 0, 0, 34);
  awRecess.addColorStop(0, 'rgba(30, 44, 62, 0.32)');
  awRecess.addColorStop(1, 'rgba(30, 44, 62, 0)');
  awCtx.fillStyle = awRecess;
  awCtx.fillRect(0, 0, 512, 34);
  const aquariumWindow = makeTex(awC, aniso, 1, 1, true);

  // 21. Avicenna Hall Warm Honey-Oak Basket-Weave Parquet Floor (exact match to auditorium photos!)
  const [pqC, pqCtx] = makeCanvas(512, 512);
  pqCtx.fillStyle = '#8e643b';
  pqCtx.fillRect(0, 0, 512, 512);
  const pqTiles = 4;
  const pqCell = 512 / pqTiles;
  const woodPalette = ['#9a6e42', '#8b5e35', '#a67a4c', '#7d522c', '#94673d'];
  for (let py = 0; py < pqTiles; py++) {
    for (let px = 0; px < pqTiles; px++) {
      const horiz = (px + py) % 2 === 0;
      const x0 = px * pqCell;
      const y0 = py * pqCell;
      const strips = 5;
      const sw = pqCell / strips;
      for (let s = 0; s < strips; s++) {
        const col = woodPalette[(px * 3 + py * 5 + s) % woodPalette.length];
        pqCtx.fillStyle = col;
        if (horiz) {
          pqCtx.fillRect(x0 + 1, y0 + s * sw + 1, pqCell - 2, sw - 1.5);
          pqCtx.fillStyle = 'rgba(255, 224, 180, 0.08)';
          pqCtx.fillRect(x0 + 2, y0 + s * sw + 3, pqCell - 4, 3);
        } else {
          pqCtx.fillRect(x0 + s * sw + 1, y0 + 1, sw - 1.5, pqCell - 2);
          pqCtx.fillStyle = 'rgba(255, 224, 180, 0.08)';
          pqCtx.fillRect(x0 + s * sw + 3, y0 + 2, 3, pqCell - 4);
        }
      }
      pqCtx.strokeStyle = 'rgba(42, 24, 10, 0.42)';
      pqCtx.lineWidth = 2;
      pqCtx.strokeRect(x0 + 1, y0 + 1, pqCell - 2, pqCell - 2);
    }
  }
  const parquetFloor = makeTex(pqC, aniso, 5.5, 4.0, true);

  // 22. Rich Pleated Deep Burgundy-Crimson Velvet Stage & Window Curtains
  const [bcC, bcCtx] = makeCanvas(512, 512);
  const pleatCount = 16;
  const pleatW = 512 / pleatCount;
  for (let i = 0; i < pleatCount; i++) {
    const px = i * pleatW;
    const g = bcCtx.createLinearGradient(px, 0, px + pleatW, 0);
    g.addColorStop(0.0, '#2e0610');
    g.addColorStop(0.24, '#6d1025');
    g.addColorStop(0.46, '#961934');
    g.addColorStop(0.68, '#610d20');
    g.addColorStop(1.0, '#26040c');
    bcCtx.fillStyle = g;
    bcCtx.fillRect(px, 0, pleatW + 1, 512);
  }
  // Subtle vertical velvet sheen & top gathering shadow
  const bcTop = bcCtx.createLinearGradient(0, 0, 0, 95);
  bcTop.addColorStop(0, 'rgba(18, 2, 6, 0.55)');
  bcTop.addColorStop(1, 'rgba(18, 2, 6, 0)');
  bcCtx.fillStyle = bcTop;
  bcCtx.fillRect(0, 0, 512, 95);
  const burgundyCurtain = makeTex(bcC, aniso, 2.0, 1, true);

  // 23. Avicenna Hall Vertical Striped Brown & Cream Acoustic Wall Panels (Signature Hall Detail!)
  const [asC, asCtx] = makeCanvas(256, 256);
  const stripePattern = [
    { w: 28, c: '#dfd9cb' },
    { w: 22, c: '#5d4a3d' },
    { w: 32, c: '#e5dfd1' },
    { w: 20, c: '#6a5547' },
    { w: 30, c: '#dcd5c6' },
    { w: 24, c: '#544236' },
    { w: 34, c: '#e6e0d2' },
    { w: 22, c: '#655042' },
    { w: 44, c: '#dfd9cb' },
  ];
  let curX = 0;
  stripePattern.forEach((st) => {
    const g = asCtx.createLinearGradient(curX, 0, curX + st.w, 0);
    g.addColorStop(0, st.c);
    g.addColorStop(0.88, st.c);
    g.addColorStop(1, '#3a2d24');
    asCtx.fillStyle = g;
    asCtx.fillRect(curX, 0, st.w, 256);
    curX += st.w;
  });
  const acousticStripes = makeTex(asC, aniso, 1.5, 1, true);

  // 24. Avicenna Hall Raised Stage Front Apron (Vertical Light-Oak Wood Planks)
  const [swC, swCtx] = makeCanvas(512, 256);
  const plankCount = 24;
  const plankW = 512 / plankCount;
  const oakShades = ['#c6ad8b', '#bca07c', '#ccb596', '#b19470', '#c2a785'];
  for (let i = 0; i < plankCount; i++) {
    const px = i * plankW;
    swCtx.fillStyle = oakShades[i % oakShades.length];
    swCtx.fillRect(px, 0, plankW, 256);
    swCtx.fillStyle = 'rgba(72, 48, 26, 0.22)';
    swCtx.fillRect(px + plankW - 2, 0, 2, 256);
    swCtx.fillStyle = 'rgba(255, 245, 230, 0.14)';
    swCtx.fillRect(px + 2, 0, 3, 256);
  }
  const stageWoodApron = makeTex(swC, aniso, 3.2, 1, true);

  // 25. Cream Marble Welcome Poem Plaque on Stage Front ("مقدمتان گرامی باد" + Twin Shiraz University Emblems!)
  const [spC, spCtx] = makeCanvas(768, 224);
  const spGrad = spCtx.createLinearGradient(0, 0, 768, 224);
  spGrad.addColorStop(0, '#ece8df');
  spGrad.addColorStop(0.5, '#f5f2ea');
  spGrad.addColorStop(1, '#e4dfd5');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 768, 224);
  // Subtle marble veining
  spCtx.strokeStyle = 'rgba(160, 148, 132, 0.25)';
  spCtx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    spCtx.beginPath();
    spCtx.moveTo(0, 24 + i * 28);
    spCtx.bezierCurveTo(240, 10 + i * 25, 520, 40 + i * 26, 768, 22 + i * 24);
    spCtx.stroke();
  }
  spCtx.strokeStyle = '#b4a58c';
  spCtx.lineWidth = 5;
  spCtx.strokeRect(8, 8, 752, 208);

  // Twin circular university emblems on left & right (matching Photo 2!)
  [104, 664].forEach((ex) => {
    spCtx.strokeStyle = '#6b6254';
    spCtx.lineWidth = 3.5;
    spCtx.beginPath();
    spCtx.arc(ex, 112, 54, 0, Math.PI * 2);
    spCtx.stroke();
    spCtx.lineWidth = 2;
    spCtx.beginPath();
    spCtx.arc(ex, 112, 42, 0, Math.PI * 2);
    spCtx.stroke();
    // Stylized emblem staff & leaf motif inside circle
    spCtx.strokeStyle = '#4e463b';
    spCtx.lineWidth = 3;
    spCtx.beginPath();
    spCtx.moveTo(ex, 80);
    spCtx.lineTo(ex, 144);
    spCtx.stroke();
    spCtx.beginPath();
    spCtx.arc(ex, 104, 16, 0, Math.PI);
    spCtx.stroke();
  });

  // Persian welcome couplet + bold "مقدمتان گرامی باد"
  spCtx.fillStyle = '#3b332a';
  spCtx.textAlign = 'center';
  spCtx.textBaseline = 'middle';
  spCtx.font = '600 22px Vazirmatn, Tahoma, sans-serif';
  spCtx.fillText('ای آنکه گام در این محفل علم و ادب نهادی', 384, 62);
  spCtx.font = '500 20px Vazirmatn, Tahoma, sans-serif';
  spCtx.fillText('خوش آمدی که صفای حضور تو رونق این مجلس است', 384, 110);
  spCtx.fillStyle = '#231d16';
  spCtx.font = 'bold 30px Vazirmatn, Tahoma, sans-serif';
  spCtx.fillText('« مقدمتان گرامی باد »', 384, 166);
  const stagePlaque = makeTex(spC, aniso, 1, 1, true);

  // 26. Light Cream-Ivory Thin Acoustic Interior Brick (Avicenna Hall side & back walls!)
  const [hbC, hbCtx] = makeCanvas(512, 512);
  hbCtx.fillStyle = '#d9d0bb';
  hbCtx.fillRect(0, 0, 512, 512);
  const bh = 24;
  const bw = 92;
  const bPalette = ['#e6dec9', '#dfd6bf', '#ebe3cf', '#d8ceb6', '#e2dac4'];
  for (let row = 0; row < Math.ceil(512 / bh); row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -bw; x < 512 + bw; x += bw) {
      const idx = Math.abs(row * 7 + Math.floor(x / bw) * 3) % bPalette.length;
      hbCtx.fillStyle = bPalette[idx];
      hbCtx.fillRect(x + off + 1.5, row * bh + 1.5, bw - 3, bh - 3);
    }
  }
  const hallBrick = makeTex(hbC, aniso, 2.4, 2.2, true);

  // 27. Miniature Framed Documentary Portrait/Art for North Wall Diagonal Collage (Photos 3 & 4!)
  const [hfC, hfCtx] = makeCanvas(128, 160);
  hfCtx.fillStyle = '#3f2e22';
  hfCtx.fillRect(0, 0, 128, 160);
  hfCtx.fillStyle = '#f2ece1';
  hfCtx.fillRect(10, 10, 108, 140);
  hfCtx.fillStyle = '#c8bca8';
  hfCtx.fillRect(20, 20, 88, 102);
  hfCtx.fillStyle = '#5c4d40';
  hfCtx.beginPath();
  hfCtx.arc(64, 58, 18, 0, Math.PI * 2);
  hfCtx.fill();
  hfCtx.beginPath();
  hfCtx.arc(64, 114, 28, Math.PI, 0);
  hfCtx.fill();
  const hallPhotoFrame = makeTex(hfC, aniso, 1, 1, true);

  return {
    lobbyFloorTile,
    lobbyFloorBump,
    stairTurf,
    woodDado,
    whiteWallPanel,
    ceramicMainSign,
    ornateDoorPane,
    ledMarquee,
    avicennaDoor,
    avicennaPlaque,
    exitSign,
    wallClock,
    readingStationSign,
    pointsBanner,
    honorRollBanner,
    posterGallery,
    iranPennant,
    aquariumGlass,
    corridorTile,
    travertineRiser,
    aquariumWindow,
    parquetFloor,
    burgundyCurtain,
    acousticStripes,
    stageWoodApron,
    stagePlaque,
    hallBrick,
    hallPhotoFrame,
  };
}

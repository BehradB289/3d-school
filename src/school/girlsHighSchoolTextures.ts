import * as THREE from 'three';

export interface GirlsHighSchoolTextures {
  hsBlueCourtTile: THREE.CanvasTexture;
  hsGreenCourt: THREE.CanvasTexture;
  hsOrangeBlackCurb: THREE.CanvasTexture;
  hsWhiteBrick: THREE.CanvasTexture;
  hsTravertineStone: THREE.CanvasTexture;
  hsMainTileSign: THREE.CanvasTexture;
  hsOrnateIronDoor: THREE.CanvasTexture;
  hsGateSignToHs: THREE.CanvasTexture;
  hsGateSignToElem: THREE.CanvasTexture;
  hsCorrugatedRoof: THREE.CanvasTexture;
  hsEntryRiverMural: THREE.CanvasTexture;
  hsPalmFrond: THREE.CanvasTexture;
  hsPalmBark: THREE.CanvasTexture;
  hsWeepingCanopy: THREE.CanvasTexture;
  hsFoliageCluster: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  aniso: number,
  repX = 1,
  repY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

export function createGirlsHighSchoolTextures(aniso: number): GirlsHighSchoolTextures {
  let seed = 41927;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 1. Vivid Cobalt-Blue Modular Interlocking Sports Court Tile Texture (Photos 5003-5008)
  const [bcC, bcCtx] = makeCanvas(256, 256);
  bcCtx.fillStyle = '#0950ad';
  bcCtx.fillRect(0, 0, 256, 256);
  const tileSize = 64;
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const ox = tx * tileSize;
      const oy = ty * tileSize;
      const shade = (tx + ty) % 2 === 0 ? '#1166d4' : '#0b5bc2';
      bcCtx.fillStyle = shade;
      bcCtx.fillRect(ox + 2, oy + 2, tileSize - 4, tileSize - 4);
      // Perforated modular grid holes
      bcCtx.fillStyle = 'rgba(3, 28, 68, 0.34)';
      for (let py = 8; py < tileSize - 6; py += 8) {
        for (let px = 8; px < tileSize - 6; px += 8) {
          bcCtx.fillRect(ox + px, oy + py, 3, 3);
        }
      }
      // Subtle seam highlight & shadow
      bcCtx.strokeStyle = 'rgba(120, 190, 255, 0.22)';
      bcCtx.lineWidth = 1.5;
      bcCtx.strokeRect(ox + 1, oy + 1, tileSize - 2, tileSize - 2);
      bcCtx.strokeStyle = 'rgba(4, 26, 62, 0.42)';
      bcCtx.lineWidth = 1.5;
      bcCtx.strokeRect(ox, oy, tileSize, tileSize);
    }
  }
  const hsBlueCourtTile = finalizeTex(bcC, aniso, 10, 26);

  // 2. Smooth Emerald-Green Acrylic Multi-Sport Court Texture (Photos 4988-4996)
  const [gcC, gcCtx] = makeCanvas(256, 256);
  gcCtx.fillStyle = '#2d7a58';
  gcCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = rand();
    gcCtx.fillStyle =
      s > 0.66
        ? 'rgba(72, 152, 114, 0.35)'
        : s < 0.33
          ? 'rgba(24, 84, 58, 0.32)'
          : 'rgba(50, 128, 92, 0.28)';
    gcCtx.fillRect(x, y, 2.5, 2.5);
  }
  // Subtle expansion joint seams
  gcCtx.strokeStyle = 'rgba(18, 58, 40, 0.22)';
  gcCtx.lineWidth = 1.5;
  gcCtx.strokeRect(0, 0, 256, 256);
  const hsGreenCourt = finalizeTex(gcC, aniso, 10, 14);

  // 3. Signature Alternating Orange & Charcoal-Black Painted Concrete Curb (Photos 5003-5007)
  const [obC, obCtx] = makeCanvas(256, 64);
  obCtx.fillStyle = '#e85d2a';
  obCtx.fillRect(0, 0, 128, 64);
  obCtx.fillStyle = '#232830';
  obCtx.fillRect(128, 0, 128, 64);
  // Subtle concrete weathering speckles
  for (let i = 0; i < 420; i++) {
    obCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
    obCtx.fillRect(rand() * 256, rand() * 64, 3, 2);
  }
  const hsOrangeBlackCurb = finalizeTex(obC, aniso, 14, 1);

  // 4. Bright White Plastered Brick Boundary Wall Texture (Photos 5004-5007)
  const [wbC, wbCtx] = makeCanvas(256, 256);
  wbCtx.fillStyle = '#f3f4f6';
  wbCtx.fillRect(0, 0, 256, 256);
  const rowH = 16;
  const brickW = 48;
  for (let row = 0; row < 16; row++) {
    const y = row * rowH;
    const offset = (row % 2) * (brickW / 2);
    for (let x = -brickW; x < 256 + brickW; x += brickW) {
      const tone = 238 + Math.floor(rand() * 14);
      wbCtx.fillStyle = `rgb(${tone}, ${tone}, ${Math.min(255, tone + 2)})`;
      wbCtx.fillRect(x + offset + 1, y + 1, brickW - 2, rowH - 2);
    }
    wbCtx.fillStyle = 'rgba(180, 188, 198, 0.35)';
    wbCtx.fillRect(0, y, 256, 1.5);
  }
  const hsWhiteBrick = finalizeTex(wbC, aniso, 16, 2.2);

  // 5. Cream-Beige Shiraz Travertine Stone Blocks (Planters & Drinking Fountain, Photos 5012-5023)
  const [trC, trCtx] = makeCanvas(256, 256);
  trCtx.fillStyle = '#ded4c3';
  trCtx.fillRect(0, 0, 256, 256);
  // Horizontal sedimentary travertine veins
  for (let y = 0; y < 256; y += 3) {
    const delta = Math.floor((rand() - 0.5) * 18);
    trCtx.fillStyle = `rgb(${220 + delta}, ${208 + delta}, ${188 + delta})`;
    trCtx.fillRect(0, y, 256, 3);
  }
  // Ashlar block joints
  trCtx.strokeStyle = 'rgba(130, 118, 102, 0.42)';
  trCtx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    trCtx.beginPath();
    trCtx.moveTo(0, y);
    trCtx.lineTo(256, y);
    trCtx.stroke();
    const xOff = (row % 2) * 64;
    for (let x = xOff; x < 256; x += 128) {
      trCtx.beginPath();
      trCtx.moveTo(x, y);
      trCtx.lineTo(x, y + 64);
      trCtx.stroke();
    }
  }
  const hsTravertineStone = finalizeTex(trC, aniso, 2.5, 1.5);

  // 6. Iconic Cobalt-Blue Persian Ceramic Mosaic Tile Entrance Sign (Photos 5012, 5013, 5022)
  const [msC, msCtx] = makeCanvas(1024, 320);
  const msBg = msCtx.createLinearGradient(0, 0, 1024, 320);
  msBg.addColorStop(0, '#0f3078');
  msBg.addColorStop(0.5, '#19469e');
  msBg.addColorStop(1, '#0d2b6b');
  msCtx.fillStyle = msBg;
  msCtx.fillRect(0, 0, 1024, 320);
  // Ceramic tile grid sheen
  msCtx.strokeStyle = 'rgba(147, 197, 253, 0.16)';
  msCtx.lineWidth = 1.5;
  for (let gx = 0; gx < 1024; gx += 32) {
    msCtx.beginPath();
    msCtx.moveTo(gx, 0);
    msCtx.lineTo(gx, 320);
    msCtx.stroke();
  }
  for (let gy = 0; gy < 320; gy += 32) {
    msCtx.beginPath();
    msCtx.moveTo(0, gy);
    msCtx.lineTo(1024, gy);
    msCtx.stroke();
  }
  // Turquoise & Gold Traditional Persian Frame Border
  msCtx.strokeStyle = '#38bdf8';
  msCtx.lineWidth = 12;
  msCtx.strokeRect(10, 10, 1004, 300);
  msCtx.strokeStyle = '#fbbf24';
  msCtx.lineWidth = 4;
  msCtx.strokeRect(24, 24, 976, 272);
  // Floral corner arabesque medallions
  [
    [54, 54],
    [970, 54],
    [54, 266],
    [970, 266],
  ].forEach(([cx, cy]) => {
    msCtx.fillStyle = '#38bdf8';
    msCtx.beginPath();
    msCtx.arc(cx, cy, 16, 0, Math.PI * 2);
    msCtx.fill();
    msCtx.fillStyle = '#fde68a';
    msCtx.beginPath();
    msCtx.arc(cx, cy, 7, 0, Math.PI * 2);
    msCtx.fill();
  });
  msCtx.direction = 'rtl';
  msCtx.textAlign = 'center';
  msCtx.textBaseline = 'middle';
  msCtx.fillStyle = '#ffffff';
  msCtx.font = '800 42px Vazirmatn, Tahoma, sans-serif';
  msCtx.fillText('مجتمع آموزشی دانشگاه علوم پزشکی شیراز', 512, 118, 860);
  msCtx.fillStyle = '#fde68a';
  msCtx.font = '800 46px Vazirmatn, Tahoma, sans-serif';
  msCtx.fillText('دبیرستان دوره اول دخترانه', 512, 206, 760);
  const hsMainTileSign = finalizeTex(msC, aniso, 1, 1);

  // 7. Ornate 2-Tier Silver Wrought-Iron Floral Scroll Double Glass Doors (Photos 4991, 5022, 5025)
  const [idC, idCtx] = makeCanvas(512, 512);
  // Reflective dark smoky glass backing with subtle diagonal sky highlight
  const idBg = idCtx.createLinearGradient(0, 0, 512, 512);
  idBg.addColorStop(0, '#1e293b');
  idBg.addColorStop(0.35, '#3b4a5e');
  idBg.addColorStop(0.7, '#1f2937');
  idBg.addColorStop(1, '#111827');
  idCtx.fillStyle = idBg;
  idCtx.fillRect(0, 0, 512, 512);
  // Crisp light-silver steel frame, transom bar, middle rail & center double-door mullion
  idCtx.fillStyle = '#dce2e8';
  idCtx.fillRect(0, 0, 512, 18); // Top frame
  idCtx.fillRect(0, 488, 512, 24); // Bottom sill
  idCtx.fillRect(0, 0, 18, 512); // Left jamb
  idCtx.fillRect(494, 0, 18, 512); // Right jamb
  idCtx.fillRect(0, 82, 512, 18); // Upper transom rail
  idCtx.fillRect(0, 294, 512, 28); // Mid horizontal rail
  idCtx.fillRect(246, 82, 20, 430); // Center double-door stile
  idCtx.fillStyle = '#94a3b8';
  idCtx.fillRect(255, 82, 3, 430); // Leaf seam line
  // Helper: draw authentic Persian floral C-scroll wrought-iron filigree inside a rectangular pane
  const drawScrollPane = (x: number, y: number, w: number, h: number) => {
    idCtx.strokeStyle = '#cbd5e1';
    idCtx.lineWidth = 6;
    idCtx.strokeRect(x, y, w, h);
    const cx = x + w / 2;
    const cy = y + h / 2;
    idCtx.strokeStyle = '#e2e8f0';
    idCtx.lineWidth = 4.5;
    // Central vertical & horizontal diamond filigree
    idCtx.beginPath();
    idCtx.moveTo(cx, y + 10);
    idCtx.lineTo(x + w - 12, cy);
    idCtx.lineTo(cx, y + h - 10);
    idCtx.lineTo(x + 12, cy);
    idCtx.closePath();
    idCtx.stroke();
    // 4 symmetrical corner C-scroll curls
    const rx = w * 0.24;
    const ry = h * 0.24;
    const r = Math.min(rx, ry) * 0.72;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        idCtx.beginPath();
        idCtx.arc(cx + sx * rx, cy + sy * ry, r, 0, Math.PI * 1.65);
        idCtx.stroke();
        idCtx.beginPath();
        idCtx.arc(cx + sx * (rx * 0.45), cy + sy * (ry * 0.45), r * 0.45, 0, Math.PI * 2);
        idCtx.stroke();
      }
    }
  };
  // Transom scrollwork panes (top strip)
  drawScrollPane(24, 22, 218, 56);
  drawScrollPane(270, 22, 218, 56);
  // Upper leaf scrollwork panes
  drawScrollPane(28, 108, 208, 178);
  drawScrollPane(276, 108, 208, 178);
  // Lower leaf scrollwork panes
  drawScrollPane(28, 330, 208, 150);
  drawScrollPane(276, 330, 208, 150);
  const hsOrnateIronDoor = finalizeTex(idC, aniso, 1, 1);

  // 8. Connecting Gate Directional Signs (Girls Elementary <-> Girls High School)
  const makeGateSign = (title: string, subtitle: string, bgA: string, bgB: string, pointLeft: boolean) => {
    const [c, ctx] = makeCanvas(512, 256);
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, bgA);
    g.addColorStop(1, bgB);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(title, 256, 86, 448);
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 24px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(subtitle, 256, 144, 440);
    // Crisp arrow
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(140, 196, 232, 16);
    ctx.beginPath();
    if (pointLeft) {
      ctx.moveTo(148, 176);
      ctx.lineTo(94, 204);
      ctx.lineTo(148, 232);
    } else {
      ctx.moveTo(364, 176);
      ctx.lineTo(418, 204);
      ctx.lineTo(364, 232);
    }
    ctx.closePath();
    ctx.fill();
    return finalizeTex(c, aniso, 1, 1);
  };

  const hsGateSignToHs = makeGateSign(
    'دبیرستان دوره اول دخترانه',
    'ورود به حیاط و غرفه‌های متوسطه',
    '#0e4d92',
    '#082f5c',
    false
  );
  const hsGateSignToElem = makeGateSign(
    'بازگشت به دبستان دخترانه',
    'مسیر اتصال به دبستان و مجتمع اصلی',
    '#6d285f',
    '#4a1842',
    true
  );

  // 9. Corrugated White Galvanized Sheet Metal Texture (Exterior Stair Privacy Fence & Veranda Roof)
  const [crC, crCtx] = makeCanvas(256, 256);
  crCtx.fillStyle = '#e2e8f0';
  crCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const g = crCtx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, '#cbd5e1');
    g.addColorStop(0.45, '#f8fafc');
    g.addColorStop(1, '#94a3b8');
    crCtx.fillStyle = g;
    crCtx.fillRect(x, 0, 16, 256);
  }
  const hsCorrugatedRoof = finalizeTex(crC, aniso, 4, 1);

  // 10. Framed Scenic Green River & Trees Wall Mural right beside White Connecting Gate (Photos 4989, 4990)
  const [rmC, rmCtx] = makeCanvas(512, 256);
  const rmSky = rmCtx.createLinearGradient(0, 0, 0, 140);
  rmSky.addColorStop(0, '#bfdbfe');
  rmSky.addColorStop(1, '#e0f2fe');
  rmCtx.fillStyle = rmSky;
  rmCtx.fillRect(0, 0, 512, 256);
  // Lush green meadow banks
  const rmGrass = rmCtx.createLinearGradient(0, 115, 0, 256);
  rmGrass.addColorStop(0, '#4d7c3f');
  rmGrass.addColorStop(1, '#264f2b');
  rmCtx.fillStyle = rmGrass;
  rmCtx.fillRect(0, 115, 512, 141);
  // Winding reflective blue river curving toward viewer
  rmCtx.fillStyle = '#7dd3fc';
  rmCtx.beginPath();
  rmCtx.moveTo(190, 118);
  rmCtx.quadraticCurveTo(235, 165, 290, 256);
  rmCtx.lineTo(195, 256);
  rmCtx.quadraticCurveTo(185, 168, 172, 118);
  rmCtx.closePath();
  rmCtx.fill();
  // Arching green woodland tree canopies on both banks
  rmCtx.fillStyle = '#2d5a27';
  for (const [tx, ty, tr] of [
    [60, 72, 68],
    [130, 56, 54],
    [355, 62, 62],
    [445, 76, 72],
  ]) {
    rmCtx.beginPath();
    rmCtx.arc(tx, ty, tr, 0, Math.PI * 2);
    rmCtx.fill();
  }
  rmCtx.strokeStyle = '#365314';
  rmCtx.lineWidth = 8;
  for (const tx of [62, 128, 365, 442]) {
    rmCtx.beginPath();
    rmCtx.moveTo(tx, 165);
    rmCtx.lineTo(tx + (tx < 250 ? 12 : -14), 78);
    rmCtx.stroke();
  }
  rmCtx.strokeStyle = '#cbd5e1';
  rmCtx.lineWidth = 6;
  rmCtx.strokeRect(3, 3, 506, 250);
  const hsEntryRiverMural = finalizeTex(rmC, aniso, 1, 1);

  const finalizeCutoutTex = (canvas: HTMLCanvasElement): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    tex.needsUpdate = true;
    return tex;
  };

  // 11. Realistic Feathered Pinnate Date-Palm Frond Cutout Texture (transparent background, 44 sharp leaflet pairs!)
  const [pfC, pfCtx] = makeCanvas(256, 512);
  pfCtx.clearRect(0, 0, 256, 512);
  // Central golden-olive rachis midrib tapering from base (y=508) to tip (y=12)
  const rachisGrad = pfCtx.createLinearGradient(0, 512, 0, 12);
  rachisGrad.addColorStop(0, '#7c6e32');
  rachisGrad.addColorStop(0.35, '#597a2c');
  rachisGrad.addColorStop(1, '#4c8832');
  pfCtx.fillStyle = rachisGrad;
  pfCtx.beginPath();
  pfCtx.moveTo(123, 510);
  pfCtx.lineTo(133, 510);
  pfCtx.lineTo(129, 12);
  pfCtx.lineTo(127, 12);
  pfCtx.closePath();
  pfCtx.fill();

  const palmPalette = ['#23541d', '#2f6c26', '#3d822e', '#529639', '#6ca844'];
  const pairs = 44;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1); // 0 = base, 1 = tip
    const y = 492 - t * 468;
    // Classic date-palm frond silhouette envelope: shorter spikes at base, wide feather span in middle, delicate point at tip
    const env = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const bladeLen = 22 + env * 102;
    const riseY = 18 + (1 - t * 0.45) * 34;
    const baseThick = 4.2 + (1 - t) * 2.2;
    for (const side of [-1, 1]) {
      const shadeIdx = (i + (side > 0 ? 1 : 0)) % palmPalette.length;
      const tipX = 128 + side * bladeLen;
      const tipY = y - riseY;
      const ctrlX = 128 + side * bladeLen * 0.54;
      const ctrlY = y - riseY * 0.72;
      pfCtx.fillStyle = palmPalette[shadeIdx];
      pfCtx.beginPath();
      pfCtx.moveTo(128 + side * 2, y + baseThick * 0.45);
      pfCtx.quadraticCurveTo(ctrlX, ctrlY + baseThick * 0.35, tipX, tipY);
      pfCtx.quadraticCurveTo(ctrlX, ctrlY - baseThick * 0.48, 128 + side * 2, y - baseThick * 0.45);
      pfCtx.closePath();
      pfCtx.fill();
      // Subtle sunlit golden-green highlight vein along upper leaflet edge
      if (i % 2 === 0) {
        pfCtx.strokeStyle = 'rgba(176, 214, 98, 0.35)';
        pfCtx.lineWidth = 1;
        pfCtx.beginPath();
        pfCtx.moveTo(128 + side * 3, y);
        pfCtx.quadraticCurveTo(ctrlX, ctrlY - 1, tipX, tipY);
        pfCtx.stroke();
      }
    }
  }
  const hsPalmFrond = finalizeCutoutTex(pfC);

  // 12. Authentic Shiraz Diamond-Cut Date-Palm Trunk Bark Texture
  const [pbC, pbCtx] = makeCanvas(256, 256);
  pbCtx.fillStyle = '#47301f';
  pbCtx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 6;
  const cellW = 256 / cols;
  const cellH = 256 / rows;
  for (let r = -1; r <= rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const cx = (c + (r % 2 === 0 ? 0 : 0.5)) * cellW;
      const cy = r * cellH;
      const tone = (r * 7 + c * 13) % 3;
      const fills = ['#78573d', '#8c694c', '#6a4b34'];
      pbCtx.fillStyle = fills[Math.abs(tone)];
      pbCtx.beginPath();
      pbCtx.moveTo(cx, cy - cellH * 0.56);
      pbCtx.lineTo(cx + cellW * 0.5, cy);
      pbCtx.lineTo(cx, cy + cellH * 0.56);
      pbCtx.lineTo(cx - cellW * 0.5, cy);
      pbCtx.closePath();
      pbCtx.fill();
      // Upper fibrous highlight lip & lower deep crevice shadow
      pbCtx.strokeStyle = '#a88463';
      pbCtx.lineWidth = 2;
      pbCtx.beginPath();
      pbCtx.moveTo(cx - cellW * 0.45, cy);
      pbCtx.lineTo(cx, cy - cellH * 0.5);
      pbCtx.lineTo(cx + cellW * 0.45, cy);
      pbCtx.stroke();
      pbCtx.strokeStyle = '#2d1c11';
      pbCtx.lineWidth = 2.5;
      pbCtx.beginPath();
      pbCtx.moveTo(cx - cellW * 0.46, cy + 2);
      pbCtx.lineTo(cx, cy + cellH * 0.52);
      pbCtx.lineTo(cx + cellW * 0.46, cy + 2);
      pbCtx.stroke();
    }
  }
  const hsPalmBark = finalizeTex(pbC, aniso, 1, 3);

  // 13. Cascading Weeping Mulberry Arching Branch-Curtain Texture (organic wispy drooping twigs & uneven olive-gold leaves)
  const [wcC, wcCtx] = makeCanvas(256, 256);
  wcCtx.clearRect(0, 0, 256, 256);
  const strandLeaves = ['#527232', '#68863c', '#829944', '#a49b46', '#617a36', '#b59d48'];
  const twigPalette = ['#5c4c3c', '#736353', '#4b3d30'];
  for (let s = 0; s < 16; s++) {
    const u = s / 15; // 0..1 across ribbon width
    const edgeFade = Math.sin(u * Math.PI); // taller & denser in middle, delicate airy wisps at sides!
    const hHash = Math.abs(Math.sin(s * 19.37 + 1.2) * 43758.5) % 1;
    const sx = 24 + u * 208 + (hHash - 0.5) * 14;
    const topY = 4 + (1 - edgeFade) * 34;
    const len = 115 + edgeFade * 95 + hHash * 38;
    const sway = (u - 0.5) * 42 + (hHash - 0.5) * 22;
    wcCtx.strokeStyle = twigPalette[s % twigPalette.length];
    wcCtx.lineWidth = 1.6 + edgeFade * 1.1;
    wcCtx.beginPath();
    wcCtx.moveTo(128 + (sx - 128) * 0.45, topY);
    wcCtx.quadraticCurveTo(sx + sway * 0.35, topY + len * 0.48, sx + sway * 0.72, Math.min(250, topY + len));
    wcCtx.stroke();
    // Delicate irregular teardrop leaves along the drooping twig (denser near upper arch, wispy at tips)
    for (let d = 10; d < len - 12; d += 11) {
      const f = d / len;
      if (f > 0.78 && (s + Math.floor(d)) % 2 === 0) continue; // airy ragged lower tips
      const lx = (128 + (sx - 128) * 0.45) * (1 - f) + (sx + sway * 0.72) * f;
      const ly = topY + d;
      if (ly > 246) break;
      for (const side of [-1, 1]) {
        if ((s + Math.floor(d) + side) % 3 === 0) continue; // organic sky gaps
        const ang = side * (0.35 + ((s + d) % 3) * 0.16);
        wcCtx.save();
        wcCtx.translate(lx + side * 4.2, ly);
        wcCtx.rotate(ang);
        wcCtx.fillStyle = strandLeaves[(s * 3 + Math.floor(d)) % strandLeaves.length];
        wcCtx.beginPath();
        wcCtx.ellipse(0, 4, 3.6 + (1 - f) * 1.8, 7.8 + (1 - f) * 2.4, 0, 0, Math.PI * 2);
        wcCtx.fill();
        wcCtx.restore();
      }
    }
  }
  const hsWeepingCanopy = finalizeCutoutTex(wcC);

  // 14. Tinted-Ready Organic Leafy Foliage Cluster Card (alpha-tested crisp leaves with dappled openings!)
  const [fcC, fcCtx] = makeCanvas(256, 256);
  fcCtx.clearRect(0, 0, 256, 256);
  const leafCount = 115;
  for (let i = 0; i < leafCount; i++) {
    const h1 = Math.abs(Math.sin(i * 12.9898 + 0.7) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 78.233 + 1.9) * 19341.123) % 1;
    const h3 = Math.abs(Math.sin(i * 45.164 + 3.1) * 29183.71) % 1;
    const rad = Math.sqrt(h1) * 94;
    const ang = h2 * Math.PI * 2;
    const lx = 128 + Math.cos(ang) * rad;
    const ly = 128 + Math.sin(ang) * rad;
    // Lightness gradient: brighter sunlit leaves near top-center, deeper shaded leaves near bottom/inner core
    const lum = Math.round(145 + (1 - ly / 256) * 70 + h3 * 36);
    const lC = Math.min(255, lum);
    fcCtx.save();
    fcCtx.translate(lx, ly);
    fcCtx.rotate(ang + (h3 - 0.5) * 1.1);
    fcCtx.fillStyle = `rgb(${lC}, ${Math.min(255, lC + 6)}, ${Math.max(0, lC - 10)})`;
    fcCtx.beginPath();
    fcCtx.ellipse(0, 0, 11 + h3 * 9, 17 + h1 * 10, 0, 0, Math.PI * 2);
    fcCtx.fill();
    fcCtx.restore();
  }
  const hsFoliageCluster = finalizeCutoutTex(fcC);

  return {
    hsBlueCourtTile,
    hsGreenCourt,
    hsOrangeBlackCurb,
    hsWhiteBrick,
    hsTravertineStone,
    hsMainTileSign,
    hsOrnateIronDoor,
    hsGateSignToHs,
    hsGateSignToElem,
    hsCorrugatedRoof,
    hsEntryRiverMural,
    hsPalmFrond,
    hsPalmBark,
    hsWeepingCanopy,
    hsFoliageCluster,
  };
}

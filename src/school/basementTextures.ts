import * as THREE from 'three';

export interface BasementTextures {
  basementMarbleFloor: THREE.CanvasTexture;
  basementStripeWall: THREE.CanvasTexture;
  basementVerticalPanel: THREE.CanvasTexture;
  sadraParquetFloor: THREE.CanvasTexture;
  basementLandingTiles: THREE.CanvasTexture;
  welcomeBannerStanding: THREE.CanvasTexture;
  libraryQuoteSign: THREE.CanvasTexture;
  managementPlaque: THREE.CanvasTexture;
  sadraDoorSign: THREE.CanvasTexture;
  pantrySign: THREE.CanvasTexture;
  itSign: THREE.CanvasTexture;
  counselingSign: THREE.CanvasTexture;
  supportSign: THREE.CanvasTexture;
  deputySign: THREE.CanvasTexture;
  restroomSign: THREE.CanvasTexture;
  nursesPoster: THREE.CanvasTexture;
  brochureRackTex: THREE.CanvasTexture;
  uniGlassEmblem: THREE.CanvasTexture;
  atmFront: THREE.CanvasTexture;
  sadraCalligraphyBoard: THREE.CanvasTexture;
  sadraLeadersPortrait: THREE.CanvasTexture;
  sadraGoldBanner: THREE.CanvasTexture;
  sadraBlueBanner: THREE.CanvasTexture;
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

function createRoomPlaque(
  text: string,
  subtext: string | null,
  aniso: number,
  bg = '#dfd2bc',
  border = '#3b2417',
  fg = '#23150d'
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subtext) {
    ctx.font = 'bold 34px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(text, 256, 48, 468);
    ctx.font = 'bold 22px Vazirmatn, Tahoma, sans-serif';
    ctx.fillStyle = '#5c4333';
    ctx.fillText(subtext, 256, 94, 468);
  } else {
    ctx.font = 'bold 40px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(text, 256, 66, 468);
  }
  return makeTex(c, aniso, 1, 1);
}

export function createBasementTextures(aniso: number): BasementTextures {
  // 1. Bright Glossy Large-Format White/Light-Gray Marble Ceramic Floor Tiles (Basement Hall & Corridor)
  const [mfC, mfCtx] = makeCanvas(512, 512);
  mfCtx.fillStyle = '#dfe3e7';
  mfCtx.fillRect(0, 0, 512, 512);
  const tile = 256;
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const x0 = tx * tile;
      const y0 = ty * tile;
      const g = mfCtx.createLinearGradient(x0, y0, x0 + tile, y0 + tile);
      g.addColorStop(0, (tx + ty) % 2 === 0 ? '#e8ecef' : '#e4e8ec');
      g.addColorStop(0.5, '#dde2e7');
      g.addColorStop(1, '#d5dbe1');
      mfCtx.fillStyle = g;
      mfCtx.fillRect(x0 + 2, y0 + 2, tile - 4, tile - 4);

      // Delicate pale gray marble veins
      mfCtx.strokeStyle = 'rgba(148, 160, 174, 0.24)';
      mfCtx.lineWidth = 2.2;
      for (let v = 0; v < 4; v++) {
        mfCtx.beginPath();
        const sy = y0 + 36 + v * 58 + ((tx * 19 + ty * 31) % 24);
        mfCtx.moveTo(x0 + 6, sy);
        mfCtx.bezierCurveTo(
          x0 + 85,
          sy + (v % 2 === 0 ? 18 : -16),
          x0 + 170,
          sy + (v % 2 === 0 ? -14 : 18),
          x0 + tile - 6,
          sy + 8
        );
        mfCtx.stroke();
      }

      // Crisp thin grout seams
      mfCtx.strokeStyle = 'rgba(120, 128, 138, 0.52)';
      mfCtx.lineWidth = 2.5;
      mfCtx.strokeRect(x0 + 1, y0 + 1, tile - 2, tile - 2);
    }
  }
  const basementMarbleFloor = makeTex(mfC, aniso, 4.5, 6.5);

  // 2. Iconic Basement Horizontal Cream-Wood & Dark Espresso-Brown Striped Wall Paneling!
  //    Matches Photos 080, 083, 084, 091, 092, 093, 095, 096:
  //    Top dark espresso cornice band -> upper cream wood -> upper-mid dark espresso stripe ->
  //    wide center cream wood -> lower-mid dark espresso stripe -> bottom cream wood + dark baseboard.
  const [swC, swCtx] = makeCanvas(512, 512);
  const drawWoodBand = (y: number, h: number, baseA: string, baseB: string, grainCol: string) => {
    const g = swCtx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, baseA);
    g.addColorStop(0.5, baseB);
    g.addColorStop(1, baseA);
    swCtx.fillStyle = g;
    swCtx.fillRect(0, y, 512, h);
    swCtx.fillStyle = grainCol;
    for (let gy = y + 4; gy < y + h - 2; gy += 7) {
      swCtx.fillRect(0, gy, 512, 1.5);
    }
    // Horizontal plank seams
    swCtx.fillStyle = 'rgba(35, 22, 14, 0.25)';
    swCtx.fillRect(0, y, 512, 2);
    swCtx.fillRect(0, y + h - 2, 512, 2);
  };
  // Top espresso crown (0..44)
  drawWoodBand(0, 44, '#2a1c15', '#36241b', 'rgba(255,220,190,0.04)');
  // Upper light cream oak (44..116)
  drawWoodBand(44, 72, '#d9c2a3', '#e2cdb0', 'rgba(130,96,62,0.12)');
  // Upper espresso accent stripe (116..182)
  drawWoodBand(116, 66, '#2d1e17', '#3a271e', 'rgba(255,220,190,0.04)');
  // Wide middle cream oak (182..328)
  drawWoodBand(182, 146, '#dbc4a6', '#e5d1b4', 'rgba(130,96,62,0.11)');
  // Lower espresso accent stripe (328..396)
  drawWoodBand(328, 68, '#2b1c15', '#39261d', 'rgba(255,220,190,0.04)');
  // Bottom cream oak (396..492)
  drawWoodBand(396, 96, '#d6be9e', '#e0cab0', 'rgba(130,96,62,0.12)');
  // Dark espresso baseboard (492..512)
  drawWoodBand(492, 20, '#221510', '#2b1b14', 'rgba(255,220,190,0.03)');

  // Subtle vertical panel trim divider every 512px
  swCtx.fillStyle = 'rgba(42, 27, 19, 0.35)';
  swCtx.fillRect(0, 0, 3, 512);
  swCtx.fillRect(509, 0, 3, 512);
  const basementStripeWall = makeTex(swC, aniso, 1, 1);

  // 3. Warm Light-Beige Vertical Fluted Wall Paneling (Sadra Conference Hall & Corridor Right Wall)
  const [vpC, vpCtx] = makeCanvas(512, 512);
  const slatCount = 16;
  const slatW = 512 / slatCount;
  for (let i = 0; i < slatCount; i++) {
    const x = i * slatW;
    const g = vpCtx.createLinearGradient(x, 0, x + slatW, 0);
    g.addColorStop(0, '#cfc2af');
    g.addColorStop(0.14, '#e3d8c7');
    g.addColorStop(0.65, '#dcd0be');
    g.addColorStop(0.92, '#cbbda9');
    g.addColorStop(1, '#9e8f7b');
    vpCtx.fillStyle = g;
    vpCtx.fillRect(x, 0, slatW, 512);
    // Fine vertical grain lines
    vpCtx.fillStyle = 'rgba(120, 96, 72, 0.08)';
    vpCtx.fillRect(x + 6, 0, 2, 512);
    vpCtx.fillRect(x + slatW * 0.55, 0, 1.5, 512);
  }
  // Top espresso crown band & dark baseboard integrated cleanly
  vpCtx.fillStyle = '#312018';
  vpCtx.fillRect(0, 0, 512, 34);
  vpCtx.fillStyle = '#291a13';
  vpCtx.fillRect(0, 490, 512, 22);
  const basementVerticalPanel = makeTex(vpC, aniso, 3, 1);

  // 4. Sadra Conference Hall Warm Walnut Wood Laminate Parquet Floor (Photos 097..100!)
  const [spC, spCtx] = makeCanvas(512, 512);
  spCtx.fillStyle = '#8b623f';
  spCtx.fillRect(0, 0, 512, 512);
  const plankRows = 8;
  const pH = 512 / plankRows;
  const plankPalette = ['#9a6f47', '#895f3c', '#a67b52', '#7e5636', '#946a44', '#a1754c'];
  for (let row = 0; row < plankRows; row++) {
    const y = row * pH;
    const shift = (row % 3) * 140;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + shift;
      const shade = plankPalette[(row * 3 + col + 8) % plankPalette.length];
      spCtx.fillStyle = shade;
      spCtx.fillRect(x + 1, y + 1, 254, pH - 2);
      // Warm longitudinal walnut grain streaks
      spCtx.fillStyle = 'rgba(255, 225, 188, 0.08)';
      spCtx.fillRect(x + 4, y + 8, 246, 5);
      spCtx.fillStyle = 'rgba(50, 28, 12, 0.14)';
      spCtx.fillRect(x + 4, y + pH * 0.48, 246, 4);
      spCtx.fillRect(x + 4, y + pH * 0.78, 246, 3);
      // Plank seam borders
      spCtx.strokeStyle = 'rgba(48, 28, 14, 0.45)';
      spCtx.lineWidth = 2;
      spCtx.strokeRect(x + 1, y + 1, 254, pH - 2);
    }
  }
  const sadraParquetFloor = makeTex(spC, aniso, 5.5, 2.8);

  // 5. Checkered Gray/Black/Terracotta Mid-Landing Ceramic Floor Tiles (Photos 079 & 082!)
  const [ltC, ltCtx] = makeCanvas(512, 512);
  ltCtx.fillStyle = '#aeb3b2';
  ltCtx.fillRect(0, 0, 512, 512);
  const pattern = [
    [0, 1, 0, 2, 0, 0, 1, 0],
    [2, 0, 0, 0, 1, 0, 0, 2],
    [0, 0, 1, 0, 0, 2, 0, 0],
    [0, 2, 0, 0, 0, 1, 0, 1],
    [1, 0, 0, 2, 0, 0, 2, 0],
    [0, 0, 2, 0, 1, 0, 0, 0],
    [2, 1, 0, 0, 0, 2, 1, 0],
    [0, 0, 1, 0, 2, 0, 0, 1],
  ];
  const cell = 64;
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      const code = pattern[gy][gx];
      ltCtx.fillStyle =
        code === 1
          ? '#222428'
          : code === 2
            ? '#dd8e6d'
            : (gx + gy) % 2 === 0
              ? '#c0c5c4'
              : '#b5baba';
      ltCtx.fillRect(gx * cell + 2, gy * cell + 2, cell - 4, cell - 4);
      ltCtx.strokeStyle = '#707676';
      ltCtx.lineWidth = 2;
      ltCtx.strokeRect(gx * cell + 1, gy * cell + 1, cell - 2, cell - 2);
    }
  }
  const basementLandingTiles = makeTex(ltC, aniso, 2.2, 1.4);

  // 6. Standing Blue-Gold Roll-Up Welcome Banner ("مقدمتان گلباران" — Photo 081)
  const [wbC, wbCtx] = makeCanvas(256, 512);
  const wbG = wbCtx.createLinearGradient(0, 0, 0, 512);
  wbG.addColorStop(0, '#0f2f66');
  wbG.addColorStop(0.45, '#1b4f9c');
  wbG.addColorStop(1, '#0b224d');
  wbCtx.fillStyle = wbG;
  wbCtx.fillRect(0, 0, 256, 512);
  wbCtx.strokeStyle = '#eab308';
  wbCtx.lineWidth = 8;
  wbCtx.strokeRect(10, 10, 236, 492);
  // Decorative golden Islamic arch medallion
  wbCtx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
  wbCtx.lineWidth = 3;
  wbCtx.beginPath();
  wbCtx.arc(128, 128, 62, 0, Math.PI * 2);
  wbCtx.stroke();
  wbCtx.fillStyle = '#fef08a';
  wbCtx.textAlign = 'center';
  wbCtx.textBaseline = 'middle';
  wbCtx.font = 'bold 34px Vazirmatn, Tahoma, sans-serif';
  wbCtx.fillText('مقدمتان', 128, 188);
  wbCtx.font = 'bold 38px Vazirmatn, Tahoma, sans-serif';
  wbCtx.fillText('گلباران', 128, 240);
  wbCtx.fillStyle = '#e0f2fe';
  wbCtx.font = 'bold 20px Vazirmatn, Tahoma, sans-serif';
  wbCtx.fillText('مجتمع آموزشی - فرهنگی', 128, 340);
  wbCtx.fillText('دانشگاه علوم پزشکی شیراز', 128, 378);
  wbCtx.fillStyle = '#93c5fd';
  wbCtx.font = '600 18px Vazirmatn, Tahoma, sans-serif';
  wbCtx.fillText('حوزه مرکزی', 128, 424);
  const welcomeBannerStanding = makeTex(wbC, aniso, 1, 1);

  // 7. Library Quote Header ("کتاب خاموش‌ترین فریاد دانایی" — Photo 081)
  const libraryQuoteSign = createRoomPlaque(
    'کتاب خاموش‌ترین فریاد دانایی',
    null,
    aniso,
    '#f4efe4',
    '#4a2e1d',
    '#1e3a5f'
  );

  // 8. Official Basement Room Plaques
  const managementPlaque = createRoomPlaque(
    'حوزه مدیریت  |  حسابداری',
    null,
    aniso,
    '#342218',
    '#d4af5a',
    '#f8ebd0'
  );
  const sadraDoorSign = createRoomPlaque(
    'سالن جلسات صدرا',
    '2P13',
    aniso,
    '#e7dcc8',
    '#3e271a',
    '#22150d'
  );
  const pantrySign = createRoomPlaque('آبدارخانه', null, aniso, '#ebe2d0', '#4a3222', '#261810');
  const itSign = createRoomPlaque('فناوری اطلاعات', null, aniso, '#1e293b', '#94a3b8', '#f8fafc');
  const counselingSign = createRoomPlaque('واحد مشاوره', null, aniso, '#e7dcc8', '#3e271a', '#24160e');
  const supportSign = createRoomPlaque('امور عمومی و پشتیبانی', null, aniso, '#e7dcc8', '#3e271a', '#24160e');
  const deputySign = createRoomPlaque('معاونت آموزشی و پرورشی', null, aniso, '#e7dcc8', '#3e271a', '#24160e');
  const restroomSign = createRoomPlaque('سرویس بهداشتی همکاران', null, aniso, '#e2e8f0', '#475569', '#0f172a');

  // 9. Nurses Appreciation Poster ("سفیدپوشان صبور — ما قدردان شما هستیم" — Photos 092 & 093)
  const [npC, npCtx] = makeCanvas(256, 360);
  const npG = npCtx.createLinearGradient(0, 0, 0, 360);
  npG.addColorStop(0, '#c8e4f7');
  npG.addColorStop(0.55, '#eef7fd');
  npG.addColorStop(1, '#dbeafe');
  npCtx.fillStyle = npG;
  npCtx.fillRect(0, 0, 256, 360);
  npCtx.strokeStyle = '#1e40af';
  npCtx.lineWidth = 6;
  npCtx.strokeRect(5, 5, 246, 350);
  // Subtle Iran flag ribbon in upper left corner
  npCtx.fillStyle = '#22c55e';
  npCtx.fillRect(10, 10, 56, 8);
  npCtx.fillStyle = '#ffffff';
  npCtx.fillRect(10, 18, 56, 8);
  npCtx.fillStyle = '#ef4444';
  npCtx.fillRect(10, 26, 56, 8);
  // Radiant halo circle & healthcare emblem
  npCtx.fillStyle = 'rgba(255,255,255,0.75)';
  npCtx.beginPath();
  npCtx.arc(128, 92, 52, 0, Math.PI * 2);
  npCtx.fill();
  npCtx.fillStyle = '#0ea5e9';
  npCtx.beginPath();
  npCtx.arc(128, 86, 22, 0, Math.PI * 2);
  npCtx.fill();
  npCtx.fillStyle = '#f8fafc';
  npCtx.beginPath();
  npCtx.arc(128, 124, 34, Math.PI, 0);
  npCtx.fill();
  // Persian text
  npCtx.fillStyle = '#1e3a8a';
  npCtx.textAlign = 'center';
  npCtx.font = 'bold 28px Vazirmatn, Tahoma, sans-serif';
  npCtx.fillText('سفیدپوشان صبور', 128, 198);
  npCtx.font = 'bold 19px Vazirmatn, Tahoma, sans-serif';
  npCtx.fillStyle = '#0369a1';
  npCtx.fillText('ما قدردان شما هستیم', 128, 238);
  npCtx.fillStyle = '#d4b886';
  npCtx.fillRect(28, 262, 200, 38);
  npCtx.fillStyle = '#451a03';
  npCtx.font = 'bold 15px Vazirmatn, Tahoma, sans-serif';
  npCtx.fillText('یادمان پرستاران مدافع سلامت', 128, 286);
  npCtx.fillStyle = '#475569';
  npCtx.font = '600 12px Vazirmatn, Tahoma, sans-serif';
  npCtx.fillText('مجتمع آموزشی - فرهنگی علوم پزشکی شیراز', 128, 326);
  const nursesPoster = makeTex(npC, aniso, 1, 1);

  // 10. Espresso Wall-Mounted Brochure Rack ("مجتمع آموزشی فرهنگی دانشگاه علوم پزشکی شیراز" — Photo 086)
  const [brC, brCtx] = makeCanvas(384, 480);
  brCtx.fillStyle = '#2d1e17';
  brCtx.fillRect(0, 0, 384, 480);
  brCtx.strokeStyle = '#6b4c3a';
  brCtx.lineWidth = 8;
  brCtx.strokeRect(6, 6, 372, 468);
  brCtx.fillStyle = '#f5e6cc';
  brCtx.textAlign = 'center';
  brCtx.font = 'bold 20px Vazirmatn, Tahoma, sans-serif';
  brCtx.fillText('مجتمع آموزشی فرهنگی', 192, 42);
  brCtx.fillText('دانشگاه علوم پزشکی شیراز', 192, 72);
  // 2x2 grid of colorful pamphlets inside acrylic pockets
  const brochCols = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6'];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      const bx = 36 + c * 170;
      const by = 112 + r * 172;
      brCtx.fillStyle = '#f8fafc';
      brCtx.fillRect(bx, by, 142, 148);
      brCtx.fillStyle = brochCols[r * 2 + c];
      brCtx.fillRect(bx + 8, by + 8, 126, 48);
      brCtx.fillStyle = '#94a3b8';
      for (let ln = 0; ln < 4; ln++) {
        brCtx.fillRect(bx + 14, by + 72 + ln * 16, 114 - ln * 12, 7);
      }
      // Clear acrylic pocket lip
      brCtx.fillStyle = 'rgba(226, 232, 240, 0.36)';
      brCtx.fillRect(bx - 4, by + 86, 150, 66);
      brCtx.strokeStyle = 'rgba(255,255,255,0.65)';
      brCtx.lineWidth = 2;
      brCtx.strokeRect(bx - 4, by + 86, 150, 66);
    }
  }
  const brochureRackTex = makeTex(brC, aniso, 1, 1);

  // 11. Frosted White Circular University Emblem Decal for Automatic Glass Sliding Doors (Photo 086)
  const [emC, emCtx] = makeCanvas(256, 256);
  emCtx.clearRect(0, 0, 256, 256);
  emCtx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  emCtx.beginPath();
  emCtx.arc(128, 128, 112, 0, Math.PI * 2);
  emCtx.fill();
  emCtx.strokeStyle = '#1e3a5f';
  emCtx.lineWidth = 7;
  emCtx.beginPath();
  emCtx.arc(128, 128, 98, 0, Math.PI * 2);
  emCtx.stroke();
  emCtx.lineWidth = 4;
  emCtx.beginPath();
  emCtx.arc(128, 128, 72, 0, Math.PI * 2);
  emCtx.stroke();
  // Inner stylized caduceus & book motif
  emCtx.strokeStyle = '#1e3a5f';
  emCtx.lineWidth = 6;
  emCtx.beginPath();
  emCtx.moveTo(128, 76);
  emCtx.lineTo(128, 178);
  emCtx.stroke();
  emCtx.beginPath();
  emCtx.arc(128, 112, 28, 0, Math.PI);
  emCtx.stroke();
  emCtx.fillStyle = '#0f172a';
  emCtx.font = 'bold 16px Vazirmatn, Tahoma, sans-serif';
  emCtx.textAlign = 'center';
  emCtx.fillText('علوم پزشکی شیراز', 128, 212);
  const uniGlassEmblem = makeTex(emC, aniso, 1, 1);

  // 12. Bank ATM Machine Front Interface (Photo 083)
  const [atmC, atmCtx] = makeCanvas(256, 512);
  const atmG = atmCtx.createLinearGradient(0, 0, 256, 0);
  atmG.addColorStop(0, '#9aa3ad');
  atmG.addColorStop(0.5, '#b8c0c8');
  atmG.addColorStop(1, '#8d96a1');
  atmCtx.fillStyle = atmG;
  atmCtx.fillRect(0, 0, 256, 512);
  // Top bank header strip
  atmCtx.fillStyle = '#1e3a8a';
  atmCtx.fillRect(14, 16, 228, 52);
  atmCtx.fillStyle = '#ffffff';
  atmCtx.textAlign = 'center';
  atmCtx.font = 'bold 22px Vazirmatn, Tahoma, sans-serif';
  atmCtx.fillText('خودپرداز • ATM', 128, 48);
  // Screen recess
  atmCtx.fillStyle = '#1e293b';
  atmCtx.fillRect(24, 86, 208, 134);
  const scrG = atmCtx.createLinearGradient(34, 96, 222, 210);
  scrG.addColorStop(0, '#0284c7');
  scrG.addColorStop(1, '#1d4ed8');
  atmCtx.fillStyle = scrG;
  atmCtx.fillRect(36, 98, 184, 110);
  atmCtx.fillStyle = '#e0f2fe';
  atmCtx.font = 'bold 16px Vazirmatn, Tahoma, sans-serif';
  atmCtx.fillText('خوش آمدید', 128, 146);
  atmCtx.font = '13px Vazirmatn, Tahoma, sans-serif';
  atmCtx.fillText('کارت خود را وارد کنید', 128, 174);
  // Metal keypad + card slot + cash dispenser
  atmCtx.fillStyle = '#334155';
  atmCtx.fillRect(34, 244, 126, 84);
  atmCtx.fillStyle = '#cbd5e1';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      atmCtx.fillRect(42 + c * 28, 252 + r * 18, 20, 12);
    }
  }
  // Card slot (green glow bezel)
  atmCtx.fillStyle = '#16a34a';
  atmCtx.fillRect(178, 252, 46, 16);
  atmCtx.fillStyle = '#0f172a';
  atmCtx.fillRect(184, 257, 34, 6);
  // Cash dispenser slot
  atmCtx.fillStyle = '#1e293b';
  atmCtx.fillRect(36, 356, 184, 34);
  atmCtx.fillStyle = '#020617';
  atmCtx.fillRect(48, 366, 160, 14);
  const atmFront = makeTex(atmC, aniso, 1, 1);

  // 13. Sadra Hall Head-Wall & Corridor Framed Persian Calligraphy Art Board (Photos 091, 097, 098)
  const [cbC, cbCtx] = makeCanvas(640, 280);
  cbCtx.fillStyle = '#e7decb';
  cbCtx.fillRect(0, 0, 640, 280);
  cbCtx.strokeStyle = '#3a2518';
  cbCtx.lineWidth = 14;
  cbCtx.strokeRect(7, 7, 626, 266);
  cbCtx.strokeStyle = '#b48a3e';
  cbCtx.lineWidth = 4;
  cbCtx.strokeRect(22, 22, 596, 236);
  cbCtx.fillStyle = '#1f150f';
  cbCtx.textAlign = 'center';
  cbCtx.textBaseline = 'middle';
  cbCtx.font = 'bold 34px Vazirmatn, Tahoma, sans-serif';
  cbCtx.fillText('بسم الله الرحمن الرحیم', 320, 68);
  cbCtx.font = 'bold 28px Vazirmatn, Tahoma, sans-serif';
  cbCtx.fillStyle = '#4a2e1a';
  cbCtx.fillText('سالن جلسات و هم‌اندیشی صدرا', 320, 138);
  cbCtx.font = 'bold 27px Vazirmatn, Tahoma, sans-serif';
  cbCtx.fillStyle = '#0f2d52';
  cbCtx.fillText('« مجتمع آموزشی فرهنگی دانشگاه علوم پزشکی شیراز »', 320, 206);
  const sadraCalligraphyBoard = makeTex(cbC, aniso, 1, 1);

  // 14. Framed Official Leadership Portrait (Photos 097 & 098)
  const [lpC, lpCtx] = makeCanvas(256, 180);
  lpCtx.fillStyle = '#e6edf5';
  lpCtx.fillRect(0, 0, 256, 180);
  lpCtx.strokeStyle = '#3b2b1e';
  lpCtx.lineWidth = 10;
  lpCtx.strokeRect(5, 5, 246, 170);
  [84, 172].forEach((px) => {
    lpCtx.fillStyle = '#1e293b';
    lpCtx.beginPath();
    lpCtx.arc(px, 140, 36, Math.PI, 0);
    lpCtx.fill();
    lpCtx.fillStyle = '#d6b494';
    lpCtx.beginPath();
    lpCtx.arc(px, 84, 20, 0, Math.PI * 2);
    lpCtx.fill();
    lpCtx.fillStyle = '#0f172a';
    lpCtx.beginPath();
    lpCtx.arc(px, 68, 22, Math.PI, 0);
    lpCtx.fill();
  });
  const sadraLeadersPortrait = makeTex(lpC, aniso, 1, 1);

  // 15. Sadra Hall Foot-Wall Official Gold-Arch Banner (Left of Whiteboard, Photos 099 & 100)
  const [gbC, gbCtx] = makeCanvas(384, 240);
  const gbG = gbCtx.createLinearGradient(0, 0, 384, 240);
  gbG.addColorStop(0, '#c8b48c');
  gbG.addColorStop(0.5, '#e8dbc0');
  gbG.addColorStop(1, '#b9a276');
  gbCtx.fillStyle = gbG;
  gbCtx.fillRect(0, 0, 384, 240);
  // Subtle flag ribbon top-left
  gbCtx.fillStyle = '#16a34a';
  gbCtx.fillRect(0, 0, 384, 10);
  gbCtx.fillStyle = '#dc2626';
  gbCtx.fillRect(0, 230, 384, 10);
  // Dark gold-bordered oval medallion
  gbCtx.fillStyle = '#1c1917';
  gbCtx.beginPath();
  gbCtx.ellipse(192, 126, 152, 72, 0, 0, Math.PI * 2);
  gbCtx.fill();
  gbCtx.strokeStyle = '#eab308';
  gbCtx.lineWidth = 6;
  gbCtx.stroke();
  gbCtx.fillStyle = '#fef08a';
  gbCtx.textAlign = 'center';
  gbCtx.textBaseline = 'middle';
  gbCtx.font = 'bold 26px Vazirmatn, Tahoma, sans-serif';
  gbCtx.fillText('آموزش، پژوهش و تعالی', 192, 114);
  gbCtx.font = '600 18px Vazirmatn, Tahoma, sans-serif';
  gbCtx.fillStyle = '#fde68a';
  gbCtx.fillText('دانشگاه علوم پزشکی شیراز', 192, 152);
  const sadraGoldBanner = makeTex(gbC, aniso, 1, 1);

  // 16. Sadra Hall Foot-Wall Deep-Blue Calligraphy Banner (Right of Whiteboard, Photos 099 & 100)
  const [bbC, bbCtx] = makeCanvas(384, 240);
  const bbG = bbCtx.createLinearGradient(0, 0, 384, 240);
  bbG.addColorStop(0, '#102c66');
  bbG.addColorStop(0.5, '#1d4ed8');
  bbG.addColorStop(1, '#0f2354');
  bbCtx.fillStyle = bbG;
  bbCtx.fillRect(0, 0, 384, 240);
  bbCtx.strokeStyle = '#93c5fd';
  bbCtx.lineWidth = 6;
  bbCtx.strokeRect(8, 8, 368, 224);
  bbCtx.strokeStyle = 'rgba(255,255,255,0.28)';
  bbCtx.lineWidth = 3;
  bbCtx.beginPath();
  bbCtx.ellipse(192, 120, 148, 72, 0, 0, Math.PI * 2);
  bbCtx.stroke();
  bbCtx.fillStyle = '#ffffff';
  bbCtx.textAlign = 'center';
  bbCtx.textBaseline = 'middle';
  bbCtx.font = 'bold 26px Vazirmatn, Tahoma, sans-serif';
  bbCtx.fillText('همدلی و هم‌زبانی', 192, 102);
  bbCtx.fillStyle = '#bae6fd';
  bbCtx.font = '600 21px Vazirmatn, Tahoma, sans-serif';
  bbCtx.fillText('در مسیر پیشرفت علمی', 192, 146);
  const sadraBlueBanner = makeTex(bbC, aniso, 1, 1);

  return {
    basementMarbleFloor,
    basementStripeWall,
    basementVerticalPanel,
    sadraParquetFloor,
    basementLandingTiles,
    welcomeBannerStanding,
    libraryQuoteSign,
    managementPlaque,
    sadraDoorSign,
    pantrySign,
    itSign,
    counselingSign,
    supportSign,
    deputySign,
    restroomSign,
    nursesPoster,
    brochureRackTex,
    uniGlassEmblem,
    atmFront,
    sadraCalligraphyBoard,
    sadraLeadersPortrait,
    sadraGoldBanner,
    sadraBlueBanner,
  };
}

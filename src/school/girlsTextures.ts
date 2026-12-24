import * as THREE from 'three';

export interface GirlsSchoolTextures {
  copyShopSign: THREE.CanvasTexture;
  girlsMainSign: THREE.CanvasTexture;
  girlsHonorBanner: THREE.CanvasTexture;
  girlsRockCrag: THREE.CanvasTexture;
  girlsMosquePhotos: THREE.CanvasTexture;
  girlsRiverMural: THREE.CanvasTexture;
  girlsMosqueArchWin: THREE.CanvasTexture;
  palmFrond: THREE.CanvasTexture;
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

export function createGirlsSchoolTextures(aniso: number): GirlsSchoolTextures {
  let seed = 88421;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 1. Dark-Burgundy Directional Sign ("مدرسه دخترانه →") in the Connecting Passage
  const [csC, csCtx] = makeCanvas(512, 320);
  const csGrad = csCtx.createLinearGradient(0, 0, 512, 320);
  csGrad.addColorStop(0, '#6e191c');
  csGrad.addColorStop(0.5, '#7f1f22');
  csGrad.addColorStop(1, '#5e1417');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 512, 320);
  csCtx.strokeStyle = '#ece6dc';
  csCtx.lineWidth = 10;
  csCtx.strokeRect(12, 12, 488, 296);
  csCtx.fillStyle = '#f8f4ee';
  csCtx.textAlign = 'center';
  csCtx.textBaseline = 'middle';
  csCtx.font = 'bold 58px Vazirmatn, Tahoma, sans-serif';
  csCtx.fillText('مدرسه دخترانه', 256, 114, 444);
  // Crisp thick white directional arrow pointing right (toward open doorway)
  csCtx.fillStyle = '#f8f4ee';
  csCtx.fillRect(92, 224, 272, 22);
  csCtx.beginPath();
  csCtx.moveTo(354, 198);
  csCtx.lineTo(428, 235);
  csCtx.lineTo(354, 272);
  csCtx.closePath();
  csCtx.fill();
  const copyShopSign = finalizeTex(csC, aniso, 1, 1);

  // 2. Oval Blue Ceramic Entrance Sign for Girls' Elementary School (Photos 961, 963, 964 — generous inner oval padding!)
  const [gmC, gmCtx] = makeCanvas(768, 256);
  gmCtx.fillStyle = '#dce6f2';
  gmCtx.fillRect(0, 0, 768, 256);
  // Subtle ceramic mosaic tile grid
  gmCtx.strokeStyle = 'rgba(29, 70, 133, 0.14)';
  gmCtx.lineWidth = 1.2;
  for (let gx = 0; gx < 768; gx += 32) {
    gmCtx.beginPath();
    gmCtx.moveTo(gx, 0);
    gmCtx.lineTo(gx, 256);
    gmCtx.stroke();
  }
  for (let gy = 0; gy < 256; gy += 32) {
    gmCtx.beginPath();
    gmCtx.moveTo(0, gy);
    gmCtx.lineTo(768, gy);
    gmCtx.stroke();
  }
  gmCtx.strokeStyle = '#1d4685';
  gmCtx.lineWidth = 11;
  gmCtx.strokeRect(7, 7, 754, 242);
  // Wide cobalt-blue oval cartouche with ample margin for Persian text
  gmCtx.fillStyle = '#123173';
  gmCtx.beginPath();
  gmCtx.ellipse(384, 128, 344, 98, 0, 0, Math.PI * 2);
  gmCtx.fill();
  gmCtx.strokeStyle = '#7dd3fc';
  gmCtx.lineWidth = 4.5;
  gmCtx.stroke();
  gmCtx.fillStyle = '#ffffff';
  gmCtx.textAlign = 'center';
  gmCtx.textBaseline = 'middle';
  gmCtx.font = 'bold 26px Vazirmatn, Tahoma, sans-serif';
  gmCtx.fillText('مجتمع آموزشی دانشگاه علوم پزشکی شیراز', 384, 98, 540);
  gmCtx.fillStyle = '#f5d0fe';
  gmCtx.font = 'bold 28px Vazirmatn, Tahoma, sans-serif';
  gmCtx.fillText('دبستان دخترانه', 384, 158, 420);
  const girlsMainSign = finalizeTex(gmC, aniso, 1, 1);

  // 3. White Canopy Achievement Honor Banners ("موفقیت‌های دبستان دخترانه علوم پزشکی شیراز", Photos 959, 960, 962!)
  const [hbC, hbCtx] = makeCanvas(512, 256);
  hbCtx.fillStyle = '#f6f5f9';
  hbCtx.fillRect(0, 0, 512, 256);
  hbCtx.strokeStyle = '#b4537a';
  hbCtx.lineWidth = 6;
  hbCtx.strokeRect(5, 5, 502, 246);
  // Decorative purple corner floral motifs
  [
    [34, 222],
    [478, 222],
  ].forEach(([fx, fy]) => {
    hbCtx.fillStyle = 'rgba(126, 34, 108, 0.28)';
    hbCtx.beginPath();
    hbCtx.arc(fx, fy, 22, 0, Math.PI * 2);
    hbCtx.fill();
    hbCtx.fillStyle = 'rgba(168, 85, 165, 0.35)';
    hbCtx.beginPath();
    hbCtx.arc(fx + (fx < 256 ? 14 : -14), fy - 14, 14, 0, Math.PI * 2);
    hbCtx.fill();
  });
  // Burgundy-pink top ribbon banner
  hbCtx.fillStyle = '#9f2c4f';
  hbCtx.beginPath();
  hbCtx.ellipse(256, 36, 206, 21, 0, 0, Math.PI * 2);
  hbCtx.fill();
  hbCtx.fillStyle = '#ffffff';
  hbCtx.font = 'bold 16px Vazirmatn, Tahoma, sans-serif';
  hbCtx.textAlign = 'center';
  hbCtx.textBaseline = 'middle';
  hbCtx.fillText('موفقیت‌های دبستان دخترانه علوم پزشکی شیراز', 256, 36, 360);
  // Structured columns of achievement pills (matches the clean grid visible in Photos 959-962!)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const bx = 36 + col * 90;
      const by = 72 + row * 42;
      hbCtx.fillStyle = '#8b2646';
      hbCtx.fillRect(bx, by, 76, 12);
      hbCtx.fillStyle = '#e2e8f0';
      hbCtx.fillRect(bx, by + 13, 76, 16);
      hbCtx.fillStyle = '#475569';
      hbCtx.fillRect(bx + 10, by + 19, 56, 4);
    }
  }
  const girlsHonorBanner = finalizeTex(hbC, aniso, 1, 1);

  // 4. Sculpted Wet Mountain Rockery Stone Texture (Photos 958, 959, 960!)
  const [rkC, rkCtx] = makeCanvas(256, 256);
  rkCtx.fillStyle = '#5c554c';
  rkCtx.fillRect(0, 0, 256, 256);
  const rockShades = ['#4a453e', '#6f6659', '#7d7469', '#3d3a36', '#5d6552', '#8e8271', '#453e37'];
  for (let i = 0; i < 480; i++) {
    const rx = rand() * 256;
    const ry = rand() * 256;
    const rw = 10 + rand() * 34;
    const rh = 6 + rand() * 24;
    rkCtx.fillStyle = rockShades[Math.floor(rand() * rockShades.length)];
    rkCtx.beginPath();
    rkCtx.moveTo(rx, ry);
    rkCtx.lineTo(rx + rw * 0.7, ry - rh * 0.3);
    rkCtx.lineTo(rx + rw, ry + rh * 0.4);
    rkCtx.lineTo(rx + rw * 0.3, ry + rh);
    rkCtx.closePath();
    rkCtx.fill();
  }
  // Wet mineral crevices & subtle mossy cascade streaks
  rkCtx.strokeStyle = 'rgba(20, 18, 15, 0.45)';
  rkCtx.lineWidth = 2;
  for (let i = 0; i < 38; i++) {
    const sx = rand() * 256;
    const sy = rand() * 256;
    rkCtx.beginPath();
    rkCtx.moveTo(sx, sy);
    rkCtx.lineTo(sx + (rand() - 0.5) * 44, sy + 18 + rand() * 48);
    rkCtx.stroke();
  }
  const girlsRockCrag = finalizeTex(rkC, aniso, 2.2, 2.2);

  // 5. Mosque North-Face Student Portrait Banner (Photos 962 & 965 — clean padded header!)
  const [mpC, mpCtx] = makeCanvas(512, 320);
  const mpG = mpCtx.createLinearGradient(0, 0, 512, 320);
  mpG.addColorStop(0, '#dbeeff');
  mpG.addColorStop(0.5, '#f4f9ff');
  mpG.addColorStop(1, '#e1eefb');
  mpCtx.fillStyle = mpG;
  mpCtx.fillRect(0, 0, 512, 320);
  mpCtx.strokeStyle = '#60a5fa';
  mpCtx.lineWidth = 8;
  mpCtx.strokeRect(6, 6, 500, 308);
  mpCtx.fillStyle = '#1e40af';
  mpCtx.font = 'bold 20px Vazirmatn, Tahoma, sans-serif';
  mpCtx.textAlign = 'center';
  mpCtx.textBaseline = 'middle';
  mpCtx.fillText('دانش‌آموزان برگزیده دبستان دخترانه علوم پزشکی', 256, 36, 456);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const cx = 64 + col * 96;
      const cy = 96 + row * 82;
      mpCtx.fillStyle = '#ffffff';
      mpCtx.beginPath();
      mpCtx.arc(cx, cy, 30, 0, Math.PI * 2);
      mpCtx.fill();
      mpCtx.strokeStyle = '#c084fc';
      mpCtx.lineWidth = 3;
      mpCtx.stroke();
      mpCtx.fillStyle = '#e0f2fe';
      mpCtx.beginPath();
      mpCtx.arc(cx, cy, 24, 0, Math.PI * 2);
      mpCtx.fill();
      mpCtx.fillStyle = '#6d28d9';
      mpCtx.beginPath();
      mpCtx.arc(cx, cy + 16, 15, Math.PI, 0);
      mpCtx.fill();
      mpCtx.fillStyle = '#f1c7a4';
      mpCtx.beginPath();
      mpCtx.arc(cx, cy - 2, 10, 0, Math.PI * 2);
      mpCtx.fill();
    }
  }
  const girlsMosquePhotos = finalizeTex(mpC, aniso, 1, 1);

  // 6. Painted Green-Valley & Blue-River Nature Wall Mural (Photos 967, 968, 969, 970!)
  const [rmC, rmCtx] = makeCanvas(512, 256);
  const rmSky = rmCtx.createLinearGradient(0, 0, 0, 256);
  rmSky.addColorStop(0, '#5ba7e2');
  rmSky.addColorStop(0.45, '#b6dff7');
  rmSky.addColorStop(0.55, '#598d4b');
  rmSky.addColorStop(1, '#3b6b33');
  rmCtx.fillStyle = rmSky;
  rmCtx.fillRect(0, 0, 512, 256);
  // Distant mountain silhouette
  rmCtx.fillStyle = '#7ba2ba';
  rmCtx.beginPath();
  rmCtx.moveTo(0, 128);
  rmCtx.lineTo(110, 74);
  rmCtx.lineTo(235, 118);
  rmCtx.lineTo(368, 66);
  rmCtx.lineTo(512, 120);
  rmCtx.lineTo(512, 145);
  rmCtx.lineTo(0, 145);
  rmCtx.closePath();
  rmCtx.fill();
  // Winding sky-blue river stream
  rmCtx.fillStyle = '#5eb6e6';
  rmCtx.beginPath();
  rmCtx.moveTo(232, 134);
  rmCtx.quadraticCurveTo(285, 175, 225, 215);
  rmCtx.quadraticCurveTo(185, 236, 170, 256);
  rmCtx.lineTo(288, 256);
  rmCtx.quadraticCurveTo(320, 215, 290, 175);
  rmCtx.quadraticCurveTo(270, 148, 252, 134);
  rmCtx.closePath();
  rmCtx.fill();
  // Lush green trees flanking the riverbanks
  [54, 126, 386, 458].forEach((tx) => {
    rmCtx.fillStyle = '#2d5c28';
    rmCtx.beginPath();
    rmCtx.arc(tx, 152, 42, 0, Math.PI * 2);
    rmCtx.fill();
    rmCtx.fillStyle = '#48823c';
    rmCtx.beginPath();
    rmCtx.arc(tx - 8, 142, 28, 0, Math.PI * 2);
    rmCtx.fill();
  });
  const girlsRiverMural = finalizeTex(rmC, aniso, 1, 1);

  // 7. Mosque Islamic Pointed-Arch Tiled Window Surround + Diamond Bars (Photos 962, 965, 971!)
  const [maC, maCtx] = makeCanvas(256, 320);
  maCtx.fillStyle = '#c8d6e5';
  maCtx.fillRect(0, 0, 256, 320);
  // Outer blue-and-cream geometric mosaic tile border
  maCtx.strokeStyle = '#1e4a8a';
  maCtx.lineWidth = 14;
  maCtx.strokeRect(7, 7, 242, 306);
  maCtx.strokeStyle = '#4ea5d9';
  maCtx.lineWidth = 4;
  maCtx.strokeRect(20, 20, 216, 280);
  // Pointed Persian arch window cutout
  maCtx.fillStyle = '#26394d';
  maCtx.beginPath();
  maCtx.moveTo(46, 288);
  maCtx.lineTo(46, 132);
  maCtx.quadraticCurveTo(46, 56, 128, 36);
  maCtx.quadraticCurveTo(210, 56, 210, 132);
  maCtx.lineTo(210, 288);
  maCtx.closePath();
  maCtx.fill();
  // White ornamental diamond security lattice bars inside arch
  maCtx.strokeStyle = '#f8fafc';
  maCtx.lineWidth = 6;
  maCtx.stroke();
  maCtx.lineWidth = 4.5;
  for (let x = 78; x <= 178; x += 50) {
    maCtx.beginPath();
    maCtx.moveTo(x, 60);
    maCtx.lineTo(x, 288);
    maCtx.stroke();
  }
  for (let y = 110; y <= 240; y += 62) {
    maCtx.beginPath();
    maCtx.moveTo(46, y);
    maCtx.lineTo(210, y);
    maCtx.stroke();
  }
  const girlsMosqueArchWin = finalizeTex(maC, aniso, 1, 1);

  // 8. Feathery Shiraz Date-Palm Frond Alpha-Tested Texture (Photos 967, 968, 969!)
  const [pfC, pfCtx] = makeCanvas(256, 256);
  pfCtx.clearRect(0, 0, 256, 256);
  pfCtx.strokeStyle = '#3b662c';
  pfCtx.lineWidth = 6;
  pfCtx.beginPath();
  pfCtx.moveTo(128, 250);
  pfCtx.quadraticCurveTo(128, 120, 128, 12);
  pfCtx.stroke();
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const y = 235 - t * 212;
    const len = Math.sin(t * Math.PI) * 96 + 18;
    pfCtx.strokeStyle = i % 2 === 0 ? '#4d8237' : '#2d5922';
    pfCtx.lineWidth = 4.5;
    pfCtx.beginPath();
    pfCtx.moveTo(128, y);
    pfCtx.quadraticCurveTo(128 - len * 0.6, y - 14, 128 - len, y + 6);
    pfCtx.moveTo(128, y);
    pfCtx.quadraticCurveTo(128 + len * 0.6, y - 14, 128 + len, y + 6);
    pfCtx.stroke();
  }
  const palmFrond = new THREE.CanvasTexture(pfC);
  palmFrond.colorSpace = THREE.SRGBColorSpace;
  palmFrond.anisotropy = aniso;

  return {
    copyShopSign,
    girlsMainSign,
    girlsHonorBanner,
    girlsRockCrag,
    girlsMosquePhotos,
    girlsRiverMural,
    girlsMosqueArchWin,
    palmFrond,
  };
}

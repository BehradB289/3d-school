import * as THREE from 'three';
import { createBasementTextures, type BasementTextures } from './basementTextures';
import {
  createGirlsHighSchoolTextures,
  type GirlsHighSchoolTextures,
} from './girlsHighSchoolTextures';
import { createGirlsSchoolTextures, type GirlsSchoolTextures } from './girlsTextures';
import { createInteriorTextures, type InteriorTextures } from './interiorTextures';

export interface SchoolTextures
  extends InteriorTextures,
    GirlsSchoolTextures,
    GirlsHighSchoolTextures,
    BasementTextures {
  turf: THREE.CanvasTexture;
  turfBump: THREE.CanvasTexture;
  redTurf: THREE.CanvasTexture;
  futsalCourt: THREE.CanvasTexture;
  basketballCourt: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  windowGlass: THREE.CanvasTexture;
  ivyWall: THREE.CanvasTexture;
  mosqueTile: THREE.CanvasTexture;
  mosqueMural: THREE.CanvasTexture;
  mosqueDoor: THREE.CanvasTexture;
  basementSign: THREE.CanvasTexture;
  mainSign: THREE.CanvasTexture;
  highSchoolSign: THREE.CanvasTexture;
  iranFlag: THREE.CanvasTexture;
  uniFlag: THREE.CanvasTexture;
  kioskBlue: THREE.CanvasTexture;
  kioskRainbow: THREE.CanvasTexture;
  buffetFront: THREE.CanvasTexture;
  buffetAngled: THREE.CanvasTexture;
  redAwning: THREE.CanvasTexture;
  stoneFountain: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  distantFacade: THREE.CanvasTexture;
  techSign: THREE.CanvasTexture;
  parvareshSign: THREE.CanvasTexture;
  netMesh: THREE.CanvasTexture;
  leafGreen: THREE.CanvasTexture;
  leafOrange: THREE.CanvasTexture;
  leafAutumn: THREE.CanvasTexture;
  leafCypress: THREE.CanvasTexture;
  leafMagenta: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  bitaDoor: THREE.CanvasTexture;
  acFront: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
}

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repX = 1,
  repY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createSchoolTextures(maxAnisotropy: number): SchoolTextures {
  const aniso = Math.min(Math.max(1, maxAnisotropy), 8);
  const rand = createRng(13990701);

  // 1. Artificial Green Turf + Micro-Bump (Rich emerald Shiraz turf matching real photos!)
  const [turfC, turfCtx] = makeCanvas(256, 256);
  const [turfBumpC, turfBumpCtx] = makeCanvas(128, 128);
  turfCtx.fillStyle = '#26693e';
  turfCtx.fillRect(0, 0, 256, 256);
  // Subtle artificial-turf roll band variation
  turfCtx.fillStyle = 'rgba(255, 255, 255, 0.032)';
  turfCtx.fillRect(0, 0, 128, 256);
  turfBumpCtx.fillStyle = '#808080';
  turfBumpCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = rand();
    turfCtx.fillStyle = s > 0.68 ? '#367d4d' : s < 0.32 ? '#1c5431' : '#2d7244';
    turfCtx.fillRect(x, y, 2, 3);
    if (i < 2400) {
      turfBumpCtx.fillStyle = s > 0.5 ? '#acacac' : '#545454';
      turfBumpCtx.fillRect(x * 0.5, y * 0.5, 1.5, 2);
    }
  }
  const turf = finalizeTexture(turfC, aniso, 26, 22, true);
  const turfBump = finalizeTexture(turfBumpC, aniso, 26, 22, false);

  // 2. Red Artificial Turf Track Stripe
  const [redC, redCtx] = makeCanvas(128, 128);
  redCtx.fillStyle = '#bc1c26';
  redCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    redCtx.fillStyle = rand() > 0.5 ? '#d42934' : '#9c141d';
    redCtx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }
  const redTurf = finalizeTexture(redC, aniso, 2, 16, true);

  // 3. Futsal Pitch
  const [futsalC, futsalCtx] = makeCanvas(512, 1024);
  futsalCtx.fillStyle = '#286c41';
  futsalCtx.fillRect(0, 0, 512, 1024);
  for (let band = 0; band < 1024; band += 128) {
    futsalCtx.fillStyle = (band / 128) % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
    futsalCtx.fillRect(0, band, 512, 64);
  }
  for (let i = 0; i < 10000; i++) {
    futsalCtx.fillStyle = rand() > 0.5 ? 'rgba(62,138,85,0.34)' : 'rgba(20,72,39,0.34)';
    futsalCtx.fillRect(rand() * 512, rand() * 1024, 2, 2);
  }
  futsalCtx.strokeStyle = 'rgba(248,250,252,0.95)';
  futsalCtx.lineWidth = 8;
  futsalCtx.strokeRect(24, 24, 464, 976);
  futsalCtx.beginPath();
  futsalCtx.moveTo(24, 512);
  futsalCtx.lineTo(488, 512);
  futsalCtx.stroke();
  futsalCtx.beginPath();
  futsalCtx.arc(256, 512, 76, 0, Math.PI * 2);
  futsalCtx.stroke();
  futsalCtx.fillStyle = '#f8fafc';
  futsalCtx.beginPath();
  futsalCtx.arc(256, 512, 7, 0, Math.PI * 2);
  futsalCtx.fill();
  futsalCtx.beginPath();
  futsalCtx.arc(256, 24, 126, 0, Math.PI);
  futsalCtx.stroke();
  futsalCtx.beginPath();
  futsalCtx.arc(256, 1000, 126, Math.PI, Math.PI * 2);
  futsalCtx.stroke();
  const futsalCourt = finalizeTexture(futsalC, aniso, 1, 1, true);

  // 4. Basketball Court (Terracotta Red, Light-Blue Center Circle, Yellow/Blue Painted Keys)
  const [bbC, bbCtx] = makeCanvas(512, 1024);
  bbCtx.fillStyle = '#a34c47';
  bbCtx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 8500; i++) {
    bbCtx.fillStyle = rand() > 0.5 ? 'rgba(255,215,205,0.06)' : 'rgba(55,15,15,0.08)';
    bbCtx.fillRect(rand() * 512, rand() * 1024, 3, 3);
  }
  bbCtx.fillStyle = '#48a4d9';
  bbCtx.fillRect(160, 24, 192, 186);
  bbCtx.fillRect(160, 814, 192, 186);
  bbCtx.fillStyle = '#dfbe55';
  bbCtx.fillRect(184, 24, 144, 166);
  bbCtx.fillRect(184, 834, 144, 166);
  bbCtx.fillStyle = '#6dbce5';
  bbCtx.beginPath();
  bbCtx.arc(256, 512, 76, 0, Math.PI * 2);
  bbCtx.fill();
  bbCtx.strokeStyle = 'rgba(250,251,253,0.95)';
  bbCtx.lineWidth = 8;
  bbCtx.strokeRect(24, 24, 464, 976);
  bbCtx.beginPath();
  bbCtx.moveTo(24, 512);
  bbCtx.lineTo(488, 512);
  bbCtx.stroke();
  bbCtx.beginPath();
  bbCtx.arc(256, 512, 76, 0, Math.PI * 2);
  bbCtx.stroke();
  bbCtx.beginPath();
  bbCtx.arc(256, 210, 62, 0, Math.PI);
  bbCtx.stroke();
  bbCtx.beginPath();
  bbCtx.arc(256, 814, 62, Math.PI, Math.PI * 2);
  bbCtx.stroke();
  bbCtx.beginPath();
  bbCtx.arc(256, 95, 198, 0.14 * Math.PI, 0.86 * Math.PI);
  bbCtx.stroke();
  bbCtx.beginPath();
  bbCtx.arc(256, 929, 198, 1.14 * Math.PI, 1.86 * Math.PI);
  bbCtx.stroke();
  const basketballCourt = finalizeTexture(bbC, aniso, 1, 1, true);

  // 5. Warm Cream-Yellow Iranian School Brick + Mortar Bump Map
  const [brickC, brickCtx] = makeCanvas(256, 256);
  const [brickBumpC, brickBumpCtx] = makeCanvas(256, 256);
  brickCtx.fillStyle = '#b9a67d';
  brickCtx.fillRect(0, 0, 256, 256);
  brickBumpCtx.fillStyle = '#303030';
  brickBumpCtx.fillRect(0, 0, 256, 256);
  const rowH = 16;
  const brickW = 42;
  for (let row = 0; row < 16; row++) {
    const y = row * rowH;
    const offset = (row % 2) * (brickW / 2);
    for (let x = -brickW; x < 256 + brickW; x += brickW) {
      const v = Math.floor((rand() - 0.5) * 20);
      brickCtx.fillStyle = `rgb(${224 + v},${205 + v},${162 + v})`;
      brickCtx.fillRect(x + offset + 1.5, y + 1.5, brickW - 3, rowH - 3);
      const bv = 198 + Math.floor((rand() - 0.5) * 32);
      brickBumpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      brickBumpCtx.fillRect(x + offset + 2, y + 2, brickW - 4, rowH - 4);
    }
  }
  const brick = finalizeTexture(brickC, aniso, 4, 2.5, true);
  const brickBump = finalizeTexture(brickBumpC, aniso, 4, 2.5, false);

  // 6. Window Reflective Glass Gradient
  const [winC, winCtx] = makeCanvas(256, 160);
  const winGrad = winCtx.createLinearGradient(0, 0, 256, 160);
  winGrad.addColorStop(0, '#324a66');
  winGrad.addColorStop(0.5, '#557599');
  winGrad.addColorStop(1, '#24364b');
  winCtx.fillStyle = winGrad;
  winCtx.fillRect(0, 0, 256, 160);
  winCtx.fillStyle = 'rgba(255,255,255,0.16)';
  winCtx.beginPath();
  winCtx.moveTo(22, 0);
  winCtx.lineTo(95, 0);
  winCtx.lineTo(44, 160);
  winCtx.lineTo(0, 160);
  winCtx.closePath();
  winCtx.fill();
  winCtx.fillStyle = 'rgba(255,255,255,0.08)';
  winCtx.beginPath();
  winCtx.moveTo(135, 0);
  winCtx.lineTo(175, 0);
  winCtx.lineTo(125, 160);
  winCtx.lineTo(90, 160);
  winCtx.closePath();
  winCtx.fill();
  const windowGlass = finalizeTexture(winC, aniso, 1, 1, true);

  // 7. Green Artificial Ivy Fence Wall
  const [ivyC, ivyCtx] = makeCanvas(256, 256);
  ivyCtx.fillStyle = '#1b502c';
  ivyCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ivyCtx.fillStyle = rand() > 0.55 ? '#2d7a42' : rand() > 0.5 ? '#154224' : '#3a9150';
    ivyCtx.beginPath();
    ivyCtx.ellipse(x, y, 4.5, 2.5, rand() * Math.PI, 0, Math.PI * 2);
    ivyCtx.fill();
  }
  const ivyWall = finalizeTexture(ivyC, aniso, 6, 1.5, true);

  // 8. Mosque Turquoise Islamic Tile Frieze
  const [tileC, tileCtx] = makeCanvas(256, 128);
  tileCtx.fillStyle = '#1e4a8a';
  tileCtx.fillRect(0, 0, 256, 128);
  tileCtx.fillStyle = '#e5c158';
  tileCtx.fillRect(0, 0, 256, 10);
  tileCtx.fillRect(0, 118, 256, 10);
  tileCtx.strokeStyle = '#67c8e8';
  tileCtx.lineWidth = 2.5;
  for (let x = 16; x < 256; x += 32) {
    tileCtx.beginPath();
    tileCtx.moveTo(x, 18);
    tileCtx.lineTo(x + 12, 64);
    tileCtx.lineTo(x, 110);
    tileCtx.lineTo(x - 12, 64);
    tileCtx.closePath();
    tileCtx.stroke();
    tileCtx.fillStyle = '#f5dc7b';
    tileCtx.beginPath();
    tileCtx.arc(x, 64, 4, 0, Math.PI * 2);
    tileCtx.fill();
  }
  const mosqueTile = finalizeTexture(tileC, aniso, 3, 1, true);

  // 9. Mosque Painted Landscape Mural
  const [muralC, muralCtx] = makeCanvas(512, 256);
  const mSky = muralCtx.createLinearGradient(0, 0, 0, 256);
  mSky.addColorStop(0, '#58a8dd');
  mSky.addColorStop(0.5, '#9cd2ea');
  mSky.addColorStop(0.75, '#b8d37d');
  mSky.addColorStop(1, '#d8b74f');
  muralCtx.fillStyle = mSky;
  muralCtx.fillRect(0, 0, 512, 256);
  muralCtx.strokeStyle = 'rgba(0,0,0,0.08)';
  muralCtx.lineWidth = 1.5;
  for (let y = 0; y < 256; y += 16) {
    muralCtx.beginPath();
    muralCtx.moveTo(0, y);
    muralCtx.lineTo(512, y);
    muralCtx.stroke();
  }
  muralCtx.fillStyle = 'rgba(72,138,66,0.55)';
  muralCtx.beginPath();
  muralCtx.moveTo(0, 185);
  muralCtx.quadraticCurveTo(150, 135, 310, 168);
  muralCtx.quadraticCurveTo(430, 148, 512, 175);
  muralCtx.lineTo(512, 256);
  muralCtx.lineTo(0, 256);
  muralCtx.fill();
  muralCtx.fillStyle = 'rgba(20,58,42,0.86)';
  muralCtx.font = 'bold 24px Vazirmatn, Tahoma, sans-serif';
  muralCtx.textAlign = 'center';
  muralCtx.fillText('نماز نور چشم مؤمن است', 256, 108);
  const mosqueMural = finalizeTexture(muralC, aniso, 1, 1, true);

  // 10. Mosque Carved Wooden Double Doors
  const [doorC, doorCtx] = makeCanvas(256, 320);
  doorCtx.fillStyle = '#7c4d28';
  doorCtx.fillRect(0, 0, 256, 320);
  [14, 134].forEach((dx) => {
    doorCtx.fillStyle = '#9a6334';
    doorCtx.fillRect(dx, 14, 108, 292);
    doorCtx.strokeStyle = '#573316';
    doorCtx.lineWidth = 5;
    doorCtx.strokeRect(dx + 12, 28, 84, 120);
    doorCtx.strokeRect(dx + 12, 168, 84, 120);
    doorCtx.fillStyle = '#b47842';
    doorCtx.fillRect(dx + 22, 38, 64, 100);
    doorCtx.fillRect(dx + 22, 178, 64, 100);
  });
  doorCtx.fillStyle = '#e5be48';
  doorCtx.fillRect(112, 162, 6, 26);
  doorCtx.fillRect(138, 162, 6, 26);
  const mosqueDoor = finalizeTexture(doorC, aniso, 1, 1, true);

  // 11. Basement Official Plaque ("حوزه مرکزی")
  const [baseSignC, baseSignCtx] = makeCanvas(512, 160);
  baseSignCtx.fillStyle = '#262926';
  baseSignCtx.fillRect(0, 0, 512, 160);
  baseSignCtx.strokeStyle = '#c4a86e';
  baseSignCtx.lineWidth = 6;
  baseSignCtx.strokeRect(5, 5, 502, 150);
  baseSignCtx.strokeStyle = '#d4bc84';
  baseSignCtx.lineWidth = 3;
  baseSignCtx.beginPath();
  baseSignCtx.arc(62, 80, 34, 0, Math.PI * 2);
  baseSignCtx.stroke();
  baseSignCtx.beginPath();
  baseSignCtx.arc(62, 80, 22, 0, Math.PI * 2);
  baseSignCtx.stroke();
  baseSignCtx.fillStyle = '#efe3c6';
  baseSignCtx.textAlign = 'center';
  baseSignCtx.textBaseline = 'middle';
  baseSignCtx.font = 'bold 26px Vazirmatn, Tahoma, sans-serif';
  baseSignCtx.fillText('دانشگاه علوم پزشکی شیراز', 298, 42);
  baseSignCtx.font = 'bold 24px Vazirmatn, Tahoma, sans-serif';
  baseSignCtx.fillText('مجتمع آموزشی - فرهنگی', 298, 84);
  baseSignCtx.fillText('حوزه مرکزی', 298, 124);
  const basementSign = finalizeTexture(baseSignC, aniso, 1, 1, true);

  // 12. Main School Sign (Junior High)
  const [mainSignC, mainSignCtx] = makeCanvas(512, 160);
  const msGrad = mainSignCtx.createLinearGradient(0, 0, 512, 160);
  msGrad.addColorStop(0, '#0b2c73');
  msGrad.addColorStop(0.5, '#12419e');
  msGrad.addColorStop(1, '#08225a');
  mainSignCtx.fillStyle = msGrad;
  mainSignCtx.fillRect(0, 0, 512, 160);
  mainSignCtx.strokeStyle = '#ffffff';
  mainSignCtx.lineWidth = 7;
  mainSignCtx.strokeRect(8, 8, 496, 144);
  mainSignCtx.fillStyle = '#ffffff';
  mainSignCtx.textAlign = 'center';
  mainSignCtx.textBaseline = 'middle';
  mainSignCtx.font = 'bold 33px Vazirmatn, Tahoma, sans-serif';
  mainSignCtx.fillText('دبیرستان دوره اول پسرانه', 256, 56);
  mainSignCtx.font = 'bold 30px Vazirmatn, Tahoma, sans-serif';
  mainSignCtx.fillStyle = '#e0f2fe';
  mainSignCtx.fillText('علوم پزشکی شیراز', 256, 108);
  const mainSign = finalizeTexture(mainSignC, aniso, 1, 1, true);

  // 13. High School 2nd Cycle Blue Sign
  const [hsSignC, hsSignCtx] = makeCanvas(512, 180);
  const hsGrad = hsSignCtx.createLinearGradient(0, 0, 512, 180);
  hsGrad.addColorStop(0, '#075496');
  hsGrad.addColorStop(0.5, '#0b6ec0');
  hsGrad.addColorStop(1, '#05447a');
  hsSignCtx.fillStyle = hsGrad;
  hsSignCtx.fillRect(0, 0, 512, 180);
  hsSignCtx.strokeStyle = '#e0f2fe';
  hsSignCtx.lineWidth = 7;
  hsSignCtx.strokeRect(8, 8, 496, 164);
  hsSignCtx.fillStyle = '#ffffff';
  hsSignCtx.textAlign = 'center';
  hsSignCtx.textBaseline = 'middle';
  hsSignCtx.font = 'bold 32px Vazirmatn, Tahoma, sans-serif';
  hsSignCtx.fillText('دبیرستان دوره دوم پسرانه', 256, 64);
  hsSignCtx.font = 'bold 30px Vazirmatn, Tahoma, sans-serif';
  hsSignCtx.fillText('علوم پزشکی شیراز', 256, 120);
  const highSchoolSign = finalizeTexture(hsSignC, aniso, 1, 1, true);

  // 14. Iran Flag & University White Flag
  const [iranC, iranCtx] = makeCanvas(256, 160);
  iranCtx.fillStyle = '#239f40';
  iranCtx.fillRect(0, 0, 256, 54);
  iranCtx.fillStyle = '#ffffff';
  iranCtx.fillRect(0, 54, 256, 52);
  iranCtx.fillStyle = '#da0000';
  iranCtx.fillRect(0, 106, 256, 54);
  iranCtx.fillStyle = '#da0000';
  iranCtx.beginPath();
  iranCtx.arc(128, 80, 14, 0, Math.PI * 2);
  iranCtx.fill();
  iranCtx.fillStyle = '#ffffff';
  iranCtx.beginPath();
  iranCtx.arc(128, 80, 8, 0, Math.PI * 2);
  iranCtx.fill();
  iranCtx.fillStyle = '#da0000';
  iranCtx.fillRect(126, 66, 4, 28);
  const iranFlag = finalizeTexture(iranC, aniso, 1, 1, true);

  const [uniC, uniCtx] = makeCanvas(160, 220);
  uniCtx.fillStyle = '#f8fafc';
  uniCtx.fillRect(0, 0, 160, 220);
  uniCtx.fillStyle = '#3b82f6';
  uniCtx.fillRect(0, 192, 160, 28);
  uniCtx.strokeStyle = '#1e40af';
  uniCtx.lineWidth = 5;
  uniCtx.beginPath();
  uniCtx.arc(80, 96, 38, 0, Math.PI * 2);
  uniCtx.stroke();
  uniCtx.lineWidth = 3;
  uniCtx.beginPath();
  uniCtx.arc(80, 96, 25, 0, Math.PI * 2);
  uniCtx.stroke();
  uniCtx.fillStyle = '#1e40af';
  uniCtx.fillRect(72, 86, 16, 20);
  const uniFlag = finalizeTexture(uniC, aniso, 1, 1, true);

  // 15. Blue Educational Conex Mural
  const [kbC, kbCtx] = makeCanvas(512, 220);
  const kbGrad = kbCtx.createLinearGradient(0, 0, 512, 220);
  kbGrad.addColorStop(0, '#1c69b5');
  kbGrad.addColorStop(0.5, '#47a3e0');
  kbGrad.addColorStop(1, '#2a7cc9');
  kbCtx.fillStyle = kbGrad;
  kbCtx.fillRect(0, 0, 512, 220);
  kbCtx.fillStyle = 'rgba(255,255,255,0.18)';
  kbCtx.beginPath();
  kbCtx.moveTo(0, 40);
  kbCtx.lineTo(180, 0);
  kbCtx.lineTo(260, 220);
  kbCtx.lineTo(60, 220);
  kbCtx.fill();
  kbCtx.beginPath();
  kbCtx.moveTo(310, 0);
  kbCtx.lineTo(512, 80);
  kbCtx.lineTo(512, 190);
  kbCtx.lineTo(240, 220);
  kbCtx.fill();
  // Two seated students discussing
  kbCtx.fillStyle = '#134e6f';
  kbCtx.beginPath();
  kbCtx.arc(82, 102, 13, 0, Math.PI * 2);
  kbCtx.fill();
  kbCtx.beginPath();
  kbCtx.arc(178, 102, 13, 0, Math.PI * 2);
  kbCtx.fill();
  kbCtx.fillRect(70, 120, 26, 44);
  kbCtx.fillRect(164, 120, 26, 44);
  kbCtx.fillRect(102, 138, 56, 10);
  kbCtx.fillRect(126, 148, 8, 42);
  kbCtx.fillStyle = '#1e6b8a';
  kbCtx.fillRect(104, 72, 46, 24);
  // Right Mural: Red-orange book staircase & climbing figure
  kbCtx.fillStyle = '#c84b31';
  kbCtx.fillRect(420, 165, 84, 16);
  kbCtx.fillRect(434, 147, 70, 15);
  kbCtx.fillRect(448, 129, 56, 15);
  kbCtx.fillStyle = '#e0643a';
  kbCtx.beginPath();
  kbCtx.arc(474, 102, 10, 0, Math.PI * 2);
  kbCtx.fill();
  kbCtx.fillRect(468, 112, 12, 20);
  kbCtx.fillStyle = '#1e3a5f';
  kbCtx.fillRect(0, 0, 512, 10);
  kbCtx.fillStyle = '#e2e8f0';
  kbCtx.fillRect(0, 204, 512, 16);
  const kioskBlue = finalizeTexture(kbC, aniso, 1, 1, true);

  // 16. Rainbow Sports Conex Mural
  const [krC, krCtx] = makeCanvas(512, 220);
  krCtx.fillStyle = '#3b9bc8';
  krCtx.fillRect(0, 0, 118, 220);
  krCtx.fillStyle = '#1c5385';
  krCtx.fillRect(14, 14, 90, 62);
  krCtx.fillStyle = '#60a5fa';
  for (let bx = 28; bx < 100; bx += 18) krCtx.fillRect(bx, 14, 4, 62);
  // Dribbling basketball player silhouette
  krCtx.fillStyle = '#0f172a';
  krCtx.beginPath();
  krCtx.arc(62, 116, 10, 0, Math.PI * 2);
  krCtx.fill();
  krCtx.beginPath();
  krCtx.moveTo(56, 126);
  krCtx.lineTo(70, 126);
  krCtx.lineTo(66, 162);
  krCtx.lineTo(44, 198);
  krCtx.lineTo(54, 200);
  krCtx.lineTo(64, 174);
  krCtx.lineTo(74, 198);
  krCtx.lineTo(84, 194);
  krCtx.closePath();
  krCtx.fill();
  krCtx.fillStyle = '#ea580c';
  krCtx.beginPath();
  krCtx.arc(88, 156, 11, 0, Math.PI * 2);
  krCtx.fill();
  const rainbow = [
    '#6b4c9a', '#8c5ba6', '#b86ca8', '#d97ca8', '#e691a8',
    '#c9384a', '#a81c2c', '#d94826', '#f2781f', '#f5a623',
    '#f7d131', '#a4c639', '#52a638', '#227a3e', '#165e38', '#154d48',
  ];
  const sw = (512 - 118) / rainbow.length;
  rainbow.forEach((col, i) => {
    krCtx.fillStyle = col;
    krCtx.fillRect(118 + i * sw, 0, sw + 1, 220);
    krCtx.fillStyle = 'rgba(255,255,255,0.16)';
    krCtx.fillRect(118 + i * sw, 0, 3, 220);
  });
  krCtx.strokeStyle = '#15424e';
  krCtx.lineWidth = 10;
  krCtx.strokeRect(5, 5, 502, 210);
  const kioskRainbow = finalizeTexture(krC, aniso, 1, 1, true);

  // 17. Turquoise Buffet Front Facade (Cupcake, Donut, Exhaust Fan, Service Door)
  const [bfC, bfCtx] = makeCanvas(512, 256);
  bfCtx.fillStyle = '#5ab8c9';
  bfCtx.fillRect(0, 0, 512, 256);
  bfCtx.fillStyle = '#4aa8ba';
  bfCtx.fillRect(0, 128, 512, 128);
  const sprCols = ['#f472b6', '#facc15', '#ffffff', '#fb923c', '#38bdf8'];
  for (let i = 0; i < 65; i++) {
    bfCtx.fillStyle = sprCols[i % sprCols.length];
    bfCtx.beginPath();
    bfCtx.arc(20 + rand() * 340, 136 + rand() * 105, 2.5, 0, Math.PI * 2);
    bfCtx.fill();
  }
  // Serving Window + DAITY Poster
  bfCtx.fillStyle = '#f8fafc';
  bfCtx.fillRect(26, 18, 178, 114);
  const pg = bfCtx.createLinearGradient(34, 26, 196, 124);
  pg.addColorStop(0, '#84cc16');
  pg.addColorStop(0.5, '#eab308');
  pg.addColorStop(1, '#b45309');
  bfCtx.fillStyle = pg;
  bfCtx.fillRect(34, 26, 162, 98);
  bfCtx.fillStyle = '#1d4ed8';
  bfCtx.beginPath();
  bfCtx.ellipse(115, 48, 28, 14, 0, 0, Math.PI * 2);
  bfCtx.fill();
  bfCtx.fillStyle = '#ffffff';
  bfCtx.font = 'bold 12px sans-serif';
  bfCtx.textAlign = 'center';
  bfCtx.fillText('DAITY', 115, 52);
  bfCtx.fillStyle = '#fef3c7';
  bfCtx.fillRect(92, 68, 36, 46);
  bfCtx.fillStyle = '#ffffff';
  for (let by = 40; by < 126; by += 18) bfCtx.fillRect(30, by, 170, 4);
  // Cupcake
  bfCtx.fillStyle = '#2d1c16';
  bfCtx.beginPath();
  bfCtx.moveTo(86, 200);
  bfCtx.lineTo(142, 200);
  bfCtx.lineTo(134, 236);
  bfCtx.lineTo(94, 236);
  bfCtx.closePath();
  bfCtx.fill();
  bfCtx.fillStyle = '#6b3e26';
  bfCtx.beginPath();
  bfCtx.arc(114, 186, 30, Math.PI, 0);
  bfCtx.fill();
  bfCtx.beginPath();
  bfCtx.arc(114, 170, 22, 0, Math.PI * 2);
  bfCtx.fill();
  bfCtx.fillStyle = '#8c5638';
  bfCtx.beginPath();
  bfCtx.arc(114, 155, 13, 0, Math.PI * 2);
  bfCtx.fill();
  // Donut
  bfCtx.fillStyle = '#d97736';
  bfCtx.beginPath();
  bfCtx.arc(286, 194, 38, 0, Math.PI * 2);
  bfCtx.fill();
  bfCtx.fillStyle = '#4a2511';
  bfCtx.beginPath();
  bfCtx.arc(286, 188, 34, 0, Math.PI * 2);
  bfCtx.fill();
  bfCtx.fillStyle = '#4aa8ba';
  bfCtx.beginPath();
  bfCtx.arc(286, 190, 12, 0, Math.PI * 2);
  bfCtx.fill();
  // Exhaust Fan
  bfCtx.fillStyle = '#3d6380';
  bfCtx.beginPath();
  bfCtx.arc(298, 46, 20, 0, Math.PI * 2);
  bfCtx.fill();
  bfCtx.strokeStyle = '#6ec6d6';
  bfCtx.lineWidth = 3;
  for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * Math.PI * 2;
    bfCtx.beginPath();
    bfCtx.moveTo(298, 46);
    bfCtx.lineTo(298 + Math.cos(ang) * 18, 46 + Math.sin(ang) * 18);
    bfCtx.stroke();
  }
  // White Metal Service Door
  bfCtx.fillStyle = '#edf2f7';
  bfCtx.fillRect(366, 20, 118, 226);
  bfCtx.strokeStyle = '#cbd5e1';
  bfCtx.lineWidth = 5;
  bfCtx.strokeRect(374, 28, 102, 210);
  bfCtx.fillStyle = '#d6d3cd';
  bfCtx.fillRect(382, 36, 86, 94);
  bfCtx.strokeRect(382, 140, 86, 40);
  bfCtx.strokeRect(382, 188, 86, 40);
  const buffetFront = finalizeTexture(bfC, aniso, 1, 1, true);

  // Buffet Angled Chamfer Window Face
  const [baC, baCtx] = makeCanvas(256, 256);
  baCtx.fillStyle = '#5ab8c9';
  baCtx.fillRect(0, 0, 256, 256);
  baCtx.fillStyle = '#4aa8ba';
  baCtx.fillRect(0, 128, 256, 128);
  baCtx.fillStyle = '#f8fafc';
  baCtx.fillRect(28, 18, 200, 114);
  baCtx.fillStyle = '#0ea5e9';
  baCtx.fillRect(36, 26, 184, 98);
  baCtx.fillStyle = '#fef08a';
  baCtx.beginPath();
  baCtx.arc(128, 76, 30, 0, Math.PI * 2);
  baCtx.fill();
  baCtx.fillStyle = '#ffffff';
  for (let by = 40; by < 126; by += 18) baCtx.fillRect(32, by, 192, 4);
  const buffetAngled = finalizeTexture(baC, aniso, 1, 1, true);

  // 18. Red-White Striped Awning & Travertine Stone Fountain + Bump
  const [awC, awCtx] = makeCanvas(256, 64);
  for (let x = 0; x < 256; x += 32) {
    awCtx.fillStyle = (x / 32) % 2 === 0 ? '#a8232d' : '#f4efe6';
    awCtx.fillRect(x, 0, 32, 64);
  }
  const redAwning = finalizeTexture(awC, aniso, 2, 1, true);

  const [sfC, sfCtx] = makeCanvas(256, 256);
  const [sfBC, sfBCtx] = makeCanvas(256, 256);
  sfCtx.fillStyle = '#cbbba2';
  sfCtx.fillRect(0, 0, 256, 256);
  sfBCtx.fillStyle = '#888888';
  sfBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    const rx = rand() * 220;
    const ry = rand() * 240;
    const rw = 40 + rand() * 90;
    const rh = 8 + rand() * 18;
    sfCtx.fillStyle = i % 2 === 0 ? 'rgba(150,130,104,0.22)' : 'rgba(242,232,216,0.22)';
    sfCtx.fillRect(rx, ry, rw, rh);
    sfBCtx.fillStyle = i % 2 === 0 ? '#6e6e6e' : '#a0a0a0';
    sfBCtx.fillRect(rx, ry, rw, rh);
  }
  sfCtx.strokeStyle = 'rgba(105,90,72,0.32)';
  sfCtx.lineWidth = 2;
  sfBCtx.strokeStyle = '#303030';
  sfBCtx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    sfCtx.beginPath();
    sfCtx.moveTo(0, y);
    sfCtx.lineTo(256, y);
    sfCtx.stroke();
    sfBCtx.beginPath();
    sfBCtx.moveTo(0, y);
    sfBCtx.lineTo(256, y);
    sfBCtx.stroke();
  }
  const stoneFountain = finalizeTexture(sfC, aniso, 2, 1.5, true);
  const stoneBump = finalizeTexture(sfBC, aniso, 2, 1.5, false);

  // 19. Distant Shiraz Building Facade
  const [dfC, dfCtx] = makeCanvas(256, 256);
  dfCtx.fillStyle = '#dde2e8';
  dfCtx.fillRect(0, 0, 256, 256);
  dfCtx.fillStyle = '#cdd4dc';
  for (let y = 0; y < 256; y += 32) dfCtx.fillRect(0, y, 256, 3);
  for (let y = 10; y < 246; y += 32) {
    for (let x = 16; x < 240; x += 40) {
      dfCtx.fillStyle = '#8fa0b3';
      dfCtx.fillRect(x, y, 22, 14);
      dfCtx.fillStyle = 'rgba(255,255,255,0.28)';
      dfCtx.fillRect(x + 2, y + 2, 10, 5);
    }
  }
  const distantFacade = finalizeTexture(dfC, aniso, 2, 2, true);

  // 20. Technology & Cultural Office Signs
  const [tsC, tsCtx] = makeCanvas(256, 80);
  tsCtx.fillStyle = '#1b3557';
  tsCtx.fillRect(0, 0, 256, 80);
  tsCtx.strokeStyle = '#93c5fd';
  tsCtx.lineWidth = 4;
  tsCtx.strokeRect(4, 4, 248, 72);
  tsCtx.fillStyle = '#ffffff';
  tsCtx.font = 'bold 28px Vazirmatn, Tahoma, sans-serif';
  tsCtx.textAlign = 'center';
  tsCtx.textBaseline = 'middle';
  tsCtx.fillText('سرویس بهداشتی', 128, 42);
  const techSign = finalizeTexture(tsC, aniso, 1, 1, true);

  const [psC, psCtx] = makeCanvas(256, 80);
  psCtx.fillStyle = '#a89262';
  psCtx.fillRect(0, 0, 256, 80);
  psCtx.strokeStyle = '#5c4b28';
  psCtx.lineWidth = 4;
  psCtx.strokeRect(4, 4, 248, 72);
  psCtx.fillStyle = '#291f0e';
  psCtx.font = 'bold 28px Vazirmatn, Tahoma, sans-serif';
  psCtx.textAlign = 'center';
  psCtx.textBaseline = 'middle';
  psCtx.fillText('معاونت پرورشی', 128, 42);
  const parvareshSign = finalizeTexture(psC, aniso, 1, 1, true);

  // 21. Crisp Square-Grid Sports Net (1x1 repeat for exact meter-scale UV mapping!)
  const [netC, netCtx] = makeCanvas(256, 256);
  netCtx.clearRect(0, 0, 256, 256);
  netCtx.strokeStyle = 'rgba(248,250,252,0.96)';
  netCtx.lineWidth = 10;
  for (let i = 0; i <= 256; i += 64) {
    netCtx.beginPath();
    netCtx.moveTo(i, 0);
    netCtx.lineTo(i, 256);
    netCtx.stroke();
    netCtx.beginPath();
    netCtx.moveTo(0, i);
    netCtx.lineTo(256, i);
    netCtx.stroke();
  }
  // Subtle knot dots at rope intersections for authentic stadium net crispness
  netCtx.fillStyle = 'rgba(255,255,255,0.98)';
  for (let x = 0; x <= 256; x += 64) {
    for (let y = 0; y <= 256; y += 64) {
      netCtx.beginPath();
      netCtx.arc(x, y, 7, 0, Math.PI * 2);
      netCtx.fill();
    }
  }
  const netMesh = finalizeTexture(netC, aniso, 1, 1, true);

  // 22. Organic Alpha-Tested Foliage Textures (Sunlit Crown Gradient + Natural Leaf Depth)
  function createFoliageTex(palette: string[], withOranges: boolean): THREE.CanvasTexture {
    const [fc, fctx] = makeCanvas(256, 256);
    fctx.clearRect(0, 0, 256, 256);
    // Deep shadow leaves first (bottom-weighted)
    for (let i = 0; i < 420; i++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.pow(rand(), 0.58) * 106;
      const x = 128 + Math.cos(ang) * rad;
      const y = 128 + Math.sin(ang) * rad;
      const isUpper = y < 126;
      const idx = isUpper
        ? Math.min(palette.length - 1, Math.floor(rand() * palette.length))
        : Math.floor(rand() * Math.max(2, palette.length - 1));
      fctx.fillStyle = palette[idx];
      fctx.beginPath();
      fctx.ellipse(x, y, 7.5 + rand() * 8.5, 4.2 + rand() * 4.8, rand() * Math.PI, 0, Math.PI * 2);
      fctx.fill();
    }
    if (withOranges) {
      for (let i = 0; i < 16; i++) {
        const ang = rand() * Math.PI * 2;
        const rad = 18 + rand() * 72;
        const ox = 128 + Math.cos(ang) * rad;
        const oy = 128 + Math.sin(ang) * rad;
        fctx.fillStyle = '#ea6c0a';
        fctx.beginPath();
        fctx.arc(ox, oy, 6.2, 0, Math.PI * 2);
        fctx.fill();
        fctx.fillStyle = '#fda44c';
        fctx.beginPath();
        fctx.arc(ox - 2, oy - 2, 2.4, 0, Math.PI * 2);
        fctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(fc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    return tex;
  }

  const leafGreen = createFoliageTex(['#15391d', '#1f532a', '#2c6f38', '#3c8846', '#529f58'], false);
  const leafOrange = createFoliageTex(['#133a1c', '#1c4f27', '#296634', '#397f43'], true);
  const leafAutumn = createFoliageTex(['#7a4c17', '#9c641d', '#bd8225', '#d9a434', '#ecc252', '#64732d'], false);
  const leafCypress = createFoliageTex(['#102919', '#173c24', '#215031', '#2c653f'], false);
  const leafMagenta = createFoliageTex(['#7d1457', '#a61d76', '#ce2e94', '#e858b5', '#25552f'], false);

  // 23. Mottled Shiraz Plane-Tree / Sycamore Bark (Smooth fibrous organic look!)
  const [barkC, barkCtx] = makeCanvas(128, 256);
  const bGrad = barkCtx.createLinearGradient(0, 0, 128, 0);
  bGrad.addColorStop(0, '#5a4d40');
  bGrad.addColorStop(0.5, '#736555');
  bGrad.addColorStop(1, '#584b3e');
  barkCtx.fillStyle = bGrad;
  barkCtx.fillRect(0, 0, 128, 256);
  // Subtle peeling sycamore patches & vertical bark grain
  for (let i = 0; i < 42; i++) {
    barkCtx.fillStyle = i % 3 === 0 ? 'rgba(150,139,120,0.42)' : i % 3 === 1 ? 'rgba(68,54,42,0.46)' : 'rgba(116,104,86,0.38)';
    barkCtx.beginPath();
    barkCtx.ellipse(rand() * 128, rand() * 256, 5 + rand() * 10, 16 + rand() * 34, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
    barkCtx.fill();
  }
  barkCtx.strokeStyle = 'rgba(48,38,29,0.34)';
  barkCtx.lineWidth = 1.5;
  for (let i = 0; i < 36; i++) {
    const bx = rand() * 128;
    barkCtx.beginPath();
    barkCtx.moveTo(bx, 0);
    barkCtx.quadraticCurveTo(bx + (rand() - 0.5) * 8, 128, bx + (rand() - 0.5) * 6, 256);
    barkCtx.stroke();
  }
  const bark = finalizeTexture(barkC, aniso, 1, 2, true);

  // 24. White Metal Utility Door (BITA)
  const [bitaC, bitaCtx] = makeCanvas(128, 256);
  bitaCtx.fillStyle = '#eef2f6';
  bitaCtx.fillRect(0, 0, 128, 256);
  bitaCtx.strokeStyle = '#cbd5e1';
  bitaCtx.lineWidth = 6;
  bitaCtx.strokeRect(4, 4, 120, 248);
  bitaCtx.fillStyle = '#dbe2ea';
  bitaCtx.fillRect(16, 18, 96, 110);
  bitaCtx.fillStyle = '#64748b';
  bitaCtx.font = 'bold 14px sans-serif';
  bitaCtx.textAlign = 'center';
  bitaCtx.fillText('BITA', 64, 58);
  bitaCtx.fillStyle = '#94a3b8';
  bitaCtx.fillRect(102, 134, 8, 14);
  bitaCtx.strokeRect(18, 156, 92, 78);
  const bitaDoor = finalizeTexture(bitaC, aniso, 1, 1, true);

  // 25. AC Unit Front Fan Grille
  const [acC, acCtx] = makeCanvas(128, 96);
  acCtx.fillStyle = '#e5e9ee';
  acCtx.fillRect(0, 0, 128, 96);
  acCtx.fillStyle = '#334155';
  acCtx.beginPath();
  acCtx.arc(48, 48, 32, 0, Math.PI * 2);
  acCtx.fill();
  acCtx.strokeStyle = '#cbd5e1';
  acCtx.lineWidth = 2.5;
  for (let r = 10; r <= 30; r += 8) {
    acCtx.beginPath();
    acCtx.arc(48, 48, r, 0, Math.PI * 2);
    acCtx.stroke();
  }
  acCtx.fillStyle = '#cbd5e1';
  acCtx.fillRect(92, 16, 26, 64);
  const acFront = finalizeTexture(acC, aniso, 1, 1, true);

  // 26. Soft Radial Contact Shadow Disc (Rich dappled grounding even without shadow maps!)
  const [csC, csCtx] = makeCanvas(128, 128);
  const csGrad = csCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  csGrad.addColorStop(0, 'rgba(8, 22, 14, 0.48)');
  csGrad.addColorStop(0.55, 'rgba(8, 22, 14, 0.22)');
  csGrad.addColorStop(1, 'rgba(8, 22, 14, 0.0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(csC, 1, 1, 1, true);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    ...createInteriorTextures(aniso),
    ...createGirlsSchoolTextures(aniso),
    ...createGirlsHighSchoolTextures(aniso),
    ...createBasementTextures(aniso),
    turf,
    turfBump,
    redTurf,
    futsalCourt,
    basketballCourt,
    brick,
    brickBump,
    windowGlass,
    ivyWall,
    mosqueTile,
    mosqueMural,
    mosqueDoor,
    basementSign,
    mainSign,
    highSchoolSign,
    iranFlag,
    uniFlag,
    kioskBlue,
    kioskRainbow,
    buffetFront,
    buffetAngled,
    redAwning,
    stoneFountain,
    stoneBump,
    distantFacade,
    techSign,
    parvareshSign,
    netMesh,
    leafGreen,
    leafOrange,
    leafAutumn,
    leafCypress,
    leafMagenta,
    bark,
    bitaDoor,
    acFront,
    contactShadow,
  };
}

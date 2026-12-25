import type { LightingMode } from './types';

export interface TehranTimeInfo {
  hour: number;
  minute: number;
  decimalHour: number;
  formattedTime: string;
  phaseLabel: string;
  isNight: boolean;
}

export interface SkyLightingPreset {
  decimalHour: number;
  topColor: number;
  midColor: number;
  horizonColor: number;
  bottomColor: number;
  sunColor: number;
  cloudTint: number;
  cloudOpacity: number;
  starIntensity: number;
  sunPos: [number, number, number];
  sunLightColor: number;
  sunIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  fillColor: number;
  fillIntensity: number;
  fogColor: number;
  fogDensity: number;
  nightFactor: number;
  exposure: number;
}

interface TimeKeyframe {
  h: number;
  topColor: number;
  midColor: number;
  horizonColor: number;
  bottomColor: number;
  sunColor: number;
  cloudTint: number;
  cloudOpacity: number;
  starIntensity: number;
  sunLightColor: number;
  sunIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  fillColor: number;
  fillIntensity: number;
  fogColor: number;
  fogDensity: number;
  nightFactor: number;
  exposure: number;
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;

export function toPersianDigits(input: string): string {
  return input.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function getPhaseLabelForHour(decimalHour: number): string {
  const h = ((decimalHour % 24) + 24) % 24;
  if (h < 4.75 || h >= 20.25) return 'شب پرستاره شیراز';
  if (h < 6.5) return 'سپیده‌دم شیراز';
  if (h < 10.5) return 'صبح آفتابی';
  if (h < 15.5) return 'ظهر درخشان';
  if (h < 18.4) return 'عصر طلایی';
  return 'غروب و شفق';
}

/**
 * Returns live wall-clock time in Iran (`Asia/Tehran`, UTC+3:30).
 */
export function getTehranTimeInfo(date: Date = new Date()): TehranTimeInfo {
  let hour = 12;
  let minute = 0;

  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hPart = parts.find((p) => p.type === 'hour')?.value;
    const mPart = parts.find((p) => p.type === 'minute')?.value;
    if (hPart !== undefined && mPart !== undefined) {
      hour = Number(hPart) % 24;
      minute = Number(mPart) % 60;
    }
  } catch {
    // Fallback to fixed Iran Standard Time (UTC+3:30)
    const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes() + 210;
    const wrapped = ((utcMinutes % 1440) + 1440) % 1440;
    hour = Math.floor(wrapped / 60);
    minute = wrapped % 60;
  }

  const decimalHour = hour + minute / 60;
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');

  return {
    hour,
    minute,
    decimalHour,
    formattedTime: toPersianDigits(`${hh}:${mm}`),
    phaseLabel: getPhaseLabelForHour(decimalHour),
    isNight: isNightHour(decimalHour),
  };
}

/**
 * Returns true during nighttime hours in Shiraz/Tehran (before 05:30 or from 19:36 onward).
 */
export function isNightHour(decimalHour: number): boolean {
  const h = ((decimalHour % 24) + 24) % 24;
  return h < 5.3 || h >= 19.6;
}

/**
 * Returns true when the active lighting mode represents nighttime sky (including live Iran clock).
 */
export function isNightLightingMode(mode: LightingMode, now: Date = new Date()): boolean {
  return isNightHour(getEffectiveHour(mode, now));
}

export function getEffectiveHour(mode: LightingMode, now: Date = new Date()): number {
  switch (mode) {
    case 'morning':
      return 8.25;
    case 'sunny':
      return 12.6;
    case 'golden':
      return 17.35;
    case 'night':
      return 22.2;
    case 'iran-live':
    default:
      return getTehranTimeInfo(now).decimalHour;
  }
}

const KEYFRAMES: TimeKeyframe[] = [
  // 00:00 — Deep Starry Shiraz Midnight
  {
    h: 0.0,
    topColor: 0x050b1c,
    midColor: 0x0b1736,
    horizonColor: 0x16274d,
    bottomColor: 0x0e1930,
    sunColor: 0xcfe2ff,
    cloudTint: 0x26395f,
    cloudOpacity: 0.14,
    starIntensity: 1.0,
    sunLightColor: 0x9ec0ff,
    sunIntensity: 0.34,
    hemiSkyColor: 0x2a457a,
    hemiGroundColor: 0x151e2b,
    hemiIntensity: 0.44,
    fillColor: 0x4b6ba8,
    fillIntensity: 0.2,
    fogColor: 0x12203f,
    fogDensity: 0.0042,
    nightFactor: 1.0,
    exposure: 1.02,
  },
  // 05:15 — Soft Violet & Rose Dawn
  {
    h: 5.25,
    topColor: 0x16244f,
    midColor: 0x4b4c7d,
    horizonColor: 0xd98a78,
    bottomColor: 0x5c4654,
    sunColor: 0xffb88c,
    cloudTint: 0xf7b99e,
    cloudOpacity: 0.28,
    starIntensity: 0.42,
    sunLightColor: 0xffb687,
    sunIntensity: 0.62,
    hemiSkyColor: 0x8ea4d6,
    hemiGroundColor: 0x3b383c,
    hemiIntensity: 0.54,
    fillColor: 0x7a96cf,
    fillIntensity: 0.26,
    fogColor: 0xb78482,
    fogDensity: 0.004,
    nightFactor: 0.45,
    exposure: 1.0,
  },
  // 08:15 — Crisp Fresh Morning in Shiraz
  {
    h: 8.25,
    topColor: 0x1d68c2,
    midColor: 0x5ca4e8,
    horizonColor: 0xd2e9fc,
    bottomColor: 0xe3f1fd,
    sunColor: 0xfff3d4,
    cloudTint: 0xffffff,
    cloudOpacity: 0.28,
    starIntensity: 0.0,
    sunLightColor: 0xffecc9,
    sunIntensity: 1.24,
    hemiSkyColor: 0xd5ecff,
    hemiGroundColor: 0x4f6448,
    hemiIntensity: 0.72,
    fillColor: 0xadd2ff,
    fillIntensity: 0.34,
    fogColor: 0xc9e3f9,
    fogDensity: 0.0032,
    nightFactor: 0.0,
    exposure: 1.02,
  },
  // 12:45 — Bright Azure Midday Sun
  {
    h: 12.75,
    topColor: 0x1254b0,
    midColor: 0x458edd,
    horizonColor: 0xbadef8,
    bottomColor: 0xdbeafe,
    sunColor: 0xfff7e2,
    cloudTint: 0xffffff,
    cloudOpacity: 0.24,
    starIntensity: 0.0,
    sunLightColor: 0xfff3dd,
    sunIntensity: 1.32,
    hemiSkyColor: 0xd4ecff,
    hemiGroundColor: 0x4c6044,
    hemiIntensity: 0.68,
    fillColor: 0xa7cefa,
    fillIntensity: 0.32,
    fogColor: 0xb6daf6,
    fogDensity: 0.003,
    nightFactor: 0.0,
    exposure: 1.01,
  },
  // 17:20 — Warm Golden Hour
  {
    h: 17.35,
    topColor: 0x1f397a,
    midColor: 0x865d82,
    horizonColor: 0xf5b16d,
    bottomColor: 0xe5b288,
    sunColor: 0xffc672,
    cloudTint: 0xffddb0,
    cloudOpacity: 0.34,
    starIntensity: 0.0,
    sunLightColor: 0xffb25e,
    sunIntensity: 1.34,
    hemiSkyColor: 0xffd0a0,
    hemiGroundColor: 0x4c3f34,
    hemiIntensity: 0.58,
    fillColor: 0x91b3f2,
    fillIntensity: 0.34,
    fogColor: 0xedb884,
    fogDensity: 0.0038,
    nightFactor: 0.06,
    exposure: 1.0,
  },
  // 19:15 — Deep Amber-Indigo Dusk
  {
    h: 19.25,
    topColor: 0x0d1a42,
    midColor: 0x3b356b,
    horizonColor: 0xc9695b,
    bottomColor: 0x38283e,
    sunColor: 0xff8a65,
    cloudTint: 0xc47b78,
    cloudOpacity: 0.26,
    starIntensity: 0.48,
    sunLightColor: 0xe88e72,
    sunIntensity: 0.52,
    hemiSkyColor: 0x5c68a3,
    hemiGroundColor: 0x262330,
    hemiIntensity: 0.48,
    fillColor: 0x627ab8,
    fillIntensity: 0.24,
    fogColor: 0x6e4a62,
    fogDensity: 0.0044,
    nightFactor: 0.62,
    exposure: 1.01,
  },
  // 21:00 — Starry Shiraz Night
  {
    h: 21.0,
    topColor: 0x050b1c,
    midColor: 0x0b1736,
    horizonColor: 0x16274d,
    bottomColor: 0x0e1930,
    sunColor: 0xcfe2ff,
    cloudTint: 0x26395f,
    cloudOpacity: 0.14,
    starIntensity: 1.0,
    sunLightColor: 0x9ec0ff,
    sunIntensity: 0.34,
    hemiSkyColor: 0x2a457a,
    hemiGroundColor: 0x151e2b,
    hemiIntensity: 0.44,
    fillColor: 0x4b6ba8,
    fillIntensity: 0.2,
    fogColor: 0x12203f,
    fogDensity: 0.0042,
    nightFactor: 1.0,
    exposure: 1.02,
  },
  // 24:00 — Seamless Midnight Wrap
  {
    h: 24.0,
    topColor: 0x050b1c,
    midColor: 0x0b1736,
    horizonColor: 0x16274d,
    bottomColor: 0x0e1930,
    sunColor: 0xcfe2ff,
    cloudTint: 0x26395f,
    cloudOpacity: 0.14,
    starIntensity: 1.0,
    sunLightColor: 0x9ec0ff,
    sunIntensity: 0.34,
    hemiSkyColor: 0x2a457a,
    hemiGroundColor: 0x151e2b,
    hemiIntensity: 0.44,
    fillColor: 0x4b6ba8,
    fillIntensity: 0.2,
    fogColor: 0x12203f,
    fogDensity: 0.0042,
    nightFactor: 1.0,
    exposure: 1.02,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHex(hexA: number, hexB: number, t: number): number {
  const ar = (hexA >> 16) & 0xff;
  const ag = (hexA >> 8) & 0xff;
  const ab = hexA & 0xff;
  const br = (hexB >> 16) & 0xff;
  const bg = (hexB >> 8) & 0xff;
  const bb = hexB & 0xff;
  const r = Math.round(lerp(ar, br, t));
  const g = Math.round(lerp(ag, bg, t));
  const b = Math.round(lerp(ab, bb, t));
  return (r << 16) | (g << 8) | b;
}

/**
 * Computes realistic continuous sky, sun/moon arc, fog, and lighting parameters
 * for any hour (0..24) in Iran time, calibrated for both Standard and Ultra quality.
 */
export function computeIranSkyLighting(decimalHour: number, isUltra: boolean): SkyLightingPreset {
  const h = ((decimalHour % 24) + 24) % 24;

  let k0 = KEYFRAMES[0];
  let k1 = KEYFRAMES[1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].h && h <= KEYFRAMES[i + 1].h) {
      k0 = KEYFRAMES[i];
      k1 = KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(0.001, k1.h - k0.h);
  const rawT = Math.max(0, Math.min(1, (h - k0.h) / span));
  const t = rawT * rawT * (3 - 2 * rawT);

  // Realistic solar arc from East (+X) at dawn (~5.5) -> high South-East/South at noon (~12.7) -> West (-X) at dusk (~19.2)
  // At night, switches smoothly to a sculpted silver-blue moon arc so buildings keep clean depth!
  let sunPos: [number, number, number];
  if (h >= 5.3 && h <= 19.3) {
    const dayPhase = (h - 5.3) / (19.3 - 5.3); // 0 = East horizon, 0.5 = Solar noon, 1 = West horizon
    const elevAngle = Math.sin(dayPhase * Math.PI); // 0..1..0
    const sunX = Math.cos(dayPhase * Math.PI) * 44; // +44 (East) -> -44 (West)
    const maxElev = isUltra ? 36 : 44;
    const sunY = 9 + elevAngle * maxElev;
    const sunZ = 18 + Math.sin(dayPhase * Math.PI) * 14;
    sunPos = [Number(sunX.toFixed(2)), Number(sunY.toFixed(2)), Number(sunZ.toFixed(2))];
  } else {
    // Moonlight arc from East-South-East across the starry sky
    const nightHour = h >= 19.3 ? h - 19.3 : h + (24 - 19.3);
    const nightPhase = Math.max(0, Math.min(1, nightHour / 10.0));
    const moonX = Math.cos(nightPhase * Math.PI) * 32;
    const moonY = 22 + Math.sin(nightPhase * Math.PI) * 18;
    const moonZ = 20;
    sunPos = [Number(moonX.toFixed(2)), Number(moonY.toFixed(2)), moonZ];
  }

  const nightFactor = lerp(k0.nightFactor, k1.nightFactor, t);
  const baseCloud = lerp(k0.cloudOpacity, k1.cloudOpacity, t);

  return {
    decimalHour: h,
    topColor: lerpHex(k0.topColor, k1.topColor, t),
    midColor: lerpHex(k0.midColor, k1.midColor, t),
    horizonColor: lerpHex(k0.horizonColor, k1.horizonColor, t),
    bottomColor: lerpHex(k0.bottomColor, k1.bottomColor, t),
    sunColor: lerpHex(k0.sunColor, k1.sunColor, t),
    cloudTint: lerpHex(k0.cloudTint, k1.cloudTint, t),
    cloudOpacity: isUltra ? Math.min(0.46, baseCloud * 1.32) : baseCloud,
    starIntensity: lerp(k0.starIntensity, k1.starIntensity, t),
    sunPos,
    sunLightColor: lerpHex(k0.sunLightColor, k1.sunLightColor, t),
    sunIntensity: lerp(k0.sunIntensity, k1.sunIntensity, t) * (isUltra ? 1.04 : 1.0),
    hemiSkyColor: lerpHex(k0.hemiSkyColor, k1.hemiSkyColor, t),
    hemiGroundColor: lerpHex(k0.hemiGroundColor, k1.hemiGroundColor, t),
    hemiIntensity: lerp(k0.hemiIntensity, k1.hemiIntensity, t) * (isUltra ? 0.94 : 1.0),
    fillColor: lerpHex(k0.fillColor, k1.fillColor, t),
    fillIntensity: lerp(k0.fillIntensity, k1.fillIntensity, t),
    fogColor: lerpHex(k0.fogColor, k1.fogColor, t),
    fogDensity: lerp(k0.fogDensity, k1.fogDensity, t) * (isUltra ? 0.84 : 1.0),
    nightFactor,
    exposure: isUltra ? Math.min(1.0, lerp(k0.exposure, k1.exposure, t) - 0.02) : lerp(k0.exposure, k1.exposure, t),
  };
}

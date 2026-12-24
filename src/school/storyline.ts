import type { ActiveZone, SchoolDivision, StoryChapterId, ViewpointId } from './types';

export interface StoryChapter {
  id: StoryChapterId;
  stepNumber: number;
  title: string;
  instruction: string;
  shortTip: string;
  viewpointId: ViewpointId;
  accentHex: string;
  checkpoint: {
    x: number;
    z: number;
    radius: number;
  };
  beaconPos: [number, number];
  acceptDivisions?: SchoolDivision[];
}

export interface DashedPathSample {
  x: number;
  z: number;
  yaw: number;
  index: number;
  t: number;
}

/**
 * 5-chapter interactive exhibition storyline that guides every visitor smoothly through:
 * 1) Boys' Kids Pavilion -> 2) Boys' U-Shaped High School Plaza -> 3) Girls' School Exhibition
 * -> 4) Main Entrance & Lobby into Avicenna Hall -> 5) Sitting on a chair to open the 3D/AI Stage Portal!
 */
export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'boys_kids_tour',
    stepNumber: 1,
    title: 'بازدید از غرفه‌های کودکستان و دبستان پسرانه',
    instruction:
      'خط‌چین درخشان روی زمین را دنبال کنید و از ۱۶ غرفه خلاقانه کودکستان و دبستان پسرانه دیدن کنید.',
    shortTip: 'روی هر مانیتور غرفه کلیک کنید تا جزئیات و لینک نمایشگاه ۲بعدی باز شود',
    viewpointId: 'center',
    accentHex: '#10b981',
    checkpoint: { x: -6.65, z: 8.4, radius: 4.2 },
    beaconPos: [-6.65, 8.4],
    acceptDivisions: ['boys-kids'],
  },
  {
    id: 'boys_sec_tour',
    stepNumber: 2,
    title: 'پلازای نوآوری دبیرستان پسرانه',
    instruction:
      'از زیر طاق آبی وارد پلازای U شکل دبیرستان پسرانه شوید و ۱۳ پروژه مهندسی و فناوری را ببینید.',
    shortTip: 'غرفه‌های شمالی و جانبی دبیرستان در فضای باز مرکزی چیده شده‌اند',
    viewpointId: 'boys_expo',
    accentHex: '#38bdf8',
    checkpoint: { x: -3.0, z: -6.8, radius: 4.2 },
    beaconPos: [-3.0, -7.2],
    acceptDivisions: ['boys-secondary'],
  },
  {
    id: 'girls_school_tour',
    stepNumber: 3,
    title: 'گذر از راهرو و بازدید از مدرسه دخترانه',
    instruction:
      'خط‌چین را تا درِ ارتباطی شمال‌غرب دنبال کنید، وارد حیاط مدرسه دخترانه شوید و ۲۱ غرفه دانش‌آموزان دخترانه را ببینید.',
    shortTip: 'در ارتباطی دوطرفه است و با نزدیک شدن به‌صورت خودکار باز می‌شود',
    viewpointId: 'girls_expo',
    accentHex: '#f472b6',
    checkpoint: { x: -42.4, z: -6.0, radius: 6.2 },
    beaconPos: [-42.4, -7.5],
    acceptDivisions: ['girls-secondary', 'girls-kids'],
  },
  {
    id: 'enter_avicenna',
    stepNumber: 4,
    title: 'حرکت به سمت لابی و سالن ابن سینا',
    instruction:
      'به حیاط اصلی برگردید، از پله‌های ورودی بالا بروید و از لابی وارد سالن اجتماعات ابن سینا شوید.',
    shortTip: 'خط‌چین شما را از پله‌ها و درهای خودکار تا قلب سالن ابن سینا هدایت می‌کند',
    viewpointId: 'avicenna_inside',
    accentHex: '#fbbf24',
    checkpoint: { x: 8.0, z: -35.6, radius: 4.5 },
    beaconPos: [8.5, -35.6],
  },
  {
    id: 'sit_and_portal',
    stepNumber: 5,
    title: 'نشستن روی صندلی و گشودن دروازه دنیای دیگر',
    instruction:
      'به سمت میانه سالن بروید و روی یکی از صندلی‌های مخملی کلیک کنید تا دروازه سه‌بعدی روی صحنه باز شود!',
    shortTip: 'با نشستن روی هر صندلی، دروازه دنیای نمایشگاه 3D و AI باز می‌شود',
    viewpointId: 'avicenna_inside',
    accentHex: '#a78bfa',
    checkpoint: { x: 15.0, z: -35.6, radius: 2.5 },
    beaconPos: [14.8, -35.6],
  },
];

/**
 * Returns obstacle-free world-space polyline waypoints for the glowing 3D dashed floor guide.
 * Every segment stays strictly inside clear walkways, staircases, doorways, and aisles.
 */
export function getStoryPathPoints(
  chapterId: StoryChapterId,
  playerX: number,
  playerZ: number,
  zone: ActiveZone
): Array<[number, number]> {
  switch (chapterId) {
    case 'boys_kids_tour':
      return [
        [-3.0, 16.6],
        [-3.0, 14.3],
        [-6.65, 13.0],
        [-6.65, 8.4],
        [-6.65, 4.4],
        [-3.0, 3.6],
      ];

    case 'boys_sec_tour':
      return [
        [-6.65, 5.2],
        [-3.0, 3.6],
        [-3.0, 1.4],
        [-3.0, -3.2],
        [-3.0, -7.2],
      ];

    case 'girls_school_tour': {
      // Once the visitor has already crossed into Girls' Yard (x < -27.5), lead directly down to Girls' Expo
      if (playerX < -27.5) {
        return [
          [-28.5, -25.85],
          [-32.6, -25.2],
          [-32.8, -20.4],
          [-42.4, -20.4],
          [-42.4, -7.5],
        ];
      }
      return [
        [-3.0, -7.2],
        [-11.8, -11.8],
        [-14.2, -14.8],
        [-14.2, -25.85],
        [-23.6, -25.85],
        [-27.1, -25.85],
        [-32.6, -25.2],
        [-32.8, -20.4],
        [-42.4, -20.4],
        [-42.4, -7.5],
      ];
    }

    case 'enter_avicenna': {
      if (zone === 'avicenna') {
        return [
          [4.2, -35.6],
          [8.5, -35.6],
        ];
      }
      if (zone === 'lobby') {
        return [
          [-1.5, Math.min(-21.2, Math.max(-35.2, playerZ))],
          [-1.5, -35.6],
          [3.0, -35.6],
          [8.5, -35.6],
        ];
      }
      if (playerX < -27.1) {
        // Return smoothly from Girls' Yard through connecting door -> NW lane -> Left Main Stairs -> Main Lobby -> Avicenna Hall!
        return [
          [-42.4, -7.5],
          [-42.4, -20.4],
          [-32.8, -20.4],
          [-32.6, -25.2],
          [-27.1, -25.85],
          [-14.2, -25.85],
          [-14.2, -17.2],
          [-7.6, -17.2],
          [-4.2, -17.2],
          [-1.5, -17.2],
          [-1.5, -20.8],
          [-1.5, -35.6],
          [3.0, -35.6],
          [8.5, -35.6],
        ];
      }
      return [
        [-14.2, -17.2],
        [-7.6, -17.2],
        [-4.2, -17.2],
        [-1.5, -17.2],
        [-1.5, -20.8],
        [-1.5, -35.6],
        [3.0, -35.6],
        [8.5, -35.6],
      ];
    }

    case 'sit_and_portal':
      return [
        [4.5, -35.6],
        [10.2, -35.6],
        [14.8, -35.6],
      ];
  }
}

/**
 * Resamples a 2D polyline into evenly spaced glowing floor dashes with exact heading angles.
 */
export function sampleDashedPath(
  points: Array<[number, number]>,
  stepMeters = 1.05,
  maxDashes = 150
): DashedPathSample[] {
  if (points.length < 2) return [];

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const len = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    segLengths.push(len);
    totalLen += len;
  }
  if (totalLen < 0.05) return [];

  const count = Math.min(maxDashes, Math.max(2, Math.floor(totalLen / stepMeters)));
  const actualStep = totalLen / count;
  const samples: DashedPathSample[] = [];

  let segIdx = 0;
  let segAccum = 0;

  for (let i = 0; i < count; i++) {
    const dist = (i + 0.5) * actualStep;
    while (segIdx < segLengths.length - 1 && segAccum + segLengths[segIdx] < dist) {
      segAccum += segLengths[segIdx];
      segIdx++;
    }
    const segLen = Math.max(0.0001, segLengths[segIdx]);
    const localT = Math.max(0, Math.min(1, (dist - segAccum) / segLen));
    const p0 = points[segIdx];
    const p1 = points[segIdx + 1];
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    samples.push({
      x: p0[0] + dx * localT,
      z: p0[1] + dz * localT,
      yaw: Math.atan2(dx, dz),
      index: i,
      t: i / Math.max(1, count - 1),
    });
  }

  return samples;
}

/**
 * Evaluates whether the player has completed the active storyline step so the next
 * chapter activates smoothly without blocking free exploration.
 */
export function evaluateStoryProgress(
  currentIndex: number,
  playerX: number,
  playerZ: number,
  zone: ActiveZone,
  seated: boolean,
  clickedDivision?: SchoolDivision | null
): number {
  const clamped = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, currentIndex));
  const chapter = STORY_CHAPTERS[clamped];
  if (!chapter) return clamped;

  // Sitting inside Avicenna Hall jumps straight to final chapter
  if (seated) {
    return STORY_CHAPTERS.length - 1;
  }

  // Clicking a booth in the active chapter's division immediately advances to the next stop!
  if (clickedDivision && chapter.acceptDivisions?.includes(clickedDivision)) {
    return Math.min(STORY_CHAPTERS.length - 1, clamped + 1);
  }

  if (chapter.id === 'enter_avicenna') {
    if (zone === 'avicenna' && playerX >= 4.2) {
      return Math.min(STORY_CHAPTERS.length - 1, clamped + 1);
    }
    return clamped;
  }

  if (chapter.id === 'sit_and_portal') {
    return clamped;
  }

  const dist = Math.hypot(playerX - chapter.checkpoint.x, playerZ - chapter.checkpoint.z);
  if (dist <= chapter.checkpoint.radius) {
    return Math.min(STORY_CHAPTERS.length - 1, clamped + 1);
  }

  return clamped;
}

import { toPersianDigits } from './iranTimeLighting';
import type { AABBCollider, ExhibitionProgressState, HallLockInfo, ViewpointId } from './types';

export const POINTS_PER_BOOTH = 5;
export const AVICENNA_UNLOCK_POINTS = 50;
export const SADRA_UNLOCK_POINTS = 100;

const STORAGE_KEY = 'sums_expo_progress_v1';

/** Dynamic door blockers activated ONLY when score-gating is enabled and the player lacks enough points. */
export const AVICENNA_GATE_COLLIDER: AABBCollider = {
  id: 'gate_lock_avicenna',
  minX: 2.65,
  maxX: 3.35,
  minZ: -36.65,
  maxZ: -34.55,
  minY: -0.35,
};

export const SADRA_GATE_COLLIDER: AABBCollider = {
  id: 'gate_lock_sadra',
  minX: -16.95,
  maxX: -15.45,
  minZ: -37.25,
  maxZ: -36.55,
  maxY: -0.35,
};

export function createDefaultProgress(): ExhibitionProgressState {
  return {
    points: 0,
    viewedBoothIds: [],
    gatesEnabled: true,
    legendAwarded: false,
  };
}

export function canEnterAvicenna(state: ExhibitionProgressState): boolean {
  return !state.gatesEnabled || state.points >= AVICENNA_UNLOCK_POINTS;
}

/**
 * Sadra Hall door is ALWAYS open to explore freely — this helper gates ONLY the secret 100-point Easter-Egg cutscene
 * triggered when sitting on a Sadra chair!
 */
export function canTriggerSadraEasterEgg(state: ExhibitionProgressState): boolean {
  return !state.gatesEnabled || state.points >= SADRA_UNLOCK_POINTS;
}

/** Alias kept for clarity; checks whether the secret 100-point Easter-Egg mission is active. */
export function canEnterSadra(state: ExhibitionProgressState): boolean {
  return canTriggerSadraEasterEgg(state);
}

export function canAccessViewpoint(state: ExhibitionProgressState, viewId: ViewpointId): boolean {
  if (viewId === 'avicenna_inside') return canEnterAvicenna(state);
  // Sadra Hall door is NEVER locked — players can always walk in and explore freely!
  return true;
}

export function getRequiredHallForViewpoint(viewId: ViewpointId): 'avicenna' | 'sadra' | null {
  if (viewId === 'avicenna_inside') return 'avicenna';
  return null;
}

export function getHallLockInfo(state: ExhibitionProgressState, hall: 'avicenna' | 'sadra'): HallLockInfo {
  const requiredPoints = hall === 'avicenna' ? AVICENNA_UNLOCK_POINTS : SADRA_UNLOCK_POINTS;
  const remainingPoints = Math.max(0, requiredPoints - state.points);
  const remainingBooths = Math.ceil(remainingPoints / POINTS_PER_BOOTH);
  const title = 'ورود به سالن اجتماعات ابن‌سینا قفل است';
  const message = `برای باز شدن درِ سالن ابن‌سینا باید از غرفه‌های نمایشگاه بازدید کنید و ${toPersianDigits(String(requiredPoints))} امتیاز جمع کنید (${toPersianDigits(String(remainingPoints))} امتیاز دیگر — مشاهده ${toPersianDigits(String(remainingBooths))} غرفه). از تنظیمات می‌توانید سیستم امتیازی را خاموش کنید.`;
  return {
    hall,
    requiredPoints,
    currentPoints: state.points,
    remainingPoints,
    title,
    message,
  };
}

export interface BoothVisitResult {
  nextState: ExhibitionProgressState;
  awardedPoints: number;
  newlyUnlockedAvicenna: boolean;
  newlyUnlockedSadra: boolean;
}

export function recordBoothVisit(
  state: ExhibitionProgressState,
  boothId: string
): BoothVisitResult {
  if (!boothId || state.viewedBoothIds.includes(boothId)) {
    return {
      nextState: state,
      awardedPoints: 0,
      newlyUnlockedAvicenna: false,
      newlyUnlockedSadra: false,
    };
  }

  const prevPoints = state.points;
  const nextPoints = prevPoints + POINTS_PER_BOOTH;
  const nextState: ExhibitionProgressState = {
    ...state,
    points: nextPoints,
    viewedBoothIds: [...state.viewedBoothIds, boothId],
  };

  return {
    nextState,
    awardedPoints: POINTS_PER_BOOTH,
    newlyUnlockedAvicenna:
      prevPoints < AVICENNA_UNLOCK_POINTS && nextPoints >= AVICENNA_UNLOCK_POINTS,
    newlyUnlockedSadra:
      prevPoints < SADRA_UNLOCK_POINTS && nextPoints >= SADRA_UNLOCK_POINTS,
  };
}

export function toggleScoreGates(
  state: ExhibitionProgressState,
  enabled: boolean
): ExhibitionProgressState {
  if (state.gatesEnabled === enabled) return state;
  return { ...state, gatesEnabled: enabled };
}

export function awardLegendTrophy(state: ExhibitionProgressState): ExhibitionProgressState {
  if (state.legendAwarded) return state;
  return { ...state, legendAwarded: true };
}

export function getActiveGateColliders(state: ExhibitionProgressState): AABBCollider[] {
  if (!state.gatesEnabled) return [];
  // ONLY Avicenna Hall door is physically blocked until 50 points; Sadra Hall door always opens freely!
  if (state.points < AVICENNA_UNLOCK_POINTS) {
    return [AVICENNA_GATE_COLLIDER];
  }
  return [];
}

export function loadProgress(): ExhibitionProgressState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createDefaultProgress();
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<ExhibitionProgressState>;
    const viewedBoothIds = Array.isArray(parsed.viewedBoothIds)
      ? parsed.viewedBoothIds.filter((id): id is string => typeof id === 'string')
      : [];
    const points =
      typeof parsed.points === 'number' && Number.isFinite(parsed.points) && parsed.points >= 0
        ? Math.max(parsed.points, viewedBoothIds.length * POINTS_PER_BOOTH)
        : viewedBoothIds.length * POINTS_PER_BOOTH;
    return {
      points,
      viewedBoothIds,
      gatesEnabled: typeof parsed.gatesEnabled === 'boolean' ? parsed.gatesEnabled : true,
      legendAwarded: Boolean(parsed.legendAwarded),
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(state: ExhibitionProgressState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

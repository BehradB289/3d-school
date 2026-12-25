import { toPersianDigits } from './iranTimeLighting';
import type {
  AABBCollider,
  BuffetItemId,
  ExhibitionProgressState,
  HallLockInfo,
  LegendEasterEggId,
  PeerlessProgress,
  SportModeId,
  ViewpointId,
} from './types';

export const POINTS_PER_BOOTH = 5;
export const AVICENNA_UNLOCK_POINTS = 50;
export const SADRA_UNLOCK_POINTS = 100;
export const TOTAL_EXHIBITION_BOOTHS = 50;

export const ALL_BUFFET_FOOD_IDS: readonly BuffetItemId[] = ['donut', 'sandwich', 'juice'];
export const ALL_SPORT_IDS: readonly SportModeId[] = ['football', 'basketball'];
export const ALL_EASTER_EGG_IDS: readonly LegendEasterEggId[] = ['fireworks', 'jetpack'];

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
    spentPoints: 0,
    viewedBoothIds: [],
    gatesEnabled: true,
    legendAwarded: false,
    funActivitiesUnlocked: false,
    exhibitionCompleted: false,
    sadraCompleted: false,
    replayAnimations: false,
    eatenFoodIds: [],
    playedSports: [],
    discoveredEasterEggs: [],
    peerlessAwarded: false,
  };
}

export function getSpendablePoints(state: ExhibitionProgressState): number {
  return Math.max(0, state.points - Math.max(0, state.spentPoints));
}

/**
 * Buffet kiosk, Solo Football, Solo Basketball, and the two Courtyard Surprises
 * are 100% locked/hidden until the player earns the `اسطوره نمایشگاه` trophy
 * (or disables score gates in Settings).
 */
export function canPlayFunActivities(state: ExhibitionProgressState): boolean {
  return !state.gatesEnabled || state.legendAwarded;
}

export function unlockFunActivities(state: ExhibitionProgressState): ExhibitionProgressState {
  if (state.funActivitiesUnlocked) return state;
  return { ...state, funActivitiesUnlocked: true };
}

export function shouldShowStoryGuide(state: ExhibitionProgressState): boolean {
  return state.replayAnimations || !state.exhibitionCompleted;
}

export function shouldPlayAvicennaPortalAnimation(state: ExhibitionProgressState): boolean {
  return state.replayAnimations || !state.exhibitionCompleted;
}

export function shouldPlaySadraCutscene(state: ExhibitionProgressState): boolean {
  if (!canTriggerSadraEasterEgg(state)) return false;
  return state.replayAnimations || !state.sadraCompleted;
}

export function markExhibitionCompleted(state: ExhibitionProgressState): ExhibitionProgressState {
  if (state.exhibitionCompleted) return state;
  return { ...state, exhibitionCompleted: true };
}

export function toggleReplayAnimations(
  state: ExhibitionProgressState,
  enabled: boolean
): ExhibitionProgressState {
  if (state.replayAnimations === enabled) return state;
  return { ...state, replayAnimations: enabled };
}

/**
 * Resets story completion flags so the user can replay the guided tour,
 * the Avicenna stage portal animation, and the rocket launch cutscene again
 * while preserving earned/spent points and viewed booths.
 */
export function resetStoryForReplay(state: ExhibitionProgressState): ExhibitionProgressState {
  return {
    ...state,
    exhibitionCompleted: false,
    sadraCompleted: false,
    replayAnimations: true,
  };
}

export function getPeerlessProgress(state: ExhibitionProgressState): PeerlessProgress {
  const boothsViewed = Math.min(TOTAL_EXHIBITION_BOOTHS, state.viewedBoothIds.length);
  const legendDone = state.legendAwarded;
  const foodsEaten = state.eatenFoodIds.length;
  const sportsPlayed = state.playedSports.length;
  const easterEggsFound = state.discoveredEasterEggs.length;

  let completedCategories = 0;
  if (boothsViewed >= TOTAL_EXHIBITION_BOOTHS) completedCategories += 1;
  if (legendDone) completedCategories += 1;
  if (foodsEaten >= ALL_BUFFET_FOOD_IDS.length) completedCategories += 1;
  if (sportsPlayed >= ALL_SPORT_IDS.length) completedCategories += 1;
  if (easterEggsFound >= ALL_EASTER_EGG_IDS.length) completedCategories += 1;

  return {
    boothsViewed,
    boothsTotal: TOTAL_EXHIBITION_BOOTHS,
    legendDone,
    foodsEaten,
    foodsTotal: ALL_BUFFET_FOOD_IDS.length,
    sportsPlayed,
    sportsTotal: ALL_SPORT_IDS.length,
    easterEggsFound,
    easterEggsTotal: ALL_EASTER_EGG_IDS.length,
    completedCategories,
    totalCategories: 5,
  };
}

export function isPeerlessEligible(state: ExhibitionProgressState): boolean {
  return getPeerlessProgress(state).completedCategories >= 5;
}

export interface PeerlessCheckResult {
  nextState: ExhibitionProgressState;
  newlyAwardedPeerless: boolean;
}

export function applyPeerlessCheck(state: ExhibitionProgressState): PeerlessCheckResult {
  if (state.peerlessAwarded || !isPeerlessEligible(state)) {
    return { nextState: state, newlyAwardedPeerless: false };
  }
  return {
    nextState: { ...state, peerlessAwarded: true },
    newlyAwardedPeerless: true,
  };
}

export interface BuffetPurchaseResult {
  success: boolean;
  nextState: ExhibitionProgressState;
  remainingSpendable: number;
}

/**
 * Spends points at the Donut Buffet kiosk WITHOUT reducing total earned `points`,
 * so hall unlocks (Avicenna 50 / secret Easter Egg 100) are never re-locked!
 */
export function purchaseBuffetItem(
  state: ExhibitionProgressState,
  cost: number
): BuffetPurchaseResult {
  const safeCost = Math.max(0, Math.round(cost));
  const spendable = getSpendablePoints(state);
  if (spendable < safeCost) {
    return {
      success: false,
      nextState: state,
      remainingSpendable: spendable,
    };
  }
  const nextState: ExhibitionProgressState = {
    ...state,
    spentPoints: Math.max(0, state.spentPoints) + safeCost,
  };
  return {
    success: true,
    nextState,
    remainingSpendable: getSpendablePoints(nextState),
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
  const message = `برای باز شدن درِ سالن ابن‌سینا باید از غرفه‌های نمایشگاه بازدید کنید و ${toPersianDigits(String(requiredPoints))} امتیاز جمع کنید (${toPersianDigits(String(remainingPoints))} امتیاز دیگر — مشاهده ${toPersianDigits(String(remainingBooths))} غرفه).`;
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
  newlyAwardedPeerless: boolean;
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
      newlyAwardedPeerless: false,
    };
  }

  const prevPoints = state.points;
  const nextPoints = prevPoints + POINTS_PER_BOOTH;
  const updated: ExhibitionProgressState = {
    ...state,
    points: nextPoints,
    viewedBoothIds: [...state.viewedBoothIds, boothId],
  };
  const checked = applyPeerlessCheck(updated);

  return {
    nextState: checked.nextState,
    awardedPoints: POINTS_PER_BOOTH,
    newlyUnlockedAvicenna:
      prevPoints < AVICENNA_UNLOCK_POINTS && nextPoints >= AVICENNA_UNLOCK_POINTS,
    newlyUnlockedSadra:
      prevPoints < SADRA_UNLOCK_POINTS && nextPoints >= SADRA_UNLOCK_POINTS,
    newlyAwardedPeerless: checked.newlyAwardedPeerless,
  };
}

export interface ActivityRecordResult {
  nextState: ExhibitionProgressState;
  newlyRecorded: boolean;
  newlyAwardedPeerless: boolean;
}

export function recordFoodEaten(
  state: ExhibitionProgressState,
  foodId: BuffetItemId
): ActivityRecordResult {
  if (state.eatenFoodIds.includes(foodId)) {
    return { nextState: state, newlyRecorded: false, newlyAwardedPeerless: false };
  }
  const updated: ExhibitionProgressState = {
    ...state,
    eatenFoodIds: [...state.eatenFoodIds, foodId],
  };
  const checked = applyPeerlessCheck(updated);
  return {
    nextState: checked.nextState,
    newlyRecorded: true,
    newlyAwardedPeerless: checked.newlyAwardedPeerless,
  };
}

export function recordSportPlayed(
  state: ExhibitionProgressState,
  sport: SportModeId
): ActivityRecordResult {
  if (state.playedSports.includes(sport)) {
    return { nextState: state, newlyRecorded: false, newlyAwardedPeerless: false };
  }
  const updated: ExhibitionProgressState = {
    ...state,
    playedSports: [...state.playedSports, sport],
  };
  const checked = applyPeerlessCheck(updated);
  return {
    nextState: checked.nextState,
    newlyRecorded: true,
    newlyAwardedPeerless: checked.newlyAwardedPeerless,
  };
}

export function recordEasterEgg(
  state: ExhibitionProgressState,
  egg: LegendEasterEggId
): ActivityRecordResult {
  if (state.discoveredEasterEggs.includes(egg)) {
    return { nextState: state, newlyRecorded: false, newlyAwardedPeerless: false };
  }
  const updated: ExhibitionProgressState = {
    ...state,
    discoveredEasterEggs: [...state.discoveredEasterEggs, egg],
  };
  const checked = applyPeerlessCheck(updated);
  return {
    nextState: checked.nextState,
    newlyRecorded: true,
    newlyAwardedPeerless: checked.newlyAwardedPeerless,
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
  const updated: ExhibitionProgressState = {
    ...state,
    legendAwarded: true,
    funActivitiesUnlocked: true,
    sadraCompleted: true,
  };
  return applyPeerlessCheck(updated).nextState;
}

export function getActiveGateColliders(state: ExhibitionProgressState): AABBCollider[] {
  if (!state.gatesEnabled) return [];
  // ONLY Avicenna Hall door is physically blocked until 50 points; Sadra Hall door always opens freely!
  if (state.points < AVICENNA_UNLOCK_POINTS) {
    return [AVICENNA_GATE_COLLIDER];
  }
  return [];
}

function uniqueValidStrings<T extends string>(
  raw: unknown,
  allowed: readonly T[]
): T[] {
  if (!Array.isArray(raw)) return [];
  const allowedSet = new Set<string>(allowed);
  const out: T[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && allowedSet.has(item) && !out.includes(item as T)) {
      out.push(item as T);
    }
  }
  return out;
}

export function loadProgress(): ExhibitionProgressState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createDefaultProgress();
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<ExhibitionProgressState>;
    const viewedBoothIds = Array.isArray(parsed.viewedBoothIds)
      ? Array.from(new Set(parsed.viewedBoothIds.filter((id): id is string => typeof id === 'string')))
      : [];
    const points =
      typeof parsed.points === 'number' && Number.isFinite(parsed.points) && parsed.points >= 0
        ? Math.max(parsed.points, viewedBoothIds.length * POINTS_PER_BOOTH)
        : viewedBoothIds.length * POINTS_PER_BOOTH;
    const rawSpent =
      typeof parsed.spentPoints === 'number' && Number.isFinite(parsed.spentPoints) && parsed.spentPoints >= 0
        ? parsed.spentPoints
        : 0;
    const loaded: ExhibitionProgressState = {
      points,
      spentPoints: Math.min(points, rawSpent),
      viewedBoothIds,
      gatesEnabled: typeof parsed.gatesEnabled === 'boolean' ? parsed.gatesEnabled : true,
      legendAwarded: Boolean(parsed.legendAwarded),
      funActivitiesUnlocked: Boolean(parsed.funActivitiesUnlocked) || Boolean(parsed.legendAwarded),
      exhibitionCompleted: Boolean(parsed.exhibitionCompleted),
      sadraCompleted: Boolean(parsed.sadraCompleted) || Boolean(parsed.legendAwarded),
      replayAnimations: Boolean(parsed.replayAnimations),
      eatenFoodIds: uniqueValidStrings(parsed.eatenFoodIds, ALL_BUFFET_FOOD_IDS),
      playedSports: uniqueValidStrings(parsed.playedSports, ALL_SPORT_IDS),
      discoveredEasterEggs: uniqueValidStrings(parsed.discoveredEasterEggs, ALL_EASTER_EGG_IDS),
      peerlessAwarded: Boolean(parsed.peerlessAwarded),
    };
    return applyPeerlessCheck(loaded).nextState;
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

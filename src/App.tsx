import { useCallback, useEffect, useRef, useState } from 'react';
import { BuffetShopModal, HeldSnackBar } from './components/BuffetShopModal';
import { MiniGameHud } from './components/MiniGameHud';
import { PortalTransitionOverlay } from './components/PortalTransitionOverlay';
import { ProjectModal } from './components/ProjectModal';
import { SadraMissionOverlay } from './components/SadraMissionOverlay';
import { SchoolHud } from './components/SchoolHud';
import { getBuffetItemById } from './school/buffetSystem';
import {
  BOYS_EXHIBITION_BOOTHS,
  GIRLS_EXHIBITION_BOOTHS,
} from './school/exhibitionProjects';
import {
  getTehranTimeInfo,
  isNightLightingMode,
  type TehranTimeInfo,
} from './school/iranTimeLighting';
import {
  ALL_BUFFET_FOOD_IDS,
  ALL_EASTER_EGG_IDS,
  ALL_SPORT_IDS,
  applyPeerlessCheck,
  awardLegendTrophy,
  canAccessViewpoint,
  canPlayFunActivities,
  getHallLockInfo,
  getRequiredHallForViewpoint,
  getSpendablePoints,
  loadProgress as loadExhibitionProgress,
  markExhibitionCompleted,
  purchaseBuffetItem,
  recordBoothVisit,
  recordEasterEgg,
  recordFoodEaten,
  recordSportPlayed,
  resetStoryForReplay,
  saveProgress,
  shouldShowStoryGuide,
  toggleReplayAnimations,
  toggleScoreGates,
} from './school/progression';
import { SchoolSceneController, type ActiveZone } from './school/SchoolSceneController';
import type {
  BuffetItemId,
  CameraMode,
  ExhibitionProgressState,
  ExhibitionProject,
  HeldSnackState,
  LightingMode,
  MiniGameSnapshot,
  PortalSequencePhase,
  QualityMode,
  SadraMissionSnapshot,
  SeatPoint,
  ViewpointId,
} from './school/types';

function detectInitialJoystick(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth <= 820
  );
}

function toPersianDigits(num: number): string {
  return String(Math.round(num)).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

interface HudToast {
  id: number;
  tone: 'points' | 'unlock' | 'lock';
  title: string;
  body?: string;
}

const INITIAL_SADRA_MISSION: SadraMissionSnapshot = {
  phase: 'idle',
  beatIndex: 0,
  totalBeats: 6,
  currentBeat: null,
  launchProgress: 0,
  vrmLoadedCount: 0,
  vrmReady: false,
};

const INITIAL_MINIGAME: MiniGameSnapshot = {
  mode: 'none',
  phase: 'aiming',
  score: 0,
  streak: 0,
  bestStreak: 0,
  attempts: 0,
  aimNormalized: 0,
  power: 0.62,
  feedbackKind: 'idle',
  feedbackText: '',
};

const ALL_EXHIBITION_BOOTH_IDS = [
  ...BOYS_EXHIBITION_BOOTHS.map((b) => b.project.id),
  ...GIRLS_EXHIBITION_BOOTHS.map((b) => b.project.id),
];

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SchoolSceneController | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [ready, setReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState<{ percent: number; label: string }>({
    percent: 4,
    label: 'در حال بارگذاری کامل محیط سه‌بعدی مجتمع...',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const [cameraMode, setCameraMode] = useState<CameraMode>('walk');
  const [lightMode, setLightMode] = useState<LightingMode>('iran-live');
  const [iranTime, setIranTime] = useState<TehranTimeInfo>(() => getTehranTimeInfo());
  const [qualityMode, setQualityMode] = useState<QualityMode>('light');
  const [shadowsEnabled, setShadowsEnabled] = useState(true);
  const [joystickEnabled, setJoystickEnabled] = useState<boolean>(detectInitialJoystick);
  const [progress, setProgress] = useState<ExhibitionProgressState>(() => loadExhibitionProgress());
  const [storyGuideVisible, setStoryGuideVisible] = useState<boolean>(() =>
    shouldShowStoryGuide(loadExhibitionProgress())
  );
  const [storyChapterIndex, setStoryChapterIndex] = useState(0);
  const [activeView, setActiveView] = useState<ViewpointId>('center');
  const [activeZone, setActiveZone] = useState<ActiveZone>('outside');
  const [seatedSeat, setSeatedSeat] = useState<SeatPoint | null>(null);
  const [portalPhase, setPortalPhase] = useState<PortalSequencePhase>('idle');
  const [sadraMission, setSadraMission] = useState<SadraMissionSnapshot>(INITIAL_SADRA_MISSION);
  const [selectedProject, setSelectedProject] = useState<ExhibitionProject | null>(null);
  const [hoveredProject, setHoveredProject] = useState<ExhibitionProject | null>(null);
  const [toast, setToast] = useState<HudToast | null>(null);
  const [buffetOpen, setBuffetOpen] = useState(false);
  const [heldSnack, setHeldSnack] = useState<HeldSnackState | null>(null);
  const [miniGame, setMiniGame] = useState<MiniGameSnapshot>(INITIAL_MINIGAME);
  const jetpackActive = canPlayFunActivities(progress);
  const isNightNow = isNightLightingMode(lightMode);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const lightModeRef = useRef(lightMode);
  lightModeRef.current = lightMode;

  const showToast = useCallback((tone: HudToast['tone'], title: string, body?: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), tone, title, body });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4400);
  }, []);

  useEffect(() => {
    saveProgress(progress);
    controllerRef.current?.setProgressState(progress);
  }, [progress]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth <= 820) {
        setJoystickEnabled(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const controller = new SchoolSceneController(el, {
      onProgress: (percent, label) => setLoadProgress({ percent, label }),
      onReady: () => setReady(true),
      onError: (msg) => {
        setReady(true);
        setErrorMsg(msg);
      },
      onContextLost: (lost) => setContextLost(lost),
      onSeatChange: (seat) => setSeatedSeat(seat),
      onPortalPhaseChange: (phase) => setPortalPhase(phase),
      onZoneChange: (zone) => setActiveZone(zone),
      onProjectSelect: (project) => {
        setHoveredProject(null);
        setSelectedProject(project);
        const res = recordBoothVisit(progressRef.current, project.id);
        if (res.awardedPoints > 0) {
          progressRef.current = res.nextState;
          setProgress(res.nextState);
          if (res.newlyAwardedPeerless) {
            showToast(
              'unlock',
              '👑 تبریک! رتبه افسانه‌ای «بی‌همتا» را دریافت کردید!',
              'تمام ۵۰ غرفه، لقب اسطوره، بوفه، ورزش‌ها و شگفتی‌های مجتمع را کامل کردید!'
            );
          } else if (res.newlyUnlockedSadra) {
            showToast(
              'unlock',
              '✨ تبریک! ۱۰۰ امتیاز کامل شد — پایان مخفی (ایستر اگ) فعال شد!',
              'اکنون راز پنهان نمایشگاه در مدرسه برای شما آماده کشف است...'
            );
          } else if (res.newlyUnlockedAvicenna) {
            showToast(
              'unlock',
              '🎉 ۵۰ امتیاز کامل شد — سالن اجتماعات ابن‌سینا باز شد!',
              'اکنون می‌توانید وارد سالن ابن‌سینا شوید، یا با جمع‌آوری ۱۰۰ امتیاز پایان مخفی را کشف کنید.'
            );
          } else {
            showToast(
              'points',
              `+${toPersianDigits(res.awardedPoints)} امتیاز جدید برای بازدید از غرفه!`,
              `موجودی امتیاز شما: ${toPersianDigits(getSpendablePoints(res.nextState))} امتیاز`
            );
          }
        }
      },
      onProjectHover: (project) => setHoveredProject(project),
      onStoryChapterChange: (index) => setStoryChapterIndex(index),
      onIranTimeUpdate: (info) => setIranTime(info),
      onHallLocked: (info) => {
        showToast('lock', info.title, info.message);
      },
      onSadraMissionChange: (snapshot) => setSadraMission(snapshot),
      onSadraVictory: () => {
        const prev = progressRef.current;
        const next = awardLegendTrophy(prev);
        progressRef.current = next;
        setProgress(next);
        if (!prev.peerlessAwarded && next.peerlessAwarded) {
          showToast(
            'unlock',
            '👑 تبریک! رتبه افسانه‌ای «بی‌همتا» را دریافت کردید!',
            'تمام ۵۰ غرفه، لقب اسطوره، بوفه، ورزش‌ها و شگفتی‌های مجتمع را کامل کردید!'
          );
        } else if (!prev.legendAwarded) {
          showToast(
            'unlock',
            '🏆 لقب «اسطوره نمایشگاه» دریافت شد — شگفتی‌های حیاط پسرانه باز شدند!',
            'پرش بلند دائمی برای همیشه فعال شد! بوفه دونات، فوتسال، بسکتبال و آتش‌بازی شبانه نیز در حیاط پسرانه باز هستند.'
          );
        }
      },
      onExhibitionCompleted: () => {
        const prev = progressRef.current;
        const next = markExhibitionCompleted(prev);
        progressRef.current = next;
        setProgress(next);
        if (!next.replayAnimations) {
          setStoryGuideVisible(false);
          controllerRef.current?.setStoryGuideVisible(false);
        }
      },
      onOpenBuffet: () => setBuffetOpen(true),
      onHeldSnackChange: (snack) => setHeldSnack(snack),
      onSnackFinished: (item) => {
        const res = recordFoodEaten(progressRef.current, item.id);
        progressRef.current = res.nextState;
        setProgress(res.nextState);
        if (res.newlyAwardedPeerless) {
          showToast(
            'unlock',
            '👑 تبریک! رتبه افسانه‌ای «بی‌همتا» را دریافت کردید!',
            'تمام ۵۰ غرفه، لقب اسطوره، بوفه، ورزش‌ها و شگفتی‌های مجتمع را کامل کردید!'
          );
        } else {
          showToast('points', `نوش جان! «${item.name}» را تا آخر میل کردید 😋`);
        }
      },
      onMiniGameChange: (snapshot) => setMiniGame(snapshot),
      onSportPlayed: (sport) => {
        const res = recordSportPlayed(progressRef.current, sport);
        if (res.newlyRecorded || res.newlyAwardedPeerless) {
          progressRef.current = res.nextState;
          setProgress(res.nextState);
        }
        if (res.newlyAwardedPeerless) {
          showToast(
            'unlock',
            '👑 تبریک! رتبه افسانه‌ای «بی‌همتا» را دریافت کردید!',
            'تمام ۵۰ غرفه، لقب اسطوره، بوفه، ورزش‌ها و شگفتی‌های مجتمع را کامل کردید!'
          );
        }
      },
      onFireworksBlockedDaytime: () => {
        showToast(
          'lock',
          '🎆 آتش‌بازی فقط شب‌ها فعال است!',
          'از بخش تنظیمات نور، حالت «شب» را انتخاب کنید تا جشن آتش‌بازی آسمان را تماشا کنید.'
        );
      },
      onEasterEggTriggered: (egg) => {
        const res = recordEasterEgg(progressRef.current, egg);
        if (res.newlyRecorded || res.newlyAwardedPeerless) {
          progressRef.current = res.nextState;
          setProgress(res.nextState);
        }
        if (res.newlyAwardedPeerless) {
          showToast(
            'unlock',
            '👑 تبریک! رتبه افسانه‌ای «بی‌همتا» را دریافت کردید!',
            'تمام ۵۰ غرفه، لقب اسطوره، بوفه، ورزش‌ها و شگفتی‌های مجتمع را کامل کردید!'
          );
        } else if (egg === 'fireworks') {
          showToast(
            'unlock',
            '🎆 جشن آتش‌بازی و فانوس‌های آرزو در آسمان شب آغاز شد!',
            'به آسمان پرستاره بالای حیاط پسرانه نگاه کنید!'
          );
        } else if (egg === 'jetpack' && res.newlyRecorded) {
          showToast(
            'unlock',
            '🚀 پرش بلند دائمی فعال است!',
            'در حیاط کلید Space را بزنید تا همیشه با پرش بلند در هوا اوج بگیرید.'
          );
        }
      },
    });
    controller.setProgressState(progressRef.current);
    controller.setStoryGuideVisible(shouldShowStoryGuide(progressRef.current));
    controllerRef.current = controller;
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__schoolTest = {
        jumpToView: (id: ViewpointId) => controller.jumpToView(id),
        openBuffet: () => setBuffetOpen(true),
        startMiniGame: (mode: 'football' | 'basketball') => controller.startMiniGame(mode),
        setMiniGameAimAndPower: (aim: number, power: number) =>
          controller.setMiniGameAimAndPower(aim, power),
        shootMiniGame: () => controller.shootMiniGame(),
        exitMiniGame: () => controller.exitMiniGame(),
        sitSampleSeat: (kind: 'avicenna' | 'sadra') => controller.sitOnSampleSeat(kind),
        grantPoints: (pts: number) =>
          setProgress((prev) => ({
            ...prev,
            points: Math.max(prev.points, pts),
          })),
        awardLegend: () =>
          setProgress((prev) => {
            const withPts = { ...prev, points: Math.max(prev.points, 100) };
            return awardLegendTrophy(withPts);
          }),
        setLightMode: (mode: LightingMode) => {
          setLightMode(mode);
          controller.setLightingMode(mode);
        },
        triggerFireworks: () => controller.triggerFireworksSurprise(),
        toggleJetpack: () => controller.toggleJetpackSurprise(),
        markExhibitionCompleted: () =>
          setProgress((prev) => {
            const next = markExhibitionCompleted(prev);
            if (!next.replayAnimations) {
              setStoryGuideVisible(false);
              controller.setStoryGuideVisible(false);
            }
            return next;
          }),
        grantAllPeerless: () =>
          setProgress((prev) => {
            const filled: ExhibitionProgressState = {
              ...prev,
              points: Math.max(prev.points, ALL_EXHIBITION_BOOTH_IDS.length * 5),
              viewedBoothIds: [...ALL_EXHIBITION_BOOTH_IDS],
              legendAwarded: true,
              funActivitiesUnlocked: true,
              exhibitionCompleted: true,
              sadraCompleted: true,
              eatenFoodIds: [...ALL_BUFFET_FOOD_IDS],
              playedSports: [...ALL_SPORT_IDS],
              discoveredEasterEggs: [...ALL_EASTER_EGG_IDS],
            };
            return applyPeerlessCheck(filled).nextState;
          }),
      };
    }

    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (import.meta.env.DEV) {
        delete (window as unknown as Record<string, unknown>).__schoolTest;
      }
      controller.dispose();
      controllerRef.current = null;
    };
  }, [showToast]);

  const handleChangeMode = useCallback((mode: CameraMode) => {
    setCameraMode(mode);
    controllerRef.current?.setMode(mode);
  }, []);

  const handleChangeLight = useCallback((mode: LightingMode) => {
    setLightMode(mode);
    controllerRef.current?.setLightingMode(mode);
  }, []);

  const handleChangeQuality = useCallback((mode: QualityMode) => {
    setQualityMode(mode);
    controllerRef.current?.setQualityMode(mode);
    if (mode === 'high') {
      setShadowsEnabled(true);
    }
  }, []);

  const handleToggleShadows = useCallback((enabled: boolean) => {
    setShadowsEnabled(enabled);
    controllerRef.current?.setShadowsEnabled(enabled);
  }, []);

  const handleToggleJoystick = useCallback((enabled: boolean) => {
    setJoystickEnabled(enabled);
    if (!enabled) {
      controllerRef.current?.setJoystick(0, 0);
    }
  }, []);

  const handleToggleStoryGuide = useCallback((enabled: boolean) => {
    setStoryGuideVisible(enabled);
    controllerRef.current?.setStoryGuideVisible(enabled);
  }, []);

  const handleToggleScoreGates = useCallback(
    (enabled: boolean) => {
      setProgress((prev) => toggleScoreGates(prev, enabled));
      showToast(
        enabled ? 'points' : 'unlock',
        enabled
          ? 'سیستم امتیازی فعال شد (۵۰ امتیاز برای ورود به سالن ابن‌سینا)'
          : 'ورود به تمام بخش‌های نمایشگاه بدون نیاز به امتیاز آزاد شد!'
      );
    },
    [showToast]
  );

  const handleToggleReplayAnimations = useCallback(
    (enabled: boolean) => {
      setProgress((prev) => toggleReplayAnimations(prev, enabled));
      if (enabled) {
        setStoryGuideVisible(true);
        controllerRef.current?.setStoryGuideVisible(true);
        showToast(
          'unlock',
          'بازپخش انیمیشن‌ها و راهنمای نمایشگاه فعال شد',
          'می‌توانید دوباره مراحل راهنما و سکانس‌های ویژه نمایشگاه را هر چند بار بخواهید اجرا کنید.'
        );
      } else {
        if (progressRef.current.exhibitionCompleted) {
          setStoryGuideVisible(false);
          controllerRef.current?.setStoryGuideVisible(false);
        }
        showToast('points', 'حالت بازپخش انیمیشن‌ها خاموش شد');
      }
    },
    [showToast]
  );

  const handleResetStory = useCallback(() => {
    const next = resetStoryForReplay(progressRef.current);
    progressRef.current = next;
    setProgress(next);
    setStoryGuideVisible(true);
    setStoryChapterIndex(0);
    setSelectedProject(null);
    controllerRef.current?.setProgressState(next);
    controllerRef.current?.resetStoryReplayState();
    showToast(
      'unlock',
      '🔄 داستان و تمام انیمیشن‌ها ریست شدند!',
      'راهنمای نمایشگاه، دروازه سالن ابن‌سینا و سکانس پرتاب موشک دوباره از ابتدا قابل تست هستند.'
    );
  }, [showToast]);

  const handleSelectStoryChapter = useCallback((index: number) => {
    setStoryChapterIndex(index);
    controllerRef.current?.setStoryChapter(index);
  }, []);

  const handleJumpStoryChapter = useCallback(
    (index: number) => {
      if (index === 4 && !canAccessViewpoint(progressRef.current, 'avicenna_inside')) {
        const info = getHallLockInfo(progressRef.current, 'avicenna');
        showToast('lock', info.title, info.message);
        return;
      }
      setCameraMode('walk');
      setStoryChapterIndex(index);
      controllerRef.current?.jumpToStoryChapter(index);
    },
    [showToast]
  );

  const handleSelectView = useCallback(
    (id: ViewpointId) => {
      if (!canAccessViewpoint(progressRef.current, id)) {
        const reqHall = getRequiredHallForViewpoint(id);
        if (reqHall) {
          const info = getHallLockInfo(progressRef.current, reqHall);
          showToast('lock', info.title, info.message);
        }
        return;
      }
      setCameraMode('walk');
      setActiveView(id);
      controllerRef.current?.jumpToView(id);
    },
    [showToast]
  );

  const handleJoystickMove = useCallback((x: number, y: number) => {
    controllerRef.current?.setJoystick(x, y);
  }, []);

  const handleStandUp = useCallback(() => {
    controllerRef.current?.standUp();
  }, []);

  const handleNextSadraBeat = useCallback(() => {
    controllerRef.current?.advanceSadraDialogue();
  }, []);

  const handleSkipSadraToLaunch = useCallback(() => {
    controllerRef.current?.skipSadraToLaunch();
  }, []);

  const handleLaunchSadraMissile = useCallback(() => {
    controllerRef.current?.triggerSadraLaunch();
  }, []);

  const handleReplaySadraMission = useCallback(() => {
    controllerRef.current?.replaySadraMission();
  }, []);

  const handleOpenBuffetFromHud = useCallback(() => {
    // 100% secret surprise until اسطوره نمایشگاه — stay completely silent if locked!
    if (!canPlayFunActivities(progressRef.current)) return;
    setCameraMode('walk');
    setActiveView('buffet');
    controllerRef.current?.jumpToView('buffet');
    setBuffetOpen(true);
  }, []);

  const handleTriggerFireworks = useCallback(() => {
    if (!canPlayFunActivities(progressRef.current)) return;
    if (!isNightLightingMode(lightModeRef.current)) {
      showToast(
        'lock',
        '🎆 آتش‌بازی فقط شب‌ها فعال است!',
        'از بخش تنظیمات نور، حالت «شب» را انتخاب کنید تا جشن آتش‌بازی آسمان را تماشا کنید.'
      );
      return;
    }
    setCameraMode('walk');
    setActiveView('center');
    controllerRef.current?.jumpToView('center');
    controllerRef.current?.triggerFireworksSurprise();
  }, [showToast]);

  const handleToggleJetpack = useCallback(() => {
    if (!canPlayFunActivities(progressRef.current)) return;
    controllerRef.current?.toggleJetpackSurprise();
    showToast(
      'unlock',
      '🚀 پرش بلند دائمی فعال است!',
      'این قابلیت برای همیشه روشن می‌ماند؛ در حیاط کلید Space را بزنید.'
    );
  }, [showToast]);

  const handleBuyBuffetItem = useCallback(
    (itemId: BuffetItemId) => {
      const item = getBuffetItemById(itemId);
      const res = purchaseBuffetItem(progressRef.current, item.cost);
      if (!res.success) {
        showToast(
          'lock',
          'امتیاز کافی برای خرید این خوراکی ندارید',
          `برای خرید «${item.name}» به ${toPersianDigits(item.cost)} امتیاز قابل خرج نیاز دارید.`
        );
        return;
      }
      progressRef.current = res.nextState;
      setProgress(res.nextState);
      setBuffetOpen(false);
      controllerRef.current?.equipBuffetSnack(itemId);
      showToast(
        'unlock',
        `«${item.name}» خریداری شد!`,
        'دکمه گاز بزن / بنوش یا کلید E را بزنید تا واقعی آن را میل کنید.'
      );
    },
    [showToast]
  );

  const handleTakeBite = useCallback(() => {
    controllerRef.current?.eatHeldSnack();
  }, []);

  const handleDiscardSnack = useCallback(() => {
    controllerRef.current?.discardHeldSnack();
  }, []);

  const handleStartMiniGame = useCallback((mode: 'football' | 'basketball') => {
    if (!canPlayFunActivities(progressRef.current)) return;
    setBuffetOpen(false);
    setCameraMode('walk');
    controllerRef.current?.startMiniGame(mode);
  }, []);

  const handleExitMiniGame = useCallback(() => {
    controllerRef.current?.exitMiniGame();
  }, []);

  const handleNudgeMiniGameAim = useCallback((delta: number) => {
    controllerRef.current?.nudgeMiniGameAim(delta);
  }, []);

  const handleShootMiniGame = useCallback(() => {
    controllerRef.current?.shootMiniGame();
  }, []);

  return (
    <main
      data-testid="school-3d-app"
      data-mode={cameraMode}
      data-light={lightMode}
      data-quality={qualityMode}
      data-shadows={shadowsEnabled ? 'on' : 'off'}
      data-view={activeView}
      data-zone={activeZone}
      data-seated={seatedSeat ? 'true' : 'false'}
      data-portal-phase={portalPhase}
      data-sadra-mission={sadraMission.phase}
      data-points={progress.points}
      data-spendable-points={getSpendablePoints(progress)}
      data-fun-unlocked={canPlayFunActivities(progress) ? 'true' : 'false'}
      data-minigame={miniGame.mode}
      data-held-snack={heldSnack?.itemId ?? ''}
      data-gates={progress.gatesEnabled ? 'on' : 'off'}
      data-legend={progress.legendAwarded ? 'true' : 'false'}
      data-peerless={progress.peerlessAwarded ? 'true' : 'false'}
      data-replay-animations={progress.replayAnimations ? 'on' : 'off'}
      data-exhibition-completed={progress.exhibitionCompleted ? 'true' : 'false'}
      data-jetpack={jetpackActive ? 'on' : 'off'}
      data-story-step={storyChapterIndex + 1}
      data-project={selectedProject?.id ?? ''}
      className="relative w-full h-full overflow-hidden bg-[#0e1b33]"
    >
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        data-testid="school-webgl-mount"
        className="fixed inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Minimal Top Settings HUD + Score Badge + Guided Storyline Card + Mobile Virtual Joystick */}
      {!errorMsg && (
        <SchoolHud
          cameraMode={cameraMode}
          lightMode={lightMode}
          iranTime={iranTime}
          qualityMode={qualityMode}
          shadowsEnabled={shadowsEnabled}
          joystickEnabled={joystickEnabled}
          storyGuideVisible={storyGuideVisible}
          storyChapterIndex={storyChapterIndex}
          activeView={activeView}
          seatedSeat={seatedSeat}
          sadraMissionPhase={sadraMission.phase}
          miniGameMode={miniGame.mode}
          hoveredProject={selectedProject ? null : hoveredProject}
          progress={progress}
          jetpackActive={jetpackActive}
          isNight={isNightNow}
          onChangeMode={handleChangeMode}
          onChangeLight={handleChangeLight}
          onChangeQuality={handleChangeQuality}
          onToggleShadows={handleToggleShadows}
          onToggleJoystick={handleToggleJoystick}
          onToggleStoryGuide={handleToggleStoryGuide}
          onToggleScoreGates={handleToggleScoreGates}
          onToggleReplayAnimations={handleToggleReplayAnimations}
          onResetStory={handleResetStory}
          onSelectStoryChapter={handleSelectStoryChapter}
          onJumpStoryChapter={handleJumpStoryChapter}
          onSelectView={handleSelectView}
          onJoystickMove={handleJoystickMove}
          onOpenBuffet={handleOpenBuffetFromHud}
          onStartMiniGame={handleStartMiniGame}
          onTriggerFireworks={handleTriggerFireworks}
          onToggleJetpack={handleToggleJetpack}
        />
      )}

      {/* Points Earned / Hall Unlocked / Hall Locked Floating Toast */}
      {toast && sadraMission.phase === 'idle' && (
        <div
          key={toast.id}
          dir="rtl"
          data-testid="hud-toast"
          data-toast-tone={toast.tone}
          className={`fixed top-[76px] sm:top-16 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] sm:max-w-md rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 shadow-2xl border text-right space-y-1 ${
            toast.tone === 'lock'
              ? 'bg-[#1a0b12]/96 border-amber-400/60 text-amber-100'
              : toast.tone === 'unlock'
                ? 'bg-[#071f1a]/96 border-emerald-400/65 text-emerald-100'
                : 'bg-[#08162c]/96 border-sky-400/55 text-sky-100'
          }`}
        >
          <p className="text-xs sm:text-sm font-extrabold">{toast.title}</p>
          {toast.body && <p className="text-[11px] opacity-90 leading-relaxed">{toast.body}</p>}
        </div>
      )}

      {/* Interactive Student Project Detail Modal with 1-Click 2D Exhibition Link */}
      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />

      {/* 3-Act Avicenna Stage Portal Vortex & Normal Seat Stand-Up HUD */}
      <PortalTransitionOverlay
        seatedSeat={seatedSeat}
        portalPhase={portalPhase}
        sadraMissionActive={sadraMission.phase !== 'idle'}
        currentPoints={progress.points}
        onStandUp={handleStandUp}
      />

      {/* Sadra Hall Warzone-Style 5-Agent VRM Tactical Briefing & Legend Trophy Ceremony */}
      <SadraMissionOverlay
        mission={sadraMission}
        onNextBeat={handleNextSadraBeat}
        onSkipToLaunch={handleSkipSadraToLaunch}
        onLaunchMissile={handleLaunchSadraMissile}
        onReplayMission={handleReplaySadraMission}
        onExitMission={handleStandUp}
      />

      {/* Boys' Courtyard Donut Buffet Shop Modal & 1st-Person Edible Snack Bite Bar */}
      <BuffetShopModal
        open={buffetOpen}
        spendablePoints={getSpendablePoints(progress)}
        totalPoints={progress.points}
        heldSnack={heldSnack}
        onBuyItem={handleBuyBuffetItem}
        onClose={() => setBuffetOpen(false)}
      />
      {!buffetOpen && sadraMission.phase === 'idle' && miniGame.mode === 'none' && !seatedSeat && (
        <HeldSnackBar
          snack={heldSnack}
          onTakeBite={handleTakeBite}
          onDiscard={handleDiscardSnack}
        />
      )}

      {/* Boys' Courtyard Solo Football & Solo Basketball Mini-Game HUD */}
      <MiniGameHud
        snapshot={miniGame}
        onNudgeAim={handleNudgeMiniGameAim}
        onShoot={handleShootMiniGame}
        onExit={handleExitMiniGame}
      />

      {/* Clean First-Load Complete Preload Screen */}
      {!ready && (
        <div
          data-testid="school-loading-overlay"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 px-6"
        >
          <div className="w-11 h-11 rounded-full border-4 border-sky-400/25 border-t-sky-400 animate-spin mb-4" />
          <p className="text-base sm:text-lg font-bold text-white mb-1.5">
            مجتمع آموزشی علوم پزشکی شیراز
          </p>
          <p className="text-xs sm:text-sm text-sky-200/85 mb-4 text-center">
            {loadProgress.label}
          </p>
          <div className="w-64 sm:w-80">
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-l from-sky-400 via-cyan-300 to-emerald-400 transition-[width] duration-200 ease-out"
                style={{ width: `${Math.max(4, Math.min(100, loadProgress.percent))}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300/80">
              <span>بارگذاری یک‌جای همه بخش‌ها برای حرکت بدون لگ</span>
              <span className="font-bold text-sky-300 tabular-nums">
                {toPersianDigits(loadProgress.percent)}٪
              </span>
            </div>
          </div>
        </div>
      )}

      {/* WebGL Context Lost Notice */}
      {contextLost && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-amber-950/90 border border-amber-400/40 rounded-xl px-4 py-2 text-xs text-amber-100">
          ارتباط گرافیک موقتاً قطع شد؛ در حال بازیابی خودکار...
        </div>
      )}

      {/* Graceful Error State */}
      {errorMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4">
          <div className="bg-slate-900 border border-white/15 rounded-2xl p-6 max-w-sm text-center">
            <h2 className="text-rose-300 font-bold mb-2">خطا در راه‌اندازی گرافیک سه‌بعدی</h2>
            <p className="text-xs text-slate-200 leading-relaxed">{errorMsg}</p>
          </div>
        </div>
      )}
    </main>
  );
}

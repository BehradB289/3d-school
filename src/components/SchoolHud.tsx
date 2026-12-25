import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  Clock,
  Compass,
  Crown,
  ExternalLink,
  Eye,
  Gamepad2,
  Lock,
  MapPin,
  Navigation,
  Rocket,
  RotateCcw,
  Route,
  Settings,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Unlock,
  X,
} from 'lucide-react';
import {
  SCHOOL_DIVISION_META,
  VETREN_2D_URL,
  VETREN_3D_WORLD_URL,
} from '../school/exhibitionProjects';
import { toPersianDigits, type TehranTimeInfo } from '../school/iranTimeLighting';
import { VIEWPOINTS } from '../school/layoutData';
import {
  AVICENNA_UNLOCK_POINTS,
  canAccessViewpoint,
  canEnterAvicenna,
  canPlayFunActivities,
  getPeerlessProgress,
  getSpendablePoints,
} from '../school/progression';
import { STORY_CHAPTERS } from '../school/storyline';
import type {
  CameraMode,
  ExhibitionProgressState,
  ExhibitionProject,
  LightingMode,
  MiniGameMode,
  QualityMode,
  SadraMissionPhase,
  SeatPoint,
  ViewpointId,
} from '../school/types';
import { MobileJoystick } from './MobileJoystick';

interface SchoolHudProps {
  cameraMode: CameraMode;
  lightMode: LightingMode;
  iranTime: TehranTimeInfo;
  qualityMode: QualityMode;
  shadowsEnabled: boolean;
  joystickEnabled: boolean;
  storyGuideVisible: boolean;
  storyChapterIndex: number;
  activeView: ViewpointId;
  seatedSeat: SeatPoint | null;
  sadraMissionPhase: SadraMissionPhase;
  miniGameMode: MiniGameMode;
  hoveredProject: ExhibitionProject | null;
  progress: ExhibitionProgressState;
  jetpackActive: boolean;
  isNight: boolean;
  onChangeMode: (mode: CameraMode) => void;
  onChangeLight: (mode: LightingMode) => void;
  onChangeQuality: (mode: QualityMode) => void;
  onToggleShadows: (enabled: boolean) => void;
  onToggleJoystick: (enabled: boolean) => void;
  onToggleStoryGuide: (enabled: boolean) => void;
  onToggleScoreGates: (enabled: boolean) => void;
  onToggleReplayAnimations: (enabled: boolean) => void;
  onResetStory: () => void;
  onSelectStoryChapter: (index: number) => void;
  onJumpStoryChapter: (index: number) => void;
  onSelectView: (id: ViewpointId) => void;
  onJoystickMove: (x: number, y: number) => void;
  onOpenBuffet: () => void;
  onStartMiniGame: (mode: 'football' | 'basketball') => void;
  onTriggerFireworks: () => void;
  onToggleJetpack: () => void;
}

const LIGHT_OPTIONS: Array<{ id: LightingMode; label: string }> = [
  { id: 'iran-live', label: 'زنده ایران' },
  { id: 'morning', label: 'صبح' },
  { id: 'sunny', label: 'آفتابی' },
  { id: 'golden', label: 'عصر طلایی' },
  { id: 'night', label: 'شب' },
];

export const SchoolHud: React.FC<SchoolHudProps> = ({
  cameraMode,
  lightMode,
  iranTime,
  qualityMode,
  shadowsEnabled,
  joystickEnabled,
  storyGuideVisible,
  storyChapterIndex,
  activeView,
  seatedSeat,
  sadraMissionPhase,
  miniGameMode,
  hoveredProject,
  progress,
  jetpackActive,
  isNight,
  onChangeMode,
  onChangeLight,
  onChangeQuality,
  onToggleShadows,
  onToggleJoystick,
  onToggleStoryGuide,
  onToggleScoreGates,
  onToggleReplayAnimations,
  onResetStory,
  onSelectStoryChapter,
  onJumpStoryChapter,
  onSelectView,
  onJoystickMove,
  onOpenBuffet,
  onStartMiniGame,
  onTriggerFireworks,
  onToggleJetpack,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && settingsOpen) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settingsOpen]);

  // Hide regular top HUD during special cutscene or active courtyard sports mini-games
  if (sadraMissionPhase !== 'idle' || miniGameMode !== 'none') return null;

  const hoveredMeta = hoveredProject ? SCHOOL_DIVISION_META[hoveredProject.schoolDivision] : null;
  const activeChapter = STORY_CHAPTERS[storyChapterIndex] ?? STORY_CHAPTERS[0];
  const avicennaUnlocked = canEnterAvicenna(progress);
  const funUnlocked = canPlayFunActivities(progress);
  const spendablePoints = getSpendablePoints(progress);
  const peerless = getPeerlessProgress(progress);

  return (
    <>
      {/* Minimal Clean Top Bar — Responsive Title + Points/Ranks (Right) + Settings Button (Left) */}
      <header className="fixed top-2.5 sm:top-3 inset-x-2.5 sm:inset-x-3 z-30 flex items-start justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 flex-wrap max-w-[calc(100vw-112px)]">
          <div className="bg-slate-950/86 border border-white/15 rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 shadow-lg flex items-center gap-2 max-w-full">
            <h1 className="text-[11px] sm:text-sm font-bold text-white leading-snug truncate">
              <span className="sm:hidden">نمایشگاه سه‌بعدی علوم پزشکی</span>
              <span className="hidden sm:inline">
                مجتمع آموزشی علوم پزشکی شیراز — نمایشگاه سه‌بعدی
              </span>
            </h1>
            <span
              data-testid="tehran-clock-badge"
              className="hidden md:inline-flex items-center gap-1 text-[11px] font-bold text-sky-200/90 border-r border-white/15 pr-2.5 whitespace-nowrap shrink-0"
            >
              <Clock className="w-3 h-3 text-amber-300" aria-hidden="true" />
              <span>ایران {iranTime.formattedTime}</span>
            </span>
          </div>

          <div
            data-testid="points-hud-badge"
            className="bg-slate-950/88 border border-amber-400/35 rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5 shadow-lg flex items-center gap-1.5 sm:gap-2 flex-wrap"
          >
            <span className="inline-flex items-center gap-1">
              <Star
                className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0"
                aria-hidden="true"
              />
              <span className="text-[11px] sm:text-xs font-extrabold text-amber-200 whitespace-nowrap">
                {toPersianDigits(String(spendablePoints))} امتیاز
              </span>
            </span>
            {progress.legendAwarded && (
              <span
                data-testid="legend-trophy-badge"
                className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-lg bg-gradient-to-l from-amber-400 to-yellow-300 text-slate-950 text-[10px] font-black whitespace-nowrap"
              >
                <Trophy className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>اسطوره نمایشگاه</span>
              </span>
            )}
            {progress.peerlessAwarded && (
              <span
                data-testid="peerless-rank-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-gradient-to-l from-emerald-300 via-cyan-300 to-amber-300 text-slate-950 text-[10px] font-black whitespace-nowrap shadow-md"
              >
                <Crown className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>بی‌همتا</span>
              </span>
            )}
          </div>
        </div>

        <div className="pointer-events-auto relative flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="settings-button"
            aria-expanded={settingsOpen}
            aria-label="تنظیمات کیفیت، نور، خط داستانی و بخش‌های مدرسه"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className={`h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-xl border text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-lg ${
              settingsOpen
                ? 'bg-sky-400 border-sky-300 text-slate-950'
                : 'bg-slate-950/88 hover:bg-slate-900 border-white/15 text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            <span>تنظیمات</span>
          </button>

          {/* Settings Popover Panel (Responsive fit on 390px mobile, Zero Bottom Dock!) */}
          {settingsOpen && (
            <section
              dir="rtl"
              data-testid="settings-panel"
              aria-label="پنل تنظیمات نمایشگاه سه‌بعدی"
              className="absolute left-0 top-10 sm:top-11 w-[min(calc(100vw-20px),364px)] max-h-[78vh] overflow-y-auto rounded-2xl bg-[#0a101d]/96 border border-white/15 shadow-2xl p-3.5 sm:p-4 space-y-3.5 sm:space-y-4 text-right"
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                <span className="text-xs sm:text-sm font-extrabold text-white">
                  تنظیمات و جابه‌جایی سریع
                </span>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="بستن تنظیمات"
                  className="w-7 h-7 rounded-lg bg-white/8 hover:bg-white/16 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* 1. Graphics Quality Upgrade Toggle */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>کیفیت گرافیک و وضوح</span>
                </span>
                <div className="grid grid-cols-2 gap-1.5 bg-white/6 p-1 rounded-xl">
                  <button
                    type="button"
                    data-testid="quality-light-btn"
                    onClick={() => onChangeQuality('light')}
                    className={`py-2 px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                      qualityMode === 'light'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    سبک و سریع
                  </button>
                  <button
                    type="button"
                    data-testid="quality-high-btn"
                    onClick={() => onChangeQuality('high')}
                    className={`py-2 px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                      qualityMode === 'high'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    باکیفیت بالا (Ultra)
                  </button>
                </div>
              </div>

              {/* 2. Real-Time Iran Sky, Dynamic Time-of-Day & Shadows */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5 min-w-0">
                    <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span className="truncate">نور و آسمان (زمان ایران)</span>
                  </span>
                  <button
                    type="button"
                    data-testid="shadows-toggle-btn"
                    onClick={() => onToggleShadows(!shadowsEnabled)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border shrink-0 ${
                      shadowsEnabled
                        ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                        : 'bg-white/6 border-white/12 text-slate-300'
                    }`}
                  >
                    سایه‌ها: {shadowsEnabled ? 'روشن' : 'خاموش'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-sky-500/10 border border-sky-400/25 text-[11px]">
                  <span className="text-sky-200 font-semibold flex items-center gap-1.5 min-w-0 truncate">
                    <Clock className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                    <span className="truncate">ساعت زنده تهران: {iranTime.formattedTime}</span>
                  </span>
                  <span className="text-amber-200 font-bold shrink-0">{iranTime.phaseLabel}</span>
                </div>

                <div className="grid grid-cols-5 gap-1 bg-white/6 p-1 rounded-xl">
                  {LIGHT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`light-btn-${opt.id}`}
                      onClick={() => onChangeLight(opt.id)}
                      className={`py-1.5 px-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer truncate ${
                        lightMode === opt.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Camera Mode & Virtual Joystick */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-300 block">حالت دوربین</span>
                  <div className="grid grid-cols-2 gap-1 bg-white/6 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => onChangeMode('walk')}
                      className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        cameraMode === 'walk'
                          ? 'bg-sky-400 text-slate-950'
                          : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>قدم</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeMode('aerial')}
                      className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        cameraMode === 'aerial'
                          ? 'bg-sky-400 text-slate-950'
                          : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>هوایی</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-300 block">جوی‌استیک موبایل</span>
                  <button
                    type="button"
                    data-testid="joystick-toggle-btn"
                    onClick={() => onToggleJoystick(!joystickEnabled)}
                    className={`w-full py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                      joystickEnabled
                        ? 'bg-sky-500/20 border-sky-400/45 text-sky-200'
                        : 'bg-white/6 border-white/12 text-slate-300 hover:bg-white/12'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{joystickEnabled ? 'نمایش روشن' : 'نمایش خاموش'}</span>
                  </button>
                </div>
              </div>

              {/* Storyline Dashed Guide, Replay Animations Toggle & Score-Gate Hall Lock */}
              <div className="space-y-2.5 pt-1 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5 min-w-0">
                    <Route className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                    <span className="truncate">خط‌چین راهنمای داستانی</span>
                  </span>
                  <button
                    type="button"
                    data-testid="story-guide-toggle-btn"
                    onClick={() => onToggleStoryGuide(!storyGuideVisible)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer shrink-0 ${
                      storyGuideVisible
                        ? 'bg-cyan-500/20 border-cyan-400/45 text-cyan-200'
                        : 'bg-white/6 border-white/12 text-slate-300'
                    }`}
                  >
                    {storyGuideVisible ? 'فعال' : 'خاموش'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl bg-white/4 border border-white/10 px-2.5 py-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-slate-100 flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                      <span>بازپخش انیمیشن‌ها و راهنما</span>
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                      فعال‌سازی دوباره نمایش مراحل و سکانس‌های ویژه پس از تکمیل
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="replay-animations-toggle-btn"
                    onClick={() => onToggleReplayAnimations(!progress.replayAnimations)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer shrink-0 ${
                      progress.replayAnimations
                        ? 'bg-sky-400/25 border-sky-300/60 text-sky-100'
                        : 'bg-white/6 border-white/12 text-slate-300'
                    }`}
                  >
                    {progress.replayAnimations ? 'فعال' : 'خاموش'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-500/8 border border-rose-400/28 px-2.5 py-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-rose-100 flex items-center gap-1.5">
                      <Rocket className="w-3.5 h-3.5 text-rose-300 shrink-0" aria-hidden="true" />
                      <span>ریست داستان و انیمیشن‌ها</span>
                    </span>
                    <p className="text-[10px] text-rose-200/75 mt-0.5 leading-snug">
                      بازپخش از نو تمام مراحل، دروازه و انیمیشن پرتاب موشک (امتیازها حفظ می‌شوند)
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="reset-story-btn"
                    onClick={() => {
                      setSettingsOpen(false);
                      onResetStory();
                    }}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold border border-rose-300/55 bg-rose-500/25 hover:bg-rose-500/40 text-rose-50 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    ریست داستان
                  </button>
                </div>

                <div
                  data-testid="settings-score-gates-card"
                  className="rounded-xl bg-white/5 border border-white/10 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5 min-w-0">
                      {progress.gatesEnabled ? (
                        <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                      ) : (
                        <Unlock
                          className="w-3.5 h-3.5 text-emerald-300 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">سیستم امتیاز نمایشگاه</span>
                    </span>
                    <button
                      type="button"
                      data-testid="score-gates-toggle-btn"
                      onClick={() => onToggleScoreGates(!progress.gatesEnabled)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer shrink-0 ${
                        progress.gatesEnabled
                          ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                          : 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                      }`}
                    >
                      {progress.gatesEnabled ? 'فعال' : 'آزاد (غیرفعال)'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
                    <span>
                      امتیاز فعلی:{' '}
                      <strong className="text-amber-300">
                        {toPersianDigits(String(spendablePoints))}
                      </strong>{' '}
                      (هر غرفه ۵ امتیاز)
                    </span>
                    <span className="shrink-0">
                      {toPersianDigits(String(progress.viewedBoothIds.length))} از ۵۰ غرفه
                    </span>
                  </div>
                  {progress.spentPoints > 0 && (
                    <p className="text-[10px] text-slate-400">
                      مجموع امتیاز کسب‌شده برای باز کردن سالن‌ها:{' '}
                      {toPersianDigits(String(progress.points))} امتیاز
                    </p>
                  )}

                  <div
                    className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-[10px] font-bold ${
                      avicennaUnlocked
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <span>
                      سالن اجتماعات ابن‌سینا ({toPersianDigits(String(AVICENNA_UNLOCK_POINTS))} امتیاز)
                    </span>
                    <span>{avicennaUnlocked ? 'باز' : 'قفل'}</span>
                  </div>
                </div>
              </div>

              {/* 4. Quick Jump to Exhibition Pavilions & Campus Zones */}
              <div className="space-y-2 pt-1 border-t border-white/10">
                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                  <span>بخش‌های مدارس و غرفه‌ها</span>
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {VIEWPOINTS.filter((vp) => vp.id !== 'sadra_hall').map((vp) => {
                    const isActive = cameraMode === 'walk' && activeView === vp.id;
                    const locked = !canAccessViewpoint(progress, vp.id);
                    const reqPts = AVICENNA_UNLOCK_POINTS;
                    return (
                      <button
                        key={vp.id}
                        type="button"
                        data-testid={`view-btn-${vp.id}`}
                        onClick={() => {
                          onSelectView(vp.id);
                          if (!locked) {
                            setSettingsOpen(false);
                          }
                        }}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold text-right transition-colors cursor-pointer flex items-center justify-between gap-1 ${
                          locked
                            ? 'bg-white/4 border border-amber-400/25 text-slate-400 hover:bg-amber-500/10'
                            : isActive
                              ? 'bg-sky-400 text-slate-950 font-bold'
                              : 'bg-white/6 text-slate-200 hover:bg-white/14'
                        }`}
                      >
                        <span className="truncate">{vp.label}</span>
                        {locked && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-amber-300 shrink-0">
                            <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                            <span>{toPersianDigits(String(reqPts))}</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4b. Secret Legend Surprises & Courtyard Fun — 100% Hidden Until اسطوره نمایشگاه! */}
              {funUnlocked && (
                <div
                  data-testid="settings-fun-activities"
                  className="space-y-2.5 pt-1 border-t border-white/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-200 flex items-center gap-1.5 min-w-0">
                      <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                      <span className="truncate">شگفتی‌ها و سرگرمی‌های اسطوره</span>
                    </span>
                    <span className="text-[10px] font-bold text-amber-300 shrink-0">
                      بوفه: {toPersianDigits(String(spendablePoints))} امتیاز
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      data-testid="quick-buffet-btn"
                      onClick={() => {
                        setSettingsOpen(false);
                        onOpenBuffet();
                      }}
                      className="py-2 px-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/32 border border-teal-400/45 text-teal-100 text-[11px] font-extrabold cursor-pointer transition-colors truncate"
                    >
                      بوفه دونات
                    </button>
                    <button
                      type="button"
                      data-testid="quick-football-btn"
                      onClick={() => {
                        setSettingsOpen(false);
                        onStartMiniGame('football');
                      }}
                      className="py-2 px-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/32 border border-emerald-400/45 text-emerald-100 text-[11px] font-extrabold cursor-pointer transition-colors truncate"
                    >
                      فوتسال سولو
                    </button>
                    <button
                      type="button"
                      data-testid="quick-basketball-btn"
                      onClick={() => {
                        setSettingsOpen(false);
                        onStartMiniGame('basketball');
                      }}
                      className="py-2 px-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/32 border border-amber-400/45 text-amber-100 text-[11px] font-extrabold cursor-pointer transition-colors truncate"
                    >
                      بسکتبال سولو
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="quick-fireworks-btn"
                      onClick={() => {
                        setSettingsOpen(false);
                        onTriggerFireworks();
                      }}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                        isNight
                          ? 'bg-amber-400/20 hover:bg-amber-400/32 border-amber-300/50 text-amber-100'
                          : 'bg-slate-800/75 hover:bg-slate-700/80 border-slate-500/45 text-slate-300'
                      }`}
                    >
                      <Sparkles
                        className={`w-3.5 h-3.5 shrink-0 ${isNight ? 'text-amber-300' : 'text-slate-400'}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {isNight ? 'آتش‌بازی آسمان' : 'آتش‌بازی (فقط شب)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid="quick-jetpack-btn"
                      onClick={() => {
                        setSettingsOpen(false);
                        onToggleJetpack();
                      }}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                        jetpackActive
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                          : 'bg-cyan-500/20 hover:bg-cyan-500/32 border-cyan-400/45 text-cyan-100'
                      }`}
                    >
                      <Rocket className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {jetpackActive ? 'پرش بلند: دائمی ✓' : 'پرش بلند'}
                      </span>
                    </button>
                  </div>

                  {/* Ultimate Peerless Rank Progress Tracker */}
                  <div
                    data-testid="peerless-tracker-card"
                    className={`rounded-xl border p-2.5 space-y-1.5 ${
                      progress.peerlessAwarded
                        ? 'bg-emerald-500/15 border-emerald-300/55'
                        : 'bg-white/4 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                      <span className="text-amber-200 flex items-center gap-1.5">
                        <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        <span>رتبه نهایی: بی‌همتا</span>
                      </span>
                      <span
                        className={
                          progress.peerlessAwarded ? 'text-emerald-300' : 'text-sky-200'
                        }
                      >
                        {progress.peerlessAwarded
                          ? 'دریافت شد!'
                          : `${toPersianDigits(String(peerless.completedCategories))} از ۵`}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-300">
                      <span className={peerless.boothsViewed >= peerless.boothsTotal ? 'text-emerald-300 font-bold' : ''}>
                        غرفه‌ها: {toPersianDigits(String(peerless.boothsViewed))} از ۵۰
                      </span>
                      <span className={peerless.legendDone ? 'text-emerald-300 font-bold' : ''}>
                        اسطوره نمایشگاه: {peerless.legendDone ? '✓' : '—'}
                      </span>
                      <span className={peerless.foodsEaten >= peerless.foodsTotal ? 'text-emerald-300 font-bold' : ''}>
                        خوراکی بوفه: {toPersianDigits(String(peerless.foodsEaten))} از ۳
                      </span>
                      <span className={peerless.sportsPlayed >= peerless.sportsTotal ? 'text-emerald-300 font-bold' : ''}>
                        ورزش حیاط: {toPersianDigits(String(peerless.sportsPlayed))} از ۲
                      </span>
                      <span
                        className={`col-span-2 ${
                          peerless.easterEggsFound >= peerless.easterEggsTotal
                            ? 'text-emerald-300 font-bold'
                            : ''
                        }`}
                      >
                        شگفتی‌های اسطوره (آتش‌بازی و پرش کم‌جاذبه):{' '}
                        {toPersianDigits(String(peerless.easterEggsFound))} از ۲
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. Official Exhibition Direct Links (3D World + 2D Photo/Video Archive) */}
              <div className="space-y-2 pt-1 border-t border-white/10">
                <a
                  href={VETREN_3D_WORLD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="settings-3d-world-link"
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-l from-indigo-400 via-sky-400 to-cyan-300 hover:from-indigo-300 hover:to-cyan-200 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors shadow-lg"
                >
                  <span className="truncate">ورود به دنیای سه‌بعدی نمایشگاه (3D و AI)</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>

                <a
                  href={VETREN_2D_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-sky-100 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <span className="truncate">ورود به سایت نمایشگاه ۲بعدی (عکس و ویدیو)</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </section>
          )}
        </div>
      </header>

      {/* Compact Guided Storyline Mission Card (Auto-positioned below mobile header without overlap) */}
      {storyGuideVisible && cameraMode === 'walk' && !seatedSeat && (
        <aside
          dir="rtl"
          data-testid="story-mission-card"
          aria-label="راهنمای مسیر داستانی بازدید از غرفه‌ها"
          className="fixed top-[76px] sm:top-14 right-2.5 sm:right-3 z-20 w-[min(calc(100vw-20px),306px)] rounded-2xl bg-slate-950/88 border border-white/15 shadow-xl px-3 sm:px-3.5 py-2.5 space-y-2 text-right"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: activeChapter.accentHex }}
              />
              <span className="text-[11px] font-extrabold text-sky-300 whitespace-nowrap">
                مسیر داستانی • گام {toPersianDigits(String(activeChapter.stepNumber))} از{' '}
                {toPersianDigits(String(STORY_CHAPTERS.length))}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onToggleStoryGuide(false)}
              aria-label="مخفی کردن خط‌چین راهنما"
              className="w-6 h-6 rounded-md bg-white/8 hover:bg-white/16 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-extrabold text-white leading-snug">{activeChapter.title}</p>
            <p className="text-[11px] text-slate-300 leading-relaxed">{activeChapter.instruction}</p>
          </div>

          {/* 5-Chapter Clickable Step Progress Bar */}
          <div className="flex items-center gap-1 pt-0.5">
            {STORY_CHAPTERS.map((ch, idx) => {
              const isDone = idx < storyChapterIndex;
              const isCurrent = idx === storyChapterIndex;
              return (
                <button
                  key={ch.id}
                  type="button"
                  title={ch.title}
                  onClick={() => onSelectStoryChapter(idx)}
                  className="h-1.5 flex-1 rounded-full transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isCurrent
                      ? ch.accentHex
                      : isDone
                        ? 'rgba(56, 189, 248, 0.55)'
                        : 'rgba(255, 255, 255, 0.16)',
                  }}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-1.5 pt-0.5">
            <button
              type="button"
              data-testid="story-jump-btn"
              onClick={() => onJumpStoryChapter(storyChapterIndex)}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-sky-400/18 hover:bg-sky-400/28 border border-sky-300/35 text-sky-200 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Navigation className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>برو به این بخش</span>
            </button>
            {storyChapterIndex < STORY_CHAPTERS.length - 1 && (
              <button
                type="button"
                data-testid="story-next-btn"
                onClick={() => onSelectStoryChapter(storyChapterIndex + 1)}
                className="py-1.5 px-2.5 rounded-lg bg-white/8 hover:bg-white/16 border border-white/12 text-slate-200 text-[11px] font-bold flex items-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>بعدی</span>
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Compact Permanent High-Jump Notice (Bottom-Right, away from Mobile Joystick on Left) */}
      {jetpackActive && !seatedSeat && (
        <div
          dir="rtl"
          data-testid="jetpack-active-pill"
          className="fixed bottom-4 right-3 z-20 flex items-center gap-2 rounded-xl bg-slate-950/90 border border-cyan-300/55 px-3 py-1.5 shadow-xl text-[11px] font-bold text-cyan-200 max-w-[calc(100vw-130px)] pointer-events-none"
        >
          <Rocket className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
          <span className="truncate">پرش بلند دائمی فعال • Space</span>
        </div>
      )}

      {/* Smooth Multi-Touch Virtual Analog Joystick (Bottom-Left) */}
      {joystickEnabled && cameraMode === 'walk' && !seatedSeat && (
        <MobileJoystick onMove={onJoystickMove} />
      )}

      {/* Minimal Contextual Hover Pill (Shown ONLY when pointing at a 3D Project Booth) */}
      {hoveredProject && hoveredMeta && !seatedSeat && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] bg-slate-950/90 border border-white/15 rounded-xl px-3.5 py-2 shadow-xl flex items-center gap-2.5">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: hoveredMeta.accentHex }}
          />
          <div className="text-right min-w-0">
            <p className="text-xs font-bold text-white truncate">{hoveredProject.title}</p>
            <p className="text-[11px] text-slate-300 truncate">
              {hoveredMeta.shortLabel} • {hoveredProject.author} (کلیک برای مشاهده)
            </p>
          </div>
        </div>
      )}
    </>
  );
};

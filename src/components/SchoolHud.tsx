import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  Gamepad2,
  Lock,
  MapPin,
  Navigation,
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
  canEnterSadra,
  getRequiredHallForViewpoint,
  SADRA_UNLOCK_POINTS,
} from '../school/progression';
import { STORY_CHAPTERS } from '../school/storyline';
import type {
  CameraMode,
  ExhibitionProgressState,
  ExhibitionProject,
  LightingMode,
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
  hoveredProject: ExhibitionProject | null;
  progress: ExhibitionProgressState;
  onChangeMode: (mode: CameraMode) => void;
  onChangeLight: (mode: LightingMode) => void;
  onChangeQuality: (mode: QualityMode) => void;
  onToggleShadows: (enabled: boolean) => void;
  onToggleJoystick: (enabled: boolean) => void;
  onToggleStoryGuide: (enabled: boolean) => void;
  onToggleScoreGates: (enabled: boolean) => void;
  onSelectStoryChapter: (index: number) => void;
  onJumpStoryChapter: (index: number) => void;
  onSelectView: (id: ViewpointId) => void;
  onJoystickMove: (x: number, y: number) => void;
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
  hoveredProject,
  progress,
  onChangeMode,
  onChangeLight,
  onChangeQuality,
  onToggleShadows,
  onToggleJoystick,
  onToggleStoryGuide,
  onToggleScoreGates,
  onSelectStoryChapter,
  onJumpStoryChapter,
  onSelectView,
  onJoystickMove,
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

  // Hide regular top HUD during Sadra Hall's immersive Warzone mission cutscene
  if (sadraMissionPhase !== 'idle') return null;

  const hoveredMeta = hoveredProject ? SCHOOL_DIVISION_META[hoveredProject.schoolDivision] : null;
  const activeChapter = STORY_CHAPTERS[storyChapterIndex] ?? STORY_CHAPTERS[0];
  const avicennaUnlocked = canEnterAvicenna(progress);
  const sadraUnlocked = canEnterSadra(progress);

  return (
    <>
      {/* Minimal Clean Top Bar — Title + Points/Trophy (Right) + Settings Button (Left) */}
      <header className="fixed top-3 inset-x-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
          <div className="bg-slate-950/84 border border-white/15 rounded-xl px-3.5 py-2 shadow-lg flex items-center gap-2.5">
            <h1 className="text-[11px] sm:text-sm font-bold text-white whitespace-nowrap leading-snug">
              مجتمع آموزشی علوم پزشکی شیراز — نمایشگاه سه‌بعدی
            </h1>
            <span
              data-testid="tehran-clock-badge"
              className="hidden md:inline-flex items-center gap-1 text-[11px] font-bold text-sky-200/90 border-r border-white/15 pr-2.5 whitespace-nowrap"
            >
              <Clock className="w-3 h-3 text-amber-300" aria-hidden="true" />
              <span>ایران {iranTime.formattedTime}</span>
            </span>
          </div>

          <div
            data-testid="points-hud-badge"
            className="bg-slate-950/86 border border-amber-400/35 rounded-xl px-3 py-1.5 shadow-lg flex items-center gap-2"
          >
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" aria-hidden="true" />
            <span className="text-xs font-extrabold text-amber-200 whitespace-nowrap">
              {toPersianDigits(String(progress.points))} امتیاز
            </span>
            {progress.legendAwarded && (
              <span
                data-testid="legend-trophy-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-gradient-to-l from-amber-400 to-yellow-300 text-slate-950 text-[10px] font-black whitespace-nowrap"
              >
                <Trophy className="w-3 h-3" aria-hidden="true" />
                <span>اسطوره نمایشگاه</span>
              </span>
            )}
          </div>
        </div>

        <div className="pointer-events-auto relative flex items-center gap-1.5">
          <button
            type="button"
            data-testid="settings-button"
            aria-expanded={settingsOpen}
            aria-label="تنظیمات کیفیت، نور، خط داستانی و بخش‌های مدرسه"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className={`h-9 px-3.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-lg ${
              settingsOpen
                ? 'bg-sky-400 border-sky-300 text-slate-950'
                : 'bg-slate-950/86 hover:bg-slate-900 border-white/15 text-white'
            }`}
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span>تنظیمات</span>
          </button>

          {/* Settings Popover Panel (Top-Left, Zero Bottom Dock, Zero Console!) */}
          {settingsOpen && (
            <section
              dir="rtl"
              data-testid="settings-panel"
              aria-label="پنل تنظیمات نمایشگاه سه‌بعدی"
              className="absolute left-0 top-11 w-[316px] sm:w-[364px] max-h-[82vh] overflow-y-auto rounded-2xl bg-[#0a101d]/96 border border-white/15 shadow-2xl p-4 space-y-4 text-right"
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                <span className="text-sm font-extrabold text-white">تنظیمات و جابه‌جایی سریع</span>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="بستن تنظیمات"
                  className="w-7 h-7 rounded-lg bg-white/8 hover:bg-white/16 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* 1. Graphics Quality Upgrade Toggle */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>کیفیت گرافیک و وضوح</span>
                </span>
                <div className="grid grid-cols-2 gap-1.5 bg-white/6 p-1 rounded-xl">
                  <button
                    type="button"
                    data-testid="quality-light-btn"
                    onClick={() => onChangeQuality('light')}
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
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
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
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
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                    <span>نور و آسمان (زمان ایران)</span>
                  </span>
                  <button
                    type="button"
                    data-testid="shadows-toggle-btn"
                    onClick={() => onToggleShadows(!shadowsEnabled)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                      shadowsEnabled
                        ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                        : 'bg-white/6 border-white/12 text-slate-300'
                    }`}
                  >
                    سایه‌ها: {shadowsEnabled ? 'روشن' : 'خاموش'}
                  </button>
                </div>

                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-sky-500/10 border border-sky-400/25 text-[11px]">
                  <span className="text-sky-200 font-semibold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                    <span>ساعت زنده تهران: {iranTime.formattedTime}</span>
                  </span>
                  <span className="text-amber-200 font-bold">{iranTime.phaseLabel}</span>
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

              {/* 3. Camera Mode, Guided Dashed Storyline & Virtual Joystick Toggles */}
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
                    className={`w-full py-2 px-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                      joystickEnabled
                        ? 'bg-sky-500/20 border-sky-400/45 text-sky-200'
                        : 'bg-white/6 border-white/12 text-slate-300 hover:bg-white/12'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{joystickEnabled ? 'نمایش روشن' : 'نمایش خاموش'}</span>
                  </button>
                </div>
              </div>

              {/* Storyline Dashed Guide & Score-Gate Hall Lock Toggles */}
              <div className="space-y-2.5 pt-1 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Route className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                    <span>خط‌چین راهنمای داستانی</span>
                  </span>
                  <button
                    type="button"
                    data-testid="story-guide-toggle-btn"
                    onClick={() => onToggleStoryGuide(!storyGuideVisible)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      storyGuideVisible
                        ? 'bg-cyan-500/20 border-cyan-400/45 text-cyan-200'
                        : 'bg-white/6 border-white/12 text-slate-300'
                    }`}
                  >
                    {storyGuideVisible ? 'فعال' : 'خاموش'}
                  </button>
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                      {progress.gatesEnabled ? (
                        <Lock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                      )}
                      <span>سیستم امتیاز و قفل سالن‌ها</span>
                    </span>
                    <button
                      type="button"
                      data-testid="score-gates-toggle-btn"
                      onClick={() => onToggleScoreGates(!progress.gatesEnabled)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${
                        progress.gatesEnabled
                          ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                          : 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                      }`}
                    >
                      {progress.gatesEnabled ? 'فعال' : 'آزاد (غیرفعال)'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span>
                      امتیاز فعلی: <strong className="text-amber-300">{toPersianDigits(String(progress.points))}</strong> (هر غرفه ۵ امتیاز)
                    </span>
                    <span>{toPersianDigits(String(progress.viewedBoothIds.length))} از ۵۰ غرفه</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                    <div
                      className={`px-2 py-1 rounded-lg border flex items-center justify-between ${
                        avicennaUnlocked
                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      <span>ابن‌سینا ({toPersianDigits(String(AVICENNA_UNLOCK_POINTS))})</span>
                      <span>{avicennaUnlocked ? 'باز' : 'قفل'}</span>
                    </div>
                    <div
                      className={`px-2 py-1 rounded-lg border flex items-center justify-between ${
                        sadraUnlocked
                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      <span>صدرا ({toPersianDigits(String(SADRA_UNLOCK_POINTS))})</span>
                      <span>{sadraUnlocked ? 'باز' : 'قفل'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Quick Jump to Exhibition Pavilions & Campus Zones */}
              <div className="space-y-2 pt-1 border-t border-white/10">
                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  <span>بخش‌های مدارس و غرفه‌ها</span>
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {VIEWPOINTS.map((vp) => {
                    const isActive = cameraMode === 'walk' && activeView === vp.id;
                    const locked = !canAccessViewpoint(progress, vp.id);
                    const reqHall = getRequiredHallForViewpoint(vp.id);
                    const reqPts = reqHall === 'sadra' ? SADRA_UNLOCK_POINTS : AVICENNA_UNLOCK_POINTS;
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

              {/* 5. Official Exhibition Direct Links (3D World + 2D Photo/Video Archive) */}
              <div className="space-y-2 pt-1 border-t border-white/10">
                <a
                  href={VETREN_3D_WORLD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="settings-3d-world-link"
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-l from-indigo-400 via-sky-400 to-cyan-300 hover:from-indigo-300 hover:to-cyan-200 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors shadow-lg"
                >
                  <span>ورود به دنیای سه‌بعدی نمایشگاه (3D و AI)</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>

                <a
                  href={VETREN_2D_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-sky-100 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <span>ورود به سایت نمایشگاه ۲بعدی (عکس و ویدیو)</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </section>
          )}
        </div>
      </header>

      {/* Compact Guided Storyline Mission Card (Top-Right under Title, unobtrusive & collapsible) */}
      {storyGuideVisible && cameraMode === 'walk' && !seatedSeat && (
        <aside
          dir="rtl"
          data-testid="story-mission-card"
          aria-label="راهنمای مسیر داستانی بازدید از غرفه‌ها"
          className="fixed top-14 right-3 z-20 w-[268px] sm:w-[306px] rounded-2xl bg-slate-950/86 border border-white/15 shadow-xl px-3.5 py-2.5 space-y-2 text-right"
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
              <Navigation className="w-3 h-3" aria-hidden="true" />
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

      {/* Smooth Multi-Touch Virtual Analog Joystick (Bottom-Left) */}
      {joystickEnabled && cameraMode === 'walk' && !seatedSeat && (
        <MobileJoystick onMove={onJoystickMove} />
      )}

      {/* Minimal Contextual Hover Pill (Shown ONLY when pointing at a 3D Project Booth) */}
      {hoveredProject && hoveredMeta && !seatedSeat && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] bg-slate-950/90 border border-white/15 rounded-xl px-4 py-2 shadow-xl flex items-center gap-2.5">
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

import React from 'react';
import {
  ChevronLeft,
  Crosshair,
  FolderOpen,
  Radio,
  Rocket,
  RotateCcw,
  ShieldAlert,
  Trophy,
  X,
} from 'lucide-react';
import { toPersianDigits } from '../school/iranTimeLighting';
import type { SadraMissionSnapshot } from '../school/types';

interface SadraMissionOverlayProps {
  mission: SadraMissionSnapshot;
  onNextBeat: () => void;
  onSkipToLaunch: () => void;
  onLaunchMissile: () => void;
  onReplayMission: () => void;
  onExitMission: () => void;
}

export const SadraMissionOverlay: React.FC<SadraMissionOverlayProps> = ({
  mission,
  onNextBeat,
  onSkipToLaunch,
  onLaunchMissile,
  onReplayMission,
  onExitMission,
}) => {
  if (mission.phase === 'idle') return null;

  const isStriking = mission.phase === 'launching';
  const impactFlash = isStriking && mission.launchProgress >= 0.66 && mission.launchProgress <= 0.86;

  return (
    <>
      {/* Cinematic Dark Vignette & Impact Flash (keeps center 3D VRM squad & projector 100% crisp!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-300"
        style={{
          background:
            mission.phase === 'launch_ready' || isStriking
              ? 'radial-gradient(circle at 50% 46%, rgba(0,0,0,0) 42%, rgba(127,29,29,0.42) 86%, rgba(8,10,18,0.82) 100%)'
              : 'radial-gradient(circle at 50% 48%, rgba(0,0,0,0) 48%, rgba(2,6,23,0.68) 100%)',
        }}
      />

      {impactFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-amber-200/45 animate-pulse"
        />
      )}

      {/* Top Tactical Warzone Mission Header Bar (during active mission acts) */}
      {mission.phase !== 'victory' && (
        <div
          dir="rtl"
          data-testid="sadra-mission-hud"
          data-mission-phase={mission.phase}
          className="fixed top-3 inset-x-3 z-40 flex items-center justify-between gap-2 pointer-events-none"
        >
          <div className="pointer-events-auto flex items-center gap-2.5 bg-[#070d19]/92 border border-amber-400/40 rounded-xl px-3.5 py-2 shadow-2xl">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
            <div className="text-right">
              <p className="text-xs sm:text-sm font-extrabold text-amber-300 leading-tight">
                عملیات محرمانه صدرا • دفاع از نمایشگاه علوم پزشکی شیراز
              </p>
              <p className="text-[10px] sm:text-[11px] font-mono text-sky-300/90" dir="ltr">
                TAC-OPS BRIEFING • {mission.vrmLoadedCount > 0 ? `${mission.vrmLoadedCount}/5 VRM ACTIVE` : '5/5 TACTICAL SQUAD ACTIVE'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="sadra-exit-btn"
            onClick={onExitMission}
            className="pointer-events-auto px-3 py-2 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-white/15 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>خروج از جلسه</span>
          </button>
        </div>
      )}

      {/* ACT 0: Preloading Real VRM Models before starting */}
      {mission.phase === 'preparing' && (
        <div
          dir="rtl"
          data-testid="sadra-preparing-banner"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,540px)] bg-[#070f1d]/95 border border-sky-400/45 rounded-2xl px-5 py-3.5 shadow-2xl flex items-center gap-3"
        >
          <div className="w-5 h-5 rounded-full border-2 border-sky-300/30 border-t-sky-300 animate-spin shrink-0" />
          <div>
            <p className="text-sm font-extrabold text-white">
              در حال دانلود و آماده‌سازی مدل‌های اعضای تیم...
            </p>
            <p className="text-xs text-sky-200/80">
              به‌محض تکمیل بارگذاری مدل‌ها، صحنه جلسه به‌صورت نرم آغاز می‌شود
            </p>
          </div>
        </div>
      )}

      {/* ACT 1: Mysterious Triple Knock on Sadra Hall Door */}
      {mission.phase === 'knocking' && (
        <div
          dir="rtl"
          data-testid="sadra-knocking-banner"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,540px)] bg-[#070f1d]/94 border border-amber-400/50 rounded-2xl px-5 py-3.5 shadow-2xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <Radio className="w-5 h-5 text-amber-300 animate-pulse shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-extrabold text-white">
                صدای در زدن از ورودی سالن می‌آید...
              </p>
              <p className="text-xs text-amber-200/80">
                درب سالن جلسات صدرا به‌آرامی باز می‌شود
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkipToLaunch}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            پرش به شلیک
          </button>
        </div>
      )}

      {/* ACT 2: Squad Entering Conference Room & Taking Seats */}
      {mission.phase === 'entering' && (
        <div
          dir="rtl"
          data-testid="sadra-entering-banner"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,540px)] bg-[#070f1d]/94 border border-sky-400/45 rounded-2xl px-5 py-3.5 shadow-2xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <Radio className="w-5 h-5 text-sky-400 animate-pulse shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-extrabold text-white">
                اعضای تیم در حال ورود به سالن و نشستن روی صندلی‌ها هستند...
              </p>
              <p className="text-xs text-sky-200/80">
                فرمانده عملیات به سمت کلید روشنایی کنار درب حرکت می‌کند
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkipToLaunch}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            پرش به شلیک
          </button>
        </div>
      )}

      {/* ACT 3: Lights Flicker Off & Ceiling Projector Boots Up */}
      {mission.phase === 'lights_out' && (
        <div
          dir="rtl"
          data-testid="sadra-lights-out-banner"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,540px)] bg-[#060c18]/95 border border-cyan-400/50 rounded-2xl px-5 py-3.5 shadow-2xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <Radio className="w-5 h-5 text-cyan-300 animate-pulse shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-extrabold text-white">
                چراغ‌های سالن خاموش و پرژکتور تخته عملیاتی روشن می‌شود...
              </p>
              <p className="text-xs text-cyan-200/80">
                در حال نمایش پرونده محرمانه روی پرده وایت‌برد سالن
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkipToLaunch}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            پرش به شلیک
          </button>
        </div>
      )}

      {/* ACT 4: Tactical Briefing Dialogue Card */}
      {mission.phase === 'briefing' && mission.currentBeat && (
        <div
          dir="rtl"
          data-testid="sadra-dialogue-card"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,680px)] rounded-2xl bg-[#070e1c]/95 border border-white/18 shadow-2xl overflow-hidden"
        >
          <div
            className="h-1 w-full"
            style={{ backgroundColor: mission.currentBeat.accentHex }}
          />
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span
                  className="px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold text-slate-950"
                  style={{ backgroundColor: mission.currentBeat.accentHex }}
                  dir="ltr"
                >
                  {mission.currentBeat.callsign}
                </span>
                <span className="text-sm font-extrabold text-white">
                  {mission.currentBeat.speakerName}
                </span>
                <span className="text-xs text-slate-400 hidden sm:inline">
                  — {mission.currentBeat.speakerRole}
                </span>
              </div>
              <span className="text-[11px] font-bold text-sky-300">
                دیالوگ {toPersianDigits(String(mission.beatIndex + 1))} از{' '}
                {toPersianDigits(String(mission.totalBeats))}
              </span>
            </div>

            <p className="text-sm sm:text-base font-bold text-slate-100 leading-relaxed">
              «{mission.currentBeat.text}»
            </p>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: mission.totalBeats }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === mission.beatIndex
                        ? 'w-7 bg-amber-400'
                        : idx < mission.beatIndex
                          ? 'w-3 bg-sky-400/70'
                          : 'w-2.5 bg-white/15'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="sadra-skip-to-launch-btn"
                  onClick={onSkipToLaunch}
                  className="px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/16 border border-white/12 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  رفتن به دکمه شلیک
                </button>
                <button
                  type="button"
                  data-testid="sadra-next-beat-btn"
                  onClick={onNextBeat}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  <span>ادامه</span>
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACT 5: Tactical Red Missile Launch Button Appears Right in Front of User's Chair! */}
      {mission.phase === 'launch_ready' && (
        <div
          dir="rtl"
          data-testid="sadra-launch-panel"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,520px)] rounded-2xl bg-[#14070b]/96 border-2 border-red-500/80 shadow-2xl p-4 sm:p-5 text-center space-y-3"
        >
          <div className="flex items-center justify-center gap-2 text-red-300 text-xs font-extrabold">
            <Crosshair className="w-4 h-4 text-red-400 animate-spin" aria-hidden="true" />
            <span>هدف قفل شد: سرور نمایشگاه جعلی (FAKE-EXPO-SERVER)</span>
          </div>

          <p className="text-xs sm:text-sm text-amber-100/90 font-semibold">
            کنسول شلیک روی میز جلوی صندلی شما فعال شد — برای از کار انداختن سایت جعلی، دکمه قرمز زیر (یا دکمه سه‌بعدی روی میز) را فشار دهید!
          </p>

          <button
            type="button"
            data-testid="sadra-launch-button"
            onClick={onLaunchMissile}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-l from-red-600 via-rose-500 to-orange-500 hover:from-red-500 hover:via-rose-400 hover:to-orange-400 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-xl border border-red-300/60 cursor-pointer transition-transform active:scale-[0.97]"
          >
            <Rocket className="w-5 h-5" aria-hidden="true" />
            <span>شلیک موشک پاک‌سازی به سمت سرور جعلی!</span>
          </button>
        </div>
      )}

      {/* ACT 6: Missile In Flight & Direct Hit on Fake Exhibition Target */}
      {mission.phase === 'launching' && (
        <div
          dir="rtl"
          data-testid="sadra-launching-banner"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,520px)] rounded-2xl bg-[#120a0d]/95 border border-amber-400/60 shadow-2xl p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-amber-300 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-red-400" aria-hidden="true" />
              <span>
                {mission.launchProgress >= 0.68
                  ? 'برخورد مستقیم! سرور نمایشگاه جعلی به‌طور کامل از کار افتاد!'
                  : 'موشک سایبری با سرعت ماخ ۴ در مسیر سرور نمایشگاه جعلی...'}
              </span>
            </span>
            <span className="font-mono text-sky-300" dir="ltr">
              {Math.round(mission.launchProgress * 100)}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-l from-amber-300 via-orange-500 to-red-500 transition-all duration-150"
              style={{ width: `${Math.min(100, Math.round(mission.launchProgress * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* ACT 7: Legend Trophy Ceremony Modal */}
      {mission.phase === 'victory' && (
        <div
          dir="rtl"
          data-testid="sadra-victory-modal"
          role="dialog"
          aria-modal="true"
          aria-label="کاپ دفاع از نمایشگاه علوم پزشکی شیراز"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(245, 158, 11, 0.24) 0%, rgba(7, 15, 34, 0.94) 55%, rgba(2, 6, 20, 0.98) 100%)',
          }}
        >
          <div className="w-full max-w-lg rounded-3xl bg-[#081226]/98 border-2 border-amber-400/70 px-6 py-7 sm:px-8 sm:py-8 text-center shadow-2xl space-y-5">
            <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 flex items-center justify-center shadow-xl border-2 border-amber-200">
              <Trophy className="w-11 h-11 text-slate-950" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 text-xs font-extrabold">
                پایان مخفی باز شد • درجه افتخاری: اسطوره نمایشگاه
              </span>
              <h2
                data-testid="sadra-trophy-title"
                className="text-xl sm:text-2xl font-black text-white leading-snug"
              >
                کاپ دفاع از نمایشگاه علوم پزشکی شیراز
              </h2>
              <p className="text-xs sm:text-sm text-sky-100/85 leading-relaxed">
                تبریک! سرور نمایشگاه جعلی که به نام مدرسه ما فعالیت می‌کرد با موفقیت کامل از کار افتاد و اعتبار نمایشگاه اصلی مجتمع آموزشی علوم پزشکی شیراز حفظ شد. شما اکنون یک{' '}
                <strong className="text-amber-300">اسطوره</strong> نامیده می‌شوید!
              </p>
            </div>

            <div className="rounded-xl bg-white/6 border border-white/12 px-3.5 py-2.5 text-[11px] text-slate-300 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sky-200 font-bold">
                <FolderOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>مسیر مدل‌های VRM کاراکترها:</span>
              </span>
              <code dir="ltr" className="text-amber-200 font-mono text-[10px]">
                public/vrm/
              </code>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                data-testid="sadra-finish-btn"
                onClick={onExitMission}
                className="py-3 px-4 rounded-xl bg-gradient-to-l from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-extrabold text-sm cursor-pointer shadow-lg"
              >
                دریافت کاپ و بازگشت به سالن
              </button>
              <button
                type="button"
                data-testid="sadra-replay-btn"
                onClick={onReplayMission}
                className="py-3 px-4 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>اجرای دوباره عملیات</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

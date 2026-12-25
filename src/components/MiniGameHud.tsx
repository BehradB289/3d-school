import React from 'react';
import { ChevronLeft, ChevronRight, Flame, LogOut, Target, Trophy } from 'lucide-react';
import { toPersianDigits } from '../school/iranTimeLighting';
import type { MiniGameSnapshot } from '../school/types';

interface MiniGameHudProps {
  snapshot: MiniGameSnapshot;
  onNudgeAim: (delta: number) => void;
  onShoot: () => void;
  onExit: () => void;
}

export const MiniGameHud: React.FC<MiniGameHudProps> = ({
  snapshot,
  onNudgeAim,
  onShoot,
  onExit,
}) => {
  if (snapshot.mode === 'none') return null;

  const isFootball = snapshot.mode === 'football';
  const title = isFootball ? 'فوتسال تک‌نفره حیاط پسرانه' : 'بسکتبال تک‌نفره حیاط پسرانه';
  const actionLabel = isFootball ? 'شوت به دروازه! (Space)' : 'پرتاب به سبد! (Space)';
  const powerPct = Math.round(snapshot.power * 100);
  const inSweetSpot = !isFootball && snapshot.power >= 0.54 && snapshot.power <= 0.72;

  return (
    <div dir="rtl" data-testid="minigame-hud" data-minigame-mode={snapshot.mode}>
      {/* Top Compact Scoreboard + Exit (Full-width inset on mobile, compact top-right on desktop) */}
      <div className="fixed top-3 inset-x-2.5 sm:inset-x-auto sm:right-4 z-40 flex items-center justify-between gap-2 rounded-2xl bg-[#091526]/95 border border-white/20 px-3 sm:px-4 py-2 sm:py-2.5 shadow-2xl">
        <div className="text-right min-w-0">
          <p className="text-[11px] sm:text-xs font-black text-white truncate">{title}</p>
          <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 mt-1 text-[10px] sm:text-[11px] font-extrabold">
            <span data-testid="minigame-score" className="text-emerald-300 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isFootball ? 'گل' : 'امتیاز'}: {toPersianDigits(String(snapshot.score))}
              </span>
            </span>
            <span data-testid="minigame-streak" className="text-amber-300 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>پیاپی: {toPersianDigits(String(snapshot.streak))}</span>
            </span>
            <span className="text-slate-300">
              شوت: {toPersianDigits(String(snapshot.attempts))}
            </span>
          </div>
        </div>

        <button
          type="button"
          data-testid="minigame-exit-btn"
          onClick={onExit}
          className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-100 text-[11px] sm:text-xs font-extrabold flex items-center gap-1 cursor-pointer transition-colors shrink-0"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>خروج</span>
        </button>
      </div>

      {/* Crisp Result Feedback Banner (when a shot lands) */}
      {snapshot.feedbackText && (
        <div
          data-testid="minigame-feedback"
          data-feedback-kind={snapshot.feedbackKind}
          className={`fixed top-[82px] sm:top-20 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] text-center rounded-xl px-3.5 py-2 text-xs sm:text-sm font-black shadow-xl border ${
            snapshot.feedbackKind === 'score'
              ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
              : snapshot.feedbackKind === 'saved' || snapshot.feedbackKind === 'rim'
                ? 'bg-amber-950/95 border-amber-400 text-amber-200'
                : snapshot.feedbackKind === 'miss'
                  ? 'bg-rose-950/95 border-rose-400 text-rose-200'
                  : 'bg-slate-950/92 border-sky-400/45 text-sky-100'
          }`}
        >
          {snapshot.feedbackText}
        </div>
      )}

      {/* Bottom-Center Compact Aim + Power + Shoot Bar */}
      <div className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[min(calc(100vw-20px),400px)] rounded-2xl bg-[#091526]/95 border border-white/20 p-3 sm:p-3.5 shadow-2xl space-y-2.5">
        {/* Power Meter */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-200">
            <span className="flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
              <span>قدرت پرتاب</span>
            </span>
            <span className={inSweetSpot ? 'text-emerald-300 font-black' : 'text-amber-300'}>
              {toPersianDigits(String(powerPct))}٪ {inSweetSpot ? '(نقطه طلایی!)' : ''}
            </span>
          </div>
          <div
            dir="ltr"
            data-testid="minigame-power-track"
            className="relative h-3 w-full rounded-full bg-slate-800 overflow-hidden border border-white/15"
          >
            {!isFootball && (
              <div
                data-testid="minigame-sweet-spot"
                className="absolute inset-y-0 bg-emerald-400/35 border-x border-emerald-300/70"
                style={{ left: '54%', width: '18%' }}
              />
            )}
            <div
              data-testid="minigame-power-fill"
              className={`h-full rounded-full transition-[width] duration-75 ${
                inSweetSpot
                  ? 'bg-emerald-400'
                  : isFootball
                    ? 'bg-gradient-to-r from-sky-400 to-emerald-400'
                    : 'bg-gradient-to-r from-amber-400 to-orange-500'
              }`}
              style={{ width: `${powerPct}%` }}
            />
          </div>
        </div>

        {/* Aim Left/Right + Primary Shoot Button */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="minigame-aim-right-btn"
            aria-label="نشانه به راست"
            disabled={snapshot.phase !== 'aiming'}
            onClick={() => onNudgeAim(0.18)}
            className="px-2.5 sm:px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-45 text-white text-[11px] sm:text-xs font-bold flex items-center gap-0.5 sm:gap-1 cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>راست</span>
          </button>

          <button
            type="button"
            data-testid="minigame-shoot-btn"
            disabled={snapshot.phase !== 'aiming'}
            onClick={onShoot}
            className={`flex-1 py-2.5 px-2.5 sm:px-4 rounded-xl text-slate-950 text-[11px] sm:text-sm font-black shadow-lg cursor-pointer transition-colors disabled:opacity-50 truncate ${
              isFootball
                ? 'bg-emerald-400 hover:bg-emerald-300'
                : 'bg-amber-400 hover:bg-amber-300'
            }`}
          >
            {actionLabel}
          </button>

          <button
            type="button"
            data-testid="minigame-aim-left-btn"
            aria-label="نشانه به چپ"
            disabled={snapshot.phase !== 'aiming'}
            onClick={() => onNudgeAim(-0.18)}
            className="px-2.5 sm:px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-45 text-white text-[11px] sm:text-xs font-bold flex items-center gap-0.5 sm:gap-1 cursor-pointer shrink-0"
          >
            <span>چپ</span>
            <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

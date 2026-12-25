import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, Box, ExternalLink, Sparkles, Trophy } from 'lucide-react';
import { VETREN_3D_WORLD_URL } from '../school/exhibitionProjects';
import { toPersianDigits } from '../school/iranTimeLighting';
import type { PortalSequencePhase, SeatPoint } from '../school/types';

interface PortalTransitionOverlayProps {
  seatedSeat: SeatPoint | null;
  portalPhase: PortalSequencePhase;
  sadraMissionActive: boolean;
  currentPoints: number;
  onStandUp: () => void;
}

const STAR_ANGLES = Array.from({ length: 20 }, (_, i) => `${i * 18}deg`);
const PORTAL_COUNTDOWN_SECONDS = 6;

export const PortalTransitionOverlay: React.FC<PortalTransitionOverlayProps> = ({
  seatedSeat,
  portalPhase,
  sadraMissionActive,
  currentPoints,
  onStandUp,
}) => {
  const [countdown, setCountdown] = useState(PORTAL_COUNTDOWN_SECONDS);
  const [launched, setLaunched] = useState(false);
  const autoLinkRef = useRef<HTMLAnchorElement | null>(null);
  const autoTriggeredRef = useRef(false);

  useEffect(() => {
    if (!seatedSeat || (portalPhase !== 'welcome' && portalPhase !== 'ready')) {
      setCountdown(PORTAL_COUNTDOWN_SECONDS);
      setLaunched(false);
      autoTriggeredRef.current = false;
      return;
    }

    setCountdown(PORTAL_COUNTDOWN_SECONDS);
    setLaunched(false);
    autoTriggeredRef.current = false;

    const timers: number[] = [];
    for (let s = 1; s < PORTAL_COUNTDOWN_SECONDS; s++) {
      timers.push(window.setTimeout(() => setCountdown(PORTAL_COUNTDOWN_SECONDS - s), s * 1000));
    }
    timers.push(
      window.setTimeout(() => {
        setCountdown(0);
        setLaunched(true);
        if (!autoTriggeredRef.current) {
          autoTriggeredRef.current = true;
          // Native anchor click respects iframe security (never uses window.open)
          autoLinkRef.current?.click();
        }
      }, PORTAL_COUNTDOWN_SECONDS * 1000)
    );

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [seatedSeat, portalPhase]);

  if (!seatedSeat || sadraMissionActive) return null;

  // Normal campus chairs & benches (Basement, Lobby, Courtyards): clean stand-up HUD bar, NO portal!
  if (portalPhase === 'idle') {
    return (
      <div
        dir="rtl"
        data-testid="seated-normal-banner"
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 bg-slate-950/92 border border-slate-400/35 rounded-2xl px-4 py-2.5 shadow-2xl max-w-[92vw]"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
        <span className="text-xs sm:text-sm font-bold text-slate-100 leading-snug">
          نشسته روی {seatedSeat.label ?? 'صندلی'}
        </span>
        <button
          type="button"
          data-testid="stand-up-button"
          onClick={onStandUp}
          className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          بلند شدن (Space)
        </button>
      </div>
    );
  }

  const isInTheaterAct = portalPhase === 'opening' || portalPhase === 'suction';

  return (
    <>
      {/* Hidden native anchor for clean new-tab redirect after welcome countdown */}
      <a
        ref={autoLinkRef}
        href={VETREN_3D_WORLD_URL}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
      >
        ورود به نمایشگاه مجازی مدرسه با دستیارهای 3D و AI
      </a>

      {/* Act 1 & Act 2: Keep center viewport 100% OPEN so user watches the 3D Stage Portal open & suck them in! */}
      {isInTheaterAct && (
        <>
          {/* Dramatic edge vignette intensifying during Act 2 gravitational suction */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-500"
            style={{
              opacity: portalPhase === 'suction' ? 0.92 : 0.32,
              background:
                portalPhase === 'suction'
                  ? 'radial-gradient(circle at 50% 50%, rgba(56,189,248,0) 34%, rgba(56,189,248,0.28) 72%, rgba(124,58,237,0.68) 100%)'
                  : 'radial-gradient(circle at 50% 50%, rgba(14,165,233,0) 56%, rgba(8,20,48,0.58) 100%)',
            }}
          />

          <div
            dir="rtl"
            data-testid="portal-stage-banner"
            data-portal-phase={portalPhase}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 bg-[#071229]/92 border border-sky-400/50 rounded-2xl px-4 py-2.5 shadow-2xl max-w-[92vw]"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 animate-ping ${
                portalPhase === 'suction' ? 'bg-violet-300' : 'bg-cyan-300'
              }`}
            />
            <span className="text-xs sm:text-sm font-bold text-sky-100 leading-snug">
              {portalPhase === 'opening'
                ? `ردیف ${toPersianDigits(String(seatedSeat.row + 1))}، صندلی ${toPersianDigits(String(seatedSeat.col + 1))} — دروازه دنیای دیگر روی صحنه در حال گشوده شدن است...`
                : 'جاذبه دروازه فعال شد! در حال ورود به دنیای نمایشگاه مجازی...'}
            </span>
            <button
              type="button"
              data-testid="stand-up-button"
              onClick={onStandUp}
              className="px-3 py-1 rounded-lg bg-white/12 hover:bg-white/22 text-white font-bold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              لغو
            </button>
          </div>
        </>
      )}

      {/* Act 3: Radiant Portal Entry Flash + Cosmic Welcome Screen + 3s Countdown -> https://behradb289.github.io/3d-v */}
      {(portalPhase === 'welcome' || portalPhase === 'ready') && (
        <div
          dir="rtl"
          data-testid="portal-transition-overlay"
          data-portal-phase={launched ? 'ready' : 'welcome'}
          role="dialog"
          aria-modal="true"
          aria-label="خوش‌آمدگویی نمایشگاه مجازی مدرسه با دستیارهای 3D و AI"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden p-4"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(28, 86, 184, 0.96) 0%, rgba(13, 24, 62, 0.98) 46%, rgba(4, 8, 22, 0.995) 100%)',
          }}
        >
          {/* Radiant White-Cyan Portal Entry Flash */}
          <div
            aria-hidden="true"
            className="portal-flash-in pointer-events-none absolute inset-0 z-20 bg-gradient-to-b from-cyan-100 via-white to-sky-200"
          />

          {/* Starlight Warp Streaks */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {STAR_ANGLES.map((angle, idx) => (
              <span
                key={angle}
                className="portal-star absolute left-1/2 top-1/2 h-[2px] w-20 rounded-full"
                style={
                  {
                    '--star-angle': angle,
                    animationDelay: `${(idx % 6) * 0.19}s`,
                    background:
                      idx % 2 === 0
                        ? 'linear-gradient(90deg, rgba(56,189,248,0), rgba(186,230,253,0.96))'
                        : 'linear-gradient(90deg, rgba(167,139,250,0), rgba(233,213,255,0.94))',
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {/* Concentric Expanding Dimensional Portal Rings */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            {[0, 0.45, 0.9, 1.35].map((delay, idx) => (
              <div
                key={delay}
                className="portal-ring absolute w-60 h-60 sm:w-80 sm:h-80 rounded-full border-2"
                style={{
                  animationDelay: `${delay}s`,
                  borderColor:
                    idx % 2 === 0 ? 'rgba(56, 189, 248, 0.75)' : 'rgba(192, 132, 252, 0.65)',
                  boxShadow:
                    idx % 2 === 0
                      ? '0 0 36px rgba(56, 189, 248, 0.46), inset 0 0 24px rgba(56, 189, 248, 0.25)'
                      : '0 0 32px rgba(168, 85, 247, 0.4)',
                }}
              />
            ))}
            <div
              className="portal-core-spin w-44 h-44 sm:w-56 sm:h-56 rounded-full opacity-45"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(56,189,248,0.88), rgba(129,140,248,0.7), rgba(244,114,182,0.52), rgba(56,189,248,0.88))',
                boxShadow: '0 0 80px rgba(56, 189, 248, 0.58)',
              }}
            />
          </div>

          {/* Story Finale Welcome Card */}
          <div className="portal-card-in relative z-10 w-full max-w-lg rounded-3xl bg-[#071126]/95 border border-sky-300/45 px-6 py-7 sm:px-8 sm:py-8 text-center shadow-2xl space-y-5">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-400/15 border border-cyan-300/40 text-cyan-200 text-xs font-bold">
                <Box className="w-3.5 h-3.5" aria-hidden="true" />
                <span>دستیار 3D</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-violet-400/15 border border-violet-300/40 text-violet-200 text-xs font-bold">
                <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                <span>دستیار هوشمند AI</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-300/35 text-amber-200 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>دروازه سالن ابن سینا</span>
              </span>
            </div>

            <div className="space-y-2.5">
              <h2
                data-testid="portal-welcome-heading"
                className="text-xl sm:text-2xl font-extrabold text-white leading-snug"
              >
                به نمایشگاه مجازی مدرسه با دستیارهای 3D و AI خوش آمدید
              </h2>
              <p className="text-xs sm:text-sm text-sky-100/85 leading-relaxed">
                {launched
                  ? 'دروازه با موفقیت گشوده شد! اگر صفحه نمایشگاه به‌صورت خودکار باز نشد، روی دکمه زیر کلیک کنید.'
                  : `در حال انتقال خودکار به دنیای سه‌بعدی نمایشگاه تا ${toPersianDigits(String(countdown))} ثانیه دیگر...`}
              </p>
            </div>

            {/* Smooth Countdown Bar */}
            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-cyan-300 via-sky-400 to-violet-400 transition-all duration-700 ease-out"
                  style={{
                    width: `${launched ? 100 : ((PORTAL_COUNTDOWN_SECONDS - countdown) / PORTAL_COUNTDOWN_SECONDS) * 86 + 14}%`,
                  }}
                />
              </div>
              <p dir="ltr" className="text-[11px] font-mono text-sky-300/85">
                behradb289.github.io/3d-v
              </p>
            </div>

            {/* Secret 100-Point Easter-Egg Invitation Box */}
            <div
              data-testid="portal-easter-egg-hint"
              className="rounded-2xl bg-amber-400/12 border border-amber-300/45 px-4 py-3 text-right space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-amber-200">
                <span className="flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>پایان مخفی نمایشگاه (ایستر اگ)</span>
                </span>
                <span className="text-[11px] font-bold text-amber-100/90">
                  امتیاز شما: {toPersianDigits(String(currentPoints))} از ۱۰۰
                </span>
              </div>
              <p className="text-xs text-amber-50/90 leading-relaxed font-semibold">
                اگر نمی‌خواهید وارد دنیای دیگر شوید، می‌توانید در مدرسه بمانید، ۱۰۰ امتیاز جمع کنید و پایان مخفی (ایستر اگ) نمایشگاه را بگیرید!
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <a
                href={VETREN_3D_WORLD_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="enter-3d-world-link"
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-l from-cyan-300 via-sky-400 to-violet-400 hover:from-cyan-200 hover:via-sky-300 hover:to-violet-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl transition-transform active:scale-[0.98]"
              >
                <span>ورود به نمایشگاه مجازی (3D و AI)</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                data-testid="stand-up-button"
                onClick={onStandUp}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-400/16 hover:bg-amber-400/26 border border-amber-300/45 text-amber-100 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>می‌مانم در مدرسه برای جمع‌آوری ۱۰۰ امتیاز (ایستر اگ)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

import { useCallback, useEffect, useRef, useState } from 'react';
import { PortalTransitionOverlay } from './components/PortalTransitionOverlay';
import { ProjectModal } from './components/ProjectModal';
import { SchoolHud } from './components/SchoolHud';
import { getTehranTimeInfo, type TehranTimeInfo } from './school/iranTimeLighting';
import { SchoolSceneController, type ActiveZone } from './school/SchoolSceneController';
import type {
  CameraMode,
  ExhibitionProject,
  LightingMode,
  PortalSequencePhase,
  QualityMode,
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

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SchoolSceneController | null>(null);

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
  const [storyGuideVisible, setStoryGuideVisible] = useState(true);
  const [storyChapterIndex, setStoryChapterIndex] = useState(0);
  const [activeView, setActiveView] = useState<ViewpointId>('center');
  const [activeZone, setActiveZone] = useState<ActiveZone>('outside');
  const [seatedSeat, setSeatedSeat] = useState<SeatPoint | null>(null);
  const [portalPhase, setPortalPhase] = useState<PortalSequencePhase>('idle');
  const [selectedProject, setSelectedProject] = useState<ExhibitionProject | null>(null);
  const [hoveredProject, setHoveredProject] = useState<ExhibitionProject | null>(null);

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
      },
      onProjectHover: (project) => setHoveredProject(project),
      onStoryChapterChange: (index) => setStoryChapterIndex(index),
      onIranTimeUpdate: (info) => setIranTime(info),
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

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

  const handleSelectStoryChapter = useCallback((index: number) => {
    setStoryChapterIndex(index);
    controllerRef.current?.setStoryChapter(index);
  }, []);

  const handleJumpStoryChapter = useCallback((index: number) => {
    setCameraMode('walk');
    setStoryChapterIndex(index);
    controllerRef.current?.jumpToStoryChapter(index);
  }, []);

  const handleSelectView = useCallback((id: ViewpointId) => {
    setCameraMode('walk');
    setActiveView(id);
    controllerRef.current?.jumpToView(id);
  }, []);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    controllerRef.current?.setJoystick(x, y);
  }, []);

  const handleStandUp = useCallback(() => {
    controllerRef.current?.standUp();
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

      {/* Minimal Top Settings HUD + Guided Storyline Card + Mobile Virtual Joystick */}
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
          hoveredProject={selectedProject ? null : hoveredProject}
          onChangeMode={handleChangeMode}
          onChangeLight={handleChangeLight}
          onChangeQuality={handleChangeQuality}
          onToggleShadows={handleToggleShadows}
          onToggleJoystick={handleToggleJoystick}
          onToggleStoryGuide={handleToggleStoryGuide}
          onSelectStoryChapter={handleSelectStoryChapter}
          onJumpStoryChapter={handleJumpStoryChapter}
          onSelectView={handleSelectView}
          onJoystickMove={handleJoystickMove}
        />
      )}

      {/* Interactive Student Project Detail Modal with 1-Click 2D Exhibition Link */}
      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />

      {/* 3-Act Avicenna Stage Portal Vortex & 3D/AI Exhibition Welcome Overlay */}
      <PortalTransitionOverlay
        seatedSeat={seatedSeat}
        portalPhase={portalPhase}
        onStandUp={handleStandUp}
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

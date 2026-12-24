import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';

interface MobileJoystickProps {
  onMove: (x: number, y: number) => void;
}

const MAX_RADIUS = 38;

export const MobileJoystick: React.FC<MobileJoystickProps> = ({ onMove }) => {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromClient = (clientX: number, clientY: number) => {
    const zone = zoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / MAX_RADIUS, -dy / MAX_RADIUS);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      data-testid="mobile-joystick"
      className="fixed bottom-6 left-5 z-20 select-none touch-none"
    >
      <div
        ref={zoneRef}
        role="slider"
        aria-label="جوی‌استیک حرکت"
        aria-valuetext={`${Math.round((knob.x / MAX_RADIUS) * 100)}, ${Math.round((-knob.y / MAX_RADIUS) * 100)}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerRelease}
        onPointerCancel={handlePointerRelease}
        className={`relative w-32 h-32 rounded-full border-2 flex items-center justify-center touch-none cursor-pointer transition-colors ${
          active
            ? 'bg-slate-950/75 border-sky-400/75 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
            : 'bg-slate-950/55 border-white/25 shadow-xl'
        }`}
      >
        {/* Subtle inner guide ring */}
        <div className="pointer-events-none absolute inset-3 rounded-full border border-white/10" />

        {/* Subtle directional arrows */}
        <ChevronUp
          className="pointer-events-none absolute top-2 w-3.5 h-3.5 text-white/45"
          aria-hidden="true"
        />
        <ChevronDown
          className="pointer-events-none absolute bottom-2 w-3.5 h-3.5 text-white/45"
          aria-hidden="true"
        />
        <ChevronLeft
          className="pointer-events-none absolute left-2 w-3.5 h-3.5 text-white/45"
          aria-hidden="true"
        />
        <ChevronRight
          className="pointer-events-none absolute right-2 w-3.5 h-3.5 text-white/45"
          aria-hidden="true"
        />

        {/* Tactile analog thumbstick knob */}
        <div
          className={`pointer-events-none w-12 h-12 rounded-full border-2 shadow-lg transition-transform duration-75 ${
            active
              ? 'bg-sky-400 border-white shadow-sky-400/40'
              : 'bg-slate-100/95 border-slate-300'
          }`}
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        />
      </div>
    </div>
  );
};

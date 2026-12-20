import React, { useEffect, useRef, useState } from 'react';
import { Fingerprint, LockOpen } from 'lucide-react';
import type { ThemeSpec } from '../lib/themes';

interface HoldEnvelopeButtonProps {
  theme: ThemeSpec;
  onComplete: () => void;
  holdDurationMs?: number;
}

export const HoldEnvelopeButton: React.FC<HoldEnvelopeButtonProps> = ({
  theme,
  onComplete,
  holdDurationMs = 1100,
}) => {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const completedRef = useRef(false);

  const stopHolding = () => {
    setHolding(false);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (!completedRef.current) {
      setProgress(0);
    }
  };

  const startHolding = () => {
    if (completedRef.current) return;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / holdDurationMs);
      setProgress(pct);

      if (pct >= 1) {
        completedRef.current = true;
        setHolding(false);
        rafRef.current = null;
        onComplete();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center gap-3 no-select">
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          startHolding();
        }}
        onPointerUp={stopHolding}
        onPointerLeave={stopHolding}
        onPointerCancel={stopHolding}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            startHolding();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            stopHolding();
          }
        }}
        aria-label="Mantén presionado para abrir tu sobre secreto"
        className="relative w-28 h-28 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95 focus:outline-none focus:ring-4 focus:ring-[#D49A3A]/40"
        style={{
          backgroundColor: theme.waxBg,
          transform: holding ? 'scale(0.95)' : 'scale(1)',
        }}
      >
        {/* Outer SVG Progress Ring */}
        <svg
          className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] -rotate-90 pointer-events-none"
          viewBox="0 0 100 100"
        >
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="5"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={theme.gold}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>

        <div className="wax-seal w-24 h-24 rounded-full flex flex-col items-center justify-center text-[#FAF6F0] border-2 border-white/25">
          {progress > 0.75 ? (
            <LockOpen className="w-8 h-8 animate-bounce" />
          ) : (
            <Fingerprint className={`w-9 h-9 ${holding ? 'scale-110' : ''} transition-transform`} />
          )}
          <span className="text-[10px] font-bold uppercase tracking-wider mt-1">
            {holding ? `${Math.round(progress * 100)}%` : 'Mantén'}
          </span>
        </div>
      </button>

      <p className="text-xs font-semibold text-white/85 text-center">
        {holding
          ? 'Rompiendo el sello de lacre...'
          : 'Mantén presionado el sello 1 segundo para revelar'}
      </p>
    </div>
  );
};

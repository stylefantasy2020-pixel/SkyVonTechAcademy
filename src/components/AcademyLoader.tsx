import { useEffect, useState } from 'react';
import { SKYVON_LOGO } from '../lib/seed-data';

const CODE_LINES = [
  '<Code · Robotics · Innovation />',
  'import { Future } from "skyvon"',
  'const learn = (you) => you.build()',
];

export function AcademyLoader() {
  const [lineIndex, setLineIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLineIndex((prev) => (prev + 1) % CODE_LINES.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading SkyVon Tech Academy"
      className="fixed inset-0 z-50 overflow-hidden bg-[#f6f9fc] dark:bg-[#060f1d] text-[#0b1f3a] dark:text-white flex items-center justify-center px-6 transition-colors duration-200"
    >
      {/* Animated subtle engineering blueprint grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-12 opacity-45 dark:opacity-35 skyvon-tech-grid animate-grid-drift"
      />

      {/* Ambient cyan radial halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-[#00d4ff]/20 dark:bg-[#00d4ff]/18 blur-3xl animate-glow-pulse"
      />

      {/* Precision framed centerpiece */}
      <div className="relative flex flex-col items-center text-center max-w-sm w-full py-10 px-8">
        {/* Corner tech brackets */}
        <span aria-hidden="true" className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#0b1f3a]/30 dark:border-[#00d4ff]/50 rounded-tl-sm" />
        <span aria-hidden="true" className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#0b1f3a]/30 dark:border-[#00d4ff]/50 rounded-tr-sm" />
        <span aria-hidden="true" className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#0b1f3a]/30 dark:border-[#00d4ff]/50 rounded-bl-sm" />
        <span aria-hidden="true" className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#0b1f3a]/30 dark:border-[#00d4ff]/50 rounded-br-sm" />

        {/* Dual counter-rotating orbital emblem */}
        <div className="relative w-32 h-32 flex items-center justify-center mb-7">
          {/* Outer dashed orbit ring */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-dashed border-[#0b1f3a]/25 dark:border-[#00d4ff]/35 animate-orbit-reverse"
          />

          {/* Fast cyan precision arc */}
          <svg
            aria-hidden="true"
            viewBox="0 0 128 128"
            className="absolute inset-0 w-full h-full animate-orbit-fast"
          >
            <circle
              cx="64"
              cy="64"
              r="54"
              fill="none"
              stroke="#00d4ff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="88 260"
            />
            <circle cx="64" cy="10" r="3.5" fill="#00d4ff" />
          </svg>

          {/* Secondary navy arc */}
          <svg
            aria-hidden="true"
            viewBox="0 0 128 128"
            className="absolute inset-0 w-full h-full animate-orbit-reverse"
          >
            <circle
              cx="64"
              cy="64"
              r="45"
              fill="none"
              className="stroke-[#0b1f3a]/35 dark:stroke-slate-400/35"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeDasharray="46 240"
            />
          </svg>

          {/* Floating center logo badge */}
          <div className="relative w-18 h-18 rounded-2xl bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-[#00d4ff]/30 shadow-lg shadow-[#0b1f3a]/10 dark:shadow-[#00d4ff]/10 flex items-center justify-center animate-float-slow">
            <img
              src={SKYVON_LOGO}
              alt="SkyVon Tech Academy"
              className="w-11 h-11 object-contain"
            />
          </div>
        </div>

        {/* Brand wordmark */}
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[0.2em] text-[#0b1f3a] dark:text-white animate-rise">
          SKYVON
        </h1>
        <p className="text-[11px] font-semibold tracking-[0.34em] text-sky-700 dark:text-[#00d4ff] uppercase mt-1.5 animate-rise-delay-1">
          Tech Academy
        </p>

        {/* Monospace coding line */}
        <div className="mt-6 h-5 flex items-center justify-center font-mono text-xs text-slate-600 dark:text-slate-300 animate-rise-delay-2">
          <span className="text-sky-600 dark:text-[#00d4ff] mr-1.5 font-bold">&gt;</span>
          <span key={lineIndex} className="animate-fade-in">
            {CODE_LINES[lineIndex]}
          </span>
          <span
            aria-hidden="true"
            className="ml-1 inline-block w-1.5 h-3.5 bg-[#00d4ff] animate-cursor-blink"
          />
        </div>

        {/* Sleek sliding progress bar */}
        <div className="mt-4 w-56 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden relative">
          <div className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-[#0b1f3a] via-[#00d4ff] to-[#0b1f3a] dark:from-[#00d4ff]/30 dark:via-[#00d4ff] dark:to-[#00d4ff]/30 animate-progress-slide" />
        </div>
      </div>
    </div>
  );
}

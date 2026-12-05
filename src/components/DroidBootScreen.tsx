import { useEffect, useState } from 'react';
import { gameAudio } from '../game/audio';

interface DroidBootScreenProps {
  onComplete: () => void;
}

export function DroidBootScreen({ onComplete }: DroidBootScreenProps) {
  const [phase, setPhase] = useState<'power' | 'eye' | 'honeycomb' | 'fade'>('power');
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    let t1 = 0;
    let t2 = 0;
    let t3 = 0;
    let t4 = 0;
    const raf = requestAnimationFrame(() => {
      t1 = window.setTimeout(() => {
        setPhase('eye');
        setProgress(52);
      }, 650);
      t2 = window.setTimeout(() => {
        setPhase('honeycomb');
        setProgress(88);
      }, 2300);
      t3 = window.setTimeout(() => {
        setPhase('fade');
        setProgress(100);
      }, 4200);
      t4 = window.setTimeout(() => {
        onComplete();
      }, 4600);
    });

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onComplete]);

  const handleInteraction = () => {
    gameAudio.playDroidBoot();
  };

  return (
    <div
      data-testid="droid-boot-screen"
      onClick={handleInteraction}
      className={`fixed inset-0 z-50 bg-[#020305] text-white flex flex-col items-center justify-center overflow-hidden transition-opacity duration-300 ${
        phase === 'fade' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle CRT scanline overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 3px)',
        }}
      />

      {/* Ambient Crimson / Honeycomb Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[520px] h-[520px] rounded-full transition-all duration-700"
        style={{
          background:
            phase === 'honeycomb'
              ? 'radial-gradient(circle, rgba(51,181,229,0.22) 0%, rgba(220,38,38,0.16) 42%, transparent 72%)'
              : 'radial-gradient(circle, rgba(239,68,68,0.28) 0%, rgba(127,29,29,0.12) 45%, transparent 72%)',
        }}
      />

      {/* Iconic DROID Wordmark */}
      <div className="relative z-10 flex flex-col items-center">
        <div
          className={`font-display tracking-[0.38em] text-2xl sm:text-3xl font-extrabold text-slate-200 transition-all duration-500 ${
            phase === 'power' ? 'opacity-30 scale-95' : 'opacity-100 scale-100'
          }`}
          style={{
            textShadow: '0 0 18px rgba(239, 68, 68, 0.75)',
          }}
        >
          DROID
        </div>

        {/* Mechanical Droid Red Eye + Android 3.0 Honeycomb Aperture */}
        <div className="relative my-7 w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
          {/* Outer mechanical segmented ring */}
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 w-full h-full animate-[spin_6s_linear_infinite]"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="rgba(239,68,68,0.45)"
              strokeWidth="3"
              strokeDasharray="24 12 8 12"
            />
            <circle
              cx="100"
              cy="100"
              r="76"
              fill="none"
              stroke="rgba(248,113,113,0.75)"
              strokeWidth="4"
              strokeDasharray="46 18 14 18"
            />
          </svg>

          {/* Counter-rotating inner aperture ring */}
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 w-full h-full animate-[spin_3.8s_linear_infinite_reverse]"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r="60"
              fill="none"
              stroke={phase === 'honeycomb' ? 'rgba(51,181,229,0.85)' : 'rgba(220,38,38,0.85)'}
              strokeWidth="5"
              strokeDasharray="34 22"
            />
          </svg>

          {/* Glowing Crimson Droid Eye Core */}
          <div
            className={`relative rounded-full flex items-center justify-center transition-all duration-500 ${
              phase === 'power' ? 'w-10 h-10 scale-75' : 'w-24 h-24 sm:w-28 sm:h-28 scale-100'
            }`}
            style={{
              background:
                'radial-gradient(circle at 42% 38%, #fecaca 0%, #ef4444 38%, #991b1b 75%, #2b0606 100%)',
              boxShadow:
                '0 0 36px 8px rgba(239, 68, 68, 0.72), inset 0 0 18px rgba(255, 255, 255, 0.5)',
            }}
          >
            {/* Dark iris slit + highlight */}
            <div className="w-8 h-8 rounded-full bg-black/75 border border-red-300/60 flex items-center justify-center shadow-inner">
              <div className="w-2.5 h-2.5 rounded-full bg-red-300 shadow-[0_0_10px_#fff]" />
            </div>
          </div>
        </div>

        {/* Android 3.0 Honeycomb Boot Subtitle & Progress Bar */}
        <div className="flex flex-col items-center gap-2.5">
          <div className="font-mono-tabular text-xs sm:text-sm tracking-[0.24em] uppercase text-sky-400 font-semibold">
            {phase === 'honeycomb' ? 'ANDROID 3.0 HONEYCOMB' : 'INITIALIZING SYSTEM'}
          </div>
          <div className="w-56 sm:w-64 h-1.5 rounded-full bg-slate-800/90 overflow-hidden border border-slate-700/70">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${progress}%`,
                background:
                  phase === 'honeycomb'
                    ? 'linear-gradient(90deg, #ef4444, #33b5e5)'
                    : 'linear-gradient(90deg, #991b1b, #ef4444)',
              }}
            />
          </div>
          <div className="text-[11px] font-mono-tabular text-slate-500 tracking-wider">
            CHALOAPPS · CHICKEN GUN 0.4.0
          </div>
        </div>
      </div>

      {/* Skip Boot Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          gameAudio.playClick();
          onComplete();
        }}
        className="absolute bottom-6 right-6 z-20 px-4 py-2 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-sky-400 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
      >
        Skip Boot &rarr;
      </button>
    </div>
  );
}

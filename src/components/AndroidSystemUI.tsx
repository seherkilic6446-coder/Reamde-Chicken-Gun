import { useEffect, useState } from 'react';
import { Wifi, WifiOff, BatteryCharging, SlidersHorizontal } from 'lucide-react';
import type { AppScreen, WifiState } from '../game/types';

interface AndroidSystemUIProps {
  screen: AppScreen;
  wifi: WifiState;
  onBack: () => void;
  onOpenAndroidSettings: () => void;
  onDisabledNavAttempt: (label: string) => void;
}

export function AndroidSystemUI({
  screen,
  wifi,
  onBack,
  onOpenAndroidSettings,
  onDisabledNavAttempt,
}: AndroidSystemUIProps) {
  const [timeStr, setTimeStr] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeStr(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const canGoBack = screen !== 'title';

  return (
    <footer
      aria-label="Android 3.0 Honeycomb System Bar"
      className="fixed bottom-0 inset-x-0 z-50 h-11 bg-[#05070a] border-t border-slate-800/90 px-3 sm:px-5 flex items-center justify-between text-slate-300 select-none"
    >
      {/* Left: Android 3.0 Honeycomb Soft Keys (< Back, O Go Home [Not Working], [] Recent Apps [Not Working]) */}
      <nav aria-label="Android Navigation" className="flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          title={canGoBack ? 'Back' : 'Back (At Main Menu)'}
          className={`h-9 px-3 rounded flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
            canGoBack
              ? 'text-sky-400 hover:bg-slate-800/80 active:bg-sky-500/20'
              : 'text-slate-400 hover:bg-slate-900'
          }`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M15 5L8 12L15 19"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => onDisabledNavAttempt('Go Home (Not Working)')}
          aria-label="Go Home (Not Working)"
          title="Go Home (Not Working in Android 3.0 Honeycomb)"
          className="h-9 px-3 rounded flex items-center justify-center text-slate-600 hover:text-slate-500 cursor-not-allowed focus-visible:outline-2 focus-visible:outline-slate-600"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="2.2" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => onDisabledNavAttempt('Recent Apps (Not Working)')}
          aria-label="Recent Apps (Not Working)"
          title="Recent Apps (Not Working in Android 3.0 Honeycomb)"
          className="h-9 px-3 rounded flex items-center justify-center text-slate-600 hover:text-slate-500 cursor-not-allowed focus-visible:outline-2 focus-visible:outline-slate-600"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="7" width="12" height="12" rx="1.5" stroke="currentColor" strokeWidth="2" />
            <path d="M8 4H18.5C19.3 4 20 4.7 20 5.5V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </nav>

      {/* Center subtle OS marker */}
      <span className="hidden md:inline text-[11px] font-medium tracking-wide text-slate-500 whitespace-nowrap">
        Android 3.0 Honeycomb · 2026
      </span>

      {/* Right: Android Settings / Wi-Fi Status, Battery, Time */}
      <div className="flex items-center gap-2 sm:gap-3.5 text-xs font-medium">
        <button
          type="button"
          onClick={onOpenAndroidSettings}
          aria-label="Android 3 Settings"
          title="Open Android 3.0 Settings (Wi-Fi)"
          className={`h-8 px-2.5 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
            screen === 'android-settings'
              ? 'bg-sky-500/25 text-sky-300 border border-sky-400/50'
              : wifi.connected
              ? 'text-sky-300 hover:bg-slate-800/80'
              : 'text-rose-400 hover:bg-slate-800/80'
          }`}
        >
          {wifi.connected ? (
            <Wifi className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span className="hidden sm:inline whitespace-nowrap">
            {wifi.connected ? wifi.ssid : 'No Wi-Fi'}
          </span>
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
        </button>

        <div
          className="flex items-center gap-1.5 text-sky-400"
          title="Battery 84%"
          aria-label="Battery 84%"
        >
          <BatteryCharging className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="font-mono-tabular whitespace-nowrap">84%</span>
        </div>

        <time
          className="font-mono-tabular text-sm font-semibold text-sky-300 whitespace-nowrap"
          aria-label={`System Time ${timeStr}`}
        >
          {timeStr}
        </time>
      </div>
    </footer>
  );
}

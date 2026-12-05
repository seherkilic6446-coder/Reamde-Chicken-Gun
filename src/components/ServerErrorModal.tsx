import { WifiOff, RefreshCw, Play, ArrowLeft, Settings } from 'lucide-react';

interface ServerErrorModalProps {
  connecting: boolean;
  onRetry: () => void;
  onPlayOffline: () => void;
  onOpenAndroidSettings: () => void;
  onBack: () => void;
}

export function ServerErrorModal({
  connecting,
  onRetry,
  onPlayOffline,
  onOpenAndroidSettings,
  onBack,
}: ServerErrorModalProps) {
  return (
    <div className="fixed inset-0 bottom-11 z-30 flex items-center justify-center p-4 bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="server-dialog-title"
        className="w-full max-w-md rounded-2xl bg-[#0e141b] border border-slate-700 p-6 shadow-2xl text-slate-100"
      >
        {connecting ? (
          <div className="py-6 flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-full border-4 border-sky-500/30 border-t-sky-400 animate-spin" />
            <div>
              <h2 id="server-dialog-title" className="font-display text-xl font-bold text-white">
                Connecting to Server...
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Reaching ChaloApps Multiplayer Master Server (0.4.0)
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                <WifiOff className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 id="server-dialog-title" className="font-display text-xl font-bold text-white">
                  Connection Error
                </h2>
                <p className="text-xs font-mono-tabular text-rose-300 mt-0.5">
                  ERR_NO_INTERNET · Android 3.0 Honeycomb (2026)
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Failed to load servers because Wi-Fi is not connected. Open Android 3.0 Settings to
              connect Wi-Fi and play with Bot Players, or play Offline Single-Player.
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onBack}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                onClick={onOpenAndroidSettings}
                className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-sm font-bold text-slate-950 flex items-center gap-1.5 cursor-pointer"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
                Connect Wi-Fi
              </button>
              <button
                type="button"
                onClick={onRetry}
                className="px-3.5 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Retry
              </button>
              <button
                type="button"
                onClick={onPlayOffline}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-sm font-bold text-slate-950 flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" aria-hidden="true" />
                Play Offline
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

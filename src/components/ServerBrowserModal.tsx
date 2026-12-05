import { ArrowLeft, Bot, Play, Server, Settings, Wifi } from 'lucide-react';
import { MAPS } from '../game/catalog';
import type { MapId } from '../game/types';

interface ServerBrowserModalProps {
  wifiSsid: string;
  selectedMap: MapId;
  onJoinBotMatch: (mapId: MapId) => void;
  onOpenAndroidSettings: () => void;
  onBack: () => void;
}

export function ServerBrowserModal({
  wifiSsid,
  selectedMap,
  onJoinBotMatch,
  onOpenAndroidSettings,
  onBack,
}: ServerBrowserModalProps) {
  return (
    <div className="fixed inset-0 bottom-11 z-30 flex items-center justify-center p-4 bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="server-browser-title"
        className="w-full max-w-lg rounded-2xl bg-[#0c161e] border border-sky-500/45 p-5 sm:p-6 shadow-2xl text-slate-100 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0">
              <Server className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="server-browser-title" className="font-display text-xl font-bold text-white">
                ChaloApps 0.4.0 Servers
              </h2>
              <p className="text-xs text-sky-300 flex items-center gap-1.5 mt-0.5">
                <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                Connected via {wifiSsid} · Bot Players Ready
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAndroidSettings}
            aria-label="Wi-Fi Settings"
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            Wi-Fi
          </button>
        </div>

        {/* Bot Players Server Rooms */}
        <div className="space-y-2.5">
          {MAPS.map((m) => {
            const isSelected = m.id === selectedMap;
            return (
              <div
                key={m.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-emerald-950/60 border-emerald-400/60'
                    : 'bg-slate-900/80 border-slate-700/80'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-display font-bold text-base text-white flex items-center gap-2">
                    <span>
                      {m.number}. {m.name}
                    </span>
                    <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30">
                      5/8 BOTS
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{m.subtitle} · Play with Bot Players</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onJoinBotMatch(m.id)}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-display font-bold text-sm flex items-center gap-1.5 shrink-0 cursor-pointer shadow"
                >
                  <Play className="w-4 h-4 fill-slate-950" aria-hidden="true" />
                  Join Bots
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back
          </button>
          <span className="text-xs text-slate-400">
            Bot Players fight in waves &amp; drop coins
          </span>
        </div>
      </div>
    </div>
  );
}

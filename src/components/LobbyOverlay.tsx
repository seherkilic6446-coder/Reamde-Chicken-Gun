import { ShoppingBag, Server, Play, Coins, Settings, MapPin, Wifi, WifiOff, Bot } from 'lucide-react';
import { MAPS } from '../game/catalog';
import type { MapId, MatchMode, WifiState } from '../game/types';

interface LobbyOverlayProps {
  coins: number;
  selectedMap: MapId;
  wifi: WifiState;
  matchMode: MatchMode;
  onSelectMap: (mapId: MapId) => void;
  onSelectMatchMode: (mode: MatchMode) => void;
  onPlay: () => void;
  onOpenStore: () => void;
  onOpenSettings: () => void;
  onOpenAndroidSettings: () => void;
  onTryServer: () => void;
}

export function LobbyOverlay({
  coins,
  selectedMap,
  wifi,
  matchMode,
  onSelectMap,
  onSelectMatchMode,
  onPlay,
  onOpenStore,
  onOpenSettings,
  onOpenAndroidSettings,
  onTryServer,
}: LobbyOverlayProps) {
  const effectiveMode: MatchMode = wifi.connected ? matchMode : 'solo';

  return (
    <div className="fixed inset-0 bottom-11 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      {/* Top Row: Bespoke Title Lockup (top-left/center) & Android Wi-Fi + Coins + Settings (top-right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto">
          <svg
            viewBox="0 0 380 84"
            className="w-64 sm:w-80 h-auto drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            role="img"
            aria-label="Chicken Gun 0.4.0 Built by ChaloApps"
          >
            <defs>
              <linearGradient id="cgGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#eab308" />
              </linearGradient>
            </defs>
            <rect
              x="4"
              y="6"
              width="372"
              height="70"
              rx="10"
              fill="#0c2913"
              fillOpacity="0.88"
              stroke="#4ade80"
              strokeWidth="2.5"
            />
            <path
              d="M28 52 C24 38, 30 22, 42 22 C46 16, 54 16, 56 24 C63 22, 68 28, 63 36 L72 40 L63 45 C61 52, 54 56, 44 56 Z"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2"
            />
            <path d="M40 22 C42 13, 52 13, 54 22" fill="#ef4444" />
            <polygon points="64,36 74,40 64,44" fill="#f59e0b" />
            <text
              x="88"
              y="42"
              fill="url(#cgGold)"
              fontFamily="'Chakra Petch', sans-serif"
              fontWeight="700"
              fontSize="28"
              letterSpacing="1"
            >
              CHICKEN GUN
            </text>
            <text
              x="90"
              y="63"
              fill="#bbf7d0"
              fontFamily="'Plus Jakarta Sans', sans-serif"
              fontWeight="700"
              fontSize="13"
              letterSpacing="0.5"
            >
              v0.4.0 · Built by ChaloApps
            </text>
          </svg>
        </div>

        {/* Right Utility Cluster */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAndroidSettings}
            aria-label="Open Android 3 Wi-Fi Settings"
            className={`h-10 px-3 rounded-lg border flex items-center gap-2 text-xs font-bold shadow-lg transition-colors cursor-pointer whitespace-nowrap ${
              wifi.connected
                ? 'bg-[#0b1f2e]/95 border-sky-400/50 text-sky-300 hover:bg-sky-950'
                : 'bg-[#0b2411]/90 border-rose-400/45 text-rose-300 hover:bg-emerald-950'
            }`}
          >
            {wifi.connected ? (
              <Wifi className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {wifi.connected ? wifi.ssid : 'Wi-Fi Off'}
            </span>
          </button>

          <div className="px-3.5 py-2 rounded-lg bg-[#0b2411]/90 border border-emerald-400/40 flex items-center gap-2 text-amber-300 shadow-lg">
            <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-mono-tabular text-sm font-bold">{coins}</span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="w-10 h-10 rounded-lg bg-[#0b2411]/90 border border-emerald-400/40 text-emerald-100 hover:bg-emerald-900/90 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Area: Map Selector + Mode Toggle (when Wi-Fi connected) + Down-Middle Action Trio */}
      <div className="flex flex-col items-center gap-2.5 pb-1">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
          {/* Map Selector */}
          <div
            role="radiogroup"
            aria-label="Select 3D Map"
            className="flex items-center gap-2 bg-[#081d0d]/90 border border-emerald-500/35 p-1.5 rounded-xl shadow-lg"
          >
            <span className="hidden sm:flex items-center gap-1.5 pl-2.5 pr-1 text-xs font-semibold text-emerald-200 whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              Map:
            </span>
            {MAPS.map((m) => {
              const active = selectedMap === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectMap(m.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'text-emerald-100/80 hover:text-white hover:bg-emerald-800/60'
                  }`}
                >
                  {m.number}. {m.name}
                  {m.id === 'base01' ? ' (City)' : ''}
                </button>
              );
            })}
          </div>

          {/* Mode Toggle when Wi-Fi is Connected */}
          {wifi.connected && (
            <div
              role="radiogroup"
              aria-label="Select Match Mode"
              className="flex items-center gap-1 bg-[#081d0d]/90 border border-sky-400/45 p-1.5 rounded-xl shadow-lg"
            >
              <button
                type="button"
                role="radio"
                aria-checked={effectiveMode === 'bots'}
                onClick={() => onSelectMatchMode('bots')}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  effectiveMode === 'bots'
                    ? 'bg-sky-400 text-slate-950 shadow'
                    : 'text-sky-100/80 hover:text-white hover:bg-sky-900/60'
                }`}
              >
                <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                Bot Players
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={effectiveMode === 'solo'}
                onClick={() => onSelectMatchMode('solo')}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  effectiveMode === 'solo'
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'text-emerald-100/80 hover:text-white hover:bg-emerald-800/60'
                }`}
              >
                Solo
              </button>
            </div>
          )}
        </div>

        {/* Down Middle Action Row: Store (Left) | Tiny-Big White PLAY (Middle) | Server (Right) */}
        <div className="pointer-events-auto flex items-end justify-center gap-3 sm:gap-5">
          {/* Play Left: Store */}
          <button
            type="button"
            onClick={onOpenStore}
            className="h-12 sm:h-13 px-4 sm:px-6 rounded-xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-display font-bold text-sm sm:text-base tracking-wide shadow-[0_5px_0_#b45309,0_10px_20px_rgba(0,0,0,0.4)] flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            <span>Store</span>
          </button>

          {/* Down Middle: Tiny-Big White PLAY Button */}
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            aria-label={effectiveMode === 'bots' ? 'Play with Bot Players' : 'Play Offline Single-Player'}
            className="h-14 sm:h-16 px-7 sm:px-10 rounded-2xl bg-white hover:bg-slate-100 active:translate-y-0.5 text-slate-950 shadow-[0_6px_0_#94a3b8,0_14px_28px_rgba(0,0,0,0.45)] flex flex-col items-center justify-center transition-all cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-2 font-display font-bold text-xl sm:text-2xl tracking-wider leading-none">
              <Play className="w-5 h-5 fill-slate-950" aria-hidden="true" />
              PLAY
            </span>
            <span
              className={`text-[10px] font-bold tracking-wide mt-0.5 ${
                effectiveMode === 'bots' ? 'text-sky-700' : 'text-emerald-700'
              }`}
            >
              {effectiveMode === 'bots' ? 'PLAY WITH BOT PLAYERS' : 'OFFLINE SINGLE-PLAYER'}
            </span>
          </button>

          {/* Play Right: Server (Opens Bot Rooms when Wi-Fi is connected, or Connection Error when off) */}
          <button
            type="button"
            onClick={onTryServer}
            className="h-12 sm:h-13 px-4 sm:px-6 rounded-xl bg-sky-500 hover:bg-sky-400 active:translate-y-0.5 text-slate-950 font-display font-bold text-sm sm:text-base tracking-wide shadow-[0_5px_0_#0369a1,0_10px_20px_rgba(0,0,0,0.4)] flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <Server className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            <span>Server</span>
          </button>
        </div>

        {/* Subtle 1-line control hint */}
        <p className="text-[11px] font-semibold text-emerald-50 text-center bg-[#06180a]/80 px-3 py-1 rounded-md">
          WASD Move · Space Jump · Click / F Fire · R Reload · Enter to Play
        </p>
      </div>
    </div>
  );
}

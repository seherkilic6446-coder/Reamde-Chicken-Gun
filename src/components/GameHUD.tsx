import { useEffect, useState } from 'react';
import { Bomb, Camera, Coins, Crosshair, Home, Menu, RotateCcw, RotateCw, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { GUNS, MAPS } from '../game/catalog';
import type { AppScreen, GunId, HudSnapshot, MapId, SpawnableBlockKind } from '../game/types';

interface GameHUDProps {
  screen: AppScreen;
  hud: HudSnapshot;
  selectedMap: MapId;
  activeGun: GunId;
  ownedGuns: GunId[];
  soundEnabled: boolean;
  onSelectGun: (id: GunId) => void;
  onToggleSound: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onBackToMenu: () => void;
  onVirtualFire: (firing: boolean) => void;
  onVirtualJump: () => void;
  onTriggerReload: () => void;
  onToggleCamera: () => void;
  onSpawnBlock: (kind: SpawnableBlockKind) => void;
}

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function GameHUD({
  screen,
  hud,
  selectedMap,
  activeGun,
  ownedGuns,
  soundEnabled,
  onSelectGun,
  onToggleSound,
  onPause,
  onResume,
  onRestart,
  onBackToMenu,
  onVirtualFire,
  onVirtualJump,
  onTriggerReload,
  onToggleCamera,
  onSpawnBlock,
}: GameHUDProps) {
  const [createMenuOpen, setCreateMenuOpen] = useState(false);

  useEffect(() => {
    if (screen !== 'playing') {
      setCreateMenuOpen(false);
    }
  }, [screen]);

  const mapMeta = MAPS.find((m) => m.id === selectedMap) ?? MAPS[0];
  const gunMeta = GUNS.find((g) => g.id === activeGun) ?? GUNS[0];

  const totalSegments = 10;
  const hpFilled = Math.round((Math.max(0, hud.hp) / Math.max(1, hud.maxHp)) * totalSegments);
  const ammoFilled = hud.reloading
    ? Math.round(hud.reloadProgress * totalSegments)
    : Math.round((Math.max(0, hud.ammo) / Math.max(1, hud.maxAmmo)) * totalSegments);

  const cycleNextGun = () => {
    if (ownedGuns.length <= 1) return;
    const idx = ownedGuns.indexOf(activeGun);
    const next = ownedGuns[(idx + 1) % ownedGuns.length];
    onSelectGun(next);
  };

  return (
    <div className="fixed inset-0 bottom-11 z-20 pointer-events-none select-none">
      {/* Peripheral damage flash vignette */}
      {hud.damageFlash > 0.02 && (
        <div
          className="fixed inset-0 bottom-11 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 90px rgba(239, 68, 68, ${Math.min(0.65, hud.damageFlash)})`,
          }}
        />
      )}

      {screen === 'playing' && (
        <>
          {/* TOP-LEFT: Classic Chicken Gun Segmented Green HP Bar + Cyan Bar + 3D Blocks Badge */}
          <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3.5 flex flex-col gap-1.5">
            {/* Green Segmented Health Bar */}
            <div
              aria-label={`Health ${hud.hp}`}
              className="flex items-center gap-[2px] bg-black/75 border border-black/90 p-[2px] rounded-sm shadow"
            >
              {Array.from({ length: totalSegments }).map((_, idx) => (
                <span
                  key={idx}
                  className={`w-3.5 sm:w-4 h-2.5 sm:h-3 transition-colors ${
                    idx < hpFilled
                      ? hpFilled <= 3
                        ? 'bg-rose-500'
                        : 'bg-[#22e038]'
                      : 'bg-slate-800/80'
                  }`}
                />
              ))}
            </div>

            {/* Cyan Segmented Energy / Ammo Bar */}
            <div
              aria-label={`Ammo ${hud.ammo} of ${hud.maxAmmo}`}
              className="flex items-center gap-[2px] bg-black/75 border border-black/90 p-[2px] rounded-sm shadow"
            >
              {Array.from({ length: totalSegments }).map((_, idx) => (
                <span
                  key={idx}
                  className={`w-3.5 sm:w-4 h-2 sm:h-2.5 transition-colors ${
                    idx < ammoFilled ? 'bg-[#19c6e8]' : 'bg-slate-800/80'
                  }`}
                />
              ))}
            </div>

            {/* Clickable Red-Yellow-Green-Blue Blocks Button + Offline Solo Map Label */}
            <div className="mt-0.5 flex items-center gap-2 pointer-events-auto relative">
              <button
                type="button"
                tabIndex={-1}
                data-testid="rygb-blocks-btn"
                aria-label="Create An Block"
                aria-expanded={createMenuOpen}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setCreateMenuOpen((prev) => !prev);
                }}
                className={`p-1 rounded-md border transition-transform active:scale-95 cursor-pointer flex items-center justify-center ${
                  createMenuOpen
                    ? 'bg-slate-900/95 border-amber-400 shadow-lg'
                    : 'bg-black/45 hover:bg-black/70 border-white/25'
                }`}
                title="Create An Block"
              >
                <svg width="26" height="24" viewBox="0 0 28 26" fill="none" aria-hidden="true">
                  <rect x="7" y="1" width="9" height="9" rx="1.5" fill="#ef4444" stroke="#111827" strokeWidth="1.4" />
                  <rect x="2" y="10" width="9" height="9" rx="1.5" fill="#facc15" stroke="#111827" strokeWidth="1.4" />
                  <rect x="12" y="10" width="9" height="9" rx="1.5" fill="#22c55e" stroke="#111827" strokeWidth="1.4" />
                  <rect x="18" y="6" width="8" height="8" rx="1.5" fill="#38bdf8" stroke="#111827" strokeWidth="1.4" />
                </svg>
              </button>
              <span
                className="font-mono-tabular text-[11px] font-bold text-white tracking-wide pointer-events-none"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
              >
                {mapMeta.number}. {mapMeta.name.toUpperCase()} ·{' '}
                {hud.matchMode === 'bots' ? 'WI-FI · BOT PLAYERS' : 'NO WI-FI'}
              </span>

              {/* Create An Block Menu */}
              {createMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Create An Block"
                  data-testid="create-block-menu"
                  className="absolute top-10 left-0 w-60 rounded-xl bg-[#07160b]/95 border border-emerald-500/50 p-2.5 text-white shadow-2xl z-30 space-y-1.5"
                >
                  <div className="flex items-center justify-between px-1 pb-1 border-b border-emerald-500/25">
                    <span className="font-display text-xs font-bold tracking-wider uppercase text-amber-300">
                      Create An Block
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Close Create An Block"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setCreateMenuOpen(false);
                      }}
                      className="p-0.5 rounded text-slate-300 hover:text-white hover:bg-emerald-900/70 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSpawnBlock('flat-horizontal');
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-emerald-950/90 hover:bg-emerald-800/80 border border-emerald-500/30 flex items-center gap-2.5 text-left text-xs font-semibold text-white cursor-pointer transition-colors"
                  >
                    <span className="w-6 h-2.5 rounded-sm bg-sky-400 border border-slate-900 shrink-0" />
                    <span>1. Flat Block Horizontal</span>
                  </button>

                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSpawnBlock('flat-vertical');
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-emerald-950/90 hover:bg-emerald-800/80 border border-emerald-500/30 flex items-center gap-2.5 text-left text-xs font-semibold text-white cursor-pointer transition-colors"
                  >
                    <span className="w-2.5 h-6 mx-1.5 rounded-sm bg-yellow-400 border border-slate-900 shrink-0" />
                    <span>2. Flat Block Verticaly</span>
                  </button>

                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSpawnBlock('bomb');
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-rose-950/80 hover:bg-rose-900/80 border border-rose-500/35 flex items-center gap-2.5 text-left text-xs font-semibold text-rose-100 cursor-pointer transition-colors"
                  >
                    <Bomb className="w-5 h-5 text-orange-400 shrink-0 mx-0.5" />
                    <span>3. Bomb</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* TOP-CENTER: Classic Chicken Gun Match Header (Chicken Icons + Score/Coins + Timer) */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-3 sm:gap-4">
            {/* Left Chicken Emblem (Blue Cap) */}
            <div className="flex flex-col items-center drop-shadow">
              <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <circle cx="16" cy="18" r="10" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                <path d="M9 11C10 6 22 6 23 11H9Z" fill="#0284c7" stroke="#0f172a" strokeWidth="1.6" />
                <rect x="7" y="10" width="18" height="3" rx="1" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.4" />
                <circle cx="13" cy="16" r="1.4" fill="#0f172a" />
                <circle cx="19" cy="16" r="1.4" fill="#0f172a" />
                <polygon points="14,19 18,19 16,22" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
              </svg>
            </div>

            {/* Center Score / Kills & Live Match Timer */}
            <div
              className="flex flex-col items-center leading-tight text-white"
              style={{ textShadow: '0 2px 4px rgba(0,0,0,0.95)' }}
            >
              {hud.matchMode === 'bots' ? (
                <div className="font-mono-tabular text-sm sm:text-base font-extrabold tracking-wider flex items-center gap-1.5">
                  <span className="text-sky-300">{hud.kills}</span>
                  <span>-</span>
                  <span className="text-rose-300">{hud.enemiesAlive}</span>
                  <span className="text-[11px] text-amber-300">W{hud.wave}</span>
                </div>
              ) : (
                <div className="font-mono-tabular text-sm sm:text-base font-extrabold tracking-wider flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>{hud.coinsEarned}</span>
                  <span className="text-slate-300 text-xs">SOLO</span>
                </div>
              )}
              <div className="font-mono-tabular text-xs sm:text-sm font-bold text-slate-100">
                {formatTimer(hud.elapsedSeconds)}
              </div>
            </div>

            {/* Right Chicken Emblem (Red Comb) */}
            <div className="flex flex-col items-center drop-shadow">
              <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <circle cx="16" cy="18" r="10" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                <path d="M12 8C13 5 19 5 20 8C21 9 20 11 16 11C12 11 11 9 12 8Z" fill="#ef4444" stroke="#0f172a" strokeWidth="1.4" />
                <circle cx="13" cy="16" r="1.4" fill="#0f172a" />
                <circle cx="19" cy="16" r="1.4" fill="#0f172a" />
                <polygon points="14,19 18,19 16,22" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
              </svg>
            </div>
          </div>

          {/* TOP-RIGHT: Classic Chicken Gun Icon Controls (Camera, Menu, Settings + Audio) */}
          <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3.5 pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCamera();
              }}
              aria-label="Toggle Camera Distance"
              title="Toggle Camera View"
              className="w-9 h-9 rounded-md bg-black/45 hover:bg-black/65 border border-white/20 text-white flex items-center justify-center shadow cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSound();
              }}
              aria-label={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
              className="w-9 h-9 rounded-md bg-black/45 hover:bg-black/65 border border-white/20 text-white flex items-center justify-center shadow cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause Menu"
              className="w-9 h-9 rounded-md bg-black/45 hover:bg-black/65 border border-white/20 text-white flex items-center justify-center shadow cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause Game"
              className="w-9 h-9 rounded-md bg-black/45 hover:bg-black/65 border border-white/20 text-slate-200 flex items-center justify-center shadow cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {/* CENTER: Classic Chicken Gun Pixel '+' Crosshair */}
          <div
            aria-hidden="true"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3V8M12 16V21M3 12H8M16 12H21"
                stroke="#000000"
                strokeWidth="3.2"
                strokeLinecap="square"
              />
              <path
                d="M12 3V8M12 16V21M3 12H8M16 12H21"
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeLinecap="square"
              />
            </svg>
          </div>

          {/* Dragging Block Prompt */}
          {hud.draggingBlock && (
            <div
              data-testid="dragging-banner"
              className="absolute bottom-20 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-sky-500/95 border border-white/60 text-slate-950 font-display text-xs sm:text-sm font-extrabold tracking-wider shadow-xl"
            >
              DRAGGING · CLICK AGAIN TO DROP
            </div>
          )}

          {/* Kill / Event Feed Toast */}
          {hud.killFeedText && (
            <div className="absolute top-14 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-black/65 text-amber-300 font-display text-xs sm:text-sm font-bold tracking-wide shadow">
              {hud.killFeedText}
            </div>
          )}

          {/* RIGHT SIDE VERTICAL ACTION CLUSTER (Classic Chicken Gun HUD Style) */}
          <div className="absolute right-2.5 sm:right-4 top-16 bottom-3 pointer-events-auto flex flex-col items-end justify-between">
            {/* Weapon Slot + Reload Icon */}
            <div className="flex flex-col items-end gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  cycleNextGun();
                }}
                aria-label="Switch Weapon"
                className="px-2.5 py-1.5 rounded-md bg-black/55 hover:bg-black/75 border border-white/25 text-white flex flex-col items-end gap-0.5 shadow cursor-pointer"
              >
                <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wide whitespace-nowrap">
                  {gunMeta.name}
                </span>
                <span className="font-mono-tabular text-xs font-extrabold whitespace-nowrap">
                  {hud.reloading
                    ? `RELOAD ${Math.round(hud.reloadProgress * 100)}%`
                    : `${hud.ammo} / ${hud.maxAmmo}`}
                </span>
              </button>

              {ownedGuns.length > 1 && (
                <div className="flex items-center gap-1">
                  {ownedGuns.map((gid, idx) => (
                    <button
                      key={gid}
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectGun(gid);
                      }}
                      className={`w-6 h-6 rounded text-[11px] font-bold cursor-pointer ${
                        gid === activeGun
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-black/60 text-slate-200 border border-white/20'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerReload();
                }}
                aria-label="Reload Weapon"
                title="Reload (R)"
                className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 border border-white/30 text-white flex items-center justify-center shadow active:scale-95 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom-Right Action Buttons: Jump + Fire */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onVirtualJump();
                }}
                className="w-12 h-12 rounded-full bg-black/60 hover:bg-black/80 border border-white/30 text-[11px] font-bold text-white shadow-lg active:scale-95 cursor-pointer"
              >
                JUMP
              </button>
              <button
                type="button"
                tabIndex={-1}
                onPointerDown={() => onVirtualFire(true)}
                onPointerUp={() => onVirtualFire(false)}
                onPointerLeave={() => onVirtualFire(false)}
                aria-label="Fire Weapon"
                className="w-14 h-14 rounded-full bg-rose-600/90 hover:bg-rose-500 border-2 border-white/60 text-white flex flex-col items-center justify-center shadow-lg active:scale-95 cursor-pointer"
              >
                <Crosshair className="w-5 h-5" />
                <span className="text-[10px] font-display font-bold leading-none mt-0.5">FIRE</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Paused Modal */}
      {screen === 'paused' && (
        <div className="fixed inset-0 bottom-11 pointer-events-auto flex items-center justify-center bg-black/65 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Game Paused"
            className="w-full max-w-sm rounded-2xl bg-[#091c0e] border border-emerald-500/40 p-6 text-white shadow-2xl space-y-5"
          >
            <div>
              <h2 className="font-display text-2xl font-bold">Paused</h2>
              <p className="text-xs text-emerald-300 mt-0.5">
                {hud.matchMode === 'bots' ? `Bot Players · Wave ${hud.wave}` : 'Offline Single-Player'} · {mapMeta.number}. {mapMeta.name}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-emerald-950/80">
                <div className="text-[10px] text-emerald-300 font-bold">
                  {hud.matchMode === 'bots' ? 'KILLS' : 'MODE'}
                </div>
                <div className="font-mono-tabular text-sm font-bold">
                  {hud.matchMode === 'bots' ? hud.kills : 'SOLO'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-950/80">
                <div className="text-[10px] text-emerald-300 font-bold">COINS</div>
                <div className="font-mono-tabular text-lg font-bold text-amber-300">+{hud.coinsEarned}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-950/80">
                <div className="text-[10px] text-emerald-300 font-bold">TIME</div>
                <div className="font-mono-tabular text-lg font-bold">{formatTimer(hud.elapsedSeconds)}</div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-display font-bold cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Restart Map
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" /> Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {screen === 'gameover' && (
        <div className="fixed inset-0 bottom-11 pointer-events-auto flex items-center justify-center bg-black/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Match Over"
            className="w-full max-w-sm rounded-2xl bg-[#160b0b] border border-rose-500/40 p-6 text-white shadow-2xl space-y-5"
          >
            <div>
              <h2 className="font-display text-2xl font-bold text-rose-300">Chicken Down!</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {mapMeta.number}. {mapMeta.name} ·{' '}
                {hud.matchMode === 'bots' ? `Bot Players (Wave ${hud.wave})` : 'Offline Single-Player'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-black/40">
                <div className="text-[10px] text-slate-400 font-bold">
                  {hud.matchMode === 'bots' ? 'KILLS' : 'TIME'}
                </div>
                <div className="font-mono-tabular text-lg font-bold">
                  {hud.matchMode === 'bots' ? hud.kills : formatTimer(hud.elapsedSeconds)}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40">
                <div className="text-[10px] text-slate-400 font-bold">SCORE</div>
                <div className="font-mono-tabular text-lg font-bold">{hud.score}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40">
                <div className="text-[10px] text-amber-300 font-bold">COINS</div>
                <div className="font-mono-tabular text-lg font-bold text-amber-300">
                  +{hud.coinsEarned}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-display font-bold cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

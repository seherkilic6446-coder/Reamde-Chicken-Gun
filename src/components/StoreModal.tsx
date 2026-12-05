import { useState } from 'react';
import { ArrowLeft, Check, Coins, Lock } from 'lucide-react';
import { FOOTS, GUNS, HATS } from '../game/catalog';
import { LiquidSlider, LiquidSwitch } from './LiquidControls';
import type {
  FootId,
  GameSettings,
  GunId,
  HatId,
  PlayerLoadout,
  StoreTab,
} from '../game/types';

interface StoreModalProps {
  initialTab?: StoreTab;
  loadout: PlayerLoadout;
  settings: GameSettings;
  onEquipOrBuyHat: (id: HatId) => string | undefined;
  onEquipOrBuyFoot: (id: FootId) => string | undefined;
  onEquipOrBuyGun: (id: GunId) => string | undefined;
  onUpdateSettings: (next: GameSettings) => void;
  onClose: () => void;
}

export function StoreModal({
  initialTab = 'hat',
  loadout,
  settings,
  onEquipOrBuyHat,
  onEquipOrBuyFoot,
  onEquipOrBuyGun,
  onUpdateSettings,
  onClose,
}: StoreModalProps) {
  const [tab, setTab] = useState<StoreTab>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);

  const handleAction = (err?: string) => {
    if (err) {
      setNotice(err);
      window.setTimeout(() => setNotice(null), 2200);
    } else {
      setNotice(null);
    }
  };

  return (
    <div className="fixed inset-0 bottom-11 z-30 pointer-events-none flex items-center justify-end p-3 sm:p-6">
      <section
        aria-label="Chicken Customize Store"
        className="pointer-events-auto w-full max-w-md max-h-full bg-[#091c0e]/95 border border-emerald-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
      >
        {/* Header */}
        <header className="px-4 py-3.5 border-b border-emerald-500/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Store"
              className="w-9 h-9 rounded-lg bg-emerald-900/70 hover:bg-emerald-800 flex items-center justify-center text-emerald-100 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <div>
              <h2 className="font-display font-bold text-lg leading-tight text-white">
                Customize Chicken
              </h2>
              <p className="text-xs text-emerald-300/80">ChaloApps Store · v0.4.0</p>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-emerald-950 border border-amber-400/40 flex items-center gap-1.5 text-amber-300">
            <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-mono-tabular text-sm font-bold">{loadout.coins}</span>
          </div>
        </header>

        {/* Category Tabs */}
        <div className="px-4 pt-3 flex items-center gap-1.5" role="tablist" aria-label="Store Categories">
          {(
            [
              { id: 'hat', label: 'Hat' },
              { id: 'foot', label: 'Foot' },
              { id: 'guns', label: 'Guns' },
              { id: 'settings', label: 'Settings' },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`flex-1 py-2 px-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-emerald-950/70 text-emerald-200 hover:bg-emerald-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <div className="mx-4 mt-2.5 px-3 py-2 rounded-lg bg-rose-950/90 border border-rose-500/50 text-xs font-semibold text-rose-200">
            {notice}
          </div>
        )}

        {/* Item Grid / Settings */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          {tab === 'hat' &&
            HATS.map((hat) => {
              const owned = loadout.ownedHats.includes(hat.id);
              const equipped = loadout.hat === hat.id;
              return (
                <button
                  key={hat.id}
                  type="button"
                  onClick={() => handleAction(onEquipOrBuyHat(hat.id))}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    equipped
                      ? 'bg-emerald-800/60 border-emerald-400'
                      : 'bg-emerald-950/75 border-emerald-800/70 hover:border-emerald-500/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg shrink-0 border border-white/20"
                      style={{ backgroundColor: hat.color }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate">{hat.name}</div>
                      <div className="text-xs text-emerald-200/75 truncate">{hat.description}</div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-xs font-bold flex items-center gap-1">
                    {equipped ? (
                      <span className="text-emerald-300 flex items-center gap-1">
                        <Check className="w-4 h-4" /> Equipped
                      </span>
                    ) : owned ? (
                      <span className="text-slate-200">Equip</span>
                    ) : (
                      <span className="text-amber-300 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" /> {hat.price}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}

          {tab === 'foot' &&
            FOOTS.map((foot) => {
              const owned = loadout.ownedFoots.includes(foot.id);
              const equipped = loadout.foot === foot.id;
              return (
                <button
                  key={foot.id}
                  type="button"
                  onClick={() => handleAction(onEquipOrBuyFoot(foot.id))}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    equipped
                      ? 'bg-emerald-800/60 border-emerald-400'
                      : 'bg-emerald-950/75 border-emerald-800/70 hover:border-emerald-500/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg shrink-0 border border-white/20"
                      style={{ backgroundColor: foot.color }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate">{foot.name}</div>
                      <div className="text-xs text-emerald-200/75 truncate">{foot.description}</div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-xs font-bold flex items-center gap-1">
                    {equipped ? (
                      <span className="text-emerald-300 flex items-center gap-1">
                        <Check className="w-4 h-4" /> Equipped
                      </span>
                    ) : owned ? (
                      <span className="text-slate-200">Equip</span>
                    ) : (
                      <span className="text-amber-300 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" /> {foot.price}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}

          {tab === 'guns' &&
            GUNS.map((gun) => {
              const owned = loadout.ownedGuns.includes(gun.id);
              const equipped = loadout.gun === gun.id;
              return (
                <button
                  key={gun.id}
                  type="button"
                  onClick={() => handleAction(onEquipOrBuyGun(gun.id))}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    equipped
                      ? 'bg-emerald-800/60 border-emerald-400'
                      : 'bg-emerald-950/75 border-emerald-800/70 hover:border-emerald-500/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white truncate">{gun.name}</span>
                      <span className="text-[11px] text-emerald-300/80">· {gun.role}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-[11px] font-mono-tabular text-slate-300">
                      <span>DMG {gun.damage * gun.pellets}</span>
                      <span>MAG {gun.magSize}</span>
                      <span>RATE {gun.fireRate}/s</span>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-xs font-bold flex items-center gap-1">
                    {equipped ? (
                      <span className="text-emerald-300 flex items-center gap-1">
                        <Check className="w-4 h-4" /> Equipped
                      </span>
                    ) : owned ? (
                      <span className="text-slate-200">Equip</span>
                    ) : (
                      <span className="text-amber-300 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" /> {gun.price}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}

          {tab === 'settings' && (
            <div className="space-y-5 p-2">
              <LiquidSwitch
                id="sound-toggle"
                label="Game Audio & Clucks"
                checked={settings.soundEnabled}
                onToggle={(soundEnabled) =>
                  onUpdateSettings({ ...settings, soundEnabled })
                }
              />
              <LiquidSlider
                id="volume-slider"
                label="Master Volume"
                value={settings.volume}
                onChange={(volume) => onUpdateSettings({ ...settings, volume })}
              />
              <LiquidSlider
                id="sensitivity-slider"
                label="Aim Sensitivity"
                min={10}
                max={100}
                value={settings.sensitivity}
                onChange={(sensitivity) =>
                  onUpdateSettings({ ...settings, sensitivity })
                }
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

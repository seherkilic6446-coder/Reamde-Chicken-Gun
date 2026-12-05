import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, RefreshCw, Server, Wifi, WifiOff } from 'lucide-react';
import { WIFI_NETWORKS } from '../game/catalog';
import { LiquidSwitch } from './LiquidControls';
import type { WifiState } from '../game/types';

interface AndroidSettingsModalProps {
  wifi: WifiState;
  onToggleWifiEnabled: (enabled: boolean) => void;
  onConnectNetwork: (ssid: string) => void;
  onDisconnectNetwork: () => void;
  onOpenServers: () => void;
  onBack: () => void;
}

export function AndroidSettingsModal({
  wifi,
  onToggleWifiEnabled,
  onConnectNetwork,
  onDisconnectNetwork,
  onOpenServers,
  onBack,
}: AndroidSettingsModalProps) {
  const [connectingSsid, setConnectingSsid] = useState<string | null>(null);

  const handleSelectNetwork = (ssid: string) => {
    if (wifi.connected && wifi.ssid === ssid) {
      onDisconnectNetwork();
      return;
    }
    setConnectingSsid(ssid);
    window.setTimeout(() => {
      setConnectingSsid(null);
      onConnectNetwork(ssid);
    }, 350);
  };

  return (
    <div className="fixed inset-0 bottom-11 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/65">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="android-settings-title"
        className="w-full max-w-2xl max-h-full rounded-xl bg-[#0b1017] border border-sky-500/40 shadow-2xl overflow-hidden flex flex-col text-slate-100"
      >
        {/* Android 3.0 Honeycomb Action Bar */}
        <header className="px-4 py-3 bg-[#101822] border-b border-sky-500/35 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back from Android Settings"
              className="w-9 h-9 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-sky-300 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <div>
              <h2
                id="android-settings-title"
                className="font-display text-lg sm:text-xl font-bold text-sky-300 leading-tight"
              >
                Android 3.0 Settings
              </h2>
              <p className="text-xs text-slate-400">Wireless &amp; networks · Wi-Fi settings</p>
            </div>
          </div>

          <div
            className={`px-3 py-1 rounded-md border text-xs font-bold flex items-center gap-1.5 ${
              wifi.connected
                ? 'bg-sky-500/15 border-sky-400/50 text-sky-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
          >
            {wifi.connected ? (
              <>
                <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Connected: {wifi.ssid}</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Not Connected</span>
              </>
            )}
          </div>
        </header>

        {/* Two-Pane Honeycomb Layout */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-[200px_1fr] divide-y sm:divide-y-0 sm:divide-x divide-slate-800">
          {/* Left Category List */}
          <aside className="bg-[#080c12] p-3 space-y-1.5">
            <div className="px-3 py-2 rounded-lg bg-sky-500/20 border-l-4 border-sky-400 text-sky-200 text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <Wifi className="w-4 h-4 text-sky-400" aria-hidden="true" />
              Wi-Fi Networks
            </div>
            <div className="px-3 py-2 text-xs text-slate-400 leading-relaxed">
              Connect Wi-Fi to unlock ChaloApps Servers and play against Bot Players in 3D arenas.
            </div>
          </aside>

          {/* Right Wi-Fi Controls */}
          <div className="p-4 sm:p-5 space-y-4">
            {/* Master Wi-Fi Switch */}
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-700/80">
              <LiquidSwitch
                id="android-wifi-switch"
                label="Wi-Fi"
                checked={wifi.enabled}
                onToggle={(enabled) => onToggleWifiEnabled(enabled)}
              />
              <p className="text-xs text-slate-400 mt-1.5">
                {wifi.enabled
                  ? wifi.connected
                    ? `Connected to ${wifi.ssid}`
                    : 'Wi-Fi is on — tap a network below to connect'
                  : 'Turn on Wi-Fi to scan for available networks'}
              </p>
            </div>

            {/* Available Networks */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sky-400/90 px-1">
                <span>Wi-Fi Networks</span>
                {connectingSsid && (
                  <span className="flex items-center gap-1 text-sky-300 normal-case">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Obtaining IP address...
                  </span>
                )}
              </div>

              {!wifi.enabled ? (
                <div className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 text-center text-sm text-slate-400">
                  Wi-Fi is turned off. Flip the switch above or click a network after turning Wi-Fi on.
                </div>
              ) : (
                <div className="space-y-2">
                  {WIFI_NETWORKS.map((net) => {
                    const isConnected = wifi.connected && wifi.ssid === net.ssid;
                    const isConnecting = connectingSsid === net.ssid;
                    return (
                      <button
                        key={net.ssid}
                        type="button"
                        onClick={() => handleSelectNetwork(net.ssid)}
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isConnected
                            ? 'bg-sky-950/60 border-sky-400 text-white'
                            : 'bg-slate-900/85 border-slate-800 hover:border-sky-500/50 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                              isConnected
                                ? 'bg-sky-500/25 text-sky-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            <Wifi className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm truncate flex items-center gap-1.5">
                              <span>{net.ssid}</span>
                              {net.security === 'WPA2' && (
                                <Lock className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                              )}
                            </div>
                            <div className="text-xs text-slate-400">
                              {isConnecting
                                ? 'Connecting...'
                                : isConnected
                                ? `Connected · ${net.pingMs} ms · Tap to disconnect`
                                : `${net.security} · Signal ${net.strength}/3 · Tap to connect`}
                            </div>
                          </div>
                        </div>

                        <span className="shrink-0 text-xs font-bold">
                          {isConnected ? (
                            <span className="text-sky-300 flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              Connected
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-md bg-sky-500/20 text-sky-300 border border-sky-500/35">
                              Connect
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Action Row */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={onBack}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200 cursor-pointer"
              >
                Done
              </button>

              {wifi.connected && (
                <button
                  type="button"
                  onClick={onOpenServers}
                  className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-sm font-bold text-slate-950 flex items-center gap-1.5 cursor-pointer"
                >
                  <Server className="w-4 h-4" aria-hidden="true" />
                  Open Server &amp; Bot Players
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

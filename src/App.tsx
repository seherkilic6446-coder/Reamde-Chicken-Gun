import { useCallback, useEffect, useRef, useState } from 'react';
import { AndroidSettingsModal } from './components/AndroidSettingsModal';
import { AndroidSystemUI } from './components/AndroidSystemUI';
import { DroidBootScreen } from './components/DroidBootScreen';
import { GameHUD } from './components/GameHUD';
import { LobbyOverlay } from './components/LobbyOverlay';
import { ServerBrowserModal } from './components/ServerBrowserModal';
import { ServerErrorModal } from './components/ServerErrorModal';
import { StoreModal } from './components/StoreModal';
import { gameAudio } from './game/audio';
import { DEFAULT_LOADOUT, DEFAULT_SETTINGS } from './game/catalog';
import { ChickenGameEngine } from './game/ChickenGameEngine';
import {
  canJoinServer,
  purchaseOrEquipFoot,
  purchaseOrEquipGun,
  purchaseOrEquipHat,
  resolveAndroidBackAction,
  resolveMatchMode,
} from './game/rules';
import type {
  AppScreen,
  FootId,
  GameSettings,
  GunId,
  HatId,
  HudSnapshot,
  MapId,
  MatchMode,
  PlayerLoadout,
  StoreTab,
  WifiState,
} from './game/types';

const STORAGE_LOADOUT_KEY = 'chickengun_040_loadout_v1';
const STORAGE_SETTINGS_KEY = 'chickengun_040_settings_v1';
const STORAGE_WIFI_KEY = 'chickengun_040_wifi_v1';

const DEFAULT_WIFI: WifiState = {
  enabled: false,
  connected: false,
  ssid: null,
};

const INITIAL_HUD: HudSnapshot = {
  hp: 100,
  maxHp: 100,
  ammo: 12,
  maxAmmo: 12,
  reloading: false,
  reloadProgress: 0,
  matchMode: 'solo',
  wave: 1,
  enemiesAlive: 0,
  kills: 0,
  score: 0,
  coinsEarned: 0,
  damageFlash: 0,
  killFeedText: '',
  pointerLocked: false,
  elapsedSeconds: 0,
  draggingBlock: false,
};

function loadInitialLoadout(): PlayerLoadout {
  try {
    const raw = localStorage.getItem(STORAGE_LOADOUT_KEY);
    if (!raw) return DEFAULT_LOADOUT;
    const parsed = JSON.parse(raw) as Partial<PlayerLoadout>;
    return {
      ...DEFAULT_LOADOUT,
      ...parsed,
      ownedHats: parsed.ownedHats?.length ? parsed.ownedHats : DEFAULT_LOADOUT.ownedHats,
      ownedFoots: parsed.ownedFoots?.length ? parsed.ownedFoots : DEFAULT_LOADOUT.ownedFoots,
      ownedGuns: parsed.ownedGuns?.length ? parsed.ownedGuns : DEFAULT_LOADOUT.ownedGuns,
    };
  } catch {
    return DEFAULT_LOADOUT;
  }
}

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialWifi(): WifiState {
  try {
    const raw = localStorage.getItem(STORAGE_WIFI_KEY);
    if (!raw) return DEFAULT_WIFI;
    return { ...DEFAULT_WIFI, ...(JSON.parse(raw) as Partial<WifiState>) };
  } catch {
    return DEFAULT_WIFI;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ChickenGameEngine | null>(null);
  const serverTimerRef = useRef<number | null>(null);

  const [screen, setScreen] = useState<AppScreen>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'boot';
  });
  const [storeTab, setStoreTab] = useState<StoreTab>('hat');
  const [selectedMap, setSelectedMap] = useState<MapId>('chalohouse');
  const [wifi, setWifi] = useState<WifiState>(loadInitialWifi);
  const [matchMode, setMatchMode] = useState<MatchMode>(() =>
    loadInitialWifi().connected ? 'bots' : 'solo'
  );
  const [loadout, setLoadout] = useState<PlayerLoadout>(loadInitialLoadout);
  const [settings, setSettings] = useState<GameSettings>(loadInitialSettings);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [systemToast, setSystemToast] = useState<string | null>(null);

  const screenRef = useRef(screen);
  screenRef.current = screen;

  const selectedMapRef = useRef(selectedMap);
  selectedMapRef.current = selectedMap;

  const wifiRef = useRef(wifi);
  wifiRef.current = wifi;

  const matchModeRef = useRef(matchMode);
  matchModeRef.current = matchMode;

  // Persist loadout, settings & Wi-Fi
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOADOUT_KEY, JSON.stringify(loadout));
    } catch {
      // ignore storage quota errors
    }
    engineRef.current?.updateLoadout(loadout);
  }, [loadout]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WIFI_KEY, JSON.stringify(wifi));
    } catch {
      // ignore storage quota errors
    }
  }, [wifi]);

  // Mirror screen state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screen;
    engineRef.current?.setScreen(screen);
  }, [screen]);

  // Initialize Three.js WebGL engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new ChickenGameEngine(mount, loadout, settings, {
      onHudUpdate: (snap) => setHud(snap),
      onGameOver: (snap) => {
        setHud(snap);
        setScreen('gameover');
      },
      onCoinsEarned: (amount) => {
        setLoadout((prev) => ({ ...prev, coins: prev.coins + amount }));
      },
      onPauseRequested: () => {
        setScreen((curr) => (curr === 'playing' ? 'paused' : curr === 'paused' ? 'playing' : curr));
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const mapParam = params.get('map') === 'base01' ? 'base01' : 'chalohouse';
      const modeParam: MatchMode = params.get('mode') === 'bots' ? 'bots' : 'solo';
      setSelectedMap(mapParam);
      if (modeParam === 'bots') {
        setWifi({ enabled: true, connected: true, ssid: 'ChaloNet_5G' });
        setMatchMode('bots');
      }
      engine.startMatch(mapParam, modeParam);
      setScreen('playing');
    }

    return () => {
      if (serverTimerRef.current) window.clearTimeout(serverTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = useCallback((msg: string) => {
    setSystemToast(msg);
    window.setTimeout(() => {
      setSystemToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const handlePlay = useCallback(() => {
    gameAudio.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const effective = resolveMatchMode(wifiRef.current.connected, matchModeRef.current);
    engineRef.current?.startMatch(selectedMapRef.current, effective);
    setScreen('playing');
  }, []);

  const handlePlayOfflineSolo = useCallback(() => {
    gameAudio.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    engineRef.current?.startMatch(selectedMapRef.current, 'solo');
    setScreen('playing');
  }, []);

  const handleJoinBotMatch = useCallback((mapId: MapId) => {
    gameAudio.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setSelectedMap(mapId);
    setMatchMode('bots');
    engineRef.current?.startMatch(mapId, 'bots');
    setScreen('playing');
  }, []);

  const handleRestartCurrent = useCallback(() => {
    gameAudio.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const effective = resolveMatchMode(wifiRef.current.connected, hud.matchMode);
    engineRef.current?.startMatch(selectedMapRef.current, effective);
    setScreen('playing');
  }, [hud.matchMode]);

  const handleTryServer = useCallback(() => {
    gameAudio.playClick();
    if (serverTimerRef.current) window.clearTimeout(serverTimerRef.current);
    setScreen('server-connecting');
    const connected = canJoinServer(wifiRef.current.connected);
    serverTimerRef.current = window.setTimeout(() => {
      if (connected) {
        gameAudio.playCoin();
        setScreen('server-browser');
      } else {
        gameAudio.playError();
        setScreen('server-error');
      }
    }, connected ? 450 : 850);
  }, []);

  const handleAndroidBack = useCallback(() => {
    gameAudio.playClick();
    if (serverTimerRef.current) {
      window.clearTimeout(serverTimerRef.current);
      serverTimerRef.current = null;
    }
    setScreen((curr) => resolveAndroidBackAction(curr));
  }, []);

  const handleOpenAndroidSettings = useCallback(() => {
    gameAudio.playClick();
    if (serverTimerRef.current) {
      window.clearTimeout(serverTimerRef.current);
      serverTimerRef.current = null;
    }
    setScreen('android-settings');
  }, []);

  // Keyboard shortcuts on Title ('Enter'/'Space' to start) and Mute ('KeyM') + Weapon Keys ('1-5')
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (screenRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handlePlay();
      } else if (e.code === 'KeyM') {
        setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
      } else if (screenRef.current === 'playing' && /^Digit[1-5]$/.test(e.code)) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        setLoadout((prev) => {
          const gid = prev.ownedGuns[idx];
          return gid ? { ...prev, gun: gid } : prev;
        });
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [handlePlay]);

  const handleEquipOrBuyHat = (id: HatId) => {
    gameAudio.playClick();
    let errorMsg: string | undefined;
    setLoadout((prev) => {
      const res = purchaseOrEquipHat(prev, id);
      errorMsg = res.error;
      return res.loadout;
    });
    return errorMsg;
  };

  const handleEquipOrBuyFoot = (id: FootId) => {
    gameAudio.playClick();
    let errorMsg: string | undefined;
    setLoadout((prev) => {
      const res = purchaseOrEquipFoot(prev, id);
      errorMsg = res.error;
      return res.loadout;
    });
    return errorMsg;
  };

  const handleEquipOrBuyGun = (id: GunId) => {
    gameAudio.playClick();
    let errorMsg: string | undefined;
    setLoadout((prev) => {
      const res = purchaseOrEquipGun(prev, id);
      errorMsg = res.error;
      return res.loadout;
    });
    return errorMsg;
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#1f6f32]">
      {/* Isolated 3D WebGL Canvas Mount */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-mount"
        className="fixed inset-0 bottom-11"
      />

      {/* Screen 0: Droid / Android 3.0 Honeycomb Boot Up Animation */}
      {screen === 'boot' && (
        <DroidBootScreen onComplete={() => setScreen('title')} />
      )}

      {/* Screen 1: Main Lobby */}
      {screen === 'title' && (
        <LobbyOverlay
          coins={loadout.coins}
          selectedMap={selectedMap}
          wifi={wifi}
          matchMode={matchMode}
          onSelectMap={(mapId) => {
            gameAudio.playClick();
            setSelectedMap(mapId);
          }}
          onSelectMatchMode={(mode) => {
            gameAudio.playClick();
            setMatchMode(mode);
          }}
          onPlay={handlePlay}
          onOpenStore={() => {
            gameAudio.playClick();
            setStoreTab('hat');
            setScreen('store');
          }}
          onOpenSettings={() => {
            gameAudio.playClick();
            setStoreTab('settings');
            setScreen('store');
          }}
          onOpenAndroidSettings={handleOpenAndroidSettings}
          onTryServer={handleTryServer}
        />
      )}

      {/* Screen 2: Store / Customize Chicken */}
      {screen === 'store' && (
        <StoreModal
          initialTab={storeTab}
          loadout={loadout}
          settings={settings}
          onEquipOrBuyHat={handleEquipOrBuyHat}
          onEquipOrBuyFoot={handleEquipOrBuyFoot}
          onEquipOrBuyGun={handleEquipOrBuyGun}
          onUpdateSettings={setSettings}
          onClose={() => {
            gameAudio.playClick();
            setScreen('title');
          }}
        />
      )}

      {/* Screen 2B: Android 3.0 Honeycomb Settings (Wi-Fi Connection) */}
      {screen === 'android-settings' && (
        <AndroidSettingsModal
          wifi={wifi}
          onToggleWifiEnabled={(enabled) => {
            gameAudio.playClick();
            if (!enabled) {
              setWifi({ enabled: false, connected: false, ssid: null });
              setMatchMode('solo');
              showToast('Wi-Fi turned off');
            } else {
              setWifi((prev) => ({ ...prev, enabled: true }));
            }
          }}
          onConnectNetwork={(ssid) => {
            gameAudio.playCoin();
            setWifi({ enabled: true, connected: true, ssid });
            setMatchMode('bots');
            showToast(`Connected to ${ssid} — Bot Players Ready!`);
          }}
          onDisconnectNetwork={() => {
            gameAudio.playClick();
            setWifi({ enabled: true, connected: false, ssid: null });
            setMatchMode('solo');
            showToast('Wi-Fi disconnected');
          }}
          onOpenServers={handleTryServer}
          onBack={handleAndroidBack}
        />
      )}

      {/* Screen 3A: Server Connecting / Connection Error (when Wi-Fi is off) */}
      {(screen === 'server-connecting' || screen === 'server-error') && (
        <ServerErrorModal
          connecting={screen === 'server-connecting'}
          onRetry={handleTryServer}
          onPlayOffline={handlePlayOfflineSolo}
          onOpenAndroidSettings={handleOpenAndroidSettings}
          onBack={handleAndroidBack}
        />
      )}

      {/* Screen 3B: ChaloApps Server Browser (when Wi-Fi is connected -> Play with Bot Players) */}
      {screen === 'server-browser' && (
        <ServerBrowserModal
          wifiSsid={wifi.ssid ?? 'ChaloNet_5G'}
          selectedMap={selectedMap}
          onJoinBotMatch={handleJoinBotMatch}
          onOpenAndroidSettings={handleOpenAndroidSettings}
          onBack={handleAndroidBack}
        />
      )}

      {/* Screen 4: 3D Gameplay HUD / Pause / Game Over */}
      {(screen === 'playing' || screen === 'paused' || screen === 'gameover') && (
        <GameHUD
          screen={screen}
          hud={hud}
          selectedMap={selectedMap}
          activeGun={loadout.gun}
          ownedGuns={loadout.ownedGuns}
          soundEnabled={settings.soundEnabled}
          onSelectGun={(gunId) => {
            gameAudio.playClick();
            setLoadout((prev) => ({ ...prev, gun: gunId }));
          }}
          onToggleSound={() =>
            setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
          }
          onPause={() => setScreen('paused')}
          onResume={() => setScreen('playing')}
          onRestart={handleRestartCurrent}
          onBackToMenu={() => {
            gameAudio.playClick();
            setScreen('title');
          }}
          onVirtualFire={(firing) => engineRef.current?.setVirtualFire(firing)}
          onVirtualJump={() => engineRef.current?.triggerVirtualJump()}
          onTriggerReload={() => engineRef.current?.triggerReload()}
          onToggleCamera={() => engineRef.current?.toggleCameraView()}
          onSpawnBlock={(kind) => engineRef.current?.spawnBlock(kind)}
        />
      )}

      {/* Non-intrusive Android 3.0 Honeycomb System Toast */}
      {systemToast && (
        <div
          role="status"
          className="fixed bottom-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-lg bg-slate-900/95 border border-slate-700 text-xs font-medium text-slate-200 shadow-lg pointer-events-none"
        >
          {systemToast}
        </div>
      )}

      {/* Fully Down: Android 3.0 Honeycomb SystemUI Bar (hidden during initial Droid boot animation) */}
      {screen !== 'boot' && (
        <AndroidSystemUI
          screen={screen}
          wifi={wifi}
          onBack={handleAndroidBack}
          onOpenAndroidSettings={handleOpenAndroidSettings}
          onDisabledNavAttempt={(label) =>
            showToast(`${label} — Disabled in Android 3.0 Honeycomb`)
          }
        />
      )}
    </main>
  );
}

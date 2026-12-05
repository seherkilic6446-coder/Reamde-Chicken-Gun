export type HatId = 'none' | 'cap' | 'viking' | 'tophat' | 'crown' | 'tactical';
export type FootId = 'claws' | 'sneakers' | 'boots' | 'gold' | 'rocket';
export type GunId = 'pistol' | 'shotgun' | 'ak47' | 'bazooka' | 'laser';
export type MapId = 'chalohouse' | 'base01';

export type AppScreen =
  | 'boot'
  | 'title'
  | 'store'
  | 'android-settings'
  | 'server-connecting'
  | 'server-browser'
  | 'server-error'
  | 'playing'
  | 'paused'
  | 'gameover';

export type StoreTab = 'hat' | 'foot' | 'guns' | 'settings';

export type MatchMode = 'solo' | 'bots';

export type SpawnableBlockKind = 'flat-horizontal' | 'flat-vertical' | 'bomb';

export type EnemyArchetype = 'rusher' | 'sniper' | 'heavy';

export interface WifiNetwork {
  ssid: string;
  security: 'WPA2' | 'Open';
  strength: number; // 1..3
  pingMs: number;
}

export interface WifiState {
  enabled: boolean;
  connected: boolean;
  ssid: string | null;
}

export interface HatItem {
  id: HatId;
  name: string;
  price: number;
  color: string;
  description: string;
}

export interface FootItem {
  id: FootId;
  name: string;
  price: number;
  color: string;
  speedBonus: number;
  description: string;
}

export interface GunItem {
  id: GunId;
  name: string;
  price: number;
  damage: number;
  fireRate: number; // shots per second
  magSize: number;
  reloadTime: number; // seconds
  pellets: number;
  spread: number; // radians
  projectileSpeed: number;
  explosiveRadius?: number;
  color: string;
  role: string;
}

export interface MapMeta {
  id: MapId;
  number: 1 | 2;
  name: string;
  subtitle: string;
  accentColor: string;
  skyColor: string;
  description: string;
}

export interface PlayerLoadout {
  hat: HatId;
  foot: FootId;
  gun: GunId;
  ownedHats: HatId[];
  ownedFoots: FootId[];
  ownedGuns: GunId[];
  coins: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  volume: number; // 0..100
  sensitivity: number; // 10..100
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  reloadProgress: number; // 0..1
  matchMode: MatchMode;
  wave: number;
  enemiesAlive: number;
  kills: number;
  score: number;
  coinsEarned: number;
  damageFlash: number;
  killFeedText: string;
  pointerLocked: boolean;
  elapsedSeconds: number;
  draggingBlock: boolean;
}

export interface Aabb2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

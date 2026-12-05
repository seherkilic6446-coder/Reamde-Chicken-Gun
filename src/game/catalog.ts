import type { FootItem, GunItem, HatItem, MapMeta, PlayerLoadout, GameSettings, WifiNetwork } from './types';

export const HATS: HatItem[] = [
  {
    id: 'none',
    name: 'No Hat',
    price: 0,
    color: '#ef4444',
    description: 'Classic red comb & natural feathers.',
  },
  {
    id: 'cap',
    name: 'Red Cap',
    price: 40,
    color: '#dc2626',
    description: 'Streetwear visor cap for urban skirmishes.',
  },
  {
    id: 'viking',
    name: 'Viking Helm',
    price: 90,
    color: '#94a3b8',
    description: 'Iron horned helmet forged in ChaloApps.',
  },
  {
    id: 'tophat',
    name: 'Gentleman Top Hat',
    price: 120,
    color: '#1e293b',
    description: 'Dapper black cylinder with gold ribbon.',
  },
  {
    id: 'tactical',
    name: 'Tactical Helmet',
    price: 160,
    color: '#4d7c0f',
    description: 'Olive combat shell with night visor.',
  },
  {
    id: 'crown',
    name: 'Rooster Crown',
    price: 250,
    color: '#facc15',
    description: 'Royal gold crown for arena champions.',
  },
];

export const FOOTS: FootItem[] = [
  {
    id: 'claws',
    name: 'Bare Claws',
    price: 0,
    color: '#f59e0b',
    speedBonus: 0,
    description: 'Standard farmyard chicken feet.',
  },
  {
    id: 'sneakers',
    name: 'Red Sneakers',
    price: 50,
    color: '#ef4444',
    speedBonus: 0.08,
    description: 'Canvas kicks with +8% sprint speed.',
  },
  {
    id: 'boots',
    name: 'Combat Boots',
    price: 110,
    color: '#3f3f46',
    speedBonus: 0.14,
    description: 'Heavy-tread boots with +14% mobility.',
  },
  {
    id: 'gold',
    name: 'Gold Greaves',
    price: 180,
    color: '#eab308',
    speedBonus: 0.2,
    description: 'Gleaming armor boots with +20% speed.',
  },
  {
    id: 'rocket',
    name: 'Turbo Thrusters',
    price: 260,
    color: '#38bdf8',
    speedBonus: 0.28,
    description: 'Boosted boots with +28% stride speed.',
  },
];

export const GUNS: GunItem[] = [
  {
    id: 'pistol',
    name: 'Chalo Pistol',
    price: 0,
    damage: 26,
    fireRate: 3.6,
    magSize: 12,
    reloadTime: 1.1,
    pellets: 1,
    spread: 0.015,
    projectileSpeed: 54,
    color: '#475569',
    role: 'Balanced Sidearm',
  },
  {
    id: 'shotgun',
    name: 'Barn Shotgun',
    price: 75,
    damage: 18,
    fireRate: 1.35,
    magSize: 6,
    reloadTime: 1.5,
    pellets: 5,
    spread: 0.11,
    projectileSpeed: 46,
    color: '#78350f',
    role: '5-Pellet Close Spread',
  },
  {
    id: 'ak47',
    name: 'AK-47 Cluck',
    price: 140,
    damage: 22,
    fireRate: 7.5,
    magSize: 28,
    reloadTime: 1.6,
    pellets: 1,
    spread: 0.04,
    projectileSpeed: 64,
    color: '#92400e',
    role: 'Rapid Auto Rifle',
  },
  {
    id: 'bazooka',
    name: 'Egg Bazooka',
    price: 220,
    damage: 85,
    fireRate: 0.85,
    magSize: 4,
    reloadTime: 2.0,
    pellets: 1,
    spread: 0.01,
    projectileSpeed: 32,
    explosiveRadius: 5.5,
    color: '#3f6212',
    role: 'Explosive Blast',
  },
  {
    id: 'laser',
    name: 'Honeycomb Blaster',
    price: 300,
    damage: 34,
    fireRate: 5.2,
    magSize: 20,
    reloadTime: 1.3,
    pellets: 1,
    spread: 0.008,
    projectileSpeed: 82,
    color: '#0284c7',
    role: 'High-Velocity Beam',
  },
];

export const MAPS: MapMeta[] = [
  {
    id: 'chalohouse',
    number: 1,
    name: 'Chalohouse',
    subtitle: 'Farmyard Compound',
    accentColor: '#4ade80',
    skyColor: '#7dd3fc',
    description: 'Wooden farmhouse, red barn, hay bales, pine perimeter & pickup truck.',
  },
  {
    id: 'base01',
    number: 2,
    name: 'Base01',
    subtitle: 'The City Map',
    accentColor: '#38bdf8',
    skyColor: '#93c5fd',
    description: 'Urban asphalt avenues, skyscrapers, cargo containers & street barricades.',
  },
];

export const DEFAULT_LOADOUT: PlayerLoadout = {
  hat: 'none',
  foot: 'claws',
  gun: 'pistol',
  ownedHats: ['none'],
  ownedFoots: ['claws'],
  ownedGuns: ['pistol'],
  coins: 120,
};

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  volume: 70,
  sensitivity: 55,
};

export const WIFI_NETWORKS: WifiNetwork[] = [
  { ssid: 'ChaloNet_5G', security: 'WPA2', strength: 3, pingMs: 24 },
  { ssid: 'Honeycomb_2026_Public', security: 'Open', strength: 2, pingMs: 42 },
  { ssid: 'Farmhouse_Guest', security: 'WPA2', strength: 1, pingMs: 68 },
];

export const BOT_PLAYER_NAMES = [
  'Bot_Cluck',
  'Bot_Feather',
  'Bot_Rooster99',
  'Bot_Chalo',
  'Bot_EggShot',
  'Bot_BarnBoss',
  'Bot_Nugget',
];

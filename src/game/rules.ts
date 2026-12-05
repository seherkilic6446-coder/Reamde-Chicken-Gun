import { FOOTS, GUNS, HATS } from './catalog';
import type {
  Aabb2D,
  AppScreen,
  EnemyArchetype,
  FootId,
  GunId,
  HatId,
  MatchMode,
  PlayerLoadout,
} from './types';

export interface WaveConfig {
  wave: number;
  totalEnemies: number;
  maxConcurrent: number;
  archetypes: EnemyArchetype[];
  speedMultiplier: number;
  hpMultiplier: number;
}

export function getGunById(id: GunId) {
  return GUNS.find((g) => g.id === id) ?? GUNS[0];
}

export function getFootById(id: FootId) {
  return FOOTS.find((f) => f.id === id) ?? FOOTS[0];
}

export function getHatById(id: HatId) {
  return HATS.find((h) => h.id === id) ?? HATS[0];
}

export function purchaseOrEquipHat(
  loadout: PlayerLoadout,
  hatId: HatId
): { loadout: PlayerLoadout; purchased: boolean; error?: string } {
  if (loadout.ownedHats.includes(hatId)) {
    return {
      loadout: { ...loadout, hat: hatId },
      purchased: false,
    };
  }
  const item = getHatById(hatId);
  if (loadout.coins < item.price) {
    return {
      loadout,
      purchased: false,
      error: `Need ${item.price - loadout.coins} more coins`,
    };
  }
  return {
    loadout: {
      ...loadout,
      coins: loadout.coins - item.price,
      ownedHats: [...loadout.ownedHats, hatId],
      hat: hatId,
    },
    purchased: true,
  };
}

export function purchaseOrEquipFoot(
  loadout: PlayerLoadout,
  footId: FootId
): { loadout: PlayerLoadout; purchased: boolean; error?: string } {
  if (loadout.ownedFoots.includes(footId)) {
    return {
      loadout: { ...loadout, foot: footId },
      purchased: false,
    };
  }
  const item = getFootById(footId);
  if (loadout.coins < item.price) {
    return {
      loadout,
      purchased: false,
      error: `Need ${item.price - loadout.coins} more coins`,
    };
  }
  return {
    loadout: {
      ...loadout,
      coins: loadout.coins - item.price,
      ownedFoots: [...loadout.ownedFoots, footId],
      foot: footId,
    },
    purchased: true,
  };
}

export function purchaseOrEquipGun(
  loadout: PlayerLoadout,
  gunId: GunId
): { loadout: PlayerLoadout; purchased: boolean; error?: string } {
  if (loadout.ownedGuns.includes(gunId)) {
    return {
      loadout: { ...loadout, gun: gunId },
      purchased: false,
    };
  }
  const item = getGunById(gunId);
  if (loadout.coins < item.price) {
    return {
      loadout,
      purchased: false,
      error: `Need ${item.price - loadout.coins} more coins`,
    };
  }
  return {
    loadout: {
      ...loadout,
      coins: loadout.coins - item.price,
      ownedGuns: [...loadout.ownedGuns, gunId],
      gun: gunId,
    },
    purchased: true,
  };
}

export function buildWaveConfig(wave: number): WaveConfig {
  const safeWave = Math.max(1, Math.floor(wave));
  const totalEnemies = 4 + (safeWave - 1) * 2;
  const maxConcurrent = Math.min(7, 3 + Math.floor(safeWave / 2));
  const archetypes: EnemyArchetype[] = [];

  for (let i = 0; i < totalEnemies; i++) {
    if (safeWave === 1) {
      archetypes.push(i % 3 === 2 ? 'sniper' : 'rusher');
    } else if (safeWave === 2) {
      if (i % 4 === 3) archetypes.push('heavy');
      else if (i % 2 === 1) archetypes.push('sniper');
      else archetypes.push('rusher');
    } else {
      const mod = i % 5;
      if (mod === 0 || mod === 3) archetypes.push('rusher');
      else if (mod === 1 || mod === 4) archetypes.push('sniper');
      else archetypes.push('heavy');
    }
  }

  return {
    wave: safeWave,
    totalEnemies,
    maxConcurrent,
    archetypes,
    speedMultiplier: Math.min(1.45, 1 + (safeWave - 1) * 0.07),
    hpMultiplier: Math.min(2.0, 1 + (safeWave - 1) * 0.14),
  };
}

export function resolveCircleAabbCollisions(
  x: number,
  z: number,
  radius: number,
  bounds: number,
  colliders: Aabb2D[],
  actorHeight = 0
): { x: number; z: number } {
  let rx = Math.max(-bounds + radius, Math.min(bounds - radius, x));
  let rz = Math.max(-bounds + radius, Math.min(bounds - radius, z));

  for (let i = 0; i < colliders.length; i++) {
    const box = colliders[i];
    if (actorHeight >= box.maxY) continue;
    const closestX = Math.max(box.minX, Math.min(rx, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(rz, box.maxZ));
    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const overlap = radius - dist;
        rx += (dx / dist) * overlap;
        rz += (dz / dist) * overlap;
      } else {
        // Center inside box: push out along nearest edge
        const leftPen = Math.abs(rx - box.minX);
        const rightPen = Math.abs(box.maxX - rx);
        const topPen = Math.abs(rz - box.minZ);
        const bottomPen = Math.abs(box.maxZ - rz);
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) rx = box.minX - radius;
        else if (minPen === rightPen) rx = box.maxX + radius;
        else if (minPen === topPen) rz = box.minZ - radius;
        else rz = box.maxZ + radius;
      }
    }
  }

  rx = Math.max(-bounds + radius, Math.min(bounds - radius, rx));
  rz = Math.max(-bounds + radius, Math.min(bounds - radius, rz));
  return { x: rx, z: rz };
}

export function resolveAndroidBackAction(screen: AppScreen): AppScreen {
  switch (screen) {
    case 'boot':
    case 'store':
    case 'android-settings':
    case 'server-connecting':
    case 'server-browser':
    case 'server-error':
    case 'gameover':
      return 'title';
    case 'playing':
      return 'paused';
    case 'paused':
      return 'playing';
    case 'title':
    default:
      return 'title';
  }
}

export function canJoinServer(wifiConnected: boolean): boolean {
  return wifiConnected;
}

export function resolveMatchMode(
  wifiConnected: boolean,
  requestedMode: MatchMode
): MatchMode {
  if (!wifiConnected) return 'solo';
  return requestedMode;
}

export function computeKillReward(archetype: EnemyArchetype, wave: number): {
  score: number;
  coins: number;
} {
  const baseScore = archetype === 'heavy' ? 180 : archetype === 'sniper' ? 120 : 80;
  const baseCoins = archetype === 'heavy' ? 18 : archetype === 'sniper' ? 12 : 8;
  return {
    score: baseScore + (wave - 1) * 20,
    coins: baseCoins + Math.floor((wave - 1) * 2),
  };
}

export function computeGroundHeight(
  x: number,
  z: number,
  currentY: number,
  platforms: Aabb2D[]
): number {
  let highest = 0;
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (
      x >= p.minX &&
      x <= p.maxX &&
      z >= p.minZ &&
      z <= p.maxZ &&
      currentY >= p.maxY - 0.18 &&
      p.maxY > highest
    ) {
      highest = p.maxY;
    }
  }
  return highest;
}

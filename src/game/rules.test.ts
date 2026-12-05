import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOADOUT } from './catalog';
import {
  buildWaveConfig,
  canJoinServer,
  computeGroundHeight,
  computeKillReward,
  purchaseOrEquipFoot,
  purchaseOrEquipGun,
  purchaseOrEquipHat,
  resolveAndroidBackAction,
  resolveCircleAabbCollisions,
  resolveMatchMode,
} from './rules';

test('store equips owned items for free and deducts coins on new purchases', () => {
  const start = { ...DEFAULT_LOADOUT, coins: 100 };

  const hatRes = purchaseOrEquipHat(start, 'cap'); // price 40
  assert.equal(hatRes.purchased, true);
  assert.equal(hatRes.loadout.coins, 60);
  assert.equal(hatRes.loadout.hat, 'cap');
  assert.ok(hatRes.loadout.ownedHats.includes('cap'));

  // Insufficient funds for rocket foot (260)
  const failFoot = purchaseOrEquipFoot(hatRes.loadout, 'rocket');
  assert.equal(failFoot.purchased, false);
  assert.ok(failFoot.error);
  assert.equal(failFoot.loadout.coins, 60);

  // Equip already owned pistol costs 0
  const equipPistol = purchaseOrEquipGun(hatRes.loadout, 'pistol');
  assert.equal(equipPistol.purchased, false);
  assert.equal(equipPistol.loadout.coins, 60);
  assert.equal(equipPistol.loadout.gun, 'pistol');
});

test('wave config scales enemy count, mix, and stats cleanly', () => {
  const w1 = buildWaveConfig(1);
  const w3 = buildWaveConfig(3);

  assert.equal(w1.totalEnemies, 4);
  assert.ok(w1.archetypes.includes('rusher'));
  assert.ok(w1.archetypes.includes('sniper'));

  assert.equal(w3.totalEnemies, 8);
  assert.ok(w3.archetypes.includes('heavy'));
  assert.ok(w3.speedMultiplier > w1.speedMultiplier);
  assert.ok(w3.hpMultiplier > w1.hpMultiplier);
});

test('circle-vs-AABB collision pushes actor out of obstacle while respecting arena bounds', () => {
  const colliders = [{ minX: 2, maxX: 6, minZ: -2, maxZ: 2, maxY: 4 }];
  const pushed = resolveCircleAabbCollisions(2.1, 0, 0.7, 30, colliders, 0);
  assert.ok(pushed.x <= 1.3001);

  const bounded = resolveCircleAabbCollisions(50, -50, 0.7, 30, colliders, 0);
  assert.equal(bounded.x, 29.3);
  assert.equal(bounded.z, -29.3);
});

test('Android 3 Back navigation routes cleanly across screens', () => {
  assert.equal(resolveAndroidBackAction('boot'), 'title');
  assert.equal(resolveAndroidBackAction('store'), 'title');
  assert.equal(resolveAndroidBackAction('android-settings'), 'title');
  assert.equal(resolveAndroidBackAction('server-browser'), 'title');
  assert.equal(resolveAndroidBackAction('server-error'), 'title');
  assert.equal(resolveAndroidBackAction('server-connecting'), 'title');
  assert.equal(resolveAndroidBackAction('playing'), 'paused');
  assert.equal(resolveAndroidBackAction('paused'), 'playing');
  assert.equal(resolveAndroidBackAction('gameover'), 'title');
  assert.equal(resolveAndroidBackAction('title'), 'title');
});

test('Wi-Fi connection gates Server access and Bot Players mode', () => {
  assert.equal(canJoinServer(false), false);
  assert.equal(canJoinServer(true), true);
  assert.equal(resolveMatchMode(false, 'bots'), 'solo');
  assert.equal(resolveMatchMode(false, 'solo'), 'solo');
  assert.equal(resolveMatchMode(true, 'bots'), 'bots');
  assert.equal(resolveMatchMode(true, 'solo'), 'solo');
});

test('kill rewards scale by enemy archetype and wave', () => {
  const r1 = computeKillReward('rusher', 1);
  const h2 = computeKillReward('heavy', 2);
  assert.ok(h2.score > r1.score);
  assert.ok(h2.coins > r1.coins);
});

test('ground height returns top surface of horizontal block when player is above it', () => {
  const platforms = [{ minX: -2, maxX: 2, minZ: -2, maxZ: 2, maxY: 0.42 }];
  assert.equal(computeGroundHeight(0, 0, 0.5, platforms), 0.42);
  assert.equal(computeGroundHeight(0, 0, 0.0, platforms), 0);
  assert.equal(computeGroundHeight(5, 0, 0.5, platforms), 0);
});

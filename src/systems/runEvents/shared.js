import { randomBetween } from "../../core/MathUtils.js";
import { getWaveForTime } from "../../config/WaveDefinitions.js";
import { getWorldForWave } from "../../config/WorldDefinitions.js";
import { Enemy } from "../../entities/Enemy.js";
import { applyEnemyModifier, ENEMY_MODIFIERS } from "../../config/EnemyModifiers.js";
import { directionBetween } from "../../core/MathUtils.js";
import { wrappedDirectionBetween } from "../../core/WorldWrap.js";
import { GameConfig } from "../../config/GameConfig.js";

export function createEventContext(instance, game, spawner, director) {
  return {
    game,
    spawner,
    director,
    instance,
    instanceId: instance.instanceId,
    intensity: instance.intensity,
    floor: instance.floor,
    state: instance.state,
  };
}

export function spawnEventEnemy(ctx, extra = {}) {
  const { game, spawner } = ctx;
  const wave = getWaveForTime(game.survivalTime);
  const world = getWorldForWave(wave);
  const waveDirector = spawner.getWaveDirector();
  const type = waveDirector.pickEnemyType(game.survivalTime);
  const position = spawner.getSpawnPosition(game.player.position, game.camera);

  const enemy = new Enemy(position.x, position.y, type, {
    healthMultiplier: waveDirector.getHealthMultiplier(game.survivalTime, game.bossDefeatedCount),
    speedMultiplier: waveDirector.getSpeedMultiplier(game.survivalTime),
    enemyPack: world.enemyPack,
    worldId: world.id,
    ...extra,
  });

  game.enemies.push(enemy);
  return enemy;
}

export function pickAllowedModifier(survivalTime) {
  const allowed = Object.keys(ENEMY_MODIFIERS).filter(
    (id) => survivalTime >= (ENEMY_MODIFIERS[id].minTime ?? 0),
  );

  return allowed[Math.floor(Math.random() * allowed.length)] ?? "rusher";
}

export function boostEliteStats(enemy, intensity) {
  const healthBoost = 1.28 + intensity * 0.08;
  const damageBoost = 1.16 + intensity * 0.05;
  const sizeBoost = 1.12 + intensity * 0.02;

  enemy.maxHealth = Math.max(1, Math.round(enemy.maxHealth * healthBoost));
  enemy.health = enemy.maxHealth;
  enemy.damage = Math.max(1, Math.round(enemy.damage * damageBoost));
  enemy.renderSize = Math.max(12, Math.round(enemy.renderSize * sizeBoost));
  enemy.collisionRadius = Math.max(8, Math.round(enemy.collisionRadius * sizeBoost));
  enemy.radius = enemy.collisionRadius;
}

function fleeDirectionFromPlayer(enemy, player) {
  if (GameConfig.world.wrapWorld) {
    const toward = wrappedDirectionBetween(enemy.position, player.position);
    return { x: -toward.x, y: -toward.y };
  }

  const toward = directionBetween(enemy.position, player.position);
  return { x: -toward.x, y: -toward.y };
}

export function createTreasureGoblinController() {
  return function updateTreasureGoblin(enemy, deltaTime, player) {
    const flee = fleeDirectionFromPlayer(enemy, player);
    enemy.velocity.x = flee.x * enemy.speed;
    enemy.velocity.y = flee.y * enemy.speed;
    return true;
  };
}

export function spawnTreasureGoblin(ctx) {
  const { game, spawner, intensity } = ctx;
  const waveDirector = spawner.getWaveDirector();
  const world = getWorldForWave(getWaveForTime(game.survivalTime));
  const angle = randomBetween(0, Math.PI * 2);
  const distance = randomBetween(220, 340);
  const x = game.player.position.x + Math.cos(angle) * distance;
  const y = game.player.position.y + Math.sin(angle) * distance;

  const enemy = new Enemy(x, y, "goblinRunner", {
    healthMultiplier: waveDirector.getHealthMultiplier(game.survivalTime, game.bossDefeatedCount) * 0.55,
    speedMultiplier: waveDirector.getSpeedMultiplier(game.survivalTime) * (1.45 + intensity * 0.08),
    enemyPack: world.enemyPack,
    worldId: world.id,
  });

  enemy.isTreasureGoblin = true;
  enemy.isRunEventEnemy = true;
  enemy.modifierColor = "#ffe09a";
  enemy.controller = createTreasureGoblinController();
  enemy.maxHealth = Math.max(8, Math.round(enemy.maxHealth * 0.7));
  enemy.health = enemy.maxHealth;
  enemy.damage = Math.max(1, Math.round(enemy.damage * 0.75));

  game.enemies.push(enemy);
  game.feedback.emitImpact?.(x, y, "#ffe09a", 8);
  return enemy;
}

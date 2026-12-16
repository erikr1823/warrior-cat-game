import { distanceBetween, randomBetween, clamp } from "../core/MathUtils.js";
import { GameConfig } from "../config/GameConfig.js";
import { getWaveForTime } from "../config/WaveDefinitions.js";
import { getWorldForWave } from "../config/WorldDefinitions.js";
import { Enemy } from "../entities/Enemy.js";
import { WaveDirector } from "./WaveDirector.js";
import { BossDirector } from "./BossDirector.js";
import { RunDirector } from "./RunDirector.js";
import { pickModifierForTime, applyEnemyModifier, ENEMY_MODIFIERS } from "../config/EnemyModifiers.js";
import { isLateGameTime, getLateGameEliteChanceBonus } from "../config/LateGameBiomeDefinitions.js";
import { pickBiomePreferredModifier } from "../config/BiomeEnemyThemes.js";
import { pickEnemySpawn } from "./EnemySpawnDirector.js";
import { applyEnemyRole } from "./EnemyRoleBehaviors.js";
import { roleConflictsWithModifier } from "../config/EnemyRoleDefinitions.js";
import { courtyardPositionBlocked, resolveCourtyardCircle } from "./CourtyardNavigation.js";

export class Spawner {
  constructor(camera) {
    this.camera = camera;
    this.spawnTimer = 0;
    this.nextPack = 7;
    this.followUp = null;
    this.spawnPadding = GameConfig.spawn.padding;
    this.minSpawnDistance = GameConfig.spawn.minSpawnDistance;
    this.waveDirector = new WaveDirector();
    this.bossDirector = new BossDirector(this);
    this.runDirector = new RunDirector(this);
  }

  reset() {
    this.spawnTimer = 0;
    this.nextPack = 7;
    this.followUp = null;
    this.waveDirector.reset();
    this.bossDirector.reset();
    this.runDirector.reset();
  }

  update(deltaTime, game) {
    this.camera = game.camera;
    this.waveDirector.update(game.survivalTime, deltaTime);
    this.bossDirector.update(deltaTime, game);
    this.runDirector.update(deltaTime, game);
    if (game.survivalTime >= this.nextPack) {
      const horizontal = Math.random() < 0.5;
      this.spawnFlank(game, horizontal);
      this.nextPack = game.survivalTime + Math.max(12, 17 - game.survivalTime / 90);
      if (game.survivalTime >= 45 && Math.random() < 0.60) {
        this.followUp = { at: game.survivalTime + 3.5, horizontal: !horizontal };
      }
    } else if (this.followUp && game.survivalTime >= this.followUp.at) {
      if (!game.enemies.some(e => e.isBoss && !e.isDead)) this.spawnFlank(game, this.followUp.horizontal, 3);
      this.followUp = null;
    }
    this.spawnTimer -= deltaTime;

    if (this.spawnTimer > 0) {
      return;
    }

    if (game.enemies.length >= GameConfig.spawn.maxEnemies) {
      this.spawnTimer = GameConfig.spawn.maxEnemyDelay;
      return;
    }

    this.spawnTimer = this.waveDirector.getSpawnInterval(game.survivalTime, game.bossDefeatedCount);
    this.spawnTimer *= game.runEventSpawnIntervalMultiplier ?? 1;
    this.spawnEnemy(game);
  }

  // A broken line presses in from one side. Keep an escape gap, skip dense
  // battles, and never clamp the formation back onto the visible playfield.
  spawnFlank(game, horizontal, size = Math.min(11, 4 + Math.floor(game.survivalTime / 75))) {
    if (game.enemies.length >= GameConfig.spawn.maxEnemies * 0.65) return;
    const camera = game.camera;
    const side = Math.random() < 0.5 ? -1 : 1;
    const gap = Math.floor(size / 2);
    const drift = randomBetween(-100, 100);
    for (let i=0; i<=size && game.enemies.length<GameConfig.spawn.maxEnemies; i++) {
      if (i===gap) continue;
      const cross = (i-size/2)*104 + drift;
      const front = side * (112 + Math.abs(i-gap)*15 + (horizontal ? camera.viewHeight : camera.viewWidth)/2);
      const position = {
        x: camera.position.x + camera.viewWidth/2 + (horizontal ? cross : front),
        y: camera.position.y + camera.viewHeight/2 + (horizontal ? front : cross),
      };
      const bounded = clampSpawnToWorld(position);
      if (position.x!==bounded.x || position.y!==bounded.y ||
        courtyardPositionBlocked(position.x, position.y, 42, game.worldMap.activeWorldId)) continue;
      this.spawnEnemy(game, position);
    }
  }

  spawnEnemy(game, spawnPosition = this.getSpawnPosition(game.player.position, game.camera, game)) {
    const spawn = pickEnemySpawn(game.survivalTime);
    const healthMultiplier = this.waveDirector.getHealthMultiplier(
      game.survivalTime,
      game.bossDefeatedCount,
    );
    const speedMultiplier = this.waveDirector.getSpeedMultiplier(game.survivalTime);
    const world = getWorldForWave(getWaveForTime(game.survivalTime));

    const enemy = new Enemy(spawnPosition.x, spawnPosition.y, spawn.type, {
      healthMultiplier,
      speedMultiplier,
      enemyPack: world.enemyPack,
      worldId: world.id,
    });

    applyEnemyRole(enemy, spawn.role, { floor: spawn.floor, worldId: spawn.worldId });
    this.maybeApplyEliteModifier(enemy, game);
    game.enemies.push(enemy);
  }

  // Gradually introduces elite behavior modifiers as the run goes on, capped so
  // there are never too many special enemies at once.
  maybeApplyEliteModifier(enemy, game) {
    const config = GameConfig.eliteModifiers;

    if (!config || game.survivalTime < config.firstSpawnTime) {
      return;
    }

    let modifiedCount = 0;

    for (const existing of game.enemies) {
      if (existing.isEliteModified && !existing.isDead) {
        modifiedCount += 1;
      }
    }

    if (modifiedCount >= config.maxModifiedEnemies) {
      return;
    }

    const minutes = game.survivalTime / 60;
    let chance = Math.min(config.maxChance, config.baseChance + config.chancePerMinute * minutes);

    if (isLateGameTime(game.survivalTime)) {
      chance = Math.min(config.maxChance + 0.08, chance + getLateGameEliteChanceBonus(game.survivalTime));
    }

    chance += game.worldSimulation?.getRareEnemyChanceBonus?.() ?? 0;

    if (Math.random() >= chance) {
      return;
    }

    if (enemy.role && enemy.role !== "chaser" && enemy.role !== "tank" && Math.random() < 0.72) {
      return;
    }

    const allowed = Object.keys(ENEMY_MODIFIERS).filter(
      (id) =>
        game.survivalTime >= (ENEMY_MODIFIERS[id].minTime ?? 0) &&
        !roleConflictsWithModifier(enemy.role, id),
    );
    let modifierId = null;

    if (isLateGameTime(game.survivalTime)) {
      const world = getWorldForWave(getWaveForTime(game.survivalTime));
      modifierId = pickBiomePreferredModifier(world.id, game.survivalTime, allowed);
    }

    if (!modifierId) {
      modifierId = pickModifierForTime(game.survivalTime);
    }

    if (modifierId) {
      applyEnemyModifier(enemy, modifierId);
    }
  }

  getSpawnPosition(playerPosition, camera, game = null) {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const position = this.getOffscreenSpawnPosition(playerPosition, camera);

      if (distanceBetween(position, playerPosition) < this.minSpawnDistance) {
        continue;
      }

      const worldId = game?.worldMap?.activeWorldId;

      if (!courtyardPositionBlocked(position.x, position.y, 36, worldId)) {
        return position;
      }
    }

    const fallback = this.getOffscreenSpawnPosition(playerPosition, camera);
    resolveCourtyardCircle(fallback, 36, game?.worldMap?.activeWorldId);
    return fallback;
  }

  getOffscreenSpawnPosition(playerPosition, camera) {
    const halfWidth = camera.viewWidth / 2;
    const halfHeight = camera.viewHeight / 2;
    const side = Math.floor(Math.random() * 4);
    let x = playerPosition.x;
    let y = playerPosition.y;

    if (side === 0) {
      x += randomBetween(-halfWidth, halfWidth);
      y -= halfHeight + this.spawnPadding;
    } else if (side === 1) {
      x += halfWidth + this.spawnPadding;
      y += randomBetween(-halfHeight, halfHeight);
    } else if (side === 2) {
      x += randomBetween(-halfWidth, halfWidth);
      y += halfHeight + this.spawnPadding;
    } else {
      x -= halfWidth + this.spawnPadding;
      y += randomBetween(-halfHeight, halfHeight);
    }

    return clampSpawnToWorld({ x, y });
  }

  getWaveDirector() {
    return this.waveDirector;
  }

  getBossDirector() {
    return this.bossDirector;
  }

  getRunDirector() {
    return this.runDirector;
  }
}

function clampSpawnToWorld(position) {
  if (GameConfig.world.endless) return position;
  const bounds = GameConfig.world.bounds;
  const margin = 80;

  return {
    x: clamp(position.x, bounds.minX + margin, bounds.maxX - margin),
    y: clamp(position.y, bounds.minY + margin, bounds.maxY - margin),
  };
}

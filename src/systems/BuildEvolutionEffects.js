import { distanceBetween } from "../core/MathUtils.js";
import { getEvolutionRankScaling } from "../config/BuildEvolutionDefinitions.js";
import { GameConfig } from "../config/GameConfig.js";
import { applyBurn, applyPoison, applySlow } from "./BuildEvolutionSystem.js";
import { applyFreeze, applyPlayerHeal } from "./BuildFamilyEffects.js";

let damageEnemyFn = null;

export let applyStatusDamage;

export function bindBuildEvolutionDamageEnemy(fn, statusFn) {
  damageEnemyFn = fn;
  applyStatusDamage = statusFn;
}

export function strikeEvolutionDamage(game, enemy, damage) {
  damageEnemyFn?.(game, enemy, Math.max(1, Math.round(damage)));
}

function getPassiveRank(game, id) {
  return game.passiveSystem?.getLevel(id) ?? 0;
}

function hasEvolution(game, id) {
  return game.buildEvolutionSystem?.has(id) ?? false;
}

function getEvolutionRank(game, id) {
  return game.buildEvolutionSystem?.getRank(id) ?? 0;
}

export function computeCrit(game, enemy, damage) {
  const baseRatio = GameConfig.feel?.critDamageRatio ?? 0.28;
  const clawsRank = getPassiveRank(game, "criticalClaws");
  const blessingBonus = game.runBlessingModifiers?.critThresholdBonus ?? 0;
  const thresholdRatio = Math.max(0.1, baseRatio - clawsRank * 0.008 - blessingBonus);

  return damage >= Math.max(10, enemy.maxHealth * thresholdRatio);
}

export function onBuildEvolutionHit(game, enemy, damage, isCrit) {
  applyIngredientHitEffects(game, enemy, damage, isCrit);
  applyEvolvedHitEffects(game, enemy, damage, isCrit);
}

export function onBuildEvolutionKill(game, enemy) {
  const lifeStealRank = getPassiveRank(game, "lifeSteal");
  const shadowRank = hasEvolution(game, "shadowForm") ? getEvolutionRank(game, "shadowForm") : 0;

  if (lifeStealRank > 0 && !(game.player.drainCooldown>0)) {
    game.player.drainCooldown=0.55;
    const heal = Math.max(1, Math.round(1.2 + lifeStealRank * 0.35));
    applyPlayerHeal(game, heal);
  }

  if (shadowRank > 0) {
    const scaling = getEvolutionRankScaling("shadowForm", shadowRank);

    if (enemy.isEliteModified || enemy.isElite || enemy.isBoss) {
      game.buildEvolutionSystem.state.shadowEliteBuff =
        scaling.eliteBuffDuration ?? 3.5;
      game.buildEvolutionSystem.state.shadowVeil = scaling.veilDuration ?? 0.35;
      game.feedback.spawnBurst?.(enemy.position.x, enemy.position.y, "#b06cff", 12);
    } else {
      const heal = Math.max(1, Math.round(enemy.maxHealth * (scaling.lifeSteal ?? 0.04)));
      applyPlayerHeal(game, heal);
      game.buildEvolutionSystem.state.shadowVeil = scaling.veilDuration ?? 0.35;
      game.feedback.spawnBurst?.(enemy.position.x, enemy.position.y, "#b06cff", 8);
    }
  }
}

export function getShadowFormDodgeBonus(game) {
  if (!hasEvolution(game, "shadowForm")) {
    return 0;
  }

  const buff = game.buildEvolutionSystem?.state?.shadowEliteBuff ?? 0;

  if (buff <= 0) {
    return 0;
  }

  const scaling = getEvolutionRankScaling("shadowForm", getEvolutionRank(game, "shadowForm"));
  return scaling.eliteDodgeBonus ?? 0.1;
}

export function getShadowFormSpeedMultiplier(game) {
  const buff = game.buildEvolutionSystem?.state?.shadowEliteBuff ?? 0;

  if (buff <= 0 || !hasEvolution(game, "shadowForm")) {
    return 1;
  }

  const scaling = getEvolutionRankScaling("shadowForm", getEvolutionRank(game, "shadowForm"));
  return scaling.eliteSpeedMult ?? 1.1;
}

export function getShadowFormDamageMultiplier(game) {
  const buff = game.buildEvolutionSystem?.state?.shadowEliteBuff ?? 0;

  if (buff <= 0 || !hasEvolution(game, "shadowForm")) {
    return 1;
  }

  const scaling = getEvolutionRankScaling("shadowForm", getEvolutionRank(game, "shadowForm"));
  return scaling.eliteDamageMult ?? 1.15;
}

export function getPlayerDamageReduction(game) {
  const shadowRank = hasEvolution(game, "shadowForm") ? getEvolutionRank(game, "shadowForm") : 0;

  if (shadowRank <= 0) {
    return 1;
  }

  const scaling = getEvolutionRankScaling("shadowForm", shadowRank);
  const veil = game.buildEvolutionSystem?.state?.shadowVeil ?? 0;
  const baseReduction = scaling.damageReduction ?? 0.08;

  if (veil > 0) {
    return Math.max(0.55, 1 - baseReduction - 0.12);
  }

  return Math.max(0.72, 1 - baseReduction * 0.45);
}

export function applyBuildEvolutionEffects(_game, _evolutionId, _rank) {
  // Evolved powers are read live from rank — no persistent stat mutation needed.
}

function applyIngredientHitEffects(game, enemy, damage, isCrit) {
  const fireRank = getPassiveRank(game, "firePaw");

  if (fireRank > 0 && Math.random() < 0.08 + fireRank * 0.004) {
    applyBurn(enemy, 1 + fireRank * 0.12, 1.4 + fireRank * 0.04, game);
    game.feedback.spawnBurst?.(enemy.position.x, enemy.position.y, "#ff7848", 4);
  }

  const frostRank = getPassiveRank(game, "frostFang");

  if (frostRank > 0 && Math.random() < 0.1 + frostRank * 0.003) {
    applySlow(enemy, Math.min(0.35, 0.08 + frostRank * 0.006), 0.8 + frostRank * 0.03, game);
  }

  const poisonRank = getPassiveRank(game, "poisonRelic");

  if (poisonRank > 0 && Math.random() < 0.12 + poisonRank * 0.004) {
    applyPoison(enemy, 0.8 + poisonRank * 0.1, 1.6 + poisonRank * 0.04, game);
  }

  const chainRank = getPassiveRank(game, "chainChance");

  if (chainRank > 0 && Math.random() < 0.04 + chainRank * 0.003) {
    chainToNearbyEnemy(game, enemy, damage * (0.18 + chainRank * 0.008), 110 + chainRank * 2, 1);
  }

  if (isCrit && getPassiveRank(game, "lightningClaw") > 0) {
    const clawRank = getPassiveRank(game, "lightningClaw");
    game.feedback.spawnBurst?.(enemy.position.x, enemy.position.y, "#ffe09a", 5);
    chainToNearbyEnemy(game, enemy, damage * (0.12 + clawRank * 0.006), 90 + clawRank * 2, 1);
  }
}

function applyEvolvedHitEffects(game, enemy, damage, isCrit) {
  if (hasEvolution(game, "infernoClaws")) {
    const rank = getEvolutionRank(game, "infernoClaws");
    const scaling = getEvolutionRankScaling("infernoClaws", rank);
    const roll = isCrit ? 1 : Math.random();

    if (roll < (scaling.igniteChance ?? 0.4)) {
      applyBurn(enemy, scaling.burnDamage ?? 2, scaling.burnDuration ?? 2, game);
      game.feedback.spawnBurst?.(enemy.position.x, enemy.position.y, "#ff7848", isCrit ? 10 : 6);
      explodeBurn(game, enemy, scaling);
    }
  }

  if (hasEvolution(game, "blizzardFang")) {
    const rank = getEvolutionRank(game, "blizzardFang");
    const scaling = getEvolutionRankScaling("blizzardFang", rank);

    if (Math.random() < 0.22) {
      applySlow(enemy, scaling.slowStrength ?? 0.25, scaling.slowDuration ?? 1.5, game);
      pulseFrostBurst(game, enemy, scaling);
    }
  }

  if (isCrit && hasEvolution(game, "thunderstorm")) {
    const rank = getEvolutionRank(game, "thunderstorm");
    const scaling = getEvolutionRankScaling("thunderstorm", rank);
    chainToNearbyEnemy(
      game,
      enemy,
      damage * (scaling.chainDamage ?? 0.4),
      scaling.chainRadius ?? 150,
      scaling.chainCount ?? 2,
    );
    game.feedback.spawnBurst?.(enemy.position.x, enemy.position.y, "#ffe09a", 12);
    game.startScreenShake?.(4, 0.1);
  }
}

function explodeBurn(game, source, scaling) {
  const radius = scaling.explodeRadius ?? 72;
  const damage = Math.round(scaling.explodeDamage ?? 8);
  const spreadChance = scaling.spreadChance ?? 0.25;

  for (const enemy of game.enemies) {
    if (enemy.isDead || enemy === source) {
      continue;
    }

    const dist = distanceBetween(source.position, enemy.position);

    if (dist > radius) {
      continue;
    }

    strikeEvolutionDamage(game, enemy, damage);

    if (Math.random() < spreadChance) {
      applyBurn(enemy, scaling.burnDamage ?? 2, (scaling.burnDuration ?? 2) * 0.75, game);
    }
  }
}

function pulseFrostBurst(game, source, scaling) {
  const radius = scaling.burstRadius ?? 64;

  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    const dist = distanceBetween(source.position, enemy.position);

    if (dist > radius) {
      continue;
    }

    applySlow(enemy, scaling.slowStrength ?? 0.2, scaling.slowDuration ?? 1.2, game);

    if (Math.random() < (scaling.freezeChance ?? 0.12)) {
      applyFreeze(enemy, scaling.freezeDuration ?? 0.9, game);
    }
  }

  game.feedback.spawnBurst?.(source.position.x, source.position.y, "#9ad8ff", 8);
}

function chainToNearbyEnemy(game, sourceEnemy, damage, radius, maxChains) {
  const visited = new Set([sourceEnemy]);
  let current = sourceEnemy;
  let chainsLeft = maxChains;

  while (chainsLeft > 0) {
    let nearest = null;
    let nearestDist = radius + 1;

    for (const enemy of game.enemies) {
      if (enemy.isDead || visited.has(enemy)) {
        continue;
      }

      const dist = distanceBetween(current.position, enemy.position);

      if (dist <= radius && dist < nearestDist) {
        nearest = enemy;
        nearestDist = dist;
      }
    }

    if (!nearest) {
      break;
    }

    visited.add(nearest);
    damageEnemyFn?.(game, nearest, Math.max(1, Math.round(damage)));
    game.feedback.spawnBurst?.(nearest.position.x, nearest.position.y, "#ffe09a", 4);
    current = nearest;
    chainsLeft -= 1;
    damage *= 0.82;
  }
}

export function getBuildEvolutionPlayerTint(game) {
  if (hasEvolution(game, "shadowForm")) {
    const eliteBuff = game.buildEvolutionSystem?.state?.shadowEliteBuff ?? 0;
    return { alpha: eliteBuff > 0 ? 0.68 : 0.78, color: "#6a4cff" };
  }

  if (hasEvolution(game, "spiritPack")) {
    return { alpha: 0.9, color: "#7ee787" };
  }

  if (hasEvolution(game, "infernoClaws")) {
    return { alpha: 0.92, color: "#ff7848" };
  }

  if (hasEvolution(game, "venomTrail") && game.player.isMoving) {
    return { alpha: 0.88, color: "#61e37c" };
  }

  return null;
}

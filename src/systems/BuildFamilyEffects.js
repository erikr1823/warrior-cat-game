import { distanceBetween } from "../core/MathUtils.js";
import { getMilestoneBonus } from "../config/BuildFamilyMilestoneDefinitions.js";
import { applyBurn, applyPoison, applySlow } from "./BuildEvolutionSystem.js";

let damageEnemyFn = null;

export function bindBuildFamilyDamageEnemy(fn) {
  damageEnemyFn = fn;
}

export function createBuildFamilyEffectState() {
  return {
    meteorCooldown: 0,
    bloodNovaCooldown: 0,
    healingAccumulator: 0,
    overhealShield: 0,
    bloodRageTime: 0,
    shadowFormTime: 0,
    cloneTimer: 10,
    clone: null,
    blizzardTimer: 2.5,
    stormTimer: 18,
    toxicCloudTimer: 0,
    vineTimer: 6,
    wolves: [],
  };
}

function getState(game) {
  return game.buildFamilySystem?.state;
}

function hasBonus(game, bonusId) {
  const bonus = getMilestoneBonus(bonusId);

  if (!bonus) {
    return false;
  }

  return game.buildFamilySystem?.isBonusUnlocked(game, bonus) ?? false;
}

function getParams(game, bonusId) {
  const bonus = getMilestoneBonus(bonusId);

  if (!bonus || !hasBonus(game, bonusId)) {
    return {};
  }

  return bonus.params ?? {};
}

export function modifyBurnApply(game, damage, duration) {
  return { damage, duration };
}

export function modifyPoisonApply(game, damage, duration) {
  return { damage, duration };
}

export function modifySlowDuration(game, duration) {
  if (!hasBonus(game, "frost_r5_slow")) {
    return duration;
  }

  const mult = getParams(game, "frost_r5_slow").slowDurationMult ?? 1.3;
  return duration * mult;
}

export function onSlowApplied(game, enemy) {
  if (!hasBonus(game, "frost_r15_freeze")) {
    return;
  }

  const { freezeChance = 0.18, freezeDuration = 1.1 } = getParams(game, "frost_r15_freeze");

  if (Math.random() < freezeChance) {
    applyFreeze(enemy, freezeDuration, game);
  }
}

export function applyFreeze(enemy, duration, game = null) {
  const wasFrozen = (enemy.frozenTime ?? 0) > 0;

  if (!enemy.baseSpeed) {
    enemy.baseSpeed = enemy.speed;
  }

  enemy.frozenTime = Math.max(enemy.frozenTime ?? 0, duration);
  enemy.speed = 0;

  if (game?.questSystem && !wasFrozen) {
    game.questSystem.onEnemyFrozen();
  }
}

function getBurnDamageMultiplier(game) {
  if (!hasBonus(game, "fire_r5_burn")) {
    return 1;
  }

  return getParams(game, "fire_r5_burn").burnDamageMult ?? 1.35;
}

function getPoisonDamageMultiplier(game) {
  if (!hasBonus(game, "poison_r5_damage")) {
    return 1;
  }

  return getParams(game, "poison_r5_damage").poisonDamageMult ?? 1.35;
}

export function onBurnTick(game, enemy) {
  const dps = (enemy.burnDps ?? 1) * getBurnDamageMultiplier(game);

  if (!hasBonus(game, "fire_r15_spread")) {
    return dps;
  }

  const { spreadChance = 0.22, spreadRadius = 88 } = getParams(game, "fire_r15_spread");

  if (Math.random() < spreadChance) {
    spreadBurnToNearby(game, enemy, spreadRadius, enemy.burnDps ?? 1, enemy.burnTime ?? 1);
  }

  if (hasBonus(game, "fire_r50_meteor")) {
    tryMeteorStrike(game, enemy);
  }

  return dps;
}

export function onPoisonTick(game, enemy) {
  return (
    (enemy.poisonDps ?? 1)
    * getPoisonDamageMultiplier(game)
    * (game.runModifiers?.poisonDamageMultiplier ?? 1)
  );
}

function spreadBurnToNearby(game, source, radius, damage, duration) {
  for (const enemy of game.enemies) {
    if (enemy.isDead || enemy === source) {
      continue;
    }

    if (distanceBetween(source.position, enemy.position) <= radius) {
      applyBurn(enemy, damage * 0.75, duration * 0.8, game);
      return;
    }
  }
}

function tryMeteorStrike(game, enemy) {
  const state = getState(game);

  if (!state || state.meteorCooldown > 0) {
    return;
  }

  const { meteorChance = 0.16, meteorDamage = 28, meteorCooldown = 1.4 } = getParams(
    game,
    "fire_r50_meteor",
  );

  if (Math.random() >= meteorChance) {
    return;
  }

  state.meteorCooldown = meteorCooldown;
  damageEnemyFn?.(game, enemy, meteorDamage);
  game.feedback.spawnBurst?.(enemy.position.x, enemy.position.y, "#ff7848", 14);
}

export function onBuildFamilyHit(game, enemy, damage, isCrit) {
  if (hasBonus(game, "lightning_r5_chain")) {
    const { chainChance = 0.1, chainDamageRatio = 0.22, chainRadius = 95, chainCount = 1 } =
      getParams(game, "lightning_r5_chain");

    if (Math.random() < chainChance) {
      chainLightning(game, enemy, damage * chainDamageRatio, chainRadius, chainCount);
    }
  }

  if (
    isCrit
    && hasBonus(game, "lightning_r15_crit")
    && Math.random() < (getParams(game, "lightning_r15_crit").critChainChance ?? 0.35)
  ) {
    const params = getParams(game, "lightning_r15_crit");
    chainLightning(
      game,
      enemy,
      damage * (params.critChainDamageRatio ?? 0.3),
      params.chainRadius ?? 110,
      params.chainCount ?? 1,
    );
  }
}

function getBonusChainCount(game) {
  if (!hasBonus(game, "lightning_r30_bounce")) {
    return 0;
  }

  return getParams(game, "lightning_r30_bounce").bonusChainCount ?? 1;
}

function chainLightning(game, sourceEnemy, damage, radius, maxChains) {
  const visited = new Set([sourceEnemy]);
  let current = sourceEnemy;
  let chainsLeft = maxChains + getBonusChainCount(game);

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

export function onBuildFamilyEnemyDeath(game, enemy) {
  if (hasBonus(game, "frost_r30_shatter") && (enemy.frozenTime > 0 || enemy.slowTime > 0)) {
    const { shatterRadius = 95, shatterDamage = 18 } = getParams(game, "frost_r30_shatter");
    pulseAreaDamage(game, enemy.position.x, enemy.position.y, shatterRadius, shatterDamage, "#9ad8ff");
  }

  if (hasBonus(game, "poison_r15_spread") && enemy.poisonTime > 0) {
    const { spreadRadius = 92, poisonDamage = 1.4, poisonDuration = 2.2 } = getParams(
      game,
      "poison_r15_spread",
    );

    for (const other of game.enemies) {
      if (other.isDead || other === enemy) {
        continue;
      }

      if (distanceBetween(enemy.position, other.position) <= spreadRadius) {
        applyPoison(other, poisonDamage, poisonDuration, game);
      }
    }
  }

  if (hasBonus(game, "fire_r30_elite_explosion") && (enemy.isEliteModified || enemy.isElite)) {
    const { explosionRadius = 110, explosionDamage = 22 } = getParams(game, "fire_r30_elite_explosion");
    pulseAreaDamage(
      game,
      enemy.position.x,
      enemy.position.y,
      explosionRadius,
      explosionDamage,
      "#ff7848",
    );
  }

  if (hasBonus(game, "shadow_r50_form") && (enemy.isEliteModified || enemy.isElite)) {
    const state = getState(game);
    const { formDuration = 5 } = getParams(game, "shadow_r50_form");

    if (state) {
      state.shadowFormTime = Math.max(state.shadowFormTime, formDuration);
    }

    game.feedback.spawnBurst?.(enemy.position.x, enemy.position.y, "#b06cff", 16);
  }
}

function pulseAreaDamage(game, x, y, radius, damage, color) {
  game.feedback.spawnBurst?.(x, y, color, 10);

  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    const dx = enemy.position.x - x;
    const dy = enemy.position.y - y;

    if (dx * dx + dy * dy <= radius * radius) {
      damageEnemyFn?.(game, enemy, damage);
    }
  }
}

export function getBuildFamilyDamageMultiplier(game) {
  const state = getState(game);
  let multiplier = 1;

  if (state?.bloodRageTime > 0 && hasBonus(game, "blood_r30_rage")) {
    multiplier *= getParams(game, "blood_r30_rage").rageDamageMult ?? 1.2;
  }

  if (game.legendaryRelicSystem?.owns("moonfireCrown")) {
    const fireRank = game.buildFamilySystem?.getTotalRankForFamily(game, "fire") ?? 0;
    const shadowRank = game.buildFamilySystem?.getTotalRankForFamily(game, "shadow") ?? 0;

    if (fireRank > 0 || shadowRank > 0) {
      multiplier *= game.legendaryRelicSystem.getElementalDamageMultiplier();
    }
  }

  return multiplier;
}

export function getBuildFamilyDamageTakenMultiplier(game) {
  const state = getState(game);

  if (state?.shadowFormTime > 0 && hasBonus(game, "shadow_r50_form")) {
    const reduction = getParams(game, "shadow_r50_form").formDamageReduction ?? 0.22;
    return Math.max(0.55, 1 - reduction);
  }

  return 1;
}

export function getPoisonedEnemyDamageMultiplier(game, enemy) {
  if (!hasBonus(game, "poison_r30_weaken") || (enemy.poisonTime ?? 0) <= 0) {
    return 1;
  }

  const reduction = getParams(game, "poison_r30_weaken").enemyDamageReduction ?? 0.15;
  return 1 - reduction;
}

export function tryBuildFamilyDodge(game) {
  if (!hasBonus(game, "shadow_r5_dodge")) {
    return false;
  }

  const chance = getParams(game, "shadow_r5_dodge").dodgeChance ?? 0.08;

  if (Math.random() >= chance) {
    return false;
  }

  game.feedback.spawnBurst?.(game.player.position.x, game.player.position.y, "#b06cff", 6);

  if (hasBonus(game, "shadow_r30_slash")) {
    const { slashRadius = 88, slashDamage = 14 } = getParams(game, "shadow_r30_slash");
    pulseAreaDamage(
      game,
      game.player.position.x,
      game.player.position.y,
      slashRadius,
      slashDamage,
      "#b06cff",
    );
  }

  return true;
}

export function applyBuildFamilyThorns(game, enemy, damageTaken) {
  if (!hasBonus(game, "nature_r15_thorns")) {
    return;
  }

  const ratio = getParams(game, "nature_r15_thorns").thornsRatio ?? 0.25;
  const reflected = Math.max(1, Math.round(damageTaken * ratio));
  damageEnemyFn?.(game, enemy, reflected);
  game.feedback.spawnBurst?.(enemy.position.x, enemy.position.y, "#7ee787", 4);
}

export function applyPlayerHeal(game, amount) {
  if(game.player.downed)return 0;
  if (!amount || amount <= 0) {
    return 0;
  }

  let healAmount = amount;

  if (hasBonus(game, "blood_r5_heal")) {
    healAmount *= getParams(game, "blood_r5_heal").healMult ?? 1.25;
  }

  if (hasBonus(game, "nature_r5_heal")) {
    healAmount *= getParams(game, "nature_r5_heal").healMult ?? 1.2;
  }

  healAmount = Math.max(1, Math.round(healAmount * (game.runModifiers?.healingMultiplier ?? 1)));
  const player = game.player;
  if(game.combat && game.state==="playing" && amount<=10 && !game.subBiomeSystem.stash){
    healAmount=game.combat.hunt.heal(healAmount);
    if(!healAmount)return 0;
  }
  const missing = player.maxHealth - player.health;
  const healedToHp = Math.min(missing, healAmount);
  player.health += healedToHp;

  let overheal = healAmount - healedToHp;
  const state = getState(game);

  if (overheal > 0 && hasBonus(game, "blood_r15_shield") && state) {
    const cap = Math.round(player.maxHealth * (getParams(game, "blood_r15_shield").overhealShieldRatio ?? 0.2));
    state.overhealShield = Math.min(cap, state.overhealShield + overheal);
  }

  if (state) {
    state.healingAccumulator += healAmount;

    if (hasBonus(game, "blood_r50_nova")) {
      const threshold = getParams(game, "blood_r50_nova").healThreshold ?? 80;

      if (state.healingAccumulator >= threshold && state.bloodNovaCooldown <= 0) {
        triggerBloodNova(game);
        state.healingAccumulator = 0;
      }
    }
  }

  return healAmount;
}

function triggerBloodNova(game) {
  const state = getState(game);
  const params = getParams(game, "blood_r50_nova");
  const radius = params.novaRadius ?? 120;
  const damage = params.novaDamage ?? 24;

  state.bloodNovaCooldown = params.novaCooldown ?? 8;
  pulseAreaDamage(game, game.player.position.x, game.player.position.y, radius, damage, "#ff7ab8");
}

export function onPlayerDamaged(game) {
  const state = getState(game);

  if (!state || !hasBonus(game, "blood_r30_rage")) {
    return;
  }

  state.bloodRageTime = getParams(game, "blood_r30_rage").rageDuration ?? 4;
}

export function absorbDamageWithShield(game, damage) {
  const state = getState(game);

  if (!state || state.overhealShield <= 0) {
    return damage;
  }

  const absorbed = Math.min(state.overhealShield, damage);
  state.overhealShield -= absorbed;
  return damage - absorbed;
}

export function updateBuildFamilyEffects(game, deltaTime) {
  const state = getState(game);

  if (!state) {
    return;
  }

  state.meteorCooldown = Math.max(0, state.meteorCooldown - deltaTime);
  state.bloodNovaCooldown = Math.max(0, state.bloodNovaCooldown - deltaTime);
  state.bloodRageTime = Math.max(0, state.bloodRageTime - deltaTime);
  state.shadowFormTime = Math.max(0, state.shadowFormTime - deltaTime);

  tickFrozenEnemies(game, deltaTime);
  updateBlizzardAura(game, state, deltaTime);
  updateThunderstorm(game, state, deltaTime);
  updateToxicCloud(game, state, deltaTime);
  updateVines(game, state, deltaTime);
  updateShadowClone(game, state, deltaTime);
  updateSpiritWolves(game, state, deltaTime);
}

function tickFrozenEnemies(game, deltaTime) {
  for (const enemy of game.enemies) {
    if (enemy.isDead || (enemy.frozenTime ?? 0) <= 0) {
      continue;
    }

    enemy.frozenTime -= deltaTime;

    if (enemy.frozenTime <= 0) {
      enemy.speed = enemy.baseSpeed ?? enemy.speed;
    }
  }

  for (const enemy of game.enemies) {
    if (enemy.isDead || (enemy.rootTime ?? 0) <= 0) {
      continue;
    }

    enemy.rootTime -= deltaTime;
    enemy.speed = 0;

    if (enemy.rootTime <= 0) {
      enemy.speed = enemy.baseSpeed ?? enemy.speed;
    }
  }
}

function updateBlizzardAura(game, state, deltaTime) {
  if (!hasBonus(game, "frost_r50_blizzard")) {
    return;
  }

  const params = getParams(game, "frost_r50_blizzard");
  state.blizzardTimer -= deltaTime;

  if (state.blizzardTimer > 0) {
    return;
  }

  state.blizzardTimer = params.blizzardInterval ?? 3.8;
  const radius = params.blizzardRadius ?? 105;
  const { x, y } = game.player.position;

  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    const dx = enemy.position.x - x;
    const dy = enemy.position.y - y;

    if (dx * dx + dy * dy <= radius * radius) {
      applySlow(enemy, params.slowStrength ?? 0.22, params.slowDuration ?? 1.4, game);
    }
  }

  game.feedback.spawnBurst?.(x, y, "#9ad8ff", 8);
}

function updateThunderstorm(game, state, deltaTime) {
  if (!hasBonus(game, "lightning_r50_storm")) {
    return;
  }

  const params = getParams(game, "lightning_r50_storm");
  state.stormTimer -= deltaTime;

  if (state.stormTimer > 0) {
    return;
  }

  state.stormTimer = params.stormInterval ?? 20;
  const living = game.enemies.filter((enemy) => !enemy.isDead);
  const strikes = params.stormStrikes ?? 5;
  const damage = params.stormDamage ?? 16;

  for (let index = 0; index < strikes && living.length > 0; index += 1) {
    const pick = living[Math.floor(Math.random() * living.length)];
    damageEnemyFn?.(game, pick, damage);
    game.feedback.spawnBurst?.(pick.position.x, pick.position.y, "#ffe09a", 6);
  }
}

function updateToxicCloud(game, state, deltaTime) {
  if (!hasBonus(game, "poison_r50_cloud") || !game.player.isMoving) {
    return;
  }

  const params = getParams(game, "poison_r50_cloud");
  state.toxicCloudTimer -= deltaTime;

  if (state.toxicCloudTimer > 0) {
    return;
  }

  state.toxicCloudTimer = params.cloudInterval ?? 0.38;
  const radius = params.cloudRadius ?? 54;
  const { x, y } = game.player.position;

  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    const dx = enemy.position.x - x;
    const dy = enemy.position.y - y;

    if (dx * dx + dy * dy <= radius * radius) {
      applyPoison(enemy, params.poisonDamage ?? 1.6, params.poisonDuration ?? 2, game);
    }
  }

  game.feedback.spawnBurst?.(x, y, "#61e37c", 3);
}

function updateVines(game, state, deltaTime) {
  if (!hasBonus(game, "nature_r30_vines")) {
    return;
  }

  state.vineTimer -= deltaTime;

  if (state.vineTimer > 0) {
    return;
  }

  const params = getParams(game, "nature_r30_vines");
  state.vineTimer = params.vineInterval ?? 8;
  const radius = params.vineRadius ?? 130;
  let nearest = null;
  let nearestDist = radius + 1;

  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    const dist = distanceBetween(game.player.position, enemy.position);

    if (dist <= radius && dist < nearestDist) {
      nearest = enemy;
      nearestDist = dist;
    }
  }

  if (!nearest) {
    return;
  }

  if (!nearest.baseSpeed) {
    nearest.baseSpeed = nearest.speed;
  }

  nearest.rootTime = Math.max(nearest.rootTime ?? 0, params.rootDuration ?? 1.2);
  nearest.speed = 0;
  game.feedback.spawnBurst?.(nearest.position.x, nearest.position.y, "#7ee787", 5);
}

function updateShadowClone(game, state, deltaTime) {
  if (!hasBonus(game, "shadow_r15_clone")) {
    state.clone = null;
    return;
  }

  const params = getParams(game, "shadow_r15_clone");

  if (state.clone) {
    state.clone.life -= deltaTime;
    state.clone.attackTimer -= deltaTime;

    if (state.clone.attackTimer <= 0) {
      state.clone.attackTimer = 0.7;
      pulseAreaDamage(
        game,
        state.clone.x,
        state.clone.y,
        params.cloneRadius ?? 62,
        params.cloneDamage ?? 10,
        "#b06cff",
      );
    }

    if (state.clone.life <= 0) {
      state.clone = null;
    }

    return;
  }

  state.cloneTimer -= deltaTime;

  if (state.cloneTimer > 0) {
    return;
  }

  state.cloneTimer = params.cloneInterval ?? 14;
  state.clone = {
    x: game.player.position.x,
    y: game.player.position.y,
    life: params.cloneDuration ?? 5,
    attackTimer: 0.35,
  };
  game.feedback.spawnBurst?.(state.clone.x, state.clone.y, "#b06cff", 8);
}

function updateSpiritWolves(game, state, deltaTime) {
  if (!hasBonus(game, "nature_r50_wolves")) {
    state.wolves = [];
    return;
  }

  const params = getParams(game, "nature_r50_wolves");
  const wolfCount = params.wolfCount ?? 2;

  while (state.wolves.length < wolfCount) {
    state.wolves.push({
      angle: (Math.PI * 2 * state.wolves.length) / wolfCount,
      biteTimer: 0.2 * state.wolves.length,
    });
  }

  const orbitRadius = 48;
  const { x, y } = game.player.position;

  for (const wolf of state.wolves) {
    wolf.angle += deltaTime * 2.4;
    wolf.biteTimer -= deltaTime;
    const wx = x + Math.cos(wolf.angle) * orbitRadius;
    const wy = y + Math.sin(wolf.angle) * orbitRadius;

    if (wolf.biteTimer > 0) {
      continue;
    }

    wolf.biteTimer = params.wolfBiteInterval ?? 0.85;
    let nearest = null;
    let nearestDist = params.wolfRadius ?? 78;

    for (const enemy of game.enemies) {
      if (enemy.isDead) {
        continue;
      }

      const dist = distanceBetween({ x: wx, y: wy }, enemy.position);

      if (dist <= nearestDist) {
        nearest = enemy;
        nearestDist = dist;
      }
    }

    if (nearest) {
      damageEnemyFn?.(game, nearest, params.wolfDamage ?? 9);
      game.feedback.spawnBurst?.(nearest.position.x, nearest.position.y, "#7ee787", 3);
    }
  }
}

export function getBuildFamilyPlayerTint(game) {
  const state = getState(game);

  if (state?.shadowFormTime > 0) {
    return { alpha: 0.72, color: "#6a4cff" };
  }

  return null;
}

// Re-export apply helpers that pass game through for milestone modifiers.
export function applyBurnForGame(game, enemy, damage, duration) {
  applyBurn(enemy, damage, duration, game);
}

export function applyPoisonForGame(game, enemy, damage, duration) {
  applyPoison(enemy, damage, duration, game);
}

export function applySlowForGame(game, enemy, strength, duration) {
  applySlow(enemy, strength, duration, game);
}

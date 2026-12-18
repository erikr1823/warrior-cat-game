import { rewardMastery } from "./HeroMastery.js";
import { directionBetween } from "../core/MathUtils.js";
import { GameConfig } from "../config/GameConfig.js";
import { getGodModeDamage, isGodMode } from "../debug/GodMode.js";
import { DamageNumber } from "../entities/DamageNumber.js";
import { XPGem } from "../entities/XPGem.js";
import { CoinPickup } from "../entities/CoinPickup.js";
import { onEnemyModifierDeath } from "../config/EnemyModifiers.js";
import { onEnemyRoleDeath } from "./EnemyRoleBehaviors.js";
import { updateBossPhase } from "./BossPhaseSystem.js";
import {
  computeCrit,
  onBuildEvolutionHit,
  onBuildEvolutionKill,
  bindBuildEvolutionDamageEnemy,
  getShadowFormDamageMultiplier,
} from "./BuildEvolutionEffects.js";
import {
  bindBuildFamilyDamageEnemy,
  getBuildFamilyDamageMultiplier,
  onBuildFamilyEnemyDeath,
  onBuildFamilyHit,
} from "./BuildFamilyEffects.js";
import {
  getClanCritDamageMultiplier,
  getClanEliteDamageMultiplier,
  getClanLowHpDamageMultiplier,
} from "./ClanRewardSystem.js";
import { getXpGemTierRollBonus } from "../config/RunBalanceDefinitions.js";

// Only credit HP removed. Count status ticks once, without repeating hit effects.
function creditDamage(game,enemy,amount,impact) {
  const dealt=Math.max(0,Math.min(amount,enemy.health));
  game.battleReport?.dealt(impact,dealt);
  if(game.runTracker)game.runTracker.damageDealt=(game.runTracker.damageDealt??0)+dealt;
}

export function damageEnemy(game, enemy, damage, direction = null, impact = null) {
  if (enemy.isDead||game.rematch?.drill) {
    return false;
  }

  const hitDirection = direction ?? directionBetween(game.player.position, enemy.position);
  const runMultiplier = game.runModifiers?.damageMultiplier ?? 1;
  const eventMultiplier = game.runEventDamageMultiplier ?? 1;
  const traitMultiplier = game.traitSystem?.getCombatDamageMultiplier(game, enemy) ?? 1;
  const synergyMultiplier = game.synergySystem?.getDamageMultiplier() ?? 1;
  const familyMultiplier = getBuildFamilyDamageMultiplier(game);
  const evolutionMultiplier = getShadowFormDamageMultiplier(game);
  const legendaryMultiplier = game.legendaryRelicSystem?.getOutgoingDamageMultiplier(game) ?? 1;
  const resistance = enemy.damageTakenMultiplier ?? 1;
  const baseDamage = Math.max(
    1,
    Math.round(
      damage
        * runMultiplier
        * eventMultiplier
        * traitMultiplier
        * synergyMultiplier
        * familyMultiplier
        * evolutionMultiplier
        * legendaryMultiplier
        * resistance,
    ),
  );
  const scaledDamage = Math.max(
    1,
    Math.round(
      baseDamage
        * getClanEliteDamageMultiplier(game, enemy)
        * getClanLowHpDamageMultiplier(game),
    ),
  );
  const godMode=isGodMode(game);
  let finalDamage = godMode ? getGodModeDamage(game, scaledDamage, enemy) : scaledDamage;
  const isCrit = computeCrit(game, enemy, finalDamage);

  if (isCrit) {
    finalDamage = Math.max(1, Math.round(finalDamage * getClanCritDamageMultiplier(game, true)));
  }

  if (isCrit && !game.defense) {
    game.questSystem?.onCrit();
  }

  game.traitSystem?.registerWeaponHit();

  if(game.combat&&!godMode)finalDamage=game.combat.hunt.adjust(enemy,finalDamage,hitDirection);
  creditDamage(game,enemy,finalDamage,impact);
  enemy.takeDamage(finalDamage, hitDirection);
  game.combat?.impact(game,enemy,impact);
  game.awakening?.hit(game,enemy);
  game.damageNumbers.push(
    new DamageNumber(
      enemy.position.x,
      enemy.position.y - enemy.renderSize * GameConfig.feedback.damageNumberEnemyYOffsetRatio,
      finalDamage,
      { isCrit },
    ),
  );

  if (!enemy.isDead) {
    onBuildEvolutionHit(game, enemy, finalDamage, isCrit);
    onBuildFamilyHit(game, enemy, finalDamage, isCrit);
    game.legendaryRelicSystem?.onWeaponHit(game, enemy, finalDamage, isCrit);

    if (legendaryMultiplier >= 2.4) {
      game.feedback?.spawnBurst(enemy.position.x, enemy.position.y, "#d8c4a0", 10);
    }

    if (enemy.isBoss && !game.defense) {
      updateBossPhase(enemy, game);
    }

    game.feedback.onEnemyHit(enemy, { isCrit, x: enemy.position.x, y: enemy.position.y });
    return false;
  }

  onBuildEvolutionHit(game, enemy, finalDamage, isCrit);
  onBuildFamilyHit(game, enemy, finalDamage, isCrit);
  return finishEnemy(game, enemy, impact, isCrit, hitDirection);
}

// Damage over time already includes its family bonuses. It must not trigger
// extra on-hit effects, but its kills still count for loot, seals and bosses.
function applyStatusDamage(game, enemy, amount, impact) {
  if (enemy.isDead) return;
  const applied=enemy.trial ? enemy.trial.adjust(amount) : amount;
  creditDamage(game,enemy,applied,"status");
  enemy.health -= applied;
  if (enemy.health > 0) return;
  enemy.isDead = true;
  enemy.deathLinger = GameConfig.feel?.enemyDeathFade ?? 0.34;
  finishEnemy(game, enemy, impact, false, directionBetween(game.player.position, enemy.position));
}

function finishEnemy(game, enemy, impact, isCrit, hitDirection) {
  if(game.rematch)return true;
  // A raised soldier has already paid out its kill, loot and mastery credit.
  if(enemy.order?.ghost){
    game.feedback.onEnemyDeath(enemy,{impact,isCrit,direction:hitDirection});
    return true;
  }
  game.expedition?.reward(game,enemy);
  game.combat?.kill(game,enemy,impact);
  game.awakening?.kill(game,enemy);
  if (enemy.hunt==="stag") game.wilds.victory(game);
  // A siege awards its own town standard. Patrol loot and quest credit stay in patrols.
  if (game.defense) {
    game.killCount++;
    game.feedback.onEnemyDeath(enemy, { impact, isCrit, direction: hitDirection });
    if (enemy.isBoss) game.feedback.onBossDefeated(enemy);
    return true;
  }
  rewardMastery(game, enemy);
  onBuildEvolutionKill(game, enemy);
  onBuildFamilyEnemyDeath(game, enemy);

  if (enemy.isTreasureGoblin) {
    awardTreasureGoblinLoot(game, enemy);
    game.spawner.getRunDirector().onTreasureGoblinDefeated(game);
    game.killCount += 1;
    game.feedback.onEnemyDeath(enemy, { impact, isCrit, direction: hitDirection });
    return true;
  }

  game.killCount += 1;

  if (enemy.isEliteModified) {
    game.questSystem?.onEliteKill();
    game.runTracker.eliteKills = (game.runTracker?.eliteKills ?? 0) + 1;
  }

  game.feedback.onEnemyDeath(enemy, { impact, isCrit, direction: hitDirection });

  if (enemy.isBoss) {
    game.bossRewardSystem.grantDefeatRewards(game, enemy);
    return true;
  }

  onEnemyRoleDeath(enemy, game);
  onEnemyModifierDeath(enemy, game);

  // The sentinel's reward is access to the vault. Don't roll another
  // chest or a level-up pickup on top of the entrance.
  if(enemy.vaultGuard)return true;
  if (enemy.isEliteModified) {
    const eliteTier = GameConfig.eliteModifiers?.xpReward ?? "green";
    game.xpGems.push(new XPGem(enemy.position.x, enemy.position.y, eliteTier));
    game.coinPickups.push(new CoinPickup(enemy.position.x + 12, enemy.position.y, GameConfig.coins.enemyDropMax));
    game.chestDropSystem.tryDrop(game, enemy.position.x, enemy.position.y, "elite");
    game.magnetSystem.trySpawnFromEnemy(game, enemy.position.x, enemy.position.y, enemy);
    return true;
  }

  const tier=game.combat&&!game.subBiomeSystem.stash
    ? game.combat.hunt.gem(game.survivalTime)
    : chooseGemTier(game.survivalTime ?? 0);
  if(tier)game.xpGems.push(new XPGem(enemy.position.x,enemy.position.y,tier));
  maybeDropCoin(game, enemy.position.x, enemy.position.y);
  game.magnetSystem.trySpawnFromEnemy(game, enemy.position.x, enemy.position.y, enemy);
  return true;
}

function maybeDropCoin(game, x, y) {
  const resourceMultiplier =
    (game.runEventResourceMultiplier ?? 1) * (game.runModifiers?.resourceGainMultiplier ?? 1);
  let coinChance = game.traitSystem?.has("gemHunger")
    ? GameConfig.coins.enemyDropChance * 0.55
    : GameConfig.coins.enemyDropChance;

  coinChance = Math.min(0.95, coinChance * resourceMultiplier);

  if (Math.random() >= coinChance) {
    return;
  }

  const baseAmount =
    GameConfig.coins.enemyDropMin +
    Math.floor(Math.random() * (GameConfig.coins.enemyDropMax - GameConfig.coins.enemyDropMin + 1));
  const amount = Math.max(1, Math.round(baseAmount * resourceMultiplier));

  game.coinPickups.push(new CoinPickup(x, y, amount));
}

function awardTreasureGoblinLoot(game, enemy) {
  const intensity = game.spawner.getRunDirector().getIntensity(game.survivalTime);
  const { x, y } = enemy.position;
  const gemCount = Math.min(8, 3 + Math.floor(intensity));

  for (let index = 0; index < gemCount; index += 1) {
    const angle = (Math.PI * 2 * index) / gemCount;
    const tier = index % 3 === 0 ? "red" : index % 2 === 0 ? "green" : "small";
    game.xpGems.push(
      new XPGem(
        x + Math.cos(angle) * 24,
        y + Math.sin(angle) * 24,
        tier,
      ),
    );
  }

  game.coinPickups.push(
    new CoinPickup(x + 10, y, Math.max(6, Math.round(8 + intensity * 2))),
  );

  game.chestDropSystem.tryDrop(game, x, y, "treasureGoblin");

  const magnetChance = GameConfig.magnet.drops.treasureGoblinChance ?? 0.18;
  if (Math.random() < magnetChance) {
    game.magnetSystem.trySpawn(game, x, y, "treasureGoblin");
  }
  game.feedback.spawnBurst?.(x, y, "#ffe09a", 18);
}

function chooseGemTier(survivalTime = 0) {
  const roll = Math.random();
  const chances = GameConfig.xpGems.dropChances;
  const bonus = getXpGemTierRollBonus(survivalTime);
  const redThreshold = chances.red + (bonus.red ?? 0);
  const greenThreshold = chances.red + chances.green + (bonus.green ?? 0);

  if (roll < redThreshold) {
    return "red";
  }

  if (roll < greenThreshold) {
    return "green";
  }

  return "small";
}

bindBuildEvolutionDamageEnemy(damageEnemy, applyStatusDamage);
bindBuildFamilyDamageEnemy(damageEnemy);

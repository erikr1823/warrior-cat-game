import { GameConfig } from "../config/GameConfig.js";
import {
  formatClanRewardCost,
  getClanRewardDefinition,
  getRequiredRankName,
  getRewardsForClan,
  CLAN_REWARD_DEFINITIONS,
} from "../config/ClanRewardDefinitions.js";
import { getRankForReputation } from "../config/ClanRankDefinitions.js";

export function createDefaultClanRewards() {
  return {
    purchased: [],
  };
}

export function normalizeClanRewards(data) {
  const purchased = Array.isArray(data?.purchased)
    ? data.purchased.filter((id) => CLAN_REWARD_DEFINITIONS[id])
    : [];

  return { purchased: [...new Set(purchased)] };
}

export class ClanRewardSystem {
  constructor(metaCurrencySystem) {
    this.metaCurrencySystem = metaCurrencySystem;
  }

  isPurchased(saveData, rewardId) {
    return (saveData.clanRewards?.purchased ?? []).includes(rewardId);
  }

  isUnlocked(reputation, reward) {
    return reputation >= (reward?.requiredReputation ?? 0);
  }

  canPurchase(saveData, rewardId, getReputation) {
    const reward = getClanRewardDefinition(rewardId);

    if (!reward?.implemented || this.isPurchased(saveData, rewardId)) {
      return false;
    }

    const reputation = getReputation(reward.clanId);

    if (!this.isUnlocked(reputation, reward)) {
      return false;
    }

    if (!reward.cost) {
      return true;
    }

    return this.metaCurrencySystem.canAfford(reward.cost.currency, reward.cost.amount);
  }

  purchase(saveData, rewardId, saveSystem, getReputation) {
    if (!this.canPurchase(saveData, rewardId, getReputation)) {
      return false;
    }

    const reward = getClanRewardDefinition(rewardId);

    if (reward.cost) {
      const spent = this.metaCurrencySystem.spend(reward.cost.currency, reward.cost.amount, saveSystem);

      if (!spent) {
        return false;
      }
    }

    if (!saveData.clanRewards) {
      saveData.clanRewards = createDefaultClanRewards();
    }

    saveData.clanRewards.purchased = [...new Set([...saveData.clanRewards.purchased, rewardId])];
    saveSystem?.save(saveData);
    return true;
  }

  getPurchasedRewards(saveData) {
    return (saveData.clanRewards?.purchased ?? [])
      .map((id) => getClanRewardDefinition(id))
      .filter(Boolean);
  }

  getClanTree(saveData, clanId, getReputation) {
    const reputation = getReputation(clanId);
    const rank = getRankForReputation(reputation);
    const rewards = getRewardsForClan(clanId).map((reward) => {
      const unlocked = this.isUnlocked(reputation, reward);
      const purchased = this.isPurchased(saveData, reward.id);

      return {
        ...reward,
        requiredRankName: getRequiredRankName(reward.requiredReputation),
        unlocked,
        purchased,
        canBuy: this.canPurchase(saveData, reward.id, getReputation),
        costLabel: formatClanRewardCost(reward.cost),
        status: purchased ? "purchased" : unlocked ? "unlocked" : "locked",
      };
    });

    const nextLocked =
      rewards.find((reward) => !reward.unlocked)
      ?? null;

    return {
      clanId,
      reputation,
      rank,
      rewards,
      nextLocked,
      purchasedCount: rewards.filter((reward) => reward.purchased).length,
      totalCount: rewards.length,
    };
  }

  getTotalEffect(saveData, effectKey) {
    let total = effectKey === "damageTakenMultiplier" || effectKey === "dashCooldownMultiplier" ? 0 : 0;

    for (const reward of this.getPurchasedRewards(saveData)) {
      if (reward.effectKey !== effectKey) {
        continue;
      }

      total += reward.effectValue;
    }

    return total;
  }

  applyToRun(game) {
    const saveData = game.saveData;
    game.runModifiers = game.runModifiers ?? {};
    game.runBlessingModifiers = game.runBlessingModifiers ?? {};

    const damageBonus = this.getTotalEffect(saveData, "damageMultiplier");
    const armorBonus = this.getTotalEffect(saveData, "damageTakenMultiplier");
    const critBonus = this.getTotalEffect(saveData, "critThresholdBonus");
    const eliteDamage = 1 + this.getTotalEffect(saveData, "eliteDamageMultiplier");
    const healingBonus = this.getTotalEffect(saveData, "healingMultiplier");
    const pickupBonus = this.getTotalEffect(saveData, "pickupRangeMultiplier");
    const xpBonus = this.getTotalEffect(saveData, "xpMultiplier");
    const resourceBonus = this.getTotalEffect(saveData, "resourceGainMultiplier");
    const moveBonus = this.getTotalEffect(saveData, "moveSpeedMultiplier");
    const dodgeBonus = this.getTotalEffect(saveData, "dodgeChanceBonus");
    const attackSpeedBonus = this.getTotalEffect(saveData, "attackSpeedMultiplier");
    const dashCooldownBonus = this.getTotalEffect(saveData, "dashCooldownMultiplier");
    const poisonBonus = this.getTotalEffect(saveData, "poisonDamageMultiplier");
    const critDamageBonus = this.getTotalEffect(saveData, "critDamageMultiplier");
    const luckBonus = this.getTotalEffect(saveData, "luckBonus");
    const lowHpDamage = this.getTotalEffect(saveData, "lowHpDamageMultiplier");
    const legendaryBonus = this.getTotalEffect(saveData, "legendaryRelicChance");
    const reviveBonus = this.getTotalEffect(saveData, "reviveChanceBonus");
    const evolutionBonus = this.getTotalEffect(saveData, "evolutionChanceBonus");
    const bossQualityBonus = this.getTotalEffect(saveData, "bossRewardQualityBonus");

    game.runModifiers.damageMultiplier = (game.runModifiers.damageMultiplier ?? 1) * (1 + damageBonus);
    game.runModifiers.damageTakenMultiplier = Math.max(
      0.5,
      (game.runModifiers.damageTakenMultiplier ?? 1) + armorBonus,
    );
    game.runModifiers.healingMultiplier = (game.runModifiers.healingMultiplier ?? 1) + healingBonus;
    game.runModifiers.pickupRangeMultiplier =
      (game.runModifiers.pickupRangeMultiplier ?? 1) * (1 + pickupBonus);
    game.runModifiers.xpMultiplier = (game.runModifiers.xpMultiplier ?? 1) * (1 + xpBonus);
    game.runModifiers.resourceGainMultiplier =
      (game.runModifiers.resourceGainMultiplier ?? 1) + resourceBonus;
    game.runModifiers.moveSpeedMultiplier =
      (game.runModifiers.moveSpeedMultiplier ?? 1) * (1 + moveBonus);
    game.runModifiers.attackSpeedMultiplier =
      (game.runModifiers.attackSpeedMultiplier ?? 1) + attackSpeedBonus;
    game.runModifiers.dodgeChanceBonus =
      (game.runModifiers.dodgeChanceBonus ?? 0) + dodgeBonus;
    game.runModifiers.dashCooldownMultiplier = Math.max(
      0.55,
      1 + dashCooldownBonus,
    );
    game.runModifiers.poisonDamageMultiplier = 1 + poisonBonus;
    game.runModifiers.critDamageMultiplier = 1 + critDamageBonus;
    game.runModifiers.luckBonus = (game.runModifiers.luckBonus ?? 0) + luckBonus;
    game.runModifiers.lowHpDamageMultiplier = lowHpDamage;
    game.runModifiers.eliteDamageMultiplier = eliteDamage;
    game.runModifiers.legendaryChestBonus =
      (game.runModifiers.legendaryChestBonus ?? 0) + legendaryBonus;
    game.runModifiers.reviveChanceBonus =
      (game.runModifiers.reviveChanceBonus ?? 0) + reviveBonus;
    game.runModifiers.evolutionChanceBonus = evolutionBonus;
    game.runModifiers.bossRewardQualityBonus = bossQualityBonus;

    game.runBlessingModifiers.critThresholdBonus =
      (game.runBlessingModifiers.critThresholdBonus ?? 0) + critBonus;

    const playerConfig = GameConfig.player;
    game.player.speed = playerConfig.speed * (game.runModifiers.moveSpeedMultiplier ?? 1);
    game.player.pickupRadius = playerConfig.pickupRadius * (game.runModifiers.pickupRangeMultiplier ?? 1);
    game.player.magnetRadius = playerConfig.magnetRadius * (game.runModifiers.pickupRangeMultiplier ?? 1);
    game.player.dashCooldownScale = game.runModifiers.dashCooldownMultiplier ?? 1;
  }
}

export function rollClanDodge(game) {
  const chance = game.runModifiers?.dodgeChanceBonus ?? 0;
  return chance > 0 && Math.random() < chance;
}

export function getClanLowHpDamageMultiplier(game) {
  const bonus = game.runModifiers?.lowHpDamageMultiplier ?? 0;

  if (bonus <= 0 || !game.player) {
    return 1;
  }

  const ratio = game.player.maxHealth > 0 ? game.player.health / game.player.maxHealth : 1;

  if (ratio > 0 && ratio <= 0.3) {
    return 1 + bonus;
  }

  return 1;
}

export function getClanCritDamageMultiplier(game, isCrit) {
  if (!isCrit) {
    return 1;
  }

  return game.runModifiers?.critDamageMultiplier ?? 1;
}

export function getClanEliteDamageMultiplier(game, enemy) {
  if (!enemy?.isEliteModified && !enemy?.isElite && !enemy?.isBoss) {
    return 1;
  }

  return game.runModifiers?.eliteDamageMultiplier ?? 1;
}

/**
 * Chest tiers and modular reward weight tables.
 * Add reward kinds to CHEST_REWARD_KINDS and weights per tier below.
 */
import { getFloorRewardScaleBalanced } from "./RunBalanceDefinitions.js";
export const CHEST_TIERS = {
  common: {
    id: "common",
    name: "Common Chest",
    rarity: "common",
    color: "#c8a86a",
    glowColor: "rgba(200, 168, 106, 0.42)",
    shadowColor: "rgba(200, 168, 106, 0.5)",
    glowIntensity: 1,
    rewardCount: 1,
    animationScale: 1,
    evolutionChance: 0,
    legendaryBonus: 0,
  },
  rare: {
    id: "rare",
    name: "Rare Chest",
    rarity: "rare",
    color: "#7fd4ff",
    glowColor: "rgba(127, 212, 255, 0.48)",
    shadowColor: "rgba(127, 212, 255, 0.55)",
    glowIntensity: 1.35,
    rewardCount: 1,
    animationScale: 1.15,
    evolutionChance: 0.1,
    legendaryBonus: 0.06,
  },
  epic: {
    id: "epic",
    name: "Epic Chest",
    rarity: "epic",
    color: "#b06cff",
    glowColor: "rgba(176, 108, 255, 0.52)",
    shadowColor: "rgba(176, 108, 255, 0.6)",
    glowIntensity: 1.65,
    rewardCount: 2,
    animationScale: 1.3,
    evolutionChance: 0.16,
    legendaryBonus: 0.12,
  },
  boss: {
    id: "boss",
    name: "Boss Chest",
    rarity: "legendary",
    color: "#ffe09a",
    glowColor: "rgba(255, 224, 154, 0.58)",
    shadowColor: "rgba(255, 180, 72, 0.72)",
    glowIntensity: 2,
    rewardCount: 2,
    animationScale: 1.45,
    evolutionChance: 0.35,
    legendaryBonus: 0.22,
  },
};

/** Base weights per reward kind — scaled by tier multipliers and floor. */
export const CHEST_REWARD_WEIGHTS = {
  coins: 4,
  heal: 2.2,
  weaponUpgrade: 2,
  passiveUpgrade: 2,
  newPassive: 1.2,
  newWeapon: 0.6,
  magnet: 0.45,
  evolutionHint: 0.35,
  buildEvolution: 0.22,
  legendaryRelic: 0.15,
};

export const CHEST_TIER_WEIGHT_MULTIPLIERS = {
  common: {
    coins: 1.8,
    heal: 1.4,
    weaponUpgrade: 1,
    passiveUpgrade: 1,
    newPassive: 0.7,
    newWeapon: 0.5,
    magnet: 0.4,
    evolutionHint: 0.2,
    buildEvolution: 0,
    legendaryRelic: 0,
  },
  rare: {
    coins: 1,
    heal: 1,
    weaponUpgrade: 1.6,
    passiveUpgrade: 1.8,
    newPassive: 1.4,
    newWeapon: 1,
    magnet: 0.9,
    evolutionHint: 0.8,
    buildEvolution: 0.35,
    legendaryRelic: 0.6,
  },
  epic: {
    coins: 0.7,
    heal: 0.8,
    weaponUpgrade: 2,
    passiveUpgrade: 2.2,
    newPassive: 1.8,
    newWeapon: 1.2,
    magnet: 1.1,
    evolutionHint: 1.2,
    buildEvolution: 0.65,
    legendaryRelic: 1.4,
  },
  boss: {
    coins: 0.5,
    heal: 0.6,
    weaponUpgrade: 2.4,
    passiveUpgrade: 2.6,
    newPassive: 2,
    newWeapon: 1.4,
    magnet: 1.3,
    evolutionHint: 1,
    buildEvolution: 1.1,
    legendaryRelic: 2.2,
  },
};

export const CHEST_DROP_SOURCES = {
  elite: {
    chance: 0.09,
    nightmareChance: 0.07,
    cooldown: 8,
    tierRoll: { common: 0.45, rare: 0.55 },
  },
  boss: {
    guaranteed: true,
    tier: "boss",
  },
  treasureGoblin: {
    chance: 0.55,
    tierRoll: { rare: 0.58, epic: 0.42 },
  },
  breakable: {
    chance: 0.015,
    tier: "common",
  },
  eliteInvasionComplete: {
    guaranteed: true,
    tier: "rare",
  },
  bloodMoonComplete: {
    chestChance: 0.14,
    tierRoll: { common: 0.55, rare: 0.45 },
    resourceBurst: true,
  },
  poiBattlefieldComplete: {
    guaranteed: true,
    tier: "rare",
  },
};

/** Build relic ids used for legendary / evolution hint rewards. */
export const BUILD_RELIC_IDS = [
  "firePaw",
  "criticalClaws",
  "frostFang",
  "lightningClaw",
  "chainChance",
  "poisonRelic",
  "shadowRelic",
  "lifeSteal",
];

export function getChestTier(tierId) {
  return CHEST_TIERS[tierId] ?? CHEST_TIERS.common;
}

export function rollChestTier(tierRoll) {
  const entries = Object.entries(tierRoll);

  if (entries.length === 0) {
    return "common";
  }

  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = Math.random() * total;

  for (const [tier, weight] of entries) {
    roll -= weight;

    if (roll <= 0) {
      return tier;
    }
  }

  return entries[entries.length - 1][0];
}

export function getFloorRewardScale(floor, survivalMinutes) {
  return getFloorRewardScaleBalanced(floor, survivalMinutes);
}

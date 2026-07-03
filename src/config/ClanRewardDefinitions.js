import { getRankForReputation } from "./ClanRankDefinitions.js";

/**
 * Clan reward trees — add new rewards here only.
 *
 * cost: { currency: "spiritShards" | "ancientBones" | "coins", amount } — omit for free unlock
 * effectKey: aggregated in ClanRewardSystem.applyToRun()
 */
export const CLAN_REWARD_DEFINITIONS = {
  // ThunderClan — damage, armor, crit, elite damage
  thunder_hunter_instinct: {
    id: "thunder_hunter_instinct",
    clanId: "thunderClan",
    name: "Hunter's Instinct",
    description: "ThunderClan mentors sharpen your killing blows.",
    requiredRank: "visitor",
    requiredReputation: 25,
    cost: { currency: "spiritShards", amount: 45 },
    effectKey: "damageMultiplier",
    effectValue: 0.05,
    effectLabel: "+5% damage",
    kind: "permanent",
    implemented: true,
  },
  thunder_thick_pelt: {
    id: "thunder_thick_pelt",
    clanId: "thunderClan",
    name: "Thick Forest Pelt",
    description: "Forest-hardened fur turns aside enemy claws.",
    requiredRank: "friend",
    requiredReputation: 75,
    cost: { currency: "spiritShards", amount: 70 },
    effectKey: "damageTakenMultiplier",
    effectValue: -0.06,
    effectLabel: "−6% damage taken",
    kind: "permanent",
    implemented: true,
  },
  thunder_lightning_eye: {
    id: "thunder_lightning_eye",
    clanId: "thunderClan",
    name: "Lightning Eye",
    description: "Spot weak points like a ThunderClan strike leader.",
    requiredRank: "trustedWarrior",
    requiredReputation: 150,
    cost: { currency: "spiritShards", amount: 90 },
    effectKey: "critThresholdBonus",
    effectValue: 0.012,
    effectLabel: "Easier critical hits",
    kind: "permanent",
    implemented: true,
  },
  thunder_elite_slayer: {
    id: "thunder_elite_slayer",
    clanId: "thunderClan",
    name: "Elite Slayer's Mark",
    description: "Deputies teach how to break the strongest foes.",
    requiredRank: "deputy",
    requiredReputation: 500,
    cost: { currency: "ancientBones", amount: 3 },
    effectKey: "eliteDamageMultiplier",
    effectValue: 0.12,
    effectLabel: "+12% damage vs elites & bosses",
    kind: "permanent",
    implemented: true,
  },

  // RiverClan — healing, pickup, XP, resources
  river_moss_poultice: {
    id: "river_moss_poultice",
    clanId: "riverClan",
    name: "Moss Poultice",
    description: "RiverClan healers share restorative herb lore.",
    requiredRank: "friend",
    requiredReputation: 75,
    cost: { currency: "spiritShards", amount: 55 },
    effectKey: "healingMultiplier",
    effectValue: 0.1,
    effectLabel: "+10% healing received",
    kind: "permanent",
    implemented: true,
  },
  river_current_sense: {
    id: "river_current_sense",
    clanId: "riverClan",
    name: "Current Sense",
    description: "Feel memory shards drifting on the water.",
    requiredRank: "visitor",
    requiredReputation: 25,
    cost: { currency: "spiritShards", amount: 40 },
    effectKey: "pickupRangeMultiplier",
    effectValue: 0.08,
    effectLabel: "+8% pickup range",
    kind: "permanent",
    implemented: true,
  },
  river_shard_wisdom: {
    id: "river_shard_wisdom",
    clanId: "riverClan",
    name: "Shard Wisdom",
    description: "River elders teach how to absorb more memory.",
    requiredRank: "trustedWarrior",
    requiredReputation: 150,
    cost: { currency: "spiritShards", amount: 85 },
    effectKey: "xpMultiplier",
    effectValue: 0.08,
    effectLabel: "+8% shard gain",
    kind: "permanent",
    implemented: true,
  },
  river_bountiful_current: {
    id: "river_bountiful_current",
    clanId: "riverClan",
    name: "Bountiful Current",
    description: "The river brings richer spoils to loyal warriors.",
    requiredRank: "seniorWarrior",
    requiredReputation: 300,
    cost: { currency: "spiritShards", amount: 110 },
    effectKey: "resourceGainMultiplier",
    effectValue: 0.1,
    effectLabel: "+10% coin & drop gains",
    kind: "permanent",
    implemented: true,
  },

  // WindClan — move speed, dodge, attack speed, dash
  wind_moor_runner: {
    id: "wind_moor_runner",
    clanId: "windClan",
    name: "Moor Runner",
    description: "WindClan scouts train your legs for open ground.",
    requiredRank: "visitor",
    requiredReputation: 25,
    cost: { currency: "spiritShards", amount: 42 },
    effectKey: "moveSpeedMultiplier",
    effectValue: 0.06,
    effectLabel: "+6% move speed",
    kind: "permanent",
    implemented: true,
  },
  wind_gust_dance: {
    id: "wind_gust_dance",
    clanId: "windClan",
    name: "Gust Dance",
    description: "Slip between blows like wind through grass.",
    requiredRank: "friend",
    requiredReputation: 75,
    cost: { currency: "spiritShards", amount: 65 },
    effectKey: "dodgeChanceBonus",
    effectValue: 0.06,
    effectLabel: "+6% dodge chance",
    kind: "permanent",
    implemented: true,
  },
  wind_rapid_strike: {
    id: "wind_rapid_strike",
    clanId: "windClan",
    name: "Rapid Strike",
    description: "Strike in flurries before enemies can react.",
    requiredRank: "trustedWarrior",
    requiredReputation: 150,
    cost: { currency: "spiritShards", amount: 88 },
    effectKey: "attackSpeedMultiplier",
    effectValue: 0.07,
    effectLabel: "+7% attack speed",
    kind: "permanent",
    implemented: true,
  },
  wind_second_gust: {
    id: "wind_second_gust",
    clanId: "windClan",
    name: "Second Gust",
    description: "Recover your dash sooner on the moor.",
    requiredRank: "seniorWarrior",
    requiredReputation: 300,
    cost: { currency: "ancientBones", amount: 2 },
    effectKey: "dashCooldownMultiplier",
    effectValue: -0.12,
    effectLabel: "−12% dash cooldown",
    kind: "permanent",
    implemented: true,
  },

  // ShadowClan — poison, crit damage, luck, high-risk damage
  shadow_night_venom: {
    id: "shadow_night_venom",
    clanId: "shadowClan",
    name: "Night Venom",
    description: "ShadowClan teaches cruel, lingering toxins.",
    requiredRank: "friend",
    requiredReputation: 75,
    cost: { currency: "spiritShards", amount: 60 },
    effectKey: "poisonDamageMultiplier",
    effectValue: 0.15,
    effectLabel: "+15% poison damage",
    kind: "permanent",
    implemented: true,
  },
  shadow_ruthless_claw: {
    id: "shadow_ruthless_claw",
    clanId: "shadowClan",
    name: "Ruthless Claw",
    description: "Critical strikes bite deeper in the dark.",
    requiredRank: "trustedWarrior",
    requiredReputation: 150,
    cost: { currency: "spiritShards", amount: 95 },
    effectKey: "critDamageMultiplier",
    effectValue: 0.2,
    effectLabel: "+20% crit damage",
    kind: "permanent",
    implemented: true,
  },
  shadow_marsh_luck: {
    id: "shadow_marsh_luck",
    clanId: "shadowClan",
    name: "Marsh Fortune",
    description: "ShadowClan favors those who survive the swamp.",
    requiredRank: "visitor",
    requiredReputation: 25,
    cost: { currency: "spiritShards", amount: 38 },
    effectKey: "luckBonus",
    effectValue: 0.05,
    effectLabel: "+5% luck",
    kind: "permanent",
    implemented: true,
  },
  shadow_desperate_fury: {
    id: "shadow_desperate_fury",
    clanId: "shadowClan",
    name: "Desperate Fury",
    description: "When wounded, fight with vicious, risky strength.",
    requiredRank: "deputy",
    requiredReputation: 500,
    cost: { currency: "ancientBones", amount: 3 },
    effectKey: "lowHpDamageMultiplier",
    effectValue: 0.18,
    effectLabel: "+18% damage below 30% HP",
    kind: "permanent",
    implemented: true,
  },

  // StarClan — legendary chance, revive, evolution, boss quality
  star_ancestor_blessing: {
    id: "star_ancestor_blessing",
    clanId: "starClan",
    name: "Ancestor's Blessing",
    description: "StarClan guides legendary relics toward you.",
    requiredRank: "friend",
    requiredReputation: 75,
    cost: { currency: "spiritShards", amount: 80 },
    effectKey: "legendaryRelicChance",
    effectValue: 0.04,
    effectLabel: "+4% legendary relic chance",
    kind: "permanent",
    implemented: true,
  },
  star_nine_lives_echo: {
    id: "star_nine_lives_echo",
    clanId: "starClan",
    name: "Nine Lives Echo",
    description: "Ancestors may pull you back from the border of death.",
    requiredRank: "trustedWarrior",
    requiredReputation: 150,
    cost: { currency: "ancientBones", amount: 4 },
    effectKey: "reviveChanceBonus",
    effectValue: 0.08,
    effectLabel: "+8% bonus revive chance",
    kind: "permanent",
    implemented: true,
  },
  star_tale_weaver: {
    id: "star_tale_weaver",
    clanId: "starClan",
    name: "Tale Weaver",
    description: "StarClan weaves evolutions into your destiny.",
    requiredRank: "seniorWarrior",
    requiredReputation: 300,
    cost: { currency: "spiritShards", amount: 120 },
    effectKey: "evolutionChanceBonus",
    effectValue: 0.05,
    effectLabel: "+5% evolution chance",
    kind: "permanent",
    implemented: true,
  },
  star_champion_halo: {
    id: "star_champion_halo",
    clanId: "starClan",
    name: "Champion's Halo",
    description: "Boss victories yield richer StarClan rewards.",
    requiredRank: "legend",
    requiredReputation: 900,
    cost: { currency: "ancientBones", amount: 5 },
    effectKey: "bossRewardQualityBonus",
    effectValue: 0.1,
    effectLabel: "+10% boss reward quality",
    kind: "permanent",
    implemented: true,
  },
};

export const CLAN_REWARD_IDS = Object.keys(CLAN_REWARD_DEFINITIONS);

export function getClanRewardDefinition(rewardId) {
  return CLAN_REWARD_DEFINITIONS[rewardId] ?? null;
}

export function getRewardsForClan(clanId) {
  return Object.values(CLAN_REWARD_DEFINITIONS)
    .filter((reward) => reward.clanId === clanId)
    .sort((left, right) => left.requiredReputation - right.requiredReputation);
}

export function getRequiredRankName(requiredReputation) {
  return getRankForReputation(requiredReputation).name;
}

export function formatClanRewardCost(cost) {
  if (!cost) {
    return "Free";
  }

  const labels = {
    spiritShards: "shards",
    ancientBones: "bones",
    coins: "coins",
  };

  return `${cost.amount} ${labels[cost.currency] ?? cost.currency}`;
}

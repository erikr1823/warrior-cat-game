/**
 * Elemental synergy milestone bonuses — definitions and tuning only.
 * Combat logic lives in BuildFamilyEffects.js.
 */
export const BUILD_FAMILY_MILESTONE_RANKS = [5, 15, 30, 50];

export const FAMILY_MILESTONE_BONUSES = [
  // —— Fire ——
  {
    family: "fire",
    rank: 5,
    id: "fire_r5_burn",
    label: "Burn damage increased",
    params: { burnDamageMult: 1.35 },
  },
  {
    family: "fire",
    rank: 15,
    id: "fire_r15_spread",
    label: "Burned enemies may spread fire",
    params: { spreadChance: 0.22, spreadRadius: 88 },
  },
  {
    family: "fire",
    rank: 30,
    id: "fire_r30_elite_explosion",
    label: "Elite kills trigger fire explosion",
    params: { explosionRadius: 110, explosionDamage: 22 },
  },
  {
    family: "fire",
    rank: 50,
    id: "fire_r50_meteor",
    label: "Meteors strike burned foes",
    params: { meteorChance: 0.16, meteorDamage: 28, meteorCooldown: 1.4, meteorRadius: 70 },
  },

  // —— Frost ——
  {
    family: "frost",
    rank: 5,
    id: "frost_r5_slow",
    label: "Slow duration increased",
    params: { slowDurationMult: 1.3 },
  },
  {
    family: "frost",
    rank: 15,
    id: "frost_r15_freeze",
    label: "Slows may freeze enemies",
    params: { freezeChance: 0.18, freezeDuration: 1.1 },
  },
  {
    family: "frost",
    rank: 30,
    id: "frost_r30_shatter",
    label: "Frozen enemies shatter on death",
    params: { shatterRadius: 95, shatterDamage: 18 },
  },
  {
    family: "frost",
    rank: 50,
    id: "frost_r50_blizzard",
    label: "Blizzard aura around player",
    params: { blizzardInterval: 3.8, blizzardRadius: 105, slowStrength: 0.22, slowDuration: 1.4 },
  },

  // —— Lightning ——
  {
    family: "lightning",
    rank: 5,
    id: "lightning_r5_chain",
    label: "Hits may chain lightning",
    params: { chainChance: 0.1, chainDamageRatio: 0.22, chainRadius: 95, chainCount: 1 },
  },
  {
    family: "lightning",
    rank: 15,
    id: "lightning_r15_crit",
    label: "Crits may trigger lightning",
    params: { critChainChance: 0.35, critChainDamageRatio: 0.3, chainRadius: 110, chainCount: 1 },
  },
  {
    family: "lightning",
    rank: 30,
    id: "lightning_r30_bounce",
    label: "Lightning bounces extra times",
    params: { bonusChainCount: 1 },
  },
  {
    family: "lightning",
    rank: 50,
    id: "lightning_r50_storm",
    label: "Thunderstorm every 20 seconds",
    params: { stormInterval: 20, stormStrikes: 5, stormDamage: 16, stormRadius: 900 },
  },

  // —— Poison ——
  {
    family: "poison",
    rank: 5,
    id: "poison_r5_damage",
    label: "Poison damage increased",
    params: { poisonDamageMult: 1.35 },
  },
  {
    family: "poison",
    rank: 15,
    id: "poison_r15_spread",
    label: "Poison spreads on enemy death",
    params: { spreadRadius: 92, poisonDamage: 1.4, poisonDuration: 2.2 },
  },
  {
    family: "poison",
    rank: 30,
    id: "poison_r30_weaken",
    label: "Poisoned foes deal less damage",
    params: { enemyDamageReduction: 0.15 },
  },
  {
    family: "poison",
    rank: 50,
    id: "poison_r50_cloud",
    label: "Toxic cloud follows you",
    params: { cloudInterval: 0.38, cloudRadius: 54, poisonDamage: 1.6, poisonDuration: 2 },
  },

  // —— Blood ——
  {
    family: "blood",
    rank: 5,
    id: "blood_r5_heal",
    label: "Healing increased",
    params: { healMult: 1.25 },
  },
  {
    family: "blood",
    rank: 15,
    id: "blood_r15_shield",
    label: "Healing can overheal into shield",
    params: { overhealShieldRatio: 0.2 },
  },
  {
    family: "blood",
    rank: 30,
    id: "blood_r30_rage",
    label: "Taking damage boosts attack power",
    params: { rageDuration: 4, rageDamageMult: 1.2 },
  },
  {
    family: "blood",
    rank: 50,
    id: "blood_r50_nova",
    label: "Blood nova after enough healing",
    params: { healThreshold: 80, novaRadius: 120, novaDamage: 24, novaCooldown: 8 },
  },

  // —— Shadow ——
  {
    family: "shadow",
    rank: 5,
    id: "shadow_r5_dodge",
    label: "Dodge chance increased",
    params: { dodgeChance: 0.08 },
  },
  {
    family: "shadow",
    rank: 15,
    id: "shadow_r15_clone",
    label: "Temporary shadow clone",
    params: { cloneInterval: 14, cloneDuration: 5, cloneDamage: 10, cloneRadius: 62 },
  },
  {
    family: "shadow",
    rank: 30,
    id: "shadow_r30_slash",
    label: "Dodging releases shadow slash",
    params: { slashRadius: 88, slashDamage: 14 },
  },
  {
    family: "shadow",
    rank: 50,
    id: "shadow_r50_form",
    label: "Shadow form after elite kill",
    params: { formDuration: 5, formDamageReduction: 0.22 },
  },

  // —— Nature ——
  {
    family: "nature",
    rank: 5,
    id: "nature_r5_heal",
    label: "Healing effects increased",
    params: { healMult: 1.2 },
  },
  {
    family: "nature",
    rank: 15,
    id: "nature_r15_thorns",
    label: "Thorns reflect damage",
    params: { thornsRatio: 0.25 },
  },
  {
    family: "nature",
    rank: 30,
    id: "nature_r30_vines",
    label: "Vines sometimes root foes",
    params: { vineInterval: 8, vineRadius: 130, rootDuration: 1.2 },
  },
  {
    family: "nature",
    rank: 50,
    id: "nature_r50_wolves",
    label: "Spirit wolves fight beside you",
    params: { wolfCount: 2, wolfBiteInterval: 0.85, wolfRadius: 78, wolfDamage: 9 },
  },
];

const bonusById = new Map(FAMILY_MILESTONE_BONUSES.map((bonus) => [bonus.id, bonus]));

export function getFamilyMilestoneBonuses(familyId) {
  return FAMILY_MILESTONE_BONUSES.filter((bonus) => bonus.family === familyId).sort(
    (left, right) => left.rank - right.rank,
  );
}

export function getMilestoneBonus(id) {
  return bonusById.get(id) ?? null;
}

export function getNextMilestoneRank(totalRank) {
  for (const rank of BUILD_FAMILY_MILESTONE_RANKS) {
    if (totalRank < rank) {
      return rank;
    }
  }

  return null;
}

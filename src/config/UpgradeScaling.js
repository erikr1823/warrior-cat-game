import { GameConfig } from "./GameConfig.js";

/** Fixed milestone for weapon evolution — independent of infinite rank scaling. */
export const WEAPON_EVOLUTION_LEVEL = GameConfig.weapons.evolutionLevel ?? 8;

export function isInfiniteWeaponLevels() {
  return GameConfig.weapons.infiniteLevel !== false;
}

export function isInfinitePassiveLevels() {
  return GameConfig.passives.infiniteLevel !== false;
}

export function getWeaponHardCap(weaponId) {
  return GameConfig.weapons[weaponId]?.hardCap ?? null;
}

export function getPassiveHardCap(passiveId) {
  return GameConfig.passives[passiveId]?.hardCap ?? GameConfig.passives.maxLevel ?? null;
}

function diminishingValue(base, rank, falloff = 0.08, minimum = 1) {
  return Math.max(minimum, base / (1 + Math.max(0, rank - 1) * falloff));
}

function milestoneBonus(rank, interval, amount = 1) {
  return rank > 0 && rank % interval === 0 ? amount : 0;
}

export function scaleDamageAmount(base, rank) {
  return Math.max(1, Math.round(base + Math.sqrt(Math.max(0, rank - 1)) * 1.4));
}

export function scaleCooldownMultiplier(rank, baseReduction = 0.06) {
  const reduction = baseReduction / (1 + Math.max(0, rank - 1) * 0.14);
  return 1 - reduction;
}

export function scaleFlatStat(base, rank, falloff = 0.07, minimum = 1) {
  return Math.max(minimum, Math.round(diminishingValue(base, rank, falloff, base)));
}

export function scalePercentStat(base, rank, falloff = 0.1, minimum = 0.01) {
  return Math.max(minimum, diminishingValue(base, rank, falloff, base));
}

export function getPassiveTotalEffect(passiveId, rank) {
  const config = GameConfig.passives[passiveId];

  if (!config || rank <= 0) {
    return {};
  }

  switch (passiveId) {
    case "spellbook": {
      let cooldownMultiplier = 1;

      for (let level = 1; level <= rank; level += 1) {
        cooldownMultiplier *= scaleCooldownMultiplier(level, 0.06);
      }

      return { cooldownMultiplier };
    }
    case "powerStone":
      return {
        damageBonus: Array.from({ length: rank }, (_, index) =>
          scaleDamageAmount(config.damageBonus ?? 3, index + 1),
        ).reduce((sum, value) => sum + value, 0),
      };
    case "windBoots":
      return {
        moveSpeedBonus: Array.from({ length: rank }, (_, index) =>
          scaleFlatStat(config.moveSpeedBonus ?? 22, index + 1, 0.08, 6),
        ).reduce((sum, value) => sum + value, 0),
      };
    case "magnetCharm":
      return {
        magnetBonus: Array.from({ length: rank }, (_, index) =>
          scaleFlatStat(config.magnetBonus ?? 34, index + 1, 0.06, 8),
        ).reduce((sum, value) => sum + value, 0),
      };
    case "ironHeart":
      return {
        maxHealthBonus: Array.from({ length: rank }, (_, index) =>
          scaleFlatStat(config.maxHealthBonus ?? 14, index + 1, 0.05, 5),
        ).reduce((sum, value) => sum + value, 0),
      };
    case "cloverCoin":
      return {
        luckBonus: Array.from({ length: rank }, (_, index) =>
          scalePercentStat(config.luckBonus ?? 0.08, index + 1, 0.11, 0.015),
        ).reduce((sum, value) => sum + value, 0),
      };
    default:
      return {};
  }
}

export function getPassiveLevelDelta(passiveId, rank) {
  if (rank <= 0) {
    return {};
  }

  const current = getPassiveTotalEffect(passiveId, rank);
  const previous = getPassiveTotalEffect(passiveId, rank - 1);
  const delta = {};

  if (passiveId === "spellbook") {
    const previousMult = previous.cooldownMultiplier ?? 1;
    const currentMult = current.cooldownMultiplier ?? 1;
    return { cooldownMultiplier: currentMult / previousMult };
  }

  for (const key of new Set([...Object.keys(current), ...Object.keys(previous)])) {
    delta[key] = (current[key] ?? 0) - (previous[key] ?? 0);
  }

  return delta;
}

const PASSIVE_PREVIEW = {
  spellbook: {
    rank1: "Reduce cooldowns on all weapons and spells by 6%.",
    scaling: (_nextRank, delta) =>
      `Next: ${Math.max(1, Math.round((1 - (delta.cooldownMultiplier ?? 1)) * 100))}% faster cadence`,
  },
  powerStone: {
    rank1: "Add 3 damage to every weapon and spell.",
    scaling: (_nextRank, delta) => `Next: +${Math.round(delta.damageBonus ?? 0)} damage`,
  },
  windBoots: {
    rank1: "Move faster between enemy packs.",
    scaling: (_nextRank, delta) => `Next: +${Math.round(delta.moveSpeedBonus ?? 0)} move speed`,
  },
  magnetCharm: {
    rank1: "Memory shards drift toward your lantern.",
    scaling: (_nextRank, delta) => `Next: +${Math.round(delta.magnetBonus ?? 0)} pickup range`,
  },
  ironHeart: {
    rank1: "Raise maximum health and heal 14 HP.",
    scaling: (_nextRank, delta) => `Next: +${Math.round(delta.maxHealthBonus ?? 0)} max HP`,
  },
  cloverCoin: {
    rank1: "Gain 8% chest luck.",
    scaling: (_nextRank, delta) =>
      `Next: +${Math.round((delta.luckBonus ?? 0) * 100)}% chest luck`,
  },
  firePaw: {
    rank1: "Strikes may ignite enemies.",
    scaling: (nextRank) => `Next: Rank ${nextRank} — hotter ignites`,
  },
  criticalClaws: {
    rank1: "Land sharper critical hits.",
    scaling: (nextRank) => `Next: Rank ${nextRank} — wider crit window`,
  },
  frostFang: {
    rank1: "Hits may chill and slow foes.",
    scaling: (nextRank) => `Next: Rank ${nextRank} — stronger chills`,
  },
  lightningClaw: {
    rank1: "Critical hits crackle with lightning.",
    scaling: (nextRank) => `Next: Rank ${nextRank} — longer arcs`,
  },
  chainChance: {
    rank1: "Hits may chain to nearby enemies.",
    scaling: (nextRank) => `Next: Rank ${nextRank} — more chains`,
  },
  poisonRelic: {
    rank1: "Attacks may poison foes.",
    scaling: (nextRank) => `Next: Rank ${nextRank} — deeper toxin`,
  },
  shadowRelic: {
    rank1: "A faint shadow follows your steps.",
    scaling: (nextRank) => `Next: Rank ${nextRank} — deeper veil`,
  },
  lifeSteal: {
    rank1: "Kills restore a sliver of HP.",
    scaling: (nextRank) => `Next: Rank ${nextRank} — stronger drain`,
  },
};

export function getPassiveUpgradePreview(passiveId, currentRank) {
  const meta = PASSIVE_PREVIEW[passiveId];
  const nextRank = currentRank + 1;
  const delta = getPassiveLevelDelta(passiveId, nextRank);
  const hardCap = getPassiveHardCap(passiveId);
  const isInfinite = isInfinitePassiveLevels() && hardCap == null;

  return {
    rank: currentRank,
    nextRank,
    maxRank: hardCap,
    isInfinite,
    rankLabel: formatRankLabel(nextRank, hardCap, isInfinite, currentRank === 0),
    description:
      currentRank === 0
        ? meta?.rank1 ?? "Gain a new relic power."
        : meta?.scaling?.(nextRank, delta) ?? "Relic power increases.",
    nextRankPreview: meta?.scaling?.(nextRank, delta) ?? null,
  };
}

function scaleWeaponUpgradeEntry(template, overflowRank) {
  const stat = template.stat;

  if (template.multiplier !== undefined || stat === "cooldown") {
    const multiplier = scaleCooldownMultiplier(overflowRank, 0.06);
    const percent = Math.max(1, Math.round((1 - multiplier) * 100));

    return {
      stat: "cooldown",
      multiplier,
      label: `Cooldown -${percent}%`,
    };
  }

  if (stat === "pierce" || stat === "bladeCount" || stat === "strikes") {
    const amount = milestoneBonus(overflowRank, 4, 1);

    return {
      stat,
      amount,
      label: amount > 0 ? `${labelForStat(stat)} +${amount}` : `${labelForStat(stat)} refined`,
      skipApply: amount <= 0,
    };
  }

  const baseAmount = template.amount ?? 4;
  const amount = scaleDamageAmount(baseAmount, overflowRank);

  return {
    stat,
    amount,
    label: `${labelForStat(stat)} +${amount}`,
  };
}

function labelForStat(stat) {
  const labels = {
    projectileDamage: "Damage",
    damage: "Damage",
    projectileSpeed: "Projectile speed",
    radius: "Radius",
    bladeRadius: "Blade size",
    orbitSpeed: "Orbit speed",
    pierce: "Pierce",
    bladeCount: "Blade count",
    strikes: "Strikes",
  };

  return labels[stat] ?? stat;
}

const EVOLVED_WEAPON_CYCLE = [
  { stat: "projectileDamage", amount: 5 },
  { stat: "damage", amount: 5 },
  { stat: "cooldown", multiplier: 0.94 },
  { stat: "radius", amount: 18 },
  { stat: "strikes", amount: 0, milestone: 4 },
];

export function resolveWeaponUpgrade(weapon, nextLevel) {
  const table = weapon.upgrades;

  if (table?.length && nextLevel - 1 <= table.length) {
    return { ...table[nextLevel - 2], source: "table" };
  }

  const overflow = table?.length ? nextLevel - table.length - 1 : nextLevel - 1;

  if (table?.length) {
    const template = table[(overflow - 1) % table.length];
    return scaleWeaponUpgradeEntry(template, overflow);
  }

  const template = EVOLVED_WEAPON_CYCLE[(overflow - 1) % EVOLVED_WEAPON_CYCLE.length];
  return scaleWeaponUpgradeEntry(template, overflow);
}

export function getWeaponUpgradePreview(weapon, currentLevel) {
  const nextLevel = currentLevel + 1;
  const upgrade = resolveWeaponUpgrade(weapon, nextLevel);
  const hardCap = getWeaponHardCap(weapon.id);
  const isInfinite = isInfiniteWeaponLevels() && hardCap == null;

  return {
    rank: currentLevel,
    nextRank: nextLevel,
    maxRank: hardCap,
    isInfinite,
    rankLabel: formatRankLabel(nextLevel, hardCap, isInfinite, currentLevel === 0),
    description: upgrade.label ?? "Tool power increases.",
    nextRankPreview: upgrade.skipApply ? "Refines existing power" : upgrade.label,
    upgrade,
  };
}

export function formatRankLabel(rank, maxRank, isInfinite, isNew = false) {
  if (isNew) {
    return "Rank 1";
  }

  if (isInfinite || maxRank == null || maxRank === Number.POSITIVE_INFINITY) {
    return `Rank ${rank}`;
  }

  return `${rank}/${maxRank}`;
}

export function applyWeaponUpgradeStat(weapon, upgrade) {
  if (upgrade.skipApply) {
    return;
  }

  if (upgrade.multiplier !== undefined && weapon[upgrade.stat] !== undefined) {
    weapon[upgrade.stat] *= upgrade.multiplier;
    return;
  }

  if (upgrade.amount !== undefined) {
    weapon[upgrade.stat] = (weapon[upgrade.stat] ?? 0) + upgrade.amount;
  }
}

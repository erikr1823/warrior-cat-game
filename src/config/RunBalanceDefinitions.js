/**
 * Mid-run balance & reward pacing — tune here for the 10–15 minute feel.
 * Systems read these helpers; existing scaling formulas stay in place.
 */

export const RUN_BALANCE = {
  enemyHp: {
    /** Base HP growth per second (GameConfig.waves.scaling mirrors this). */
    healthGrowthPerSecond: 0.0065,
    maxHealthMultiplier: 2,
    postMinute10Start: 600,
    /** Extra dampen on total HP mult after minute 10 (challenge via count, not sponges). */
    postMinute10Dampen: 0.86,
    /** Per late-game biome cycle — was 0.055. */
    lateGameHealthPerCycle: 0.038,
    /** More enemies instead of tankier — was 0.028 / max 0.35. */
    lateGameSpawnPressurePerCycle: 0.032,
    lateGameSpawnPressureMax: 0.42,
    /** Extra spawn pressure kick at minute 10. */
    postMinute10SpawnBoost: 1.08,
  },
  eliteHp: {
    shielded: 1.52,
    splitter: 1.14,
  },
  bossHp: {
    healthScalePerSpawn: 0.1,
    timeHealthScale: 0.11,
    timeHealthDivisor: 600,
    floorHealthScale: 0.045,
    levelHealthScale: 0.035,
  },
  xp: {
    postMinute10Start: 600,
    postMinute10Multiplier: 1.2,
    postMinute12Multiplier: 1.28,
    /** Added to green/red gem drop rolls after minute 10. */
    gemTierBonusAfter10: { green: 0.08, red: 0.04 },
    /** Multiplier on gem XP value after minute 10. */
    gemValueMultiplierAfter10: 1.15,
  },
  rewards: {
    postMinute10Start: 600,
    postMinute12Start: 720,
    /** getFloorRewardScale coefficients — softer than old 0.06 / 0.04. */
    floorScalePerFloor: 0.045,
    floorScalePerMinute: 0.03,
    floorScaleMinuteOffset: 2,
    /** Cap reward weight explosion when floor id jumps at minute 10. */
    floorScaleCap: 4.8,
    /** After minute 10, floor term uses this reduced coefficient. */
    postMinute10FloorScalePerFloor: 0.022,
    chestEvolutionBonusAfter10: 0.05,
    chestLegendaryWeightBonusAfter10: 0.08,
    buildEvolutionWeightMultiplierAfter12: 1.35,
    chestTierUpgradeChanceAfter10: 0.16,
    merchantLegendaryWeightBonus: 0.3,
    merchantRareChestWeightBonus: 0.4,
    merchantRelicUpgradeWeightBonus: 0.15,
    shrineLegendaryWeightBonus: 0.25,
    shrineEpicWeightBonus: 0.15,
  },
  milestones: [
    {
      id: "minute5",
      minute: 5,
      title: "Patrol Milestone",
      subtitle: "Supply cache uncovered",
      reward: "commonChest",
    },
    {
      id: "minute10",
      minute: 10,
      title: "Midnight Watch",
      subtitle: "Rare catalog reward",
      reward: "rareChest",
    },
    {
      id: "minute15",
      minute: 15,
      title: "Power Surge",
      subtitle: "Evolution within reach",
      reward: "epicOrEvolution",
    },
    {
      id: "minute20",
      minute: 20,
      title: "Legend's Call",
      subtitle: "A blessing stirs",
      reward: "legendaryBlessing",
    },
  ],
  milestoneNotificationDuration: 4.2,
};

export function getRunBalance() {
  return RUN_BALANCE;
}

export function isPostMinute10(survivalTime) {
  return survivalTime >= RUN_BALANCE.enemyHp.postMinute10Start;
}

export function isPostMinute12(survivalTime) {
  return survivalTime >= RUN_BALANCE.rewards.postMinute12Start;
}

/** Apply post–minute 10 HP dampen without removing base scaling. */
export function applyPostMinute10HpDampen(multiplier, survivalTime) {
  if (!isPostMinute10(survivalTime)) {
    return multiplier;
  }

  return multiplier * RUN_BALANCE.enemyHp.postMinute10Dampen;
}

export function getLateGameHealthMultiplierBalanced(survivalTime, cycle) {
  if (cycle < 0) {
    return 1;
  }

  return 1 + cycle * RUN_BALANCE.enemyHp.lateGameHealthPerCycle;
}

export function getLateGameSpawnPressureBalanced(survivalTime, cycle) {
  if (cycle < 0) {
    return 1;
  }

  const { lateGameSpawnPressurePerCycle, lateGameSpawnPressureMax, postMinute10SpawnBoost } =
    RUN_BALANCE.enemyHp;
  let pressure = 1 + Math.min(lateGameSpawnPressureMax, cycle * lateGameSpawnPressurePerCycle);

  if (isPostMinute10(survivalTime)) {
    pressure *= postMinute10SpawnBoost;
  }

  return pressure;
}

export function getFloorRewardScaleBalanced(floor, survivalMinutes) {
  const config = RUN_BALANCE.rewards;
  const floorTerm = Math.max(0, floor - 1);
  const minuteTerm = Math.max(0, survivalMinutes - config.floorScaleMinuteOffset);

  let floorScale = 1;

  if (survivalMinutes >= config.postMinute10Start / 60) {
    floorScale += floorTerm * config.postMinute10FloorScalePerFloor + minuteTerm * config.floorScalePerMinute;
  } else {
    floorScale += floorTerm * config.floorScalePerFloor + minuteTerm * config.floorScalePerMinute;
  }

  return Math.min(config.floorScaleCap, floorScale);
}

export function getRunXpMultiplier(survivalTime, baseMultiplier = 1) {
  const config = RUN_BALANCE.xp;
  let mult = baseMultiplier;

  if (survivalTime >= config.postMinute12Start) {
    mult *= config.postMinute12Multiplier;
  } else if (survivalTime >= config.postMinute10Start) {
    mult *= config.postMinute10Multiplier;
  }

  return mult;
}

export function getXpGemTierRollBonus(survivalTime) {
  if (!isPostMinute10(survivalTime)) {
    return { green: 0, red: 0 };
  }

  return RUN_BALANCE.xp.gemTierBonusAfter10;
}

export function getXpGemValueMultiplier(survivalTime) {
  if (!isPostMinute10(survivalTime)) {
    return 1;
  }

  return RUN_BALANCE.xp.gemValueMultiplierAfter10;
}

export function getChestEvolutionChanceBonus(survivalTime) {
  if (!isPostMinute10(survivalTime)) {
    return 0;
  }

  return RUN_BALANCE.rewards.chestEvolutionBonusAfter10;
}

export function getChestLegendaryWeightBonus(survivalTime) {
  if (!isPostMinute10(survivalTime)) {
    return 0;
  }

  return RUN_BALANCE.rewards.chestLegendaryWeightBonusAfter10;
}

export function getBuildEvolutionWeightMultiplier(survivalTime) {
  if (!isPostMinute12(survivalTime)) {
    return 1;
  }

  return RUN_BALANCE.rewards.buildEvolutionWeightMultiplierAfter12;
}

export function maybeUpgradeChestTier(tierId, survivalTime) {
  if (!isPostMinute10(survivalTime)) {
    return tierId;
  }

  if (Math.random() >= RUN_BALANCE.rewards.chestTierUpgradeChanceAfter10) {
    return tierId;
  }

  const upgrades = { common: "rare", rare: "epic", epic: "epic" };
  return upgrades[tierId] ?? tierId;
}

export function getMerchantOfferWeight(offerId, baseWeight, survivalTime) {
  if (!isPostMinute10(survivalTime)) {
    return baseWeight;
  }

  const bonuses = RUN_BALANCE.rewards;

  if (offerId === "legendaryChance") {
    return baseWeight + bonuses.merchantLegendaryWeightBonus;
  }

  if (offerId === "rareChest") {
    return baseWeight + bonuses.merchantRareChestWeightBonus;
  }

  if (offerId === "relicUpgrade" || offerId === "abilityUpgrade") {
    return baseWeight + bonuses.merchantRelicUpgradeWeightBonus;
  }

  return baseWeight;
}

export function getShrineBlessingWeight(blessingId, baseWeight, survivalTime) {
  if (!isPostMinute10(survivalTime)) {
    return baseWeight;
  }

  const bonuses = RUN_BALANCE.rewards;

  if (blessingId === "relicSummons" || blessingId === "moonsBargain") {
    return baseWeight + bonuses.shrineLegendaryWeightBonus;
  }

  if (blessingId === "warriorsPact" || blessingId === "gildedTithe") {
    return baseWeight + bonuses.shrineEpicWeightBonus;
  }

  return baseWeight;
}

export function getBalanceDebugSnapshot(game) {
  const survivalTime = game.survivalTime ?? 0;
  const waveDirector = game.spawner?.getWaveDirector?.();
  const bossDefeated = game.bossDefeatedCount ?? 0;
  const enemyHpMult = waveDirector
    ? applyPostMinute10HpDampen(waveDirector.getHealthMultiplier(survivalTime, bossDefeated), survivalTime)
    : 1;
  const floor = game.spawner?.getRunDirector?.().getFloor(survivalTime) ?? 1;
  const minutes = survivalTime / 60;
  const rewardScale = getFloorRewardScaleBalanced(floor, minutes);
  const baseXp = game.runModifiers?.xpMultiplier ?? 1;
  const xpMult = getRunXpMultiplier(survivalTime, baseXp) * (game.runEventXpMultiplier ?? 1);
  const runDamage = game.runModifiers?.damageMultiplier ?? 1;
  const synergyDamage = game.synergySystem?.getDamageMultiplier?.() ?? 1;
  const relicDamage = game.legendaryRelicSystem?.getOutgoingDamageMultiplier?.(game) ?? 1;
  const estimatedDamageMult = runDamage * synergyDamage * relicDamage;

  return {
    survivalTime,
    survivalLabel: formatMinutes(survivalTime),
    enemyHpMultiplier: enemyHpMult,
    xpMultiplier: xpMult,
    rewardQualityMultiplier: rewardScale,
    estimatedDamageMultiplier: estimatedDamageMult,
  };
}

function formatMinutes(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

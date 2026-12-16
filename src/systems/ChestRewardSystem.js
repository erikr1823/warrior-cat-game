import { GameConfig } from "../config/GameConfig.js";
import { getWeaponDefinition } from "../config/WeaponDefinitions.js";
import { getPassiveDefinition } from "../config/PassiveDefinitions.js";
import { getPassiveUpgradePreview, getWeaponUpgradePreview } from "../config/UpgradeScaling.js";
import {
  BUILD_RELIC_IDS,
  CHEST_REWARD_WEIGHTS,
  CHEST_TIER_WEIGHT_MULTIPLIERS,
  getChestTier,
  getFloorRewardScale,
} from "../config/ChestDefinitions.js";
import { getLegendaryRelicDefinition } from "../config/LegendaryRelicDefinitions.js";
import { getBuildEvolution, getAllBuildEvolutions, formatRequirementProgress } from "../config/BuildEvolutionDefinitions.js";
import {
  getChestEvolutionChanceBonus,
  getChestLegendaryWeightBonus,
  getBuildEvolutionWeightMultiplier,
  maybeUpgradeChestTier,
} from "../config/RunBalanceDefinitions.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";

export class ChestRewardSystem {
  rollRewards(game, options = {}) {
    let tierId = options.tier ?? "common";
    tierId = maybeUpgradeChestTier(tierId, game.survivalTime ?? 0);
    const tierDef = getChestTier(tierId);
    const bloodPrice = options.bloodPrice === true;
    const floor = game.spawner?.getRunDirector?.().getFloor(game.survivalTime) ?? 1;
    const floorScale = getFloorRewardScale(floor, game.survivalTime / 60);
    const rewards = [];
    const count = tierDef.rewardCount ?? 1;
    const usedKinds = new Set();

    for (let index = 0; index < count; index += 1) {
      const reward = this.rollSingleReward(game, {
        tierId,
        tierDef,
        bloodPrice,
        floorScale,
        usedKinds,
        allowEvolution: index === 0,
      });

      if (reward) {
        rewards.push(reward);
        usedKinds.add(reward.type);
      }
    }

    if (rewards.length === 0) {
      rewards.push(this.buildCoinsReward(game, tierDef, floorScale));
    }

    return {
      tier: tierId,
      tierDef,
      rewards,
      revealIndex: 0,
    };
  }

  /** @deprecated Use rollRewards — kept for compatibility */
  rollReward(game, options = {}) {
    const bundle = this.rollRewards(game, options);
    return bundle.rewards[0] ?? null;
  }

  rollSingleReward(game, options) {
    const { tierId, tierDef, bloodPrice, floorScale, usedKinds, allowEvolution } = options;

    if (allowEvolution && tierDef.evolutionChance > 0) {
      const evolutions = game.weaponSystem.getAvailableEvolutions(game);

      if (evolutions.length > 0 && Math.random() < tierDef.evolutionChance + (game.runModifiers?.evolutionChanceBonus ?? 0) + getChestEvolutionChanceBonus(game.survivalTime ?? 0)) {
        const evolution = evolutions[Math.floor(Math.random() * evolutions.length)];
        return this.buildEvolutionReward(evolution, tierDef);
      }
    }

    const pool = this.buildRewardPool(game, tierId, bloodPrice, floorScale, usedKinds);

    if (pool.length === 0) {
      return null;
    }

    const pick = this.pickWeighted(pool);
    return this.buildRewardFromPick(game, pick, tierDef, floorScale);
  }

  buildRewardPool(game, tierId, bloodPrice, floorScale, usedKinds) {
    const multipliers = CHEST_TIER_WEIGHT_MULTIPLIERS[tierId] ?? CHEST_TIER_WEIGHT_MULTIPLIERS.common;
    const tierDef = getChestTier(tierId);
    const pool = [];

    for (const [kind, baseWeight] of Object.entries(CHEST_REWARD_WEIGHTS)) {
      if (usedKinds.has(kind)) {
        continue;
      }

      let weight = baseWeight * (multipliers[kind] ?? 1);

      if (kind === "legendaryRelic") {
        weight += tierDef.legendaryBonus ?? 0;
        weight += getChestLegendaryWeightBonus(game.survivalTime ?? 0);
        weight *= floorScale;
      }

      if (kind === "passiveUpgrade" || kind === "newPassive") {
        weight *= 0.85 + floorScale * 0.15;
      }

      if (kind === "coins" || kind === "heal") {
        weight *= bloodPrice ? 0.55 : 1;
      } else if (bloodPrice) {
        weight *= 1.35;
      }

      if (!this.canOfferKind(game, kind)) {
        continue;
      }

      if (weight > 0) {
        pool.push({ kind, weight });
      }
    }

    return pool;
  }

  canOfferKind(game, kind) {
    if (kind === "weaponUpgrade") {
      return this.getOwnedWeaponUpgrades(game).length > 0;
    }

    if (kind === "passiveUpgrade") {
      return this.getOwnedPassiveUpgrades(game).length > 0;
    }

    if (kind === "newPassive") {
      return game.passiveSystem.getAvailablePassiveChoices().some((c) => c.type === "newPassive");
    }

    if (kind === "newWeapon") {
      return game.weaponSystem.getAvailableWeaponChoices().some((c) => c.type === "newWeapon");
    }

    if (kind === "evolutionHint") {
      return game.buildEvolutionSystem?.getEvolutionHints(game).length > 0;
    }

    if (kind === "buildEvolution") {
      return (game.buildEvolutionSystem?.getAvailableEvolutionChoices(game) ?? []).length > 0;
    }

    if (kind === "legendaryRelic") {
      return game.legendaryRelicSystem?.canOfferLegendaryRelic?.() ?? this.canOfferBuildLegendary(game);
    }

    return true;
  }

  buildRewardFromPick(game, pick, tierDef, floorScale) {
    switch (pick.kind) {
      case "weaponUpgrade":
        return this.buildWeaponUpgradeReward(game, tierDef);
      case "passiveUpgrade":
        return this.buildPassiveUpgradeReward(game, tierDef);
      case "newPassive":
        return this.buildNewPassiveReward(game, tierDef, false);
      case "newWeapon":
        return this.buildNewWeaponReward(game, tierDef);
      case "heal":
        return this.buildHealReward(tierDef, floorScale);
      case "coins":
        return this.buildCoinsReward(game, tierDef, floorScale);
      case "magnet":
        return this.buildMagnetReward(tierDef);
      case "evolutionHint":
        return this.buildEvolutionHintReward(game, tierDef);
      case "buildEvolution":
        return this.buildRelicEvolutionReward(game, tierDef);
      case "legendaryRelic":
        return this.buildLegendaryRelicReward(game, tierDef);
      default:
        return this.buildCoinsReward(game, tierDef, floorScale);
    }
  }

  buildRelicEvolutionReward(game, tierDef) {
    const choices = game.buildEvolutionSystem?.getAvailableEvolutionChoices(game) ?? [];
    const choice = choices[Math.floor(Math.random() * choices.length)];
    const evolution = getBuildEvolution(choice?.evolutionId);

    if (!evolution) {
      return this.buildCoinsReward(game, tierDef, 1);
    }

    const progress = game.buildEvolutionSystem.getRequirementProgress(game, evolution);

    return {
      type: "buildEvolution",
      evolutionId: evolution.id,
      rarity: evolution.rarity ?? "legendary",
      title: "RELIC EVOLUTION!",
      name: evolution.name,
      headline: "Requirements complete",
      description: evolution.description,
      requirementsText: formatRequirementProgress(progress.parts),
      accent: evolution.color ?? tierDef.color,
      icon: evolution.icon ?? "✦",
      isEvolution: true,
      chestTier: tierDef.name,
    };
  }

  buildEvolutionReward(evolution, tierDef) {
    const baseDefinition = getWeaponDefinition(evolution.baseWeaponId);
    const passiveDefinition = getPassiveDefinition(evolution.requiredPassiveId);

    return {
      type: "weaponEvolution",
      evolution,
      rarity: "legendary",
      title: "Tale Rewritten!",
      name: evolution.evolvedName,
      headline: `${baseDefinition?.name ?? evolution.baseWeaponId} → ${evolution.evolvedName}`,
      description: `${evolution.description} Bonded with ${passiveDefinition?.name ?? evolution.requiredPassiveId}.`,
      accent: evolution.accent ?? tierDef.color,
      icon: evolution.icon ?? "✦",
      isEvolution: true,
      chestTier: tierDef.name,
    };
  }

  buildWeaponUpgradeReward(game, tierDef) {
    const weaponId = this.pickRandom(this.getOwnedWeaponUpgrades(game));
    const weapon = game.weaponSystem.weapons.get(weaponId);
    const definition = getWeaponDefinition(weaponId);
    const preview = weapon ? getWeaponUpgradePreview(weapon, weapon.level) : null;

    return {
      type: "weaponUpgrade",
      weaponId,
      rarity: "rare",
      title: "Tool Awakened!",
      name: definition?.name ?? weaponId,
      headline: preview ? `Rank up → ${preview.rankLabel}` : "+1 Rank",
      description: preview?.nextRankPreview ?? preview?.description ?? "The tool grows sharper.",
      accent: tierDef.color,
      icon: "📖",
      chestTier: tierDef.name,
    };
  }

  buildPassiveUpgradeReward(game, tierDef) {
    const passiveId = this.pickRandom(this.getOwnedPassiveUpgrades(game));
    const definition = getPassiveDefinition(passiveId);
    const currentLevel = game.passiveSystem.getLevel(passiveId);
    const preview = getPassiveUpgradePreview(passiveId, currentLevel);

    return {
      type: "passiveUpgrade",
      passiveId,
      rarity: "rare",
      title: "Relic Reinforced!",
      name: definition?.name ?? passiveId,
      headline: `Rank up → ${preview.rankLabel}`,
      description: preview.nextRankPreview ?? preview.description ?? "A relic grows stronger.",
      accent: tierDef.color,
      icon: "✦",
      chestTier: tierDef.name,
    };
  }

  buildNewPassiveReward(game, tierDef, legendary = false) {
    let choices = game.passiveSystem
      .getAvailablePassiveChoices()
      .filter((choice) => choice.type === "newPassive");

    if (legendary) {
      const buildChoices = choices.filter((c) => BUILD_RELIC_IDS.includes(c.passiveId));

      if (buildChoices.length > 0) {
        choices = buildChoices;
      }
    }

    const pick = choices[Math.floor(Math.random() * choices.length)];

    if (!pick) {
      return this.buildCoinsReward(game, tierDef, 1);
    }

    const definition = getPassiveDefinition(pick.passiveId);

    return {
      type: "newPassive",
      passiveId: pick.passiveId,
      ranks: legendary ? 2 : 1,
      rarity: legendary ? "legendary" : "epic",
      title: legendary ? "Legendary Relic!" : "New Relic!",
      name: definition?.name ?? pick.passiveId,
      headline: legendary ? "Legendary discovery" : "Rank 1 unlocked",
      description: pick.description ?? definition?.description ?? "A new power joins your build.",
      accent: definition?.color ?? tierDef.color,
      icon: "☽",
      chestTier: tierDef.name,
    };
  }

  buildNewWeaponReward(game, tierDef) {
    const choices = game.weaponSystem
      .getAvailableWeaponChoices()
      .filter((choice) => choice.type === "newWeapon");
    const pick = choices[Math.floor(Math.random() * choices.length)];

    if (!pick) {
      return this.buildCoinsReward(game, tierDef, 1);
    }

    const definition = getWeaponDefinition(pick.weaponId);

    return {
      type: "newWeapon",
      weaponId: pick.weaponId,
      rarity: "epic",
      title: "New Tool!",
      name: definition?.name ?? pick.weaponId,
      headline: "Rank 1 unlocked",
      description: pick.description ?? definition?.description ?? "A new automatic tool joins the fight.",
      accent: tierDef.color,
      icon: "⚔",
      chestTier: tierDef.name,
    };
  }

  buildHealReward(tierDef, floorScale) {
    const amount = Math.round((GameConfig.chests.healAmount ?? 50) * (0.85 + floorScale * 0.12));

    return {
      type: "heal",
      amount,
      rarity: "common",
      title: "Warmth Returns!",
      name: "Healing Burst",
      headline: `+${amount} HP`,
      description: "Steam and story-light mend your wounds.",
      accent: "#59d36f",
      icon: "♥",
      chestTier: tierDef.name,
    };
  }

  buildCoinsReward(game, tierDef, floorScale) {
    const luck = game.passiveSystem.getChestLuck();
    const amount = Math.round(
      (GameConfig.chests.coinReward ?? 85) * (0.7 + floorScale * 0.2) * (1 + luck * 0.5),
    );

    return {
      type: "coins",
      amount,
      rarity: "common",
      title: "Catalog Spill!",
      name: "Memory Coins",
      headline: `+${amount} Memory Coins`,
      description: "The catalog chest spills glittering memory coins.",
      accent: "#ffe09a",
      icon: "◎",
      chestTier: tierDef.name,
    };
  }

  buildMagnetReward(tierDef) {
    return {
      type: "magnet",
      rarity: "rare",
      title: "Magnet Surge!",
      name: "Recall Magnet",
      headline: "Recalls XP, coins and a nearby chest",
      description: "Collect XP and coins from across the map, plus the closest chest in range.",
      accent: "#43a9ff",
      icon: "🧲",
      chestTier: tierDef.name,
    };
  }

  buildEvolutionHintReward(game, tierDef) {
    const hints = game.buildEvolutionSystem?.getEvolutionHints(game) ?? [];
    const hint = hints[Math.floor(Math.random() * hints.length)];
    const evolution = hint ? getBuildEvolution(hint.id) : getAllBuildEvolutions()[0];
    let bonusRelicId = null;

    if (evolution) {
      const ownedIngredient = evolution.requirements.find(
        (req) => req.relicId && game.passiveSystem.ownsPassive(req.relicId),
      );

      bonusRelicId = ownedIngredient?.relicId ?? evolution.requirements.find((req) => req.relicId)?.relicId;
    }

    return {
      type: "evolutionHint",
      evolutionId: evolution?.id,
      bonusRelicId,
      rarity: "epic",
      title: "Evolution Insight!",
      name: evolution?.name ?? "Hidden Evolution",
      headline: hint?.detail ?? "A build path reveals itself",
      description: hint
        ? `Keep pushing this build: ${hint.detail}`
        : "Ancient whispers hint at a powerful relic fusion.",
      accent: evolution?.color ?? tierDef.color,
      icon: evolution?.icon ?? "✦",
      chestTier: tierDef.name,
    };
  }

  canOfferBuildLegendary(game) {
    return BUILD_RELIC_IDS.some((id) => !game.passiveSystem.ownsPassive(id))
      || BUILD_RELIC_IDS.some((id) => game.passiveSystem.ownsPassive(id));
  }

  buildLegendaryRelicReward(game, tierDef) {
    if (game.legendaryRelicSystem?.canOfferLegendaryRelic()) {
      const relicId = game.legendaryRelicSystem.pickRandomRelicId(game);
      const definition = getLegendaryRelicDefinition(relicId);
      const currentRank = game.legendaryRelicSystem.getRank(relicId);
      const isRankUp = currentRank > 0;

      return {
        type: "legendaryRelic",
        relicId,
        ranks: 1,
        rarity: "legendary",
        title: "Legendary Relic!",
        name: definition?.name ?? relicId,
        headline: isRankUp ? `Rank ${currentRank + 1}` : "Legendary discovery",
        description: isRankUp
          ? definition?.rankDescription?.(currentRank + 1) ?? "A mythic relic grows stronger."
          : definition?.description ?? "A mythic relic joins your build.",
        accent: definition?.color ?? "#ffe09a",
        icon: definition?.icon ?? "☀",
        isLegendary: true,
        chestTier: tierDef.name,
      };
    }

    const unownedBuild = BUILD_RELIC_IDS.filter((id) => !game.passiveSystem.ownsPassive(id));

    if (unownedBuild.length > 0) {
      const passiveId = unownedBuild[Math.floor(Math.random() * unownedBuild.length)];
      const definition = getPassiveDefinition(passiveId);

      return {
        type: "legendaryRelic",
        passiveId,
        ranks: 2,
        rarity: "legendary",
        title: "Legendary Relic!",
        name: definition?.name ?? passiveId,
        headline: "Legendary discovery",
        description: definition?.description ?? "A mythic relic joins your build.",
        accent: definition?.color ?? "#ffe09a",
        icon: "☀",
        chestTier: tierDef.name,
      };
    }

    const ownedBuild = BUILD_RELIC_IDS.filter((id) => game.passiveSystem.ownsPassive(id));
    const passiveId = ownedBuild[Math.floor(Math.random() * ownedBuild.length)] ?? "firePaw";
    const definition = getPassiveDefinition(passiveId);

    return {
      type: "legendaryRelic",
      passiveId,
      ranks: 2,
      rarity: "legendary",
      title: "Legendary Relic!",
      name: definition?.name ?? passiveId,
      headline: "+2 Ranks",
      description: "A mythic relic surges with forbidden power.",
      accent: definition?.color ?? "#ffe09a",
      icon: "☀",
      chestTier: tierDef.name,
    };
  }

  getOwnedWeaponUpgrades(game) {
    return game.weaponSystem
      .getAvailableWeaponChoices()
      .filter((choice) => choice.type === "weaponUpgrade")
      .map((choice) => choice.weaponId);
  }

  getOwnedPassiveUpgrades(game) {
    return game.passiveSystem
      .getAvailablePassiveChoices()
      .filter((choice) => choice.type === "passiveUpgrade")
      .map((choice) => choice.passiveId);
  }

  pickWeighted(pool) {
    const totalWeight = pool.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = Math.random() * totalWeight;

    for (const entry of pool) {
      roll -= entry.weight;

      if (roll <= 0) {
        return entry;
      }
    }

    return pool[pool.length - 1];
  }

  applyReward(game, reward) {
    if (!reward) {
      return;
    }

    if (reward.type === "weaponEvolution") {
      const evolvedWeapon = game.weaponSystem.evolveWeapon(reward.evolution);

      if (evolvedWeapon) {
        game.passiveSystem.applyWeaponPassivesToWeapon(evolvedWeapon);
        game.runEvolutions.push(reward.evolution.evolvedName);
      }

      game.feedback.onWeaponEvolution();
      return;
    }

    if (reward.type === "weaponUpgrade") {
      game.weaponSystem.levelUpWeapon(reward.weaponId);
      return;
    }

    if (reward.type === "passiveUpgrade") {
      game.passiveSystem.levelUpPassive(reward.passiveId, game);
      return;
    }

    if (reward.type === "newPassive") {
      const ranks = reward.ranks ?? 1;

      for (let rank = 0; rank < ranks; rank += 1) {
        game.passiveSystem.addPassive(reward.passiveId, game);
      }

      return;
    }

    if (reward.type === "legendaryRelic") {
      if (reward.relicId) {
        game.legendaryRelicSystem?.addRelic(reward.relicId, reward.ranks ?? 1);
        game.feedback?.spawnBurst(
          game.player.position.x,
          game.player.position.y,
          reward.accent ?? "#ffe09a",
          18,
        );
        return;
      }

      const ranks = reward.ranks ?? 1;

      for (let rank = 0; rank < ranks; rank += 1) {
        game.passiveSystem.addPassive(reward.passiveId, game);
      }

      return;
    }

    if (reward.type === "newWeapon") {
      game.weaponSystem.addWeapon(reward.weaponId, game);
      return;
    }

    if (reward.type === "heal") {
      applyPlayerHeal(game, reward.amount);
      return;
    }

    if (reward.type === "coins") {
      game.coins += reward.amount;
      return;
    }

    if (reward.type === "magnet") {
      game.magnetSystem.activateBurst(game);
      game.feedback.onMagnetPickup?.(game.player.position.x, game.player.position.y);
      return;
    }

    if (reward.type === "buildEvolution" && reward.evolutionId) {
      game.buildEvolutionSystem?.applyEvolution(reward.evolutionId, game);
      return;
    }

    if (reward.type === "evolutionHint" && reward.bonusRelicId) {
      if (game.passiveSystem.ownsPassive(reward.bonusRelicId)) {
        game.passiveSystem.levelUpPassive(reward.bonusRelicId, game);
      } else {
        game.passiveSystem.addPassive(reward.bonusRelicId, game);
      }
    }
  }

  applyAllRewards(game, bundle) {
    for (const reward of bundle?.rewards ?? []) {
      this.applyReward(game, reward);
    }
  }

  pickRandom(items) {
    if (!items?.length) {
      return null;
    }

    return items[Math.floor(Math.random() * items.length)];
  }
}

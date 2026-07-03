import { GameConfig } from "../config/GameConfig.js";
import {
  getPermanentUpgradeDefinition,
  getPermanentUpgradeCost,
  getUpgradesForBuilding,
  PERMANENT_UPGRADE_DEFINITIONS,
} from "../config/PermanentUpgradeDefinitions.js";

export class PermanentUpgradeSystem {
  constructor(metaCurrencySystem) {
    this.metaCurrencySystem = metaCurrencySystem;
  }

  getLevel(saveData, upgradeId) {
    return saveData.permanentUpgrades?.[upgradeId] ?? 0;
  }

  getCost(saveData, upgradeId) {
    const definition = getPermanentUpgradeDefinition(upgradeId);

    if (!definition) {
      return null;
    }

    return getPermanentUpgradeCost(definition, this.getLevel(saveData, upgradeId));
  }

  canPurchase(saveData, upgradeId) {
    const definition = getPermanentUpgradeDefinition(upgradeId);

    if (!definition) {
      return false;
    }

    const level = this.getLevel(saveData, upgradeId);

    if (definition.maxLevel != null && level >= definition.maxLevel) {
      return false;
    }

    const cost = getPermanentUpgradeCost(definition, level);

    if (cost == null) {
      return false;
    }

    return this.metaCurrencySystem.canAfford(definition.currency, cost);
  }

  purchase(saveData, upgradeId, saveSystem) {
    if (!this.canPurchase(saveData, upgradeId)) {
      return false;
    }

    const definition = getPermanentUpgradeDefinition(upgradeId);
    const cost = getPermanentUpgradeCost(definition, this.getLevel(saveData, upgradeId));

    if (!this.metaCurrencySystem.spend(definition.currency, cost, saveSystem)) {
      return false;
    }

    saveData.permanentUpgrades[upgradeId] = this.getLevel(saveData, upgradeId) + 1;
    saveSystem?.save(saveData);
    return true;
  }

  getEntriesForBuilding(saveData, buildingId) {
    return getUpgradesForBuilding(buildingId).map((definition) => {
      const level = this.getLevel(saveData, definition.id);
      const cost = getPermanentUpgradeCost(definition, level);
      const isMaxed = definition.maxLevel != null && level >= definition.maxLevel;

      return {
        id: definition.id,
        name: definition.name,
        description: definition.description,
        effectLabel: definition.effectLabel,
        currency: definition.currency,
        level,
        maxLevel: definition.maxLevel,
        cost,
        isMaxed,
        canBuy: !isMaxed && cost != null && this.metaCurrencySystem.canAfford(definition.currency, cost),
        nextPreview: isMaxed
          ? "Max rank reached"
          : `${definition.effectLabel} (Rank ${level + 1})`,
      };
    });
  }

  getTotalEffect(saveData, effectKey) {
    let total = effectKey === "damageTakenMultiplier" ? 1 : 0;

    for (const definition of PERMANENT_UPGRADE_DEFINITIONS) {
      if (definition.effectKey !== effectKey) {
        continue;
      }

      total += this.getLevel(saveData, definition.id) * definition.effectPerRank;
    }

    return total;
  }

  applyToRun(game) {
    const saveData = game.saveData;
    const levels = saveData?.permanentUpgrades ?? {};
    const playerConfig = GameConfig.player;

    game.runModifiers = game.runModifiers ?? {};
    game.runBlessingModifiers = game.runBlessingModifiers ?? {};

    const damageBonus = this.getTotalEffect(saveData, "damageMultiplier");
    const moveBonus = this.getTotalEffect(saveData, "moveSpeedMultiplier");
    const xpBonus = this.getTotalEffect(saveData, "xpMultiplier");
    const pickupBonus = this.getTotalEffect(saveData, "pickupRangeMultiplier");
    const attackSpeedBonus = this.getTotalEffect(saveData, "attackSpeedMultiplier");
    const critBonus = this.getTotalEffect(saveData, "critThresholdBonus");
    const armorMult = Math.max(0.55, this.getTotalEffect(saveData, "damageTakenMultiplier"));
    const maxHealthFlat = this.getTotalEffect(saveData, "maxHealthFlat");
    const healingMult = 1 + this.getTotalEffect(saveData, "healingMultiplier");
    const reviveBonus = this.getTotalEffect(saveData, "reviveChanceBonus");
    const luckBonus = this.getTotalEffect(saveData, "luckBonus");
    const magnetBonus = this.getTotalEffect(saveData, "magnetDropBonus");
    const chestBonus = this.getTotalEffect(saveData, "legendaryChestBonus");
    const repGain = 1 + this.getTotalEffect(saveData, "clanRepGainMultiplier");
    const eventBonus = 1 + this.getTotalEffect(saveData, "eventResourceMultiplier");

    game.runModifiers.damageMultiplier = (game.runModifiers.damageMultiplier ?? 1) * (1 + damageBonus);
    game.runModifiers.moveSpeedMultiplier = (game.runModifiers.moveSpeedMultiplier ?? 1) * (1 + moveBonus);
    game.runModifiers.xpMultiplier = (game.runModifiers.xpMultiplier ?? 1) * (1 + xpBonus);
    game.runModifiers.pickupRangeMultiplier =
      (game.runModifiers.pickupRangeMultiplier ?? 1) * (1 + pickupBonus);
    game.runModifiers.attackSpeedMultiplier = 1 + attackSpeedBonus;
    game.runModifiers.damageTakenMultiplier = armorMult;
    game.runModifiers.healingMultiplier = healingMult;
    game.runModifiers.reviveChanceBonus = reviveBonus;
    game.runModifiers.luckBonus = luckBonus;
    game.runModifiers.magnetDropBonus = magnetBonus;
    game.runModifiers.legendaryChestBonus =
      (game.runModifiers.legendaryChestBonus ?? 0) + chestBonus;
    game.runModifiers.clanRepGainMultiplier = repGain;
    game.runModifiers.eventResourceMultiplier = eventBonus;

    game.runBlessingModifiers.critThresholdBonus =
      (game.runBlessingModifiers.critThresholdBonus ?? 0) + critBonus;

    if (maxHealthFlat > 0) {
      game.player.maxHealth += maxHealthFlat;
      game.player.health = game.player.maxHealth;
    }

    game.player.speed = playerConfig.speed * (game.runModifiers.moveSpeedMultiplier ?? 1);
    game.player.pickupRadius = playerConfig.pickupRadius * (game.runModifiers.pickupRangeMultiplier ?? 1);
    game.player.magnetRadius = playerConfig.magnetRadius * (game.runModifiers.pickupRangeMultiplier ?? 1);

    void levels;
  }
}

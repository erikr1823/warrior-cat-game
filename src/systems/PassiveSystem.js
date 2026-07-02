import { GameConfig } from "../config/GameConfig.js";
import {
  getPassiveDefinition,
  getPassiveHardCap,
  getAllPassiveIds,
  isPassiveInfinite,
} from "../config/PassiveDefinitions.js";
import {
  getPassiveLevelDelta,
  getPassiveUpgradePreview,
  isInfinitePassiveLevels,
} from "../config/UpgradeScaling.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";

function forEachWeapon(game, callback) {
  for (const weapon of game.weaponSystem.weapons.values()) {
    callback(weapon);
  }
}

export class PassiveSystem {
  constructor() {
    this.passives = new Map();
    this.chestLuck = 0;
    this.basePlayerSpeed = 0;
    this.baseMagnetRadius = 0;
    this.baseMaxHealth = 0;
  }

  bindPlayerBaselines(player) {
    this.basePlayerSpeed = player.speed;
    this.baseMagnetRadius = player.magnetRadius;
    this.baseMaxHealth = player.maxHealth;
  }

  ownsPassive(id) {
    return this.passives.has(id);
  }

  getLevel(id) {
    return this.passives.get(id) ?? 0;
  }

  isMaxLevel(id) {
    const hardCap = getPassiveHardCap(id);

    if (hardCap == null && isInfinitePassiveLevels() && isPassiveInfinite(id)) {
      return false;
    }

    return hardCap != null && this.getLevel(id) >= hardCap;
  }

  addPassive(id, game) {
    if (this.ownsPassive(id)) {
      return this.levelUpPassive(id, game);
    }

    this.passives.set(id, 0);
    return this.levelUpPassive(id, game);
  }

  levelUpPassive(id, game) {
    if (this.isMaxLevel(id)) {
      return this.getLevel(id);
    }

    const nextLevel = this.getLevel(id) + 1;
    this.passives.set(id, nextLevel);
    this.applyPassiveLevel(id, game);
    return nextLevel;
  }

  applyPassiveLevel(id, game) {
    const delta = getPassiveLevelDelta(id, this.getLevel(id));

    if (id === "spellbook") {
      if (delta.cooldownMultiplier) {
        forEachWeapon(game, (weapon) => {
          if (weapon.cooldown > 0) {
            weapon.cooldown *= delta.cooldownMultiplier;
          }
        });
      }
      return;
    }

    if (id === "powerStone") {
      if (delta.damageBonus) {
        forEachWeapon(game, (weapon) => {
          if (weapon.projectileDamage !== undefined) {
            weapon.projectileDamage += delta.damageBonus;
          }

          if (weapon.damage !== undefined) {
            weapon.damage += delta.damageBonus;
          }
        });
      }
      return;
    }

    if (id === "windBoots" && delta.moveSpeedBonus) {
      game.player.speed += delta.moveSpeedBonus;
      return;
    }

    if (id === "magnetCharm" && delta.magnetBonus) {
      game.player.magnetRadius += delta.magnetBonus;
      return;
    }

    if (id === "ironHeart" && delta.maxHealthBonus) {
      game.player.maxHealth += delta.maxHealthBonus;
      game.player.health += delta.maxHealthBonus;
      return;
    }

    if (id === "cloverCoin" && delta.luckBonus) {
      this.chestLuck += delta.luckBonus;
    }
  }

  applyWeaponPassivesToWeapon(weapon) {
    for (const [id, level] of this.passives) {
      for (let appliedLevel = 1; appliedLevel <= level; appliedLevel += 1) {
        const delta = getPassiveLevelDelta(id, appliedLevel);

        if (id === "spellbook" && delta.cooldownMultiplier && weapon.cooldown > 0) {
          weapon.cooldown *= delta.cooldownMultiplier;
        }

        if (id === "powerStone" && delta.damageBonus) {
          if (weapon.projectileDamage !== undefined) {
            weapon.projectileDamage += delta.damageBonus;
          }

          if (weapon.damage !== undefined) {
            weapon.damage += delta.damageBonus;
          }
        }
      }
    }
  }

  getChestLuck() {
    return this.chestLuck;
  }

  getOwnedPassiveSummary() {
    return [...this.passives.entries()].map(([id, level]) => {
      const definition = getPassiveDefinition(id);
      const hardCap = getPassiveHardCap(id);
      const isInfinite = isPassiveInfinite(id);

      return {
        id,
        name: definition?.name ?? id,
        level,
        rank: level,
        maxLevel: hardCap,
        color: definition?.color ?? "#fff4dc",
        isInfinite,
        isMaxLevel: this.isMaxLevel(id),
        rankLabel: isInfinite || hardCap == null ? `Rank ${level}` : `${level}/${hardCap}`,
      };
    });
  }

  getAvailablePassiveChoices() {
    return getAllPassiveIds()
      .map((passiveId) => this.buildPassiveChoice(passiveId))
      .filter(Boolean);
  }

  buildPassiveChoice(passiveId) {
    const definition = getPassiveDefinition(passiveId);
    const level = this.getLevel(passiveId);
    const preview = getPassiveUpgradePreview(passiveId, level);

    if (level > 0 && this.isMaxLevel(passiveId)) {
      return null;
    }

    if (level === 0) {
      return {
        type: "newPassive",
        passiveId,
        name: definition?.name ?? passiveId,
        description: preview.description,
        rank: 0,
        maxRank: preview.maxRank,
        isInfinite: preview.isInfinite,
        rankLabel: "Rank 1",
        nextRankPreview: preview.nextRankPreview,
      };
    }

    return {
      type: "passiveUpgrade",
      passiveId,
      name: definition?.name ?? passiveId,
      description: preview.description,
      rank: level,
      maxRank: preview.maxRank,
      isInfinite: preview.isInfinite,
      rankLabel: preview.rankLabel,
      nextRankPreview: preview.nextRankPreview,
    };
  }
}

export function getFallbackChoices() {
  const fallbacks = GameConfig.fallbackUpgrades;

  return [
    {
      type: "fallback",
      id: "heal",
      name: fallbacks.heal.name,
      description: fallbacks.heal.description,
      rank: 0,
      maxRank: Number.POSITIVE_INFINITY,
      isInfinite: true,
    },
    {
      type: "fallback",
      id: "coins",
      name: fallbacks.coins.name,
      description: fallbacks.coins.description,
      rank: 0,
      maxRank: Number.POSITIVE_INFINITY,
      isInfinite: true,
    },
  ];
}

export function applyFallback(game, fallbackId) {
  const fallbacks = GameConfig.fallbackUpgrades;

  if (fallbackId === "heal") {
    applyPlayerHeal(game, fallbacks.heal.amount);
    return;
  }

  if (fallbackId === "coins") {
    game.coins += fallbacks.coins.amount;
  }
}

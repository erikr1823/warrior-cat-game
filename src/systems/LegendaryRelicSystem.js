import {
  getLegendaryRelicDefinition,
  getLegendaryRelicRankBonus,
  LEGENDARY_RELIC_IDS,
} from "../config/LegendaryRelicDefinitions.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";
import { damageEnemy } from "./EnemyDamage.js";
import { directionBetween } from "../core/MathUtils.js";

export class LegendaryRelicSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.relics = new Map();
    this.starclanUsed = false;
    this.nineLivesCharges = 0;
    this.hitCounter = 0;
    this.critChainCounter = 0;
    this.runModifiers = {
      fireShadowBonus: 0,
      summonBonus: 0,
      bloodOathMaxBonus: 0,
      bloodOathThreshold: 0.4,
    };
  }

  owns(id) {
    return this.relics.has(id);
  }

  getRank(id) {
    return this.relics.get(id) ?? 0;
  }

  getOwnedRelics() {
    return [...this.relics.entries()].map(([id, rank]) => ({
      id,
      rank,
      definition: getLegendaryRelicDefinition(id),
    }));
  }

  addRelic(id, ranks = 1) {
    const definition = getLegendaryRelicDefinition(id);

    if (!definition) {
      return 0;
    }

    const current = this.getRank(id);
    const next = Math.min(definition.maxRank, current + ranks);
    this.relics.set(id, next);
    this.applyRelicBonuses(id, next);
    return next - current;
  }

  applyRelicBonuses(id, rank) {
    const bonus = getLegendaryRelicRankBonus(id, rank);

    if (id === "nineLives") {
      this.nineLivesCharges = Math.max(this.nineLivesCharges, bonus.charges ?? 0);
    }

    if (id === "moonfireCrown") {
      this.runModifiers.fireShadowBonus = bonus.elementalBonus ?? 0;
    }

    if (id === "spiritBond") {
      this.runModifiers.summonBonus = bonus.summonBonus ?? 0;
    }

    if (id === "bloodOath") {
      this.runModifiers.bloodOathMaxBonus = bonus.maxBonus ?? 0;
      this.runModifiers.bloodOathThreshold = bonus.threshold ?? 0.4;
    }
  }

  getOutgoingDamageMultiplier(game) {
    let multiplier = 1;

    if (this.owns("ancientFang")) {
      this.hitCounter += 1;
      const rank = this.getRank("ancientFang");
      const bonus = getLegendaryRelicRankBonus("ancientFang", rank);

      if (this.hitCounter % (bonus.everyNth ?? 10) === 0) {
        multiplier *= bonus.multiplier ?? 2.5;
      }
    }

    if (this.owns("bloodOath")) {
      const threshold = this.runModifiers.bloodOathThreshold ?? 0.4;
      const maxBonus = this.runModifiers.bloodOathMaxBonus ?? 0;
      const healthRatio = game.player.health / game.player.maxHealth;

      if (healthRatio <= threshold && maxBonus > 0) {
        const severity = 1 - healthRatio / threshold;
        multiplier += maxBonus * severity;
      }
    }

    return multiplier;
  }

  getElementalDamageMultiplier() {
    return 1 + (this.runModifiers.fireShadowBonus ?? 0);
  }

  getSummonBonus() {
    return this.runModifiers.summonBonus ?? 0;
  }

  onWeaponHit(game, enemy, damage, isCrit) {
    if (isCrit && this.owns("stormheart")) {
      this.critChainCounter += 1;
      const rank = this.getRank("stormheart");
      const bonus = getLegendaryRelicRankBonus("stormheart", rank);

      if (this.critChainCounter % (bonus.chainInterval ?? 3) === 0) {
        const strikeDamage = bonus.strikeDamage ?? 18;
        damageEnemy(
          game,
          enemy,
          strikeDamage,
          directionBetween(game.player.position, enemy.position),
        );
        game.feedback?.spawnBurst(enemy.position.x, enemy.position.y - 20, "#8ad4ff", 8);
      }
    } else if (!isCrit) {
      this.critChainCounter = 0;
    }
  }

  onPlayerDamaged(game) {
    if (!this.owns("nineLives") || this.nineLivesCharges <= 0) {
      return false;
    }

    const healthRatio = game.player.health / game.player.maxHealth;
    const rank = this.getRank("nineLives");
    const bonus = getLegendaryRelicRankBonus("nineLives", rank);

    if (healthRatio > 0.22) {
      return false;
    }

    this.nineLivesCharges -= 1;
    const healAmount = Math.round(game.player.maxHealth * (bonus.healPercent ?? 0.3));
    applyPlayerHeal(game, healAmount);
    game.player.invincibilityTime = Math.max(game.player.invincibilityTime, 1.4);
    game.feedback?.spawnBurst(game.player.position.x, game.player.position.y, "#ffb4d8", 16);
    return true;
  }

  tryRevive(game) {
    if (this.owns("starclanBlessing") && !this.starclanUsed) {
      const rank = this.getRank("starclanBlessing");
      const bonus = getLegendaryRelicRankBonus("starclanBlessing", rank);
      this.starclanUsed = true;
      game.player.isDead = false;
      game.player.health = Math.max(
        1,
        Math.round(game.player.maxHealth * (bonus.reviveHealPercent ?? 0.35)),
      );
      game.player.invincibilityTime = Math.max(
        game.player.invincibilityTime,
        bonus.invulnSeconds ?? 1.2,
      );
      game.feedback?.spawnBurst(game.player.position.x, game.player.position.y, "#ffe09a", 24);
      return true;
    }

    const clanReviveChance = game.runModifiers?.reviveChanceBonus ?? 0;

    if (!game.clanReviveUsed && clanReviveChance > 0 && Math.random() < clanReviveChance) {
      game.clanReviveUsed = true;
      game.player.isDead = false;
      game.player.health = Math.max(1, Math.round(game.player.maxHealth * 0.28));
      game.player.invincibilityTime = Math.max(game.player.invincibilityTime, 1.4);
      game.feedback?.spawnBurst(game.player.position.x, game.player.position.y, "#ffe09a", 20);
      return true;
    }

    return false;
  }

  canOfferLegendaryRelic() {
    return LEGENDARY_RELIC_IDS.some((id) => {
      const definition = getLegendaryRelicDefinition(id);
      return this.getRank(id) < (definition?.maxRank ?? 5);
    });
  }

  pickRandomRelicId(game) {
    const unowned = LEGENDARY_RELIC_IDS.filter((id) => !this.owns(id));

    if (unowned.length > 0) {
      return unowned[Math.floor(Math.random() * unowned.length)];
    }

    const rankable = LEGENDARY_RELIC_IDS.filter((id) => {
      const definition = getLegendaryRelicDefinition(id);
      return this.getRank(id) < (definition?.maxRank ?? 5);
    });

    if (rankable.length > 0) {
      return rankable[Math.floor(Math.random() * rankable.length)];
    }

    return LEGENDARY_RELIC_IDS[Math.floor(Math.random() * LEGENDARY_RELIC_IDS.length)];
  }
}

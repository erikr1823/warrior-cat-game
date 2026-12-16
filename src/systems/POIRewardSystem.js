import { rollShrineBlessings, applyShrineBlessing } from "../config/ShrineBlessingDefinitions.js";
import { RESCUED_CAT_IDS } from "../config/RescuedCatDefinitions.js";
import { LEGENDARY_RELIC_IDS } from "../config/LegendaryRelicDefinitions.js";
import { getPOIDefinition } from "../config/POIDefinitions.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";
import { boostEliteStats, pickAllowedModifier } from "./runEvents/shared.js";
import { applyEnemyModifier } from "../config/EnemyModifiers.js";
import { Enemy } from "../entities/Enemy.js";
import { getWaveForTime } from "../config/WaveDefinitions.js";
import { getWorldForWave } from "../config/WorldDefinitions.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";

function pickLockedHelperCat(saveData) {
  const unlocked = new Set(saveData?.rescuedCats?.unlocked ?? []);

  return RESCUED_CAT_IDS.find((id) => !unlocked.has(id)) ?? null;
}

function pickLegendaryRelic(game) {
  const unowned = LEGENDARY_RELIC_IDS.filter((id) => !game.legendaryRelicSystem?.owns(id));

  if (unowned.length === 0) {
    return LEGENDARY_RELIC_IDS[Math.floor(Math.random() * LEGENDARY_RELIC_IDS.length)] ?? null;
  }

  return unowned[Math.floor(Math.random() * unowned.length)];
}

export class POIRewardSystem {
  beginInteraction(game, poiInstance) {
    const definition = getPOIDefinition(poiInstance.poiId);

    if (!definition) {
      return { summary: "Unknown discovery" };
    }

    switch (definition.rewardType) {
      case "shrineChoice":
        game.shrineBlessings = rollShrineBlessings(3, game.survivalTime ?? 0);
        game.shrineEventInstanceId = `poi-${poiInstance.instanceId}`;
        game.poiShrineInstanceId = poiInstance.instanceId;
        game.state = "shrineChoice";
        game.questSystem?.onShrineDiscovered();
        return { summary: definition.rewardSummary };

      case "subBiome": {
        const entered = game.subBiomeSystem.beginEnter(game, poiInstance, definition);

        if (entered) {
          return { summary: definition.rewardSummary, deferComplete: true };
        }

        return this.applyInstantRewards(game, poiInstance, definition);
      }

      case "rescueHelper": {
        const catId = pickLockedHelperCat(game.saveData);

        if (catId) {
          game.rescuedCatSystem.unlock(catId, game.saveData, game.saveSystem);
          const cat = game.rescuedCatSystem.getDisplayEntries(game.saveData).find((entry) => entry.id === catId);
          game.feedback.spawnBurst(poiInstance.x, poiInstance.y, "#ffe09a", 16);
          game.floatingLabels.push(
            new FloatingLabel(poiInstance.x, poiInstance.y - 24, `${cat?.name ?? "Apprentice"} rescued!`, {
              color: "#ffe09a",
              life: 2.4,
            }),
          );
          return { summary: `Rescued ${cat?.name ?? "camp helper"}` };
        }

        game.coins += 35;
        game.metaCurrencySystem.add("spiritShards", 20, game.saveSystem);
        return { summary: "Gratitude offering" };
      }

      default:
        return this.applyInstantRewards(game, poiInstance, definition);
    }
  }

  applyInstantRewards(game, poiInstance, definition) {
    const summaries = [];

    if (definition.rewardType === "moonstone") {
      game.player.health = game.player.maxHealth;
      summaries.push("StarClan healing");

      if (definition.spiritShards) {
        game.metaCurrencySystem.add("spiritShards", definition.spiritShards, game.saveSystem);
        summaries.push(`+${definition.spiritShards} spirit shards`);
      }

      if (Math.random() < (definition.legendaryRelicChance ?? 0)) {
        const relicId = pickLegendaryRelic(game);

        if (relicId) {
          game.legendaryRelicSystem.addRelic(relicId, 1);
          summaries.push("Legendary relic");
        }
      }

      game.feedback.spawnBurst(poiInstance.x, poiInstance.y, definition.color ?? "#8ec8ff", 18);
      return { summary: summaries.join(" · ") || definition.rewardSummary };
    }

    if (definition.rewardType === "chestBundle") {
      if (definition.coins) {
        game.coins += definition.coins;
        summaries.push(`+${definition.coins} coins`);
      }

      const bundle = game.chestRewardSystem.rollRewards(game, { tier: definition.chestTier ?? "rare" });
      game.chestRewardSystem.applyAllRewards(game, bundle);
      summaries.push(`${definition.chestTier ?? "rare"} chest rewards`);

      if (Math.random() < (definition.magnetChance ?? 0)) {
        game.magnetSystem.activateBurst(game);
        summaries.push("Recall magnet");
      }

      game.feedback.spawnBurst(poiInstance.x, poiInstance.y, definition.color ?? "#ffe09a", 14);
      return { summary: summaries.join(" · ") };
    }

    for (const reward of definition.rewards ?? []) {
      summaries.push(this.applyRewardLine(game, reward));
    }

    game.feedback.spawnBurst(poiInstance.x, poiInstance.y, definition.color ?? "#ffe09a", 12);
    return { summary: summaries.filter(Boolean).join(" · ") || definition.rewardSummary };
  }

  applyRewardLine(game, reward) {
    switch (reward.type) {
      case "coins":
        game.coins += reward.amount ?? 0;
        return `+${reward.amount} coins`;
      case "spiritShards":
        game.metaCurrencySystem.add("spiritShards", reward.amount ?? 0, game.saveSystem);
        return `+${reward.amount} shards`;
      case "heal":
        applyPlayerHeal(game, reward.amount >= 1 ? reward.amount : game.player.maxHealth * (reward.amount ?? 0.25));
        return "Healed";
      case "clanReputation":
        game.clanReputationSystem.addReputation(reward.clanId, reward.amount ?? 1, `poi-${reward.clanId}`);
        return `+${reward.amount} clan rep`;
      default:
        return null;
    }
  }

  spawnBattlefieldElites(game, poiInstance, definition) {
    const wave = getWaveForTime(game.biomeTime);
    const world = getWorldForWave(wave);
    const waveDirector = game.spawner.getWaveDirector();
    const count = definition.eliteCount ?? 3;
    const tag = poiInstance.combatTag ?? `poi-${poiInstance.instanceId}`;
    poiInstance.combatTag = tag;

    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count + Math.random() * 0.4;
      const distance = 70 + Math.random() * 40;
      const type = waveDirector.pickEnemyType(game.survivalTime);
      const enemy = new Enemy(
        poiInstance.x + Math.cos(angle) * distance,
        poiInstance.y + Math.sin(angle) * distance,
        type,
        {
          healthMultiplier: waveDirector.getHealthMultiplier(game.survivalTime, game.bossDefeatedCount),
          speedMultiplier: waveDirector.getSpeedMultiplier(game.survivalTime),
          enemyPack: world.enemyPack,
          worldId: world.id,
        },
      );

      const modifierId = pickAllowedModifier(game.survivalTime);

      if (modifierId) {
        applyEnemyModifier(enemy, modifierId);
      }

      boostEliteStats(enemy, 1.1);
      enemy.poiCombatTag = tag;
      game.enemies.push(enemy);
    }
  }

  completeBattlefield(game, poiInstance, definition) {
    game.chestDropSystem.dropEventComplete(game, "poiBattlefield");
    game.coins += 18;
    game.feedback.spawnBurst(poiInstance.x, poiInstance.y, definition.color ?? "#e45a4f", 16);
    return { summary: "Battlefield cleared — spoils claimed" };
  }

  resolveShrineChoice(game, blessingId) {
    applyShrineBlessing(game, blessingId);
    game.poiShrineInstanceId = null;
  }
}

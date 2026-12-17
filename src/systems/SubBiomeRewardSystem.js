import { LEGENDARY_RELIC_IDS } from "../config/LegendaryRelicDefinitions.js";
import { getRescuedCatDefinition } from "../config/RescuedCatDefinitions.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";

function pickLegendaryRelic(game) {
  const unowned = LEGENDARY_RELIC_IDS.filter((id) => !game.legendaryRelicSystem?.owns(id));

  if (unowned.length === 0) {
    return LEGENDARY_RELIC_IDS[Math.floor(Math.random() * LEGENDARY_RELIC_IDS.length)] ?? null;
  }

  return unowned[Math.floor(Math.random() * unowned.length)];
}

export class SubBiomeRewardSystem {
  grant(game, profileId, definition, context = {}) {
    switch (profileId) {
      case "moonstoneCave":
        return this.grantMoonstoneCave(game, definition, context);
      case "rogueCamp":
        return this.grantRogueCamp(game, definition, context);
      case "herbGrove":
        return this.grantHerbGrove(game, definition, context);
      case "ancientBattlefield":
        return this.grantAncientBattlefield(game, definition, context);
      default:
        return definition?.rewardSummary ?? "Discovery complete";
    }
  }

  grantMoonstoneCave(game, definition, context) {
    const summaries = [];
    const center = context.arenaCenter ?? game.player.position;

    applyPlayerHeal(game, game.player.maxHealth * 0.5);
    summaries.push("StarClan healing");
    game.metaCurrencySystem.add("spiritShards", 22, game.saveSystem);
    summaries.push("+22 spirit shards");

    if (Math.random() < 0.22) {
      const relicId = pickLegendaryRelic(game);

      if (relicId) {
        game.legendaryRelicSystem.addRelic(relicId, 1);
        summaries.push("Legendary relic");
      }
    }

    const evolution = game.buildEvolutionSystem?.getEvolutionHints(game)?.[0];

    if (evolution && Math.random() < 0.35) {
      summaries.push("Evolution insight gained");
    }

    game.feedback.spawnBurst(center.x, center.y, definition?.tintColor ?? "#8ec8ff", 24);
    game.floatingLabels.push(
      new FloatingLabel(center.x, center.y - 30, "StarClan blessing!", {
        color: "#8ec8ff",
        life: 2.6,
      }),
    );

    return summaries.join(" · ");
  }

  grantRogueCamp(game, definition, context) {
    const center = context.arenaCenter ?? game.player.position;
    const bundle = game.chestRewardSystem.rollRewards(game, { tier: "rare" });
    game.chestRewardSystem.applyAllRewards(game, bundle);
    game.coins += 24;
    game.chestDropSystem.dropEventComplete(game, "poiBattlefield");
    game.feedback.spawnBurst(center.x, center.y, definition?.tintColor ?? "#ff9a58", 18);

    return "Rogue camp chest & spoils";
  }

  grantHerbGrove(game, definition, context) {
    const summaries = ["+25% healing"];
    const center = context.arenaCenter ?? game.player.position;
    const catId = definition.rescueMedicineCatId ?? "mistleaf";
    const unlocked = new Set(game.saveData?.rescuedCats?.unlocked ?? []);
    const alreadyHasCat = unlocked.has(catId);

    applyPlayerHeal(game, game.player.maxHealth * 0.25);
    game.clanReputationSystem.addReputation("riverClan", 8, "poi-herbGrove");
    summaries.push("+8 RiverClan reputation");

    if (!alreadyHasCat && Math.random() < (definition.rescueChance ?? 0.4)) {
      game.rescuedCatSystem.unlock(catId, game.saveData, game.saveSystem);
      const cat = getRescuedCatDefinition(catId);
      summaries.push(`Rescued ${cat?.name ?? "Medicine Cat"}`);
      game.floatingLabels.push(
        new FloatingLabel(center.x, center.y - 28, `${cat?.name ?? "Mistleaf"} joins camp!`, {
          color: "#7ecf8a",
          life: 2.8,
        }),
      );
    }

    game.feedback.spawnBurst(center.x, center.y, "#7ecf8a", 16);
    return summaries.join(" · ");
  }

  grantAncientBattlefield(game, definition, context) {
    const center = context.arenaCenter ?? game.player.position;
    game.metaCurrencySystem.add("ancientBones", 3, game.saveSystem);
    game.coins += 20;
    game.chestDropSystem.dropEventComplete(game, "poiBattlefield");
    game.feedback.spawnBurst(center.x, center.y, "#e45a4f", 20);
    game.floatingLabels.push(
      new FloatingLabel(center.x, center.y - 30, "+3 Ancient Bones", {
        color: "#ffe09a",
        life: 2.6,
      }),
    );

    return "Ancient Bones & battlefield spoils";
  }
}

import { BUILD_RELIC_IDS } from "../config/ChestDefinitions.js";
import { BUILD_EVOLUTIONS } from "../config/BuildEvolutionDefinitions.js";
import { LEGENDARY_RELIC_IDS, getLegendaryRelicDefinition } from "../config/LegendaryRelicDefinitions.js";
import { getPassiveDefinition } from "../config/PassiveDefinitions.js";

export class RelicCollectionSystem {
  recordRun(game, runResults) {
    const collection = game.saveData.collection;

    for (const relicId of BUILD_RELIC_IDS) {
      const rank = game.passiveSystem?.getLevel(relicId) ?? 0;

      if (rank > 0 && !collection.relics.includes(relicId)) {
        collection.relics.push(relicId);
      }

      if (rank > 0) {
        collection.relicRanks[relicId] = Math.max(collection.relicRanks[relicId] ?? 0, rank);
      }
    }

    for (const evolutionName of runResults.evolutions ?? []) {
      const evolution = BUILD_EVOLUTIONS.find((entry) => entry.name === evolutionName);

      if (evolution && !collection.evolutions.includes(evolution.id)) {
        collection.evolutions.push(evolution.id);
      }
    }

    for (const [relicId, rank] of game.legendaryRelicSystem?.relics ?? []) {
      if (!collection.legendaryRelics.includes(relicId)) {
        collection.legendaryRelics.push(relicId);
      }

      collection.relicRanks[`legendary:${relicId}`] = Math.max(
        collection.relicRanks[`legendary:${relicId}`] ?? 0,
        rank,
      );
    }
  }

  getRelicShrineData(saveData) {
    const collection = saveData.collection ?? { relics: [], evolutions: [], legendaryRelics: [] };

    const buildRelics = BUILD_RELIC_IDS.map((id) => {
      const definition = getPassiveDefinition(id);
      const discovered = collection.relics.includes(id);

      return {
        id,
        name: definition?.name ?? id,
        color: definition?.color ?? "#9eb0aa",
        discovered,
        rank: collection.relicRanks?.[id] ?? 0,
      };
    });

    const evolutions = BUILD_EVOLUTIONS.map((evolution) => ({
      id: evolution.id,
      name: evolution.name,
      icon: evolution.icon ?? "✦",
      color: evolution.color ?? "#c89bff",
      discovered: collection.evolutions.includes(evolution.id),
    }));

    const legendaryRelics = LEGENDARY_RELIC_IDS.map((id) => {
      const definition = getLegendaryRelicDefinition(id);

      return {
        id,
        name: definition?.name ?? id,
        icon: definition?.icon ?? "★",
        color: definition?.color ?? "#ffe09a",
        discovered: collection.legendaryRelics.includes(id),
        rank: collection.relicRanks?.[`legendary:${id}`] ?? 0,
      };
    });

    return { buildRelics, evolutions, legendaryRelics };
  }

  getRarestRelicFound(game) {
    const owned = game.legendaryRelicSystem?.getOwnedRelics?.() ?? [];

    if (owned.length === 0) {
      return null;
    }

    const best = owned.reduce((current, entry) => {
      const rarity = entry.definition?.maxRank ?? 1;
      const currentRarity = current.definition?.maxRank ?? 1;
      return rarity >= currentRarity ? entry : current;
    });

    return best.definition?.name ?? best.id;
  }
}

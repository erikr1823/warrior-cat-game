import {
  META_QUEST_DEFINITIONS,
  META_QUEST_IDS,
  META_QUEST_PLACEHOLDER_SECTIONS,
} from "../config/MetaQuestDefinitions.js";
import { getRankForReputation } from "../config/ClanRankDefinitions.js";
import { CLAN_IDS } from "../config/ClanDefinitions.js";

export class MetaQuestBoardSystem {
  constructor(metaCurrencySystem) {
    this.metaCurrencySystem = metaCurrencySystem;
  }

  hasClanRank(saveData, rankId) {
    for (const clanId of CLAN_IDS) {
      const rep = saveData.clanReputation?.[clanId] ?? 0;

      if (getRankForReputation(rep).id === rankId) {
        return true;
      }
    }

    return false;
  }

  getHelpers(saveData) {
    return {
      hasClanRank: (rankId) => this.hasClanRank(saveData, rankId),
    };
  }

  getBoardData(saveData) {
    const helpers = this.getHelpers(saveData);
    const claimed = new Set(saveData.metaQuests?.claimed ?? []);
    const active = [];
    const completed = [];

    for (const id of META_QUEST_IDS) {
      const definition = META_QUEST_DEFINITIONS[id];
      const done = definition.check(saveData, helpers);
      const entry = {
        id,
        name: definition.name,
        description: definition.description,
        rewardPreview: definition.rewardPreview,
        completed: done,
        claimed: claimed.has(id),
        canClaim: done && !claimed.has(id),
      };

      if (done) {
        completed.push(entry);
      } else {
        active.push(entry);
      }
    }

    return {
      active,
      completed,
      placeholders: META_QUEST_PLACEHOLDER_SECTIONS,
    };
  }

  claimQuest(saveData, questId, saveSystem) {
    const definition = META_QUEST_DEFINITIONS[questId];

    if (!definition || (saveData.metaQuests?.claimed ?? []).includes(questId)) {
      return false;
    }

    if (!definition.check(saveData, this.getHelpers(saveData))) {
      return false;
    }

    saveData.metaQuests.completed = [...new Set([...(saveData.metaQuests.completed ?? []), questId])];
    saveData.metaQuests.claimed = [...new Set([...(saveData.metaQuests.claimed ?? []), questId])];
    this.metaCurrencySystem.grantReward(definition.reward, saveSystem);
    return true;
  }
}

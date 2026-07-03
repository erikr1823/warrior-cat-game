import { CLAN_RANKS } from "../config/ClanRankDefinitions.js";
import { getRankForReputation } from "../config/ClanRankDefinitions.js";
import { CLAN_IDS } from "../config/ClanDefinitions.js";
import { TROPHY_STAT_DEFINITIONS } from "../config/TrophyStatDefinitions.js";

export class TrophyHallSystem {
  recordRun(saveData, runResults) {
    const stats = saveData.trophyStats;
    const camp = saveData.campStats;

    camp.totalRuns = (camp.totalRuns ?? 0) + 1;
    camp.totalBossesDefeated = (camp.totalBossesDefeated ?? 0) + (runResults.bossDefeatedCount ?? 0);
    camp.totalKills = (camp.totalKills ?? 0) + (runResults.killCount ?? 0);

    stats.bossesDefeated = camp.totalBossesDefeated;
    stats.totalRuns = camp.totalRuns;
    stats.highestFloor = Math.max(stats.highestFloor ?? 0, runResults.floorReached ?? 0);
    stats.longestRun = Math.max(stats.longestRun ?? 0, runResults.survivalTime ?? 0);
    stats.mostKills = Math.max(stats.mostKills ?? 0, runResults.killCount ?? 0);
    stats.mostDamageDealt = Math.max(stats.mostDamageDealt ?? 0, runResults.damageDealt ?? 0);

    if (runResults.rarestRelicFound) {
      stats.rarestRelicFound = runResults.rarestRelicFound;
    }

    stats.evolutionsDiscovered = saveData.collection?.evolutions?.length ?? stats.evolutionsDiscovered ?? 0;
    stats.bestClanRank = this.getBestClanRankLabel(saveData);
  }

  getBestClanRankLabel(saveData) {
    let best = CLAN_RANKS[0];

    for (const clanId of CLAN_IDS) {
      const rep = saveData.clanReputation?.[clanId] ?? 0;
      const rank = getRankForReputation(rep);

      if (rank.minReputation > best.minReputation) {
        best = rank;
      }
    }

    return best.name;
  }

  getDisplayEntries(saveData) {
    const stats = saveData.trophyStats ?? {};

    return TROPHY_STAT_DEFINITIONS.map((definition) => ({
      ...definition,
      value: stats[definition.id] ?? (definition.format === "text" ? "—" : 0),
    }));
  }
}

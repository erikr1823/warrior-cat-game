import { PERMANENT_UPGRADE_DEFINITIONS } from "../config/PermanentUpgradeDefinitions.js";
import { META_QUEST_IDS } from "../config/MetaQuestDefinitions.js";
import { TROPHY_STAT_DEFINITIONS } from "../config/TrophyStatDefinitions.js";
import { createDefaultClanRewards, normalizeClanRewards } from "../systems/ClanRewardSystem.js";
import { createDefaultRescuedCats, normalizeRescuedCats } from "../systems/RescuedCatSystem.js";
import { createDefaultDiscoveryJournal, normalizeDiscoveryJournal } from "../systems/DiscoveryJournalSystem.js";
import {
  createDefaultWorldBossJournal,
  normalizeWorldBossJournal,
} from "../systems/WorldBossJournalSystem.js";
import {
  createDefaultWorldSimulationSave,
  normalizeWorldSimulationSave,
} from "./SeasonSystem.js";

export function createDefaultPermanentUpgrades() {
  const levels = {};

  for (const upgrade of PERMANENT_UPGRADE_DEFINITIONS) {
    levels[upgrade.id] = 0;
  }

  return levels;
}

export function createDefaultMetaCurrencies() {
  return {
    spiritShards: 0,
    ancientBones: 0,
  };
}

export function createDefaultTrophyStats() {
  const stats = {};

  for (const trophy of TROPHY_STAT_DEFINITIONS) {
    if (trophy.format === "text") {
      stats[trophy.id] = "—";
    } else if (trophy.format === "time") {
      stats[trophy.id] = 0;
    } else {
      stats[trophy.id] = 0;
    }
  }

  stats.evolutionsDiscovered = 0;
  return stats;
}

export function createDefaultCollection() {
  return {
    relics: [],
    evolutions: [],
    legendaryRelics: [],
    relicRanks: {},
  };
}

export function createDefaultCampStats() {
  return {
    totalRuns: 0,
    totalBossesDefeated: 0,
    totalKills: 0,
  };
}

export function createDefaultMetaQuests() {
  return {
    completed: [],
    claimed: [],
  };
}

export function createDefaultRunTracker() {
  return {
    damageDealt: 0,
    damageTaken: 0,
    eliteKills: 0,
    chestsOpened: 0,
    questsCompleted: 0,
    clanEncountersCompleted: 0,
    repEarned: {},
    spiritShardsEarned: 0,
    ancientBonesEarned: 0,
    repBaseline: {},
    bonesBaseline: 0,
    shardsBaseline: 0,
  };
}

export function normalizeMetaCurrencies(data, questMeta) {
  const source = data ?? {};
  const bonesFromQuest = Number(questMeta?.ancientBones) || 0;

  return {
    spiritShards: Number.isFinite(source.spiritShards) ? Math.max(0, Math.floor(source.spiritShards)) : 0,
    ancientBones: Number.isFinite(source.ancientBones)
      ? Math.max(0, Math.floor(source.ancientBones))
      : bonesFromQuest,
  };
}

export function normalizePermanentUpgrades(data) {
  const defaults = createDefaultPermanentUpgrades();
  const source = data ?? {};

  for (const id of Object.keys(defaults)) {
    const value = Number(source[id]);
    defaults[id] = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  }

  return defaults;
}

export function normalizeTrophyStats(data) {
  const defaults = createDefaultTrophyStats();
  const source = data ?? {};

  for (const trophy of TROPHY_STAT_DEFINITIONS) {
    if (trophy.format === "text") {
      defaults[trophy.id] = typeof source[trophy.id] === "string" ? source[trophy.id] : defaults[trophy.id];
    } else {
      const value = Number(source[trophy.id]);
      defaults[trophy.id] = Number.isFinite(value) ? Math.max(0, value) : defaults[trophy.id];
    }
  }

  const evoCount = Number(source.evolutionsDiscovered);
  defaults.evolutionsDiscovered = Number.isFinite(evoCount)
    ? Math.max(0, Math.floor(evoCount))
    : defaults.evolutionsDiscovered;

  return defaults;
}

export function normalizeCollection(data) {
  const defaults = createDefaultCollection();
  const source = data ?? {};

  return {
    relics: Array.isArray(source.relics) ? [...new Set(source.relics)] : defaults.relics,
    evolutions: Array.isArray(source.evolutions) ? [...new Set(source.evolutions)] : defaults.evolutions,
    legendaryRelics: Array.isArray(source.legendaryRelics)
      ? [...new Set(source.legendaryRelics)]
      : defaults.legendaryRelics,
    relicRanks: typeof source.relicRanks === "object" && source.relicRanks ? { ...source.relicRanks } : {},
  };
}

export function normalizeCampStats(data) {
  const source = data ?? {};

  return {
    totalRuns: Number.isFinite(source.totalRuns) ? Math.max(0, Math.floor(source.totalRuns)) : 0,
    totalBossesDefeated: Number.isFinite(source.totalBossesDefeated)
      ? Math.max(0, Math.floor(source.totalBossesDefeated))
      : 0,
    totalKills: Number.isFinite(source.totalKills) ? Math.max(0, Math.floor(source.totalKills)) : 0,
  };
}

export function normalizeMetaQuests(data) {
  const source = data ?? {};

  return {
    completed: Array.isArray(source.completed)
      ? source.completed.filter((id) => META_QUEST_IDS.includes(id))
      : [],
    claimed: Array.isArray(source.claimed)
      ? source.claimed.filter((id) => META_QUEST_IDS.includes(id))
      : [],
  };
}

export function normalizeCampSaveData(saveData) {
  const metaCurrencies = normalizeMetaCurrencies(saveData?.metaCurrencies, saveData?.questMeta);
  const questMeta = {
    ...(saveData?.questMeta ?? {}),
    ancientBones: metaCurrencies.ancientBones,
  };

  return {
    metaCurrencies,
    permanentUpgrades: normalizePermanentUpgrades(saveData?.permanentUpgrades),
    trophyStats: normalizeTrophyStats(saveData?.trophyStats),
    collection: normalizeCollection(saveData?.collection),
    campStats: normalizeCampStats(saveData?.campStats),
    metaQuests: normalizeMetaQuests(saveData?.metaQuests),
    clanRewards: normalizeClanRewards(saveData?.clanRewards),
    rescuedCats: normalizeRescuedCats(saveData?.rescuedCats),
    discoveryJournal: normalizeDiscoveryJournal(saveData?.discoveryJournal),
    worldBossJournal: normalizeWorldBossJournal(saveData?.worldBossJournal),
    worldSimulation: normalizeWorldSimulationSave(saveData?.worldSimulation),
    questMeta,
  };
}

export { createDefaultDiscoveryJournal, normalizeDiscoveryJournal };
export { createDefaultRescuedCats, normalizeRescuedCats };
export { createDefaultWorldBossJournal, normalizeWorldBossJournal };
export { createDefaultWorldSimulationSave, normalizeWorldSimulationSave };

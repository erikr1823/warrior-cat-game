import {
  WORLD_BOSS_IDS,
  WORLD_BOSS_DEFINITIONS,
  getWorldBossDefinition,
} from "../config/WorldBossDefinitions.js";

export function createDefaultWorldBossJournal() {
  return {
    entries: {},
    totalThreatsSensed: 0,
  };
}

export function normalizeWorldBossJournal(data) {
  const source = data ?? {};
  const entries = {};

  if (typeof source.entries === "object" && source.entries) {
    for (const id of WORLD_BOSS_IDS) {
      const raw = source.entries[id];

      if (!raw) {
        continue;
      }

      entries[id] = {
        firstDiscoveredAt: typeof raw.firstDiscoveredAt === "string" ? raw.firstDiscoveredAt : null,
        timesSensed: Number.isFinite(raw.timesSensed) ? Math.max(0, Math.floor(raw.timesSensed)) : 0,
        firstDiscoveredRun: Number.isFinite(raw.firstDiscoveredRun)
          ? Math.max(0, Math.floor(raw.firstDiscoveredRun))
          : null,
      };
    }
  }

  return {
    entries,
    totalThreatsSensed: Object.keys(entries).length,
  };
}

export class WorldBossJournalSystem {
  bindSaveData(saveData) {
    this.saveData = saveData;
  }

  getJournal(saveData = this.saveData) {
    return normalizeWorldBossJournal(saveData?.worldBossJournal);
  }

  isDiscovered(bossId, saveData = this.saveData) {
    return Boolean(this.getJournal(saveData).entries[bossId]);
  }

  recordThreatSensed(bossId, saveData = this.saveData, saveSystem = null, runNumber = null) {
    const definition = getWorldBossDefinition(bossId);

    if (!definition || !saveData) {
      return false;
    }

    const journal = normalizeWorldBossJournal(saveData.worldBossJournal);
    const existing = journal.entries[bossId];
    const now = new Date().toISOString();
    const campRuns = (saveData.campStats?.totalRuns ?? 0) + 1;

    journal.entries[bossId] = {
      firstDiscoveredAt: existing?.firstDiscoveredAt ?? now,
      timesSensed: (existing?.timesSensed ?? 0) + 1,
      firstDiscoveredRun: existing?.firstDiscoveredRun ?? runNumber ?? campRuns,
    };
    journal.totalThreatsSensed = Object.keys(journal.entries).length;
    saveData.worldBossJournal = journal;

    if (!saveData.trophyStats) {
      saveData.trophyStats = {};
    }

    saveData.trophyStats.legendaryThreatsSensed = journal.totalThreatsSensed;

    if (saveSystem) {
      saveSystem.save(saveData);
    }

    return !existing;
  }

  getDisplayEntries(saveData = this.saveData) {
    const journal = this.getJournal(saveData);

    return WORLD_BOSS_IDS.map((id) => {
      const definition = WORLD_BOSS_DEFINITIONS[id];
      const entry = journal.entries[id];

      return {
        id,
        name: definition.name,
        title: definition.title,
        journalFlavor: definition.journalFlavor,
        icon: definition.icon,
        color: definition.color,
        silhouetteLabel: definition.silhouetteLabel ?? "???",
        discovered: Boolean(entry),
        firstDiscoveredAt: entry?.firstDiscoveredAt ?? null,
        firstDiscoveredRun: entry?.firstDiscoveredRun ?? null,
        timesSensed: entry?.timesSensed ?? 0,
      };
    });
  }

  getStats(saveData = this.saveData) {
    const journal = this.getJournal(saveData);

    return {
      discovered: journal.totalThreatsSensed,
      total: WORLD_BOSS_IDS.length,
      undiscovered: WORLD_BOSS_IDS.length - journal.totalThreatsSensed,
    };
  }
}

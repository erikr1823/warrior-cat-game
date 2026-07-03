import { POI_DEFINITIONS, POI_IDS, getPOIDefinition } from "../config/POIDefinitions.js";

export function createDefaultDiscoveryJournal() {
  return {
    entries: {},
    totalDiscoveries: 0,
  };
}

export function normalizeDiscoveryJournal(data) {
  const source = data ?? {};
  const entries = {};

  if (typeof source.entries === "object" && source.entries) {
    for (const id of POI_IDS) {
      const raw = source.entries[id];

      if (!raw) {
        continue;
      }

      entries[id] = {
        firstDiscoveredAt: typeof raw.firstDiscoveredAt === "string" ? raw.firstDiscoveredAt : null,
        timesCompleted: Number.isFinite(raw.timesCompleted) ? Math.max(0, Math.floor(raw.timesCompleted)) : 0,
        rewardSummaries: Array.isArray(raw.rewardSummaries)
          ? raw.rewardSummaries.filter((line) => typeof line === "string").slice(0, 8)
          : [],
      };
    }
  }

  return {
    entries,
    totalDiscoveries: Object.keys(entries).length,
  };
}

export class DiscoveryJournalSystem {
  bindSaveData(saveData) {
    this.saveData = saveData;
  }

  getJournal(saveData = this.saveData) {
    return normalizeDiscoveryJournal(saveData?.discoveryJournal);
  }

  isDiscovered(poiId, saveData = this.saveData) {
    return Boolean(this.getJournal(saveData).entries[poiId]);
  }

  recordFirstDiscovery(poiId, saveData = this.saveData, saveSystem = null) {
    const definition = getPOIDefinition(poiId);

    if (!definition || !saveData || this.isDiscovered(poiId, saveData)) {
      return false;
    }

    const journal = normalizeDiscoveryJournal(saveData.discoveryJournal);
    const now = new Date().toISOString();

    journal.entries[poiId] = {
      firstDiscoveredAt: now,
      timesCompleted: 0,
      rewardSummaries: [],
    };
    journal.totalDiscoveries = Object.keys(journal.entries).length;
    saveData.discoveryJournal = journal;

    if (saveSystem) {
      saveSystem.save(saveData);
    }

    return true;
  }

  recordCompletion(poiId, rewardSummary, saveData = this.saveData, saveSystem = null) {
    const definition = getPOIDefinition(poiId);

    if (!definition || !saveData) {
      return false;
    }

    const journal = normalizeDiscoveryJournal(saveData.discoveryJournal);
    const existing = journal.entries[poiId];
    const summary = rewardSummary ?? definition.rewardSummary ?? definition.name;
    const now = new Date().toISOString();

    if (!existing) {
      journal.entries[poiId] = {
        firstDiscoveredAt: now,
        timesCompleted: 1,
        rewardSummaries: [summary],
      };
    } else {
      journal.entries[poiId] = {
        ...existing,
        timesCompleted: existing.timesCompleted + 1,
        rewardSummaries: [summary, ...existing.rewardSummaries].slice(0, 8),
      };
    }

    journal.totalDiscoveries = Object.keys(journal.entries).length;
    saveData.discoveryJournal = journal;

    if (saveSystem) {
      saveSystem.save(saveData);
    }

    return true;
  }

  recordDiscovery(poiId, rewardSummary, saveData = this.saveData, saveSystem = null) {
    const definition = getPOIDefinition(poiId);

    if (!definition || !saveData) {
      return false;
    }

    const journal = normalizeDiscoveryJournal(saveData.discoveryJournal);
    const existing = journal.entries[poiId];
    const now = new Date().toISOString();
    const summary = rewardSummary ?? definition.rewardSummary ?? definition.name;

    if (!existing) {
      journal.entries[poiId] = {
        firstDiscoveredAt: now,
        timesCompleted: 1,
        rewardSummaries: [summary],
      };
    } else {
      journal.entries[poiId] = {
        ...existing,
        timesCompleted: existing.timesCompleted + 1,
        rewardSummaries: [summary, ...existing.rewardSummaries].slice(0, 8),
      };
    }

    journal.totalDiscoveries = Object.keys(journal.entries).length;
    saveData.discoveryJournal = journal;

    if (saveSystem) {
      saveSystem.save(saveData);
    }

    return !existing;
  }

  getDisplayEntries(saveData = this.saveData) {
    const journal = this.getJournal(saveData);

    return POI_IDS.map((id) => {
      const definition = POI_DEFINITIONS[id];
      const entry = journal.entries[id];

      return {
        id,
        name: definition.name,
        description: definition.description,
        journalFlavor: definition.journalFlavor,
        icon: definition.icon,
        color: definition.color,
        discovered: Boolean(entry),
        firstDiscoveredAt: entry?.firstDiscoveredAt ?? null,
        timesCompleted: entry?.timesCompleted ?? 0,
        rewardSummaries: entry?.rewardSummaries ?? [],
        rewardSummary: definition.rewardSummary,
      };
    });
  }

  getStats(saveData = this.saveData) {
    const journal = this.getJournal(saveData);

    return {
      discovered: journal.totalDiscoveries,
      total: POI_IDS.length,
      undiscovered: POI_IDS.length - journal.totalDiscoveries,
    };
  }
}

import { GameConfig } from "../config/GameConfig.js";
import {
  SEASON_ORDER,
  WORLD_SIMULATION_CONFIG,
  getSeasonDefinition,
} from "../config/WorldSimulationDefinitions.js";

export function createDefaultWorldSimulationSave() {
  return {
    seasonId: "summer",
    runsInSeason: 0,
  };
}

export function normalizeWorldSimulationSave(data) {
  const source = data ?? {};
  const seasonId = SEASON_ORDER.includes(source.seasonId) ? source.seasonId : "summer";

  return {
    seasonId,
    runsInSeason: Number.isFinite(source.runsInSeason)
      ? Math.max(0, Math.floor(source.runsInSeason))
      : 0,
  };
}

export class SeasonSystem {
  constructor() {
    this.save = createDefaultWorldSimulationSave();
  }

  getConfig() {
    return GameConfig.worldSimulation ?? WORLD_SIMULATION_CONFIG;
  }

  bindSave(saveData) {
    this.save = normalizeWorldSimulationSave(saveData?.worldSimulation);
    saveData.worldSimulation = this.save;
  }

  getSeasonId() {
    return this.save.seasonId;
  }

  getDefinition() {
    return getSeasonDefinition(this.save.seasonId);
  }

  /** Called after a patrol ends — seasons advance between runs only. */
  advanceAfterRun(saveData, saveSystem) {
    if (!saveData) {
      return;
    }

    const config = this.getConfig();
    const save = normalizeWorldSimulationSave(saveData.worldSimulation);
    save.runsInSeason += 1;

    const runsPerSeason = config.runsPerSeason ?? 4;

    if (save.runsInSeason >= runsPerSeason) {
      const currentIndex = SEASON_ORDER.indexOf(save.seasonId);
      const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % SEASON_ORDER.length : 0;
      save.seasonId = SEASON_ORDER[nextIndex];
      save.runsInSeason = 0;
    }

    saveData.worldSimulation = save;
    this.save = save;

    if (saveSystem) {
      saveSystem.save(saveData);
    }
  }
}

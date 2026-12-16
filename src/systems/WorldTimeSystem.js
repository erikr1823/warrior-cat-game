import { GameConfig } from "../config/GameConfig.js";
import {
  TIME_PHASE_ORDER,
  WORLD_SIMULATION_CONFIG,
  getTimePhaseDefinition,
} from "../config/WorldSimulationDefinitions.js";

export class WorldTimeSystem {
  constructor() {
    this.currentPhaseId = "morning";
    this.phaseProgress = 0;
  }

  getConfig() {
    return GameConfig.worldSimulation ?? WORLD_SIMULATION_CONFIG;
  }

  reset() {
    this.currentPhaseId = "morning";
    this.phaseProgress = 0;
  }

  getPhase(survivalTime = 0) {
    const config = this.getConfig();
    const cycleDuration = config.cycleDuration ?? 720;
    const normalized = ((survivalTime % cycleDuration) + cycleDuration) % cycleDuration;
    const progress = normalized / cycleDuration;
    const phaseIndex = Math.min(
      TIME_PHASE_ORDER.length - 1,
      Math.floor(progress * TIME_PHASE_ORDER.length),
    );
    const phaseId = TIME_PHASE_ORDER[phaseIndex];
    const phaseStart = phaseIndex / TIME_PHASE_ORDER.length;
    const phaseEnd = (phaseIndex + 1) / TIME_PHASE_ORDER.length;
    const phaseProgress = (progress - phaseStart) / Math.max(0.0001, phaseEnd - phaseStart);

    this.currentPhaseId = phaseId;
    this.phaseProgress = phaseProgress;

    return {
      id: phaseId,
      definition: getTimePhaseDefinition(phaseId),
      progress: phaseProgress,
      cycleProgress: progress,
    };
  }
}

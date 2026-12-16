import { GameConfig } from "../config/GameConfig.js";
import {
  TIME_PARTICLE_STYLES,
  WORLD_MODIFIER_RULES,
  WORLD_SIMULATION_CONFIG,
  getSeasonDefinition,
  getTimePhaseDefinition,
  getWeatherDefinition,
} from "../config/WorldSimulationDefinitions.js";
import { WorldTimeSystem } from "./WorldTimeSystem.js";
import { WeatherSystem } from "./WeatherSystem.js";
import { SeasonSystem } from "./SeasonSystem.js";
import { syncPlayerStatsFromRunModifiers } from "./RunModifierSync.js";

export class WorldSimulationSystem {
  constructor(width = 1920, height = 1080) {
    this.time = new WorldTimeSystem();
    this.weather = new WeatherSystem(width, height);
    this.season = new SeasonSystem();
    this.fullMoon = false;
    this.lastPhaseId = "morning";
    this.musicProfile = "gameplay";
    this.effects = this.createEmptyEffects();
    this.timeParticles = [];
  }

  getConfig() {
    return GameConfig.worldSimulation ?? WORLD_SIMULATION_CONFIG;
  }

  isEnabled() {
    return this.getConfig().enabled !== false;
  }

  createEmptyEffects() {
    return {
      poiSpawnMultiplier: 1,
      ambientLifeSpawnMultiplier: 1,
      spawnIntervalMultiplier: 1,
      resourceGainMultiplier: 1,
      luckBonus: 0,
      rareEnemyChanceBonus: 0,
      ambushChanceBonus: 0,
      visibility: 1,
      clanEncounterWeights: {},
      skyTint: null,
      ambientOverlay: null,
      seasonGrassTint: null,
      seasonDecorationTint: null,
      musicProfile: null,
      timeLabel: "Morning",
      weatherLabel: "Sunny",
      weatherIcon: "☀",
      seasonLabel: "Summer",
      seasonIcon: "☀",
      fullMoon: false,
    };
  }

  resetRun() {
    this.time.reset();
    this.weather.reset();
    this.fullMoon = false;
    this.lastPhaseId = "morning";
    this.effects = this.createEmptyEffects();
    this.timeParticles = [];
  }

  beginRun(game) {
    if (!this.isEnabled()) {
      game.worldSimState = null;
      return;
    }

    this.season.bindSave(game.saveData);
    const phase = this.time.getPhase(game.survivalTime ?? 0);
    this.weather.beginRun(this.season.getSeasonId(), phase.id);
    this.fullMoon = phase.id === "night" && Math.random() < (this.getConfig().fullMoonChance ?? 0.14);
    this.lastPhaseId = phase.id;
    this.timeParticles = [];
    game._worldSimLuckBaseline = game.runModifiers?.luckBonus ?? 0;
    game._worldSimResourceBaseline = game.runModifiers?.resourceGainMultiplier ?? 1;
    game._worldSimSpawnBaseline = game.runEventSpawnIntervalMultiplier ?? 1;
    this.refreshState(game);
  }

  onRunEnd(game) {
    if (!this.isEnabled()) {
      return;
    }

    this.season.advanceAfterRun(game.saveData, game.saveSystem);
  }

  update(deltaTime, game) {
    if (!this.isEnabled()) {
      return;
    }

    if (game.state !== "playing" && game.state !== "subBiome") {
      return;
    }

    const phase = this.time.getPhase(game.survivalTime);
    this.weather.update(deltaTime, this.season.getSeasonId(), phase.id, game.camera);
    this.updateTimeParticles(deltaTime, phase.id, game.camera);

    if (phase.id !== this.lastPhaseId) {
      this.lastPhaseId = phase.id;

      if (phase.id === "night" && !this.fullMoon) {
        this.fullMoon = Math.random() < (this.getConfig().fullMoonChance ?? 0.14);
      }
    }

    this.refreshState(game);
  }

  refreshState(game) {
    const phase = this.time.getPhase(game.survivalTime);
    const timeDef = getTimePhaseDefinition(phase.id);
    const weatherDef = this.weather.getDefinition();
    const seasonDef = this.season.getDefinition();
    const effects = this.computeEffects(phase.id, weatherDef.id, seasonDef.id, this.fullMoon);

    effects.timeLabel = timeDef.label;
    effects.weatherLabel = weatherDef.label;
    effects.weatherIcon = weatherDef.icon;
    effects.seasonLabel = seasonDef.label;
    effects.seasonIcon = seasonDef.icon;
    effects.fullMoon = this.fullMoon;
    effects.skyTint = this.blendTint(timeDef.skyTint, weatherDef.ambientOverlay, seasonDef.grassTint);
    effects.ambientOverlay = weatherDef.ambientOverlay ?? timeDef.ambientOverlay;
    effects.seasonGrassTint = seasonDef.grassTint;
    effects.seasonDecorationTint = seasonDef.decorationTint;
    effects.musicProfile = weatherDef.musicProfile ?? timeDef.musicProfile ?? seasonDef.musicProfile;

    this.effects = effects;
    game.worldSimState = effects;
    this.applyGameplayModifiers(game);
  }

  computeEffects(phaseId, weatherId, seasonId, fullMoon) {
    const timeDef = getTimePhaseDefinition(phaseId);
    const weatherDef = getWeatherDefinition(weatherId);
    const seasonDef = getSeasonDefinition(seasonId);

    const effects = this.createEmptyEffects();
    effects.visibility = Math.min(timeDef.visibility ?? 1, weatherDef.visibility ?? 1);
    effects.poiSpawnMultiplier = (weatherDef.poiSpawnMultiplier ?? 1) * (seasonDef.poiSpawnMultiplier ?? 1);
    effects.ambientLifeSpawnMultiplier =
      (timeDef.ambientLifeMultiplier ?? 1)
      * (weatherDef.ambientLifeMultiplier ?? 1)
      * (seasonDef.ambientLifeMultiplier ?? 1);
    effects.spawnIntervalMultiplier =
      (timeDef.spawnIntervalMultiplier ?? 1) * (weatherDef.spawnIntervalMultiplier ?? 1);
    effects.resourceGainMultiplier =
      (weatherDef.resourceGainMultiplier ?? 1) * (seasonDef.resourceGainMultiplier ?? 1);
    effects.luckBonus = weatherDef.luckBonus ?? 0;

    this.mergeRuleModifiers(effects, WORLD_MODIFIER_RULES.night, {
      timePhase: phaseId,
      weatherId,
      seasonId,
      fullMoon,
    });
    this.mergeRuleModifiers(effects, WORLD_MODIFIER_RULES.rainRiver, {
      timePhase: phaseId,
      weatherId,
      seasonId,
      fullMoon,
    });
    this.mergeRuleModifiers(effects, WORLD_MODIFIER_RULES.fogAmbush, {
      timePhase: phaseId,
      weatherId,
      seasonId,
      fullMoon,
    });
    this.mergeRuleModifiers(effects, WORLD_MODIFIER_RULES.winterTreasure, {
      timePhase: phaseId,
      weatherId,
      seasonId,
      fullMoon,
    });

    if (fullMoon) {
      this.mergeRuleModifiers(effects, WORLD_MODIFIER_RULES.fullMoon, {
        timePhase: phaseId,
        weatherId,
        seasonId,
        fullMoon,
      });
    }

    effects.ambushChanceBonus += weatherDef.ambushChanceBonus ?? 0;

    for (const [clanId, weight] of Object.entries(weatherDef.clanEncounterWeights ?? {})) {
      effects.clanEncounterWeights[clanId] = (effects.clanEncounterWeights[clanId] ?? 1) * weight;
    }

    return effects;
  }

  mergeRuleModifiers(effects, rule, context) {
    if (!rule || !this.ruleMatches(rule, context)) {
      return;
    }

    if (rule.clanEncounterWeights) {
      for (const [clanId, weight] of Object.entries(rule.clanEncounterWeights)) {
        effects.clanEncounterWeights[clanId] = (effects.clanEncounterWeights[clanId] ?? 1) * weight;
      }
    }

    if (rule.rareEnemyChanceBonus) {
      effects.rareEnemyChanceBonus += rule.rareEnemyChanceBonus;
    }

    if (rule.ambushChanceBonus) {
      effects.ambushChanceBonus += rule.ambushChanceBonus;
    }

    if (rule.luckBonus) {
      effects.luckBonus += rule.luckBonus;
    }

    if (rule.poiSpawnMultiplier) {
      effects.poiSpawnMultiplier *= rule.poiSpawnMultiplier;
    }

    if (rule.resourceGainMultiplier) {
      effects.resourceGainMultiplier *= rule.resourceGainMultiplier;
    }

    if (rule.ambientLifeMultiplier) {
      effects.ambientLifeSpawnMultiplier *= rule.ambientLifeMultiplier;
    }
  }

  ruleMatches(rule, context) {
    if (rule.timePhase && rule.timePhase !== context.timePhase) {
      return false;
    }

    if (rule.seasonId && rule.seasonId !== context.seasonId) {
      return false;
    }

    if (rule.weatherIds && !rule.weatherIds.includes(context.weatherId)) {
      return false;
    }

    if (rule.requiresFullMoon && !context.fullMoon) {
      return false;
    }

    return true;
  }

  blendTint(...tints) {
    return tints.find((tint) => tint) ?? null;
  }

  applyGameplayModifiers(game) {
    if (!game.runModifiers) {
      return;
    }

    const baseLuck = game._worldSimLuckBaseline ?? 0;
    const baseResource = game._worldSimResourceBaseline ?? 1;
    const baseSpawn = game._worldSimSpawnBaseline ?? 1;

    game.runModifiers.luckBonus = baseLuck + (this.effects.luckBonus ?? 0);
    game.runModifiers.resourceGainMultiplier = baseResource * (this.effects.resourceGainMultiplier ?? 1);

    const ambushScale = 1 - Math.min(0.12, this.effects.ambushChanceBonus ?? 0);
    game.runEventSpawnIntervalMultiplier =
      baseSpawn * (this.effects.spawnIntervalMultiplier ?? 1) * ambushScale;

    syncPlayerStatsFromRunModifiers(game);
  }

  updateTimeParticles(deltaTime, phaseId, camera) {
    const timeDef = getTimePhaseDefinition(phaseId);
    const style = TIME_PARTICLE_STYLES[timeDef.particleStyle];

    if (!style) {
      this.timeParticles = [];
      return;
    }

    for (let index = this.timeParticles.length - 1; index >= 0; index -= 1) {
      const particle = this.timeParticles[index];
      particle.life -= deltaTime;
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;

      if (particle.life <= 0) {
        const last = this.timeParticles.length - 1;

        if (index !== last) {
          this.timeParticles[index] = this.timeParticles[last];
        }

        this.timeParticles.pop();
      }
    }

    while (this.timeParticles.length < style.max) {
      if (Math.random() > deltaTime * 6) {
        break;
      }

      this.timeParticles.push({
        x: camera.position.x + Math.random() * camera.viewWidth,
        y: camera.position.y + Math.random() * camera.viewHeight,
        vx: (Math.random() - 0.5) * style.drift,
        vy: (Math.random() - 0.5) * style.drift + (style.vyBias ?? 0),
        size: style.size[0] + Math.random() * (style.size[1] - style.size[0]),
        alpha: 0.15 + Math.random() * 0.35,
        life: 1.5 + Math.random() * 2.5,
      });
    }
  }

  getHudPayload() {
    if (!this.isEnabled()) {
      return null;
    }

    return {
      timeLabel: this.effects.timeLabel,
      weatherLabel: this.effects.weatherLabel,
      weatherIcon: this.effects.weatherIcon,
      seasonLabel: this.effects.seasonLabel,
      seasonIcon: this.effects.seasonIcon,
      fullMoon: this.effects.fullMoon,
    };
  }

  getPOISpawnChanceMultiplier() {
    return this.effects.poiSpawnMultiplier ?? 1;
  }

  getAmbientLifeSpawnMultiplier() {
    return this.effects.ambientLifeSpawnMultiplier ?? 1;
  }

  getClanEncounterWeightMultiplier(clanId) {
    return this.effects.clanEncounterWeights?.[clanId] ?? 1;
  }

  getRareEnemyChanceBonus() {
    return this.effects.rareEnemyChanceBonus ?? 0;
  }

  getMusicProfile() {
    return this.effects.musicProfile;
  }

  drawScreenOverlays(ctx, width, height) {
    if (!this.isEnabled()) {
      return;
    }

    const visibility = this.effects.visibility ?? 1;

    if (this.effects.skyTint) {
      ctx.save();
      ctx.fillStyle = this.effects.skyTint;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    if (this.effects.ambientOverlay) {
      ctx.save();
      ctx.fillStyle = this.effects.ambientOverlay;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    if (this.effects.seasonGrassTint) {
      ctx.save();
      ctx.fillStyle = this.effects.seasonGrassTint;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    if (this.effects.seasonDecorationTint) {
      ctx.save();
      ctx.fillStyle = this.effects.seasonDecorationTint;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    if (visibility < 0.98) {
      ctx.save();
      ctx.fillStyle = `rgba(8, 10, 16, ${(1 - visibility) * 0.55})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  drawWeatherParticles(ctx, camera) {
    if (!this.isEnabled()) {
      return;
    }

    this.weather.draw(ctx, camera);
    this.drawTimeParticles(ctx, camera);
  }

  drawTimeParticles(ctx, camera) {
    if (this.timeParticles.length === 0) {
      return;
    }

    const timeDef = getTimePhaseDefinition(this.time.currentPhaseId);
    const style = TIME_PARTICLE_STYLES[timeDef.particleStyle];

    if (!style) {
      return;
    }

    ctx.save();

    for (const particle of this.timeParticles) {
      const screen = camera.worldToScreen(particle);
      ctx.fillStyle = `${style.color}${particle.alpha})`;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

/**
 * Dynamic world simulation — time, weather, seasons, and modifier rules.
 * Add new entries here; systems read definitions only (no hardcoded gameplay values).
 */

export const WORLD_SIMULATION_CONFIG = {
  enabled: true,
  cycleDuration: 720,
  weatherChangeMinInterval: 200,
  weatherChangeChance: 0.28,
  runsPerSeason: 4,
  fullMoonChance: 0.14,
  initialWeatherRolls: 1,
};

export const TIME_PHASE_ORDER = ["morning", "afternoon", "evening", "night"];

export const TIME_PHASE_DEFINITIONS = {
  morning: {
    id: "morning",
    label: "Morning",
    skyTint: "rgba(255, 220, 160, 0.07)",
    ambientOverlay: "rgba(255, 236, 200, 0.05)",
    particleStyle: "pollen",
    ambientLifeMultiplier: 1.12,
    spawnIntervalMultiplier: 1,
    musicProfile: "morning",
    visibility: 1,
  },
  afternoon: {
    id: "afternoon",
    label: "Afternoon",
    skyTint: "rgba(255, 248, 220, 0.04)",
    ambientOverlay: "rgba(255, 255, 240, 0.03)",
    particleStyle: "pollen",
    ambientLifeMultiplier: 1,
    spawnIntervalMultiplier: 1,
    musicProfile: "afternoon",
    visibility: 1,
  },
  evening: {
    id: "evening",
    label: "Evening",
    skyTint: "rgba(255, 140, 80, 0.09)",
    ambientOverlay: "rgba(120, 60, 40, 0.06)",
    particleStyle: "embers",
    ambientLifeMultiplier: 0.92,
    spawnIntervalMultiplier: 0.98,
    musicProfile: "evening",
    visibility: 0.96,
  },
  night: {
    id: "night",
    label: "Night",
    skyTint: "rgba(60, 80, 140, 0.14)",
    ambientOverlay: "rgba(20, 24, 48, 0.1)",
    particleStyle: "fireflies",
    ambientLifeMultiplier: 0.78,
    spawnIntervalMultiplier: 1.05,
    musicProfile: "night",
    visibility: 0.88,
  },
};

export const WEATHER_DEFINITIONS = {
  sunny: {
    id: "sunny",
    label: "Sunny",
    icon: "☀",
    visibility: 1,
    particleStyle: null,
    ambientOverlay: null,
    musicProfile: null,
    spawnIntervalMultiplier: 1,
    ambientLifeMultiplier: 1,
    poiSpawnMultiplier: 1,
    resourceGainMultiplier: 1,
    luckBonus: 0,
  },
  lightRain: {
    id: "lightRain",
    label: "Light Rain",
    icon: "🌦",
    visibility: 0.94,
    particleStyle: "lightRain",
    ambientOverlay: "rgba(80, 110, 140, 0.06)",
    musicProfile: "rain",
    spawnIntervalMultiplier: 1,
    ambientLifeMultiplier: 0.95,
    poiSpawnMultiplier: 1,
    resourceGainMultiplier: 1,
    luckBonus: 0,
    clanEncounterWeights: { riverClan: 1.35 },
  },
  heavyRain: {
    id: "heavyRain",
    label: "Heavy Rain",
    icon: "🌧",
    visibility: 0.82,
    particleStyle: "heavyRain",
    ambientOverlay: "rgba(50, 70, 100, 0.12)",
    musicProfile: "rain",
    spawnIntervalMultiplier: 1.02,
    ambientLifeMultiplier: 0.82,
    poiSpawnMultiplier: 0.92,
    resourceGainMultiplier: 1,
    luckBonus: 0,
    clanEncounterWeights: { riverClan: 1.55 },
  },
  fog: {
    id: "fog",
    label: "Fog",
    icon: "🌫",
    visibility: 0.72,
    particleStyle: "fog",
    ambientOverlay: "rgba(180, 190, 210, 0.14)",
    musicProfile: "fog",
    spawnIntervalMultiplier: 0.92,
    ambientLifeMultiplier: 0.88,
    poiSpawnMultiplier: 1,
    resourceGainMultiplier: 1,
    luckBonus: 0,
    ambushChanceBonus: 0.06,
  },
  snow: {
    id: "snow",
    label: "Snow",
    icon: "❄",
    visibility: 0.9,
    particleStyle: "snow",
    ambientOverlay: "rgba(200, 220, 240, 0.08)",
    musicProfile: "winter",
    spawnIntervalMultiplier: 1.03,
    ambientLifeMultiplier: 0.7,
    poiSpawnMultiplier: 0.95,
    resourceGainMultiplier: 1.08,
    luckBonus: 0.02,
  },
  ashfall: {
    id: "ashfall",
    label: "Ashfall",
    icon: "🌋",
    visibility: 0.86,
    particleStyle: "ashfall",
    ambientOverlay: "rgba(80, 50, 40, 0.1)",
    musicProfile: "ash",
    spawnIntervalMultiplier: 1,
    ambientLifeMultiplier: 0.75,
    poiSpawnMultiplier: 1.05,
    resourceGainMultiplier: 1,
    luckBonus: 0.03,
  },
  wind: {
    id: "wind",
    label: "Wind",
    icon: "💨",
    visibility: 0.98,
    particleStyle: "wind",
    ambientOverlay: "rgba(200, 220, 240, 0.04)",
    musicProfile: null,
    spawnIntervalMultiplier: 0.96,
    ambientLifeMultiplier: 0.9,
    poiSpawnMultiplier: 1,
    resourceGainMultiplier: 1,
    luckBonus: 0,
  },
};

export const WEATHER_IDS = Object.keys(WEATHER_DEFINITIONS);

export const SEASON_ORDER = ["spring", "summer", "autumn", "winter"];

export const SEASON_DEFINITIONS = {
  spring: {
    id: "spring",
    label: "Spring",
    icon: "🌸",
    grassTint: "rgba(120, 180, 90, 0.06)",
    decorationTint: "rgba(140, 200, 110, 0.04)",
    ambientLifeMultiplier: 1.15,
    musicProfile: "spring",
    weatherWeights: {
      sunny: 1.2,
      lightRain: 1.1,
      heavyRain: 0.6,
      fog: 0.7,
      snow: 0.05,
      ashfall: 0.2,
      wind: 0.9,
    },
    resourceGainMultiplier: 1,
    poiSpawnMultiplier: 1,
  },
  summer: {
    id: "summer",
    label: "Summer",
    icon: "☀",
    grassTint: "rgba(160, 200, 80, 0.05)",
    decorationTint: "rgba(200, 220, 100, 0.03)",
    ambientLifeMultiplier: 1.08,
    musicProfile: "summer",
    weatherWeights: {
      sunny: 1.6,
      lightRain: 0.5,
      heavyRain: 0.25,
      fog: 0.35,
      snow: 0,
      ashfall: 0.35,
      wind: 0.8,
    },
    resourceGainMultiplier: 1,
    poiSpawnMultiplier: 1,
  },
  autumn: {
    id: "autumn",
    label: "Autumn",
    icon: "🍂",
    grassTint: "rgba(180, 130, 60, 0.07)",
    decorationTint: "rgba(200, 140, 70, 0.05)",
    ambientLifeMultiplier: 0.95,
    musicProfile: "autumn",
    weatherWeights: {
      sunny: 0.8,
      lightRain: 1,
      heavyRain: 0.8,
      fog: 1.2,
      snow: 0.15,
      ashfall: 0.4,
      wind: 1.1,
    },
    resourceGainMultiplier: 1.02,
    poiSpawnMultiplier: 1.05,
  },
  winter: {
    id: "winter",
    label: "Winter",
    icon: "❄",
    grassTint: "rgba(180, 200, 220, 0.07)",
    decorationTint: "rgba(200, 220, 240, 0.05)",
    ambientLifeMultiplier: 0.72,
    musicProfile: "winter",
    weatherWeights: {
      sunny: 0.5,
      lightRain: 0.4,
      heavyRain: 0.3,
      fog: 1,
      snow: 1.5,
      ashfall: 0.25,
      wind: 1,
    },
    resourceGainMultiplier: 1.1,
    poiSpawnMultiplier: 1.12,
    ambientLifeMultiplier: 0.72,
  },
};

/** Stacked rules when time + weather + season + flags align. */
export const WORLD_MODIFIER_RULES = {
  night: {
    timePhase: "night",
    clanEncounterWeights: { shadowClan: 1.4 },
    rareEnemyChanceBonus: 0.04,
  },
  rainRiver: {
    weatherIds: ["lightRain", "heavyRain"],
    clanEncounterWeights: { riverClan: 1.25 },
  },
  fogAmbush: {
    weatherIds: ["fog"],
    ambushChanceBonus: 0.05,
  },
  fullMoon: {
    requiresFullMoon: true,
    luckBonus: 0.08,
    poiSpawnMultiplier: 1.35,
    label: "Full Moon",
  },
  winterTreasure: {
    seasonId: "winter",
    resourceGainMultiplier: 1.08,
    ambientLifeMultiplier: 0.85,
  },
};

export const WEATHER_PARTICLE_STYLES = {
  lightRain: { color: "rgba(160, 200, 240,", max: 48, size: [1, 2], drift: 22, vyBias: 28 },
  heavyRain: { color: "rgba(140, 180, 230,", max: 72, size: [1.5, 3], drift: 28, vyBias: 42 },
  snow: { color: "rgba(230, 242, 255,", max: 40, size: [1.5, 3.5], drift: 10, vyBias: 14 },
  ashfall: { color: "rgba(160, 110, 90,", max: 36, size: [1, 2.5], drift: 14, vyBias: 18 },
  fog: { color: "rgba(190, 200, 220,", max: 18, size: [10, 22], drift: 4, vyBias: -1, dualTone: true },
  wind: { color: "rgba(220, 230, 240,", max: 24, size: [2, 4], drift: 38, vyBias: 2 },
};

export const TIME_PARTICLE_STYLES = {
  pollen: { color: "rgba(255, 230, 140,", max: 22, size: [1, 2.5], drift: 8, vyBias: -4 },
  embers: { color: "rgba(255, 150, 80,", max: 16, size: [1, 2], drift: 6, vyBias: -10 },
  fireflies: { color: "rgba(180, 255, 120,", max: 14, size: [1.5, 3], drift: 5, vyBias: -2 },
};

export function getTimePhaseDefinition(phaseId) {
  return TIME_PHASE_DEFINITIONS[phaseId] ?? TIME_PHASE_DEFINITIONS.morning;
}

export function getWeatherDefinition(weatherId) {
  return WEATHER_DEFINITIONS[weatherId] ?? WEATHER_DEFINITIONS.sunny;
}

export function getSeasonDefinition(seasonId) {
  return SEASON_DEFINITIONS[seasonId] ?? SEASON_DEFINITIONS.summer;
}

export function rollWeightedId(weights, rand = Math.random) {
  const entries = Object.entries(weights ?? {});

  if (entries.length === 0) {
    return "sunny";
  }

  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rand() * total;

  for (const [id, weight] of entries) {
    roll -= weight;

    if (roll <= 0) {
      return id;
    }
  }

  return entries[entries.length - 1][0];
}

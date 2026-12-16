/**
 * Ambient wildlife — add creatures here; map biomes in BIOME_SPAWN_TABLES.
 *
 * behavior:
 *   fleeGround | fleeAir | drift | particleFall | particleRise | spirit
 */
export const AMBIENT_CREATURES = {
  rabbit: {
    id: "rabbit",
    behavior: "fleeGround",
    speed: 118,
    fleeSpeed: 210,
    size: 10,
    color: "#c9a882",
    scareRadius: 150,
  },
  bird: {
    id: "bird",
    behavior: "fleeAir",
    speed: 42,
    fleeSpeed: 165,
    size: 9,
    color: "#8a7a62",
    scareRadius: 170,
  },
  butterfly: {
    id: "butterfly",
    behavior: "drift",
    speed: 28,
    size: 8,
    color: "#e8b060",
    wingColor: "#f0d080",
  },
  frog: {
    id: "frog",
    behavior: "fleeGround",
    speed: 36,
    fleeSpeed: 95,
    size: 9,
    color: "#5a9a58",
    scareRadius: 130,
    hop: true,
  },
  firefly: {
    id: "firefly",
    behavior: "drift",
    speed: 22,
    size: 4,
    color: "#ffe878",
    glow: true,
  },
  crow: {
    id: "crow",
    behavior: "fleeAir",
    speed: 38,
    fleeSpeed: 150,
    size: 10,
    color: "#2a2830",
    scareRadius: 190,
  },
  fogWisp: {
    id: "fogWisp",
    behavior: "drift",
    speed: 16,
    size: 22,
    color: "rgba(160, 175, 195, 0.35)",
    mist: true,
  },
  snowFlurry: {
    id: "snowFlurry",
    behavior: "particleFall",
    speed: 35,
    size: 3,
    color: "rgba(235, 245, 255, 0.85)",
    life: 5,
  },
  whiteBird: {
    id: "whiteBird",
    behavior: "fleeAir",
    speed: 40,
    fleeSpeed: 155,
    size: 9,
    color: "#e8eef5",
    scareRadius: 175,
  },
  leaf: {
    id: "leaf",
    behavior: "particleFall",
    speed: 28,
    size: 7,
    color: "#c87840",
    altColor: "#8ab04a",
    life: 6,
    sway: true,
  },
  ash: {
    id: "ash",
    behavior: "particleFall",
    speed: 22,
    size: 3,
    color: "rgba(140, 110, 100, 0.7)",
    life: 4.5,
  },
  ember: {
    id: "ember",
    behavior: "particleRise",
    speed: 28,
    size: 3,
    color: "#ff9040",
    glow: true,
    life: 3.5,
  },
  bat: {
    id: "bat",
    behavior: "fleeAir",
    speed: 48,
    fleeSpeed: 175,
    size: 11,
    color: "#3a3048",
    scareRadius: 165,
    erratic: true,
  },
  starClanMote: {
    id: "starClanMote",
    behavior: "spirit",
    speed: 18,
    size: 5,
    color: "#b8dcff",
    glow: true,
  },
  glowingSpirit: {
    id: "glowingSpirit",
    behavior: "spirit",
    speed: 12,
    size: 16,
    color: "rgba(180, 220, 255, 0.45)",
    glow: true,
    mist: true,
  },
};

/** Overworld world id → ambient biome category. */
export const WORLD_AMBIENT_BIOME = {
  summerForest: "forest",
  moonlitForest: "darkForest",
  frostBarrow: "snow",
  plagueVault: "swamp",
  fallenParade: "swamp",
  cursedRuins: "lavaCursed",
  graveyard: "darkForest",
  ancientCrypt: "darkForest",
  boneCrypt: "darkForest",
  castleCourtyard: "courtyard",
  royalArchive: "default",
  pixelCrawler: "default",
  unwritten: "darkForest",
};

/** Sub-biome definition id → ambient biome (also set ambientLifeBiome on sub-biome defs). */
export const SUB_BIOME_AMBIENT_BIOME = {
  moonstoneCave: "moonstoneCave",
  herbGrove: "forest",
  rogueCamp: "lavaCursed",
  ancientBattlefield: "darkForest",
};

/**
 * Spawn tables per ambient biome category.
 * weight: relative roll chance; maxLocal: soft cap per type in view.
 */
export const BIOME_SPAWN_TABLES = {
  forest: [
    { type: "rabbit", weight: 0.28, maxLocal: 3 },
    { type: "bird", weight: 0.22, maxLocal: 2 },
    { type: "butterfly", weight: 0.28, maxLocal: 4 },
    { type: "leaf", weight: 0.22, maxLocal: 6 },
  ],
  darkForest: [
    { type: "firefly", weight: 0.38, maxLocal: 6 },
    { type: "crow", weight: 0.28, maxLocal: 2 },
    { type: "fogWisp", weight: 0.22, maxLocal: 3 },
    { type: "leaf", weight: 0.12, maxLocal: 4 },
  ],
  snow: [
    { type: "snowFlurry", weight: 0.55, maxLocal: 10 },
    { type: "whiteBird", weight: 0.25, maxLocal: 2 },
    { type: "fogWisp", weight: 0.2, maxLocal: 2 },
  ],
  swamp: [
    { type: "frog", weight: 0.35, maxLocal: 3 },
    { type: "firefly", weight: 0.3, maxLocal: 5 },
    { type: "fogWisp", weight: 0.25, maxLocal: 3 },
    { type: "bat", weight: 0.1, maxLocal: 2 },
  ],
  lavaCursed: [
    { type: "ash", weight: 0.4, maxLocal: 8 },
    { type: "ember", weight: 0.3, maxLocal: 6 },
    { type: "bat", weight: 0.3, maxLocal: 3 },
  ],
  moonstoneCave: [
    { type: "starClanMote", weight: 0.55, maxLocal: 10 },
    { type: "glowingSpirit", weight: 0.45, maxLocal: 4 },
  ],
  courtyard: [
    { type: "leaf", weight: 0.42, maxLocal: 6 },
    { type: "bird", weight: 0.24, maxLocal: 2 },
    { type: "firefly", weight: 0.2, maxLocal: 4 },
    { type: "butterfly", weight: 0.14, maxLocal: 2 },
  ],
  default: [
    { type: "bird", weight: 0.5, maxLocal: 2 },
    { type: "butterfly", weight: 0.3, maxLocal: 2 },
    { type: "firefly", weight: 0.2, maxLocal: 3 },
  ],
};

export function getAmbientCreature(id) {
  return AMBIENT_CREATURES[id] ?? null;
}

export function getSpawnTableForBiome(biomeKey) {
  return BIOME_SPAWN_TABLES[biomeKey] ?? BIOME_SPAWN_TABLES.default;
}

export function resolveAmbientBiomeKey(world) {
  if (!world?.id) {
    return "default";
  }

  if (world.id.startsWith("subBiome_")) {
    const subId = world.id.slice("subBiome_".length);
    return SUB_BIOME_AMBIENT_BIOME[subId] ?? "default";
  }

  if (world.ambientLifeBiome) {
    return world.ambientLifeBiome;
  }

  return WORLD_AMBIENT_BIOME[world.id] ?? "default";
}

export function rollSpawnType(table, localCounts) {
  const available = table.filter((entry) => {
    const def = AMBIENT_CREATURES[entry.type];

    if (!def) {
      return false;
    }

    const maxLocal = entry.maxLocal ?? 99;
    return (localCounts[entry.type] ?? 0) < maxLocal;
  });

  if (available.length === 0) {
    return null;
  }

  const total = available.reduce((sum, entry) => sum + (entry.weight ?? 1), 0);
  let roll = Math.random() * total;

  for (const entry of available) {
    roll -= entry.weight ?? 1;

    if (roll <= 0) {
      return entry.type;
    }
  }

  return available[available.length - 1].type;
}

/**
 * Legendary world bosses — foreshadowing data only (no fight logic yet).
 *
 * To add a boss: add one entry to WORLD_BOSS_DEFINITIONS and WORLD_BOSS_IDS updates automatically.
 * To attach a fight later: set `fightHandlerId` and call it from WorldBossSystem.completeChain().
 */

export const WORLD_BOSS_DEFINITIONS = {
  ancientBadger: {
    id: "ancientBadger",
    name: "Ancient Badger",
    title: "Legendary Threat",
    icon: "🦡",
    color: "#c9a04d",
    journalFlavor: "Claw marks wide as river stones. Something vast burrows beneath the oldest roots.",
    silhouetteLabel: "???",
    weight: 1,
    fightHandlerId: null,
  },
  rogueTiger: {
    id: "rogueTiger",
    name: "Rogue Tiger",
    title: "Legendary Threat",
    icon: "🐯",
    color: "#ff8a4a",
    journalFlavor: "Stripes of shadow between the trees. A hunter that answers to no clan.",
    silhouetteLabel: "???",
    weight: 1,
    fightHandlerId: null,
  },
  starClanPhantom: {
    id: "starClanPhantom",
    name: "StarClan Phantom",
    title: "Legendary Threat",
    icon: "☽",
    color: "#8ec8ff",
    journalFlavor: "Pawprints that glow and fade like dying stars. The ancestors walk the forest again.",
    silhouetteLabel: "???",
    weight: 0.9,
    fightHandlerId: null,
  },
  bonefang: {
    id: "bonefang",
    name: "Bonefang",
    title: "Legendary Threat",
    icon: "💀",
    color: "#e8dcc8",
    journalFlavor: "Bleached fangs arranged in warning circles. The ground remembers every kill.",
    silhouetteLabel: "???",
    weight: 1,
    fightHandlerId: null,
  },
  ashstormLynx: {
    id: "ashstormLynx",
    name: "Ashstorm Lynx",
    title: "Legendary Threat",
    icon: "🌪",
    color: "#b06cff",
    journalFlavor: "Ash spirals where no fire burned. A predator born from the storm's heart.",
    silhouetteLabel: "???",
    weight: 0.85,
    fightHandlerId: null,
  },
};

export const WORLD_BOSS_IDS = Object.keys(WORLD_BOSS_DEFINITIONS);

export const CLUE_STAGE_DEFINITIONS = [
  {
    stage: 1,
    message: "The forest feels wrong...",
    signCount: 3,
    signPool: ["strangeFog", "glowingPawprints", "distantRoar"],
  },
  {
    stage: 2,
    message: "Huge claw marks scar the ground...",
    signCount: 3,
    signPool: ["giantClawMarks", "brokenTrees", "bones"],
  },
  {
    stage: 3,
    message: "Something ancient is nearby...",
    signCount: 4,
    signPool: ["giantClawMarks", "strangeFog", "glowingPawprints", "distantRoar", "bones"],
  },
];

export const WARNING_SIGN_TYPES = {
  giantClawMarks: {
    id: "giantClawMarks",
    label: "Giant claw marks",
    discoverRadius: 92,
    worldSize: 48,
  },
  brokenTrees: {
    id: "brokenTrees",
    label: "Broken trees",
    discoverRadius: 100,
    worldSize: 56,
  },
  bones: {
    id: "bones",
    label: "Scattered bones",
    discoverRadius: 88,
    worldSize: 40,
  },
  strangeFog: {
    id: "strangeFog",
    label: "Strange fog",
    discoverRadius: 110,
    worldSize: 72,
  },
  glowingPawprints: {
    id: "glowingPawprints",
    label: "Glowing pawprints",
    discoverRadius: 85,
    worldSize: 44,
  },
  distantRoar: {
    id: "distantRoar",
    label: "A distant roar echoes through the trees...",
    discoverRadius: 120,
    worldSize: 32,
    floatingText: true,
  },
};

export function getWorldBossDefinition(id) {
  return WORLD_BOSS_DEFINITIONS[id] ?? null;
}

export function getClueStageDefinition(stage) {
  return CLUE_STAGE_DEFINITIONS.find((entry) => entry.stage === stage) ?? null;
}

export function getWarningSignType(typeId) {
  return WARNING_SIGN_TYPES[typeId] ?? null;
}

export function rollWorldBossId() {
  const totalWeight = WORLD_BOSS_IDS.reduce(
    (sum, id) => sum + (WORLD_BOSS_DEFINITIONS[id].weight ?? 1),
    0,
  );
  let roll = Math.random() * totalWeight;

  for (const id of WORLD_BOSS_IDS) {
    roll -= WORLD_BOSS_DEFINITIONS[id].weight ?? 1;

    if (roll <= 0) {
      return id;
    }
  }

  return WORLD_BOSS_IDS[0];
}

export function pickSignTypeForStage(stageDef) {
  const pool = stageDef?.signPool ?? [];

  if (pool.length === 0) {
    return "bones";
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

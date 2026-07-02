/**
 * Enemy combat roles — modular behavior layers applied on spawn.
 * Visual sprite comes from the base enemy type; role sets stats + AI.
 */
export const ENEMY_ROLES = {
  chaser: {
    id: "chaser",
    name: "Chaser",
    color: "#b8c0cc",
    minFloor: 1,
    baseWeight: 1.35,
    health: 1,
    speed: 1,
    damage: 1,
    size: 1,
    hasController: false,
  },
  tank: {
    id: "tank",
    name: "Tank",
    color: "#9fb4c8",
    minFloor: 2,
    baseWeight: 0.85,
    health: 2.15,
    speed: 0.62,
    damage: 0.88,
    size: 1.28,
    hasController: false,
  },
  charger: {
    id: "charger",
    name: "Charger",
    color: "#ffae5a",
    minFloor: 3,
    baseWeight: 0.75,
    health: 0.95,
    speed: 0.92,
    damage: 1.05,
    size: 1,
    hasController: true,
  },
  archer: {
    id: "archer",
    name: "Archer",
    color: "#7ec8ff",
    minFloor: 4,
    baseWeight: 0.7,
    health: 0.78,
    speed: 0.82,
    damage: 0.95,
    size: 0.96,
    hasController: true,
  },
  bomber: {
    id: "bomber",
    name: "Bomber",
    color: "#ff6a4a",
    minFloor: 5,
    baseWeight: 0.62,
    health: 0.88,
    speed: 0.98,
    damage: 1.1,
    size: 1.04,
    hasController: true,
  },
  splitter: {
    id: "splitter",
    name: "Splitter",
    color: "#7ee787",
    minFloor: 6,
    baseWeight: 0.58,
    health: 1.15,
    speed: 0.9,
    damage: 0.92,
    size: 1.08,
    hasController: false,
  },
  healer: {
    id: "healer",
    name: "Healer",
    color: "#61e3c0",
    minFloor: 7,
    baseWeight: 0.52,
    health: 0.72,
    speed: 0.78,
    damage: 0.65,
    size: 0.94,
    hasController: true,
  },
  summoner: {
    id: "summoner",
    name: "Summoner",
    color: "#b06cff",
    minFloor: 8,
    baseWeight: 0.48,
    health: 0.82,
    speed: 0.74,
    damage: 0.7,
    size: 1,
    hasController: true,
  },
};

/** Per-biome role weight multipliers (worldId → roleId → multiplier). */
export const BIOME_ROLE_WEIGHTS = {
  castleCourtyard: { tank: 1.2, charger: 1.1 },
  summerForest: { charger: 1.15, splitter: 1.1 },
  moonlitForest: { archer: 1.2, summoner: 1.15 },
  ancientCrypt: { bomber: 1.15, splitter: 1.1 },
  graveyard: { summoner: 1.25, healer: 1.15 },
  cursedRuins: { bomber: 1.2, summoner: 1.15 },
  royalArchive: { archer: 1.25, healer: 1.1 },
  plagueVault: { bomber: 1.2, splitter: 1.15 },
  frostBarrow: { tank: 1.25, charger: 1.1 },
  boneCrypt: { splitter: 1.2, healer: 1.1 },
  fallenParade: { summoner: 1.2, archer: 1.1 },
};

export const ENEMY_ROLE_IDS = Object.keys(ENEMY_ROLES);

export function getEnemyRoleDefinition(roleId) {
  return ENEMY_ROLES[roleId] ?? ENEMY_ROLES.chaser;
}

export function getRoleFloorScale(floor) {
  return 1 + Math.max(0, floor - 1) * 0.035;
}

export function roleConflictsWithModifier(roleId, modifierId) {
  if (!roleId || roleId === "chaser" || roleId === "tank") {
    return false;
  }

  const overlap = {
    charger: ["rusher"],
    archer: ["caster"],
    bomber: ["exploder"],
    splitter: ["splitter"],
    healer: ["healer"],
    summoner: ["caster"],
  };

  return (overlap[roleId] ?? []).includes(modifierId);
}

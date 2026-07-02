import { GameConfig } from "./GameConfig.js";

export const WEAPON_EVOLUTION_LEVEL = GameConfig.weapons.evolutionLevel ?? 8;

/** Legacy export — evolution milestone, not a leveling cap. */
export const PASSIVE_MAX_LEVEL = GameConfig.passives.maxLevel ?? null;

export const PASSIVE_DEFINITIONS = [
  {
    id: "spellbook",
    name: "Codex of Haste",
    color: "#9b7dff",
    description: "Rank 1: archive tools fire faster. Higher ranks keep sharpening cadence.",
    isInfinite: true,
    scalingType: "attackSpeed",
  },
  {
    id: "powerStone",
    name: "Inkstone",
    color: "#ff7a7a",
    description: "Rank 1: attacks hit harder. Higher ranks stack more ink damage.",
    isInfinite: true,
    scalingType: "damage",
  },
  {
    id: "windBoots",
    name: "Softstep Slippers",
    color: "#7ee787",
    description: "Rank 1: glide faster between shelves. Later ranks add smaller speed boosts.",
    isInfinite: true,
    scalingType: "moveSpeed",
  },
  {
    id: "magnetCharm",
    name: "Recall Rune",
    color: "#43a9ff",
    description: "Rank 1: shards drift toward you. Higher ranks widen recall range.",
    isInfinite: true,
    scalingType: "pickupRange",
  },
  {
    id: "ironHeart",
    name: "Threadbound Heart",
    color: "#ffb86a",
    description: "Rank 1: extra stitched vitality. Higher ranks keep adding max HP.",
    isInfinite: true,
    scalingType: "maxHealth",
  },
  {
    id: "cloverCoin",
    name: "Lucky Quill",
    color: "#61e37c",
    description: "Rank 1: better catalog chest odds. Higher ranks keep improving luck.",
    isInfinite: true,
    scalingType: "luck",
  },
  {
    id: "firePaw",
    name: "Fire Paw",
    color: "#ff7848",
    description: "Rank 1: strikes may ignite foes. Higher ranks burn hotter.",
    isInfinite: true,
    scalingType: "buildRelic",
    buildFamilies: ["fire"],
  },
  {
    id: "criticalClaws",
    name: "Critical Claws",
    color: "#ffd27e",
    description: "Rank 1: sharper crits. Higher ranks widen critical strikes.",
    isInfinite: true,
    scalingType: "buildRelic",
    buildFamilies: ["lightning"],
  },
  {
    id: "frostFang",
    name: "Frost Fang",
    color: "#9ad8ff",
    description: "Rank 1: hits may chill enemies. Higher ranks slow harder.",
    isInfinite: true,
    scalingType: "buildRelic",
    buildFamilies: ["frost"],
  },
  {
    id: "lightningClaw",
    name: "Lightning Claw",
    color: "#ffe09a",
    description: "Rank 1: crits crackle with lightning. Higher ranks arc farther.",
    isInfinite: true,
    scalingType: "buildRelic",
    buildFamilies: ["lightning"],
  },
  {
    id: "chainChance",
    name: "Chain Chance",
    color: "#c9b4ff",
    description: "Rank 1: hits may chain to nearby foes. Higher ranks link more often.",
    isInfinite: true,
    scalingType: "buildRelic",
    buildFamilies: ["lightning"],
  },
  {
    id: "poisonRelic",
    name: "Poison Relic",
    color: "#61e37c",
    description: "Rank 1: attacks may poison. Higher ranks deepen the toxin.",
    isInfinite: true,
    scalingType: "buildRelic",
    buildFamilies: ["poison"],
  },
  {
    id: "shadowRelic",
    name: "Shadow Relic",
    color: "#b06cff",
    description: "Rank 1: a faint shadow follows your steps. Higher ranks deepen the veil.",
    isInfinite: true,
    scalingType: "buildRelic",
    buildFamilies: ["shadow"],
  },
  {
    id: "lifeSteal",
    name: "Life Steal",
    color: "#ff7ab8",
    description: "Rank 1: kills restore a sliver of HP. Higher ranks drain more life.",
    isInfinite: true,
    scalingType: "buildRelic",
    buildFamilies: ["blood"],
  },
];

export function getPassiveDefinition(id) {
  return PASSIVE_DEFINITIONS.find((passive) => passive.id === id);
}

export function getPassiveConfig(id) {
  return GameConfig.passives[id];
}

export function getAllPassiveIds() {
  return PASSIVE_DEFINITIONS.map((passive) => passive.id);
}

export function getPassiveLevelLabel(id) {
  return GameConfig.passives[id]?.levelLabel ?? "Power up";
}

export function isPassiveInfinite(id) {
  const definition = getPassiveDefinition(id);

  if (definition?.isInfinite === false) {
    return false;
  }

  return GameConfig.passives.infiniteLevel !== false && getPassiveHardCap(id) == null;
}

export function getPassiveHardCap(id) {
  return GameConfig.passives[id]?.hardCap ?? PASSIVE_MAX_LEVEL ?? null;
}

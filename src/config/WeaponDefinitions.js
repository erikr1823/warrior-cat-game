import { GameConfig } from "./GameConfig.js";
import { getEvolutionByEvolvedId } from "./EvolutionDefinitions.js";

export const WEAPON_EVOLUTION_LEVEL = GameConfig.weapons.evolutionLevel ?? 8;

/** Legacy alias used by evolution checks. */
export const WEAPON_MAX_LEVEL = WEAPON_EVOLUTION_LEVEL;

export const STARTER_WEAPON_ID = GameConfig.weapons.starterWeapon;

export const WEAPON_DEFINITIONS = [
  {
    id: "arcaneBolt",
    name: "Dawn Bolt",
    role: "single-target",
    color: "#c4a0ff",
    description: "Fires at nearby foes. Every third volley pierces toward a boss.",
    evolution: {
      id: "arcaneStorm",
      requiredPassiveId: "spellbook",
      requiredLevel: WEAPON_EVOLUTION_LEVEL,
      name: "Sunshower",
    },
  },
  {
    id: "orbitingBlade",
    name: "Moon Blades",
    role: "orbit",
    color: "#f0ead8",
    description: "Orbiting blades cut through foes at close range.",
    evolution: {
      id: "celestialBlades",
      requiredPassiveId: "powerStone",
      requiredLevel: WEAPON_EVOLUTION_LEVEL,
      name: "Twin Eclipse",
    },
  },
  {
    id: "holyPulse",
    name: "Ember Bell",
    role: "area",
    color: "#ffc86a",
    description: "A ring of fire burns every enemy around you.",
    buildFamilies: ["fire"],
    evolution: {
      id: "divineNova",
      requiredPassiveId: "ironHeart",
      requiredLevel: WEAPON_EVOLUTION_LEVEL,
      name: "Phoenix Bell",
    },
  },
  {
    id: "lightningMark",
    name: "Stormcall",
    role: "random-strike",
    color: "#7ec8ff",
    description: "Call lightning down on a random visible foe.",
    buildFamilies: ["lightning"],
    evolution: {
      id: "thunderCrown",
      requiredPassiveId: "cloverCoin",
      requiredLevel: WEAPON_EVOLUTION_LEVEL,
      name: "Thunder Crown",
    },
  },
];

export function getWeaponDefinition(id) {
  const baseDefinition = WEAPON_DEFINITIONS.find((weapon) => weapon.id === id);

  if (baseDefinition) {
    return baseDefinition;
  }

  const evolution = getEvolutionByEvolvedId(id);

  if (!evolution) {
    return null;
  }

  return {
    id: evolution.evolvedWeaponId,
    name: evolution.evolvedName,
    color: evolution.color,
    description: evolution.description,
    isEvolution: true,
    evolvesFrom: evolution.baseWeaponId,
  };
}

export function getWeaponConfig(id) {
  return GameConfig.weapons[id];
}

export function getAllWeaponIds() {
  return WEAPON_DEFINITIONS.map((weapon) => weapon.id);
}

export function getLevelUpWeaponIds() {
  return getAllWeaponIds();
}

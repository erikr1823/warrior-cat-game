import { GameConfig } from "./GameConfig.js";

const WEAPON_EVOLUTION_LEVEL = GameConfig.weapons.evolutionLevel ?? 8;

export const WEAPON_EVOLUTIONS = [
  {
    id: "arcaneStorm",
    baseWeaponId: "arcaneBolt",
    evolvedWeaponId: "arcaneStorm",
    requiredPassiveId: "spellbook",
    requiredLevel: WEAPON_EVOLUTION_LEVEL,
    evolvedName: "Sunshower",
    description: "Fire piercing volleys at up to three targets at once.",
    accent: "#b98cff",
    color: "#d4b4ff",
    icon: "📖",
  },
  {
    id: "celestialBlades",
    baseWeaponId: "orbitingBlade",
    evolvedWeaponId: "celestialBlades",
    requiredPassiveId: "powerStone",
    requiredLevel: WEAPON_EVOLUTION_LEVEL,
    evolvedName: "Twin Eclipse",
    description: "Six blades spin in two counter-rotating rings.",
    accent: "#fff4dc",
    color: "#ffe09a",
    icon: "📎",
  },
  {
    id: "divineNova",
    baseWeaponId: "holyPulse",
    evolvedWeaponId: "divineNova",
    requiredPassiveId: "ironHeart",
    requiredLevel: WEAPON_EVOLUTION_LEVEL,
    evolvedName: "Phoenix Bell",
    description: "Larger bursts heal 2 HP per enemy hit, up to 12 HP with Iron Heart.",
    accent: "#ffd27e",
    color: "#fff0a8",
    icon: "🕯",
    buildFamilies: ["fire", "nature"],
  },
  {
    id: "thunderCrown",
    baseWeaponId: "lightningMark",
    evolvedWeaponId: "thunderCrown",
    requiredPassiveId: "cloverCoin",
    requiredLevel: WEAPON_EVOLUTION_LEVEL,
    evolvedName: "Thunder Crown",
    description: "Call six bolts per cast with a 50% chance to chain again.",
    accent: "#6ecbff",
    color: "#43a9ff",
    icon: "⚡",
    buildFamilies: ["lightning"],
  },
];

export function getAllEvolutions() {
  return WEAPON_EVOLUTIONS;
}

export function getEvolutionByEvolvedId(evolvedWeaponId) {
  return WEAPON_EVOLUTIONS.find((evolution) => evolution.evolvedWeaponId === evolvedWeaponId);
}

export function getEvolutionForBaseWeapon(baseWeaponId) {
  return WEAPON_EVOLUTIONS.find((evolution) => evolution.baseWeaponId === baseWeaponId);
}

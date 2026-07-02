import { getPassiveDefinition } from "./PassiveDefinitions.js";
import { getBuildFamilyDefinition } from "./BuildFamilyDefinitions.js";

/**
 * Relic build evolutions — unlock when specific relic/family ranks combine.
 * Add entries here; combat hooks live in BuildEvolutionEffects.js.
 * Set consumesRequirements: false to keep ingredient relics after evolving.
 */
export const BUILD_EVOLUTIONS = [
  {
    id: "infernoClaws",
    name: "Inferno Claws",
    description: "Fire attacks explode and spread burn to nearby foes.",
    icon: "🔥",
    rarity: "legendary",
    vfx: "inferno",
    color: "#ff7848",
    hintThreshold: 0.55,
    buildFamilies: ["fire"],
    consumesRequirements: false,
    requirements: [
      { relicId: "firePaw", minRank: 15 },
      { relicId: "criticalClaws", minRank: 10 },
    ],
    scalingPreview: "Next: hotter burns & wider explosions",
  },
  {
    id: "blizzardFang",
    name: "Blizzard Fang",
    description: "Attacks release frost bursts and can freeze enemies solid.",
    icon: "❄",
    rarity: "epic",
    vfx: "blizzard",
    color: "#9ad8ff",
    hintThreshold: 0.55,
    buildFamilies: ["frost"],
    consumesRequirements: false,
    requirements: [
      { relicId: "frostFang", minRank: 15 },
      { relicId: "spellbook", minRank: 20, label: "Attack Speed" },
    ],
    scalingPreview: "Next: stronger slow, freeze chance & nova radius",
  },
  {
    id: "thunderstorm",
    name: "Thunderstorm",
    description: "Crits and timed surges call chain lightning through packs.",
    icon: "⚡",
    rarity: "legendary",
    vfx: "thunder",
    color: "#ffe09a",
    hintThreshold: 0.55,
    buildFamilies: ["lightning"],
    consumesRequirements: false,
    requirements: [
      { relicId: "lightningClaw", minRank: 20 },
      { relicId: "chainChance", minRank: 10 },
    ],
    scalingPreview: "Next: more chains & faster storm pulses",
  },
  {
    id: "venomTrail",
    name: "Venom Trail",
    description: "Sprint leaves a toxic mist that poisons anything inside.",
    icon: "☠",
    rarity: "epic",
    vfx: "venom",
    color: "#61e37c",
    hintThreshold: 0.55,
    buildFamilies: ["poison"],
    consumesRequirements: false,
    requirements: [
      { relicId: "poisonRelic", minRank: 15 },
      { relicId: "windBoots", minRank: 15, label: "Movement Speed" },
    ],
    scalingPreview: "Next: denser trail & stronger poison",
  },
  {
    id: "shadowForm",
    name: "Shadow Form",
    description: "Elite kills grant brief dodge, speed, and damage surges.",
    icon: "🌑",
    rarity: "legendary",
    vfx: "shadow",
    color: "#b06cff",
    hintThreshold: 0.58,
    buildFamilies: ["shadow", "blood"],
    consumesRequirements: false,
    requirements: [
      { relicId: "shadowRelic", minRank: 20 },
      { relicId: "lifeSteal", minRank: 10 },
    ],
    scalingPreview: "Next: longer elite buff & deeper veil",
  },
  {
    id: "spiritPack",
    name: "Spirit Pack",
    description: "Spirit cats orbit you and maul nearby enemies.",
    icon: "🐾",
    rarity: "legendary",
    vfx: "spirit",
    color: "#7ee787",
    hintThreshold: 0.55,
    buildFamilies: ["nature"],
    consumesRequirements: false,
    requirements: [
      { familyId: "nature", minRank: 20, label: "Nature" },
      { relicId: "windBoots", minRank: 10, label: "Pack Speed" },
    ],
    scalingPreview: "Next: more spirits & fiercer bites",
  },
];

export function getBuildEvolution(id) {
  return BUILD_EVOLUTIONS.find((entry) => entry.id === id) ?? null;
}

export function getAllBuildEvolutions() {
  return BUILD_EVOLUTIONS;
}

export function getRequirementLabel(requirement) {
  if (requirement.label) {
    return requirement.label;
  }

  if (requirement.familyId) {
    return getBuildFamilyDefinition(requirement.familyId)?.name ?? requirement.familyId;
  }

  return getPassiveDefinition(requirement.relicId)?.name ?? requirement.relicId;
}

export function formatRequirementProgress(parts) {
  return parts.map((part) => `${part.label} ${part.current}/${part.needed}`).join(", ");
}

export function getEvolutionRankScaling(evolutionId, rank) {
  const base = {
    infernoClaws: {
      burnDamage: 2.2 + rank * 0.85,
      burnDuration: 2.4 + rank * 0.06,
      igniteChance: Math.min(0.85, 0.35 + rank * 0.018),
      explodeRadius: 72 + rank * 3,
      explodeDamage: 8 + rank * 1.2,
      spreadChance: Math.min(0.55, 0.2 + rank * 0.012),
    },
    blizzardFang: {
      slowStrength: Math.min(0.62, 0.22 + rank * 0.014),
      slowDuration: 1.6 + rank * 0.05,
      novaRadius: 120 + rank * 6,
      novaInterval: Math.max(1.8, 3.4 - rank * 0.04),
      freezeChance: Math.min(0.42, 0.12 + rank * 0.01),
      freezeDuration: 0.9 + rank * 0.03,
      burstRadius: 64 + rank * 2,
    },
    thunderstorm: {
      chainCount: Math.min(6, 2 + Math.floor(rank / 4)),
      chainDamage: 0.42 + rank * 0.022,
      chainRadius: 150 + rank * 5,
      critBonus: 1.12 + rank * 0.012,
      stormInterval: Math.max(2.8, 5.2 - rank * 0.05),
      stormStrikes: Math.min(5, 2 + Math.floor(rank / 5)),
      stormDamage: 10 + rank * 0.9,
    },
    venomTrail: {
      poisonDamage: 1.8 + rank * 0.7,
      poisonDuration: 2.2 + rank * 0.05,
      trailInterval: Math.max(0.14, 0.28 - rank * 0.003),
      trailRadius: 42 + rank * 1.5,
    },
    shadowForm: {
      lifeSteal: 0.04 + rank * 0.0035,
      damageReduction: Math.min(0.28, 0.08 + rank * 0.006),
      veilDuration: 0.35 + rank * 0.015,
      eliteBuffDuration: 3.5 + rank * 0.08,
      eliteDodgeBonus: Math.min(0.22, 0.1 + rank * 0.004),
      eliteSpeedMult: 1.1 + rank * 0.004,
      eliteDamageMult: 1.15 + rank * 0.008,
    },
    spiritPack: {
      spiritCount: Math.min(4, 2 + Math.floor(rank / 6)),
      biteInterval: Math.max(0.55, 0.95 - rank * 0.012),
      biteRadius: 76 + rank * 2.5,
      biteDamage: 8 + rank * 0.85,
      orbitRadius: 50 + rank * 1.2,
    },
  };

  return base[evolutionId] ?? {};
}

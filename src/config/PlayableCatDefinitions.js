/**
 * Playable warrior cats — add new patrol characters here only.
 *
 * bonuses: applied in CharacterBonusSystem.applyCharacterToRun() at run start.
 * unlockRequirement.type:
 *   - "default" — available from a fresh save
 *   - "rescued" — unlocked when cat id appears in saveData.rescuedCats.unlocked
 */
import { RARITY_COLORS } from "./RescuedCatDefinitions.js";

export const DEFAULT_CHARACTER_ID = "bramblepaw";

export const LEGACY_CHARACTER_IDS = new Set(["puzas", "kiki"]);

export const PLAYABLE_CATS = [
  {
    id: "bramblepaw",
    name: "Bramblepaw",
    clanId: "thunderClan",
    rarity: "common",
    tagline: "E   Starfall   /   Piercing volley",
    description: "ThunderClan apprentice with steady claws and a brave heart. A reliable first patrol leader.",
    passiveLabel: "+5% damage",
    bonuses: {
      damageMultiplier: 1.05,
    },
    unlockRequirement: { type: "default" },
    spriteSetId: "bramblepaw",
  },
  {
    id: "odin", name: "Odin", clanId: "thunderClan", rarity: "common",
    tagline: "E   Iron Oath   /   Shield slam",
    description: "A black and white pit bull who holds the gate for his pack.",
    passiveLabel: "+20 health", bonuses: { maxHealthFlat: 20 },
    unlockRequirement: { type: "default" },
    spriteSetId: "odin",
  },
  {
    id: "reedwhisker",
    name: "Reedwhisker",
    clanId: "riverClan",
    rarity: "uncommon",
    tagline: "Resource & control cat",
    description: "RiverClan scout who gathers shards and herbs with quiet efficiency between strikes.",
    passiveLabel: "+10% pickup radius, +5% healing",
    bonuses: {
      pickupRangeMultiplier: 1.1,
      healingMultiplier: 0.05,
    },
    unlockRequirement: { type: "rescued", catId: "reedwhisker" },
    spriteSetId: "puzas",
  },
  {
    id: "nightshade",
    name: "Nightshade",
    clanId: "shadowClan",
    rarity: "uncommon",
    tagline: "High damage, risky cat",
    description: "ShadowClan hunter who trades resilience for devastating critical strikes.",
    passiveLabel: "+10% crit damage, -5% max health",
    bonuses: {
      critDamageMultiplier: 0.1,
      maxHealthMultiplier: 0.95,
    },
    unlockRequirement: { type: "rescued", catId: "nightshade" },
    spriteSetId: "kiki",
  },
  {
    id: "swiftcloud",
    name: "Swiftcloud",
    clanId: "windClan",
    rarity: "uncommon",
    tagline: "Speed cat",
    description: "WindClan runner who darts across the moor faster than enemies can react.",
    passiveLabel: "+8% move speed, +5% dodge",
    bonuses: {
      moveSpeedMultiplier: 1.08,
      dodgeChanceBonus: 0.05,
    },
    unlockRequirement: { type: "rescued", catId: "swiftcloud" },
    spriteSetId: "puzas",
  },
  {
    id: "mistleaf",
    name: "Mistleaf",
    clanId: "riverClan",
    rarity: "rare",
    tagline: "Healer cat",
    description: "RiverClan medicine cat who endures longer patrols and mends wounds faster.",
    passiveLabel: "+10% healing, +5% max health",
    bonuses: {
      healingMultiplier: 0.1,
      maxHealthMultiplier: 1.05,
    },
    unlockRequirement: { type: "rescued", catId: "mistleaf" },
    spriteSetId: "puzas",
  },
];

/** @deprecated Use PLAYABLE_CATS — kept for older imports */
export const PLAYABLE_CHARACTERS = PLAYABLE_CATS;

export const PLAYABLE_CAT_IDS = PLAYABLE_CATS.map((cat) => cat.id);

export function getPlayableCatDefinition(id) {
  return PLAYABLE_CATS.find((cat) => cat.id === id) ?? PLAYABLE_CATS[0];
}

/** @deprecated Use getPlayableCatDefinition */
export function getCharacterDefinition(id) {
  const cat = getPlayableCatDefinition(id);
  return {
    ...cat,
    title: cat.tagline,
    accent: RARITY_COLORS[cat.rarity] ?? RARITY_COLORS.common,
  };
}

export function getAllPlayableCatIds() {
  return PLAYABLE_CAT_IDS;
}

/** @deprecated */
export function getAllCharacterIds() {
  return getAllPlayableCatIds();
}

export function isValidPlayableCatId(id) {
  return PLAYABLE_CAT_IDS.includes(id);
}

/** @deprecated */
export function isValidCharacterId(id) {
  return isValidPlayableCatId(id) || LEGACY_CHARACTER_IDS.has(id);
}

export function getPlayableCatSpriteSetId(cat) {
  return cat?.spriteSetId ?? cat?.id ?? DEFAULT_CHARACTER_ID;
}

export function formatUnlockRequirement(requirement) {
  if (!requirement || requirement.type === "default") {
    return "Available from the start";
  }

  if (requirement.type === "rescued") {
    return "Rescue during a patrol";
  }

  return "Locked";
}

/**
 * Rescued camp cats — add new helpers here only.
 *
 * effectKey: aggregated in RescuedCatSystem.applyToRun() for assigned helpers (max 3).
 * Supported keys: damageMultiplier, moveSpeedMultiplier, pickupRangeMultiplier,
 * resourceGainMultiplier, healingMultiplier, xpMultiplier, attackSpeedMultiplier,
 * clanRepGainMultiplier, eventDiscoveryBonus, luckBonus
 */
export const CAT_ROLES = {
  medicineCat: "Medicine Cat",
  scout: "Scout",
  hunter: "Hunter",
  warrior: "Warrior",
  elder: "Elder",
  apprentice: "Apprentice",
};

export const RARITY_COLORS = {
  common: "#c8c4bc",
  uncommon: "#7ecf8a",
  rare: "#5ab8ff",
  epic: "#b06cff",
  legendary: "#ffe09a",
};

export const MAX_ACTIVE_HELPERS = 3;

export const RESCUED_CAT_DEFINITIONS = {
  bramblepaw: {
    id: "bramblepaw",
    name: "Bramblepaw",
    clanId: "thunderClan",
    role: "apprentice",
    rarity: "common",
    personality: "Eager and bright-eyed. Still learning the warrior code, but never backs down from a fight.",
    effectKey: "damageMultiplier",
    effectValue: 0.01,
    bonusLabel: "+1% damage",
    defaultUnlocked: true,
  },
  reedwhisker: {
    id: "reedwhisker",
    name: "Reedwhisker",
    clanId: "riverClan",
    role: "scout",
    rarity: "uncommon",
    personality: "Quiet and observant. Knows every reed-bed shortcut along the river.",
    effectKey: "pickupRangeMultiplier",
    effectValue: 0.02,
    bonusLabel: "+2% pickup radius",
    defaultUnlocked: false,
  },
  nightshade: {
    id: "nightshade",
    name: "Nightshade",
    clanId: "shadowClan",
    role: "hunter",
    rarity: "uncommon",
    personality: "A rogue with sharp instincts. Loyal once trust is earned — rarely before.",
    effectKey: "resourceGainMultiplier",
    effectValue: 0.02,
    bonusLabel: "+2% gold gain",
    defaultUnlocked: false,
  },
  swiftcloud: {
    id: "swiftcloud",
    name: "Swiftcloud",
    clanId: "windClan",
    role: "scout",
    rarity: "uncommon",
    personality: "Fleet-pawed and restless. Vanishes over the moor before enemies can blink.",
    effectKey: "moveSpeedMultiplier",
    effectValue: 0.01,
    bonusLabel: "+1% move speed",
    defaultUnlocked: false,
  },
  mistleaf: {
    id: "mistleaf",
    name: "Mistleaf",
    clanId: "riverClan",
    role: "medicineCat",
    rarity: "rare",
    personality: "Gentle healer with moss-stained paws. Soothes wounds the way river mist calms the dawn.",
    effectKey: "healingMultiplier",
    effectValue: 0.02,
    bonusLabel: "+2% healing",
    defaultUnlocked: false,
  },
};

export const RESCUED_CAT_IDS = Object.keys(RESCUED_CAT_DEFINITIONS);

export function getRescuedCatDefinition(id) {
  return RESCUED_CAT_DEFINITIONS[id] ?? null;
}

export function getDefaultUnlockedCatIds() {
  return RESCUED_CAT_IDS.filter((id) => RESCUED_CAT_DEFINITIONS[id].defaultUnlocked);
}

/** Human-readable labels for helper bonus summary UI / debug logs. */
export const HELPER_EFFECT_LABELS = {
  damageMultiplier: (value) => `+${formatPercent(value)} damage`,
  moveSpeedMultiplier: (value) => `+${formatPercent(value)} move speed`,
  pickupRangeMultiplier: (value) => `+${formatPercent(value)} pickup radius`,
  resourceGainMultiplier: (value) => `+${formatPercent(value)} gold gain`,
  healingMultiplier: (value) => `+${formatPercent(value)} healing`,
  xpMultiplier: (value) => `+${formatPercent(value)} XP`,
  attackSpeedMultiplier: (value) => `+${formatPercent(value)} attack speed`,
  clanRepGainMultiplier: (value) => `+${formatPercent(value)} clan rep`,
  luckBonus: (value) => `+${formatPercent(value)} luck`,
};

function formatPercent(value) {
  return `${Math.round((Number(value) || 0) * 100)}%`;
}

export function formatHelperEffectLabel(effectKey, effectValue) {
  const formatter = HELPER_EFFECT_LABELS[effectKey];
  return formatter ? formatter(effectValue) : `${effectKey} +${effectValue}`;
}

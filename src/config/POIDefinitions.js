/**
 * World Points of Interest — add new discoveries as a single object here.
 *
 * rewardType:
 *   shrineChoice | instant | battlefield | rescueHelper | chestBundle | subBiome
 */
export const POI_DEFINITIONS = {
  ancientShrine: {
    id: "ancientShrine",
    name: "Ancient Shrine",
    description: "Star-blessed stones hum with forgotten power.",
    journalFlavor: "A shrine where the ancestors still whisper.",
    icon: "✦",
    color: "#b06cff",
    markerLabel: "Shrine",
    spawnWeight: 0.9,
    rewardType: "shrineChoice",
    rewardSummary: "Shrine blessing",
  },
  abandonedCamp: {
    id: "abandonedCamp",
    name: "Abandoned Camp",
    description: "Cold ashes and scattered supplies mark a hurried departure.",
    journalFlavor: "Someone left in a hurry — their loss is your gain.",
    icon: "⛺",
    color: "#c9a04d",
    markerLabel: "Camp",
    spawnWeight: 1.1,
    rewardType: "instant",
    rewards: [
      { type: "coins", amount: 28 },
      { type: "spiritShards", amount: 12 },
    ],
    rewardSummary: "Supplies & shards",
  },
  herbGrove: {
    id: "herbGrove",
    name: "Herb Grove",
    description: "Gather 5 herbs to heal and earn RiverClan favor.",
    journalFlavor: "Gather 5 herbs to heal and earn RiverClan favor.",
    icon: "🌿",
    color: "#7ecf8a",
    markerLabel: "Herb Grove · Heal",
    spawnWeight: 1,
    rewardType: "subBiome",
    subBiomeId: "herbGrove",
    rewardSummary: "Healing & medicine cat favor",
  },
  moonstoneCave: {
    id: "moonstoneCave",
    name: "Moonstone Cave",
    description: "Pale crystals catch starlight in a hidden hollow.",
    journalFlavor: "StarClan's light pools in the stone.",
    icon: "☽",
    color: "#8ec8ff",
    markerLabel: "Cave",
    spawnWeight: 0.75,
    rewardType: "subBiome",
    subBiomeId: "moonstoneCave",
    rewardSummary: "StarClan boon & relic chance",
  },
  battlefield: {
    id: "battlefield",
    name: "Battlefield",
    description: "Rusty weapons and old banners mark a brutal ambush site.",
    journalFlavor: "The unwritten still linger here.",
    icon: "⚔",
    color: "#e45a4f",
    markerLabel: "Battle",
    spawnWeight: 0.85,
    rewardType: "subBiome",
    subBiomeId: "ancientBattlefield",
    rewardSummary: "Elite fight & spoils",
  },
  lostApprentice: {
    id: "lostApprentice",
    name: "Lost Apprentice",
    description: "A young warrior huddles behind fallen timber, eyes wide with fear.",
    journalFlavor: "A patrol gone wrong — but not beyond saving.",
    icon: "🐾",
    color: "#ffe09a",
    markerLabel: "Rescue",
    spawnWeight: 0.65,
    rewardType: "rescueHelper",
    rewardSummary: "Rescue a camp helper",
  },
  rogueCamp: {
    id: "rogueCamp",
    name: "Rogue Camp",
    description: "A rough encampment of loners trading stories and stolen goods.",
    journalFlavor: "Not all cats travel with a clan.",
    icon: "🔥",
    color: "#ff9a58",
    markerLabel: "Rogues",
    spawnWeight: 0.95,
    rewardType: "subBiome",
    subBiomeId: "rogueCamp",
    rewardSummary: "Rogue camp spoils",
  },
  treasureCache: {
    id: "treasureCache",
    name: "Treasure Cache",
    description: "A buried chest glints beneath upturned roots.",
    journalFlavor: "Fortune favors the wandering paw.",
    icon: "💎",
    color: "#ffe09a",
    markerLabel: "Cache",
    spawnWeight: 0.8,
    rewardType: "chestBundle",
    chestTier: "rare",
    magnetChance: 0.35,
    coins: 40,
    rewardSummary: "Rare chest spoils",
  },
};

export const POI_IDS = Object.keys(POI_DEFINITIONS);

export function getPOIDefinition(id) {
  return POI_DEFINITIONS[id] ?? null;
}

export function rollPOIDefinition(excludeIds = []) {
  const pool = POI_IDS.filter((id) => !excludeIds.includes(id)).map((id) => POI_DEFINITIONS[id]);

  if (pool.length === 0) {
    return null;
  }

  const total = pool.reduce((sum, entry) => sum + (entry.spawnWeight ?? 1), 0);
  let roll = Math.random() * total;

  for (const entry of pool) {
    roll -= entry.spawnWeight ?? 1;

    if (roll <= 0) {
      return entry;
    }
  }

  return pool[pool.length - 1];
}

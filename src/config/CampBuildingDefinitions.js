/**
 * Warrior's Den camp areas — add new buildings here only.
 * Each building maps to a hub tab in WarriorsDenSystem.
 */
export const CAMP_BUILDINGS = [
  {
    id: "overview",
    name: "Camp Fire",
    shortName: "Camp",
    icon: "🔥",
    tagline: "The clan gathers beneath the stars.",
    flavor: "Every patrol feeds the den. Rest, train, and carry your legend home.",
  },
  {
    id: "leadersDen",
    name: "Leader's Den",
    shortName: "Leader",
    icon: "👑",
    tagline: "Your legend spreads.",
    flavor: "Clan ranks, major unlocks, and the wisdom of senior warriors.",
  },
  {
    id: "medicineCatDen",
    name: "Medicine Cat Den",
    shortName: "Medicine",
    icon: "🌿",
    tagline: "The medicine cat prepares herbs.",
    flavor: "Permanent recovery, vitality, and survival training for every patrol.",
  },
  {
    id: "trainingHollow",
    name: "Training Hollow",
    shortName: "Training",
    icon: "⚔",
    tagline: "Train with the senior warriors.",
    flavor: "Sharpen claws, speed, and battle instincts between patrols.",
  },
  {
    id: "eldersTree",
    name: "Elder's Tree",
    shortName: "Elder",
    icon: "🌳",
    tagline: "StarClan watches over you.",
    flavor: "Quest board, lore, and the stories elders whisper at dusk.",
  },
  {
    id: "discoveryJournal",
    name: "Discovery Journal",
    shortName: "Journal",
    icon: "📜",
    tagline: "Secrets of the endless patrol.",
    flavor: "Rare landmarks found on patrol — and mysteries still waiting.",
  },
  {
    id: "relicShrine",
    name: "Relic Shrine",
    shortName: "Relics",
    icon: "✦",
    tagline: "Relics of fallen heroes.",
    flavor: "Discovered relics, evolutions, and legendary treasures.",
  },
  {
    id: "trophyHall",
    name: "Trophy Hall",
    shortName: "Trophies",
    icon: "🏆",
    tagline: "The clan grows stronger.",
    flavor: "Bosses felled, records broken, and deeds worth remembering.",
  },
  {
    id: "merchantStall",
    name: "Merchant Stall",
    shortName: "Merchant",
    icon: "🛒",
    tagline: "Rare goods from wandering traders.",
    flavor: "Spend ancient bones and spirit shards on special camp goods.",
  },
  {
    id: "clanMembers",
    name: "Clan Members",
    shortName: "Members",
    icon: "🐾",
    tagline: "Rescued cats who aid your patrols.",
    flavor: "Assign up to three camp helpers. Their loyalty grows with every rescue.",
  },
];

export const CAMP_TAB_IDS = CAMP_BUILDINGS.map((building) => building.id);

export function getCampBuilding(id) {
  return CAMP_BUILDINGS.find((building) => building.id === id) ?? CAMP_BUILDINGS[0];
}

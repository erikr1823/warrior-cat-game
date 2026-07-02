/**
 * Phase 1 run event registry.
 * Add new events here and create a matching module in runEvents/.
 */
export const RUN_EVENT_DEFINITIONS = {
  eliteInvasion: {
    id: "eliteInvasion",
    name: "Elite Invasion",
    title: "Elite Invasion!",
    subtitle: "Stronger elites surge toward you",
    duration: 28,
    cooldown: 90,
    weight: 1.1,
    minSurvivalTime: 60,
    minFloor: 1,
    major: true,
    category: "combat",
  },
  treasureGoblin: {
    id: "treasureGoblin",
    name: "Treasure Goblin",
    title: "Treasure Goblin Appeared!",
    subtitle: "Catch it before it escapes with the loot",
    duration: 45,
    cooldown: 100,
    weight: 0.95,
    minSurvivalTime: 60,
    minFloor: 1,
    major: true,
    category: "combat",
  },
  bloodMoon: {
    id: "bloodMoon",
    name: "Blood Moon",
    title: "Blood Moon Rising!",
    subtitle: "More foes, more fury, richer rewards",
    duration: 30,
    cooldown: 110,
    weight: 0.9,
    minSurvivalTime: 60,
    minFloor: 1,
    major: true,
    fixedDuration: true,
    category: "combat",
  },
  merchant: {
    id: "merchant",
    name: "Traveling Merchant",
    title: "Merchant Appeared!",
    subtitle: "Whiskers offers curios for coin",
    duration: 38,
    cooldown: 140,
    weight: 0.55,
    minSurvivalTime: 180,
    minFloor: 1,
    major: false,
    category: "peaceful",
  },
  shrine: {
    id: "shrine",
    name: "Ancient Shrine",
    title: "Ancient Shrine Found!",
    subtitle: "A blessing awaits — if you dare",
    duration: 50,
    cooldown: 125,
    weight: 0.6,
    minSurvivalTime: 120,
    minFloor: 1,
    major: false,
    category: "peaceful",
  },
};

export const RUN_EVENT_IDS = Object.keys(RUN_EVENT_DEFINITIONS);

export function getRunEventDefinition(id) {
  return RUN_EVENT_DEFINITIONS[id] ?? null;
}

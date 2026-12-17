/**
 * Hidden sub-biome instances — add a new entry here only.
 *
 * objectiveType:
 *   combatWaves | combatSingle | collectHerbs | peaceful
 *
 * rewards: handled by SubBiomeRewardSystem via rewardProfile id.
 */
import { getWorldDefinition } from "./WorldDefinitions.js";

export const SUB_BIOME_DEFINITIONS = {
  undercroft: {
    id:"undercroft",name:"The Undercroft",baseWorldId:"boneCrypt",
    objective:"Silence two undead waves. Clear in 15s for +4 coins.",
    objectiveComplete:"The crypt falls quiet",
    objectiveType:"combatWaves",timeLimit:38,
    combat:{waves:[{count:4,eliteBoost:1.08,delay:0},{count:5,eliteBoost:1.28,delay:1.3}],spawnRadius:307},
    transitionFill:"#0c151d",ambientOverlay:"#2addb51c",fogColor:"#09162945",
    tintColor:"#23595030",ambience:"starClan",rewardProfile:"undercroft",
    rewardSummary:"Leave through the portal to claim your reward"
  },
  moonstoneCave: {
    id: "moonstoneCave",
    name: "Moonstone Cave",
    objective: "Defeat the StarClan guardian",
    objectiveComplete: "Claim the moonstone blessing",
    baseWorldId: "moonlitForest",
    ambientOverlay: "rgba(120, 170, 255, 0.2)",
    fogColor: "rgba(12, 20, 48, 0.34)",
    transitionFill: "#0a1428",
    ambience: "starClan",
    tintColor: "rgba(140, 180, 255, 0.14)",
    objectiveType: "combatSingle",
    timeLimit: 75,
    combat: {
      eliteCount: 1,
      eliteBoost: 1.35,
      spawnRadius: 120,
    },
    rewardProfile: "moonstoneCave",
    rewardSummary: "StarClan boon & relic chance",
  },
  rogueCamp: {
    id: "rogueCamp",
    name: "Rogue Camp",
    objective: "Clear the rogue waves",
    objectiveComplete: "Loot the camp chest",
    baseWorldId: "cursedRuins",
    ambientOverlay: "rgba(255, 140, 72, 0.12)",
    fogColor: "rgba(32, 18, 12, 0.28)",
    transitionFill: "#281408",
    ambience: "embers",
    tintColor: "rgba(255, 120, 48, 0.1)",
    objectiveType: "combatWaves",
    timeLimit: 90,
    combat: {
      waves: [
        { count: 3, eliteBoost: 1.05, delay: 0 },
        { count: 4, eliteBoost: 1.12, delay: 2.5 },
      ],
      spawnRadius: 140,
    },
    rewardProfile: "rogueCamp",
    rewardSummary: "Rogue camp spoils",
  },
  herbGrove: {
    id: "herbGrove",
    name: "Herb Grove",
    objective: "Gather moonlit herbs",
    objectiveComplete: "The grove welcomes you home",
    baseWorldId: "summerForest",
    ambientOverlay: "rgba(100, 200, 120, 0.14)",
    fogColor: "rgba(18, 40, 24, 0.18)",
    transitionFill: "#142818",
    ambience: "pollen",
    tintColor: "rgba(90, 200, 120, 0.12)",
    objectiveType: "collectHerbs",
    timeLimit: 60,
    herbs: {
      total: 7,
      required: 5,
      spawnRadius: 200,
      healPerHerb: 0.06,
    },
    rescueMedicineCatId: "mistleaf",
    rescueChance: 0.42,
    rewardProfile: "herbGrove",
    rewardSummary: "Healing & medicine cat favor",
  },
  ancientBattlefield: {
    id: "ancientBattlefield",
    name: "Ancient Battlefield",
    objective: "Survive the elite ambush",
    objectiveComplete: "Claim the fallen warriors' tribute",
    baseWorldId: "graveyard",
    ambientOverlay: "rgba(200, 80, 64, 0.14)",
    fogColor: "rgba(28, 16, 16, 0.3)",
    transitionFill: "#1a1010",
    ambience: "graveAtmosphere",
    tintColor: "rgba(220, 90, 70, 0.12)",
    objectiveType: "combatWaves",
    timeLimit: 80,
    combat: {
      waves: [{ count: 4, eliteBoost: 1.2, delay: 0 }],
      spawnRadius: 150,
    },
    rewardProfile: "ancientBattlefield",
    rewardSummary: "Ancient Bones & battlefield spoils",
  },
};

export const SUB_BIOME_IDS = Object.keys(SUB_BIOME_DEFINITIONS);

export function getSubBiomeDefinition(id) {
  return SUB_BIOME_DEFINITIONS[id] ?? null;
}

export function buildSubBiomeWorld(definition) {
  const base = getWorldDefinition(definition.baseWorldId);

  return {
    ...base,
    id: `subBiome_${definition.id}`,
    name: definition.name,
    subtitle: definition.objective,
    ambientOverlayColor: definition.ambientOverlay ?? base.ambientOverlayColor,
    fogColor: definition.fogColor ?? base.fogColor,
    transitionFill: definition.transitionFill ?? base.transitionFill ?? "#141820",
    ambience: definition.ambience ?? base.ambience,
    subBiomeTint: definition.tintColor ?? null,
  };
}

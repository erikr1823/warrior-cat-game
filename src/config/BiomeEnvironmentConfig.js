/**
 * Per-biome environment tuning: decoration density, weighted prop pools, clusters, floor overlays.
 * Master density knob: GameConfig.world.decorationDensity
 *
 * propPool: weighted decoration types for chunk props (visual-only, non-colliding).
 * Add entries with { type, weight } — higher weight = more common.
 */
export const BIOME_ENVIRONMENTS = {
  summerForest: {
    decorationsPerChunk: [3, 6],
    densityMultiplier: 0.56,
    clusterChance: 0.1,
    clusters: ["forestUndergrowthCluster", "deadTreeCluster"],
    floorOverlays: ["leafScatter", "dirtPatch", "mossPatch", "stain"],
    overlayChance: 0.14,
    preferEdgePlacement: 0.5,
    propPool: [
      { type: "roots", weight: 1.2 },
      { type: "bush", weight: 1.1 },
      { type: "flowers", weight: 1 },
      { type: "mushroom", weight: 0.9 },
      { type: "fallenLog", weight: 0.85 },
      { type: "leafPile", weight: 0.8 },
      { type: "stump", weight: 0.7 },
    ],
  },
  moonlitForest: {
    decorationsPerChunk: [2, 5],
    densityMultiplier: 0.5,
    clusterChance: 0.11,
    clusters: ["deadTreeCluster", "moonlitRootCluster"],
    floorOverlays: ["leafScatter", "mossPatch", "fogPatch", "moonlitSpeckle"],
    overlayChance: 0.16,
    preferEdgePlacement: 0.72,
    propPool: [
      { type: "twistedRoots", weight: 1.2 },
      { type: "deadBranch", weight: 1 },
      { type: "bone", weight: 0.85 },
      { type: "fogMist", weight: 0.8 },
      { type: "glowingEyes", weight: 0.45 },
      { type: "darkTree", weight: 0.9 },
      { type: "blueMushroom", weight: 0.75 },
      { type: "fallenLeaves", weight: 0.7 },
      { type: "glowingPlant", weight: 0.6 },
    ],
  },
  graveyard: {
    decorationsPerChunk: [2, 5],
    densityMultiplier: 0.5,
    clusterChance: 0.12,
    clusters: ["graveCluster", "deadTreeCluster"],
    chapelChance: 0.015,
    floorOverlays: ["graveDirt", "fogPatch", "stain", "leafScatter"],
    overlayChance: 0.14,
    preferEdgePlacement: 0.72,
    propPool: [
      { type: "deadBranch", weight: 1.1 },
      { type: "bone", weight: 1 },
      { type: "fogMist", weight: 0.9 },
      { type: "twistedRoots", weight: 0.85 },
      { type: "glowingEyes", weight: 0.4 },
      { type: "tombstone", weight: 0.9 },
      { type: "deadTree", weight: 0.8 },
      { type: "skullPile", weight: 0.7 },
    ],
  },
  frostBarrow: {
    decorationsPerChunk: [2, 5],
    densityMultiplier: 0.5,
    clusterChance: 0.11,
    clusters: ["frozenRuinCluster", "iceCrystalCluster"],
    floorOverlays: ["snowPatch", "iceCrack", "frostStain", "paleGrassPatch"],
    overlayChance: 0.16,
    preferEdgePlacement: 0.68,
    propPool: [
      { type: "iceCrystal", weight: 1.1 },
      { type: "snowdrift", weight: 1 },
      { type: "frozenRock", weight: 0.95 },
      { type: "paleGrass", weight: 0.8 },
      { type: "snowMound", weight: 0.85 },
      { type: "snowPatch", weight: 0.6 },
      { type: "frozenBone", weight: 0.5 },
    ],
  },
  plagueVault: {
    decorationsPerChunk: [2, 5],
    densityMultiplier: 0.52,
    clusterChance: 0.12,
    clusters: ["swampCluster"],
    floorOverlays: ["puddle", "mudPatch", "mossPatch", "stain"],
    overlayChance: 0.15,
    preferEdgePlacement: 0.58,
    propPool: [
      { type: "reeds", weight: 1.2 },
      { type: "lilyPad", weight: 1 },
      { type: "mossClump", weight: 0.95 },
      { type: "fogMist", weight: 0.7 },
      { type: "bone", weight: 0.65 },
      { type: "deadBranch", weight: 0.6 },
    ],
  },
  cursedRuins: {
    decorationsPerChunk: [3, 6],
    densityMultiplier: 0.54,
    clusterChance: 0.12,
    clusters: ["emberCluster", "ruinWallCluster"],
    floorOverlays: ["lavaFissure", "emberGlow", "courtyardCrack", "stain"],
    overlayChance: 0.14,
    preferEdgePlacement: 0.58,
    propPool: [
      { type: "redCrystal", weight: 1 },
      { type: "ember", weight: 0.95 },
      { type: "burntTree", weight: 0.85 },
      { type: "ashPile", weight: 0.9 },
      { type: "lavaCrack", weight: 0.75 },
      { type: "brokenRune", weight: 0.7 },
      { type: "ruinWall", weight: 0.65 },
    ],
  },
  castleCourtyard: {
    decorationsPerChunk: [2, 4],
    densityMultiplier: 0.72,
    clusterChance: 0,
    clusters: [],
    floorOverlays: ["oldPath", "crackedTile", "courtyardCrack", "weedSpeckle"],
    overlayChance: 0.08,
    preferEdgePlacement: 0.62,
    propScale: 1,
    spawnClearRadius: 340,
    propPool: [
      { type: "weedTuft", weight: 1.4 },
      { type: "grassPatch", weight: 1.1 },
      { type: "bush", weight: 0.7 },
      { type: "barrelCrate", weight: 0.35 },
    ],
  },
  ancientCrypt: {
    decorationsPerChunk: [2, 5],
    densityMultiplier: 0.5,
    clusterChance: 0.1,
    clusters: ["graveCluster", "ruinsPathCluster"],
    floorOverlays: ["crackedTile", "stain", "fogPatch"],
    overlayChance: 0.12,
    preferEdgePlacement: 0.62,
    propPool: [
      { type: "crackedStone", weight: 1 },
      { type: "brokenStatue", weight: 0.85 },
      { type: "pathStone", weight: 0.8 },
      { type: "wallRubble", weight: 0.75 },
      { type: "coffin", weight: 0.7 },
      { type: "skullPile", weight: 0.65 },
      { type: "chain", weight: 0.55 },
    ],
  },
  royalArchive: {
    decorationsPerChunk: [2, 4],
    densityMultiplier: 0.46,
    clusterChance: 0.11,
    clusters: ["archiveShelfCluster", "ruinsPathCluster"],
    floorOverlays: ["oldPath", "crackedTile", "paperDebris", "warmStain"],
    overlayChance: 0.13,
    preferEdgePlacement: 0.75,
    propPool: [
      { type: "crackedStone", weight: 0.9 },
      { type: "pathStone", weight: 0.85 },
      { type: "brokenStatue", weight: 0.7 },
      { type: "scatteredBook", weight: 0.8 },
      { type: "scatteredPaper", weight: 0.75 },
      { type: "deskDebris", weight: 0.65 },
    ],
  },
  boneCrypt: {
    decorationsPerChunk: [2, 4],
    densityMultiplier: 0.48,
    clusterChance: 0.09,
    clusters: ["graveCluster"],
    floorOverlays: ["stain", "crackedTile", "fogPatch"],
    overlayChance: 0.11,
    preferEdgePlacement: 0.6,
    propPool: [
      { type: "skullPile", weight: 1 },
      { type: "bone", weight: 0.95 },
      { type: "crackedStone", weight: 0.8 },
      { type: "chain", weight: 0.7 },
      { type: "coffin", weight: 0.65 },
    ],
  },
  fallenParade: {
    decorationsPerChunk: [2, 5],
    densityMultiplier: 0.5,
    clusterChance: 0.1,
    clusters: ["deadTreeCluster", "swampCluster"],
    floorOverlays: ["mudPatch", "fogPatch", "stain"],
    overlayChance: 0.13,
    preferEdgePlacement: 0.55,
    propPool: [
      { type: "reeds", weight: 0.9 },
      { type: "mossClump", weight: 0.85 },
      { type: "deadTree", weight: 0.8 },
      { type: "fogMist", weight: 0.75 },
      { type: "cursedFlower", weight: 0.7 },
    ],
  },
};

export const DEFAULT_BIOME_ENVIRONMENT = {
  decorationsPerChunk: [2, 5],
  densityMultiplier: 0.5,
  clusterChance: 0.08,
  clusters: ["ruinWallCluster"],
  floorOverlays: ["stain", "dirtPatch"],
  overlayChance: 0.1,
  preferEdgePlacement: 0.5,
  propPool: null,
};

export function getBiomeEnvironment(worldId) {
  return BIOME_ENVIRONMENTS[worldId] ?? DEFAULT_BIOME_ENVIRONMENT;
}

export function rollBiomePropType(worldId, rand, fallbackTypes = []) {
  const env = getBiomeEnvironment(worldId);
  const pool = env.propPool;

  if (!pool?.length) {
    if (!fallbackTypes.length) {
      return "rock";
    }

    return fallbackTypes[Math.floor(rand() * fallbackTypes.length)];
  }

  const totalWeight = pool.reduce((sum, entry) => sum + (entry.weight ?? 1), 0);
  let roll = rand() * totalWeight;

  for (const entry of pool) {
    roll -= entry.weight ?? 1;

    if (roll <= 0) {
      return entry.type;
    }
  }

  return pool[pool.length - 1].type;
}

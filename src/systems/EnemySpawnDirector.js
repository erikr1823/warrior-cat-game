import { getWaveForTime } from "../config/WaveDefinitions.js";
import { getWorldForWave } from "../config/WorldDefinitions.js";
import { isLateGameTime } from "../config/LateGameBiomeDefinitions.js";
import { pickRotatingEnemyType } from "../config/EnemyRotationDefinitions.js";
import {
  pickBiomeThemedEnemyFromPair,
} from "../config/BiomeEnemyThemes.js";
import {
  BIOME_ROLE_WEIGHTS,
  ENEMY_ROLE_IDS,
  ENEMY_ROLES,
  getEnemyRoleDefinition,
} from "../config/EnemyRoleDefinitions.js";

/**
 * Picks enemy type + combat role based on floor/biome progression.
 * Early floors stay simple; advanced roles unlock one floor at a time.
 */
export function pickEnemySpawn(survivalTime) {
  const wave = getWaveForTime(survivalTime);
  const world = getWorldForWave(wave);
  const floor = wave.id;
  const type = pickEnemyType(survivalTime, world.id);
  const role = pickEnemyRole(floor, world.id, survivalTime);

  return { type, role, floor, worldId: world.id };
}

function pickEnemyType(survivalTime, worldId) {
  if (isLateGameTime(survivalTime)) {
    return pickBiomeThemedEnemyFromPair(worldId, survivalTime);
  }

  return pickRotatingEnemyType(survivalTime);
}

export function pickEnemyRole(floor, worldId, survivalTime = 0) {
  const unlocked = ENEMY_ROLE_IDS.filter((roleId) => floor >= ENEMY_ROLES[roleId].minFloor);

  if (unlocked.length === 0) {
    return "chaser";
  }

  const biomeWeights = BIOME_ROLE_WEIGHTS[worldId] ?? {};
  const entries = unlocked.map((roleId) => {
    const definition = getEnemyRoleDefinition(roleId);
    let weight = definition.baseWeight * (biomeWeights[roleId] ?? 1);

    if (floor <= 2) {
      weight = roleId === "chaser" ? weight * 3.2 : weight * 0.35;
    } else if (floor <= 4) {
      weight = roleId === "chaser" ? weight * 1.8 : weight * 0.75;
    }

    if (survivalTime < 45 && roleId !== "chaser") {
      weight *= 0.25;
    }

    return { roleId, weight: Math.max(0.01, weight) };
  });

  const totalWeight = entries.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = Math.random() * totalWeight;

  for (const entry of entries) {
    roll -= entry.weight;

    if (roll <= 0) {
      return entry.roleId;
    }
  }

  return entries[entries.length - 1].roleId;
}

export function getUnlockedRolesForFloor(floor) {
  return ENEMY_ROLE_IDS.filter((roleId) => floor >= ENEMY_ROLES[roleId].minFloor);
}

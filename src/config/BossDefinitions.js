/**
 * Per-boss configuration: which attacks are available in each phase.
 * Add a new boss entry here and assign attack ids from BossAttackPatterns.js.
 */
export const BOSS_DEFINITIONS = {
  skeletonCaptain: {
    id: "skeletonCaptain",
    phaseAttacks: {
      1: ["dashCharge", "groundSlam", "projectileBurst"],
      2: ["dashCharge", "groundSlam", "projectileBurst", "coneAttack", "summonMinions"],
      3: [
        "dashCharge",
        "groundSlam",
        "projectileBurst",
        "coneAttack",
        "ringAttack",
        "hazardZone",
        "summonMinions",
      ],
    },
  },
};

export function getBossDefinition(bossType) {
  return BOSS_DEFINITIONS[bossType] ?? BOSS_DEFINITIONS.skeletonCaptain;
}

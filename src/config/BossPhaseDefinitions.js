/** Boss phase thresholds and per-phase combat modifiers. */
export const BOSS_PHASE_THRESHOLDS = [
  { phase: 1, minHpPercent: 0.7, label: "Phase I", subtitle: "The hunt begins" },
  { phase: 2, minHpPercent: 0.35, label: "Phase II", subtitle: "Growing fury" },
  { phase: 3, minHpPercent: 0, label: "ENRAGED", subtitle: "Final stand" },
];

export const BOSS_PHASE_MODIFIERS = {
  1: {
    chaseInterval: 3.5,
    speedMultiplier: 1,
    attackSpeedMultiplier: 1,
    minionSummonCooldown: 0,
  },
  2: {
    chaseInterval: 2.8,
    speedMultiplier: 1.15,
    attackSpeedMultiplier: 1.2,
    minionSummonCooldown: 14,
  },
  3: {
    chaseInterval: 2,
    speedMultiplier: 1.35,
    attackSpeedMultiplier: 1.45,
    minionSummonCooldown: 9,
  },
};

export function getBossPhaseFromRatio(healthRatio) {
  const ratio = Math.max(0, Math.min(1, healthRatio));

  for (const entry of BOSS_PHASE_THRESHOLDS) {
    if (ratio > entry.minHpPercent) {
      return entry.phase;
    }
  }

  return 3;
}

export function getBossPhaseDefinition(phase) {
  return BOSS_PHASE_THRESHOLDS.find((entry) => entry.phase === phase) ?? BOSS_PHASE_THRESHOLDS[0];
}

export function getBossPhaseModifiers(phase) {
  return BOSS_PHASE_MODIFIERS[phase] ?? BOSS_PHASE_MODIFIERS[1];
}

/** Marker positions on the boss HP bar (0–1 from left). */
export const BOSS_PHASE_MARKERS = [0.7, 0.35];

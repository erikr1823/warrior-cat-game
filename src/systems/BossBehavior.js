import { GameConfig } from "../config/GameConfig.js";
import { getBossDefinition } from "../config/BossDefinitions.js";
import {
  enterRecovery,
  pickBossAttack,
  startBossAttack,
  stop,
  updateBossAttack,
} from "../config/BossAttackPatterns.js";
import {
  getBossPhaseContext,
  initBossPhase,
  updateBossPhase,
} from "./BossPhaseSystem.js";

/**
 * Returns a controller function (stored on a boss Enemy as `enemy.controller`)
 * that drives phased, telegraphed attack patterns from BossAttackPatterns.js.
 */
export function createBossController(bossType = GameConfig.bosses?.activeType ?? "skeletonCaptain") {
  const definition = getBossDefinition(bossType);
  const state = {
    mode: "chase",
    timer: 3.5,
    attackId: null,
    dir: { x: 0, y: 1 },
    target: { x: 0, y: 0 },
    slamPlaced: false,
    fired: false,
    placed: false,
  };

  return function update(boss, deltaTime, player, game) {
    if (!boss.bossPhase) {
      initBossPhase(boss);
    }

    updateBossPhase(boss, game);
    state.timer -= deltaTime;

    const phaseMods = getBossPhaseContext(boss);

    if (boss.bossPhaseSummonCooldown > 0) {
      boss.bossPhaseSummonCooldown = Math.max(0, boss.bossPhaseSummonCooldown - deltaTime);
    }

    if (state.mode === "chase") {
      if (state.timer <= 0) {
        beginPhaseAttack(boss, player, game, state, definition, phaseMods);
      }

      return false;
    }

    const handled = updateBossAttack(boss, deltaTime, player, game, state, phaseMods);

    if (handled) {
      return true;
    }

    if (state.mode === "recover") {
      stop(boss);

      if (state.timer <= 0) {
        state.mode = "chase";
        state.timer = phaseMods.chaseInterval / (phaseMods.attackSpeedMultiplier ?? 1);
      }

      return true;
    }

    return false;
  };
}

function beginPhaseAttack(boss, player, game, state, definition, phaseMods) {
  let attackPool = [...(definition.phaseAttacks?.[phaseMods.phase] ?? [])];

  if (
    phaseMods.phase >= 2
    && boss.bossPhaseSummonCooldown <= 0
    && attackPool.includes("summonMinions")
    && Math.random() < (phaseMods.phase >= 3 ? 0.45 : 0.3)
  ) {
    state.attackId = "summonMinions";
    boss.bossPhaseSummonCooldown = phaseMods.minionSummonCooldown ?? 12;
    startBossAttack(state.attackId, boss, player, game, state, phaseMods);
    return;
  }

  attackPool = attackPool.filter((id) => id !== "summonMinions");
  state.attackId = pickBossAttack(attackPool);
  startBossAttack(state.attackId, boss, player, game, state, phaseMods);
}

export { initBossPhase };

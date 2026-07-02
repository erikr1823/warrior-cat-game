import { GameConfig } from "../config/GameConfig.js";
import {
  getBossPhaseDefinition,
  getBossPhaseFromRatio,
  getBossPhaseModifiers,
} from "../config/BossPhaseDefinitions.js";

export function initBossPhase(boss) {
  boss.bossPhase = 1;
  boss.bossPhaseSummonCooldown = 0;
}

export function updateBossPhase(boss, game) {
  if (!boss.isBoss || boss.isDead) {
    return;
  }

  const ratio = boss.health / boss.maxHealth;
  const currentPhase = boss.bossPhase ?? 1;
  const nextPhase = getBossPhaseFromRatio(ratio);

  if (nextPhase > currentPhase) {
    boss.bossPhase = nextPhase;
    onBossPhaseChange(boss, game, nextPhase);
  }
}

export function getBossPhaseContext(boss) {
  const phase = boss.bossPhase ?? 1;
  const modifiers = getBossPhaseModifiers(phase);

  return {
    phase,
    ...modifiers,
  };
}

function onBossPhaseChange(boss, game, phase) {
  const phaseDef = getBossPhaseDefinition(phase);
  const modifiers = getBossPhaseModifiers(phase);
  boss.bossPhaseSummonCooldown = modifiers.minionSummonCooldown ?? 0;
  boss.hitFlashTime = GameConfig.enemies.hitFlashTime * 2;
  boss.attackAnticipation = 0.85;

  game.feedback?.onBossPhaseChange(boss, phase, phaseDef);
  game.spawner?.getBossDirector?.()?.onBossPhaseChange?.(phaseDef);
}

import { applyEnemyModifier } from "../../config/EnemyModifiers.js";
import {
  boostEliteStats,
  pickAllowedModifier,
  spawnEventEnemy,
} from "./shared.js";

export const EliteInvasionEvent = {
  canStart(_ctx) {
    return true;
  },

  start(ctx) {
    ctx.state.spawnsRemaining = Math.floor(3 + ctx.intensity * 1.6);
    ctx.state.spawnTimer = 0.35;
  },

  update(ctx, deltaTime) {
    ctx.state.spawnTimer -= deltaTime;

    if (ctx.state.spawnTimer > 0 || ctx.state.spawnsRemaining <= 0) {
      return;
    }

    const enemy = spawnEventEnemy(ctx);
    const modifierId = pickAllowedModifier(ctx.game.survivalTime);

    if (modifierId) {
      applyEnemyModifier(enemy, modifierId);
    }

    boostEliteStats(enemy, ctx.intensity);
    ctx.state.spawnsRemaining -= 1;
    ctx.state.spawnTimer = Math.max(0.32, 0.95 - ctx.intensity * 0.06);
  },

  end(ctx) {
    ctx.game.chestDropSystem.dropEventComplete(ctx.game, "eliteInvasion");
  },
};

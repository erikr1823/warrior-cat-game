import { spawnTreasureGoblin } from "./shared.js";

export const TreasureGoblinEvent = {
  canStart(ctx) {
    return !ctx.game.enemies.some((enemy) => enemy.isTreasureGoblin && !enemy.isDead);
  },

  start(ctx) {
    ctx.state.lifetime = 0;
    ctx.state.goblin = spawnTreasureGoblin(ctx);
    ctx.instance.timeRemaining = 999;
  },

  update(ctx, deltaTime) {
    ctx.state.lifetime = (ctx.state.lifetime ?? 0) + deltaTime;
    const goblin = ctx.state.goblin;

    if (!goblin || goblin.isDead) {
      ctx.director.endEventInstance(ctx.instanceId, ctx.game);
      return;
    }

    if (ctx.state.lifetime >= 45) {
      goblin.isDead = true;
      goblin.deathLinger = 0.2;
      ctx.director.endEventInstance(ctx.instanceId, ctx.game);
    }
  },

  end(ctx) {
    ctx.state.goblin = null;
  },
};

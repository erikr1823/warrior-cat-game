export const BloodMoonEvent = {
  canStart(_ctx) {
    return true;
  },

  start(ctx) {
    ctx.state.particleTimer = 0.45;
    ctx.director.setVisualOverlay({
      type: "bloodMoon",
      color: "rgba(120, 24, 32, 0.24)",
      alpha: 0.2 + ctx.intensity * 0.04,
    });
  },

  update(ctx, deltaTime) {
    ctx.state.particleTimer = (ctx.state.particleTimer ?? 0) - deltaTime;

    if (ctx.state.particleTimer > 0) {
      return;
    }

    ctx.state.particleTimer = 0.55;
    const player = ctx.game.player;
    ctx.game.feedback.spawnBurst?.(
      player.position.x + (Math.random() - 0.5) * 120,
      player.position.y + (Math.random() - 0.5) * 120,
      "#ff5c5c",
      4,
    );
  },

  end(ctx) {
    ctx.director.clearVisualOverlay("bloodMoon");
    ctx.game.questSystem?.onBloodMoonSurvived();
    ctx.game.chestDropSystem.dropEventComplete(ctx.game, "bloodMoon");
  },
};

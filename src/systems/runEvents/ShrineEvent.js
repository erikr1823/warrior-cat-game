import { rollShrineBlessings } from "../../config/ShrineBlessingDefinitions.js";
import {
  canStartPeacefulEvent,
  spawnPeacefulMarker,
  updatePeacefulMarkers,
} from "./peacefulEvents.js";

export const ShrineEvent = {
  canStart(ctx) {
    return canStartPeacefulEvent(ctx);
  },

  start(ctx) {
    ctx.state.marker = spawnPeacefulMarker(ctx, "shrine", {
      radius: 58,
      sparkColor: "#b06cff",
      label: "Shrine",
    });
  },

  update(ctx, deltaTime) {
    updatePeacefulMarkers(ctx, deltaTime, (eventCtx) => {
      eventCtx.game.shrineBlessings = rollShrineBlessings(3, eventCtx.game.survivalTime ?? 0);
      eventCtx.game.shrineEventInstanceId = eventCtx.instanceId;
      eventCtx.game.state = "shrineChoice";
      eventCtx.game.questSystem?.onShrineDiscovered();
      eventCtx.game.feedback.spawnBurst?.(
        eventCtx.state.marker?.x ?? eventCtx.game.player.position.x,
        eventCtx.state.marker?.y ?? eventCtx.game.player.position.y,
        "#b06cff",
        14,
      );
    });
  },

  end(ctx) {
    if (ctx.game.state === "shrineChoice" && ctx.game.shrineEventInstanceId === ctx.instanceId) {
      ctx.game.state = "playing";
      ctx.game.shrineBlessings = null;
      ctx.game.shrineEventInstanceId = null;
    }
  },
};

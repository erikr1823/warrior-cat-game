import { buildRescueEventView, rollRescueEvent } from "../../config/RescueEventDefinitions.js";
import {
  canStartPeacefulEvent,
  spawnPeacefulMarker,
  updatePeacefulMarkers,
} from "./peacefulEvents.js";

export const RescueEvent = {
  canStart(ctx) {
    if (!canStartPeacefulEvent(ctx)) {
      return false;
    }

    const unlocked = ctx.game.saveData?.rescuedCats?.unlocked ?? [];
    return rollRescueEvent(unlocked) !== null;
  },

  start(ctx) {
    const unlocked = ctx.game.saveData?.rescuedCats?.unlocked ?? [];
    const eventView = rollRescueEvent(unlocked);

    if (!eventView) {
      return;
    }

    ctx.state.rescueEventId = eventView.id;
    ctx.state.marker = spawnPeacefulMarker(ctx, "rescue", {
      radius: 58,
      sparkColor: eventView.clanColor ?? "#ffe09a",
      label: eventView.markerLabel ?? "Rescue",
      clanColor: eventView.clanColor,
    });
  },

  update(ctx, deltaTime) {
    updatePeacefulMarkers(ctx, deltaTime, (eventCtx) => {
      const eventView = buildRescueEventView(eventCtx.state.rescueEventId);

      if (!eventView) {
        return;
      }

      eventCtx.game.rescueEvent = {
        event: eventView,
        instanceId: eventCtx.instanceId,
        dialogueTime: 0,
      };
      eventCtx.game.rescueEventInstanceId = eventCtx.instanceId;
      eventCtx.game.state = "rescueChoice";
      eventCtx.game.feedback.spawnBurst?.(
        eventCtx.state.marker?.x ?? eventCtx.game.player.position.x,
        eventCtx.state.marker?.y ?? eventCtx.game.player.position.y,
        eventView.clanColor ?? "#ffe09a",
        14,
      );
      eventCtx.game.feedback.audio?.play?.("chestOpen");
    });
  },

  end(ctx) {
    if (ctx.game.state === "rescueChoice" && ctx.game.rescueEventInstanceId === ctx.instanceId) {
      ctx.game.state = "playing";
      ctx.game.rescueEvent = null;
      ctx.game.rescueEventInstanceId = null;
    }
  },
};

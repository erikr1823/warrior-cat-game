import { GameConfig } from "../../config/GameConfig.js";
import { rollClanEncounter } from "../../config/ClanEncounterDefinitions.js";
import { getClanDefinition } from "../../config/ClanDefinitions.js";
import {
  canStartClanEncounter,
  spawnPeacefulMarker,
  updatePeacefulMarkers,
} from "./peacefulEvents.js";

export const ClanEncounterEvent = {
  canStart(ctx) {
    return canStartClanEncounter(ctx.director, ctx.game);
  },

  start(ctx) {
    const clanPreview = ["thunderClan", "riverClan", "windClan", "shadowClan"][
      Math.floor(Math.random() * 4)
    ];
    const clan = getClanDefinition(clanPreview);

    ctx.state.marker = spawnPeacefulMarker(ctx, "clanEncounter", {
      radius: 58,
      sparkColor: clan?.color ?? "#ffe09a",
      label: "Patrol",
      clanColor: clan?.color,
    });
  },

  update(ctx, deltaTime) {
    updatePeacefulMarkers(ctx, deltaTime, (eventCtx) => {
      const encounter = rollClanEncounter(eventCtx.game);

      if (!encounter) {
        return;
      }

      eventCtx.game.clanEncounter = {
        encounter,
        instanceId: eventCtx.instanceId,
        dialogueTime: 0,
        outcome: null,
      };
      eventCtx.game.clanEncounterEventInstanceId = eventCtx.instanceId;
      eventCtx.game.state = "clanEncounter";
      eventCtx.game.feedback.spawnBurst?.(
        eventCtx.state.marker?.x ?? eventCtx.game.player.position.x,
        eventCtx.state.marker?.y ?? eventCtx.game.player.position.y,
        encounter.clanColor ?? "#ffe09a",
        14,
      );
      eventCtx.game.feedback.audio?.play?.("chestOpen");
    });
  },

  end(ctx) {
    if (
      ctx.game.state === "clanEncounter"
      && ctx.game.clanEncounterEventInstanceId === ctx.instanceId
    ) {
      ctx.game.state = "playing";
      ctx.game.clanEncounter = null;
      ctx.game.clanEncounterEventInstanceId = null;
    }
  },
};

import { randomBetween } from "../../core/MathUtils.js";
import { rollMerchantOffers } from "../../config/MerchantOfferDefinitions.js";
import {
  canStartPeacefulEvent,
  spawnPeacefulMarker,
  updatePeacefulMarkers,
} from "./peacefulEvents.js";

export const MerchantEvent = {
  canStart(ctx) {
    return canStartPeacefulEvent(ctx);
  },

  start(ctx) {
    const duration = randomBetween(30, 45);
    ctx.instance.timeRemaining = duration;
    ctx.state.merchantName = "Whiskers the Wandering Merchant";
    ctx.state.marker = spawnPeacefulMarker(ctx, "merchant", {
      sparkColor: "#ffe09a",
      label: "Shop",
    });
  },

  update(ctx, deltaTime) {
    updatePeacefulMarkers(ctx, deltaTime, (eventCtx) => {
      eventCtx.game.merchantOffers = rollMerchantOffers(eventCtx.game, 3);
      eventCtx.game.merchantEventInstanceId = eventCtx.instanceId;
      eventCtx.game.state = "merchantShop";
      eventCtx.game.questSystem?.onMerchantDiscovered();
      eventCtx.game.feedback.onChestOpen?.();
    });
  },

  end(ctx) {
    if (ctx.game.state === "merchantShop" && ctx.game.merchantEventInstanceId === ctx.instanceId) {
      ctx.game.state = "playing";
      ctx.game.merchantOffers = null;
      ctx.game.merchantEventInstanceId = null;
    }
  },
};

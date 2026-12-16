import { GameConfig } from "../config/GameConfig.js";
import { getPickupSprite } from "../assets/SpriteCache.js";
import { getChestTier } from "../config/ChestDefinitions.js";
import { movePickupTowardPlayer } from "../systems/pickups/PickupMagnet.js";

export class Chest {
  constructor(x, y, tier = "common") {
    const config = GameConfig.chests;
    const tierDef = getChestTier(tier);
    const feel = GameConfig.feel ?? {};

    this.position = { x, y };
    this.baseY = y;
    this.tier = tier;
    this.tierDef = tierDef;
    this.radius = config.pickupRadius;
    this.renderSize = config.renderSize * (tierDef.animationScale ?? 1);
    this.isDead = false;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.glowPhase = Math.random() * Math.PI * 2;
    this.spriteSourceSize = GameConfig.sprites.sourceSize;
    this.animTime = Math.random() * 2;
    this.bounceTime = feel.chestBounceDuration ?? 0.5;
    this.bounceDuration = this.bounceTime;
    this.bounceHeight = feel.chestBounceHeight ?? 18;
    this.sparkleTimer = 0.2;
  }

  getCurrentSprite() {
    const frameIndex = Math.floor(this.animTime * 3) % 2;
    return getPickupSprite("chest", null, frameIndex);
  }

  getGlowPulse() {
    const base = this.tierDef.glowIntensity ?? 1;
    return base * (0.65 + Math.sin(this.glowPhase) * 0.35);
  }

  update(deltaTime, player = null, game = null) {
    this.bobPhase += deltaTime * GameConfig.chests.bobSpeed;
    this.animTime += deltaTime;
    this.glowPhase += deltaTime * 3.6;

    if (this.bounceTime > 0) {
      this.bounceTime = Math.max(0, this.bounceTime - deltaTime);
      const progress = 1 - this.bounceTime / this.bounceDuration;
      const bounce = Math.sin(progress * Math.PI) * this.bounceHeight * (1 - progress * 0.3);
      this.position.y = this.baseY - bounce;
    }

    this.sparkleTimer -= deltaTime;

    if (game && player && this.sparkleTimer <= 0 && Math.abs(this.position.x-player.position.x)<1230 &&
      Math.abs(this.position.y-player.position.y)<740) {
      this.sparkleTimer = 0.32 / (this.tierDef.glowIntensity ?? 1);
      game.feedback.emitChestSparkle?.(
        this.position.x,
        this.position.y,
        this.tierDef.color ?? "#ffe09a",
      );
    }

    if (player && game?.magnetSystem?.burstChest===this && game.magnetSystem.isBurstActive()) {
      movePickupTowardPlayer(this, deltaTime, player, game, {
        baseSpeed: GameConfig.magnet.burst.chestPullSpeed ?? 540,
      });
      this.baseY = this.position.y;
    }
  }
}

import { GameConfig } from "../config/GameConfig.js";
import { getPickupDistance } from "../systems/pickups/PickupMagnet.js";

export class MagnetPickup {
  constructor(x, y) {
    const config = GameConfig.magnet.pickup;

    this.position = { x, y };
    this.baseY = y;
    this.radius = config.radius;
    this.isDead = false;
    this.floatPhase = Math.random() * Math.PI * 2;
    this.rotation = Math.random() * Math.PI * 2;
    this.glowPhase = Math.random() * Math.PI * 2;
    this.sparkleTimer = 0;
  }

  update(deltaTime, player, game) {
    const config = GameConfig.magnet.pickup;

    this.floatPhase += deltaTime * config.floatSpeed;
    this.rotation += deltaTime * config.rotationSpeed;
    this.glowPhase += deltaTime * config.glowSpeed;
    this.position.y = this.baseY + Math.sin(this.floatPhase) * config.floatHeight;

    this.sparkleTimer -= deltaTime;

    if (this.sparkleTimer <= 0) {
      this.sparkleTimer = config.sparkleInterval;
      game.feedback.emitMagnetSparkle(this.position.x, this.position.y);
    }

    const distance = getPickupDistance(this.position, player.position);

    if (distance <= player.pickupRadius + config.collectionPadding) {
      game.magnetSystem.collectMagnetPickup(this, game);
    }
  }

  getGlowPulse() {
    return 0.55 + Math.sin(this.glowPhase) * 0.45;
  }
}

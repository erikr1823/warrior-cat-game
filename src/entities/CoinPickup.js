import { GameConfig } from "../config/GameConfig.js";
import { movePickupTowardPlayer } from "../systems/pickups/PickupMagnet.js";

export class CoinPickup {
  constructor(x, y, amount = 1) {
    this.position = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.amount = amount;
    this.radius = GameConfig.coins.pickupRadius;
    this.isDead = false;
    this.isMagnetized = false;
    this.bobPhase = Math.random() * Math.PI * 2;
  }

  update(deltaTime, player, game) {
    this.bobPhase += deltaTime * 4.2;
    const distance = movePickupTowardPlayer(this, deltaTime, player, game, {
      baseSpeed: GameConfig.coins.magnetSpeed,
    });

    if (distance <= player.pickupRadius) {
      game.coins += this.amount;
      game.feedback.onCoinCollect(this.position.x, this.position.y, this.amount);
      game.magnetSystem?.onResourceCollected(game, "coin", this.amount);
      this.isDead = true;
    }
  }
}

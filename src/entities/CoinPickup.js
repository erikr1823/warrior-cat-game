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

  static compact(coins) {
    const piles = new Map();
    for (const coin of coins) {
      if (coin.isDead || coin.isMagnetized) continue;
      const key = Math.floor(coin.position.x / 112) + "," + Math.floor(coin.position.y / 112);
      const pile = piles.get(key);
      if (!pile) piles.set(key, coin);
      else {
        pile.amount += coin.amount;
        coin.isDead = true;
      }
    }
  }

  update(deltaTime, player, game) {
    if (this.isDead) return;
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

import { GameConfig } from "../config/GameConfig.js";
import { movePickupTowardPlayer } from "../systems/pickups/PickupMagnet.js";

export class XPGem {
  constructor(x, y, tier = "small") {
    const config = GameConfig.xpGems[tier] ?? GameConfig.xpGems.small;
    const feel = GameConfig.feel ?? {};

    this.position = { x, y };
    this.baseY = y;
    this.velocity = { x: 0, y: 0 };
    this.radius = config.radius;
    this.value = config.value;
    this.tier = tier;
    this.color = config.color;
    this.isDead = false;
    this.isMagnetized = false;
    this.animTime = Math.random() * 2;
    this.glowPhase = Math.random() * Math.PI * 2;
    this.bounceTime = feel.xpBounceDuration ?? 0.42;
    this.bounceDuration = this.bounceTime;
    this.bounceHeight = feel.xpBounceHeight ?? 16;
  }

  // Stack only settled drops. The first gem anchors the pile, so it cannot
  // drift across the map. Keep each value for per-drop XP rounding.
  static compact(gems) {
    const occupied = new Map();
    const cell = 112;
    for (const gem of gems) {
      if (gem.isDead || gem.isMagnetized || gem.bounceTime > 0) continue;
      const key = Math.floor(gem.position.y / cell) * 65536 + Math.floor(gem.position.x / cell);
      const pile = occupied.get(key);
      if (!pile) {
        occupied.set(key, gem);
        continue;
      }
      pile.extraValues ??= [];
      pile.extraValues.push(gem.value);
      if (gem.extraValues) for (const value of gem.extraValues) pile.extraValues.push(value);
      if (gem.radius > pile.radius) {
        pile.tier = gem.tier;
        pile.radius = gem.radius;
        pile.color = gem.color;
      }
      gem.isDead = true;
    }
  }

  update(deltaTime, player, game) {
    if (this.isDead) return;
    this.animTime += deltaTime * 5;
    this.glowPhase += deltaTime * 4;

    if (this.bounceTime > 0) {
      this.bounceTime = Math.max(0, this.bounceTime - deltaTime);
      const progress = 1 - this.bounceTime / this.bounceDuration;
      const bounce = Math.sin(progress * Math.PI) * this.bounceHeight * (1 - progress * 0.35);
      this.position.y = this.baseY - bounce;
    }

    const distance = movePickupTowardPlayer(this, deltaTime, player, game, {
      baseSpeed: GameConfig.xpGems.magnetSpeed,
      accelerateNearPlayer: true,
    });

    if (distance <= player.pickupRadius) {
      player.addXP(this.value, game);
      if (this.extraValues) {
        for (const value of this.extraValues) player.addXP(value, game);
      }
      game.feedback.onXPCollect(this.position.x, this.position.y, this.tier);
      game.synergySystem?.onXPCollected();
      this.isDead = true;
    }
  }

  getGlowPulse() {
    return 0.65 + Math.sin(this.glowPhase) * 0.35;
  }
}

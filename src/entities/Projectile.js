import { GameConfig } from "../config/GameConfig.js";

export class Projectile {
  constructor(x, y, direction, overrides = {}) {
    this.position = { x: 0, y: 0 };
    this.velocity = { x: 0, y: 0 };
    this.direction = { x: 0, y: 1 };
    this.hitEnemies = new Set();
    this.trailX = new Float32Array(6);
    this.trailY = new Float32Array(6);
    this.trailIndex = 0;
    this.trailCount = 0;
    this.reset(x, y, direction, overrides);
  }

  reset(x, y, direction, overrides = {}) {
    const speed = overrides.speed ?? 860;

    this.position.x = x;
    this.position.y = y;
    this.velocity.x = direction.x * speed;
    this.velocity.y = direction.y * speed;
    this.direction = direction;
    this.speed = speed;
    this.damage = overrides.damage ?? 18;
    this.collisionRadius = overrides.radius ?? 12;
    this.radius = this.collisionRadius;
    this.renderRadius = overrides.radius ?? 12;
    this.maxDistance = overrides.maxDistance ?? 1300;
    this.pierce = overrides.pierce ?? 0;
    this.distanceTraveled = 0;
    this.isDead = false;
    this.alive = true;
    this.visualStyle = overrides.visualStyle ?? "arcane";
    this.spawnAnim = GameConfig.feel?.projectileSpawnDuration ?? 0.1;
    this.fadeOut = 0;
    this.trailIndex = 0;
    this.trailCount = 0;
    this.hitEnemies.clear();
  }

  recordTrail() {
    const index = this.trailIndex % this.trailX.length;
    this.trailX[index] = this.position.x;
    this.trailY[index] = this.position.y;
    this.trailIndex += 1;
    this.trailCount = Math.min(this.trailCount + 1, this.trailX.length);
  }

  beginExpire() {
    if (!this.alive) {
      return;
    }

    this.alive = false;
    this.fadeOut = GameConfig.feel?.projectileFadeDuration ?? 0.16;
    this.velocity.x *= 0.15;
    this.velocity.y *= 0.15;
  }

  update(deltaTime) {
    if (!this.alive) {
      this.fadeOut -= deltaTime;

      if (this.fadeOut <= 0) {
        this.isDead = true;
      }

      return;
    }

    this.recordTrail();
    this.spawnAnim = Math.max(0, this.spawnAnim - deltaTime);

    const distance = this.speed * deltaTime;
    this.position.x += this.velocity.x * deltaTime;
    this.position.y += this.velocity.y * deltaTime;
    this.distanceTraveled += distance;

    if (this.distanceTraveled >= this.maxDistance) {
      this.beginExpire();
    }
  }

  getRenderAlpha() {
    if (this.alive) {
      return 1;
    }

    const duration = GameConfig.feel?.projectileFadeDuration ?? 0.16;
    return Math.max(0, this.fadeOut / duration);
  }

  getRenderScale() {
    const spawn = GameConfig.feel?.projectileSpawnDuration ?? 0.1;
    const spawnProgress = spawn > 0 ? 1 - this.spawnAnim / spawn : 1;
    const spawnScale = 0.55 + Math.min(1, spawnProgress) * 0.45;
    const fadeScale = this.alive ? 1 : 0.6 + this.getRenderAlpha() * 0.4;
    return spawnScale * fadeScale;
  }
}

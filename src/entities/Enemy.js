import { directionBetween } from "../core/MathUtils.js";
import { wrappedDirectionBetween } from "../core/WorldWrap.js";
import { GameConfig } from "../config/GameConfig.js";
import { getEnemyVisualSet, getEnemyRenderSize } from "../assets/EnemyVisuals.js";
import { updateEnemyModifier } from "../config/EnemyModifiers.js";
import { getEnemyConfig } from "../config/EnemyDefinitions.js";

const FACING_ANGLES = {
  right: 0,
  down: Math.PI / 2,
  left: Math.PI,
  up: -Math.PI / 2,
};

export class Enemy {
  constructor(x, y, type = "slime", modifiers = {}) {
    const config = getEnemyConfig(type);
    const healthMultiplier = modifiers.healthMultiplier ?? 1;
    const speedMultiplier = modifiers.speedMultiplier ?? 1;
    const enemyPack = modifiers.enemyPack ?? "ink";
    const visualType = config.visualType ?? type;

    this.type = type;
    this.enemyPack = enemyPack;
    this.worldId = modifiers.worldId ?? "unwritten";
    this.name = config.name;
    this.position = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.maxHealth = Math.round(config.maxHealth * healthMultiplier);
    this.health = this.maxHealth;
    this.speed = config.speed * speedMultiplier;
    this.damage = config.damage;
    this.renderSize = config.renderSize ?? getEnemyRenderSize(visualType, enemyPack);
    this.collisionRadius = config.collisionRadius;
    this.radius = this.collisionRadius;
    this.animTime = Math.random() * 2;
    this.isMoving = false;
    this.isDead = false;
    this.deathLinger = 0;
    this.spawnTime = GameConfig.feel?.enemySpawnDuration ?? 0.38;
    this.hitFlashTime = 0;
    this.knockbackVelocity = { x: 0, y: 0 };
    this.isElite = type === "elite";
    this.isBoss = Boolean(modifiers.isBoss ?? config.isBoss);
    this.bossIndex = modifiers.bossIndex ?? 1;
    this.visualType = visualType;
    this.spriteSet = null;
    this.facing = "down";
    this.facingAngle = FACING_ANGLES.down;
    this.targetFacingAngle = this.facingAngle;
    this.attackAnticipation = 0;

    this.modifier = null;
    this.isEliteModified = false;
    this.modifierColor = null;
    this.modifierState = null;
    this.damageTakenMultiplier = 1;
    this.isSplitChild = false;
    this.staticMark = 0;
    this.controller = null;
    this.role = "chaser";
    this.roleColor = null;
    this.roleLabel = null;
    this.roleState = null;
    this.isRoleSplitChild = false;
    this.isRoleMinion = false;
    this.isTreasureGoblin = false;
    this.isRunEventEnemy = false;
  }

  getCurrentSprite() {
    // Only enemies without a painted portrait need their fallback frames.
    if (!this.spriteSet?.usesSheet) {
      this.spriteSet = getEnemyVisualSet(this.visualType, this.enemyPack);
    }
    const spriteSet = this.spriteSet;

    if (spriteSet.directional) {
      const directionFrames = spriteSet.directions[this.facing] ?? spriteSet.directions.down;
      const animSpeed = this.isMoving
        ? (spriteSet.walkFps ?? 8)
        : (spriteSet.idleFps ?? 3);
      const frameIndex = Math.floor(this.animTime * animSpeed) % directionFrames.length;
      return directionFrames[frameIndex];
    }

    const animSpeed = this.isMoving ? 6 : 2;
    const frameIndex = Math.floor(this.animTime * animSpeed) % spriteSet.frameCount;
    return spriteSet.frames[frameIndex];
  }

  update(deltaTime, player, game = null, applyFooting = null) {
    if (this.isDead) {
      this.deathLinger = Math.max(0, this.deathLinger - deltaTime);
      this.animTime += deltaTime * 0.5;
      return;
    }

    if (this.spawnTime > 0) {
      this.spawnTime = Math.max(0, this.spawnTime - deltaTime);
    }

    let handledMovement = false;

    if (this.modifier && game) {
      handledMovement = updateEnemyModifier(this, deltaTime, player, game);
    }

    if (!handledMovement && this.controller && game) {
      handledMovement = this.controller(this, deltaTime, player, game);
    }

    if (handledMovement) {
      this.velocity.x += this.knockbackVelocity.x;
      this.velocity.y += this.knockbackVelocity.y;
    } else {
      const quarry=game.expedition?.partner && !game.expedition.partner.downed && (player.downed||this.huntsGuest)?game.expedition.partner:player;
      const direction = GameConfig.world.wrapWorld
        ? wrappedDirectionBetween(this.position, quarry.position)
        : directionBetween(this.position, quarry.position);
      const speedMult = game?.runBlessingModifiers?.enemySpeedMultiplier ?? 1;
      this.velocity.x = direction.x * this.speed * speedMult + this.knockbackVelocity.x;
      this.velocity.y = direction.y * this.speed * speedMult + this.knockbackVelocity.y;
    }

    if (applyFooting) applyFooting(game,this,deltaTime);
    this.position.x += this.velocity.x * deltaTime;
    this.position.y += this.velocity.y * deltaTime;
    this.knockbackVelocity.x *= Math.max(0, 1 - GameConfig.enemies.knockbackFriction * deltaTime);
    this.knockbackVelocity.y *= Math.max(0, 1 - GameConfig.enemies.knockbackFriction * deltaTime);
    this.hitFlashTime = Math.max(0, this.hitFlashTime - deltaTime);
    this.attackAnticipation = Math.max(0, this.attackAnticipation - deltaTime);
    this.animTime += deltaTime;

    const speed = Math.hypot(this.velocity.x, this.velocity.y);
    this.isMoving = speed > 12;
    if(this.isMoving) this.stride = ((this.stride ?? this.animTime) + deltaTime * Math.min(3.6, speed / 65)) % 1;

    if (speed > 12) {
      this.updateFacing({ x: this.velocity.x / speed, y: this.velocity.y / speed });
    }

    const turnSpeed = GameConfig.feel?.enemyTurnSmoothing ?? 12;
    const angleDelta = normalizeAngle(this.targetFacingAngle - this.facingAngle);
    this.facingAngle += angleDelta * Math.min(1, deltaTime * turnSpeed);

    if (this.staticMark > 0) {
      this.staticMark = Math.max(0, this.staticMark - deltaTime);
    }
  }

  updateFacing(movement) {
    if (Math.abs(movement.x) > Math.abs(movement.y)) {
      this.facing = movement.x > 0 ? "right" : "left";
    } else {
      this.facing = movement.y > 0 ? "down" : "up";
    }

    this.targetFacingAngle = FACING_ANGLES[this.facing] ?? 0;
  }

  takeDamage(amount, direction) {
    this.health -= amount;
    this.hitFlashTime = GameConfig.enemies.hitFlashTime;
    this.applyKnockback(direction, GameConfig.enemies.knockbackForce);

    if (this.health <= 0 && !this.isDead) {
      this.isDead = true;
      this.deathLinger = GameConfig.feel?.enemyDeathFade ?? 0.34;
    }
  }

  applyKnockback(direction, force) {
    if(this.trial)force*=this.charging||this.windup ? 0 : .07;
    this.knockbackVelocity.x += direction.x * force;
    this.knockbackVelocity.y += direction.y * force;
  }

  getSpawnScale() {
    const duration = GameConfig.feel?.enemySpawnDuration ?? 0.38;

    if (duration <= 0 || this.spawnTime <= 0) {
      return 1;
    }

    const progress = 1 - this.spawnTime / duration;
    return 0.35 + progress * 0.65;
  }

  getDeathAlpha() {
    const duration = GameConfig.feel?.enemyDeathFade ?? 0.34;

    if (!this.isDead || duration <= 0) {
      return 1;
    }

    return Math.max(0, this.deathLinger / duration);
  }
}

function normalizeAngle(angle) {
  while (angle > Math.PI) {
    angle -= Math.PI * 2;
  }

  while (angle < -Math.PI) {
    angle += Math.PI * 2;
  }

  return angle;
}

import { down } from "../systems/DuoLife.js";
import { bloomAfterHit } from "../systems/Kingdom.js";
import { normalizeVector } from "../core/MathUtils.js";
import { GameConfig } from "../config/GameConfig.js";
import { getRunXpMultiplier, getXpGemValueMultiplier } from "../config/RunBalanceDefinitions.js";
import { loadPlayerSpriteSet } from "../assets/PlayerSprites.js";
import { getShadowFormSpeedMultiplier } from "../systems/BuildEvolutionEffects.js";
import { getPlayableCatDefinition, getPlayableCatSpriteSetId } from "../config/PlayableCatDefinitions.js";

export class Player {
  constructor(x, y, characterId) {
    const config = GameConfig.player;
    const cat = getPlayableCatDefinition(
      characterId ?? config.defaultSpriteSet ?? config.activeSpriteSet ?? "bramblepaw",
    );
    const spriteSetId = getPlayableCatSpriteSetId(cat);
    const spriteConfig =
      GameConfig.player.spriteSets[spriteSetId] ??
      GameConfig.player.spriteSets.puzas;

    this.characterId = cat.id;
    this.position = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.speed = config.speed;
    this.spriteSet = loadPlayerSpriteSet(spriteSetId);
    this.facing = "down";
    this.isMoving = false;
    this.animTime = 0;
    this.animFrame = 1;
    this.renderWidth = spriteConfig.frameWidth * 2;
    this.renderHeight = spriteConfig.frameHeight * 2;
    this.collisionRadius = config.collisionRadius;
    this.radius = this.collisionRadius;
    this.bumpTime = 0;
    this.maxHealth = config.maxHealth;
    this.health = this.maxHealth;
    this.level = config.level;
    this.xp = config.xp;
    this.xpToNextLevel = getXPRequirement(this.level);
    this.pickupRadius = config.pickupRadius;
    this.magnetRadius = config.magnetRadius;
    this.invincibilityTime = 0;
    this.invincibilityDuration = config.invincibilityDuration;
    this.godMode = false;
    this.isDead = false;
    this.aimDirection = { x: 1, y: 0 };
    this.dashCooldown = 0;
    this.dashDuration = 0;
    this.dashDirection = { x: 0, y: 0 };
    this.dashSpeed = GameConfig.player.dash.speed;
    this.traitSpeedBoostTime = 0;
    this.breathPhase = Math.random() * Math.PI * 2;
    this.feelScaleX = 1;
    this.feelScaleY = 1;
    this.dashCooldownScale = 1;
    this.turnTilt = 0;
    this.bowDrawTime = 0;
    this.bowDrawDuration = 0.13;
    this.bowAimDirection = { x: 1, y: 0 };
  }

  update(deltaTime, input, game = null) {
    this.dashCooldown = Math.max(0, this.dashCooldown - deltaTime);

    if (this.dashDuration > 0) {
      // Split the last frame so a slow frame cannot extend the dash.
      const burst = Math.min(deltaTime, this.dashDuration);
      this.dashDuration -= burst;
      this.position.x += this.dashDirection.x * this.dashSpeed * burst;
      this.position.y += this.dashDirection.y * this.dashSpeed * burst;
      this.invincibilityTime = Math.max(0, this.invincibilityTime - burst);
      this.bumpTime = Math.max(0, this.bumpTime - burst);

      if (this.godMode) {
        this.health = this.maxHealth;
        this.isDead = false;
      }

      this.bowDrawTime = Math.max(0, this.bowDrawTime - burst);
      deltaTime -= burst;
      if (deltaTime <= 0) return;
    }

    if (this.drainCooldown>0) this.drainCooldown-=deltaTime;
    this.traitSpeedBoostTime = Math.max(0, this.traitSpeedBoostTime - deltaTime);
    let speedMultiplier = this.traitSpeedBoostTime > 0 ? 1.3 : 1;

    if (game) {
      speedMultiplier *= getShadowFormSpeedMultiplier(game);
    }
    const movement = normalizeVector(input.getMovementVector());
    if(game?.combat?.hunt.pact?.id==="heavy")speedMultiplier *= .8;
    speedMultiplier *= game?.footing?.speed ?? 1;
    this.velocity.x = movement.x * this.speed * speedMultiplier;
    this.velocity.y = movement.y * this.speed * speedMultiplier;

    this.position.x += this.velocity.x * deltaTime;
    this.position.y += this.velocity.y * deltaTime;
    this.bumpTime = Math.max(0, this.bumpTime - deltaTime);
    this.invincibilityTime = Math.max(0, this.invincibilityTime - deltaTime);
    this.bowDrawTime = Math.max(0, this.bowDrawTime - deltaTime);
    this.isMoving = movement.x !== 0 || movement.y !== 0;

    if (this.godMode) {
      this.health = this.maxHealth;
      this.isDead = false;
    }

    if (this.isMoving) {
      this.updateFacing(movement);
      this.animTime += deltaTime;
      this.animFrame = Math.floor(this.animTime * 9) % this.spriteSet.frameCount;
    } else {
      this.animTime = 0;
      this.animFrame = 1;
    }
  }

  updateFacing(movement) {
    if (Math.abs(movement.x) > Math.abs(movement.y)) {
      this.facing = movement.x > 0 ? "right" : "left";
    } else {
      this.facing = movement.y > 0 ? "down" : "up";
    }
  }

  getCurrentSprite() {
    return this.spriteSet.getSprite(this.facing, this.animFrame);
  }

  registerBump(enemyPosition) {
    const away = normalizeVector({
      x: this.position.x - enemyPosition.x,
      y: this.position.y - enemyPosition.y,
    });

    this.position.x += away.x * GameConfig.player.bumpDistance;
    this.position.y += away.y * GameConfig.player.bumpDistance;
    this.bumpTime = GameConfig.player.bumpTime;
  }

  takeDamage(amount, enemyPosition, game = null, source = null) {
    if (this.godMode || this.invincibilityTime > 0 || this.downed || this.isDead) {
      return false;
    }

    if(game?.combat?.hunt.pact?.id==="heavy")amount=Math.max(1,Math.round(amount*.65));
    const lost=Math.min(amount,this.health);
    game?.battleReport?.hit(game,lost,enemyPosition,source);
    this.health = Math.max(0, this.health - amount);
    bloomAfterHit(game, this);
    this.invincibilityTime = this.invincibilityDuration;
    this.registerBump(enemyPosition);

    if (game?.runTracker) {
      game.runTracker.damageTaken = (game.runTracker.damageTaken ?? 0) + lost;
    }

    if (this.health <= 0) {
      if(game?.expedition?.partner){
        if(!game.combat?.legend.revive(game))down(game,this);
      }
      else this.isDead = true;
    }

    if (game?.questSystem) {
      game.questSystem.onPlayerDamagedDuringBoss();
    }

    return true;
  }

  isInvincible() {
    return this.invincibilityTime > 0;
  }

  tryDash(input) {
    const dashConfig = GameConfig.player.dash;

    // Shift/Space: short burst in move direction, or toward aim if standing still.
    if (this.dashCooldown > 0 || this.dashDuration > 0 || this.downed || this.isDead) {
      return false;
    }

    let direction = normalizeVector(input.getMovementVector());

    if (direction.x === 0 && direction.y === 0) {
      direction = normalizeVector(this.aimDirection);
    }

    if (direction.x === 0 && direction.y === 0) {
      return false;
    }

    this.dashDirection = direction;
    this.dashDuration = dashConfig.duration;
    this.dashRewarded = false;
    this.dashCooldown = dashConfig.cooldown * (this.dashCooldownScale ?? 1);
    this.invincibilityTime = Math.max(this.invincibilityTime, dashConfig.duration + (dashConfig.invincibilityExtra ?? 0));
    this.updateFacing(direction);
    return true;
  }

  getDashCooldownProgress() {
    const dashConfig = GameConfig.player.dash;
    const cooldownTotal = dashConfig.cooldown * (this.dashCooldownScale ?? 1);

    if (this.dashCooldown <= 0) {
      return 1;
    }

    return 1 - this.dashCooldown / cooldownTotal;
  }

  addXP(amount, game = null) {
    const baseMultiplier =
      (game?.runModifiers?.xpMultiplier ?? 1) * (game?.runEventXpMultiplier ?? 1);
    const multiplier = getRunXpMultiplier(game?.survivalTime ?? 0, baseMultiplier);
    const valueScale = getXpGemValueMultiplier(game?.survivalTime ?? 0);
    const gained = Math.max(1, Math.floor(amount * valueScale * multiplier));
    this.xp += gained;
    game?.questSystem?.onXpCollected(gained);
  }

  getXPProgress() {
    return this.xp / this.xpToNextLevel;
  }

  canLevelUp() {
    return this.xp >= this.xpToNextLevel;
  }

  levelUpOnce() {
    this.xp -= this.xpToNextLevel;
    this.level += 1;
    this.xpToNextLevel = getXPRequirement(this.level);
  }

  updateFeel(deltaTime, feedback) {
    const feel = GameConfig.feel ?? {};
    this.breathPhase += deltaTime * (feel.playerBreathSpeed ?? 1.8);

    let targetScaleX = 1;
    let targetScaleY = 1;

    if (this.dashDuration > 0) {
      targetScaleX = 1.1;
      targetScaleY = 0.9;
    } else if (this.isMoving) {
      const horizontal = Math.abs(this.velocity.x) >= Math.abs(this.velocity.y);
      targetScaleX = horizontal ? 1.05 : 0.96;
      targetScaleY = horizontal ? 0.96 : 1.05;
    }

    const blend = Math.min(1, deltaTime * 14);
    this.feelScaleX += (targetScaleX - this.feelScaleX) * blend;
    this.feelScaleY += (targetScaleY - this.feelScaleY) * blend;

    const speed = Math.hypot(this.velocity.x, this.velocity.y);
    const maxTilt = feel.playerTurnTiltMax ?? 0.07;

    if (speed > 40) {
      const targetTilt = (this.velocity.x / speed) * maxTilt;
      this.turnTilt += (targetTilt - this.turnTilt) * Math.min(1, deltaTime * 12);
    } else {
      this.turnTilt *= 1 - Math.min(1, deltaTime * 8);
    }

    feedback?.maybeEmitSprintDust(this);
  }
}

export function getXPRequirement(level) {
  return Math.floor(GameConfig.player.xpBaseRequirement * GameConfig.player.xpGrowth ** (level - 1));
}

import { hurtPartner } from "./DuoLife.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";
import { distanceBetween, normalizeVector } from "../core/MathUtils.js";
import { wrappedDistanceBetween } from "../core/WorldWrap.js";
import { GameConfig } from "../config/GameConfig.js";
import { getPlayerDamageReduction } from "./BuildEvolutionEffects.js";

// Lightweight, capped system for telegraphed ground hazards (delayed explosions)
// and slow enemy projectiles. Both deal damage to the player only and are drawn
// by the Renderer. Caps keep performance safe even in a busy late-game run.
const MAX_HAZARDS = 40;
const MAX_PROJECTILES = 120;

export function rewardDash(game,sourcePosition,crossedOnDash=false){
  const player=game.player;
  // Only the active dash frames count. Shield time and ordinary hit immunity
  // do not pay out, and a whole volley still counts as one dodge.
  if (!player.downed && !player.isDead && (player.dashDuration > 0 || crossedOnDash) && !player.dashRewarded) {
    player.dashRewarded = true;
    game.combat?.perfect(game,sourcePosition);
    const hero = game.weaponSystem.hero;
    hero.remaining = Math.max(0,hero.remaining - 1.25);
    const { x, y } = player.position;
    for (const gem of game.xpGems) {
      if (!gem.isDead && playerDistance(player.position,gem.position) <= 520) gem.isMagnetized = true;
    }
    game.feedback.particles.emitSparkles(x,y,'#84f7ed',14);
    game.feedback.audio.play('xpPickup');
    game.floatingLabels.push(new FloatingLabel(x,y-115,'Perfect dash',{color:'#97ffed',life:.88,velocityY:-62}));
    return true;
  }
  return false;
}

export function hurtPlayer(game, amount, sourcePosition, source=null) {
  const player = game.player;
  if (player.downed || player.isDead) return;
  if(rewardDash(game,sourcePosition))return;
  const adjusted = Math.max(1, Math.round(amount * getPlayerDamageReduction(game)));
  const tookDamage = game.player.takeDamage(adjusted, sourcePosition, game, source);

  if (tookDamage) {
    game.feedback.onPlayerDamage();
    game.traitSystem?.onPlayerDamaged(game);
    game.legendaryRelicSystem?.onPlayerDamaged(game);

    if (game.player.isDead) {
      game.endRun();
    }
  }
}

export class HazardSystem {
  constructor() {
    this.hazards = [];
    this.projectiles = [];
  }

  reset() {
    this.hazards.length = 0;
    this.projectiles.length = 0;
  }

  // A circle that telegraphs (grows) for `warnTime`, then detonates once.
  spawnExplosion(x, y, { radius = 90, damage = 16, warnTime = 0.7, color = "#ff8a4a", trail = false, guardian = null } = {}) {
    if (this.hazards.length >= MAX_HAZARDS) {
      return;
    }

    this.hazards.push({
      kind: "circle",
      trail,
      guardian,
      x,
      y,
      radius,
      damage,
      warnTime,
      warnMax: warnTime,
      flashTime: 0,
      exploded: false,
      color,
    });
  }

  spawnWarningLine(x, y, direction, length, warnTime, { color = "#ff5a4a", width = 12 } = {}) {
    if (this.hazards.length >= MAX_HAZARDS) {
      return;
    }

    const dir = normalizeVector(direction);

    this.hazards.push({
      kind: "line",
      x,
      y,
      dir,
      length,
      width,
      damage: 0,
      warnTime,
      warnMax: warnTime,
      flashTime: 0,
      exploded: false,
      color,
    });
  }

  spawnConeWarning(x, y, direction, { spread = 0.7, range = 200, warnTime = 0.65, color = "#ff6a8a" } = {}) {
    if (this.hazards.length >= MAX_HAZARDS) {
      return;
    }

    const dir = normalizeVector(direction);
    const baseAngle = Math.atan2(dir.y, dir.x);

    this.hazards.push({
      kind: "cone",
      x,
      y,
      baseAngle,
      spread,
      range,
      damage: 0,
      warnTime,
      warnMax: warnTime,
      flashTime: 0,
      exploded: false,
      color,
    });
  }

  spawnRingWarning(x, y, { innerRadius = 60, outerRadius = 180, warnTime = 0.8, color = "#c86cff" } = {}) {
    if (this.hazards.length >= MAX_HAZARDS) {
      return;
    }

    this.hazards.push({
      kind: "ring",
      x,
      y,
      innerRadius,
      outerRadius,
      damage: 0,
      warnTime,
      warnMax: warnTime,
      flashTime: 0,
      exploded: false,
      color,
    });
  }

  spawnConeBurst(x, y, direction, { spread = 0.7, count = 5, speed = 260, damage = 12, radius = 11, life = 3.5, color = "#ff6a8a" } = {}) {
    const dir = normalizeVector(direction);
    const baseAngle = Math.atan2(dir.y, dir.x);
    const step = count > 1 ? spread / (count - 1) : 0;
    const start = baseAngle - spread / 2;

    for (let index = 0; index < count; index += 1) {
      const angle = start + step * index;
      this.spawnProjectile(x, y, { x: Math.cos(angle), y: Math.sin(angle) }, {
        speed,
        damage,
        radius,
        life,
        color,
      });
    }
  }

  spawnRingBurst(x, y, { count = 8, radius = 160, damage = 12, warnTime = 0.35, color = "#c86cff" } = {}) {
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count;
      this.spawnExplosion(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, {
        radius: 55,
        damage,
        warnTime,
        color,
      });
    }
  }

  spawnProjectile(x, y, direction, { speed = 200, damage = 12, radius = 9, life = 4, color = "#b06cff", guardian = null } = {}) {
    if (this.projectiles.length >= MAX_PROJECTILES) {
      return;
    }

    const dir = normalizeVector(direction);

    this.projectiles.push({
      x,
      y,
      vx: dir.x * speed,
      vy: dir.y * speed,
      radius,
      damage,
      life,
      guardian,
      color,
    });
  }

  update(deltaTime, game) {
    this.updateHazards(deltaTime, game);
    this.updateProjectiles(deltaTime, game);
  }

  updateHazards(deltaTime, game) {
    let writeIndex = 0;

    for (const hazard of this.hazards) {
      if (!hazard.exploded) {
        hazard.warnTime -= deltaTime;

        if (hazard.warnTime <= 0) {
          hazard.exploded = true;
          hazard.flashTime = hazard.kind === "circle" ? 0.18 : 0.12;

          if (hazard.damage > 0) {
            if (hazard.trail) game.feedback.spawnBurst(hazard.x,hazard.y,hazard.color,9);
            else game.feedback.onBossAttack(hazard.x, hazard.y);

            const partner=game.expedition?.partner;
            const guestHit=partner && !(partner.sprint>0) &&
              playerDistance(partner.position,hazard)<=hazard.radius+22;
            if(guestHit)hurtPartner(game,hazard.damage);
            if (playerDistance(game.player.position, hazard) <= hazard.radius + game.player.radius) {
              hurtPlayer(game, hazard.damage, hazard);
            }
          }
        }
      } else {
        hazard.flashTime -= deltaTime;
      }

      if (hazard.exploded && hazard.flashTime <= 0) {
        continue;
      }

      this.hazards[writeIndex] = hazard;
      writeIndex += 1;
    }

    this.hazards.length = writeIndex;
  }

  updateProjectiles(deltaTime, game) {
    let writeIndex = 0;

    for (const projectile of this.projectiles) {
      projectile.x += projectile.vx * deltaTime;
      projectile.y += projectile.vy * deltaTime;
      projectile.life -= deltaTime;

      let alive = projectile.life > 0;

      if (alive && !game.player.downed && playerDistance(game.player.position, projectile) <= projectile.radius + game.player.radius) {
        hurtPlayer(game, projectile.damage, projectile);
        alive = false;
      }

      const partner=game.expedition?.partner;
      if(alive && partner && !partner.downed && !(partner.sprint>0) && playerDistance(partner.position,projectile)<=projectile.radius+22){
        hurtPartner(game,projectile.damage);
        alive=false;
      }
      if (alive) {
        this.projectiles[writeIndex] = projectile;
        writeIndex += 1;
      }
    }

    this.projectiles.length = writeIndex;
  }
}

function playerDistance(from, to) {
  return GameConfig.world.wrapWorld
    ? wrappedDistanceBetween(from, to)
    : distanceBetween(from, to);
}

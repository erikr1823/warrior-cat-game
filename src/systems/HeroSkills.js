import { wrappedDirectionBetween, wrappedDistanceBetween } from "../core/WorldWrap.js";
import { damageEnemy } from "./EnemyDamage.js";
import { triggerBowDraw } from "../assets/ArcherVisuals.js";

// One instance per weapon system (and thus per run). E and the on-screen seal
// share a cooldown. Dash finishers are automatic, even without a mouse.
export class HeroSkills {
  remaining = 0;
  duration = 5;
  effects = [];
  dashing = false;

  update(game, dt) {
    this.remaining = Math.max(0, this.remaining - dt);
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.age += dt;
      if (fx.age >= fx.life) this.effects.splice(i, 1);
    }
    if (this.dashing && game.player.dashDuration <= 0) this.cast(game, false);
    this.dashing = game.player.dashDuration > 0;
  }

  cast(game, special) {
    const player = game.player;
    if (player.isDead || (special && this.remaining > 0)) return;
    const origin = player.position;
    const guardian = player.characterId === "odin";
    const tier = Math.min(3, Math.floor(player.level / 5));
    const rank = Math.min(8, Math.max(1, ...Array.from(game.weaponSystem.weapons.values(), w => w.level)));
    const strength = 1 + 0.035 * (player.level - 1) + 0.05 * (rank - 1);
    if (special) this.remaining = this.duration;

    if (guardian) {
      const radius = special ? 274 + tier * 28 : 146 + tier * 10;
      this.effects.push({ origin: {...origin}, radius, age: 0, life: special ? 0.48 : 0.26, special });
      if (special) {
        player.invincibilityTime = Math.max(player.invincibilityTime, 0.65);
        game.feedback.audio.play("oath");
        game.startScreenShake(4, 0.15);
      }
      game.feedback.spawnBurst(origin.x, origin.y, "#ffbd58", special ? 18 : 7);
      // Ignore split children created by the same impact.
      const count = game.enemies.length;
      for (let i = 0; i < count; i++) {
        const foe = game.enemies[i];
        if (foe.isDead || wrappedDistanceBetween(origin, foe.position) > radius + foe.collisionRadius) continue;
        const dir = wrappedDirectionBetween(origin, foe.position);
        const power = (special ? 65 : 19) * strength * (foe.isBoss ? 1.5 : 1);
        damageEnemy(game, foe, power, dir);
        if (special && !foe.isDead && !foe.isBoss) {
          foe.knockbackVelocity.x += dir.x * 360;
          foe.knockbackVelocity.y += dir.y * 360;
        }
      }
      return;
    }

    // The center of the fan tracks the closest visible boss, otherwise the closest foe.
    let target = null, score = Infinity;
    for (const foe of game.enemies) {
      if (foe.isDead) continue;
      const point = game.camera.worldToScreen(foe.position);
      if (point.x < 0 || point.x > game.width || point.y < 0 || point.y > game.height) continue;
      const priority = wrappedDistanceBetween(origin, foe.position) - (foe.isBoss ? 1200 : 0);
      if (priority < score) { target = foe; score = priority; }
    }
    if (!target && !special) return;
    const dir = target ? wrappedDirectionBetween(origin, target.position) : player.aimDirection;
    const center = Math.atan2(dir.y, dir.x);
    const wings = special ? 3 + tier : (tier >= 2 ? 1 : 0);
    triggerBowDraw(player, dir);
    if (special) game.feedback.audio.play("volley");
    for (let i = -wings; i <= wings; i++) {
      const angle = center + i * 0.145;
      game.projectiles.push(game.projectilePool.acquire(origin.x, origin.y,
        { x: Math.cos(angle), y: Math.sin(angle) }, {
          speed: 1080, radius: 15, maxDistance: 1220,
          damage: Math.round((special ? 30 : 18) * strength),
          pierce: special ? 5 + tier : 2, visualStyle: "spectral",
        }));
    }
  }

  draw(ctx, camera) {
    for (const fx of this.effects) {
      const point = camera.worldToScreen(fx.origin);
      const t = fx.age / fx.life;
      const radius = fx.radius * (1 - (1-t) ** 4);
      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 1 - t;
      const glow = ctx.createRadialGradient(0,0,0,0,0,radius);
      glow.addColorStop(0, "#ffac4311");
      glow.addColorStop(0.84, "#ff7c1726");
      glow.addColorStop(1, "#ffb929a6");
      ctx.fillStyle = glow;
      ctx.strokeStyle = "#ffe89c";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0,0,radius,0,2*Math.PI);
      ctx.fill();
      ctx.stroke();
      if (fx.special) {
        ctx.rotate(t * 0.5);
        ctx.fillStyle = "#fff5ba";
        for (let i=0; i<16; i++) {
          ctx.rotate(Math.PI/8);
          ctx.beginPath();
          ctx.moveTo(radius - 28,0);
          ctx.lineTo(radius,-6);
          ctx.lineTo(radius + 18,0);
          ctx.lineTo(radius,6);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }
}

export function drawSpectralArrow(ctx, projectile, point, alpha) {
  const gold = projectile.visualStyle === "sunbolt";
  ctx.save();
  ctx.translate(point.x,point.y);
  ctx.rotate(Math.atan2(projectile.velocity.y, projectile.velocity.x));
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "lighter";
  const tail = Math.min(112, projectile.distanceTraveled + 15);
  const gradient = ctx.createLinearGradient(-tail,0,8,0);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(0.84, gold ? "#ff9637" : "#23ffd5");
  gradient.addColorStop(1, "#fffbd6");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(-tail,0);
  ctx.lineTo(-13,-5);
  ctx.lineTo(-21,-14);
  ctx.lineTo(13,0);
  ctx.lineTo(-21,14);
  ctx.lineTo(-13,5);
  ctx.fill();
  ctx.fillStyle = "#efffff";
  ctx.fillRect(-tail * 0.5, -1.7, tail * 0.5 + 6, 3.4);
  ctx.restore();
}

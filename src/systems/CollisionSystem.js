import { circlesOverlap } from "../core/MathUtils.js";
import { SpatialGrid } from "../core/SpatialGrid.js";
import { GameConfig } from "../config/GameConfig.js";
import { isGodMode } from "../debug/GodMode.js";
import { damageEnemy } from "./EnemyDamage.js";
import { getPlayerDamageReduction, getShadowFormDodgeBonus } from "./BuildEvolutionEffects.js";
import {
  absorbDamageWithShield,
  applyBuildFamilyThorns,
  getBuildFamilyDamageTakenMultiplier,
  getPoisonedEnemyDamageMultiplier,
  onPlayerDamaged,
  tryBuildFamilyDodge,
} from "./BuildFamilyEffects.js";
import { rollClanDodge } from "./ClanRewardSystem.js";

export class CollisionSystem {
  constructor() {
    this.playerBumpCooldown = 0;
    this.playerBumpCooldownDuration = 0.32;
    this.enemyGrid = new SpatialGrid(256);
    this.nearbyEnemies = [];
  }

  update(deltaTime, game) {
    this.playerBumpCooldown = Math.max(0, this.playerBumpCooldown - deltaTime);
    this.handleProjectileEnemyCollisions(game);
    this.handlePlayerEnemyCollisions(game);
    if (game.state !== "gameOver") this.handleChestCollisions(game);
  }

  prepareFrame(enemies) {
    this.rebuildEnemyGrid(enemies);
  }

  rebuildEnemyGrid(enemies) {
    this.enemyGrid.clear();

    for (const enemy of enemies) {
      if (!enemy.isDead) {
        this.enemyGrid.insert(enemy);
      }
    }
  }

  handleProjectileEnemyCollisions(game) {
    for (const projectile of game.projectiles) {
      if (projectile.isDead || !projectile.alive) {
        continue;
      }

      const searchRadius = projectile.radius + 96;
      const nearby = this.enemyGrid.query(projectile.position, searchRadius, this.nearbyEnemies);

      for (const enemy of nearby) {
        if (enemy.isDead || projectile.hitEnemies.has(enemy)) {
          continue;
        }

        if (!circlesOverlap(projectile, enemy)) {
          continue;
        }

        damageEnemy(game, enemy, projectile.damage, projectile.direction, "dawn");
        projectile.hitEnemies.add(enemy);

        if (projectile.visualStyle === "arrow") {
          game.feedback.spawnBurst(enemy.position.x, enemy.position.y, "#ffffff", 7);
        }

        this.maybeSplitIntoShards(game, projectile, enemy);

        if (projectile.pierce <= 0) {
          projectile.beginExpire();
          break;
        }

        projectile.pierce -= 1;
      }
    }
  }

  // Synergy: Arcane Serration — ink projectiles can split into short blade shards
  // on hit. Shards use the "blade" style so they cannot recursively split.
  maybeSplitIntoShards(game, projectile, enemy) {
    if (!game.synergySystem?.has("arcaneSerration")) {
      return;
    }

    const isArcane = ["arcane", "storm", "sunbolt", "spectral"].includes(projectile.visualStyle);

    if (!isArcane || Math.random() >= 0.25) {
      return;
    }

    const shardDamage = Math.max(2, Math.round(projectile.damage * 0.4));
    const angles = [-0.5, 0.5];

    for (const angle of angles) {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const direction = {
        x: projectile.direction.x * cos - projectile.direction.y * sin,
        y: projectile.direction.x * sin + projectile.direction.y * cos,
      };

      game.projectiles.push(
        game.projectilePool.acquire(enemy.position.x, enemy.position.y, direction, {
          damage: shardDamage,
          speed: 620,
          radius: 8,
          maxDistance: 220,
          pierce: 0,
          visualStyle: "blade",
        }),
      );
    }
  }

  handlePlayerEnemyCollisions(game) {
    if (this.playerBumpCooldown > 0 || game.player.downed || game.player.isDead || isGodMode(game)) {
      return;
    }

    const searchRadius = game.player.radius + 96;
    const nearby = this.enemyGrid.query(game.player.position, searchRadius, this.nearbyEnemies);

    for (const enemy of nearby) {
      if (enemy.isDead) {
        continue;
      }

      if (circlesOverlap(game.player, enemy)) {
        if (tryBuildFamilyDodge(game) || rollShadowDodge(game) || rollClanDodge(game)) {
          this.playerBumpCooldown = this.playerBumpCooldownDuration;
          return;
        }

        let adjusted = Math.max(
          1,
          Math.round(
            enemy.damage
              * getPlayerDamageReduction(game)
              * getBuildFamilyDamageTakenMultiplier(game)
              * getPoisonedEnemyDamageMultiplier(game, enemy)
              * (game.runBlessingModifiers?.damageTakenMultiplier ?? 1)
              * (game.runModifiers?.damageTakenMultiplier ?? 1)
              * (game.runEventEnemyDamageMultiplier ?? 1),
          ),
        );
        if(enemy.flank?.mode==="rush"){
          const p=game.player,dx=enemy.position.x-p.position.x,dy=enemy.position.y-p.position.y;
          if(dx*p.aimDirection.x+dy*p.aimDirection.y < -.45*Math.hypot(dx,dy)){
            adjusted=Math.ceil(adjusted*1.35);
            game.combat?.notice(game,p.position,"Backstab","#ff946f");
          }
        }
        adjusted = absorbDamageWithShield(game, adjusted);

        if (adjusted <= 0) {
          this.playerBumpCooldown = this.playerBumpCooldownDuration;
          return;
        }

        const tookDamage = game.player.takeDamage(adjusted, enemy.position, game, enemy.name||'contact');
        this.playerBumpCooldown = this.playerBumpCooldownDuration;

        if (tookDamage) {
          game.feedback.onPlayerDamage();
          game.traitSystem?.onPlayerDamaged(game);
          onPlayerDamaged(game);
          game.legendaryRelicSystem?.onPlayerDamaged(game);
          applyBuildFamilyThorns(game, enemy, adjusted);

          if (game.player.isDead) {
            game.endRun();
          }
        }

        return;
      }
    }
  }

  handleChestCollisions(game) {
    if (game.state !== "playing" || game.player.downed || game.player.isDead) {
      return;
    }

    for (const chest of game.chests) {
      if (chest.isDead) {
        continue;
      }

      if (circlesOverlap(game.player, chest)) {
        game.openChest(chest);
        chest.isDead = true;
        return;
      }
    }
  }
}

function rollShadowDodge(game) {
  const bonus = getShadowFormDodgeBonus(game);

  if (bonus <= 0 || Math.random() >= bonus) {
    return false;
  }

  game.feedback.spawnBurst?.(game.player.position.x, game.player.position.y, "#b06cff", 5);
  return true;
}

import { HeroSkills } from "./HeroSkills.js";
import {
  circlesOverlap,
  directionBetween,
  distanceBetween,
  normalizeVector,
} from "../core/MathUtils.js";
import {
  wrappedDirectionBetween,
  wrappedDistanceBetween,
} from "../core/WorldWrap.js";
import { GameConfig } from "../config/GameConfig.js";
import {
  STARTER_WEAPON_ID,
  getWeaponDefinition,
  getLevelUpWeaponIds,
} from "../config/WeaponDefinitions.js";
import {
  applyWeaponUpgradeStat,
  getWeaponHardCap,
  getWeaponUpgradePreview,
  isInfiniteWeaponLevels,
  resolveWeaponUpgrade,
  WEAPON_EVOLUTION_LEVEL,
} from "../config/UpgradeScaling.js";
import { getAllEvolutions } from "../config/EvolutionDefinitions.js";
import { damageEnemy } from "./EnemyDamage.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";
import { triggerBowDraw } from "../assets/ArcherVisuals.js";

export class WeaponSystem {
  constructor(starter = STARTER_WEAPON_ID) {
    this.weapons = new Map();
    this.hero = new HeroSkills();
    this.volleyNumber = 0;
    this.visualEffects = [];
    this.bladeScratch = [];
    this.bladePool = [];
    this.enemyScratch = [];
    this.nearestScratch = [];
    this.manualShotCooldown = 0;
    this.behaviors = {
      arcaneBolt: (weapon, deltaTime, game) => this.updateArcaneBolt(weapon, game),
      orbitingBlade: (weapon, deltaTime, game) => this.updateOrbitingBlade(weapon, deltaTime, game),
      holyPulse: (weapon, deltaTime, game) => this.updateHolyPulse(weapon, game),
      lightningMark: (weapon, deltaTime, game) => this.updateLightningMark(weapon, game),
    };

    this.addWeapon(starter);
  }

  update(deltaTime, game) {
    this.manualShotCooldown = Math.max(0, this.manualShotCooldown - deltaTime);
    this.hero.update(game, deltaTime);
    this.updateVisualEffects(deltaTime);

    for (const weapon of this.weapons.values()) {
      const recipe = getWeaponDefinition(weapon.evolvesFrom ?? weapon.id)?.evolution;
      weapon.linked = Boolean(recipe && game.passiveSystem.ownsPassive(recipe.requiredPassiveId));
      weapon.timer -= deltaTime;
      if (weapon.shieldDelay>0) weapon.shieldDelay-=deltaTime;
      const behaviorId = weapon.behavior ?? weapon.id;
      this.behaviors[behaviorId]?.(weapon, deltaTime, game);
    }
  }

  /** Manual Ink Flick — separate from auto-fire weapons; left click / touch action. */
  fireManualInkFlick(game, direction) {
    if (this.manualShotCooldown > 0) {
      return false;
    }

    const shotConfig = GameConfig.player.manualShot;
    const aimDirection = normalizeVector(direction);

    if (aimDirection.x === 0 && aimDirection.y === 0) {
      return false;
    }

    this.manualShotCooldown = shotConfig.cooldown;
    game.combat?.hunt.spend(game);
    game.feedback.onShoot();
    triggerBowDraw(game.player, aimDirection);

    game.projectiles.push(
      game.projectilePool.acquire(game.player.position.x, game.player.position.y, aimDirection, {
        damage: shotConfig.damage,
        speed: shotConfig.speed,
        radius: shotConfig.radius,
        maxDistance: shotConfig.maxDistance,
        pierce: 0,
        visualStyle: game.player.characterId === "odin" ? "sunbolt" : "spectral",
      }),
    );

    return true;
  }

  getManualShotCooldownProgress() {
    const cooldown = GameConfig.player.manualShot.cooldown;

    if (this.manualShotCooldown <= 0) {
      return 1;
    }

    return 1 - this.manualShotCooldown / cooldown;
  }

  addWeapon(id, game = null) {
    const evolvedId = getWeaponDefinition(id)?.evolution?.id;
    if (evolvedId && this.weapons.has(evolvedId)) return this.weapons.get(evolvedId);
    if (this.weapons.has(id)) {
      return this.weapons.get(id);
    }

    const config = GameConfig.weapons[id];

    if (!config) {
      return null;
    }

    const weapon = {
      ...structuredClone(config),
      level: 1,
      timer: 0,
      angle: 0,
      hitTimers: new Map(),
    };

    game?.passiveSystem?.applyWeaponPassivesToWeapon(weapon);
    this.weapons.set(id, weapon);
    return weapon;
  }

  levelUpWeapon(id) {
    const weapon = this.weapons.get(id) ?? this.addWeapon(id);

    if (!weapon || !this.canLevelUp(weapon)) {
      return weapon;
    }

    const upgrade = resolveWeaponUpgrade(weapon, weapon.level + 1);
    applyWeaponUpgradeStat(weapon, upgrade);
    weapon.level += 1;
    return weapon;
  }

  canLevelUp(weapon) {
    if (!weapon) {
      return false;
    }

    const hardCap = getWeaponHardCap(weapon.id);

    if (hardCap != null && weapon.level >= hardCap) {
      return false;
    }

    if (!isInfiniteWeaponLevels() && weapon.upgrades && weapon.level >= weapon.upgrades.length + 1) {
      return false;
    }

    return true;
  }

  meetsEvolutionLevel(weapon) {
    return weapon.level >= WEAPON_EVOLUTION_LEVEL;
  }

  evolveWeapon(evolution) {
    const baseWeapon = this.weapons.get(evolution.baseWeaponId);

    if (
      !baseWeapon ||
      baseWeapon.isEvolution ||
      !this.meetsEvolutionLevel(baseWeapon) ||
      this.weapons.has(evolution.evolvedWeaponId)
    ) {
      return null;
    }

    const config = GameConfig.weapons[evolution.evolvedWeaponId];

    if (!config) {
      return null;
    }

    this.weapons.delete(evolution.baseWeaponId);

    const evolvedWeapon = {
      ...structuredClone(config),
      level: baseWeapon.level,
      branch: baseWeapon.branch,
      timer: 0,
      angle: baseWeapon.angle ?? 0,
      hitTimers: new Map(),
      isEvolution: true,
    };

    this.weapons.set(evolution.evolvedWeaponId, evolvedWeapon);
    return evolvedWeapon;
  }

  getAvailableEvolutions(game) {
    return getAllEvolutions().filter((evolution) => this.canEvolve(evolution, game));
  }

  canEvolve(evolution, game) {
    if (this.weapons.has(evolution.evolvedWeaponId)) {
      return false;
    }

    const baseWeapon = this.weapons.get(evolution.baseWeaponId);

    if (!baseWeapon || baseWeapon.isEvolution || !this.meetsEvolutionLevel(baseWeapon)) {
      return false;
    }

    return game.passiveSystem.ownsPassive(evolution.requiredPassiveId);
  }

  isMaxLevel(weapon) {
    return !this.canLevelUp(weapon);
  }

  isEvolutionReady(weapon) {
    return Boolean(weapon && !weapon.isEvolution && this.meetsEvolutionLevel(weapon));
  }

  ownsWeapon(id) {
    return this.weapons.has(id);
  }

  getWeapon(id) {
    return this.weapons.get(id);
  }

  getOrbitingBladeWeapon() {
    return this.getWeapon("celestialBlades") ?? this.getWeapon("orbitingBlade");
  }

  getOwnedWeaponSummary() {
    return [...this.weapons.values()].map((weapon) => {
      const definition = getWeaponDefinition(weapon.id);
      const hardCap = getWeaponHardCap(weapon.id);
      const isInfinite = isInfiniteWeaponLevels() && hardCap == null;
      const preview = getWeaponUpgradePreview(weapon, weapon.level);

      return {
        id: weapon.id,
        name: weapon.name,
        level: weapon.level,
        branch: weapon.branch,
        rank: weapon.level,
        maxLevel: hardCap,
        color: definition?.color ?? (weapon.visualStyle === "celestial" ? "#ffe09a" : "#fff4dc"),
        isInfinite,
        isMaxLevel: !this.canLevelUp(weapon),
        isEvolutionReady: this.isEvolutionReady(weapon),
        isEvolved: Boolean(weapon.isEvolution),
        canEvolve: false,
        rankLabel: preview.rankLabel,
      };
    });
  }

  // Rank two belongs to a player-selected branch. Random rewards and shops
  // can only buy subsequent ranks once that decision has been made.
  getAvailableWeaponChoices() {
    return getLevelUpWeaponIds()
      .filter(id => !this.weapons.has(id) || this.weapons.get(id).branch)
      .map((weaponId) => this.buildWeaponChoice(weaponId))
      .filter(Boolean);
  }

  buildWeaponChoice(weaponId) {
    const definition = getWeaponDefinition(weaponId);
    if (this.weapons.has(definition?.evolution?.id)) return null;
    const ownedWeapon = this.weapons.get(weaponId);

    if (!ownedWeapon) {
      return {
        type: "newWeapon",
        weaponId,
        name: definition?.name ?? weaponId,
        description: definition?.description ?? "Adds a new automatic weapon",
        rank: 0,
        maxRank: getWeaponHardCap(weaponId),
        isInfinite: isInfiniteWeaponLevels() && getWeaponHardCap(weaponId) == null,
        rankLabel: "Rank 1",
        nextRankPreview: "Unlocks this tool at Rank 1",
      };
    }

    if (!this.canLevelUp(ownedWeapon)) {
      return null;
    }

    const preview = getWeaponUpgradePreview(ownedWeapon, ownedWeapon.level);

    return {
      type: "weaponUpgrade",
      weaponId: ownedWeapon.id,
      name: ownedWeapon.name,
      description: preview.description,
      rank: ownedWeapon.level,
      maxRank: preview.maxRank,
      isInfinite: preview.isInfinite,
      rankLabel: preview.rankLabel,
      nextRankPreview: preview.nextRankPreview,
    };
  }

  updateArcaneBolt(weapon, game) {
    if (weapon.timer > 0) {
      return;
    }

    const volleyCount = weapon.volleyCount ?? 1;
    const targets = this.findNearestEnemies(
      game.player.position,
      game.enemies,
      weapon.range,
      volleyCount,
      game.collisionSystem?.enemyGrid,
    );

    if (targets.length === 0) {
      return;
    }

    weapon.timer = weapon.cooldown / (game.runModifiers?.attackSpeedMultiplier ?? 1);
    game.feedback.onShoot();

    game.combat?.cast(game,weapon,targets[0].position);
    // Every third volley can thread the crowd to reach a boss.
    const focus = (++this.volleyNumber % 3 === 0)
      ? game.enemies.find(foe => foe.isBoss && !foe.isDead &&
          playerDistance(game.player.position, foe.position) <= weapon.range)
      : null;
    if (focus && !targets.includes(focus)) targets.push(focus);
    if (weapon.linked && this.volleyNumber % 3 === 0) targets.push(targets[0]);
    for (const target of targets) {
      const direction = playerDirection(game.player.position, target.position);
      triggerBowDraw(game.player, direction);

      const spread = weapon.branch === "fan" ? 1 : 0;
      const lance = weapon.branch === "lance";
      const angle = Math.atan2(direction.y, direction.x);
      for (let offset = -spread; offset <= spread; offset++) {
        const aim = offset === 0 ? direction :
          { x: Math.cos(angle + offset * 0.27), y: Math.sin(angle + offset * 0.27) };
        game.projectiles.push(game.projectilePool.acquire(
          game.player.position.x, game.player.position.y, aim, {
            damage: Math.round(weapon.projectileDamage * (offset ? 0.55 : lance ? 1.45 : 1)),
            speed: weapon.projectileSpeed,
            radius: weapon.projectileRadius + (lance ? 5 : 0),
            maxDistance: weapon.projectileMaxDistance,
            pierce: (weapon.pierce ?? 0) + (target === focus ? 6 : 0) + (lance ? 4 : 0),
            visualStyle: offset ? "spectral" : "sunbolt",
          }));
      }
    }
  }

  updateOrbitingBlade(weapon, deltaTime, game) {
    weapon.angle += weapon.orbitSpeed * deltaTime * (weapon.branch === 'guard' ? 1.65 : 1);
    const blades = this.getOrbitingBladePositions(weapon, game.player.position);
    const grid = game.collisionSystem?.enemyGrid;

    for (const [enemy, timer] of weapon.hitTimers) {
      if (enemy.isDead) {
        weapon.hitTimers.delete(enemy);
        continue;
      }

      if (timer > 0) {
        weapon.hitTimers.set(enemy, timer - deltaTime);
      }
    }

    for (const blade of blades) {
      const nearby = grid
        ? grid.query(blade.position, blade.radius + 72, this.enemyScratch)
        : game.enemies;

      for (const enemy of nearby) {
        if (enemy.isDead || (weapon.hitTimers.get(enemy) ?? 0) > 0) {
          continue;
        }

        if (!circlesOverlap(blade, enemy)) {
          continue;
        }

        game.combat?.cast(game,weapon,enemy.position);
        damageEnemy(game, enemy, weapon.damage, playerDirection(game.player.position, enemy.position), "blade");
        weapon.hitTimers.set(enemy, weapon.hitCooldown * (weapon.branch === 'guard' ? 0.7 : 1));

        // Synergy: Storm Blades — blades occasionally call a small lightning strike.
        if (game.synergySystem?.has("stormBlades") && Math.random() < 0.18) {
          damageEnemy(game, enemy, Math.round(weapon.damage * 0.7), { x: 0, y: 1 }, "storm");
          this.visualEffects.push({
            type: "lightning",
            start: { x: enemy.position.x, y: enemy.position.y - 170 },
            end: { ...enemy.position },
            life: 0.18,
            maxLife: 0.18,
            visualStyle: "lightning",
          });
        }
      }
    }
  }

  updateHolyPulse(weapon, game) {
    if (weapon.echo && weapon.timer <= weapon.echo.at) {
      const origin = weapon.echo.origin;
      weapon.echo = null;
      this.firePulse(weapon, game, origin, true);
    }
    if (weapon.timer > 0) {
      return;
    }

    // Don't spend a pulse on empty ground.
    if (!game.enemies.some(e => !e.isDead && playerDistance(game.player.position, e.position) <= weapon.radius + e.radius)) return;
    weapon.timer = weapon.cooldown / (game.runModifiers?.attackSpeedMultiplier ?? 1);
    if (weapon.branch === "echo") {
      weapon.echo = { origin: {...game.player.position}, at: Math.max(0, weapon.timer - 0.6) };
    }
    this.firePulse(weapon, game, game.player.position, false);
  }

  firePulse(weapon, game, origin, echo) {
    if(!echo)game.combat?.cast(game,weapon);
    this.visualEffects.push({
      type: "pulse",
      position: { ...origin },
      radius: weapon.radius,
      life: weapon.pulseLife,
      maxLife: weapon.pulseLife,
      visualStyle: weapon.visualStyle ?? "holy",
    });

    let hits = 0;
    const nearby = game.collisionSystem?.enemyGrid?.query(
      origin,
      weapon.radius + 96,
      this.enemyScratch,
    ) ?? game.enemies;

    for (const enemy of nearby) {
      if (enemy.isDead) {
        continue;
      }

      if (playerDistance(origin, enemy.position) <= weapon.radius + enemy.radius) {
        const dir = playerDirection(origin, enemy.position);
        damageEnemy(game, enemy, weapon.damage * (echo ? 0.75 : 1), dir, "ember");
        if (weapon.branch === "ward" && !enemy.isBoss) {
          enemy.knockbackVelocity.x += dir.x * 420;
          enemy.knockbackVelocity.y += dir.y * 420;
        }
        hits += 1;

        // Synergy: Divine Static — Lantern Pulse marks enemies for bonus lightning.
        if (game.synergySystem?.has("divineStatic")) {
          enemy.staticMark = 3;
        }
      }
    }


    if (hits > 0 && weapon.linked) applyPlayerHeal(game, 2);
    if (weapon.healOnHit && hits > 0) {
      applyPlayerHeal(game, Math.min(10, weapon.healOnHit * hits));
    }

    // The ward and Iron Faith share a recovery period. Fast echoes must
    // not refresh invulnerability before the previous pulse has elapsed.
    const ironFaith=game.synergySystem?.has("ironFaith") && hits>=4;
    if ((ironFaith || (hits && weapon.branch==="ward")) && !(weapon.shieldDelay>0)) {
      const shieldSeconds=game.combat ? (ironFaith ? .54 : .36) : (ironFaith ? 1.1 : .8);
      game.player.invincibilityTime=Math.max(game.player.invincibilityTime,shieldSeconds);
      weapon.shieldDelay=1.65;
    }
  }

  updateLightningMark(weapon, game) {
    if (weapon.timer > 0) {
      return;
    }

    const onScreenEnemies = this.enemyScratch;
    onScreenEnemies.length = 0;

    for (const enemy of game.enemies) {
      if (!enemy.isDead && isOnScreen(enemy, game.camera, game.width, game.height)) {
        onScreenEnemies.push(enemy);
      }
    }

    if (onScreenEnemies.length === 0) {
      return;
    }

    weapon.timer = weapon.cooldown / (game.runModifiers?.attackSpeedMultiplier ?? 1);
    const targets = pickRandomItems(onScreenEnemies, weapon.strikes + (weapon.linked ? 1 : 0));
    if (weapon.branch === "hunt") {
      const strongest = onScreenEnemies.reduce((a,b) => b.maxHealth > a.maxHealth ? b : a);
      const slot = targets.indexOf(strongest);
      if (slot > 0) targets[slot] = targets[0];
      targets[0] = strongest;
    }
    game.combat?.cast(game,weapon,targets[0]?.position);
    const hitEnemies = new Set();

    for (const target of targets) {
      this.strikeWithLightning(game, weapon, target, hitEnemies);
    }
  }

  strikeWithLightning(game, weapon, enemy, hitEnemies, previous = null, depth = 0) {
    if (!enemy || enemy.isDead || hitEnemies.has(enemy)) {
      return;
    }

    hitEnemies.add(enemy);

    // Synergy: Divine Static — marked enemies take bonus lightning damage.
    let strikeDamage = weapon.damage;

    if (game.synergySystem?.has("divineStatic") && enemy.staticMark > 0) {
      strikeDamage = Math.round(weapon.damage * 1.5);
    }

    if (weapon.branch === "hunt" && (enemy.isBoss || enemy.isElite || enemy.isEliteModified)) strikeDamage *= 3;
    damageEnemy(game, enemy, strikeDamage, { x: 0, y: 1 }, "storm");
    this.visualEffects.push({
      type: "lightning",
      start: previous ? {...previous} : { x: enemy.position.x + 42, y: enemy.position.y - 260 },
      end: { ...enemy.position },
      life: weapon.effectLife,
      maxLife: weapon.effectLife,
      visualStyle: weapon.visualStyle ?? "lightning",
    });

    // Synergy: Lucky Overcharge — extra chance for lightning to chain again.
    const baseChainChance = weapon.chainChance ?? 0;
    const bonusChainChance = game.synergySystem?.has("luckyOvercharge") ? 0.25 : 0;
    const chainChance = baseChainChance + bonusChainChance;

    if (depth >= 7 || (!(weapon.branch === "fork" && depth < 2) && Math.random() >= chainChance)) {
      return;
    }

    const chainRadius = weapon.branch === "fork" ? 310 : (weapon.chainRadius ?? 220);
    const chainTarget = this.findChainTarget(
      enemy,
      game.enemies,
      chainRadius,
      hitEnemies,
      game.collisionSystem?.enemyGrid,
    );

    if (chainTarget) {
      this.strikeWithLightning(game, weapon, chainTarget, hitEnemies, enemy.position, depth + 1);
    }
  }

  findChainTarget(sourceEnemy, enemies, chainRadius, hitEnemies, enemyGrid = null) {
    let nearestEnemy = null;
    let nearestDistance = chainRadius;
    const nearby = enemyGrid
      ? enemyGrid.query(sourceEnemy.position, chainRadius, this.enemyScratch)
      : enemies;

    for (const enemy of nearby) {
      if (enemy.isDead || hitEnemies.has(enemy) || enemy === sourceEnemy) {
        continue;
      }

      const distance = distanceBetween(sourceEnemy.position, enemy.position);

      if (distance <= nearestDistance) {
        nearestEnemy = enemy;
        nearestDistance = distance;
      }
    }

    return nearestEnemy;
  }

  updateVisualEffects(deltaTime) {
    let writeIndex = 0;

    for (const effect of this.visualEffects) {
      effect.life -= deltaTime;

      if (effect.life > 0) {
        this.visualEffects[writeIndex] = effect;
        writeIndex += 1;
      }
    }

    this.visualEffects.length = writeIndex;
  }

  getOrbitingBladePositions(weapon, playerPosition) {
    const blades = this.bladeScratch;
    blades.length = 0;

    const total = weapon.bladeCount + (weapon.linked ? 1 : 0);
    for (let index = 0; index < total; index += 1) {
      const outer = weapon.isEvolution && index % 2 === 1;
      const count = weapon.isEvolution ? (outer ? Math.floor(total/2) : Math.ceil(total/2)) : total;
      const n = weapon.isEvolution ? Math.floor(index/2) : index;
      const angle = weapon.angle * (outer ? -1 : 1) + 2 * Math.PI * n / count;
      let reach = weapon.radius * (outer ? 1.42 : 1);
      if (weapon.branch === "tide") reach += 64 + 80 * Math.sin(weapon.angle * 1.65);
      if (weapon.branch === "guard") reach *= 0.72;
      const blade = this.bladePool[index] ??= { position: {} };
      blade.position.x = playerPosition.x + Math.cos(angle) * reach;
      blade.position.y = playerPosition.y + Math.sin(angle) * reach;
      blade.angle = angle;
      blade.reach = reach;
      blade.outer = outer;
      blade.radius = weapon.bladeRadius;
      blade.visualStyle = weapon.visualStyle ?? "blade";
      blades.push(blade);
    }

    return blades;
  }

  findNearestEnemies(playerPosition, enemies, range, count, enemyGrid = null) {
    const nearby = enemyGrid
      ? enemyGrid.query(playerPosition, range, this.enemyScratch)
      : enemies;
    const candidates = this.nearestScratch;
    candidates.length = 0;

    for (const enemy of nearby) {
      if (enemy.isDead) {
        continue;
      }

      const distance = playerDistance(playerPosition, enemy.position);

      if (distance <= range) {
        candidates.push({ enemy, distance });
      }
    }

    if (candidates.length <= count) {
      candidates.sort((left, right) => left.distance - right.distance);
      return candidates.map((entry) => entry.enemy);
    }

    candidates.sort((left, right) => left.distance - right.distance);
    return candidates.slice(0, count).map((entry) => entry.enemy);
  }

  findNearestEnemy(playerPosition, enemies, range, enemyGrid = null) {
    return this.findNearestEnemies(playerPosition, enemies, range, 1, enemyGrid)[0] ?? null;
  }
}

function playerDirection(from, to) {
  return GameConfig.world.wrapWorld
    ? wrappedDirectionBetween(from, to)
    : directionBetween(from, to);
}

function playerDistance(from, to) {
  return GameConfig.world.wrapWorld
    ? wrappedDistanceBetween(from, to)
    : distanceBetween(from, to);
}

function isOnScreen(enemy, camera, width, height) {
  const screenPosition = camera.worldToScreen(enemy.position);
  const padding = 120;

  return (
    screenPosition.x >= -padding &&
    screenPosition.x <= width + padding &&
    screenPosition.y >= -padding &&
    screenPosition.y <= height + padding
  );
}

function pickRandomItems(items, count) {
  const pool = [...items];

  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }

  return pool.slice(0, count);
}

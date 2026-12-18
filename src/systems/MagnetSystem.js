import { GameConfig } from "../config/GameConfig.js";
import { MagnetPickup } from "../entities/MagnetPickup.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";

export class MagnetSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.pickups = [];
    this.burstTimeRemaining = 0;
    this.burstChest = null;
    this.collectingSoundCooldown = 0;
    this.modifiers = {
      pullSpeedMultiplier: 1,
      pickupRadiusMultiplier: 1,
      duplicateResourceChance: 0,
      collectBreakables: false,
      burstDurationMultiplier: 1,
    };
  }

  hasGroundMagnet() {
    return this.pickups.some((pickup) => !pickup.isDead);
  }

  getPickupRadiusMultiplier() {
    return this.modifiers.pickupRadiusMultiplier ?? 1;
  }

  applyModifiers(partial = {}) {
    this.modifiers = {
      ...this.modifiers,
      ...partial,
    };
  }

  isBurstActive() {
    return this.burstTimeRemaining > 0;
  }

  getBurstTimeRemaining() {
    return this.burstTimeRemaining;
  }

  getBurstDuration() {
    return (GameConfig.magnet.burst.duration ?? 1) * (this.modifiers.burstDurationMultiplier ?? 1);
  }

  getBurstPullSpeed(distance) {
    const config = GameConfig.magnet.burst;
    const remaining = Math.max(0.05, this.burstTimeRemaining);
    const targetSpeed = distance / remaining;
    const scaled = targetSpeed * (this.modifiers.pullSpeedMultiplier ?? 1);

    return Math.max(config.minSpeed ?? 420, Math.min(config.maxSpeed ?? 7200, scaled));
  }

  trySpawn(game, x, y, source = "unknown") {
    const previous=this.pickups.find(m=>!m.isDead);
    if(previous){
      // Preserve the one-magnet limit. A distant, forgotten pickup must not
      // suppress drops forever, and the guardian's guaranteed drop takes priority.
      const p=game.player.position;
      if(source!=="boss" && Math.hypot(previous.position.x-p.x,previous.position.y-p.y)<1800)return false;
      previous.isDead=true;
    }

    const pickup = new MagnetPickup(x, y);
    this.pickups.push(pickup);
    game.feedback.onMagnetSpawn(x, y, source);
    return true;
  }

  rollChance(min, max) {
    return min + Math.random() * (max - min);
  }

  trySpawnFromEnemy(game, x, y, enemy) {
    const config = GameConfig.magnet.drops;

    if (enemy.isBoss) {
      const bossChance = config.bossChance ?? 0.06;
      return Math.random() < bossChance ? this.trySpawn(game, x, y, "boss") : false;
    }

    if (enemy.isEliteModified) {
      return Math.random() < (config.eliteChance ?? 0.25)
        ? this.trySpawn(game, x, y, "elite")
        : false;
    }

    const chance = this.rollChance(config.normalMinChance ?? 0.03, config.normalMaxChance ?? 0.05);
    return Math.random() < chance ? this.trySpawn(game, x, y, "enemy") : false;
  }

  trySpawnFromChest(game, x, y) {
    const chance = GameConfig.magnet.drops.chestChance ?? 0.04;
    return Math.random() < chance ? this.trySpawn(game, x, y, "chest") : false;
  }

  trySpawnFromBreakable(game, x, y) {
    const chance = GameConfig.magnet.drops.breakableChance ?? 0.008;

    if (Math.random() >= chance) {
      return false;
    }

    return this.trySpawn(game, x, y, "breakable");
  }

  collectMagnetPickup(pickup, game) {
    if (pickup.isDead) {
      return;
    }

    pickup.isDead = true;
    this.activateBurst(game);
    game.feedback.onMagnetPickup(pickup.position.x, pickup.position.y);
  }

  activateBurst(game) {
    game.trailLoot?.recall(game);
    // Hundreds of old chests can exist in an endless patrol. Recall one
    // nearby reward instead of queuing a menu for every chest on the map.
    this.burstChest=null;
    let nearest=1300;
    for (const chest of game.chests) {
      if (chest.isDead) continue;
      const d=Math.hypot(chest.position.x-game.player.position.x,chest.position.y-game.player.position.y);
      if (d<nearest) {
        this.burstChest=chest;
        nearest=d;
      }
    }
    this.burstTimeRemaining = this.getBurstDuration();
    this.collectingSoundCooldown = 0;

    for (const target of this.getCollectibleTargets(game)) {
      for (const item of target.array) {
        if (!item.isDead) {
          item.isMagnetized = true;
        }
      }
    }
  }

  getCollectibleTargets(game) {
    const targets = [
      { kind: "xp", array: game.xpGems },
      { kind: "coin", array: game.coinPickups },
      { kind: "chest", array: this.burstChest ? [this.burstChest] : [] },
    ];

    for (const entry of game.magnetSystemExtraCollectibles ?? []) {
      targets.push(entry);
    }

    return targets;
  }

  onResourceCollected(game, kind, amount = 1) {
    if (!this.isBurstActive()) {
      return;
    }

    const duplicateChance = this.modifiers.duplicateResourceChance ?? 0;

    if (duplicateChance <= 0 || Math.random() >= duplicateChance) {
      return;
    }

    if (kind === "coin") {
      game.coins += amount;
      game.feedback.onCoinCollect(game.player.position.x, game.player.position.y, amount);
    }
  }

  update(deltaTime, game) {
    if (this.burstTimeRemaining > 0) {
      this.burstTimeRemaining = Math.max(0, this.burstTimeRemaining - deltaTime);
      this.collectingSoundCooldown -= deltaTime;

      if (this.collectingSoundCooldown <= 0) {
        this.collectingSoundCooldown = GameConfig.magnet.burst.collectingSoundInterval ?? 0.18;
        game.feedback.onMagnetCollecting();
      }
    }

    for (const pickup of this.pickups) {
      if (!pickup.isDead) {
        pickup.update(deltaTime, game.player, game);
      }
    }
  }

  removeDeadPickups() {
    let writeIndex = 0;

    for (const pickup of this.pickups) {
      if (pickup.isDead) {
        continue;
      }

      this.pickups[writeIndex] = pickup;
      writeIndex += 1;
    }

    this.pickups.length = writeIndex;
  }
}

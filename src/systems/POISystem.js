import { GameConfig } from "../config/GameConfig.js";
import { randomBetween } from "../core/MathUtils.js";
import { wrappedDistanceBetween } from "../core/WorldWrap.js";
import { rollPOIDefinition, getPOIDefinition } from "../config/POIDefinitions.js";
import { POIRewardSystem } from "./POIRewardSystem.js";

function clampToWorld(position) {
  if (GameConfig.world.endless) return position;
  const bounds = GameConfig.world.bounds;
  const margin = 100;

  return {
    x: Math.max(bounds.minX + margin, Math.min(bounds.maxX - margin, position.x)),
    y: Math.max(bounds.minY + margin, Math.min(bounds.maxY - margin, position.y)),
  };
}

function distanceBetweenPoints(a, b) {
  if (GameConfig.world.wrapWorld) {
    return wrappedDistanceBetween(a, b);
  }

  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class POISystem {
  constructor(discoveryJournalSystem) {
    this.discoveryJournal = discoveryJournalSystem;
    this.rewardSystem = new POIRewardSystem();
    this.reset();
  }

  reset() {
    this.activePOIs = [];
    this.spawnTimer = GameConfig.pois?.firstSpawnDelay ?? 75;
    this.nextInstanceId = 1;
    this.discoveryNotification = null;
  }

  getConfig() {
    return GameConfig.pois ?? {};
  }

  update(deltaTime, game) {
    if (game.state !== "playing") {
      return;
    }

    this.tickDiscoveryNotification(deltaTime);
    this.updateActivePOIs(deltaTime, game);
    this.trySpawnPOI(deltaTime, game);
  }

  tickDiscoveryNotification(deltaTime) {
    if (!this.discoveryNotification) {
      return;
    }

    this.discoveryNotification.time -= deltaTime;

    if (this.discoveryNotification.time <= 0) {
      this.discoveryNotification = null;
    }
  }

  getDiscoveryNotification() {
    if (!this.discoveryNotification) {
      return null;
    }

    const duration = this.discoveryNotification.duration ?? 4.2;
    const remaining = Math.max(0, this.discoveryNotification.time);
    const elapsed = duration - remaining;
    const fadeIn = Math.min(1, elapsed / 0.45);
    const fadeOut = Math.min(1, remaining / 0.7);

    return {
      title: "New Discovery",
      subtitle: this.discoveryNotification.poiName,
      detail: this.discoveryNotification.flavor,
      alpha: fadeIn * fadeOut,
      icon: this.discoveryNotification.icon,
      color: this.discoveryNotification.color,
      cinematic: true,
    };
  }

  getMarkers() {
    return this.activePOIs
      .filter((poi) => !poi.completed)
      .map((poi) => {
        const definition = getPOIDefinition(poi.poiId);

        return {
          type: "poi",
          poiId: poi.poiId,
          x: poi.x,
          y: poi.y,
          radius: poi.radius,
          glowPhase: poi.glowPhase,
          bobPhase: poi.bobPhase,
          label: definition?.markerLabel ?? definition?.name,
          color: definition?.color ?? "#ffe09a",
          icon: definition?.icon ?? "✦",
          discovered: poi.discovered,
          combatActive: poi.combatActive,
        };
      });
  }

  updateActivePOIs(deltaTime, game) {
    const config = this.getConfig();
    const playerPos = game.player.position;
    const despawnDistance = config.despawnDistance ?? 1400;
    const discoveryRadius = config.discoveryRadius ?? 220;
    const keep = [];

    for (const poi of this.activePOIs) {
      poi.glowPhase = (poi.glowPhase ?? 0) + deltaTime * 2.8;
      poi.bobPhase = (poi.bobPhase ?? 0) + deltaTime * 2.1;

      const distance = distanceBetweenPoints(poi, playerPos);

      if (!poi.discovered && distance <= discoveryRadius) {
        this.triggerDiscovery(game, poi);
      }

      if (poi.combatActive) {
        const living = game.enemies.some(
          (enemy) => !enemy.isDead && enemy.poiCombatTag === poi.combatTag,
        );

        if (!living) {
          const definition = getPOIDefinition(poi.poiId);
          const result = this.rewardSystem.completeBattlefield(game, poi, definition);
          this.finishPOI(game, poi, result.summary);
        }
      } else if (!poi.completed && !poi.interactionLocked) {
        const interactDistance = poi.radius + game.player.pickupRadius + 8;

        if (distance <= interactDistance) {
          poi.interactionLocked = true;
          const result = this.rewardSystem.beginInteraction(game, poi);

          if (result.deferComplete) {
            poi.subBiomeActive = true;
          } else if (!poi.combatActive) {
            this.finishPOI(game, poi, result.summary);
          }
        }
      }

      if (!poi.completed && distance > despawnDistance) {
        continue;
      }

      if (!poi.completed || poi.despawnTimer > 0) {
        if (poi.completed) {
          poi.despawnTimer -= deltaTime;
        }

        keep.push(poi);
      }
    }

    this.activePOIs = keep;
  }

  triggerDiscovery(game, poi) {
    poi.discovered = true;
    const definition = getPOIDefinition(poi.poiId);
    const isFirstEver = !this.discoveryJournal.isDiscovered(poi.poiId, game.saveData);

    if (isFirstEver) {
      this.discoveryJournal.recordFirstDiscovery(poi.poiId, game.saveData, game.saveSystem);
      const config = this.getConfig();
      this.discoveryNotification = {
        poiName: definition?.name ?? "Unknown",
        flavor: definition?.journalFlavor ?? definition?.description ?? "",
        icon: definition?.icon ?? "✦",
        color: definition?.color ?? "#ffe09a",
        time: config.discoveryNotificationDuration ?? 4.2,
        duration: config.discoveryNotificationDuration ?? 4.2,
      };
      game.feedback.spawnBurst(poi.x, poi.y, definition?.color ?? "#ffe09a", 20);
      game.feedback.onLevelUp?.();
    } else {
      game.feedback.spawnBurst(poi.x, poi.y, definition?.color ?? "#ffe09a", 8);
    }
  }

  finishPOI(game, poi, rewardSummary) {
    if (poi.completed) {
      return;
    }

    poi.completed = true;
    poi.despawnTimer = 1.2;
    const definition = getPOIDefinition(poi.poiId);
    const summary = rewardSummary ?? definition?.rewardSummary ?? definition?.name ?? "Discovery";
    this.discoveryJournal.recordCompletion(poi.poiId, summary, game.saveData, game.saveSystem);
  }

  trySpawnPOI(deltaTime, game) {
    const config = this.getConfig();

    if (game.bossActive || game.enemies.some((enemy) => enemy.isBoss && !enemy.isDead)) {
      return;
    }

    this.spawnTimer -= deltaTime;

    if (this.spawnTimer > 0) {
      return;
    }

    this.spawnTimer = config.spawnCheckInterval ?? 20;

    if (game.survivalTime < (config.minSurvivalTime ?? 90)) {
      return;
    }

    if (this.activePOIs.filter((poi) => !poi.completed).length >= (config.maxActive ?? 2)) {
      return;
    }

    if (Math.random() > (config.spawnChance ?? 0.22) * (game.worldSimulation?.getPOISpawnChanceMultiplier?.() ?? 1)) {
      return;
    }

    const activeIds = this.activePOIs.filter((poi) => !poi.completed).map((poi) => poi.poiId);
    const definition = rollPOIDefinition(activeIds);

    if (!definition) {
      return;
    }

    const position = this.pickSpawnPosition(game);

    if (!position) {
      return;
    }

    this.activePOIs.push({
      instanceId: this.nextInstanceId,
      poiId: definition.id,
      x: position.x,
      y: position.y,
      radius: config.interactRadius ?? 58,
      glowPhase: Math.random() * Math.PI * 2,
      bobPhase: Math.random() * Math.PI * 2,
      discovered: false,
      completed: false,
      combatActive: false,
      interactionLocked: false,
      despawnTimer: 0,
    });
    this.nextInstanceId += 1;
  }

  pickSpawnPosition(game) {
    const config = this.getConfig();
    const minDistance = config.minDistanceFromPlayer ?? 520;
    const maxDistance = config.maxDistanceFromPlayer ?? 980;
    const minSeparation = config.minDistanceBetweenPOIs ?? 380;
    const playerPos = game.player.position;
    const blockers = [
      ...this.activePOIs.filter((poi) => !poi.completed),
      ...game.spawner.getRunDirector().getEventMarkers().map((marker) => ({
        x: marker.x,
        y: marker.y,
      })),
    ];

    for (let attempt = 0; attempt < 12; attempt += 1) {
      const angle = randomBetween(0, Math.PI * 2);
      const distance = randomBetween(minDistance, maxDistance);
      const candidate = clampToWorld({
        x: playerPos.x + Math.cos(angle) * distance,
        y: playerPos.y + Math.sin(angle) * distance,
      });

      const tooCloseToPlayer = distanceBetweenPoints(candidate, playerPos) < minDistance * 0.85;

      if (tooCloseToPlayer) {
        continue;
      }

      const overlaps = blockers.some(
        (blocker) => distanceBetweenPoints(candidate, blocker) < minSeparation,
      );

      if (!overlaps) {
        return candidate;
      }
    }

    return null;
  }

  onShrineClosed(game) {
    const poi = this.activePOIs.find((entry) => entry.instanceId === game.poiShrineInstanceId);

    if (poi) {
      this.finishPOI(game, poi, "Shrine blessing received");
      game.poiShrineInstanceId = null;
    }
  }
}

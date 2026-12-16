import { GameConfig } from "../config/GameConfig.js";
import { getWaveForTime } from "../config/WaveDefinitions.js";
import {
  getRunEventDefinition,
  RUN_EVENT_IDS,
} from "../config/RunEventDefinitions.js";
import { RunEventHandlers } from "./runEvents/index.js";
import { createEventContext } from "./runEvents/shared.js";
import {
  canStartClanEncounter,
  hasBossActive,
  hasPeacefulEventActive,
} from "./runEvents/peacefulEvents.js";

export class RunDirector {
  constructor(spawner) {
    this.spawner = spawner;
    this.reset();
  }

  reset() {
    this.activeEvents = [];
    this.eventCooldowns = new Map();
    this.globalCooldown = GameConfig.runEvents?.firstEventDelay ?? 60;
    this.rollTimer = 0;
    this.clanEncounterTimer = GameConfig.clanEncounters?.firstSpawnTime ?? 240;
    this.notification = null;
    this.visualOverlays = [];
    this.nextInstanceId = 1;
  }

  update(deltaTime, game) {
    if (game.state !== "playing") {
      return;
    }

    this.tickCooldowns(deltaTime);
    this.tickNotification(deltaTime);
    this.updateActiveEvents(deltaTime, game);
    this.syncEventModifiers(game);

    if (this.globalCooldown > 0) {
      this.globalCooldown = Math.max(0, this.globalCooldown - deltaTime);
    }

    this.rollTimer -= deltaTime;

    if (this.rollTimer > 0 || this.globalCooldown > 0) {
      return;
    }

    this.rollTimer = this.getRollInterval();
    this.tryStartRandomEvent(game);
    this.updateClanEncounters(deltaTime, game);
  }

  updateClanEncounters(deltaTime, game) {
    if (game.state !== "playing") {
      return;
    }

    this.clanEncounterTimer -= deltaTime;

    if (this.clanEncounterTimer > 0) {
      return;
    }

    if (!canStartClanEncounter(this, game)) {
      this.clanEncounterTimer = GameConfig.clanEncounters?.retryDelay ?? 30;
      return;
    }

    const started = this.startEvent("clanEncounter", game);
    const config = GameConfig.clanEncounters ?? {};

    if (started) {
      const min = config.rollIntervalMin ?? 360;
      const max = config.rollIntervalMax ?? 600;
      this.clanEncounterTimer = min + Math.random() * (max - min);
    } else {
      this.clanEncounterTimer = config.retryDelay ?? 30;
    }
  }

  tickNotification(deltaTime) {
    if (!this.notification) {
      return;
    }

    this.notification.time -= deltaTime;

    if (this.notification.time <= 0) {
      this.notification = null;
    }
  }

  tickCooldowns(deltaTime) {
    for (const [id, remaining] of this.eventCooldowns.entries()) {
      if (remaining <= 0) {
        continue;
      }

      const next = Math.max(0, remaining - deltaTime);

      if (next <= 0) {
        this.eventCooldowns.delete(id);
      } else {
        this.eventCooldowns.set(id, next);
      }
    }
  }

  updateActiveEvents(deltaTime, game) {
    for (let index = this.activeEvents.length - 1; index >= 0; index -= 1) {
      const instance = this.activeEvents[index];
      instance.timeRemaining -= deltaTime;

      const handler = RunEventHandlers[instance.id];
      handler?.update?.(this.createContext(instance, game), deltaTime);

      if (instance.timeRemaining <= 0) {
        this.endEventInstance(instance.instanceId, game);
      }
    }
  }

  createContext(instance, game) {
    return createEventContext(instance, game, this.spawner, this);
  }

  getFloor(survivalTime) {
    return getWaveForTime(Math.max(0,survivalTime-this.spawner.overtime)).id;
  }

  getIntensity(survivalTime) {
    const floor = this.getFloor(survivalTime);
    const minutes = survivalTime / 60;
    return 1 + (floor - 1) * 0.09 + minutes * 0.018;
  }

  getRollInterval() {
    const config = GameConfig.runEvents ?? {};
    const min = config.rollIntervalMin ?? 45;
    const max = config.rollIntervalMax ?? 90;
    return min + Math.random() * (max - min);
  }

  tryStartRandomEvent(game) {
    const candidates = this.getEligibleEvents(game);

    if (candidates.length === 0) {
      this.globalCooldown = 10;
      return;
    }

    const totalWeight = candidates.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = Math.random() * totalWeight;

    for (const entry of candidates) {
      roll -= entry.weight;

      if (roll <= 0) {
        this.startEvent(entry.id, game);
        return;
      }
    }

    this.startEvent(candidates[candidates.length - 1].id, game);
  }

  getEligibleEvents(game) {
    if (this.activeEvents.length > 0) {
      return [];
    }

    const bossActive = hasBossActive(game);
    const survivalTime = game.survivalTime;
    const floor = this.getFloor(survivalTime);
    const intensity = this.getIntensity(survivalTime);

    return RUN_EVENT_IDS.flatMap((id) => {
      const definition = getRunEventDefinition(id);
      const handler = RunEventHandlers[id];

      if (!definition || !handler) {
        return [];
      }

      if (definition.scheduled) {
        return [];
      }

      if (definition.category === "peaceful" && bossActive) {
        return [];
      }

      if (definition.category === "combat" && hasPeacefulEventActive(this)) {
        return [];
      }

      if (survivalTime < definition.minSurvivalTime || floor < definition.minFloor) {
        return [];
      }

      if ((this.eventCooldowns.get(id) ?? 0) > 0) {
        return [];
      }

      const ctx = {
        game,
        spawner: this.spawner,
        director: this,
        intensity,
        floor,
        state: {},
      };

      if (handler.canStart && !handler.canStart(ctx)) {
        return [];
      }

      const weight = definition.weight * (0.8 + intensity * 0.12);

      return [{ id, weight }];
    });
  }

  startEvent(id, game) {
    const definition = getRunEventDefinition(id);
    const handler = RunEventHandlers[id];

    if (!definition || !handler) {
      return false;
    }

    const intensity = this.getIntensity(game.survivalTime);
    const floor = this.getFloor(game.survivalTime);
    const durationScale = 1 + Math.min(0.25, (floor - 1) * 0.03);
    const duration = definition.fixedDuration
      ? definition.duration
      : definition.duration * durationScale;
    const instance = {
      instanceId: this.nextInstanceId,
      id,
      intensity,
      floor,
      timeRemaining: duration,
      state: { markers: [] },
    };

    this.nextInstanceId += 1;
    this.activeEvents.push(instance);
    this.globalCooldown = GameConfig.runEvents?.globalCooldown ?? 20;
    this.eventCooldowns.set(
      id,
      definition.cooldown * Math.max(0.75, 1.05 - floor * 0.02),
    );

    handler.start?.(this.createContext(instance, game));

    this.notification = {
      title: definition.title,
      subtitle: definition.subtitle,
      time: GameConfig.runEvents?.notificationDuration ?? 3.5,
      duration: GameConfig.runEvents?.notificationDuration ?? 3.5,
    };

    return true;
  }

  endEventInstance(instanceId, game = null) {
    const index = this.activeEvents.findIndex((event) => event.instanceId === instanceId);

    if (index < 0) {
      return;
    }

    const [instance] = this.activeEvents.splice(index, 1);
    const handler = RunEventHandlers[instance.id];

    if (game && handler?.end) {
      handler.end(this.createContext(instance, game));
    }
  }

  onTreasureGoblinDefeated(game) {
    const instance = this.activeEvents.find((event) => event.id === "treasureGoblin");

    if (instance) {
      this.endEventInstance(instance.instanceId, game);
    }
  }

  syncEventModifiers(game) {
    let xpMultiplier = 1;
    let resourceMultiplier = 1;
    let spawnIntervalMultiplier = 1;
    let enemyDamageMultiplier = 1;

    for (const instance of this.activeEvents) {
      if (instance.id === "bloodMoon") {
        const scale = instance.intensity;
        spawnIntervalMultiplier = Math.min(0.78, 0.68 - (scale - 1) * 0.02);
        enemyDamageMultiplier = 1.1 + (scale - 1) * 0.08;
        xpMultiplier = 1.15 + (scale - 1) * 0.1;
        resourceMultiplier = 1.18 + (scale - 1) * 0.08;
      }
    }

    const blessingDamage = game?.runBlessingModifiers?.enemyDamageMultiplier ?? 1;
    enemyDamageMultiplier *= blessingDamage;

    if (game) {
      game.runEventXpMultiplier = xpMultiplier;
      game.runEventResourceMultiplier = resourceMultiplier;
      game.runEventSpawnIntervalMultiplier = spawnIntervalMultiplier;
      game.runEventEnemyDamageMultiplier = enemyDamageMultiplier;
    }
  }

  setVisualOverlay(overlay) {
    this.visualOverlays = this.visualOverlays.filter((entry) => entry.type !== overlay.type);
    this.visualOverlays.push(overlay);
  }

  clearVisualOverlay(type) {
    this.visualOverlays = this.visualOverlays.filter((entry) => entry.type !== type);
  }

  getVisualOverlays() {
    return this.visualOverlays;
  }

  getEventMarkers() {
    const markers = [];

    for (const instance of this.activeEvents) {
      for (const marker of instance.state.markers ?? []) {
        if (!marker.used) {
          markers.push(marker);
        }
      }
    }

    return markers;
  }

  getNotification() {
    if (!this.notification) {
      return null;
    }

    const duration = this.notification.duration ?? 3.5;
    const remaining = Math.max(0, this.notification.time);
    const elapsed = duration - remaining;
    const fadeIn = Math.min(1, elapsed / 0.35);
    const fadeOut = Math.min(1, remaining / 0.55);

    return {
      title: this.notification.title,
      subtitle: this.notification.subtitle,
      alpha: fadeIn * fadeOut,
    };
  }
}

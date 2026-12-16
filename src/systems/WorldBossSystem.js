import { GameConfig } from "../config/GameConfig.js";
import { randomBetween } from "../core/MathUtils.js";
import { wrappedDistanceBetween } from "../core/WorldWrap.js";
import {
  CLUE_STAGE_DEFINITIONS,
  getClueStageDefinition,
  getWarningSignType,
  getWorldBossDefinition,
  pickSignTypeForStage,
  rollWorldBossId,
} from "../config/WorldBossDefinitions.js";
import {
  COMBAT_RUN_EVENTS,
  PEACEFUL_RUN_EVENTS,
  hasBossActive,
} from "./runEvents/peacefulEvents.js";

function distanceBetween(a, b) {
  if (GameConfig.world.wrapWorld) {
    return wrappedDistanceBetween(a, b);
  }

  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clampToWorld(position) {
  if (GameConfig.world.endless) return position;
  const bounds = GameConfig.world.bounds;
  const margin = 120;

  return {
    x: Math.max(bounds.minX + margin, Math.min(bounds.maxX - margin, position.x)),
    y: Math.max(bounds.minY + margin, Math.min(bounds.maxY - margin, position.y)),
  };
}

export function isWorldBossChainBlocked(game) {
  if (game.state !== "playing") {
    return true;
  }

  if (game.subBiomeSystem?.isActive?.()) {
    return true;
  }

  if (hasBossActive(game) || game.bossActive) {
    return true;
  }

  if (game.merchantOffers || game.shrineBlessings || game.clanEncounter || game.rescueEvent) {
    return true;
  }

  const director = game.spawner?.getRunDirector?.();

  if (!director) {
    return false;
  }

  return director.activeEvents.some(
    (event) => COMBAT_RUN_EVENTS.has(event.id) || PEACEFUL_RUN_EVENTS.has(event.id),
  );
}

export class WorldBossSystem {
  constructor(worldBossJournalSystem) {
    this.journal = worldBossJournalSystem;
    this.reset();
  }

  reset() {
    this.chainStarted = false;
    this.chainComplete = false;
    this.bossId = null;
    this.currentStage = 0;
    this.signs = [];
    this.startRollTimer = 0;
    this.stageNotification = null;
    this.finalBanner = null;
    this.tintPhase = 0;
    this.nextSignId = 1;
  }

  getConfig() {
    return GameConfig.worldBosses ?? {};
  }

  isEnabled() {
    return this.getConfig().enabled !== false;
  }

  update(deltaTime, game) {
    if (!this.isEnabled() || game.state !== "playing") {
      return;
    }

    this.tickNotifications(deltaTime);

    if (!this.chainStarted) {
      this.updateStartRoll(deltaTime, game);
      return;
    }

    if (this.chainComplete) {
      return;
    }

    if (isWorldBossChainBlocked(game)) {
      return;
    }

    this.tintPhase += deltaTime;
    this.updateSignDiscovery(game);
    this.tryAdvanceStage(game);
  }

  tickNotifications(deltaTime) {
    if (this.stageNotification) {
      this.stageNotification.time -= deltaTime;

      if (this.stageNotification.time <= 0) {
        this.stageNotification = null;
      }
    }

    if (this.finalBanner) {
      this.finalBanner.time -= deltaTime;

      if (this.finalBanner.time <= 0) {
        this.finalBanner = null;
      }
    }
  }

  updateStartRoll(deltaTime, game) {
    const config = this.getConfig();

    if (game.survivalTime < (config.minSurvivalTime ?? 480)) {
      return;
    }

    if (isWorldBossChainBlocked(game)) {
      return;
    }

    this.startRollTimer -= deltaTime;

    if (this.startRollTimer > 0) {
      return;
    }

    this.startRollTimer = config.startRollInterval ?? 18;

    if (Math.random() < (config.startChance ?? 0.14)) {
      this.beginChain(game);
    }
  }

  beginChain(game) {
    if (this.chainStarted) {
      return;
    }

    this.chainStarted = true;
    this.bossId = rollWorldBossId();
    this.enterStage(1, game);
  }

  enterStage(stage, game) {
    const stageDef = getClueStageDefinition(stage);

    if (!stageDef) {
      this.completeChain(game);
      return;
    }

    this.currentStage = stage;
    this.signs = this.spawnSignsForStage(stageDef, game);
    this.showStageNotification(stageDef);
    game.feedback?.onBiomeTransition?.();
  }

  spawnSignsForStage(stageDef, game) {
    const config = this.getConfig();
    const playerPos = game.player.position;
    const count = stageDef.signCount ?? 3;
    const minDistance = config.minSpawnDistance ?? 240;
    const maxDistance = config.maxSpawnDistance ?? 520;
    const minSeparation = config.minSignSeparation ?? 140;
    const signs = [];

    for (let index = 0; index < count; index += 1) {
      const typeId = pickSignTypeForStage(stageDef);
      const signType = getWarningSignType(typeId);
      let placed = false;

      for (let attempt = 0; attempt < 12; attempt += 1) {
        const angle = Math.random() * Math.PI * 2;
        const distance = randomBetween(minDistance, maxDistance);
        const candidate = clampToWorld({
          x: playerPos.x + Math.cos(angle) * distance,
          y: playerPos.y + Math.sin(angle) * distance,
        });

        const tooCloseToPlayer = distanceBetween(candidate, playerPos) < minDistance * 0.8;
        const tooCloseToSign = signs.some(
          (sign) => distanceBetween(candidate, sign) < minSeparation,
        );

        if (tooCloseToPlayer || tooCloseToSign) {
          continue;
        }

        signs.push({
          id: this.nextSignId++,
          type: typeId,
          stage: stageDef.stage,
          x: candidate.x,
          y: candidate.y,
          angle: angle + Math.PI * 0.5,
          discovered: false,
          discoverRadius: signType?.discoverRadius ?? 90,
        });
        placed = true;
        break;
      }

      if (!placed) {
        const fallbackAngle = (index / count) * Math.PI * 2;
        const distance = randomBetween(minDistance, maxDistance * 0.85);

        signs.push({
          id: this.nextSignId++,
          type: typeId,
          stage: stageDef.stage,
          x: playerPos.x + Math.cos(fallbackAngle) * distance,
          y: playerPos.y + Math.sin(fallbackAngle) * distance,
          angle: fallbackAngle,
          discovered: false,
          discoverRadius: signType?.discoverRadius ?? 90,
        });
      }
    }

    return signs;
  }

  updateSignDiscovery(game) {
    const playerPos = game.player.position;
    const boss = getWorldBossDefinition(this.bossId);

    for (const sign of this.signs) {
      if (sign.discovered) {
        continue;
      }

      const distance = distanceBetween(sign, playerPos);

      if (distance > sign.discoverRadius) {
        continue;
      }

      sign.discovered = true;
      const signType = getWarningSignType(sign.type);
      game.feedback?.spawnBurst?.(sign.x, sign.y, boss?.color ?? "#b06cff", 10);

      if (signType?.floatingText) {
        game.floatingLabels.push({
          text: signType.label,
          position: { x: sign.x, y: sign.y - 24 },
          velocity: { x: 0, y: -18 },
          life: 2.4,
          maxLife: 2.4,
          color: boss?.color ?? "#f0d890",
          font: "600 18px 'Source Sans 3', sans-serif",
        });
      }
    }
  }

  tryAdvanceStage(game) {
    const stageSigns = this.signs.filter((sign) => sign.stage === this.currentStage);

    if (stageSigns.length === 0 || stageSigns.some((sign) => !sign.discovered)) {
      return;
    }

    if (this.currentStage >= CLUE_STAGE_DEFINITIONS.length) {
      this.completeChain(game);
      return;
    }

    this.enterStage(this.currentStage + 1, game);
  }

  completeChain(game) {
    if (this.chainComplete) {
      return;
    }

    this.chainComplete = true;
    const boss = getWorldBossDefinition(this.bossId);
    const runNumber = (game.saveData?.campStats?.totalRuns ?? 0) + 1;

    this.journal.recordThreatSensed(this.bossId, game.saveData, game.saveSystem, runNumber);

    this.finalBanner = {
      title: "Legendary Threat Discovered",
      subtitle: boss?.name ?? "Unknown predator",
      detail: "Boss fight coming soon",
      icon: boss?.icon ?? "☠",
      color: boss?.color ?? "#ffe09a",
      time: this.getConfig().finalBannerDuration ?? 6,
      duration: this.getConfig().finalBannerDuration ?? 6,
    };

    game.feedback?.spawnBurst?.(game.player.position.x, game.player.position.y, boss?.color ?? "#b06cff", 18);
    this.scheduleBossFight(game);
  }

  /** Hook point for a future real boss encounter — no-op for now. */
  scheduleBossFight(game) {
    const boss = getWorldBossDefinition(this.bossId);

    if (!boss?.fightHandlerId) {
      return;
    }

    // Future: dispatch boss.fightHandlerId via a registry when fights ship.
    void game;
  }

  showStageNotification(stageDef) {
    const boss = getWorldBossDefinition(this.bossId);
    const duration = this.getConfig().stageNotificationDuration ?? 4.6;

    this.stageNotification = {
      title: "Omen",
      subtitle: stageDef.message,
      detail: boss ? `${boss.icon} ${boss.name} may be near` : "",
      icon: "⚠",
      color: boss?.color ?? "#c9a04d",
      time: duration,
      duration,
    };
  }

  getMarkers() {
    return this.signs.map((sign) => {
      const signType = getWarningSignType(sign.type);

      return {
        type: "worldBossSign",
        signType: sign.type,
        x: sign.x,
        y: sign.y,
        angle: sign.angle,
        discovered: sign.discovered,
        glowPhase: performance.now() * 0.002 + sign.id,
        bobPhase: sign.id * 1.7,
        size: signType?.worldSize ?? 44,
        color: getWorldBossDefinition(this.bossId)?.color ?? "#b06cff",
      };
    });
  }

  getHudNotification() {
    const active = this.finalBanner ?? this.stageNotification;

    if (!active) {
      return null;
    }

    const duration = active.duration ?? 4.5;
    const remaining = Math.max(0, active.time);
    const elapsed = duration - remaining;
    const fadeIn = Math.min(1, elapsed / 0.45);
    const fadeOut = Math.min(1, remaining / 0.75);

    return {
      ...active,
      alpha: fadeIn * fadeOut,
    };
  }

  getScreenTint() {
    if (!this.chainStarted || this.chainComplete) {
      return null;
    }

    const config = this.getConfig();
    const stageStrength = this.currentStage / Math.max(1, CLUE_STAGE_DEFINITIONS.length);
    const pulse = 0.5 + Math.sin(this.tintPhase * (config.tintPulseSpeed ?? 1.4)) * 0.5;
    const alpha = stageStrength * (config.tintMaxAlpha ?? 0.07) * (0.65 + pulse * 0.35);

    return {
      color: config.tintColor ?? "rgba(72, 36, 88, 1)",
      alpha,
    };
  }

  drawScreenTint(ctx, width, height) {
    const tint = this.getScreenTint();

    if (!tint || tint.alpha <= 0.005) {
      return;
    }

    ctx.save();
    ctx.fillStyle = tint.color;
    ctx.globalAlpha = tint.alpha;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

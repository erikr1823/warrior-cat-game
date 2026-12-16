import { courtyardPositionBlocked } from "../CourtyardNavigation.js";
import { GameConfig } from "../../config/GameConfig.js";
import { randomBetween, distanceBetween } from "../../core/MathUtils.js";
import { wrappedDistanceBetween } from "../../core/WorldWrap.js";

export const COMBAT_RUN_EVENTS = new Set(["eliteInvasion", "treasureGoblin", "bloodMoon"]);
export const PEACEFUL_RUN_EVENTS = new Set(["merchant", "shrine", "clanEncounter", "rescue"]);

export function hasBossActive(game) {
  return game.enemies.some((enemy) => enemy.isBoss && !enemy.isDead);
}

export function hasCombatEventActive(director) {
  return director.activeEvents.some((event) => COMBAT_RUN_EVENTS.has(event.id));
}

export function hasPeacefulEventActive(director) {
  return director.activeEvents.some((event) => PEACEFUL_RUN_EVENTS.has(event.id));
}

export function hasClanEncounterActive(director) {
  return director.activeEvents.some((event) => event.id === "clanEncounter");
}

export function canStartClanEncounter(director, game) {
  const config = GameConfig.clanEncounters ?? {};

  if (game.survivalTime < (config.minSurvivalTime ?? 240)) {
    return false;
  }

  if (game.state !== "playing") {
    return false;
  }

  if (hasBossActive(game)) {
    return false;
  }

  if (director.activeEvents.some((event) => event.id === "bloodMoon")) {
    return false;
  }

  if (hasPeacefulEventActive(director)) {
    return false;
  }

  if (hasClanEncounterActive(director)) {
    return false;
  }

  if (director.activeEvents.length > 0) {
    return false;
  }

  return true;
}

export function canStartPeacefulEvent(ctx) {
  if (hasBossActive(ctx.game)) {
    return false;
  }

  if (hasCombatEventActive(ctx.director)) {
    return false;
  }

  return true;
}

export function spawnPeacefulMarker(ctx, type, options = {}) {
  const angle = randomBetween(0, Math.PI * 2);
  const distance = randomBetween(options.minDistance ?? 150, options.maxDistance ?? 260);
  const marker = {
    type,
    x: ctx.game.player.position.x + Math.cos(angle) * distance,
    y: ctx.game.player.position.y + Math.sin(angle) * distance,
    radius: options.radius ?? 54,
    used: false,
    glowPhase: Math.random() * Math.PI * 2,
    bobPhase: Math.random() * Math.PI * 2,
    label: options.label,
  };

  // Find a clear approach for the whole interaction circle near buildings.
  const world = ctx.game.worldMap?.activeWorldId;
  for (let n=1; n<=12 && courtyardPositionBlocked(marker.x,marker.y,marker.radius,world); n++) {
    const direction=angle+n*Math.PI/6;
    marker.x=ctx.game.player.position.x+Math.cos(direction)*distance;
    marker.y=ctx.game.player.position.y+Math.sin(direction)*distance;
  }
  ctx.state.markers.push(marker);
  ctx.game.feedback.spawnBurst?.(marker.x, marker.y, options.sparkColor ?? "#ffe09a", 8);
  return marker;
}

export function getMarkerDistance(marker, player) {
  if (GameConfig.world.wrapWorld) {
    return wrappedDistanceBetween(marker, player.position);
  }

  return distanceBetween(marker, player.position);
}

export function tryMarkerInteraction(ctx, marker, onInteract) {
  if (!marker || marker.used) {
    return false;
  }

  const player = ctx.game.player;
  const distance = getMarkerDistance(marker, player);

  if (distance > marker.radius + player.pickupRadius) {
    return false;
  }

  marker.used = true;
  onInteract(ctx);
  return true;
}

export function updatePeacefulMarkers(ctx, deltaTime, onInteract) {
  for (const marker of ctx.state.markers ?? []) {
    marker.glowPhase = (marker.glowPhase ?? 0) + deltaTime * 3.2;
    marker.bobPhase = (marker.bobPhase ?? 0) + deltaTime * 2.4;

    if (!marker.used) {
      tryMarkerInteraction(ctx, marker, onInteract);
    }
  }
}

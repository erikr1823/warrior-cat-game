import { distanceBetween, directionBetween } from "../../core/MathUtils.js";
import { wrappedDirectionBetween, wrappedDistanceBetween } from "../../core/WorldWrap.js";
import { GameConfig } from "../../config/GameConfig.js";

export function getPickupDistance(position, playerPosition) {
  if (GameConfig.world.wrapWorld) {
    return wrappedDistanceBetween(position, playerPosition);
  }

  return distanceBetween(position, playerPosition);
}

export function getPickupDirection(position, playerPosition) {
  if (GameConfig.world.wrapWorld) {
    return wrappedDirectionBetween(position, playerPosition);
  }

  return directionBetween(position, playerPosition);
}

export function shouldMagnetizePickup(entity, player, game) {
  if (game.magnetSystem?.isBurstActive()) {
    return true;
  }

  const radiusMultiplier = game.magnetSystem?.getPickupRadiusMultiplier?.() ?? 1;
  const distance = getPickupDistance(entity.position, player.position);

  return distance <= player.magnetRadius * radiusMultiplier;
}

export function movePickupTowardPlayer(entity, deltaTime, player, game, options = {}) {
  const baseSpeed = options.baseSpeed ?? GameConfig.coins.magnetSpeed;
  const distance = getPickupDistance(entity.position, player.position);

  if (!entity.isMagnetized && !shouldMagnetizePickup(entity, player, game)) {
    return distance;
  }

  entity.isMagnetized = true;

  const direction = getPickupDirection(entity.position, player.position);
  let speed = baseSpeed;

  if (game.magnetSystem?.isBurstActive()) {
    speed = game.magnetSystem.getBurstPullSpeed(distance);
  } else if (options.accelerateNearPlayer) {
    const radius = Math.max(1, player.magnetRadius);
    speed *= 1 + (1 - Math.min(1, distance / radius)) * 0.35;
  }

  // A fast magnet must land on its target, even during a slow frame.
  if (deltaTime > 0) speed = Math.min(speed, distance/deltaTime);
  entity.velocity = entity.velocity ?? { x: 0, y: 0 };
  entity.velocity.x = direction.x * speed;
  entity.velocity.y = direction.y * speed;
  entity.position.x += entity.velocity.x * deltaTime;
  entity.position.y += entity.velocity.y * deltaTime;

  if (entity.baseY !== undefined) {
    entity.baseY = entity.position.y;
  }

  return getPickupDistance(entity.position, player.position);
}

import { GameConfig } from "../config/GameConfig.js";

/**
 * Apply final runModifiers to player combat/movement stats after all run-start bonus systems.
 */
export function syncPlayerStatsFromRunModifiers(game) {
  if (!game?.player) {
    return;
  }

  const playerConfig = GameConfig.player;
  const modifiers = game.runModifiers ?? {};

  game.player.speed = playerConfig.speed * (modifiers.moveSpeedMultiplier ?? 1);
  game.player.pickupRadius = playerConfig.pickupRadius * (modifiers.pickupRangeMultiplier ?? 1);
  game.player.magnetRadius = playerConfig.magnetRadius * (modifiers.pickupRangeMultiplier ?? 1);
}

export function createDefaultRunModifiers() {
  return {
    damageMultiplier: 1,
    xpMultiplier: 1,
    moveSpeedMultiplier: 1,
    pickupRangeMultiplier: 1,
    resourceGainMultiplier: 1,
    healingMultiplier: 1,
    attackSpeedMultiplier: 1,
    clanRepGainMultiplier: 1,
    luckBonus: 0,
    merchantDiscount: 0,
    legendaryChestBonus: 0,
  };
}

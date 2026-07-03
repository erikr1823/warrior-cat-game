import { getPlayableCatDefinition } from "../config/PlayableCatDefinitions.js";
import { syncPlayerStatsFromRunModifiers } from "./RunModifierSync.js";

export function applyCharacterToRun(game) {
  const character = getPlayableCatDefinition(game.saveData?.selectedCharacter);
  const bonuses = character.bonuses ?? {};

  game.runModifiers = game.runModifiers ?? {};
  game.runBlessingModifiers = game.runBlessingModifiers ?? {};

  if (bonuses.damageMultiplier) {
    game.runModifiers.damageMultiplier =
      (game.runModifiers.damageMultiplier ?? 1) * bonuses.damageMultiplier;
  }

  if (bonuses.moveSpeedMultiplier) {
    game.runModifiers.moveSpeedMultiplier =
      (game.runModifiers.moveSpeedMultiplier ?? 1) * bonuses.moveSpeedMultiplier;
  }

  if (bonuses.pickupRangeMultiplier) {
    game.runModifiers.pickupRangeMultiplier =
      (game.runModifiers.pickupRangeMultiplier ?? 1) * bonuses.pickupRangeMultiplier;
  }

  if (bonuses.xpMultiplier) {
    game.runModifiers.xpMultiplier = (game.runModifiers.xpMultiplier ?? 1) * bonuses.xpMultiplier;
  }

  if (bonuses.healingMultiplier) {
    game.runModifiers.healingMultiplier =
      (game.runModifiers.healingMultiplier ?? 1) + bonuses.healingMultiplier;
  }

  if (bonuses.critDamageMultiplier) {
    game.runModifiers.critDamageMultiplier =
      (game.runModifiers.critDamageMultiplier ?? 1) + bonuses.critDamageMultiplier;
  }

  if (bonuses.dodgeChanceBonus) {
    game.runModifiers.dodgeChanceBonus =
      (game.runModifiers.dodgeChanceBonus ?? 0) + bonuses.dodgeChanceBonus;
  }

  if (bonuses.luckBonus) {
    game.runModifiers.luckBonus = (game.runModifiers.luckBonus ?? 0) + bonuses.luckBonus;
  }

  if (bonuses.maxHealthMultiplier && game.player) {
    game.player.maxHealth = Math.max(1, Math.round(game.player.maxHealth * bonuses.maxHealthMultiplier));
    game.player.health = Math.min(game.player.health, game.player.maxHealth);
  }

  if (bonuses.maxHealthFlat && game.player) {
    game.player.maxHealth += bonuses.maxHealthFlat;
    game.player.health = game.player.maxHealth;
  }

  if (game.player) {
    syncPlayerStatsFromRunModifiers(game);
  }
}

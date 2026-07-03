import { applyPlayerHeal } from "./BuildFamilyEffects.js";

/**
 * Applies declarative encounter choice effects.
 * Add new effect types here as the framework grows.
 */
export function applyClanEncounterChoice(game, encounter, choice) {
  const summary = {
    reputation: [],
    coins: 0,
    messages: [],
  };

  for (const effect of choice.effects ?? []) {
    applyEncounterEffect(game, encounter, choice, effect, summary);
  }

  if (summary.reputation.length > 0 || summary.coins !== 0) {
    game.saveSystem?.save(game.saveData);
  }

  showEncounterOutcome(game, encounter, choice, summary);
  return summary;
}

function applyEncounterEffect(game, encounter, choice, effect, summary) {
  switch (effect.type) {
    case "reputation": {
      const delta = game.clanReputationSystem?.adjustReputation(
        effect.clanId,
        effect.amount,
        "clanEventComplete",
      ) ?? 0;

      if (delta !== 0) {
        summary.reputation.push({ clanId: effect.clanId, delta });
      }

      return;
    }

    case "coins": {
      const amount = Math.round(effect.amount ?? 0);
      game.coins = Math.max(0, (game.coins ?? 0) + amount);
      summary.coins += amount;

      if (amount > 0) {
        game.feedback?.onCoinCollect?.(
          game.player.position.x,
          game.player.position.y,
          amount,
        );
      }

      return;
    }

    case "heal": {
      const healAmount = Math.round(game.player.maxHealth * (effect.percent ?? 0.2));
      applyPlayerHeal(game, healAmount);
      summary.messages.push(`Restored ${healAmount} HP`);
      return;
    }

    case "buff":
      applyTimedModifier(game, effect.stat, 1 + (effect.amount ?? 0), effect.duration ?? 45);
      summary.messages.push(`Gained a temporary blessing`);
      return;

    case "curse":
      applyTimedModifier(
        game,
        effect.stat ?? "damageTakenMultiplier",
        1 + (effect.amount ?? 0.1),
        effect.duration ?? 40,
        true,
      );
      summary.messages.push(`Suffered a temporary curse`);
      return;

    case "xpBonus":
      applyTimedModifier(game, "xpMultiplier", 1 + (effect.amount ?? 0.1), effect.duration ?? 45);
      summary.messages.push(`XP bonus active`);
      return;

    case "chest": {
      const { x, y } = game.player.position;
      game.chestDropSystem?.spawn(game, x + 24, y, effect.tier ?? "common");
      summary.messages.push(`${(effect.tier ?? "common").toUpperCase()} chest dropped`);
      return;
    }

    case "merchantDiscount":
      game.runModifiers.merchantDiscount = Math.max(
        game.runModifiers.merchantDiscount ?? 0,
        effect.amount ?? 0.1,
      );
      summary.messages.push("Merchants will offer better prices");
      return;

    case "legendaryChance":
      game.runModifiers.legendaryChestBonus = Math.max(
        game.runModifiers.legendaryChestBonus ?? 0,
        effect.amount ?? 0.05,
      );
      summary.messages.push("Legendary finds feel closer...");
      return;

    case "startEvent": {
      const director = game.spawner?.getRunDirector?.();

      if (director && effect.eventId) {
        director.startEvent(effect.eventId, game);
        summary.messages.push(`Triggered ${effect.eventId}`);
      }

      return;
    }

    case "resourceMultiplier":
      applyTimedModifier(
        game,
        "resourceMultiplier",
        1 + (effect.amount ?? 0.1),
        effect.duration ?? 45,
      );
      return;

    case "nothing":
      summary.messages.push("Nothing changed");
      return;

    default:
      return;
  }
}

function applyTimedModifier(game, stat, multiplier, duration, isCurse = false) {
  if (!game.clanEncounterModifiers) {
    game.clanEncounterModifiers = [];
  }

  game.clanEncounterModifiers.push({
    stat,
    multiplier,
    duration,
    remaining: duration,
    isCurse,
  });

  applyModifierToRun(game, stat, multiplier);
}

export function updateClanEncounterModifiers(game, deltaTime) {
  if (!game.clanEncounterModifiers?.length) {
    return;
  }

  let writeIndex = 0;

  for (const modifier of game.clanEncounterModifiers) {
    modifier.remaining -= deltaTime;

    if (modifier.remaining <= 0) {
      revertModifierFromRun(game, modifier.stat, modifier.multiplier);
      continue;
    }

    game.clanEncounterModifiers[writeIndex] = modifier;
    writeIndex += 1;
  }

  game.clanEncounterModifiers.length = writeIndex;
}

function applyModifierToRun(game, stat, multiplier) {
  if (stat === "damageTakenMultiplier") {
    game.runBlessingModifiers.damageTakenMultiplier *= multiplier;
    return;
  }

  if (stat === "resourceMultiplier") {
    game.runEventResourceMultiplier = (game.runEventResourceMultiplier ?? 1) * multiplier;
    return;
  }

  if (game.runModifiers[stat] !== undefined) {
    game.runModifiers[stat] *= multiplier;
  }
}

function revertModifierFromRun(game, stat, multiplier) {
  if (stat === "damageTakenMultiplier") {
    game.runBlessingModifiers.damageTakenMultiplier /= multiplier;
    return;
  }

  if (stat === "resourceMultiplier") {
    game.runEventResourceMultiplier = (game.runEventResourceMultiplier ?? 1) / multiplier;
    return;
  }

  if (game.runModifiers[stat] !== undefined) {
    game.runModifiers[stat] /= multiplier;
  }
}

function showEncounterOutcome(game, encounter, choice, summary) {
  game.feedback?.spawnBurst?.(
    game.player.position.x,
    game.player.position.y,
    encounter.clanColor ?? "#ffe09a",
    16,
  );
  game.feedback?.audio?.play?.("chestOpen");
}

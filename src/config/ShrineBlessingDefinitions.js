import { BUILD_RELIC_IDS } from "./ChestDefinitions.js";
import { getShrineBlessingWeight } from "./RunBalanceDefinitions.js";

/**
 * Shrine blessing catalog — add entries here with apply() hooks.
 */
export const SHRINE_BLESSING_POOL = [
  {
    id: "warriorsPact",
    name: "Warrior's Pact",
    description: "Gain +20% damage.",
    risk: "Lose 10% max health.",
    rarity: "epic",
    icon: "⚔",
    weight: 1,
  },
  {
    id: "scholarsBoon",
    name: "Scholar's Boon",
    description: "Gain +25% XP from shards.",
    risk: "Enemies move 10% faster.",
    rarity: "rare",
    icon: "📜",
    weight: 1.1,
  },
  {
    id: "relicSummons",
    name: "Relic Summons",
    description: "Gain a rare build relic.",
    risk: "Triggers an Elite Invasion.",
    rarity: "legendary",
    icon: "☽",
    weight: 0.55,
  },
  {
    id: "moonsBargain",
    name: "Moon's Bargain",
    description: "Fully restore HP.",
    risk: "Blood Moon begins immediately.",
    rarity: "legendary",
    icon: "🌑",
    weight: 0.5,
  },
  {
    id: "huntersMark",
    name: "Hunter's Mark",
    description: "Critical hits become easier.",
    risk: "You take 12% more damage.",
    rarity: "rare",
    icon: "🎯",
    weight: 0.95,
  },
  {
    id: "gildedTithe",
    name: "Gilded Tithe",
    description: "Gain a pile of memory coins.",
    risk: "Enemies hit harder for 60s.",
    rarity: "epic",
    icon: "◎",
    weight: 0.85,
  },
];

export function rollShrineBlessings(count = 3, survivalTime = 0) {
  const pool = [...SHRINE_BLESSING_POOL].map((entry) => ({
    ...entry,
    weight: getShrineBlessingWeight(entry.id, entry.weight ?? 1, survivalTime),
  }));
  const blessings = [];

  while (blessings.length < count && pool.length > 0) {
    const total = pool.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = Math.random() * total;
    let pickedIndex = pool.length - 1;

    for (let index = 0; index < pool.length; index += 1) {
      roll -= pool[index].weight;

      if (roll <= 0) {
        pickedIndex = index;
        break;
      }
    }

    blessings.push({ ...pool.splice(pickedIndex, 1)[0] });
  }

  return blessings;
}

export function applyShrineBlessing(game, blessingId) {
  const blessing = SHRINE_BLESSING_POOL.find((entry) => entry.id === blessingId);

  if (!blessing) {
    return;
  }

  game.shrineBlessingTimers = game.shrineBlessingTimers ?? [];

  switch (blessingId) {
    case "warriorsPact":
      game.runModifiers.damageMultiplier *= 1.2;
      game.player.maxHealth = Math.max(1, Math.round(game.player.maxHealth * 0.9));
      game.player.health = Math.min(game.player.health, game.player.maxHealth);
      break;
    case "scholarsBoon":
      game.runModifiers.xpMultiplier *= 1.25;
      game.runBlessingModifiers.enemySpeedMultiplier =
        (game.runBlessingModifiers.enemySpeedMultiplier ?? 1) * 1.1;
      break;
    case "relicSummons": {
      const unowned = BUILD_RELIC_IDS.filter((id) => !game.passiveSystem.ownsPassive(id));
      const relicId = unowned[Math.floor(Math.random() * unowned.length)] ?? BUILD_RELIC_IDS[0];
      game.passiveSystem.addPassive(relicId, game);
      endPeacefulEventAndStart(game, "eliteInvasion");
      break;
    }
    case "moonsBargain":
      game.player.health = game.player.maxHealth;
      endPeacefulEventAndStart(game, "bloodMoon");
      break;
    case "huntersMark":
      game.runBlessingModifiers.critThresholdBonus = 0.08;
      game.runBlessingModifiers.damageTakenMultiplier =
        (game.runBlessingModifiers.damageTakenMultiplier ?? 1) * 1.12;
      break;
    case "gildedTithe": {
      const intensity = game.spawner?.getRunDirector?.().getIntensity(game.survivalTime) ?? 1;
      const coins = Math.round(35 + intensity * 18);
      game.coins += coins;
      game.shrineBlessingTimers.push({
        id: "gildedTithe",
        timeRemaining: 60,
        enemyDamageMultiplier: 1.18,
      });
      break;
    }
    default:
      break;
  }

  game.feedback.spawnBurst?.(game.player.position.x, game.player.position.y, "#b06cff", 16);
}

export function updateShrineBlessingTimers(game, deltaTime) {
  const timers = game.shrineBlessingTimers ?? [];
  let damageBonus = 1;

  for (let index = timers.length - 1; index >= 0; index -= 1) {
    const timer = timers[index];
    timer.timeRemaining -= deltaTime;
    damageBonus = Math.max(damageBonus, timer.enemyDamageMultiplier ?? 1);

    if (timer.timeRemaining <= 0) {
      timers.splice(index, 1);
    }
  }

  game.runBlessingModifiers.enemyDamageMultiplier = damageBonus;
}

function endPeacefulEventAndStart(game, combatEventId) {
  const director = game.spawner?.getRunDirector?.();

  if (!director) {
    return;
  }

  const shrineId = game.shrineEventInstanceId;

  if (shrineId != null) {
    director.endEventInstance(shrineId, game);
    game.shrineEventInstanceId = null;
    game.shrineBlessings = null;
    game.state = "playing";
  }

  director.startEvent(combatEventId, game);
}

import { getPassiveDefinition } from "./PassiveDefinitions.js";
import { getWeaponDefinition } from "./WeaponDefinitions.js";
import { BUILD_RELIC_IDS } from "./ChestDefinitions.js";
import { getMerchantOfferWeight } from "./RunBalanceDefinitions.js";
import { applyPlayerHeal } from "../systems/BuildFamilyEffects.js";

/**
 * Merchant catalog — add entries here; costs scale via getMerchantCost().
 */
export const MERCHANT_OFFER_POOL = [
  {
    id: "relicUpgrade",
    name: "Relic Polish",
    description: "Rank up a relic you already own.",
    rarity: "rare",
    icon: "✦",
    baseCost: 28,
    weight: 1.4,
  },
  {
    id: "abilityUpgrade",
    name: "Tool Tuning",
    description: "Rank up one of your equipped tools.",
    rarity: "rare",
    icon: "📖",
    baseCost: 32,
    weight: 1.3,
  },
  {
    id: "healing",
    name: "Restorative Tea",
    description: "Restore a large burst of HP.",
    rarity: "common",
    icon: "♥",
    baseCost: 18,
    weight: 1.2,
  },
  {
    id: "magnet",
    name: "Recall Magnet",
    description: "Recall XP, coins and the nearest chest in range.",
    rarity: "rare",
    icon: "🧲",
    baseCost: 36,
    weight: 0.9,
  },
  {
    id: "rareChest",
    name: "Sealed Rare Chest",
    description: "A rare catalog chest appears at your feet.",
    rarity: "epic",
    icon: "📦",
    baseCost: 55,
    weight: 0.75,
  },
  {
    id: "legendaryChance",
    name: "Mythic Curio",
    description: "Chance at a legendary build relic.",
    rarity: "legendary",
    icon: "☀",
    baseCost: 72,
    weight: 0.45,
  },
];

export function getMerchantCost(offer, game) {
  const floor = game.spawner?.getRunDirector?.().getFloor(game.survivalTime) ?? 1;
  const minutes = game.survivalTime / 60;
  const scale = 1 + (floor - 1) * 0.14 + Math.max(0, minutes - 3) * 0.06;
  return Math.round((offer.baseCost ?? 25) * scale);
}

export function canAffordOffer(game, cost) {
  return (game.coins ?? 0) >= cost;
}

export function rollMerchantOffers(game, count = 3) {
  const pool = MERCHANT_OFFER_POOL.map((entry) => ({
    ...entry,
    weight: getMerchantOfferWeight(entry.id, entry.weight ?? 1, game.survivalTime ?? 0),
  }));
  const offers = [];

  while (offers.length < count && pool.length > 0) {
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

    const template = pool.splice(pickedIndex, 1)[0];
    const cost = getMerchantCost(template, game);

    offers.push({
      ...template,
      cost,
      canAfford: canAffordOffer(game, cost),
      resolvedTarget: resolveOfferTarget(game, template.id),
    });
  }

  return offers;
}

function resolveOfferTarget(game, offerId) {
  if (offerId === "relicUpgrade") {
    const ids = game.passiveSystem
      .getAvailablePassiveChoices()
      .filter((c) => c.type === "passiveUpgrade")
      .map((c) => c.passiveId);

    return ids[Math.floor(Math.random() * ids.length)] ?? null;
  }

  if (offerId === "abilityUpgrade") {
    const ids = game.weaponSystem
      .getAvailableWeaponChoices()
      .filter((c) => c.type === "weaponUpgrade")
      .map((c) => c.weaponId);

    return ids[Math.floor(Math.random() * ids.length)] ?? null;
  }

  return null;
}

export function canPurchaseOffer(game, offer) {
  if (offer.purchased || !canAffordOffer(game, offer.cost)) {
    return false;
  }

  if (offer.id === "relicUpgrade" && !offer.resolvedTarget) {
    return false;
  }

  if (offer.id === "abilityUpgrade" && !offer.resolvedTarget) {
    return false;
  }

  return true;
}

export function applyMerchantOffer(game, offer) {
  if (!canPurchaseOffer(game, offer)) {
    return false;
  }

  game.coins -= offer.cost;

  switch (offer.id) {
    case "relicUpgrade":
      if (offer.resolvedTarget) {
        game.passiveSystem.levelUpPassive(offer.resolvedTarget, game);
      }
      break;
    case "abilityUpgrade":
      if (offer.resolvedTarget) {
        game.weaponSystem.levelUpWeapon(offer.resolvedTarget);
      }
      break;
    case "healing": {
      const amount = Math.round(game.player.maxHealth * 0.35 + 20);
      applyPlayerHeal(game, amount);
      break;
    }
    case "magnet":
      game.magnetSystem.activateBurst(game);
      game.feedback.onMagnetPickup?.(game.player.position.x, game.player.position.y);
      break;
    case "rareChest":
      game.chestDropSystem.spawn(game, game.player.position.x, game.player.position.y, "rare");
      break;
    case "legendaryChance": {
      const unowned = BUILD_RELIC_IDS.filter((id) => !game.passiveSystem.ownsPassive(id));

      if (unowned.length > 0 && Math.random() < 0.62) {
        const relicId = unowned[Math.floor(Math.random() * unowned.length)];
        game.passiveSystem.addPassive(relicId, game);
        game.passiveSystem.levelUpPassive(relicId, game);
      } else {
        const owned = BUILD_RELIC_IDS.filter((id) => game.passiveSystem.ownsPassive(id));
        const relicId = owned[Math.floor(Math.random() * owned.length)] ?? "firePaw";
        game.passiveSystem.levelUpPassive(relicId, game);
        game.passiveSystem.levelUpPassive(relicId, game);
      }

      break;
    }
    default:
      break;
  }

  game.feedback.onCoinCollect?.(game.player.position.x, game.player.position.y, -offer.cost);
  return true;
}

export function enrichOfferDescription(offer) {
  if (offer.id === "relicUpgrade" && offer.resolvedTarget) {
    const def = getPassiveDefinition(offer.resolvedTarget);
    return `${offer.description} (${def?.name ?? offer.resolvedTarget})`;
  }

  if (offer.id === "abilityUpgrade" && offer.resolvedTarget) {
    const def = getWeaponDefinition(offer.resolvedTarget);
    return `${offer.description} (${def?.name ?? offer.resolvedTarget})`;
  }

  return offer.description;
}

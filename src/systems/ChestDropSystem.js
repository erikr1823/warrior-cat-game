import { getPickupDistance } from "./pickups/PickupMagnet.js";
import { Chest } from "../entities/Chest.js";
import { CoinPickup } from "../entities/CoinPickup.js";
import { XPGem } from "../entities/XPGem.js";
import {
  CHEST_DROP_SOURCES,
  getChestTier,
  rollChestTier,
} from "../config/ChestDefinitions.js";
import { GameConfig } from "../config/GameConfig.js";

export class ChestDropSystem {
  nextEliteChest = 0;

  spawn(game, x, y, tier = "common") {
    game.chests.push(new Chest(x, y, tier));
    const tierDef = getChestTier(tier);
    game.feedback.onChestSpawn?.(x, y, tierDef);
    return true;
  }

  tryDrop(game, x, y, sourceKey) {
    const source = CHEST_DROP_SOURCES[sourceKey];

    if (!source) {
      return false;
    }

    if (source.guaranteed) {
      return this.spawn(game, x, y, source.tier ?? "common");
    }

    if (sourceKey === "elite" && game.survivalTime < this.nextEliteChest) return false;
    const chance = (game.nightmare ? source.nightmareChance : null) ?? source.chance ?? source.chestChance ?? 0;

    const rate = sourceKey==="elite" && game.combat ? chance*.53 : chance;
    if (Math.random() >= rate) {
      return false;
    }

    const tier = source.tier ?? rollChestTier(source.tierRoll ?? { common: 1 });
    // Avoid a screen full of overlapping rewards in long elite waves.
    // Keep boss, event and treasure goblin drops independent of this limit.
    if (sourceKey === "elite") {
      let nearby = 0;
      const origin = {x, y};
      for (const chest of game.chests) {
        if (chest.isDead || getPickupDistance(origin, chest.position) > 800) continue;
        if (++nearby >= 2) {
          game.coinPickups.push(new CoinPickup(x, y, tier === "rare" ? 15 : 8));
          return false;
        }
      }
      this.nextEliteChest = game.survivalTime + (game.combat ? 20 : source.cooldown);
    }
    return this.spawn(game, x, y, tier);
  }

  dropBoss(game, x, y) {
    return this.spawn(game, x, y, CHEST_DROP_SOURCES.boss.tier);
  }

  dropEventComplete(game, eventId) {
    const source = CHEST_DROP_SOURCES[`${eventId}Complete`] ?? CHEST_DROP_SOURCES[eventId];

    if (!source) {
      return false;
    }

    const player = game.player;

    if (source.guaranteed) {
      return this.spawn(game, player.position.x, player.position.y, source.tier);
    }

    // Roll once. A failed event roll always yields its resource burst.
    if (source.resourceBurst) {
      if (Math.random() < source.chestChance) {
        return this.spawn(game, player.position.x, player.position.y, rollChestTier(source.tierRoll));
      }
      this.spawnResourceBurst(game, player.position.x, player.position.y);
      return false;
    }

    return this.tryDrop(game, player.position.x, player.position.y, `${eventId}Complete`);
  }

  spawnResourceBurst(game, x, y) {
    const intensity = game.spawner?.getRunDirector?.().getIntensity(game.survivalTime) ?? 1;
    const coinAmount = Math.max(8, Math.round(12 + intensity * 4));

    game.coinPickups.push(new CoinPickup(x, y, coinAmount));

    for (let index = 0; index < 4; index += 1) {
      const angle = (Math.PI * 2 * index) / 4;
      const tier = index % 2 === 0 ? "green" : "small";
      game.xpGems.push(
        new XPGem(
          x + Math.cos(angle) * 28,
          y + Math.sin(angle) * 28,
          tier,
        ),
      );
    }

    game.feedback.spawnBurst?.(x, y, "#ff5c5c", 12);
  }
}

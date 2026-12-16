import { RUN_BALANCE } from "../config/RunBalanceDefinitions.js";
import { applyShrineBlessing } from "../config/ShrineBlessingDefinitions.js";
import { XPGem } from "../entities/XPGem.js";
import { CoinPickup } from "../entities/CoinPickup.js";

export class RunMilestoneSystem {
  constructor() {
    this.claimed = new Set();
    this.notification = null;
  }

  reset() {
    this.claimed.clear();
    this.notification = null;
  }

  update(deltaTime, game) {
    if (game.state !== "playing") {
      return;
    }

    this.tickNotification(deltaTime);

    for (const milestone of RUN_BALANCE.milestones) {
      const key = milestone.id;
      const triggerTime = milestone.minute * 60;

      if (this.claimed.has(key) || game.survivalTime < triggerTime) {
        continue;
      }

      this.claimed.add(key);
      this.grantReward(game, milestone);
      this.notification = {
        title: milestone.title,
        subtitle: milestone.subtitle,
        time: RUN_BALANCE.milestoneNotificationDuration,
        duration: RUN_BALANCE.milestoneNotificationDuration,
      };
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

  getNotification() {
    if (!this.notification) {
      return null;
    }

    const duration = this.notification.duration ?? 4;
    const remaining = Math.max(0, this.notification.time);
    const elapsed = duration - remaining;

    return {
      title: this.notification.title,
      subtitle: this.notification.subtitle,
      alpha: Math.min(1, elapsed / 0.45) * Math.min(1, remaining / 0.7),
    };
  }

  grantReward(game, milestone) {
    const player = game.player;
    const x = player.position.x;
    const y = player.position.y;

    switch (milestone.reward) {
      case "commonChest":
        game.chestDropSystem.spawn(game, x, y, "common");
        this.spawnXpBurst(game, x, y, 3, "small");
        break;
      case "rareChest":
        game.chestDropSystem.spawn(game, x, y, "rare");
        game.coinPickups.push(new CoinPickup(x + 12, y, 20));
        break;
      case "epicOrEvolution":
        game.chestDropSystem.spawn(game, x, y, Math.random() < 0.35 ? "epic" : "rare");
        game.runModifiers.evolutionChanceBonus =
          (game.runModifiers.evolutionChanceBonus ?? 0) + 0.08;
        this.spawnXpBurst(game, x, y, 4, "green");
        break;
      case "legendaryBlessing":
        if (Math.random() < 0.55) {
          applyShrineBlessing(game, "relicSummons");
          game.feedback.spawnBurst(x, y, "#ffe09a", 22);
        } else {
          game.chestDropSystem.spawn(game, x, y, "boss");
        }
        break;
      default:
        break;
    }

    game.feedback.onLevelUp?.();
  }

  spawnXpBurst(game, x, y, count, tier) {
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count;
      game.xpGems.push(
        new XPGem(
          x + Math.cos(angle) * 32,
          y + Math.sin(angle) * 32,
          tier,
        ),
      );
    }
  }
}

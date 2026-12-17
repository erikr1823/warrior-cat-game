import { restoreTown } from "./Kingdom.js";
import { GameConfig } from "../config/GameConfig.js";
import { XPGem } from "../entities/XPGem.js";
import { CoinPickup } from "../entities/CoinPickup.js";
import { Chest } from "../entities/Chest.js";
import { getChestTier } from "../config/ChestDefinitions.js";
import { CHEST_DROP_SOURCES } from "../config/ChestDefinitions.js";

export class BossRewardSystem {
  grantDefeatRewards(game, enemy) {
    game.bossDefeatedCount += 1;
    if(enemy.guardian&&!enemy.isEcho)game.combat?.roads?.victory(game,enemy);
    const restored = enemy.isEcho ? null : restoreTown(game, enemy);
    game.spawner.getBossDirector().onBossDefeated(enemy, restored);

    const { x, y } = enemy.position;
    this.spawnLootExplosion(game, x, y);
    this.spawnBonusResources(game, x, y);
    if(enemy.isEcho && game.campaign){
      game.campaign.clearEcho(game);
    }else if(game.campaign?.guardian===enemy){
      game.campaign.won=true;
      game.player.invincibilityTime=3;
    }else this.dropBossChest(game, x, y);
    this.spawnGuaranteedMagnet(game, x, y);
    this.playDefeatFeel(game);

    game.feedback?.onBossDefeated(enemy);
    game.clanReputationSystem?.grantFromSource("bossDefeated", {}, game.saveSystem);
    game.questSystem?.onBossDefeated();
  }

  spawnLootExplosion(game, x, y) {
    const burstCount = GameConfig.bosses?.defeatParticleCount ?? 28;
    game.feedback?.spawnBurst(x, y, "#ffe09a", burstCount);
    game.feedback?.spawnBurst(x, y, "#ff6a4a", Math.round(burstCount * 0.6));
  }

  spawnBonusResources(game, x, y) {
    const bonusOrbs = game.combat ? Math.ceil(this.getScaledBonusOrbs(game)*.5) : this.getScaledBonusOrbs(game);
    const coinAmount = this.getScaledCoinAmount(game);

    for (let index = 0; index < bonusOrbs; index += 1) {
      const angle = (Math.PI * 2 * index) / bonusOrbs;
      const tier = index % 3 === 0 ? "red" : index % 2 === 0 ? "green" : "small";
      game.xpGems.push(
        new XPGem(
          x + Math.cos(angle) * (34 + index * 2),
          y + Math.sin(angle) * (34 + index * 2),
          tier,
        ),
      );
    }

    game.coinPickups.push(new CoinPickup(x + 18, y + 12, coinAmount));

    if (!game.combat && game.bossDefeatedCount === 1 && GameConfig.bosses?.firstKillGuaranteedChest) {
      game.chestDropSystem.spawn(game, x - 40, y + 8, "rare");
    }
  }

  dropBossChest(game, x, y) {
    const tier = CHEST_DROP_SOURCES.boss.tier ?? "boss";
    const chest = new Chest(x, y, tier);
    chest.bonusRewards = this.rollBossChestBonuses(game);
    game.chests.push(chest);

    const tierDef = getChestTier(tier);
    game.feedback?.onChestSpawn(x, y, tierDef);
  }

  rollBossChestBonuses(game) {
    const config = GameConfig.bosses?.rewards ?? {};
    const bonuses = [];

    if (
      Math.random() < (config.legendaryRelicChance ?? 0.28) + (game.runModifiers?.legendaryChestBonus ?? 0) + (game.runModifiers?.bossRewardQualityBonus ?? 0)
      && game.chestRewardSystem.canOfferKind(game, "legendaryRelic")
    ) {
      const reward = game.chestRewardSystem.buildLegendaryRelicReward(game, getChestTier("boss"));

      if (reward) {
        bonuses.push(reward);
      }
    }

    if (
      Math.random()
        < (config.buildEvolutionChance ?? 0.22)
          + (game.runModifiers?.evolutionChanceBonus ?? 0)
          + (game.runModifiers?.bossRewardQualityBonus ?? 0) * 0.5
      && game.chestRewardSystem.canOfferKind(game, "buildEvolution")
    ) {
      const reward = game.chestRewardSystem.buildRelicEvolutionReward(game, getChestTier("boss"));

      if (reward?.type === "buildEvolution") {
        bonuses.push(reward);
      }
    }

    return bonuses;
  }

  spawnGuaranteedMagnet(game, x, y) {
    const offsetX = (Math.random() - 0.5) * 36;
    const offsetY = (Math.random() - 0.5) * 36;
    game.magnetSystem.trySpawn(game, x + offsetX, y + offsetY, "boss");
  }

  playDefeatFeel(game) {
    game.startScreenShake(
      GameConfig.feedback?.screenShakeBossAmount ?? 12,
      GameConfig.feedback?.screenShakeBossDuration ?? 0.35,
    );
  }

  getScaledBonusOrbs(game) {
    const base = GameConfig.bosses?.bonusXpOrbs ?? 6;
    const levelBonus = Math.floor((game.player.level - 1) / 4);
    const timeBonus = Math.floor(game.survivalTime / 180);
    return base + levelBonus + timeBonus;
  }

  getScaledCoinAmount(game) {
    const base = GameConfig.coins?.bossDropAmount ?? 25;
    const floor = game.spawner?.getRunDirector?.().getFloor(game.survivalTime) ?? 1;
    return Math.round(base * (1 + (floor - 1) * 0.08));
  }
}

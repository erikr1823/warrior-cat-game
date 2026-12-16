import { CLAN_IDS } from "../config/ClanDefinitions.js";

/**
 * Builds run-end summary and calculates persistent meta rewards.
 */
export class RunResultsSystem {
  constructor(metaCurrencySystem, relicCollectionSystem) {
    this.metaCurrencySystem = metaCurrencySystem;
    this.relicCollectionSystem = relicCollectionSystem;
  }

  finalize(game) {
    const tracker = game.runTracker ?? {};
    const floorReached = game.spawner?.getRunDirector?.().getFloor(game.survivalTime) ?? 1;
    const weapons = game.weaponSystem.getOwnedWeaponSummary().map((weapon) => weapon.name);
    const questsCompleted = game.questSystem?.finished?.length ?? tracker.questsCompleted ?? 0;

    const repEarned = this.calculateRepEarned(game, tracker);
    const rewards = this.calculatePersistentRewards(game, {
      floorReached,
      questsCompleted,
      tracker,
    });

    const summary = {
      survivalTime: game.survivalTime,
      finalLevel: game.finalLevel ?? game.player.level,
      killCount: game.killCount,
      masteryEarned: tracker.masteryEarned ?? 0,
      restorations: tracker.restorations ?? [],
      eliteKills: tracker.eliteKills ?? game.questSystem?.stats?.eliteKills ?? 0,
      bossDefeatedCount: game.bossDefeatedCount,
      damageDealt: Math.round(tracker.damageDealt ?? 0),
      damageTaken: Math.round(tracker.damageTaken ?? 0),
      coinsEarned: game.coins,
      startingCoinBonus: game.startingCoinBonus,
      totalCoins: game.saveData.totalCoins,
      chestsOpened: tracker.chestsOpened ?? game.questSystem?.stats?.chestsOpened ?? 0,
      questsCompleted,
      clanEncountersCompleted: tracker.clanEncountersCompleted ?? 0,
      evolutions: [...game.runEvolutions],
      weapons,
      floorReached,
      repEarned,
      spiritShardsEarned: rewards.spiritShards,
      ancientBonesEarned: rewards.ancientBones,
      reputationEarnedTotal: Object.values(repEarned).reduce((sum, value) => sum + value, 0),
      rarestRelicFound: this.relicCollectionSystem.getRarestRelicFound(game),
    };

    return { summary, rewards };
  }

  calculateRepEarned(game, tracker) {
    const earned = {};
    const baseline = tracker.repBaseline ?? {};

    for (const clanId of CLAN_IDS) {
      const current = game.clanReputationSystem?.getReputation(clanId) ?? 0;
      const delta = Math.max(0, current - (baseline[clanId] ?? 0));
      earned[clanId] = delta;
    }

    return earned;
  }

  calculatePersistentRewards(game, context) {
    const { floorReached, questsCompleted, tracker } = context;
    const killCount = game.killCount ?? 0;
    const bosses = game.bossDefeatedCount ?? 0;

    const spiritShards = Math.floor(
      killCount * 0.12
      + bosses * 35
      + floorReached * 6
      + questsCompleted * 15
      + (tracker.chestsOpened ?? 0) * 4
      + Math.min(120, Math.floor((game.survivalTime ?? 0) / 30)),
    );

    const ancientBones = (bosses >= 1 ? 1 : 0) + (bosses >= 3 ? 1 : 0);

    return {
      spiritShards: Math.max(5, game.nightmare ? Math.floor(spiritShards * 1.5) : spiritShards),
      ancientBones,
    };
  }

  applyRewards(game, rewards) {
    this.metaCurrencySystem.add("spiritShards", rewards.spiritShards, game.saveSystem);

    if (rewards.ancientBones > 0) {
      this.metaCurrencySystem.add("ancientBones", rewards.ancientBones, game.saveSystem);
    }

    game.saveSystem.save(game.saveData);
  }
}

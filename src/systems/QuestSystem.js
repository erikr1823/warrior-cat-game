import {
  QUEST_DEFINITIONS,
  QUEST_IDS,
  getQuestDefinition,
  getQuestRarity,
} from "../config/QuestDefinitions.js";
import { CLAN_RANKS } from "../config/ClanRankDefinitions.js";

const MAX_ACTIVE_QUESTS = 5;
const STARTING_QUEST_COUNT = 3;
const QUESTS_AFTER_BOSS = 1;
const RECENT_HISTORY_LIMIT = 24;
const RECENT_REPEAT_PENALTY = 0.12;

function createDefaultStats() {
  return {
    killCount: 0,
    eliteKills: 0,
    critCount: 0,
    enemiesBurned: 0,
    enemiesFrozen: 0,
    bossFlawlessKills: 0,
    bossKills: 0,
    chestsOpened: 0,
    xpCollected: 0,
    merchantVisits: 0,
    shrineVisits: 0,
    thunderRepEarned: 0,
    shadowEncounters: 0,
    clanRefusals: 0,
    lowHpSeconds: 0,
    bloodMoonsSurvived: 0,
    dashCount: 0,
    peakCoins: 0,
    coinsSpent: 0,
    merchantPurchases: 0,
  };
}

function createDefaultQuestMeta() {
  return {
    ancientBones: 0,
    evolutionPoints: 0,
    unlockProgress: 0,
  };
}

function createDefaultQuestHistory() {
  return {
    recentIds: [],
  };
}

export function normalizeQuestMeta(meta) {
  const defaults = createDefaultQuestMeta();
  const source = meta ?? {};

  return {
    ancientBones: Number.isFinite(source.ancientBones) ? Math.max(0, Math.floor(source.ancientBones)) : 0,
    evolutionPoints: Number.isFinite(source.evolutionPoints) ? Math.max(0, Math.floor(source.evolutionPoints)) : 0,
    unlockProgress: Number.isFinite(source.unlockProgress) ? Math.max(0, Math.floor(source.unlockProgress)) : 0,
  };
}

export function normalizeQuestHistory(history) {
  const recentIds = Array.isArray(history?.recentIds)
    ? history.recentIds.filter((id) => typeof id === "string").slice(-RECENT_HISTORY_LIMIT)
    : [];

  return { recentIds };
}

export class QuestSystem {
  constructor(game) {
    this.game = game;
    this.active = [];
    this.finished = [];
    this.completionAnimations = [];
    this.stats = createDefaultStats();
    this.runRepBaseline = {};
    this.bossFightDamageTaken = false;
    this.pendingRewardToasts = [];
  }

  bindSaveData(saveData) {
    if (!saveData.questMeta) {
      saveData.questMeta = createDefaultQuestMeta();
    } else {
      saveData.questMeta = normalizeQuestMeta(saveData.questMeta);
    }

    if (!saveData.questHistory) {
      saveData.questHistory = createDefaultQuestHistory();
    } else {
      saveData.questHistory = normalizeQuestHistory(saveData.questHistory);
    }
  }

  resetForRun() {
    this.active = [];
    this.finished = [];
    this.completionAnimations = [];
    this.stats = createDefaultStats();
    this.bossFightDamageTaken = false;
    this.pendingRewardToasts = [];
    this.captureRepBaseline();
    this.generateQuests(STARTING_QUEST_COUNT);
  }

  captureRepBaseline() {
    const saveData = this.game.saveData;

    this.runRepBaseline = { ...(saveData?.clanReputation ?? {}) };
  }

  onRunEnd() {
    const completedIds = [
      ...this.finished.map((entry) => entry.id),
      ...this.active.filter((entry) => entry.completed).map((entry) => entry.id),
    ];

    if (completedIds.length === 0) {
      return;
    }

    const history = this.game.saveData.questHistory ?? createDefaultQuestHistory();
    history.recentIds = [...history.recentIds, ...completedIds].slice(-RECENT_HISTORY_LIMIT);
    this.game.saveData.questHistory = history;
    this.game.saveSystem?.save(this.game.saveData);
  }

  generateQuests(count) {
    const slots = Math.max(0, MAX_ACTIVE_QUESTS - this.active.length);
    const toAdd = Math.min(count, slots);

    if (toAdd <= 0) {
      return;
    }

    const picked = this.rollQuestIds(toAdd);

    for (const id of picked) {
      this.active.push({ id, completed: false, completedAt: 0 });
    }
  }

  rollQuestIds(count) {
    const excluded = new Set(this.active.map((entry) => entry.id));
    const recentIds = this.game.saveData?.questHistory?.recentIds ?? [];
    const recentCounts = new Map();

    for (const id of recentIds) {
      recentCounts.set(id, (recentCounts.get(id) ?? 0) + 1);
    }

    const candidates = QUEST_IDS.filter((id) => {
      if (excluded.has(id)) {
        return false;
      }

      const def = QUEST_DEFINITIONS[id];

      if (!def) {
        return false;
      }

      if (def.requiresFamilies?.length && !this.hasRequiredFamilies(def.requiresFamilies)) {
        return false;
      }

      if (def.objective?.type === "clanRank") {
        const rep = this.game.clanReputationSystem?.getReputation(def.objective.clanId) ?? 0;
        const target = CLAN_RANKS.find((rank) => rank.id === def.objective.rankId);

        if (target && rep >= target.minReputation) {
          return false;
        }
      }

      return true;
    });

    const picked = [];

    for (let index = 0; index < count && candidates.length > 0; index += 1) {
      const weights = candidates.map((id) => {
        const def = QUEST_DEFINITIONS[id];
        const rarity = getQuestRarity(def.rarity);
        let weight = rarity.weight;

        if (recentCounts.get(id) >= 2) {
          weight *= RECENT_REPEAT_PENALTY;
        } else if (recentCounts.get(id) === 1) {
          weight *= 0.45;
        }

        return weight;
      });

      const total = weights.reduce((sum, value) => sum + value, 0);
      let roll = Math.random() * total;
      let chosenIndex = 0;

      for (let candidateIndex = 0; candidateIndex < weights.length; candidateIndex += 1) {
        roll -= weights[candidateIndex];

        if (roll <= 0) {
          chosenIndex = candidateIndex;
          break;
        }
      }

      const id = candidates.splice(chosenIndex, 1)[0];
      picked.push(id);
      excluded.add(id);
    }

    return picked;
  }

  hasRequiredFamilies(families) {
    const game = this.game;
    const ownedFamilies = new Set();

    for (const passive of game.passiveSystem?.getOwnedPassiveSummary?.() ?? []) {
      for (const family of passive.families ?? []) {
        ownedFamilies.add(family);
      }
    }

    for (const weapon of game.weaponSystem?.getOwnedWeaponSummary?.() ?? []) {
      for (const family of weapon.families ?? []) {
        ownedFamilies.add(family);
      }
    }

    return families.some((family) => ownedFamilies.has(family));
  }

  incrementStat(key, amount = 1) {
    if (!Number.isFinite(this.stats[key])) {
      this.stats[key] = 0;
    }

    this.stats[key] += amount;
  }

  onCrit() {
    this.incrementStat("critCount");
  }

  onEliteKill() {
    this.incrementStat("eliteKills");
  }

  onEnemyBurned() {
    this.incrementStat("enemiesBurned");
  }

  onEnemyFrozen() {
    this.incrementStat("enemiesFrozen");
  }

  onChestOpened() {
    this.incrementStat("chestsOpened");
  }

  onXpCollected(amount) {
    this.incrementStat("xpCollected", Math.max(0, Math.floor(amount)));
  }

  onMerchantDiscovered() {
    this.incrementStat("merchantVisits");
  }

  onShrineDiscovered() {
    this.incrementStat("shrineVisits");
  }

  onMerchantPurchase(cost = 0) {
    this.incrementStat("merchantPurchases");

    if (cost > 0) {
      this.onCoinsSpent(cost);
    }
  }

  onCoinsSpent(amount) {
    this.incrementStat("coinsSpent", Math.max(0, Math.floor(amount)));
  }

  onDash() {
    this.incrementStat("dashCount");
  }

  onClanEncounterResolved(encounter, choice, { refused = false } = {}) {
    if (refused) {
      this.incrementStat("clanRefusals");
      return;
    }

    if (encounter?.clanId === "shadowClan") {
      this.incrementStat("shadowEncounters");
    }
  }

  onBloodMoonSurvived() {
    this.incrementStat("bloodMoonsSurvived");
  }

  onBossSpawned() {
    this.bossFightDamageTaken = false;
  }

  onPlayerDamagedDuringBoss() {
    if (this.game.bossActive) {
      this.bossFightDamageTaken = true;
    }
  }

  onBossDefeated() {
    this.incrementStat("bossKills");

    if (!this.bossFightDamageTaken) {
      this.incrementStat("bossFlawlessKills");
    }

    this.generateQuests(QUESTS_AFTER_BOSS);
  }

  update(deltaTime) {
    const game = this.game;
    this.stats.killCount = game.killCount ?? 0;
    this.stats.bossKills = game.bossDefeatedCount ?? 0;
    this.stats.peakCoins = Math.max(this.stats.peakCoins, game.coins ?? 0);

    const thunderBaseline = this.runRepBaseline.thunderClan ?? 0;
    const thunderCurrent = game.clanReputationSystem?.getReputation("thunderClan") ?? 0;
    this.stats.thunderRepEarned = Math.max(0, thunderCurrent - thunderBaseline);

    const healthRatio = game.player.maxHealth > 0 ? game.player.health / game.player.maxHealth : 1;

    if (healthRatio > 0 && healthRatio <= 0.3 && !game.player.isDead) {
      this.stats.lowHpSeconds += deltaTime;
    }

    for (const entry of this.active) {
      if (entry.completed) {
        continue;
      }

      const progress = this.getQuestProgress(entry.id);

      if (progress.progress >= 1) {
        this.completeQuest(entry);
      }
    }

    this.completionAnimations = this.completionAnimations
      .map((anim) => ({ ...anim, time: anim.time - deltaTime }))
      .filter((anim) => anim.time > 0);
  }

  getStatValue(key) {
    return this.stats[key] ?? 0;
  }

  getQuestProgress(questId) {
    const def = getQuestDefinition(questId);

    if (!def) {
      return { current: 0, target: 1, progress: 0 };
    }

    const objective = def.objective;

    if (objective.type === "clanRank") {
      const rep = this.game.clanReputationSystem?.getReputation(objective.clanId) ?? 0;
      const targetRank = CLAN_RANKS.find((rank) => rank.id === objective.rankId);
      const target = targetRank?.minReputation ?? 1;
      const current = Math.min(rep, target);

      return {
        current,
        target,
        progress: target > 0 ? Math.min(1, rep / target) : 1,
      };
    }

    const target = objective.target ?? 1;
    const current = Math.min(this.getStatValue(objective.key), target);

    return {
      current,
      target,
      progress: target > 0 ? Math.min(1, current / target) : 1,
    };
  }

  completeQuest(entry) {
    if (entry.completed) {
      return;
    }

    entry.completed = true;
    entry.completedAt = this.game.survivalTime ?? 0;

    const def = getQuestDefinition(entry.id);

    if (!def) {
      return;
    }

    this.applyRewards(def.rewards ?? []);
    this.completionAnimations.push({ id: entry.id, time: 2.4, label: def.name });
    this.finished.unshift({ ...entry });
    this.active = this.active.filter((quest) => quest.id !== entry.id);
    this.game.feedback?.spawnBurst?.(
      this.game.player.position.x,
      this.game.player.position.y - 20,
      getQuestRarity(def.rarity).color,
      16,
    );
    this.game.feedback?.onQuestComplete?.(def.name);
  }

  applyRewards(rewards) {
    const game = this.game;

    for (const reward of rewards) {
      switch (reward.type) {
        case "spiritShards": {
          const amount = reward.amount ?? 50;
          this.spawnSpiritShards(amount);
          this.pendingRewardToasts.push(`+${amount} Spirit Shards`);
          break;
        }

        case "coins": {
          const amount = reward.amount ?? 10;
          game.coins = (game.coins ?? 0) + amount;
          this.pendingRewardToasts.push(`+${amount} Coins`);
          break;
        }

        case "clanReputation": {
          const delta =
            game.clanReputationSystem?.adjustReputation(
              reward.clanId,
              reward.amount ?? 5,
              "questReward",
            ) ?? 0;

          if (delta !== 0) {
            this.pendingRewardToasts.push(`+${delta} Clan Reputation`);
          }

          break;
        }

        case "rareChest": {
          const tier = reward.tier ?? "rare";
          game.chestDropSystem?.spawn(
            game,
            game.player.position.x + (Math.random() - 0.5) * 40,
            game.player.position.y + (Math.random() - 0.5) * 40,
            tier,
          );
          this.pendingRewardToasts.push(`${tier} chest dropped`);
          break;
        }

        case "magnet":
          game.magnetSystem?.activateBurst(game);
          this.pendingRewardToasts.push("Magnet burst");
          break;

        case "evolutionPoints": {
          const amount = reward.amount ?? 1;
          game.saveData.questMeta.evolutionPoints += amount;
          game.saveSystem?.save(game.saveData);
          this.pendingRewardToasts.push(`+${amount} Evolution Point${amount === 1 ? "" : "s"}`);
          break;
        }

        case "ancientBones": {
          const amount = reward.amount ?? 1;
          game.metaCurrencySystem?.add("ancientBones", amount, game.saveSystem);
          this.pendingRewardToasts.push(`+${amount} Ancient Bone${amount === 1 ? "" : "s"}`);
          break;
        }

        case "unlockProgress": {
          const amount = reward.amount ?? 1;
          game.saveData.questMeta.unlockProgress += amount;
          game.saveSystem?.save(game.saveData);
          this.pendingRewardToasts.push("Permanent unlock progress");
          break;
        }

        case "legendaryRelicChance": {
          const chance = reward.amount ?? 0.08;

          if (
            Math.random() < chance
            && game.chestRewardSystem?.canOfferKind(game, "legendaryRelic")
          ) {
            const relicReward = game.chestRewardSystem.buildLegendaryRelicReward(game, { id: "quest" });

            if (relicReward) {
              game.chestRewardSystem?.applyReward(game, relicReward);
              this.pendingRewardToasts.push("Legendary relic earned!");
            }
          } else {
            this.spawnSpiritShards(60);
            this.pendingRewardToasts.push("Shard consolation prize");
          }

          break;
        }

        case "merchantDiscount": {
          game.runModifiers.merchantDiscount = Math.min(
            0.45,
            (game.runModifiers.merchantDiscount ?? 0) + (reward.amount ?? 0.05),
          );
          this.pendingRewardToasts.push("Merchant discount improved");
          break;
        }

        default:
          break;
      }
    }
  }

  spawnSpiritShards(amount) {
    const game = this.game;
    game.player.addXP(amount, game);
  }

  consumeRewardToasts() {
    const toasts = [...this.pendingRewardToasts];
    this.pendingRewardToasts = [];
    return toasts;
  }

  getTrackerData() {
    const active = this.active.map((entry) => {
      const def = getQuestDefinition(entry.id);
      const progress = this.getQuestProgress(entry.id);
      const rarity = getQuestRarity(def?.rarity);

      return {
        id: entry.id,
        name: def?.name ?? entry.id,
        description: def?.description ?? "",
        category: def?.category ?? "general",
        rarity: def?.rarity ?? "common",
        rarityLabel: rarity.label,
        rarityColor: rarity.color,
        current: progress.current,
        target: progress.target,
        progress: progress.progress,
        rewards: def?.rewards ?? [],
      };
    });

    const finished = this.finished.slice(0, 6).map((entry) => {
      const def = getQuestDefinition(entry.id);
      const rarity = getQuestRarity(def?.rarity);

      return {
        id: entry.id,
        name: def?.name ?? entry.id,
        rarityColor: rarity.color,
        completedAt: entry.completedAt,
      };
    });

    return {
      active,
      finished,
      completionAnimations: [...this.completionAnimations],
    };
  }
}

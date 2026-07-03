import { CLAN_IDS, getClanDefinition } from "../config/ClanDefinitions.js";
import { getRankForReputation, getRankProgress } from "../config/ClanRankDefinitions.js";
import {
  getClanRewardDefinition,
  getRewardsForClan,
} from "../config/ClanRewardDefinitions.js";
import { getReputationGrants } from "../config/ClanReputationSources.js";

export function createDefaultClanReputation() {
  const reputation = {};

  for (const clanId of CLAN_IDS) {
    reputation[clanId] = 0;
  }

  return reputation;
}

export function normalizeClanReputation(data) {
  const defaults = createDefaultClanReputation();
  const source = data ?? {};

  for (const clanId of CLAN_IDS) {
    const value = Number(source[clanId]);
    defaults[clanId] = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  }

  return defaults;
}

export class ClanReputationSystem {
  constructor() {
    this.saveData = null;
    this.pendingNotifications = [];
  }

  bindSaveData(saveData) {
    this.saveData = saveData;

    if (!saveData.clanReputation) {
      saveData.clanReputation = createDefaultClanReputation();
    } else {
      saveData.clanReputation = normalizeClanReputation(saveData.clanReputation);
    }
  }

  getReputation(clanId) {
    return this.saveData?.clanReputation?.[clanId] ?? 0;
  }

  getRank(clanId) {
    return getRankForReputation(this.getReputation(clanId));
  }

  getRankProgress(clanId) {
    return getRankProgress(this.getReputation(clanId));
  }

  getClanPanelData(clanId) {
    const definition = getClanDefinition(clanId);

    if (!definition) {
      return null;
    }

    const reputation = this.getReputation(clanId);
    const progress = this.getRankProgress(clanId);
    const rewards = this.getUnlockedRewards(clanId);
    const nextReward = this.getNextLockedReward(clanId);

    return {
      ...definition,
      reputation,
      rank: progress.current,
      nextRank: progress.next,
      rankProgress: progress.progress,
      rankRemaining: progress.remaining,
      nextRankReputation: progress.nextReputation,
      unlockedRewards: rewards,
      nextReward,
      totalRewards: definition.rewardIds.length,
      unlockedCount: rewards.length,
    };
  }

  getAllClanPanelData() {
    return CLAN_IDS.map((clanId) => this.getClanPanelData(clanId)).filter(Boolean);
  }

  getUnlockedRewards(clanId) {
    const definition = getClanDefinition(clanId);

    if (!definition) {
      return [];
    }

    const reputation = this.getReputation(clanId);
    const currentRank = getRankForReputation(reputation);

    return definition.rewardIds
      .map((rewardId) => getClanRewardDefinition(rewardId))
      .filter((reward) => reward && reputation >= reward.requiredReputation)
      .map((reward) => {
        const purchased = this.saveData?.clanRewards?.purchased?.includes(reward.id) ?? false;

        return {
          ...reward,
          rankName: currentRank.name,
          status: purchased ? "owned" : reward.implemented ? "ready" : "placeholder",
        };
      });
  }

  getNextLockedReward(clanId) {
    const definition = getClanDefinition(clanId);

    if (!definition) {
      return null;
    }

    const reputation = this.getReputation(clanId);

    return definition.rewardIds
      .map((rewardId) => getClanRewardDefinition(rewardId))
      .filter((reward) => reward && reputation < reward.requiredReputation)
      .sort((left, right) => left.requiredReputation - right.requiredReputation)[0] ?? null;
  }

  addReputation(clanId, amount, sourceId = "manual") {
    return this.adjustReputation(clanId, amount, sourceId);
  }

  adjustReputation(clanId, amount, sourceId = "manual") {
    if (!this.saveData?.clanReputation || !CLAN_IDS.includes(clanId) || amount === 0) {
      return 0;
    }

    const before = this.getReputation(clanId);
    const after = Math.max(0, before + Math.floor(amount));
    this.saveData.clanReputation[clanId] = after;

    const beforeRank = getRankForReputation(before).id;
    const afterRank = getRankForReputation(after).id;

    if (amount > 0 && afterRank !== beforeRank) {
      this.pendingNotifications.push({
        type: "rankUp",
        clanId,
        rankId: afterRank,
        sourceId,
      });
    }

    return after - before;
  }

  grantFromSource(sourceId, context = {}, saveSystem = null) {
    const grants = getReputationGrants(sourceId, context);
    let totalGranted = 0;

    for (const grant of grants) {
      totalGranted += this.adjustReputation(grant.clanId, grant.amount, sourceId);
    }

    if (totalGranted !== 0 && saveSystem && this.saveData) {
      saveSystem.save(this.saveData);
    }

    return totalGranted;
  }

  consumeNotifications() {
    const notifications = [...this.pendingNotifications];
    this.pendingNotifications.length = 0;
    return notifications;
  }

  /** Future hook — list all reward definitions for a clan (implemented or not). */
  getRewardCatalog(clanId) {
    return getRewardsForClan(clanId);
  }
}

/** Shared rank ladder — same titles for every clan, keyed by reputation thresholds. */
export const CLAN_RANKS = [
  { id: "outsider", name: "Outsider", minReputation: 0 },
  { id: "visitor", name: "Visitor", minReputation: 25 },
  { id: "friend", name: "Friend", minReputation: 75 },
  { id: "trustedWarrior", name: "Trusted Warrior", minReputation: 150 },
  { id: "seniorWarrior", name: "Senior Warrior", minReputation: 300 },
  { id: "deputy", name: "Deputy", minReputation: 500 },
  { id: "legend", name: "Legend", minReputation: 900 },
  { id: "starclanChampion", name: "StarClan Champion", minReputation: 1500 },
];

export function getRankForReputation(reputation) {
  const value = Math.max(0, reputation);
  let current = CLAN_RANKS[0];

  for (const rank of CLAN_RANKS) {
    if (value >= rank.minReputation) {
      current = rank;
    }
  }

  return current;
}

export function getNextRank(currentRankId) {
  const index = CLAN_RANKS.findIndex((rank) => rank.id === currentRankId);

  if (index < 0 || index >= CLAN_RANKS.length - 1) {
    return null;
  }

  return CLAN_RANKS[index + 1];
}

export function getRankProgress(reputation) {
  const current = getRankForReputation(reputation);
  const next = getNextRank(current.id);

  if (!next) {
    return {
      current,
      next: null,
      currentReputation: reputation,
      nextReputation: null,
      progress: 1,
      remaining: 0,
    };
  }

  const span = next.minReputation - current.minReputation;
  const earned = reputation - current.minReputation;

  return {
    current,
    next,
    currentReputation: reputation,
    nextReputation: next.minReputation,
    progress: span > 0 ? Math.max(0, Math.min(1, earned / span)) : 1,
    remaining: Math.max(0, next.minReputation - reputation),
  };
}

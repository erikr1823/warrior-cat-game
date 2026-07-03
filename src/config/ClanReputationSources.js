/**
 * Maps reputation-earning events to clan grants.
 * Extend this file when adding quests, NPC help, clan events, or achievements.
 */
export const CLAN_REPUTATION_SOURCES = {
  bossDefeated: {
    id: "bossDefeated",
    label: "Boss defeated",
    grants: [
      { clanId: "thunderClan", amount: 20 },
      { clanId: "shadowClan", amount: 12 },
    ],
  },
  clanEventComplete: {
    id: "clanEventComplete",
    label: "Clan event completed",
    grants: [],
  },
  npcHelped: {
    id: "npcHelped",
    label: "NPC cat helped",
    grants: [],
  },
  shrineBlessing: {
    id: "shrineBlessing",
    label: "Shrine blessing chosen",
    grants: [{ clanId: "starClan", amount: 10 }],
  },
  achievement: {
    id: "achievement",
    label: "Achievement unlocked",
    grants: [],
  },
};

/**
 * Resolve reputation grants for a source. Pass context to specialize later
 * (e.g. { clanId, amount } for clan events and achievements).
 */
export function getReputationGrants(sourceId, context = {}) {
  const source = CLAN_REPUTATION_SOURCES[sourceId];

  if (!source) {
    return [];
  }

  if (sourceId === "clanEventComplete" && context.clanId) {
    return [{ clanId: context.clanId, amount: context.amount ?? 15 }];
  }

  if (sourceId === "npcHelped" && context.clanId) {
    return [{ clanId: context.clanId, amount: context.amount ?? 8 }];
  }

  if (sourceId === "achievement" && context.clanId) {
    return [{ clanId: context.clanId, amount: context.amount ?? 5 }];
  }

  if (sourceId === "shrineBlessing" && context.clanId) {
    return [
      { clanId: "starClan", amount: context.amount ?? 10 },
      { clanId: context.clanId, amount: Math.round((context.amount ?? 10) * 0.5) },
    ];
  }

  return source.grants.map((grant) => ({ ...grant }));
}

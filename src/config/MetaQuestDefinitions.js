/**
 * Meta quest board structure — camp-side quests (not in-run quests).
 * Daily/weekly sections are placeholders until online scheduling exists.
 */
export const META_QUEST_DEFINITIONS = {
  first_patrol: {
    id: "first_patrol",
    name: "First Steps",
    description: "Complete your first patrol and return to camp.",
    category: "camp",
    rewardPreview: "50 Spirit Shards",
    reward: { type: "spiritShards", amount: 50 },
    check: (saveData) => (saveData.campStats?.totalRuns ?? 0) >= 1,
  },
  boss_hunter: {
    id: "boss_hunter",
    name: "Archivore Hunter",
    description: "Defeat 5 bosses across all patrols.",
    category: "camp",
    rewardPreview: "3 Ancient Bones",
    reward: { type: "ancientBones", amount: 3 },
    check: (saveData) => (saveData.trophyStats?.bossesDefeated ?? 0) >= 5,
  },
  clan_friend: {
    id: "clan_friend",
    name: "Friend of the Clans",
    description: "Reach Friend rank with any clan.",
    category: "clan",
    rewardPreview: "100 Spirit Shards",
    reward: { type: "spiritShards", amount: 100 },
    check: (saveData, helpers) => helpers?.hasClanRank?.("friend") ?? false,
  },
};

export const META_QUEST_PLACEHOLDER_SECTIONS = [
  {
    id: "daily",
    title: "Daily Duties",
    subtitle: "Rotating tasks — coming soon.",
    quests: [],
  },
  {
    id: "weekly",
    title: "Weekly Trials",
    subtitle: "Greater challenges — coming soon.",
    quests: [],
  },
];

export const META_QUEST_IDS = Object.keys(META_QUEST_DEFINITIONS);

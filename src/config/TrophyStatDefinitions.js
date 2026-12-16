/** Trophy Hall stat definitions — add new trophies here only. */
export const TROPHY_STAT_DEFINITIONS = [
  { id: "totalRuns", label: "Patrols Completed", icon: "🐾", format: "number" },
  { id: "bossesDefeated", label: "Bosses Defeated", icon: "💀", format: "number" },
  { id: "highestFloor", label: "Deepest Floor", icon: "⬇", format: "number" },
  { id: "longestRun", label: "Longest Patrol", icon: "⏱", format: "time" },
  { id: "mostKills", label: "Most Kills (Single Run)", icon: "⚔", format: "number" },
  { id: "mostDamageDealt", label: "Most Damage Dealt", icon: "🔥", format: "number" },
  { id: "rarestRelicFound", label: "Rarest Relic Found", icon: "✦", format: "text" },
  { id: "evolutionsDiscovered", label: "Evolutions Discovered", icon: "🌟", format: "number" },
  { id: "bestClanRank", label: "Best Clan Rank", icon: "👑", format: "text" },
  { id: "legendaryThreatsSensed", label: "Legendary Threats Sensed", icon: "☠", format: "number" },
];

export function getTrophyDefinition(id) {
  return TROPHY_STAT_DEFINITIONS.find((trophy) => trophy.id === id);
}

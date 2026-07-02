/** Boss-exclusive legendary relic pool — separate from build relics. */
export const LEGENDARY_RELIC_IDS = [
  "starclanBlessing",
  "nineLives",
  "ancientFang",
  "moonfireCrown",
  "stormheart",
  "spiritBond",
  "bloodOath",
];

export const LEGENDARY_RELIC_DEFINITIONS = {
  starclanBlessing: {
    id: "starclanBlessing",
    name: "Starclan Blessing",
    description: "Revive once per run when you would fall in battle.",
    color: "#ffe09a",
    icon: "☀",
    maxRank: 3,
    rankDescription(rank) {
      if (rank >= 2) {
        return "Revive with 50% HP and brief invulnerability.";
      }

      return "Revive once per run with 35% HP.";
    },
  },
  nineLives: {
    id: "nineLives",
    name: "Nine Lives",
    description: "Emergency heals trigger when health drops critically low.",
    color: "#ffb4d8",
    icon: "♥",
    maxRank: 5,
    rankDescription(rank) {
      return `Gain ${2 + rank} emergency heal charges per run.`;
    },
  },
  ancientFang: {
    id: "ancientFang",
    name: "Ancient Fang",
    description: "Every 10th hit deals massive bonus damage.",
    color: "#d8c4a0",
    icon: "⚔",
    maxRank: 5,
    rankDescription(rank) {
      const bonus = 2.5 + rank * 0.5;
      return `Every 10th hit deals ${bonus.toFixed(1)}× damage.`;
    },
  },
  moonfireCrown: {
    id: "moonfireCrown",
    name: "Moonfire Crown",
    description: "Fire and shadow effects deal more damage.",
    color: "#ff8a4a",
    icon: "☾",
    maxRank: 5,
    rankDescription(rank) {
      const bonus = 15 + rank * 8;
      return `+${bonus}% fire and shadow damage.`;
    },
  },
  stormheart: {
    id: "stormheart",
    name: "Stormheart",
    description: "Lightning strikes during critical hit chains.",
    color: "#8ad4ff",
    icon: "⚡",
    maxRank: 5,
    rankDescription(rank) {
      return `Crit chains trigger lightning every ${Math.max(2, 4 - Math.floor(rank / 2))} hits.`;
    },
  },
  spiritBond: {
    id: "spiritBond",
    name: "Spirit Bond",
    description: "Summons are stronger and last longer.",
    color: "#9ae8b4",
    icon: "◎",
    maxRank: 5,
    rankDescription(rank) {
      const bonus = 20 + rank * 10;
      return `+${bonus}% summon damage and duration.`;
    },
  },
  bloodOath: {
    id: "bloodOath",
    name: "Blood Oath",
    description: "Deal more damage while at low health.",
    color: "#ff4a5a",
    icon: "✦",
    maxRank: 5,
    rankDescription(rank) {
      const bonus = 25 + rank * 10;
      return `Up to +${bonus}% damage below 40% HP.`;
    },
  },
};

export function getLegendaryRelicDefinition(id) {
  return LEGENDARY_RELIC_DEFINITIONS[id] ?? null;
}

export function getLegendaryRelicRankBonus(id, rank) {
  const definition = getLegendaryRelicDefinition(id);

  if (!definition) {
    return {};
  }

  switch (id) {
    case "starclanBlessing":
      return { reviveHealPercent: rank >= 2 ? 0.5 : 0.35, invulnSeconds: rank >= 2 ? 2 : 1.2 };
    case "nineLives":
      return { charges: 2 + rank, healPercent: 0.28 + rank * 0.04 };
    case "ancientFang":
      return { everyNth: 10, multiplier: 2.5 + rank * 0.5 };
    case "moonfireCrown":
      return { elementalBonus: 0.15 + rank * 0.08 };
    case "stormheart":
      return { chainInterval: Math.max(2, 4 - Math.floor(rank / 2)), strikeDamage: 18 + rank * 6 };
    case "spiritBond":
      return { summonBonus: 0.2 + rank * 0.1 };
    case "bloodOath":
      return { maxBonus: 0.25 + rank * 0.1, threshold: 0.4 };
    default:
      return {};
  }
}

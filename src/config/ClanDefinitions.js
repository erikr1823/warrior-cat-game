/** The five Warrior Cat clans — reputation, identity, and reward trees. */
export const CLAN_IDS = [
  "thunderClan",
  "riverClan",
  "windClan",
  "shadowClan",
  "starClan",
];

export const CLAN_DEFINITIONS = {
  thunderClan: {
    id: "thunderClan",
    name: "ThunderClan",
    description:
      "Fierce forest warriors who value courage, loyalty, and the hunt. ThunderClan cats patrol dense woodland and defend their territory with swift strikes.",
    color: "#ff8a4a",
    icon: "⚡",
    rewardIds: [
      "thunder_hunter_instinct",
      "thunder_thick_pelt",
      "thunder_lightning_eye",
      "thunder_elite_slayer",
    ],
  },
  riverClan: {
    id: "riverClan",
    name: "RiverClan",
    description:
      "Graceful swimmers and clever tacticians. RiverClan thrives along rushing water, trading strength for adaptability and swift recovery.",
    color: "#5ab8ff",
    icon: "≋",
    rewardIds: [
      "river_current_sense",
      "river_moss_poultice",
      "river_shard_wisdom",
      "river_bountiful_current",
    ],
  },
  windClan: {
    id: "windClan",
    name: "WindClan",
    description:
      "Swift moorland runners who prize freedom and speed. WindClan cats strike from open ground and vanish before enemies can respond.",
    color: "#9ae8b4",
    icon: "↻",
    rewardIds: [
      "wind_moor_runner",
      "wind_gust_dance",
      "wind_rapid_strike",
      "wind_second_gust",
    ],
  },
  shadowClan: {
    id: "shadowClan",
    name: "ShadowClan",
    description:
      "Cunning marshland hunters who endure hardship. ShadowClan favors ambush, resilience, and secrets earned in darkness.",
    color: "#b06cff",
    icon: "☾",
    rewardIds: [
      "shadow_marsh_luck",
      "shadow_night_venom",
      "shadow_ruthless_claw",
      "shadow_desperate_fury",
    ],
  },
  starClan: {
    id: "starClan",
    name: "StarClan",
    description:
      "The ancestors who watch from Silverpelt. StarClan grants omens, blessings, and purpose to warriors who honor the warrior code.",
    color: "#ffe09a",
    icon: "✦",
    rewardIds: [
      "star_ancestor_blessing",
      "star_nine_lives_echo",
      "star_tale_weaver",
      "star_champion_halo",
    ],
  },
};

export function getClanDefinition(clanId) {
  return CLAN_DEFINITIONS[clanId] ?? null;
}

export function getAllClans() {
  return CLAN_IDS.map((id) => CLAN_DEFINITIONS[id]);
}

export function isValidClanId(clanId) {
  return CLAN_IDS.includes(clanId);
}

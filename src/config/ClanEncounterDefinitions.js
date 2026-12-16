import { getClanDefinition } from "./ClanDefinitions.js";

/** Clans that can appear in dynamic encounters (StarClan reserved for late-game). */
export const ENCOUNTER_CLAN_IDS = ["thunderClan", "riverClan", "windClan", "shadowClan"];

const LEADER_NAMES = {
  thunderClan: "Ashfur",
  riverClan: "Mistripple",
  windClan: "Gorsewhisker",
  shadowClan: "Nightstep",
};

/**
 * Encounter framework — add new entries here only.
 * Each encounter defines exactly three choices with declarative effects.
 */
export const CLAN_ENCOUNTER_DEFINITIONS = {
  thunder_patrol_hunt: {
    id: "thunder_patrol_hunt",
    clanId: "thunderClan",
    title: "ThunderClan Patrol",
    dialogue: "Our prey is running low.\nWill you help us hunt?",
    weight: 1,
    minSurvivalTime: 240,
    futureUnlocks: ["thunder_hunting_ally"],
    choices: [
      {
        id: "help_hunt",
        label: "Help hunt",
        description: "Track prey through the undergrowth with the patrol.",
        effects: [
          { type: "reputation", clanId: "thunderClan", amount: 14 },
          { type: "coins", amount: 18 },
          { type: "buff", stat: "damageMultiplier", amount: 0.12, duration: 50 },
        ],
      },
      {
        id: "donate_prey",
        label: "Donate resources",
        description: "Share memory coins to buy fresh-kill from traders.",
        effects: [
          { type: "reputation", clanId: "thunderClan", amount: 10 },
          { type: "coins", amount: -12 },
          { type: "merchantDiscount", amount: 0.1 },
        ],
      },
      {
        id: "ignore_patrol",
        label: "Ignore them",
        description: "Keep moving — the patrol can manage alone.",
        effects: [{ type: "reputation", clanId: "thunderClan", amount: -4 }],
      },
    ],
  },

  thunder_border_dispute: {
    id: "thunder_border_dispute",
    clanId: "thunderClan",
    title: "Border Dispute",
    dialogue: "ShadowClan scouts were seen near our border.\nWill you stand with ThunderClan?",
    weight: 0.95,
    minSurvivalTime: 300,
    futureUnlocks: ["thunder_border_guard"],
    choices: [
      {
        id: "protect_territory",
        label: "Protect territory",
        description: "Help mark the border and warn off intruders.",
        effects: [
          { type: "reputation", clanId: "thunderClan", amount: 16 },
          { type: "reputation", clanId: "shadowClan", amount: -8 },
          { type: "startEvent", eventId: "eliteInvasion" },
        ],
      },
      {
        id: "accept_challenge",
        label: "Accept challenge",
        description: "Prove your strength in a sparring trial.",
        effects: [
          { type: "reputation", clanId: "thunderClan", amount: 12 },
          { type: "buff", stat: "damageMultiplier", amount: 0.18, duration: 40 },
          { type: "curse", stat: "damageTakenMultiplier", amount: 0.1, duration: 35 },
        ],
      },
      {
        id: "stay_neutral",
        label: "Stay neutral",
        description: "This is not your quarrel.",
        effects: [{ type: "nothing" }],
      },
    ],
  },

  thunder_apprentice_escort: {
    id: "thunder_apprentice_escort",
    clanId: "thunderClan",
    title: "Lost Apprentice",
    dialogue: "An apprentice strayed too far from camp.\nWill you escort them back?",
    weight: 0.9,
    minSurvivalTime: 360,
    futureUnlocks: ["thunder_mentor"],
    choices: [
      {
        id: "escort_apprentice",
        label: "Escort apprentice",
        description: "Guide the young warrior safely through danger.",
        effects: [
          { type: "reputation", clanId: "thunderClan", amount: 18 },
          { type: "heal", percent: 0.2 },
          { type: "xpBonus", amount: 0.15, duration: 45 },
        ],
      },
      {
        id: "trade_supplies",
        label: "Trade supplies",
        description: "Exchange herbs for patrol maps.",
        effects: [
          { type: "reputation", clanId: "thunderClan", amount: 8 },
          { type: "coins", amount: -8 },
          { type: "buff", stat: "pickupRangeMultiplier", amount: 0.2, duration: 60 },
        ],
      },
      {
        id: "send_alone",
        label: "Send them alone",
        description: "They must learn independence.",
        effects: [
          { type: "reputation", clanId: "thunderClan", amount: -6 },
          { type: "coins", amount: 6 },
        ],
      },
    ],
  },

  river_healing_herbs: {
    id: "river_healing_herbs",
    clanId: "riverClan",
    title: "Herb Gatherers",
    dialogue: "The medicine cat needs rivermint.\nCan you share what you carry?",
    weight: 1,
    minSurvivalTime: 240,
    futureUnlocks: ["river_medicine_ally"],
    choices: [
      {
        id: "share_herbs",
        label: "Share herbs",
        description: "Donate supplies for the medicine den.",
        effects: [
          { type: "reputation", clanId: "riverClan", amount: 15 },
          { type: "heal", percent: 0.35 },
          { type: "reputation", clanId: "starClan", amount: 3 },
        ],
      },
      {
        id: "help_gather",
        label: "Help gather",
        description: "Search the riverbank together.",
        effects: [
          { type: "reputation", clanId: "riverClan", amount: 12 },
          { type: "buff", stat: "xpMultiplier", amount: 0.2, duration: 55 },
        ],
      },
      {
        id: "refuse_herbs",
        label: "Refuse",
        description: "You need every resource for yourself.",
        effects: [{ type: "reputation", clanId: "riverClan", amount: -5 }],
      },
    ],
  },

  river_flooded_crossing: {
    id: "river_flooded_crossing",
    clanId: "riverClan",
    title: "Flooded Crossing",
    dialogue: "The stepping stones are gone.\nWill you help kits reach the far bank?",
    weight: 0.95,
    minSurvivalTime: 300,
    futureUnlocks: ["river_pathfinder"],
    choices: [
      {
        id: "help_crossing",
        label: "Help them cross",
        description: "Carry kits through the swollen current.",
        effects: [
          { type: "reputation", clanId: "riverClan", amount: 17 },
          { type: "coins", amount: 14 },
          { type: "chest", tier: "rare" },
        ],
      },
      {
        id: "build_raft",
        label: "Donate resources",
        description: "Fund timber and rope for a raft.",
        effects: [
          { type: "reputation", clanId: "riverClan", amount: 11 },
          { type: "coins", amount: -15 },
          { type: "merchantDiscount", amount: 0.15 },
        ],
      },
      {
        id: "wait_out_flood",
        label: "Ignore them",
        description: "The flood will pass on its own.",
        effects: [{ type: "nothing" }],
      },
    ],
  },

  river_fishing_rights: {
    id: "river_fishing_rights",
    clanId: "riverClan",
    title: "Fishing Rights",
    dialogue: "Outsiders are overfishing our stretch.\nWhat will you do?",
    weight: 0.9,
    minSurvivalTime: 360,
    futureUnlocks: ["river_steward"],
    choices: [
      {
        id: "guard_river",
        label: "Guard the river",
        description: "Patrol with RiverClan warriors.",
        effects: [
          { type: "reputation", clanId: "riverClan", amount: 14 },
          { type: "buff", stat: "resourceMultiplier", amount: 0.2, duration: 50 },
        ],
      },
      {
        id: "steal_fish",
        label: "Steal supplies",
        description: "Snatch a catch while they're distracted.",
        effects: [
          { type: "reputation", clanId: "riverClan", amount: -12 },
          { type: "coins", amount: 22 },
          { type: "curse", stat: "damageTakenMultiplier", amount: 0.08, duration: 40 },
        ],
      },
      {
        id: "mediate",
        label: "Trade fairly",
        description: "Broker a sharing agreement.",
        effects: [
          { type: "reputation", clanId: "riverClan", amount: 10 },
          { type: "reputation", clanId: "windClan", amount: 5 },
          { type: "legendaryChance", amount: 0.06 },
        ],
      },
    ],
  },

  wind_scout_message: {
    id: "wind_scout_message",
    clanId: "windClan",
    title: "WindClan Scouts",
    dialogue: "A message must reach the moor camp.\nWill you carry it?",
    weight: 1,
    minSurvivalTime: 240,
    futureUnlocks: ["wind_courier"],
    choices: [
      {
        id: "deliver_message",
        label: "Deliver message",
        description: "Race across open ground with the scouts.",
        effects: [
          { type: "reputation", clanId: "windClan", amount: 14 },
          { type: "buff", stat: "moveSpeedMultiplier", amount: 0.15, duration: 50 },
        ],
      },
      {
        id: "challenge_scout",
        label: "Accept challenge",
        description: "Win a sprint duel for their respect.",
        effects: [
          { type: "reputation", clanId: "windClan", amount: 11 },
          { type: "buff", stat: "moveSpeedMultiplier", amount: 0.22, duration: 35 },
          { type: "curse", stat: "damageTakenMultiplier", amount: 0.12, duration: 30 },
        ],
      },
      {
        id: "ignore_scouts",
        label: "Ignore them",
        description: "You have your own path to run.",
        effects: [{ type: "reputation", clanId: "windClan", amount: -4 }],
      },
    ],
  },

  wind_lost_kit: {
    id: "wind_lost_kit",
    clanId: "windClan",
    title: "Lost on the Moor",
    dialogue: "A kit wandered into the tall grass.\nWill you help WindClan search?",
    weight: 0.95,
    minSurvivalTime: 300,
    futureUnlocks: ["wind_protector"],
    choices: [
      {
        id: "search_moor",
        label: "Help search",
        description: "Sweep the moor together before nightfall.",
        effects: [
          { type: "reputation", clanId: "windClan", amount: 16 },
          { type: "heal", percent: 0.15 },
          { type: "xpBonus", amount: 0.12, duration: 40 },
        ],
      },
      {
        id: "share_supplies_wind",
        label: "Share supplies",
        description: "Offer food and warmth for the search party.",
        effects: [
          { type: "reputation", clanId: "windClan", amount: 10 },
          { type: "coins", amount: -10 },
          { type: "chest", tier: "common" },
        ],
      },
      {
        id: "leave_kit",
        label: "Leave them",
        description: "WindClan knows this land best.",
        effects: [{ type: "nothing" }],
      },
    ],
  },

  wind_storm_shelter: {
    id: "wind_storm_shelter",
    clanId: "windClan",
    title: "Storm on the Moor",
    dialogue: "A gale is rising.\nShare your shelter or press on alone?",
    weight: 0.9,
    minSurvivalTime: 360,
    futureUnlocks: ["wind_storm_friend"],
    choices: [
      {
        id: "share_shelter",
        label: "Share shelter",
        description: "Wait out the storm with the patrol.",
        effects: [
          { type: "reputation", clanId: "windClan", amount: 13 },
          { type: "heal", percent: 0.3 },
          { type: "buff", stat: "damageMultiplier", amount: 0.1, duration: 45 },
        ],
      },
      {
        id: "press_on",
        label: "Press on alone",
        description: "Brave the wind without delay.",
        effects: [
          { type: "reputation", clanId: "windClan", amount: -3 },
          { type: "buff", stat: "moveSpeedMultiplier", amount: 0.25, duration: 25 },
        ],
      },
      {
        id: "escort_to_camp",
        label: "Escort to camp",
        description: "Guide them to a safe hollow.",
        effects: [
          { type: "reputation", clanId: "windClan", amount: 15 },
          { type: "merchantDiscount", amount: 0.12 },
        ],
      },
    ],
  },

  shadow_night_patrol: {
    id: "shadow_night_patrol",
    clanId: "shadowClan",
    title: "ShadowClan Patrol",
    dialogue: "We hunt in darkness tonight.\nWalk with us — or leave.",
    weight: 1,
    minSurvivalTime: 240,
    futureUnlocks: ["shadow_night_ally"],
    choices: [
      {
        id: "join_patrol",
        label: "Join patrol",
        description: "Move silently through the marsh.",
        effects: [
          { type: "reputation", clanId: "shadowClan", amount: 14 },
          { type: "reputation", clanId: "thunderClan", amount: -6 },
          { type: "buff", stat: "damageMultiplier", amount: 0.15, duration: 45 },
        ],
      },
      {
        id: "steal_supplies_shadow",
        label: "Steal supplies",
        description: "Pocket rations while their backs are turned.",
        effects: [
          { type: "reputation", clanId: "shadowClan", amount: -10 },
          { type: "coins", amount: 25 },
          { type: "startEvent", eventId: "eliteInvasion" },
        ],
      },
      {
        id: "decline_patrol",
        label: "Ignore them",
        description: "ShadowClan can hunt alone.",
        effects: [{ type: "reputation", clanId: "shadowClan", amount: -3 }],
      },
    ],
  },

  shadow_rival_intel: {
    id: "shadow_rival_intel",
    clanId: "shadowClan",
    title: "Whispered Intel",
    dialogue: "We know where ThunderClan hunts tomorrow.\nWant the secret?",
    weight: 0.95,
    minSurvivalTime: 300,
    futureUnlocks: ["shadow_spy_web"],
    choices: [
      {
        id: "buy_intel",
        label: "Accept intel",
        description: "Pay for ShadowClan's information.",
        effects: [
          { type: "reputation", clanId: "shadowClan", amount: 12 },
          { type: "reputation", clanId: "thunderClan", amount: -10 },
          { type: "coins", amount: -10 },
          { type: "legendaryChance", amount: 0.08 },
        ],
      },
      {
        id: "warn_thunder",
        label: "Warn ThunderClan",
        description: "Betray ShadowClan's trust for honor.",
        effects: [
          { type: "reputation", clanId: "thunderClan", amount: 14 },
          { type: "reputation", clanId: "shadowClan", amount: -14 },
          { type: "heal", percent: 0.2 },
        ],
      },
      {
        id: "refuse_intel",
        label: "Refuse",
        description: "You want no part in clan schemes.",
        effects: [{ type: "nothing" }],
      },
    ],
  },

  shadow_marsh_trade: {
    id: "shadow_marsh_trade",
    clanId: "shadowClan",
    title: "Marsh Traders",
    dialogue: "We have herbs from the bog.\nTrade, steal, or walk away?",
    weight: 0.9,
    minSurvivalTime: 360,
    futureUnlocks: ["shadow_trader"],
    choices: [
      {
        id: "fair_trade",
        label: "Trade supplies",
        description: "Exchange coins for rare marsh herbs.",
        effects: [
          { type: "reputation", clanId: "shadowClan", amount: 10 },
          { type: "coins", amount: -14 },
          { type: "buff", stat: "xpMultiplier", amount: 0.18, duration: 50 },
        ],
      },
      {
        id: "rob_traders",
        label: "Steal supplies",
        description: "Take the herbs by force.",
        effects: [
          { type: "reputation", clanId: "shadowClan", amount: -15 },
          { type: "coins", amount: 20 },
          { type: "startEvent", eventId: "bloodMoon" },
        ],
      },
      {
        id: "curse_blessing",
        label: "Accept risky blessing",
        description: "A shadow blessing — power at a price.",
        effects: [
          { type: "reputation", clanId: "shadowClan", amount: 8 },
          { type: "buff", stat: "damageMultiplier", amount: 0.2, duration: 40 },
          { type: "curse", stat: "damageTakenMultiplier", amount: 0.15, duration: 50 },
        ],
      },
    ],
  },
};

export const CLAN_ENCOUNTER_IDS = Object.keys(CLAN_ENCOUNTER_DEFINITIONS);

export function getClanEncounterDefinition(id) {
  return CLAN_ENCOUNTER_DEFINITIONS[id] ?? null;
}

export function rollClanEncounter(game) {
  const survivalTime = game.survivalTime ?? 0;
  const pool = CLAN_ENCOUNTER_IDS.map((id) => CLAN_ENCOUNTER_DEFINITIONS[id]).filter(
    (encounter) => survivalTime >= (encounter.minSurvivalTime ?? 0),
  );

  if (pool.length === 0) {
    return null;
  }

  const totalWeight = pool.reduce((sum, entry) => {
    const clanWeight = game.worldSimulation?.getClanEncounterWeightMultiplier?.(entry.clanId) ?? 1;
    return sum + (entry.weight ?? 1) * clanWeight;
  }, 0);
  let roll = Math.random() * totalWeight;

  for (const encounter of pool) {
    const clanWeight = game.worldSimulation?.getClanEncounterWeightMultiplier?.(encounter.clanId) ?? 1;
    roll -= (encounter.weight ?? 1) * clanWeight;

    if (roll <= 0) {
      return buildEncounterView(encounter);
    }
  }

  return buildEncounterView(pool[pool.length - 1]);
}

export function buildEncounterView(encounter) {
  const clan = getClanDefinition(encounter.clanId);

  return {
    ...encounter,
    clanName: clan?.name ?? encounter.clanId,
    clanColor: clan?.color ?? "#ffe09a",
    clanIcon: clan?.icon ?? "✦",
    leaderName: LEADER_NAMES[encounter.clanId] ?? "Clan Leader",
    choices: encounter.choices.map((choice) => ({ ...choice })),
  };
}

/**
 * Rescue encounter definitions — link each event to a cat id in RescuedCatDefinitions.
 * Add new rescue opportunities here; RescueEvent rolls among locked cats only.
 */
import { getRescuedCatDefinition } from "./RescuedCatDefinitions.js";
import { getClanDefinition } from "./ClanDefinitions.js";

export const RESCUE_EVENT_DEFINITIONS = {
  lostApprentice: {
    id: "lostApprentice",
    catId: "swiftcloud",
    title: "Lost Apprentice",
    subtitle: "A young cat is surrounded by hostile patrols",
    dialogue:
      "A WindClan apprentice crouches behind a gorse bush, trembling. Shadowy figures circle closer. StarClan whispers — will you intervene?",
    rescueLabel: "Drive them off",
    leaveLabel: "Slip away quietly",
    markerLabel: "Help!",
  },
  woundedMedicineCat: {
    id: "woundedMedicineCat",
    catId: "mistleaf",
    title: "Wounded Medicine Cat",
    subtitle: "A healer needs herbs before it's too late",
    dialogue:
      "Mistleaf lies beside a stream, leg twisted. Her herb pouch is scattered. Gather what she needs, or leave her to the mercy of the forest.",
    rescueLabel: "Gather herbs & treat",
    leaveLabel: "Keep patrolling",
    markerLabel: "Medicine",
  },
  trappedScout: {
    id: "trappedScout",
    catId: "reedwhisker",
    title: "Trapped Scout",
    subtitle: "A RiverClan scout is caught in brambles",
    dialogue:
      "Reedwhisker is tangled in thorns near the riverbank, unable to flee. Predators scent blood in the water. Free them before it's too late.",
    rescueLabel: "Cut them free",
    leaveLabel: "Too risky",
    markerLabel: "Scout",
  },
  rogueHunter: {
    id: "rogueHunter",
    catId: "nightshade",
    title: "Rogue Hunter",
    subtitle: "A lone hunter offers a bargain",
    dialogue:
      "Nightshade blocks the path — scarred, watchful, dangerous. \"Spare me a chance,\" they rasp, \"and I'll hunt beside your den.\" Mercy may be costly.",
    rescueLabel: "Offer sanctuary",
    leaveLabel: "Refuse the rogue",
    markerLabel: "Rogue",
  },
};

export const RESCUE_EVENT_IDS = Object.keys(RESCUE_EVENT_DEFINITIONS);

export function getRescueEventDefinition(id) {
  return RESCUE_EVENT_DEFINITIONS[id] ?? null;
}

export function getRescueEventForCat(catId) {
  return RESCUE_EVENT_IDS.map((id) => RESCUE_EVENT_DEFINITIONS[id]).find((event) => event.catId === catId) ?? null;
}

export function buildRescueEventView(eventId) {
  const event = getRescueEventDefinition(eventId);

  if (!event) {
    return null;
  }

  const cat = getRescuedCatDefinition(event.catId);
  const clan = getClanDefinition(cat?.clanId);

  return {
    ...event,
    cat,
    clanColor: clan?.color ?? "#ffe09a",
    clanName: clan?.name ?? "Unknown Clan",
    roleLabel: cat?.role ?? "warrior",
    bonusLabel: cat?.bonusLabel ?? "",
  };
}

/**
 * Pick a random rescue event for cats the player has not yet unlocked.
 */
export function rollRescueEvent(unlockedCatIds = []) {
  const locked = new Set(unlockedCatIds);
  const candidates = RESCUE_EVENT_IDS.filter((id) => {
    const event = RESCUE_EVENT_DEFINITIONS[id];
    return event && !locked.has(event.catId);
  });

  if (candidates.length === 0) {
    return null;
  }

  const eventId = candidates[Math.floor(Math.random() * candidates.length)];
  return buildRescueEventView(eventId);
}

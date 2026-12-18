import { trialBook } from "./TrialBook.js";
import { spellBook } from "../config/SpellRunes.js";
import { normalizeHearth } from "./Hearth.js";
import { normalizeArmory } from "./Armory.js";
import { normalizeJourney } from "../config/ShatteredKingdom.js";
import { normalizeBonds } from "../config/ExpeditionRoles.js";
import { normalizeSiege } from "./EndlessSiege.js";
import { normalizeBeacons } from "./BeaconRun.js";
import { normalizeKingdom } from "./Kingdom.js";
import { normalizeMastery } from "./HeroMastery.js";
import { STARTER_WEAPON_ID, getAllWeaponIds } from "../config/WeaponDefinitions.js";
import { META_UPGRADE_DEFINITIONS } from "../config/MetaUpgradeDefinitions.js";
import { DEFAULT_CHARACTER_ID, isValidCharacterId, LEGACY_CHARACTER_IDS } from "../config/CharacterDefinitions.js";
import { normalizeClanReputation, createDefaultClanReputation } from "../systems/ClanReputationSystem.js";
import { normalizeQuestMeta, normalizeQuestHistory } from "../systems/QuestSystem.js";
import {
  createDefaultMetaCurrencies,
  createDefaultPermanentUpgrades,
  createDefaultTrophyStats,
  createDefaultCollection,
  createDefaultCampStats,
  createDefaultMetaQuests,
  createDefaultRescuedCats,
  createDefaultDiscoveryJournal,
  createDefaultWorldBossJournal,
  normalizeCampSaveData,
} from "../systems/CampSaveData.js";
import { createDefaultWorldSimulationSave } from "./SeasonSystem.js";
import { createDefaultClanRewards } from "../systems/ClanRewardSystem.js";
import { PlayableCatSystem } from "../systems/PlayableCatSystem.js";

const playableCatNormalizer = new PlayableCatSystem();

const STORAGE_KEY = "lanternfallSaveV1";
const LEGACY_STORAGE_KEY = "warriorCatSaveV1";

function createDefaultMetaUpgrades() {
  const levels = {};

  for (const upgrade of META_UPGRADE_DEFINITIONS) {
    levels[upgrade.id] = 0;
  }

  return levels;
}

export function createDefaultSaveData() {
  return {
    totalCoins: 0,
    nightmareBest: null,
    bonds: normalizeBonds(),
    heroMastery: normalizeMastery(),
    armory: normalizeArmory(),
    trials: trialBook(),
    hearth: normalizeHearth(),
    journey: normalizeJourney(),
    kingdom: normalizeKingdom(),
    defense: normalizeDefense(),
    siege: normalizeSiege(),
    beacons: normalizeBeacons(),
    selectedCharacter: DEFAULT_CHARACTER_ID,
    startingWeapon: STARTER_WEAPON_ID,
    spellBook: spellBook(),
    metaUpgrades: createDefaultMetaUpgrades(),
    settings: {
      muted: false,
      volume: 1,
      ambientLife: true,
      campLife: true,
    },
    clanReputation: createDefaultClanReputation(),
    questMeta: {
      ancientBones: 0,
      evolutionPoints: 0,
      unlockProgress: 0,
    },
    questHistory: {
      recentIds: [],
    },
    metaCurrencies: createDefaultMetaCurrencies(),
    permanentUpgrades: createDefaultPermanentUpgrades(),
    trophyStats: createDefaultTrophyStats(),
    collection: createDefaultCollection(),
    campStats: createDefaultCampStats(),
    metaQuests: createDefaultMetaQuests(),
    clanRewards: createDefaultClanRewards(),
    rescuedCats: createDefaultRescuedCats(),
    discoveryJournal: createDefaultDiscoveryJournal(),
    worldBossJournal: createDefaultWorldBossJournal(),
    worldSimulation: createDefaultWorldSimulationSave(),
  };
}

function normalizeDefense(data) {
  const count = value => Number.isSafeInteger(value) && value > 0 ? value : 0;
  function record(run) {
    const wins = count(run?.wins);
    return { wins, best: wins ? Math.min(100, count(run?.best)) : 0, perfect:wins>0 && run?.perfect===true };
  }
  return { normal: record(data?.normal), nightmare: record(data?.nightmare) };
}

export class SaveSystem {
  load() {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);

      if (!raw) {
        return createDefaultSaveData();
      }

      const parsed = JSON.parse(raw);
      return normalizeSaveData(parsed);
    } catch {
      return createDefaultSaveData();
    }
  }

  save(saveData) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeSaveData(saveData)));
  }

  reset() {
    localStorage.removeItem(STORAGE_KEY);
    return createDefaultSaveData();
  }
}

function normalizeNightmareBest(best) {
  if (!best || ![best.seconds,best.kills,best.guardians].every(n=>Number.isSafeInteger(n) && n>=0)) return null;
  return { seconds:best.seconds, kills:best.kills, guardians:best.guardians };
}

function normalizeSaveData(saveData) {
  const defaults = createDefaultSaveData();
  const camp = normalizeCampSaveData(saveData);

  return {
    totalCoins: Number.isFinite(saveData?.totalCoins) ? Math.max(0, saveData.totalCoins) : 0,
    startingWeapon: getAllWeaponIds().includes(saveData?.startingWeapon) ? saveData.startingWeapon : STARTER_WEAPON_ID,
    nightmareBest: normalizeNightmareBest(saveData?.nightmareBest),
    spellBook: spellBook(saveData?.spellBook),
    bonds: normalizeBonds(saveData?.bonds),
    heroMastery: normalizeMastery(saveData?.heroMastery),
    armory: normalizeArmory(saveData?.armory),
    trials: trialBook(saveData?.trials),
    hearth: normalizeHearth(saveData?.hearth),
    journey: normalizeJourney(saveData?.journey),
    kingdom: normalizeKingdom(saveData?.kingdom, saveData?.heroMastery),
    defense: normalizeDefense(saveData?.defense),
    siege: normalizeSiege(saveData?.siege),
    beacons: normalizeBeacons(saveData?.beacons),
    selectedCharacter: normalizeSelectedCharacter(saveData?.selectedCharacter, camp.rescuedCats),
    metaUpgrades: {
      ...defaults.metaUpgrades,
      ...(saveData?.metaUpgrades ?? {}),
    },
    settings: {
      ...defaults.settings,
      ...(saveData?.settings ?? {}),
      muted: Boolean(saveData?.settings?.muted),
      volume: normalizeVolume(saveData?.settings?.volume),
      ambientLife: saveData?.settings?.ambientLife !== false,
      campLife: saveData?.settings?.campLife !== false,
    },
    clanReputation: normalizeClanReputation(saveData?.clanReputation),
    questMeta: normalizeQuestMeta(camp.questMeta),
    questHistory: normalizeQuestHistory(saveData?.questHistory),
    metaCurrencies: camp.metaCurrencies,
    permanentUpgrades: camp.permanentUpgrades,
    trophyStats: camp.trophyStats,
    collection: camp.collection,
    campStats: camp.campStats,
    metaQuests: camp.metaQuests,
    clanRewards: camp.clanRewards,
    rescuedCats: camp.rescuedCats,
    discoveryJournal: camp.discoveryJournal,
    worldBossJournal: camp.worldBossJournal,
    worldSimulation: camp.worldSimulation,
  };
}

function normalizeSelectedCharacter(selected, rescuedCats) {
  const saveStub = { selectedCharacter: selected, rescuedCats };

  if (LEGACY_CHARACTER_IDS.has(selected)) {
    return playableCatNormalizer.getFirstUnlockedId(saveStub);
  }

  if (!isValidCharacterId(selected)) {
    return DEFAULT_CHARACTER_ID;
  }

  return playableCatNormalizer.normalizeSelectedCharacter(saveStub);
}

function normalizeVolume(value) {
  if (!Number.isFinite(value)) {
    return 1;
  }

  return Math.max(0, Math.min(1, value));
}

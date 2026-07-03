import { EliteInvasionEvent } from "./EliteInvasionEvent.js";
import { TreasureGoblinEvent } from "./TreasureGoblinEvent.js";
import { BloodMoonEvent } from "./BloodMoonEvent.js";
import { MerchantEvent } from "./MerchantEvent.js";
import { ShrineEvent } from "./ShrineEvent.js";
import { ClanEncounterEvent } from "./ClanEncounterEvent.js";
import { RescueEvent } from "./RescueEvent.js";

export const RunEventHandlers = {
  eliteInvasion: EliteInvasionEvent,
  treasureGoblin: TreasureGoblinEvent,
  bloodMoon: BloodMoonEvent,
  merchant: MerchantEvent,
  shrine: ShrineEvent,
  clanEncounter: ClanEncounterEvent,
  rescue: RescueEvent,
};

export {
  EliteInvasionEvent,
  TreasureGoblinEvent,
  BloodMoonEvent,
  MerchantEvent,
  ShrineEvent,
  ClanEncounterEvent,
  RescueEvent,
};

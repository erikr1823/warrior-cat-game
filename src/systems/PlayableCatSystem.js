import { getClanDefinition } from "../config/ClanDefinitions.js";
import {
  DEFAULT_CHARACTER_ID,
  formatUnlockRequirement,
  getPlayableCatDefinition,
  getPlayableCatSpriteSetId,
  PLAYABLE_CATS,
} from "../config/PlayableCatDefinitions.js";
import { RARITY_COLORS } from "../config/RescuedCatDefinitions.js";

export class PlayableCatSystem {
  isUnlocked(saveData, catId) {
    const cat = getPlayableCatDefinition(catId);
    const requirement = cat?.unlockRequirement ?? { type: "default" };

    if (requirement.type === "default") {
      return true;
    }

    if (requirement.type === "rescued") {
      const targetId = requirement.catId ?? catId;
      return (saveData?.rescuedCats?.unlocked ?? []).includes(targetId);
    }

    return false;
  }

  getFirstUnlockedId(saveData) {
    const unlocked = PLAYABLE_CATS.find((cat) => this.isUnlocked(saveData, cat.id));
    return unlocked?.id ?? DEFAULT_CHARACTER_ID;
  }

  normalizeSelectedCharacter(saveData) {
    const selected = saveData?.selectedCharacter;

    if (!selected || !this.isUnlocked(saveData, selected)) {
      return this.getFirstUnlockedId(saveData);
    }

    return selected;
  }

  getDisplayEntries(saveData) {
    const selectedId = this.normalizeSelectedCharacter(saveData);

    return PLAYABLE_CATS.map((cat) => {
      const clan = getClanDefinition(cat.clanId);
      const unlocked = this.isUnlocked(saveData, cat.id);

      return {
        ...cat,
        clanName: clan?.name ?? cat.clanId,
        clanColor: clan?.color ?? "#ffe09a",
        clanIcon: clan?.icon ?? "✦",
        rarityColor: RARITY_COLORS[cat.rarity] ?? RARITY_COLORS.common,
        spriteSetId: getPlayableCatSpriteSetId(cat),
        unlocked,
        selected: cat.id === selectedId,
        unlockLabel: formatUnlockRequirement(cat.unlockRequirement),
        canSelect: unlocked,
      };
    });
  }

  select(saveData, catId, saveSystem) {
    if (!this.isUnlocked(saveData, catId)) {
      return false;
    }

    saveData.selectedCharacter = catId;
    saveSystem?.save(saveData);
    return true;
  }
}

import { GameConfig } from "../config/GameConfig.js";
import {
  formatHelperEffectLabel,
  getRescuedCatDefinition,
  getDefaultUnlockedCatIds,
  MAX_ACTIVE_HELPERS,
  RESCUED_CAT_IDS,
  CAT_ROLES,
  RARITY_COLORS,
  HELPER_EFFECT_LABELS,
} from "../config/RescuedCatDefinitions.js";
import { getClanDefinition } from "../config/ClanDefinitions.js";

const SUPPORTED_HELPER_EFFECT_KEYS = Object.keys(HELPER_EFFECT_LABELS);

export function createDefaultRescuedCats() {
  return {
    unlocked: getDefaultUnlockedCatIds(),
    assigned: [],
  };
}

export function normalizeRescuedCats(data) {
  const defaults = createDefaultRescuedCats();
  const source = data ?? {};
  const unlocked = Array.isArray(source.unlocked)
    ? source.unlocked.filter((id) => RESCUED_CAT_IDS.includes(id))
    : defaults.unlocked;

  const unlockedSet = new Set(unlocked);

  for (const id of getDefaultUnlockedCatIds()) {
    unlockedSet.add(id);
  }

  const assigned = Array.isArray(source.assigned)
    ? source.assigned.filter((id) => unlockedSet.has(id) && RESCUED_CAT_IDS.includes(id))
    : [];

  return {
    unlocked: [...unlockedSet],
    assigned: assigned.slice(0, MAX_ACTIVE_HELPERS),
  };
}

export class RescuedCatSystem {
  isUnlocked(saveData, catId) {
    return (saveData.rescuedCats?.unlocked ?? []).includes(catId);
  }

  isAssigned(saveData, catId) {
    return (saveData.rescuedCats?.assigned ?? []).includes(catId);
  }

  getAssignedCatIds(saveData) {
    return [...(saveData.rescuedCats?.assigned ?? [])];
  }

  getAssignedCats(saveData) {
    return this.getAssignedCatIds(saveData)
      .map((id) => getRescuedCatDefinition(id))
      .filter(Boolean);
  }

  canAssign(saveData, catId) {
    if (!this.isUnlocked(saveData, catId) || this.isAssigned(saveData, catId)) {
      return false;
    }

    return this.getAssignedCatIds(saveData).length < MAX_ACTIVE_HELPERS;
  }

  assign(saveData, catId, saveSystem) {
    if (!this.canAssign(saveData, catId)) {
      return false;
    }

    if (!saveData.rescuedCats) {
      saveData.rescuedCats = createDefaultRescuedCats();
    }

    saveData.rescuedCats.assigned = [...this.getAssignedCatIds(saveData), catId];
    saveSystem?.save(saveData);
    return true;
  }

  unassign(saveData, catId, saveSystem) {
    if (!this.isAssigned(saveData, catId)) {
      return false;
    }

    if (!saveData.rescuedCats) {
      saveData.rescuedCats = createDefaultRescuedCats();
    }

    saveData.rescuedCats.assigned = this.getAssignedCatIds(saveData).filter((id) => id !== catId);
    saveSystem?.save(saveData);
    return true;
  }

  unlock(saveData, catId, saveSystem) {
    const cat = getRescuedCatDefinition(catId);

    if (!cat || this.isUnlocked(saveData, catId)) {
      return false;
    }

    if (!saveData.rescuedCats) {
      saveData.rescuedCats = createDefaultRescuedCats();
    }

    saveData.rescuedCats.unlocked = [...new Set([...saveData.rescuedCats.unlocked, catId])];
    saveSystem?.save(saveData);
    return true;
  }

  getDisplayEntries(saveData) {
    return RESCUED_CAT_IDS.map((id) => {
      const cat = getRescuedCatDefinition(id);
      const clan = getClanDefinition(cat.clanId);
      const unlocked = this.isUnlocked(saveData, id);
      const assigned = this.isAssigned(saveData, id);

      return {
        ...cat,
        clanName: clan?.name ?? cat.clanId,
        clanColor: clan?.color ?? "#ffe09a",
        clanIcon: clan?.icon ?? "✦",
        roleLabel: CAT_ROLES[cat.role] ?? cat.role,
        rarityColor: RARITY_COLORS[cat.rarity] ?? RARITY_COLORS.common,
        unlocked,
        assigned,
        canAssign: unlocked && !assigned && this.canAssign(saveData, id),
        canUnassign: assigned,
      };
    });
  }

  getTotalEffect(saveData, effectKey) {
    let total = 0;

    for (const cat of this.getAssignedCats(saveData)) {
      if (cat.effectKey === effectKey) {
        total += cat.effectValue;
      }
    }

    return total;
  }

  getActiveHelperBonusSummary(saveData) {
    const assigned = this.getAssignedCats(saveData);
    const perCat = assigned.map((cat) => ({
      id: cat.id,
      name: cat.name,
      effectKey: cat.effectKey,
      effectValue: cat.effectValue,
      label: formatHelperEffectLabel(cat.effectKey, cat.effectValue),
    }));

    const totalsByKey = {};

    for (const key of SUPPORTED_HELPER_EFFECT_KEYS) {
      const total = this.getTotalEffect(saveData, key);

      if (total > 0) {
        totalsByKey[key] = total;
      }
    }

    const totalLabels = Object.entries(totalsByKey).map(([key, value]) =>
      formatHelperEffectLabel(key, value),
    );

    return {
      assignedIds: assigned.map((cat) => cat.id),
      perCat,
      totalLabels,
      totalsByKey,
      hasBonuses: perCat.length > 0,
    };
  }

  applyToRun(game) {
    const saveData = game.saveData;

    game.runModifiers = game.runModifiers ?? {};

    for (const effectKey of SUPPORTED_HELPER_EFFECT_KEYS) {
      const bonus = this.getTotalEffect(saveData, effectKey);

      if (bonus <= 0) {
        continue;
      }

      switch (effectKey) {
        case "damageMultiplier":
        case "moveSpeedMultiplier":
        case "pickupRangeMultiplier":
        case "xpMultiplier":
          game.runModifiers[effectKey] = (game.runModifiers[effectKey] ?? 1) * (1 + bonus);
          break;
        case "resourceGainMultiplier":
        case "healingMultiplier":
        case "attackSpeedMultiplier":
        case "clanRepGainMultiplier":
          game.runModifiers[effectKey] = (game.runModifiers[effectKey] ?? 1) + bonus;
          break;
        case "luckBonus":
          game.runModifiers.luckBonus = (game.runModifiers.luckBonus ?? 0) + bonus;
          break;
        default:
          break;
      }
    }
  }
}

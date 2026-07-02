import {
  BUILD_FAMILIES,
  getNextFamilyMilestone,
} from "../config/BuildFamilyDefinitions.js";
import {
  BUILD_FAMILY_MILESTONE_RANKS,
  getFamilyMilestoneBonuses,
  getNextMilestoneRank,
} from "../config/BuildFamilyMilestoneDefinitions.js";
import {
  getBuildFamiliesForBuildEvolution,
  getBuildFamiliesForPassive,
  getBuildFamiliesForTrait,
  getBuildFamiliesForWeapon,
} from "../config/BuildFamilyTags.js";

/**
 * Tracks elemental family rank totals and which milestone bonuses are unlocked.
 */
export class BuildFamilySystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = null;
  }

  bindEffectsState(state) {
    this.state = state;
  }

  addRankToFamilies(totals, familyIds, rank) {
    if (!rank || rank <= 0 || !familyIds?.length) {
      return;
    }

    for (const familyId of familyIds) {
      totals[familyId] = (totals[familyId] ?? 0) + rank;
    }
  }

  computeFamilyTotals(game) {
    const totals = Object.fromEntries(BUILD_FAMILIES.map((family) => [family.id, 0]));

    for (const [passiveId, level] of game.passiveSystem.passives) {
      this.addRankToFamilies(totals, getBuildFamiliesForPassive(passiveId), level);
    }

    for (const weapon of game.weaponSystem.weapons.values()) {
      this.addRankToFamilies(totals, getBuildFamiliesForWeapon(weapon.id), weapon.level);
    }

    for (const evolutionId of game.buildEvolutionSystem.acquired) {
      const rank = game.buildEvolutionSystem.getRank(evolutionId);
      this.addRankToFamilies(totals, getBuildFamiliesForBuildEvolution(evolutionId), rank);
    }

    for (const traitId of game.traitSystem?.traits ?? []) {
      this.addRankToFamilies(totals, getBuildFamiliesForTrait(traitId), 1);
    }

    return totals;
  }

  getFamilyTotals(game) {
    return this.computeFamilyTotals(game);
  }

  getTotalRankForFamily(game, familyId) {
    return this.computeFamilyTotals(game)[familyId] ?? 0;
  }

  hasMilestone(game, familyId, rank) {
    return this.getTotalRankForFamily(game, familyId) >= rank;
  }

  isBonusUnlocked(game, bonus) {
    return this.hasMilestone(game, bonus.family, bonus.rank);
  }

  getUnlockedBonuses(game, familyId) {
    const totalRank = this.getTotalRankForFamily(game, familyId);

    return getFamilyMilestoneBonuses(familyId).filter((bonus) => totalRank >= bonus.rank);
  }

  getNextLockedBonus(game, familyId) {
    const totalRank = this.getTotalRankForFamily(game, familyId);

    return getFamilyMilestoneBonuses(familyId).find((bonus) => totalRank < bonus.rank) ?? null;
  }

  getMergedParams(game, familyId) {
    const params = {};

    for (const bonus of this.getUnlockedBonuses(game, familyId)) {
      Object.assign(params, bonus.params ?? {});
    }

    return params;
  }

  getAllUnlockedParams(game) {
    const params = {};

    for (const family of BUILD_FAMILIES) {
      Object.assign(params, this.getMergedParams(game, family.id));
    }

    return params;
  }

  getPanelRows(game) {
    const totals = this.computeFamilyTotals(game);

    return BUILD_FAMILIES.map((family) => {
      const totalRank = totals[family.id] ?? 0;
      const unlockedBonuses = this.getUnlockedBonuses(game, family.id);
      const nextBonus = this.getNextLockedBonus(game, family.id);
      const nextMilestoneRank = getNextMilestoneRank(totalRank) ?? getNextFamilyMilestone(totalRank);
      const progressToNext =
        nextBonus && nextBonus.rank > 0 ? Math.min(1, totalRank / nextBonus.rank) : 1;

      return {
        id: family.id,
        name: family.name,
        color: family.color,
        totalRank,
        nextMilestone: nextMilestoneRank,
        progressToNext,
        unlockedBonuses: unlockedBonuses.map((bonus) => ({
          rank: bonus.rank,
          label: bonus.label,
        })),
        latestUnlocked: unlockedBonuses[unlockedBonuses.length - 1]?.label ?? null,
        nextBonus: nextBonus
          ? {
              rank: nextBonus.rank,
              label: nextBonus.label,
            }
          : null,
      };
    });
  }
}

export { BUILD_FAMILY_MILESTONE_RANKS };

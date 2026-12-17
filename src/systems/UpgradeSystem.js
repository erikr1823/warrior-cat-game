import { getWaveForTime } from "../config/WaveDefinitions.js";
import { guidedDraft, describeDraft } from "../config/Arsenal.js";
import { GameConfig } from "../config/GameConfig.js";
import { getBuildEvolutionWeightMultiplier } from "../config/RunBalanceDefinitions.js";
import { applyFallback, getFallbackChoices } from "./PassiveSystem.js";

function uniqueChoices(choices) {
  const seen = new Set();

  return choices.filter((choice) => {
    const key = [
      choice.type,
      choice.weaponId,
      choice.passiveId,
      choice.traitId,
      choice.synergyId,
      choice.evolutionId,
      choice.id,
      choice.name,
    ].filter(Boolean).join(":");

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

// Picks `count` distinct choices using each choice's relative weight, so Traits
// and Synergies (lower weight) appear less often than normal weapon/passive ups.
function weightedSample(choices, count) {
  const pool = choices.map((choice) => ({
    choice,
    weight: choice._weight ?? 1,
  }));
  const picked = [];

  while (picked.length < count && pool.length > 0) {
    const totalWeight = pool.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = Math.random() * totalWeight;
    let chosenIndex = pool.length - 1;

    for (let index = 0; index < pool.length; index += 1) {
      roll -= pool[index].weight;

      if (roll <= 0) {
        chosenIndex = index;
        break;
      }
    }

    picked.push(pool[chosenIndex].choice);
    pool.splice(chosenIndex, 1);
  }

  return picked;
}

export class UpgradeSystem {
  getChoices(count = 3, game) {
    const relics=game.combat?.offer(game);
    this.relicDraft=!!relics;
    if(relics)return relics;
    const weaponChoices = game.weaponSystem.getAvailableWeaponChoices();
    const passiveChoices = game.passiveSystem.getAvailablePassiveChoices();

    const traitChoices = (game.traitSystem?.getAvailableTraitChoices() ?? []).map((choice) => ({
      ...choice,
      _weight: GameConfig.traits?.appearWeight ?? 0.5,
    }));

    const synergyChoices = (game.synergySystem?.getAvailableSynergyChoices(game) ?? []).map((choice) => ({
      ...choice,
      _weight: GameConfig.synergies?.appearWeight ?? 0.75,
    }));

    const evolutionWeightScale = getBuildEvolutionWeightMultiplier(game?.survivalTime ?? 0);

    const buildEvolutionChoices = (game.buildEvolutionSystem?.getAvailableEvolutionChoices(game) ?? []).map(
      (choice) => ({
        ...choice,
        _weight: (choice._weight ?? GameConfig.buildEvolutions?.appearWeight ?? 2.5) * evolutionWeightScale,
      }),
    );

    const buildEvolutionUpgradeChoices = (
      game.buildEvolutionSystem?.getEvolutionRankChoices(game) ?? []
    ).map((choice) => ({
      ...choice,
      _weight: choice._weight ?? GameConfig.buildEvolutions?.rankUpWeight ?? 1.35,
    }));

    let pool = uniqueChoices([
      ...weaponChoices,
      ...passiveChoices,
      ...buildEvolutionChoices,
      ...buildEvolutionUpgradeChoices,
      ...traitChoices,
      ...synergyChoices,
    ]);

    if (pool.length === 0) {
      pool = getFallbackChoices();
    } else if (pool.length < count) {
      pool = uniqueChoices([...pool, ...getFallbackChoices()]);
    }

    this.pool = pool;
    this.wave = getWaveForTime(game.biomeTime).startTime;
    const choices = guidedDraft(game, pool, this.focusId, !this.drafted, weightedSample, count);
    game.combat?.hunt.draft(game,choices);
    game.combat?.legend.draft(game,choices);
    this.drafted = true;
    if(game.combat)for(const c of choices)c.combatHint=game.combat.hint(game,c);
    return choices;
  }

  canRedraw() {
    return !this.relicDraft && this.lastRedraw !== this.wave;
  }

  redraw(game, index) {
    const cards = game.levelUpChoices;
    if (!this.canRedraw() || !cards[index] || game.state !== "levelUp") return false;
    const candidates = this.pool.filter(item => !cards.some(card =>
      item.name === card.name || (item.weaponId && item.weaponId === card.weaponId)));
    const needed = cards.length - 1;
    if (candidates.length < needed) return false;
    const replacements = describeDraft(game, weightedSample(candidates, needed));
    if(game.combat)for(const c of replacements)c.combatHint=game.combat.hint(game,c);
    game.levelUpChoices = cards.map((card,i) => i === index ? card : replacements.pop());
    this.lastRedraw = this.wave;
    game.ui.beginLevelUpPresentation();
    return true;
  }

  applyUpgrade(game, upgrade) {
    if(upgrade.type==="legendaryForm")return game.combat?.legend.take(game,upgrade);
    if(upgrade.type==="pact")return game.combat?.hunt.accept(game,upgrade);
    if(upgrade.type==="combatRelic")return game.combat?.take(game,upgrade);
    if (upgrade.weaponId) this.focusId = upgrade.weaponId;
    if (upgrade.type === "specialize") {
      const weapon = game.weaponSystem.getWeapon(upgrade.weaponId);
      if (weapon && !weapon.branch) {
        weapon.branch = upgrade.branch;
        game.weaponSystem.levelUpWeapon(weapon.id);
      }
      return;
    }
    if (upgrade.type === "weaponEvolution") {
      if (game.weaponSystem.canEvolve(upgrade.evolution, game)) game.chestRewardSystem.applyReward(game, upgrade);
      return;
    }
    if (upgrade.type === "newWeapon") {
      game.weaponSystem.addWeapon(upgrade.weaponId, game);
      return;
    }

    if (upgrade.type === "weaponUpgrade") {
      game.weaponSystem.levelUpWeapon(upgrade.weaponId);
      return;
    }

    if (upgrade.type === "newPassive") {
      game.passiveSystem.addPassive(upgrade.passiveId, game);
      return;
    }

    if (upgrade.type === "passiveUpgrade") {
      game.passiveSystem.levelUpPassive(upgrade.passiveId, game);
      return;
    }

    if (upgrade.type === "trait") {
      game.traitSystem?.acquireTrait(upgrade.traitId, game);
      return;
    }

    if (upgrade.type === "synergy") {
      game.synergySystem?.acquireSynergy(upgrade.synergyId, game);
      return;
    }

    if (upgrade.type === "buildEvolution") {
      game.buildEvolutionSystem?.applyEvolution(upgrade.evolutionId, game);
      return;
    }

    if (upgrade.type === "buildEvolutionUpgrade") {
      game.buildEvolutionSystem?.levelUpEvolution(upgrade.evolutionId, game);
      return;
    }

    if (upgrade.type === "fallback") {
      applyFallback(game, upgrade.id);
    }
  }
}

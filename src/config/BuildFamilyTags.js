import { getPassiveDefinition } from "./PassiveDefinitions.js";
import { getWeaponDefinition } from "./WeaponDefinitions.js";
import { getTraitDefinition } from "./TraitDefinitions.js";
import { getBuildEvolution } from "./BuildEvolutionDefinitions.js";
import { getEvolutionByEvolvedId } from "./EvolutionDefinitions.js";

function normalizeFamilies(definition) {
  return definition?.buildFamilies ?? [];
}

export function getBuildFamiliesForPassive(passiveId) {
  return normalizeFamilies(getPassiveDefinition(passiveId));
}

export function getBuildFamiliesForWeapon(weaponId) {
  const definition = getWeaponDefinition(weaponId);

  if (definition?.buildFamilies?.length) {
    return definition.buildFamilies;
  }

  return normalizeFamilies(getEvolutionByEvolvedId(weaponId));
}

export function getBuildFamiliesForTrait(traitId) {
  return normalizeFamilies(getTraitDefinition(traitId));
}

export function getBuildFamiliesForBuildEvolution(evolutionId) {
  return normalizeFamilies(getBuildEvolution(evolutionId));
}

export function getBuildFamiliesForChoice(choice) {
  if (!choice) {
    return [];
  }

  switch (choice.type) {
    case "newWeapon":
    case "weaponUpgrade":
      return getBuildFamiliesForWeapon(choice.weaponId);
    case "newPassive":
    case "passiveUpgrade":
      return getBuildFamiliesForPassive(choice.passiveId);
    case "trait":
      return getBuildFamiliesForTrait(choice.traitId);
    case "buildEvolution":
    case "buildEvolutionUpgrade":
      return getBuildFamiliesForBuildEvolution(choice.evolutionId);
    default:
      return choice.buildFamilies ?? [];
  }
}

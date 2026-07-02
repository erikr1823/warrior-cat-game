/**
 * Elemental build families — metadata and milestone rank thresholds.
 */
export const BUILD_FAMILY_MILESTONES = [5, 15, 30, 50];

export const BUILD_FAMILIES = [
  { id: "fire", name: "Fire", color: "#ff7848" },
  { id: "frost", name: "Frost", color: "#9ad8ff" },
  { id: "lightning", name: "Lightning", color: "#ffe09a" },
  { id: "poison", name: "Poison", color: "#61e37c" },
  { id: "blood", name: "Blood", color: "#ff7ab8" },
  { id: "shadow", name: "Shadow", color: "#b06cff" },
  { id: "nature", name: "Nature", color: "#7ee787" },
];

export const BUILD_FAMILY_IDS = BUILD_FAMILIES.map((family) => family.id);

const familyById = new Map(BUILD_FAMILIES.map((family) => [family.id, family]));

export function getBuildFamilyDefinition(id) {
  return familyById.get(id) ?? null;
}

export function getNextFamilyMilestone(totalRank) {
  for (const milestone of BUILD_FAMILY_MILESTONES) {
    if (totalRank < milestone) {
      return milestone;
    }
  }

  const last = BUILD_FAMILY_MILESTONES[BUILD_FAMILY_MILESTONES.length - 1] ?? 50;
  return `${last}+`;
}

export function formatBuildFamilyTags(familyIds = []) {
  if (!familyIds?.length) {
    return "Neutral";
  }

  return familyIds
    .map((id) => getBuildFamilyDefinition(id)?.name ?? id)
    .join(" · ");
}

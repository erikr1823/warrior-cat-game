/**
 * Warrior's Den camp life — visual-only actors and ambient props.
 * Add new behaviors here; map rescued-cat roles in ROLE_BEHAVIOR_WEIGHTS.
 */

export const CAMP_BEHAVIORS = {
  walk: "walk",
  sleep: "sleep",
  stretch: "stretch",
  apprenticeTrain: "apprenticeTrain",
  mixHerbs: "mixHerbs",
  elderSit: "elderSit",
  campfireSmoke: "campfireSmoke",
  driftingLeaf: "driftingLeaf",
  edgeBird: "edgeBird",
  edgeButterfly: "edgeButterfly",
};

/** Rescued-cat role → preferred camp behaviors (first = anchor slot if applicable). */
export const ROLE_BEHAVIOR_WEIGHTS = {
  apprentice: ["apprenticeTrain", "walk", "stretch"],
  medicineCat: ["mixHerbs"],
  scout: ["walk", "stretch"],
  hunter: ["walk", "stretch"],
  warrior: ["walk", "stretch"],
  elder: ["elderSit"],
};

/** Anchor slots for role-specific scenes (one actor per slot). */
export const CAMP_ANCHOR_SLOTS = [
  { slotId: "firePit", behavior: "campfireSmoke", generic: true },
  { slotId: "training", behavior: "apprenticeTrain", role: "apprentice", generic: true },
  { slotId: "medicine", behavior: "mixHerbs", role: "medicineCat", generic: true },
  { slotId: "elder", behavior: "elderSit", role: "elder", generic: true },
];

export function getCampZones(layout, width, height) {
  const { contentRect, margin, tabY, tabHeight, tabRowCount = 1, tabRowGap = 6 } = layout;
  const tabBottom = tabY + tabHeight * tabRowCount + tabRowGap * Math.max(0, tabRowCount - 1);
  const audioReserve = 72;
  const sidePad = 8;

  const leftWidth = Math.max(48, contentRect.x - margin - sidePad);
  const rightX = contentRect.x + contentRect.width + sidePad;
  const rightWidth = Math.max(48, width - margin - rightX);
  const marginHeight = height - audioReserve - tabBottom - 24;

  return {
    firePit: {
      x: margin + 12,
      y: height - audioReserve - 108,
      width: 160,
      height: 88,
    },
    leftWalk: {
      x: margin,
      y: tabBottom + 16,
      width: leftWidth,
      height: marginHeight,
    },
    rightWalk: {
      x: rightX,
      y: tabBottom + 16,
      width: rightWidth,
      height: marginHeight,
    },
    training: {
      x: margin + 8,
      y: height * 0.5,
      width: Math.min(150, leftWidth),
      height: 96,
    },
    medicine: {
      x: rightX + Math.max(0, rightWidth - 156),
      y: height - audioReserve - 196,
      width: Math.min(148, rightWidth),
      height: 104,
    },
    elder: {
      x: rightX + Math.max(0, rightWidth - 140),
      y: tabBottom + 28,
      width: Math.min(132, rightWidth),
      height: 108,
    },
    skyEdge: {
      x: margin,
      y: margin + 72,
      width: width - margin * 2,
      height: 72,
    },
    leafDrift: {
      x: margin,
      y: tabBottom + 8,
      width: width - margin * 2,
      height: height - audioReserve - tabBottom - 16,
    },
    groundEdge: {
      x: margin,
      y: height - audioReserve - 140,
      width: width - margin * 2,
      height: 80,
    },
  };
}

export function pickPointInZone(zone, rng = Math.random) {
  return {
    x: zone.x + rng() * zone.width,
    y: zone.y + rng() * zone.height,
  };
}

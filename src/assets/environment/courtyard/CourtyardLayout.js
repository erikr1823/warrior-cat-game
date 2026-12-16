/**
 * Hand-authored Castle Courtyard, in world pixels.
 * The player sprite is rendered at 96×144 including transparent padding,
 * so one player-height is 144px. Props below are authored at that scale.
 * The spawn at (0, 0) stays clear. Collision footprints are ground contact only.
 */

export const PLAYER_SPRITE_SIZE = { width: 96, height: 144 };

export const COURTYARD_LAYOUT = [
  {
    asset: "ruined-gate",
    x: 0,
    y: -240,
    blocks: [
      { x: -250, y: -10, w: 155, h: 72 },
      { x: 95, y: -10, w: 155, h: 72 },
    ],
  },
  {
    asset: "broken-wall",
    x: -590,
    y: -210,
    blocks: [{ x: -100, y: -8, w: 200, h: 64 }],
  },
  {
    asset: "broken-wall",
    x: 600,
    y: -190,
    flip: true,
    blocks: [{ x: -100, y: -8, w: 200, h: 64 }],
  },
  {
    asset: "broken-wall",
    x: -860,
    y: -80,
    blocks: [{ x: -90, y: -8, w: 170, h: 58 }],
  },
  {
    asset: "broken-wall",
    x: 880,
    y: -40,
    flip: true,
    blocks: [{ x: -90, y: -8, w: 170, h: 58 }],
  },
  {
    asset: "torch-post",
    x: -128,
    y: -200,
  },
  {
    asset: "torch-post",
    x: 128,
    y: -200,
  },
  {
    asset: "warrior-statue",
    x: -270,
    y: 36,
    blocks: [{ type: "circle", x: 0, y: 0, r: 36 }],
  },
  {
    asset: "warrior-statue",
    x: 280,
    y: 18,
    flip: true,
    blocks: [{ type: "circle", x: 0, y: 0, r: 36 }],
  },
  {
    asset: "clan-banner",
    x: -410,
    y: -36,
  },
  {
    asset: "clan-banner",
    x: 420,
    y: -56,
    flip: true,
  },
  {
    asset: "broken-pillar",
    x: -540,
    y: 130,
    blocks: [{ type: "circle", x: 0, y: 0, r: 30 }],
  },
  {
    asset: "broken-pillar",
    x: 560,
    y: -20,
    blocks: [{ type: "circle", x: 0, y: 0, r: 30 }],
  },
  {
    asset: "fallen-pillar",
    x: 490,
    y: 110,
    blocks: [{ x: -78, y: -18, w: 156, h: 40 }],
  },
  {
    asset: "overgrown-stairs",
    x: -680,
    y: 210,
    blocks: [{ x: -120, y: -16, w: 240, h: 96 }],
  },
  {
    asset: "stone-fountain",
    x: 0,
    y: 310,
    blocks: [{ type: "circle", x: 0, y: -6, r: 78 }],
  },
  {
    asset: "torch-post",
    x: -96,
    y: 250,
  },
  {
    asset: "torch-post",
    x: 104,
    y: 268,
  },
  {
    asset: "supply-wagon",
    x: -600,
    y: 360,
    blocks: [{ x: -96, y: -12, w: 188, h: 72 }],
  },
  {
    asset: "supply-wagon",
    x: 660,
    y: 280,
    flip: true,
    blocks: [{ x: -96, y: -12, w: 188, h: 72 }],
  },
  {
    asset: "wooden-barricade",
    x: -250,
    y: 470,
    blocks: [{ x: -78, y: -6, w: 156, h: 34 }],
  },
  {
    asset: "wooden-barricade",
    x: 290,
    y: 490,
    blocks: [{ x: -78, y: -6, w: 156, h: 34 }],
  },
  {
    asset: "courtyard-tree",
    x: -920,
    y: -30,
    blocks: [{ type: "circle", x: 0, y: 0, r: 18 }],
  },
  {
    asset: "courtyard-tree",
    x: 940,
    y: 80,
    blocks: [{ type: "circle", x: 0, y: 0, r: 18 }],
  },
  {
    asset: "courtyard-tree",
    x: -800,
    y: 500,
    blocks: [{ type: "circle", x: 0, y: 0, r: 18 }],
  },
  {
    asset: "courtyard-tree",
    x: 820,
    y: 520,
    blocks: [{ type: "circle", x: 0, y: 0, r: 18 }],
  },
  { asset: "hedge-bush", x: -150, y: 150 },
  { asset: "hedge-bush", x: 170, y: -70 },
  { asset: "hedge-bush", x: 40, y: 180 },
  { asset: "supply-barrel", x: -450, y: 48 },
  { asset: "supply-crate", x: -390, y: 78 },
  { asset: "supply-barrel", x: 470, y: 210 },
  { asset: "supply-crate", x: 520, y: 250 },
  { asset: "courtyard-grass", x: 70, y: 120 },
  { asset: "courtyard-grass", x: -80, y: 200 },
  { asset: "courtyard-grass", x: 210, y: 140 },
  { asset: "courtyard-grass", x: -200, y: -90 },
  { asset: "courtyard-grass", x: 330, y: 360 },
  { asset: "courtyard-grass", x: -360, y: 240 },
];

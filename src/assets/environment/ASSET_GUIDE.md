# Environment asset guide

The Castle Courtyard can draw either these procedural fallbacks or your PNG files. Gameplay, collision, and lighting stay the same when a PNG replaces a fallback.

All current courtyard art is original and painted in code. Nothing here is taken from another game.

## Player reference

The standing player is drawn at **96×144 pixels**, including the transparent margin around the cat. One player-height in this guide means **144 pixels**. Props are authored to these heights:

| Prop | Target height | File |
| --- | --- | --- |
| Grass | 42px (0.3) | `courtyard/vegetation/courtyard-grass.png` |
| Bush | 100px (0.7) | `courtyard/vegetation/hedge-bush.png` |
| Barrel | 112px (0.8) | `courtyard/props/supply-barrel.png` |
| Crate | 104px (0.7) | `courtyard/props/supply-crate.png` |
| Torch | 190px (1.3) | `courtyard/lighting/torch-post.png` |
| Banner | 404px (2.8) | `courtyard/props/clan-banner.png` |
| Wagon | 252px (1.7) | `courtyard/props/supply-wagon.png` |
| Statue | 432px (3.0) | `courtyard/architecture/warrior-statue.png` |
| Tree | 624px (4.3) | `courtyard/vegetation/courtyard-tree.png` |
| Wall | 560px (3.9) | `courtyard/architecture/broken-wall.png` |
| Gate | 704px (4.9) | `courtyard/architecture/ruined-gate.png` |
| Fountain | 200px | `courtyard/architecture/stone-fountain.png` |
| Pillar | 320px (2.2) | `courtyard/architecture/broken-pillar.png` |
| Fallen pillar | 76px | `courtyard/architecture/fallen-pillar.png` |
| Stairs | 230px | `courtyard/architecture/overgrown-stairs.png` |
| Barricade | 116px (0.8) | `courtyard/props/wooden-barricade.png` |

Widths are listed on each asset in `courtyard/CourtyardPropPainters.js`.

## Pixel density and view

- One image pixel is one world pixel at the default camera zoom.
- Use nearest-neighbor art. Do not author at 2× and expect the game to scale it down.
- Background must be fully transparent.
- View angle matches the player: a front-facing billboard, not a top-down plan. The feet sit on the ground anchor. Taller art extends upward.
- Keep contrast quieter than the character so enemies stay readable.
- Courtyard colors: slate gray stone, blue-violet shadow, moss green, dark wood, burgundy banners, antique gold, orange torchlight.

## File names

`courtyard/<group>/<asset-id>.png`

Groups: `terrain`, `architecture`, `vegetation`, `props`, `lighting`, `decals`.

Use lowercase words separated by hyphens. The file name matches the asset id.

Animated sheets are a single horizontal strip. Frame size is the `frameWidth` and `frameHeight` in the registry. Frames run left to right.

## Anchors

The default anchor is bottom-center. The registry stores `anchorX` and `anchorY` in source pixels. The world position of a landmark is the point where the feet meet the ground. Shadows and collision are placed from that point, not from the top of the sprite.

## How to replace a procedural sprite

1. Export a transparent PNG at the width and height in the table.
2. Save it at the `src` path already set on that asset.
3. Reload the game. If the image loads, it is drawn instead of the procedural canvas. If it fails, the procedural sprite stays.

For a new prop:

1. Add a PNG under the matching folder.
2. Register it with `defineEnvironmentAsset` (see `EnvironmentAssets.js`).
3. Set `anchorX`, `anchorY`, `shadow`, and optional `lights`, `sway`, `frameCount`, and `fps`.
4. Add a placement in `courtyard/CourtyardLayout.js` if it belongs in the starting courtyard.
5. Add a `blocks` entry only when the object should stop movement. Grass, bushes, barrels, crates, torches, and banners stay non-blocking.

`lights` use sprite-local offsets from the anchor. Negative `y` is up the sprite, toward the flame. `groundRadius` is the warm pool on the pavement.

Collision rectangles are local to the anchor, in world pixels, and should cover only the ground footprint.

## Still needed, in order

1. Painted ruined gate, matching the menu's stone and gold.
2. Warrior-cat statue with a readable face, cloak, and sword.
3. Broken wall segment and stair run.
4. Fountain with a stone rim and water.
5. Courtyard tree with a layered canopy.
6. Clan banner, wagon, barricade, torch sheet (4 frames).
7. Ground decal set: cracks, moss seams, engraved slabs.
8. A seamless cobblestone tile texture, if the procedural pavement is replaced later.

Terrain is still generated in `src/assets/CourtyardTerrain.js`. A future tile texture can plug into that chunk renderer without moving landmarks.

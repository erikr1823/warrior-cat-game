# Warrior Pets

## Play the arsenal update

Run `npm start` from this directory and open [the local game](http://localhost:8765/). Hard refresh any older tab with Ctrl+F5. Use the same browser and local address as your previous save.

In Warrior’s Den, click a weapon or spell and a hero. These choices are saved between patrols. Press Enter to begin. Move with WASD or the arrows, dash with Space, click to aim a shot and use E or the bottom-right ability for a hero skill. Odin's Iron Oath protects him and knocks back a crowd. Bramblepaw's Starfall fires a piercing fan. Dashes also end with a smaller attack.

On level-up, click a card or use 1, 2 or 3. Once per biome, hover over a card and press R or click the button below it to hold that card and replace the other two. You still choose one card afterward. Taking another weapon before your branch queues the pending choice for a later draft.

| Starter | Rank 2 choice | Matching relic and immediate bonus | Rank 5 evolution |
| --- | --- | --- | --- |
| Dawn Bolt | Split Dawn for spread or Sunlance for a piercing line | Codex of Haste adds fire every third volley | Sunshower targets several enemies |
| Moon Blades | High Tide sweeps out and back or Close Guard spins faster nearby | Whetstone adds a blade | Twin Eclipse adds a counter-rotating ring |
| Ember Bell | Aftershock echoes at its original location or Hearth Ward shields and repels | Iron Heart heals on a successful pulse | Phoenix Bell heals more in crowds |
| Stormcall | Forked Sky chains through packs or Kingslayer hunts strong targets | Stormglass adds a strike | Thunder Crown calls six strikes with extra chaining |

A matching relic takes effect as soon as both items are equipped. With the weapon at rank 5 or higher, look for its evolution on the next level-up or in an eligible chest. The evolution retains your branch. A gold diamond on the HUD indicates a paired relic.

## Cursor handoff

- Keep the internal weapon IDs stable. The visible names changed while older saves, rewards and synergies still use the previous IDs. Older saves default to Dawn Bolt.
- Tune ranks and timings in `src/config/GameConfig.js`, `UpgradeScaling.js` and `EvolutionDefinitions.js`. The draft and pairing logic lives in `src/config/Arsenal.js` and `src/systems/UpgradeSystem.js`.
- Combat and hero skills live in `src/systems/WeaponSystem.js` and `HeroSkills.js`. The art and effect renderers are `PatrolUI.js`, `PatrolEffects.js` and `src/assets/patrol/`. The nine new PNG sheets contain AI-generated artwork created for this project. Some regions share terrain and some enemies still use their existing sprites. Keep the existing credits for older assets.
- Busy waves stack settled gems by cell while preserving per-gem XP rounding. At three nearby chests, additional random elite chest drops become coin pickups. Boss, treasure goblin and event rewards keep their existing rules.
- To verify changes, try each starter with both heroes. Check that R preserves the hovered card once per biome, that taking a second weapon first preserves both branch choices, that each evolution retains its branch and that the original base item cannot return. Check the boss bar, new weapon hints and pickup visibility during late waves. Test in a fresh browser profile to keep your normal progression separate.

## Den and world

- The splash screen and hero portraits use painted references of Odin and Bruce. The ranger retains the internal ID `bramblepaw`. Hero selection and the shared sidebar live in `src/systems/DenHall.js`.
- Patrols use continuous coordinates, with camera-local scenery, seeded chunks and bounded terrain caches. The old limits at ±9,600 no longer relocate actors. Keep the separate radius rules for side arenas.
- The local Python server discovers courtyard PNG replacements when you refresh. For static hosting, add each custom PNG path relative to the courtyard directory to `src/assets/environment/courtyard/overrides.json`. Use JSON null there to probe all possible filenames.

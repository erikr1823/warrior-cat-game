# Warrior Pets

## Start a patrol

Run `npm start` from this directory and open [the local game](http://localhost:8765/). Hard refresh any older tab with Ctrl+F5. Use the same browser and local address as your previous save.

In Warrior’s Den, click a weapon or spell and a hero. These choices are saved between patrols. Press Enter to begin. Move with WASD or the arrows, dash with Space, click to aim a shot and use E or the bottom-right ability for a hero skill. Odin's Iron Oath protects him and knocks back a crowd. Bruce's Starfall fires a piercing fan. Dashes also end with a smaller attack.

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
- Combat and hero skills live in `src/systems/WeaponSystem.js` and `HeroSkills.js`. The art and effect renderers are `PatrolUI.js`, `PatrolEffects.js` and `src/assets/patrol/`. The original patrol sheets contain AI-generated artwork created for this project. Some regions share terrain and some enemies still use their existing sprites. Keep the existing credits for older assets.
- Busy waves stack settled gems by cell while preserving per-gem XP rounding. At three nearby chests, additional random elite chest drops become coin pickups. Boss, treasure goblin and event rewards keep their existing rules.
- To verify changes, try each starter with both heroes. Check that R preserves the hovered card once per biome, that taking a second weapon first preserves both branch choices, that each evolution retains its branch and that the original base item cannot return. Check the boss bar, new weapon hints and pickup visibility during late waves. Test in a fresh browser profile to keep your normal progression separate.

## Den and world

- The splash screen and hero portraits use painted references of Odin and Bruce. The ranger retains the internal ID `bramblepaw`. Hero selection and the shared sidebar live in `src/systems/DenHall.js`.
- Patrols use continuous coordinates, with camera-local scenery, seeded chunks and bounded terrain caches. The old limits at ±9,600 no longer relocate actors. Keep the separate radius rules for side arenas.
- The local Python server discovers courtyard PNG replacements when you refresh. For static hosting, add each custom PNG path relative to the courtyard directory to `src/assets/environment/courtyard/overrides.json`. Use JSON null there to probe all possible filenames.

## Patrol update

- The Den opens with character and power selection. Use the upgrade link to inspect both branches and the evolution. Camp opens the management pages. Use Patrol in the left column to get back to your loadout.
- The six new WebP sheets were generated for Warrior Pets. `HeroAtlas.js` anchors the walking frames to the paws. The source rectangles and display sizes of the fort and village are in `EnvironmentAssets.js`. `CourtyardLayout.js` defines the streets, buildings and collision footprints together. `Trail.js` blends the road edges and scatters vegetation across chunk boundaries.
- The courtyard now has five types of surrounding district. Buildings, walls and fountains block movement there. Other biomes use decorative scenery and open trails. At ten minutes, five earlier biomes rotate every two minutes.
- `PatrolUI.js` shares the same card art and layout across level-ups, merchant offers, shrine blessings, clan choices and rescues. Walk to the labeled trading stall to shop. Select an item with the mouse or number keys. Space or Enter closes the shop, leaves a shrine, or collects the current chest reward.
- Test the path north through the gate, the streets around the outposts, both flanks, saved hero selection, double purchases, shrine consequences, and multi-reward chests. Check the music override at the first boss and the return to the current biome after victory.

## Patrol music credits

These recordings are listed as CC0 on OpenGameArt. They were normalized, converted to stereo MP3 at 112 kbps and are served locally from `src/assets/audio/patrol/`. The original menu theme stays in the Den. See `AudioSystem.js` for the track map and transitions.

| Area | File | Music | Creator |
|---|---|---|---|
| Castle Courtyard | hope.mp3 | [Hope](https://opengameart.org/content/hopeorchestral-battle-music) | MintoDog |
| Summer Forest | fairy.mp3 | [Fairy Battles](https://opengameart.org/content/fairy-battles) | MintoDog |
| Moonlit Forest | heart.mp3 | [Heartfelt Battle](https://opengameart.org/content/heartfelt-battle-loopable-fantasy-stringspianohorn) | request |
| Ancient Crypt | labyrinth.mp3 | [Great Labyrinth](https://opengameart.org/content/great-labyrinthorchestral-dungeon-music) | MintoDog |
| Graveyard Grounds | final.mp3 | [The Final Battle](https://opengameart.org/content/the-final-battle) | skrjablin |
| Cursed Ruins | heavy.mp3 | [Heavy Battle 1](https://opengameart.org/content/heavy-battle-1) | MintoDog |
| Royal Archive | house.mp3 | [Funky House](https://opengameart.org/content/funky-house) | Of Far Different Nature |
| Plague Vault | hard.mp3 | [Hard Dungeon](https://opengameart.org/content/hard-dungeon) | MintoDog |
| Frost Barrow | winter.mp3 | [Bells of Winter](https://opengameart.org/content/fantasy-song-pack-volume-1) | troubadour |
| Bone Crypt | depths.mp3 | [Heavy Dungeon](https://opengameart.org/content/heavy-dungeon) | MintoDog |
| Boss encounters | boss.mp3 | [Hard Boss Battle 1](https://opengameart.org/content/hard-boss-battle-1) | MintoDog |

# Warrior Pets

## Start a patrol

Run `npm start` from this directory and open [the local game](http://localhost:8765/). Hard refresh any older tab with Ctrl+F5. Use the same browser and local address as your previous save.

In Warrior’s Den, select Loadout to choose a hero and a weapon or spell. These choices are saved between patrols. Press Enter to begin. Move with WASD or the arrows, dash with Space, click to aim a shot and use E or the bottom-right ability for a hero skill. Odin's Iron Oath protects him and knocks back a crowd. Bruce's Starfall fires a piercing fan. Dashes also end with a smaller attack.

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

- The Den opens at the hearth. Loadout shows the two branches and evolution for each starter. Choose Manage Camp to browse the other buildings.
- The hero and environment WebP sheets were generated for Warrior Pets. `HeroAtlas.js` anchors the walking frames to the paws. The source rectangles and display sizes of the fort and village are in `EnvironmentAssets.js`. `CourtyardLayout.js` defines the streets, buildings and collision footprints together. `Trail.js` blends the road edges and scatters vegetation across chunk boundaries.
- The courtyard now has five types of surrounding district. Buildings, walls and fountains block movement there. Other biomes have open trails, landmark footprints and passable shallows. At ten minutes, five earlier biomes rotate every two minutes.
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

## Hearth update

Open **Loadout** to select the pet and starting power. The Den remembers those choices. Press Enter from the Den to start immediately. Manage Camp opens Training Hollow. Use the sidebar to reach the Journal, Trophy Hall and other buildings. Escape returns to the Den from a panel.

- Combat uses a two-second streak window. The counter appears at five kills. A limited pool draws flares, crescents, fire and lightning. Streaks have no damage multiplier. Life Steal heals at most once every 0.55 seconds and the Bell’s defensive effects share a 1.65-second recovery.
- The first endless cycle starts on floor 11. Packs close in from different sides, with faster wings and a gap. Beginning at 10 minutes 33 seconds, a red circle occasionally appears ahead of the pet. The gold arc fills over 1 to 1.32 seconds. Turn, stop short or dash out. A second and third circle join at 15 and 25 minutes. Marks do not follow the pet.
- Enemies far outside the camera retire without a reward. Distant bosses return from beyond the leading edge with their remaining health. Inactive loot is stored in map cells in memory for the current run. Returning restores the drops. Magnets recall coins and XP plus the closest chest within 1,300 units. Other chests stay available where they dropped.
- Follow the gold glints at bridges, cottages, springs and abbey ruins. The first cache per region visit grants 12 coins. Shallow water is passable. Buildings, ledges and abbey piers have collision. The roads and sites use shared world coordinates.
- Run the smoke checks in a fresh browser profile. Visit all camp buildings, buy one upgrade, reload and check the rank. Try both heroes, the eight branches and each side arena. Check the transition after the tenth guardian, warning signs, the escape portal, long-distance travel and magnetic pickup. For heavy scenes measure frame intervals separately from accelerated simulation time.

### Original artwork

The built-in imagegen tool generated the [Den background](src/assets/patrol/hearth.webp) and [transparent landmark atlas](src/assets/patrol/landmarks.webp) for Warrior Pets. The game uses compressed WebP copies.

<details>
<summary>Generation prompts</summary>

**Den**

Create an original hand-painted dark fantasy game environment background illustration for the interior home hub of Warrior Pets. WIDE cinematic 16:9 landscape, detailed, finish like premium illustrated fantasy game key art, graceful bold ink silhouettes and warm hand-brushed gouache highlights, rich dark indigo and crimson shadows, amber firelight and deep cold teal twilight. Very inviting but grand. A single continuous medieval vaulted timber and stone great hall seen from inside at eye level. FOCUS COMPOSITION: upper left third a giant orange fire blazing in a stone fireplace, iron anvil beside it, neatly racked armor, wrought iron fixtures. Dead center in far wall a huge open Gothic arched double doorway to luminous blue mountains, a river winding to a distant castle under moonlight. Right third a wooden staircase next to a magical study, bookcases and a lectern with radiant cyan open book, potions. Hanging burgundy banners embroidered with small gilded pawprint sigils. In the lower MIDDLE foreground at 52% image height, two clearly visible friendly heroic animals sitting together by a round crimson patterned rug on flagstones, looking gently toward viewer, both naturally quadruped: on left an athletic BLACK PIT BULL with folded ears and thin white stripe up his forehead, broad white chest, antique gold breastplate, crimson scarf/cape, on right a smaller brown striped tabby cat with white bib and white paws in green ranger hood with gold trim. Both surrounded by warm orange rimlight. Their faces sit halfway up the picture, their paws no lower than 70% down, together occupy central third of canvas. Keep bottom quarter shadowy with just rug and stone floor for interface. Beautiful directional lighting, clean readable composition, lavish architectural detail without clutter. NO writing, typography, border, HUD or labels, no humans.

**Landmarks**

A production-ready game environment sprite atlas, exactly square with 4 clearly separated transparent alpha sprites in an invisible two by two grid. Four original scenic landmarks, top-down three-quarter view for a painterly action RPG with orthographic perspective, same light from upper left, crisp edges, detailed broad hand-painted brushwork, jewel tones and deep occlusion shadows. EACH fills its own square quadrant with empty clear margin all around. Every asset complete and self-contained. No frames, grid, lettering, UI, people or creatures. Top left: a shallow oval pond of sparkling deep turquoise clear water with a short wide weathered wood bridge leading vertically from south to north over its center (we see the path on top), a rim of moss stones, reeds, white lily pads. Top right: an ancient thick oak stump with a round door, round lantern-lit windows, wooden roof, a mossy treehouse cottage with a few mushrooms, nestled into the roots. Bottom left: a short mossy ledge with a beautiful blue mini waterfall dropping into a clear, small, contained rocky pool surrounded by ferns and boulders. Bottom right: small fantasy ruined stone abbey with a broken Gothic arch, violet stained glass rosette, stairs, twin lanterns, purple ivy and low walls. Outside each asset completely transparent, no glow outside the outline. Each sprite fully contained, identical size and generous spacing between quadrants.

</details>

## Pet Workshop

From Warrior’s Den, open **Pet Workshop** at the top. Choose Dog or Cat, name the pet and choose a front-facing photo. Tap each eye in the photo, then adjust zoom, tilt and position. The two gold rings should lie over the eyes. Try the four views and Walk before choosing **Save & equip**. On supported phones, **Take photo** uses the system camera picker.

The workshop paints the crop onto the hero’s existing animation sheet. It projects a single cheek onto the profile and mirrors the other side. Ear outlines, armor and anatomy come from the selected hero. Coat shading is estimated from the forehead. A photo with even lighting and a closed or slightly open mouth gives the most reliable result. The back view uses sampled colors. Each hero keeps its own skill, mastery and equipment.

The local browser stores one 360 × 360 crop, name and cloak color per base hero. Original photos, names and crops are excluded from leaderboard submissions and challenge URLs. The original file is never uploaded. Changing browser, clearing site data or opening a different origin changes which pets are available. **Use Odin** or **Use Bruce** keeps the crop and disables the skin. Select **Save & equip** to use it again. **Delete photo** removes that hero’s saved profile after confirmation.

## Manage Camp

- Merchant Stall exchanges 80 Spirit Shards for two Ancient Bones, one bone for 40 shards or 40 shards for 35 Memory Coins.
- Clan Members shows three helper slots. Assign from the roster and remove with either the slot or the roster card.
- Elder’s Tree shows live progress and one-time rewards. Friend rank or higher qualifies for the clan quest.
- Relic Shrine includes the best collected ranks and evolution recipes with their required ranks.

With the local server running, use `node scripts/check-workshop.cjs` to test both pet slots, animation frames, restoration, deletion, the four camp panels and a Nightmare start. It uses the same Playwright setup as the stress test below.

## Normal and Nightmare

Select a mode in the Den, then begin the patrol. Normal is the default on page load. Restart repeats the mode of the last run. The mode selector also applies when starting from Loadout or Hero Mastery.

- Nightmare increases regular spawn pressure by 85% before the crowd limit. Reinforcements arrive from multiple directions and the first purple rift opens after a warning at four seconds. Regular foes start with 48% more health, 23% more speed and 65% more damage before rounding. Red pursuit marks start at 24 seconds.
- Guardians arrive ten seconds earlier, have 60% more health, move 24% faster and deal 50% more damage. They rest less between attacks. Attack warnings still give the same time to react.
- Nightmare awards 50% extra Spirit Shards on the results screen, rounded down. The personal best is stored locally by seconds survived, with kills as the tiebreaker. Nightmare runs use their own results panel and stay off the shared leaderboard. Hero mastery, guardian seals and camp progression are shared.
- **Perfect dash** through a hostile projectile or a detonating circle to pull XP within 520 units and remove 1.25 seconds from the remaining hero cooldown. Only one reward can trigger per dash. The red horseshoe magnet recalls XP and coins from across the map plus the closest chest in range.

## Challenge a friend

[Open the Nightmare Den](https://warrior-cat-game.vercel.app/?mode=nightmare) or select Nightmare from the regular Den. On the results screen, **Copy challenge link** creates a URL with the mode and the whole seconds survived on that attempt. Share it to set a target. The other player must last at least one full second longer. This is a friendly challenge with editable times and independent spawns. It does not submit scores or transfer saves.

To check locally, run `node scripts/nightmare-challenge.cjs` with the same browser setup as the stress test below. It uses a simulated clipboard inside the test page.

## Performance checks

Press **F3** during a patrol to see measured frame rate, battlefield resolution and live object counts. The HUD and input coordinates stay at 1920 × 1080. The world canvas targets 60 FPS and can range from 768 × 432 to 1920 × 1080. Repeated late frames lower the world resolution, then sustained smooth play allows it to recover. Enemy budgets, effect lifetimes and the particle pool are independent of this adjustment.

To repeat the synthetic test, start the local game on port 8765 and run `node scripts/stress-patrol.cjs` with Playwright and Chromium available to Node. Set `PATROL_CHROMIUM` if using an existing browser executable. The script runs an isolated headless session at a 1920 × 1080 viewport. It starts in Moonlit Forest on Nightmare, initializes 120 crystals, keeps at least 240 enemy entries and 220 distinct active particles, and prevents death and choice menus from interrupting the sample. It runs the actual update and render functions, warms up for 90 frames and measures the next 310 animation frame intervals. Compare p95, frames above 22 ms and resolution together with the average. Results depend on the display, browser and hardware.

## Guardian patrols and Hero Mastery

Open **Hero Mastery** in the Den to choose the next pet, review seals or change paths. The paths are free to swap between patrols. Each pet has an independent record. Existing saves start the new track at rank 1. Regular kills award 1 mastery, elites 4 and guardians 75. Defeat a guardian to light its seal for the active pet. Rank gains take effect during the patrol. The first path is active by default at rank 2. The results show how much mastery the patrol earned.

| Rank | Total mastery | Odin | Bruce |
| --- | ---: | --- | --- |
| 2 | 120 | Bastion clears nearby hostile shots and grants 1.1 seconds of protection. Aftershock repeats Iron Oath at 60% damage after 0.45 seconds. | Deadeye narrows Starfall and adds two pierces. Nightfall adds five arrows behind Bruce. |
| 3 | 700 | A wider dash shockwave | Two more arrows on a dash with a target |
| 4 | 3,200 | Iron Oath recharges in 4.2 seconds | Starfall recharges in 4.2 seconds |
| 5 | 11,000 | Every third dash casts Iron Oath for free | Every third dash casts Starfall for free |

Each of the first ten floors lasts at least a minute. The guardian arrives 29 seconds in on Normal or 19 seconds in on Nightmare. When the floor runs out, the biome waits for the guardian to fall. Survival time keeps counting. The endless rotation then revisits five regions in two-minute stages, with the guardian arriving 49 seconds into each one on Normal or 39 seconds in on Nightmare.

| Biome | Guardian | How to dodge |
| --- | --- | --- |
| Castle Courtyard | Ironmane | Step across the charge lane before its bright line fills. |
| Summer Forest | Briarhart | Cross the root wall early. Watch for a staggered second row. |
| Moonlit Forest | Vesper | Weave through alternating fans of feathers. |
| Ancient Crypt | Akhru | Move diagonally out of the five seals. |
| Graveyard Grounds | Mourning Wing | Find the opening in the line of spirits. |
| Cursed Ruins | Caldera | Leave the fault sideways before the eruption travels along it. |
| Royal Archive | Lexara | Walk between the crossed volleys and turn with the pattern. |
| Plague Vault | Blighttail | Escape the expanding spore pattern and sidestep the bolts. |
| Frost Barrow | Rimehide | Leave through the break in the ice ring before the center explodes. |
| Bone Crypt | Ossaryn | Follow a gap between the three arms of the spiral. |

Purple rifts warn of reinforcements for 1.15 seconds. The first pair advances faster. A rift skips enemies that would appear too close to the player or inside a structure. The standard spawn budget is 216. Splits and special encounters can briefly exceed it.

Defeated enemies break into fading fragments. A busy frame uses fewer fragments on additional kills. Blue, green and red XP crystals have distinct sizes, a glint and a trail while moving. The XP bar flashes on pickup. Fire and poison finishing blows also grant full kill rewards.

### Local regression checks

- With an older save, visit Hero Mastery, earn 120 points, change paths, switch pets and reload. Confirm each pet kept its own progress. Check rank 5 by dashing three times while the skill is cooling down.
- Keep Ironmane alive past 1:00. Defeat him and check for one reward, one seal and a transition to Summer Forest. Repeat a killing blow using burn or poison. Make sure the second effect cannot reward the kill twice.
- Try a dense pack, then pull all three crystal colors in with a magnet. Check XP totals and the HUD flash after a multi-level pickup. Track frame intervals separately from accelerated testing.

### Guardian art

The built-in imagegen tool created the original illustrations. The game loads the following transparent WebP atlases locally. The first six guardians use the first sheet and the remaining four use the second. The third adds six structures to the landscape. The last two slots on the second sheet are spare art.

[wardens.webp](src/assets/patrol/wardens.webp)

<details>
<summary>Generation prompt for wardens</summary>

```text
Production 2D fantasy action RPG game asset sprite sheet, WIDE landscape 3:2 aspect ratio. Exactly SIX separate full-body original monster bosses on transparent background arranged perfectly in a strict invisible grid of THREE columns and TWO rows of identical square cells. Center EACH character at the middle of their own square, same height throughout. Keep each ENTIRE silhouette including extremities inside the inner 84% of its cell with ample transparent gutters between rows and columns for cropping. NO overlap, no text, no frames or grid lines, no shadows or ground planes or bases, no props outside the figures, no extra characters. Bold, fierce, beautiful designs for a top-down action roguelite. Painterly high-end 2D dark fantasy ink illustration with controlled sharp black contour lines, deep cool shadows, cel-painted bold planes of vibrant jewel tones, crisp golden and icy rim light, strong readable shapes and great silhouette even at thumbnail scale. All seen from a three-quarter slightly overhead elevated view facing toward camera, poised for action, semi-stylized chunky proportions. Each distinct character has two bright glowing eyes and a single luminous color accent. Top left: the massive Gatekeeper, a bipedal black iron armored lion knight with a crimson cape, antique gold lion helm, enormous gauntlets and a sweeping mane. Top middle: a quadruped towering ancient elk made of living oak, green leaf crown, intricate branching antlers with dangling golden lanterns, lime eyes. Top right: a giant mystical lavender blue horned owl with crescent-moon crest and starry cobalt wings raised. Bottom left: a hooded mummified jackal king, midnight blue linen bands, turquoise soul fire, ancient gold mantle. Bottom middle: a fearsome skeletal raven with curled wings perched on ghostly wisps of sea-green spectral mist, bone beak and tiny silver crown. Bottom right: lumbering obsidian and molten magma stone golem with glowing red-orange cracks and enormous fists.
```

</details>

[lords.webp](src/assets/patrol/lords.webp)

<details>
<summary>Generation prompt for lords</summary>

```text
Production 2D fantasy action RPG game asset sprite sheet, WIDE landscape 3:2 aspect ratio. Exactly SIX separate full-body original monster bosses on transparent background arranged perfectly in a strict invisible grid of THREE columns and TWO rows of identical square cells. Center EACH character at the middle of their own square, same height throughout. Keep each ENTIRE silhouette including extremities inside the inner 84% of its cell with ample transparent gutters between rows and columns for cropping. NO overlap, no text, no frames or grid lines, no shadows or ground planes or bases, no props outside the figures, no extra characters. Bold, fierce, beautiful designs for a top-down action roguelite. Painterly high-end 2D dark fantasy ink illustration with controlled sharp black contour lines, deep cool shadows, cel-painted bold planes of vibrant jewel tones, crisp golden and icy rim light, strong readable shapes and great silhouette even at thumbnail scale. All seen from a three-quarter slightly overhead elevated view facing toward camera, poised for action, semi-stylized chunky proportions. Each distinct character has two bright glowing eyes and a single luminous color accent. Top left: a soaring regal arcane sphinx with paws, deep cobalt and gold wings, a radiant open spellbook levitating close in front of its chest. Top middle: monstrous plague rat alchemist with neon lime bubbling flasks strapped to its back and a tattered purple cloak. Top right: hulking ice bear with frost-covered deep blue fur, enormous cyan ice shards growing from its back. Bottom left: towering undead skeletal dragon with compact furled wings, glowing crimson eyes, black spikes and a curling bone tail. Bottom middle: a mossy tusked boar charging, green eyes, bronze armor. Bottom right: hovering animated suit of ancient purple steel armor full of violet energy, torn dark purple cloak.
```

</details>

[sanctums.webp](src/assets/patrol/sanctums.webp)

<details>
<summary>Generation prompt for sanctums</summary>

```text
A landscape 3:2 production sprite atlas of SIX hand painted 2D game architectural props seen from above at the same slightly elevated three-quarter top-down orthographic view, for an original lush gothic fantasy game. Transparent background. EXACTLY THREE columns across and TWO rows down in six equal invisible square cells. Each prop is isolated and centered in the middle of its own cell, base and roof shown, fully within the inner 83 percent with transparent margin. Each prop includes a small irregular floor footprint that blends into the ground. No labels, no writing, no frames, no grid, no characters, no flat backgrounds. Crisp detailed painterly ink silhouettes, sculptural shapes, warm light and cool deep shadows, detailed decorative stonework, plants, fantasy details and luminous accents. Top left: ancient woodland stone arch draped with ferns and pale pink blossoms, two warm lanterns. Top center: ornate blue marble lunar oracle pool with a big slender golden crescent moon sculpture and glowing lavender water. Top right: weathered crypt mausoleum, dark gothic stone peaked roof, wrought iron double doors, carved skull keystone, teal lanterns. Bottom left: shattered black stone gothic belltower with large cracked bronze bell suspended over glowing orange cinders, rubble and embers. Bottom center: gorgeous royal library alcove with arched mahogany bookcases, a beautiful brass armillary sphere, stained glass and tiny candles. Bottom right: alchemist's poison refinery, huge bronze and iron vat of bubbling luminous lime green liquid, pipes, smaller copper tanks, glass bottles on dark cobble foundation.
```

</details>

## Town Square and mobile controls

Choose **Visit Town Square** or press **T**. You can also go straight to the Den with Enter. In the square, tap a sign or a resident, tap the ground to walk, or use WASD and E. The gate begins a run with the current hero, power and difficulty. The other hero opens your loadout. Rescued friends appear around the square. The market keeper trades supplies and the herald shows all five clan standings.

Opening town in another tab of the same browser profile on the same origin shows a visitor. Only an ephemeral tab ID, base hero, position and direction are broadcast. The channel closes when you leave. Workshop images and names stay private. There is no cross-device presence or co-op.

Play in landscape. If a phone stays in portrait lock, turn it sideways. Use Full screen where supported. In menus, pinch to enlarge and drag to pan. Pinch back to the original size to swipe long camp lists. On patrol, steer on the lower left, tap the field to fire, and use the two right-hand buttons for Dash and your hero’s skill. Pause at the top right for audio controls. Switching apps pauses the patrol on touch devices.

**Leaderboards** saves up to ten Normal and ten Nightmare runs per browser and origin. Ranking uses whole seconds, kills and final level. A preexisting Nightmare best can appear without a recorded level. Runs using time jumps or god mode don't qualify. The shared board uses the existing Supabase table and only accepts Normal runs. The database requires survival time greater than 10 seconds, so 11 is the earliest eligible whole second. Open **View global scores** after a run, enter a public name and choose **Submit** to post. Neither visiting town nor opening personal records posts a score.

With the local dev server and Playwright available, run `node scripts/check-town.cjs` and `node scripts/check-mobile.cjs`. Set `PATROL_CHROMIUM` to choose a Chromium binary. These scripts use new, temporary browser profiles and block external calls. Online reads and submissions are simulated for regression testing.

<details>
<summary>Original town assets and prompts</summary>

The built-in imagegen tool generated both assets. The browser loads compressed WebP copies.

`src/assets/patrol/town.webp`

```text
Use case: stylized-concept. Asset: Warrior Pets playable RPG town square background. Create one full bleed, wide 16:9 landscape game map painting viewed from an elevated, orthographic 3/4 top-down RPG camera, facing north. It fills one gameplay screen. No horizon or sky, no vanishing point. A cozy autumn medieval castle village at blue hour. Hand-painted storybook fantasy action game art, precise fine ink contours, rich dark purple shadows and crisp edge lighting, deep wine colored roof tiles, intricate exposed timbers, warm pools of honey lantern light, a few bright scarlet maple trees at the edges. A welcoming home base for animal heroes. The central 60% of the image is a broad, inviting fully OPEN paved square of muted blue slate cobbles, swept bronze leaves near the perimeter, a subtle small worn brass paw-print crest inlaid flush with the ground at the center, navigable in every direction. Quiet values and readable silhouettes to support gameplay sprites. All buildings face the viewer, straight across, doors at ground level. A fortified stone arch gate flanked by two torchlit towers and burgundy paw-print banners stands centered on the upper edge at x=50%, with a path leading out through the gate. Upper left x=21% a cozy warm lit timber lodge with a round gold paw tavern emblem and open doors. Upper right x=79% a clan hall with five different colored long pennants. Lower left edge x=10% a small open marketplace with a striped red and cream awning, fruits and a few crates. Lower right edge x=90% a large wooden quest board with pinned parchment sheets beside an amber lamp under orange autumn foliage. A low wall, barrels and dark bushes at bottom corners. Keep foreground center broad, dark and empty. At this scale a character would be 11% of screen height. Absolutely NO people, no characters or animals, no monsters, no UI, no text, no letters, no numbers, no logo, no watermarks, no frame, no border. No fountain or props in plaza. Polished, atmospheric and detailed, like lovingly painted game environment art.
```

`src/assets/patrol/keepers.webp`

```text
Use case: stylized-concept. Asset: transparent RGBA game sprite strip, landscape aspect ratio 2:1. Exactly TWO separate full-body original NPC character sprites, spaced widely, painted in the same scale, fantasy RPG character tokens with finely inked dark outer contour and crisp hand-painted gouache details, warm amber rim light and cool purple shadows. Camera looking slightly down on the short upright animal townsfolk, readable at tiny onscreen size, stout proportions with expressive big heads and small booted feet. Arrange on one horizontal row in two equal square cells: one figure centered exactly at 25% of canvas width, the other at 75%. Both occupy 82 percent of the canvas height with a clear margin top and below their feet. Left character: smiling plump anthropomorphic red fox fruit merchant with fluffy white cheeks and rust ears, red kerchief, tan leather apron over rolled cream sleeves, fluffy red tail, holding a woven basket full of shiny red apples, upright relaxed stance three quarters facing the viewer's RIGHT. Right character: a dignified grey and white snow lynx clan herald with tufted ears, dark indigo velvet cape and cream collar with a round golden paw brooch, small leather satchel, holding a tied roll of parchment, upright still stance three quarters facing the viewer's LEFT. The two characters have distinctly different silhouettes. Blank transparent background, NO background color, no shadows on floor, no floor, no circles or bases, no props outside characters, no text, no FX, no border, no cropping.
```

</details>

## Rebuild the Kingdom

Open **Visit Town Square** and tap **Kingdom** at the lower right, or press **T** then **K**. Select a landmark to see which guardian guards it. Arrow keys move between projects. Enter toggles the selected favor. At the Night Market press 2 for Moonveil. Tap a restored landmark to inspect its gift directly. The gate sign always starts a patrol.

A guardian’s first defeat restores its landmark immediately in this browser’s save. All playable pets, both difficulties and the Workshop share one town. Repeated victories keep their ordinary rewards. Existing saves inherit the union of Odin and Bruce’s guardian seals on first load. Subsequent debug runs cannot restore buildings. The town does not sync between devices, different site addresses or browser profiles.

You can equip one favor for future patrols. Changing it replaces the previous choice. The royal crown is cosmetic and can be worn alongside any favor. Rescued cats return to town as you find them. The new illustrations appear in the square and Den, with the original movement sprites retained in combat.

| Guardian | Restored site | Gift |
| --- | --- | --- |
| Ironmane | Crown Gate | Fleet paws shortens dash cooldown by 10%. |
| Briarhart | Moonbloom Garden | Second bloom heals 20% once after a nonlethal hit leaves you below 35% HP. |
| Vesper | Night Market | Quickening cuts skill cooldown by 16%. Moonveil protects you for 1.4 seconds on a manual hero skill. |
| Akhru | Beacon of Souls | Soul magnet extends pickup range by 20%. |
| Mourning Wing | Odin’s Monument | Iron heart adds 12 maximum HP. |
| Caldera | Ember Forge | Heavy blows grants 12% extra damage at a cost of 5% movement speed. |
| Lexara | Bruce’s Monument | Swift strike adds 7% attack speed. |
| Blighttail | Apothecary | Sage’s tonic grants 8% extra XP. |
| Rimehide | Frost Lanterns | Ice runner increases movement speed by 9%. |
| Ossaryn | Royal Standard | Wear a gold crown in the square and on patrol. |

Run `node scripts/check-kingdom.cjs` against the local server with Playwright. The test uses a new browser profile and intercepts outside traffic. It accelerates actual boss spawns and damage resolution, checks saved progress and old saves, rotates the mobile viewport, and verifies the effects. It does not measure how difficult each fight feels.

## Phone artwork and startup

A coarse pointer selects compact versions of the ten opening images. They use the full-size atlas dimensions, encoded as WebP at quality 75. Update matching `.phone.webp` files if those originals change. The initial patrol waits for the hero, slate, enemies, and the four courtyard prop sheets. Players can cancel a pending launch. Retry requests the original if a compact asset fails. The other biomes and decorative layers stream in the background. Town-only art loads on demand.

Run `node scripts/check-loading.cjs` to hold a wall image, cancel, force a failed response and verify that the full-size fallback starts a Nightmare patrol. Use `node scripts/check-mobile.cjs` to exercise mobile navigation and purchases, including the rare chest that opens after the merchant closes.

<details>
<summary>Original town artwork prompts</summary>

`src/assets/patrol/kingdom.webp` at 1254 × 1254

```text
Create an ORIGINAL, professional, high fantasy isometric RPG town sprite atlas. TRANSPARENT PNG square texture, EXACTLY THREE ROWS BY THREE COLUMNS of nine SEPARATE painted game props, all on fully transparent background. Arrange as a perfectly regular invisible grid with centers at 1/6, 3/6, 5/6 on each axis. Each item must fit INSIDE its own square cell with fully TRANSPARENT clear margins all around. No overlap, no shared ground, no lettering, no labels, no borders, no decorative dividers. No flat color or checkerboard background.
Style: lush meticulously illustrated hand-painted 2.5D videogame sprites for a cozy medieval autumn animal kingdom at blue hour. Directly front view looking down from slightly above (25 degrees down), slightly visible tops. Strong confident dark ink silhouettes. Beautiful cinematic orange torchlight from upper left, rich navy purple shadow, crisp little gold glints, intentional painterly details, medieval oak, chiseled blue violet cobblestone and gold trim. Bold readable shapes even when small. Not cartoon emoji, not flat vector, not photographic, no 3D renders. Each object complete, including small base. No projected shadow or background effects outside the silhouette.
Row 1, from left to right:
1. A broken crumbling pile of purple-gray castle wall rubble with snapped wooden scaffolding beams jutting upwards and tattered red cloth, no flames.
2. A gorgeous magical garden, waist high circular carved-stone planter overflowing with lush luminous turquoise and pink enchanted flowers, surrounded by emerald foliage, short curved vine arch on top.
3. A cozy midnight traveling wizard shop. A charming purple and midnight blue striped awning with hanging tiny gold stars and a large gold crescent moon on the roof, wooden counter, glowing violet spellbooks, little glass flasks and lamps.
Row 2, left to right:
4. Ancient Egyptian-style slender dark lapis obelisk with gold ornamental diamond inlays and a glowing turquoise gemstone on a slate pedestal.
5. A magnificent commemorative antique golden bronze statue of a broad-faced short-haired floppy-eared heroic pitbull dog in knight armor and cloak, on its own squarish stone plinth, facing right, a sculpture.
6. A small magical blacksmith's forge of arched dark stone bricks and iron, roaring bright orange fire and a little anvil at the side.
Row 3, left to right:
7. Matching golden bronze statue of an alert pointed-eared heroic cat archer, in hooded cloak, on its own squarish stone plinth, facing left, a sculpture.
8. Alchemist wooden worktable, snug collection of tiny glowing green potions, copper alembic and mortar and pestle with sprigs of herbs.
9. A tall antique gold lamppost on stone foot, sapphire blue glowing medieval lantern topped with ice crystal, small icicles.
```

`src/assets/patrol/residents.webp` at 640 × 640

```text
Original fantasy action RPG NPC game sprite atlas, square transparent PNG. EXACTLY FOUR individual, distinct, anthropomorphic feline villagers on a completely TRANSPARENT BACKGROUND. Perfect 2x2 grid, no dividers, one full body cat centered INSIDE each separate quadrant. These are beautiful polished hand-painted, richly detailed but very clear game sprites intended for a medieval animal town in autumn torchlight, not cards. Exactly the same camera and height for all four characters, soft semi-realistic illustrated storybook art, oversized heads, expressive eyes, compact two-legged proportions around 3 heads high, long furry tails, believable lively feline faces. Facing slightly to the viewer’s RIGHT in three-quarter view with both eyes and both boots visible. Slightly elevated camera looking down 15 degrees. Relaxed standing, grounded. Warm golden highlights from the upper left, crisp rich dark plum contour along their silhouettes, cold reflected blue light from the right, gorgeous tactile leather, cloth and fur. Get the anatomy and the small readable shapes right.
Top left: Reedwhisker, a sweet pale red and white fluffy ginger tabby cat river scout with a bright teal blue scarf and blue short cape, navy leather boots, one paw holding a small brass spyglass at his belt, a little reed tucked behind his ear.
Top right: Nightshade, a gorgeous jet-black short-haired cat with brilliant yellow eyes and a rich deep purple medieval ranger hood, leather pauldrons, boots, embossed golden clasps, paws folded, mysterious and calm.
Bottom left: Swiftcloud, a lithe white fur cat with gray ear tips, bright blue eyes, saffron yellow windblown cloak and golden headband with a feather, brown traveler jerkin and boots, holding a rolled parchment map.
Bottom right: Mistleaf, an adorable silver gray striped tabby cat village herbalist with green eyes, wearing a long moss-green hooded tunic trimmed in gold, soft leather boots, carrying a wicker basket of lavender and medicinal herbs with a glowing green potion and tiny pale pink flowers.
Everything including tails and feet must fit INSIDE its own square tile with CLEAR EMPTY MARGINS on all sides. No shadows underneath, no floor, no external glows, no scene, no background, no words or symbols or captions, absolutely no card borders or grid lines. Alpha transparent off the four characters.
```

</details>

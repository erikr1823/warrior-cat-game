# Warrior Pets

## Guardian rematches, curses and terrain

- In **Town Square → Tavern → Yard**, tap **Guardian rematches** or press R. Ironmane is available immediately. Meeting another guardian in battle unlocks practice even if you lose. Pick Normal or Nightmare for a level 5 fight as your lead pet, or use **Wave drill** to counter three Crown waves. Retry or leave from the pause and results screens. Practice awards no loot, scores or permanent progress.
- In **Patrol** or **Nightmare**, defeat a guardian and select the next road. Tap **Add curse** or press X. Choose a banner, bind it and travel. You can change your mind before setting out. Skip this step for an ordinary road. Outrun Ashfall’s paired explosions, dash through Hollow Moon’s hunter, or escape Thornbound through a diagonal gap. Beat that road’s guardian for the banner. Tap a banner at **Tavern → Home** to fly it by the gate or lower it. Banners are cosmetic.
- In outdoor combat, land a dash or hit with the main strike of a learned spell. Before learning a spell, Firestep and Stormstep use their starter elements. Up to five patches can be active. The pale rim shows remaining time.
  - **Frost** freezes water, mud and lava for 5.5 seconds. Hold the intact sections of Shardfall Bridge for 4.5 seconds.
  - **Fire** burns foes, turns water to projectile-clearing steam and breaks the guards’ shields at Ember Keep.
  - **Storm** electrifies water and can ring the first bell at Silent Ward from a distance.
  - **Shadow** slows enemies and stops new resurrections at Whispering Graves for five seconds.

With the local game running and Playwright installed, run `node scripts/check-trials.cjs` and `node scripts/check-ground.cjs`. Set COOP_TEST_ORIGIN to the local game URL if using a port other than 8787. With port 8765, `node scripts/stress-patrol.cjs --trials` measures dense combat and `node scripts/soak-patrol.cjs --assist` plays a ten-minute Patrol in real time with logged low-health refills. Omit --assist to test survival without refills. Add `--nightmare` to test Nightmare.

### Missing art and pickup checks

Run `node scripts/check-visibility.cjs` with Playwright to stream image headers before the rest of the pixels. The test uses a temporary loopback server and checks pet frames, all regional walk cycles in both directions, guardian art, equipment, the Wild Hunt bell and landmark collisions. It fails if a partially loaded sheet produces permanently invisible sprites. The ground test also checks for a stale magnet blocking later drops. Regular drops still share one nearby magnet. A guardian’s guaranteed drop gets priority.

## New moves to try locally

- Tap the lead pet in Town Square to hear a remark. Tap a squadmate to swap as usual. The Den shows which guardian seal that hero is missing next. Open Hero Mastery and tap a guardian portrait for its location, signature attack and a way to counter it.
- In Patrol, Nightmare, Campaign and offline Expeditions, watch for a **Crown wave** from phase two of a guardian fight. Move into the gold opening to pass safely or dash across the red rim as it reaches you. A successful counter stuns the guardian for 1.15 seconds and exposes it for 2.8 seconds. The gap narrows in phase three and on Nightmare.
- Learn a spell at level 5 or later. Its primary strike leaves a temporary rune. Dash through it within 2.65 seconds. Fire leaves a burning path, Frost slows nearby enemies and erases hostile shots, Storm chains lightning and Shadow pulls enemies toward a decoy. Each rune pays out once. These moves use the existing dash controls and do not change online play, Beacon Run or Kingdom Defense.
- Open **Battle report** on the patrol or chapter results screen to see attack totals by type, the last three hits, and a suggestion for your next run. Totals count actual HP removed, including lingering damage. The report stays in memory until the next run.

With the game running locally and Playwright available, run `node scripts/check-reversal.cjs` for a touch walkthrough and controlled tests of all ten guardians, all four rune effects, rotation, results and retry.

## Paw of Fame

In Town Square, tap Queen Reese’s golden statue by the merchant or press **R**. You can also enter through **Tavern → Memorial → Paw of Fame**. Tap **Light a candle** or press Enter. A local copy with the optional private photograph shows the framed portrait instead. Tap it to enlarge it. Use Back or Escape to return. This tribute is always open and independent of guardian unlocks.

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

Open **Pet Workshop** in Warrior’s Den or Squad Expedition. Select Odin, Minnie, Bruce or Whiskers. Choose Dog or Cat, name the pet and choose a front-facing photo. Tap each eye in the photo, then adjust zoom, tilt and position. The two gold rings should lie over the eyes. Try the four views and Walk before choosing **Save & equip**. On supported phones, **Take photo** uses the system camera picker.

The workshop paints the crop onto the hero’s existing animation sheet. It projects a single cheek onto the profile and mirrors the other side. Ear outlines, armor and anatomy come from the selected hero. Coat shading is estimated from the forehead. A photo with even lighting and a closed or slightly open mouth gives the most reliable result. The back view uses sampled colors. Each hero keeps its own skill, mastery and equipment.

Odin and Minnie are dogs. Bruce and Whiskers are cats. Each preset can be replaced. Tap a teammate in Town Square or choose their card in Loadout to lead the next patrol. Only one hero leads at a time. Dogs share Odin’s skills and mastery. Cats share Bruce’s.

Each of four slots supports a saved local crop and name. Former slots 1 and 2 occupy Whiskers and Minnie. Choose Restore and confirm to delete that replacement and bring back the preset. The original photo stays on your device. Clearing site data removes the local saves.

## Squad Expedition

Choose **Squad Expedition** in Town Square or the Warrior’s Den. Pick a leader, choose Normal or Nightmare, pick a partner at the foot of their card, then tap **Play with AI**. Choose Pet Workshop to replace or restore any preset.

The leader uses the usual patrol loadout, skill, health and mastery. One AI partner fights beside you. Dash for a short 30% partner damage boost. Only the active partner earns bond XP.

| Companion | Skill | Bond 3 | Bond 5 |
| --- | --- | --- | --- |
| Odin | Iron Roar repels a crowd or strikes a distant foe | Wider area | Interrupts wild hunt elites |
| Bruce | Star Volley targets elites and bosses first | Third arrow | 50% more damage against elites and bosses |
| Whiskers | Briar Bloom lashes a group and heals the leader every third cast | Heal every other cast | Remove 1.5 seconds of skill cooldown on each healing cast |
| Minnie | Arc Flash jumps between enemies | Fourth target | Longer jumps |

Assisting pets gain bond XP for casts, finishing blows, every ten team kills and elite and boss defeats. Each rank increases damage and shortens cooldowns. Bond thresholds are 0, 45, 180, 600 and 1700. Progress is stored locally by role. A preset and its replacement share progress. Changing a photo, species, name or cloak keeps the rank. Leading trains ordinary hero mastery. The run report shows each companion’s casts, kills, healing and bond XP.

Expeditions use 40% more regular spawn credit and 18% higher regular enemy health. The population cap stays the same. Camp rewards and kingdom progress still count. Solo scores, challenge targets, Nightmare bests, Beacon Run and Siege are separate. Private co-op is optional.

With the development server on port 8765, run `node scripts/check-expedition.cjs` to test touch selection, preset and custom teams, combat, bonds, retry and solo isolation. Run `node scripts/stress-patrol.cjs --expedition` to benchmark a Nightmare expedition at phone size with at least 240 enemies and 220 active particles. Both tests use disposable browser profiles.

## Private co-op playtest

Start the local relay in the project folder with `node scripts/coop.cjs`. It listens only on loopback by default. Use http://127.0.0.1:8787/ in two browsers, or use the existing local game server on port 8765 with the relay running alongside it. Each origin keeps its own save. For two phones on the same trusted Wi-Fi, run a separate instance bound to the PC’s private IPv4 address, for example `node scripts/coop.cjs 192.168.1.25` with your actual address. Open the printed address on both phones. This development server uses HTTP and should stay on a trusted private network. Do not expose it to the internet. Local rooms use eight-character codes.

On the live HTTPS site both players open Town Square → Squad Expedition → Private Co-op. Select a leader, difficulty and the other player’s pet on the host. Create a room. On the other device, enter the 12-character online code and choose Join room. On phones, Share link opens a private invite that fills in the room code. Choose Join room to accept. Both players can enter optional nicknames before connecting to save one another on this browser. For a rematch open Private Co-op on both devices, tap Invite beside a saved friend, then tap Join on the other device within 90 seconds. The list holds up to 16 friends. Remove deletes the local pairing. There are no background notifications or accounts. The first guest takes the second human spot. The other two pets stay in town. If the guest leaves, AI takes over. The host leaving ends the room. Start a new room to invite another guest.

The host runs combat and saves progress. Both browsers draw the battlefield from game state. Player two has a camera that follows their pet, immediate movement prediction and a compact desktop keyboard guide. The delay readout measures the age of echoed controls, including update intervals. Rendered pet frames and names can be shared. Original photos and save files stay on their owner's device.

At every co-op level, P1 chooses a regular upgrade and P2 picks one of three pet powers with a click, tap or 1–3. P2 ranks last for this expedition. After P1 chooses, P2 has 30 seconds before the first card equips automatically. P1 handles chests and merchants. Guest controls use a left-side drag or WASD, Dash or Space, and Burst or E. The guest’s pet attacks automatically. Stay near the leader. The guest is pulled back if separated. Each pet has its own health and damage immunity. Stay beside a fallen pet for 1.5 continuous seconds within 16 seconds. Solid walls block rescue. Revived pets return with half health and two seconds of protection. Both pets down together or a missed rescue ends the run. The AI can perform rescues too.

Online invites use Supabase Realtime with encrypted broadcast payloads and no database writes. Keep codes and links private. WebRTC sends game data directly when possible and may reveal network addresses to the other player. When the direct connection fails the game sends state updates over Realtime, which consumes bandwidth and message quota. Keep the game in the foreground. Closing the room or losing the connection requires a new invite.

Run `node scripts/check-guest.cjs` against the local server to simulate 85 ms of delay per direction. Add `--direct` to require a local peer connection. Both tests intercept room signaling in disposable browser profiles. Run `node scripts/check-coop.cjs` for touch controls, upgrades, rotation, extraction and rescues.

Co-op raises regular spawn credit from 1.95× up to 2.6× solo patrol rates, toughens guardians and sends pursuers after player two. Spread outside the dotted circle or regroup inside it as directed. Success refreshes abilities. Failure causes damage and can turn regular enemies into elites.

At each biome guardian, kill the guardian and two Gate Wardens. Follow the arrow and get both standing pets inside the same ring for one continuous second before the timer expires. Normal allows 46 seconds and Nightmare allows 36, including combat. Upgrade and pause screens stop the timer. Missing the exit ends the run. Rescue does not stop the extraction clock. The AI joins you inside a cleared ring. Regular patrols have no extraction.

Run `node scripts/check-coop.cjs` with Playwright and the port 8787 server for the two-client integration test. Set `COOP_TEST_ORIGIN=http://127.0.0.1:8765` to exercise the separate local game server.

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

## Beacon Run

From the title visit **Town Square → Beacon Run** or press **B**. Choose Normal or Nightmare. Start with your current pet, gear and favor. The north, east and south beacons charge in order. The first is straight through the open north gate. The direction arrow points toward the current beacon. Stay inside its ring until the three diamonds advance. Moving out retains charge. Dodge the red warning marks at the second and third rings.

The challenge takes place during the first 35 seconds of a patrol. Menus and pauses stop its timer. At 21 seconds or faster you earn gold. Silver ends at 27 seconds and bronze at 35 seconds. The patrol continues whether you finish or miss the deadline. The first clear equips the firefly dash trail. Turn it off or back on in the Beacon Run panel. This visual effect has no stat bonus.

Fastest times use hundredths of a second and are saved immediately on this device, separately by difficulty. Debug runs do not set times. **Copy challenge** shares a link with the mode, difficulty and target only. A player without a time can share an invitation. Challenges use the same route with ordinary randomized enemy spawns, builds and event rolls. Link targets are friendly challenges, not verified leaderboard submissions. Localhost links work only on the computer running the game server.

Run `node scripts/check-beacons.cjs` with Playwright and the local server. This checks ring clearance, capture state, hazard warnings, reward persistence, both medal thresholds, a finish exactly at the deadline, a timeout, a retry, phone rotation and an invitation round trip. The browser uses an isolated profile and a simulated clipboard.

The phone versions of `town.webp` and `kingdom.webp` use scaled source coordinates. The race poster only loads when its panel opens.

<details>
<summary>Beacon Run illustration prompt</summary>

Source reference for the characters was `src/assets/warrior-pets.webp`. The panel uses `src/assets/patrol/beacon-run.webp` at 736 × 920.

```text
Paint an original in-game story illustration in a VERTICAL 4:5 aspect ratio. Use the two original pet characters and the dramatic illustrated style of the reference only. No typography, UI, title, logo, text, words or border. A totally new action composition. Seen from a low angle, a powerful athletic anthropomorphic black and white pit bull knight Odin with the same white blaze, black floppy ears, ornate gold-edged plate and streaming crimson cape, and the smaller nimble brown tabby cat scout Bruce with white muzzle and green hooded cloak, are sprinting on two legs, a dynamic forward chase TOWARD the viewer along an ancient stone causeway, capes flying. The dog's face on the left, the cat on the right. Expressive, focused, heroic, in the central 65 percent of the composition, both faces within the middle band of the picture, paws visible. In the middle distance towering behind them is a majestic gilded obelisk, with a single faceted glowing turquoise diamond high on its front, projecting a brilliant turquoise beam of light straight into the starry midnight sky. Smaller matching lit beacons in the distance on the ramparts, streaks of teal magic, dark far castle silhouettes, purple clouds, warm firefly trails around the heroes and orange maple leaves spinning around their feet. Rich cinematic backlight, clean dramatic painterly shapes, strong contrast of deep indigos, vibrant turquoise and amber gold side light glancing across the armor, intricate fantasy illustration. Full bleed to all edges. No extra figures. Do not include lettering.
```

</details>

## Kingdom Defense

Enter from Town Square or open `/?mode=defense`. Keyboard shortcuts are D at the title and G in town. Pick a pet and starter in the Den before entering. A defense uses the equipped town favor, permanent bonuses and two extra Heartstone HP per restored project. Defeat never removes a restoration. The field and sprite atlases load on demand, with a smaller arena image on phones and the same retry path as a patrol.

### Building between waves

The clock stops before each wave. Gate portraits show how many of each attacker are coming. Pick a card and tap a glowing plus. Tap a placed defense to move it, swap two lane defenses or refund its full price. Undo reverses one edit, including an entire Auto build. Auto build keeps existing placements and fills affordable open positions, favoring busy routes. Select Start wave when ready. Keyboard players can use 1–3 to pick a tool, Z to undo and Enter to launch.

| Defense | Supplies | Placement | Effect |
| --- | ---: | --- | --- |
| Tower | 3 | Corner | Fires every 1.35 seconds at the raider nearest the Heartstone within its circle. |
| Barricade | 1 | Lane | Stops incoming raiders until they break its three armor segments. Cinderbacks remove two segments and Ashmane removes all three. Pets can cross it. |
| Rune trap | 2 | Lane | Damages a group and slows it for 1.65 seconds. Recharges in four seconds. Ashmane resists some of the slow. |

In Three waves, the total budget is six, eight and ten supplies for waves one, two and three. Each build phase restores the previous layout at full strength. A retry starts with an empty field. Construction uses no permanent currency. The Heart bolt upgrade fires from the center and works independently of the placed towers.

### Defense rune paths

Tap a placed defense to compare two upgrade paths. Tap a path to spend one rune. Tap the same defense again to deepen that path or switch to the other path at the current tier for free. Reclaim returns both tiers and keeps the building. Refund returns supplies and runes. A move carries the upgrade with the defense. Undo restores the previous layout and rune choices.

In Three waves, each wave adds one rune to the total budget, up to three in the final wave. Runes last for one siege. Auto build leaves them for you to spend. Tap the rune counter or press U to inspect a defense near a busy gate. With a defense selected, 1 and 2 choose a path, R reclaims and Enter closes the cards. Z undoes an edit.

| Defense | Path | Tier I | Tier II adds |
| --- | --- | --- | --- |
| Tower | Chain lightning | Strike a second nearby foe | Jump to a third foe |
| Tower | Frost | Slow the target for 1.8 seconds | Damage and chill nearby foes |
| Barricade | Thorns | Deal 16 damage per blocked hit | Burst for 30 damage on breaking |
| Barricade | Magic shield | Absorb two hits before armor | Push raiders back when the shield breaks |
| Rune trap | Wildfire | Burn for 18 extra damage | Leave a two-second fire field |
| Rune trap | Gravity | Pull in enemies from a wider area | Blast again after 0.9 seconds |

The recap counts defense kills, blocked hits and trap hits. Keep the Heartstone untouched through all three waves to earn gold crowns for the town banners. Repairing damage helps survival but cannot restore a perfect defense. Both difficulty records track this award separately.

Run `node scripts/check-defense-runes.cjs` on the same local server and Playwright setup as the defense check below. It exercises the twelve path tiers, touch controls, asset retry, rotation, undo, path changes and crown saves in an isolated profile. The accelerated victory check boosts damage only inside the test page.

### Defense combos

Open Combos during planning or press C. Tap a pair to place both defenses and enchant them in one edit. The plan uses suitable unenchanted pieces first and never overwrites a rune. Undo reverses the whole edit. You can also build the two paths separately. Links work across the arena, so the pieces can guard different gates.

| Pair | Link | Effect |
| --- | --- | --- |
| Frost and Chain lightning | Shatter | Frost calls lightning for 18 area damage at the first target. |
| Thorns and Magic shield | Briar guard | Either linked wall sends out a 22 damage pulse that slows attackers when it blocks a hit. |
| Gravity and Wildfire | Firestorm | Gravity pulls enemies in for 0.38 seconds before a 16 damage burst that sets them on fire. |

### Endless Siege

Choose Endless Siege in Kingdom Defense or open `/?mode=endless`. In the hall, 1 and 2 switch between Three waves and Endless Siege. Left and right switch difficulties. L opens the Endless Siege leaderboard. You can also open it from the main Leaderboards page.

- Start with seven supplies and two runes, enough to try any pair immediately. Each additional wave adds two supplies and a rune, up to 20 supplies and 16 runes.
- Stampede sends fast foxes from opposite gates. Emberfall drops staggered blasts. Ashmane leads every third wave and can cast a fan of fire when wounded. Dodge the marked circles.
- Later waves tighten the gaps between groups and increase health and strike strength. Each wave uses at most 12 groups of eight. The pulse cooldown has a 3.5 second floor and its radius stops growing after three upgrades. Additional ranks increase damage. Repairs can raise maximum Heartstone health to 220.
- Use End siege between waves or in the pause menu to bank a run. An eligible defeat counts, too. Normal and Nightmare retain five results apiece in this browser. Rank depends on waves cleared, kills, then combo triggers. A run needs at least one kill. Each completed wave updates the same entry. Reloading keeps the last completed wave's score but ends the attempt.
- Only the base hero and the three counters are recorded. No network submission. Practice runs are unranked. Town crowns remain exclusive to the three-wave defense.
- Run `node scripts/check-endless.cjs` with the same Playwright configuration as the other defense checks. It uses a disposable browser profile and accelerated combat to cover six waves, 300 generated schedules, both orientations, all three links, ranking, persistence and chest odds.

### Difficulty and loot

Patrol pack pressure increases after the opening, with earlier flanks and reinforcements. Beacon Run adds pressure while the race is active and widens the last two capture hazards. Three-wave defense sends packs closer together and uses the new ember patterns.

Elite chest odds are 9% on Normal and 7% on Nightmare. An elite chest starts an eight-second cooldown for other elite drops. Two uncollected chests within 800 units divert excess elite rolls into coins. Treasure goblins have a 55% chest chance. Blood Moon uses a single 14% roll and awards resources otherwise. Each patrol boss grants its regular boss chest, including the first boss. Guaranteed quest, encounter and purchased rewards remain separate.

### Combat and records

- Watch the four gate countdowns. Duskfoxes sprint, Cinderbacks soak up damage and Ashmane calls down flame circles. A red arc around a raider at the Heartstone shows its next hit. Step or dash out of flame circles.
- Move with the left thumb or WASD. Your weapon attacks automatically. Tap a target to fire manually, use the hero skill (E), dash (Shift or Space) or trigger Pulse (Q) to knock raiders away from the Heartstone. The dotted ring marks its range when ready.
- Choose a card after waves one and two by tapping it or pressing 1, 2 or 3. Field repairs add 15 maximum integrity, heal the stone by up to 45 and restore up to 35 hero HP. Heart bolt strikes nearby attackers from the Heartstone. Echo pulse adds range and damage and shortens cooldown. These effects and the temporary weapon ranks expire at the end of the defense.
- Normal and Nightmare have separate win counts and best final integrity percentages under `defense` in the existing local save. Jade and crimson gate banners commemorate wins. Crimson takes precedence. There are no new backend tables, global submissions, patrol drops, mastery awards or project unlocks.

With a local server at `http://127.0.0.1:8765`, run `node scripts/check-defense.cjs` with Playwright. The check uses isolated storage, blocks off-site requests, simulates a failed phone image, verifies planning and combat effects, rotates during pause, tests two simultaneous touches and accelerates battles for repeatable checks. Set `PATROL_CHROMIUM` to override Playwright’s browser path. The accelerated victory checks increase damage only in the disposable test page.

<details>
<summary>Kingdom Defense artwork prompts</summary>

Arena, using the original Town Square as reference. The game loads `src/assets/patrol/siege.webp` or `siege.phone.webp`.

```text
Create a new production-quality 16:9 wide painted environment plate, full bleed, a battle variant of the provided town square from my own game. Use the same lavish painterly fantasy RPG art, indigo cobblestones, amber windows, autumn maple trees, red leaves, gold paw banners. A high, steep bird's-eye three-quarter view of a much larger EMPTY castle bailey during an urgent nighttime magical siege. The player's entire arena fits on one screen. Keep the SAME central castle gate, the little timber lodge with golden paw sign upper left and clan hall with five colored pennants upper right, but zoom far out so buildings are SMALL and hug the very top edge, in the uppermost 18 percent only. Through the small gate at exact top center we see fiery red mist and distant orange fires, a few wisps of smoke. No sky.
Crucial level geometry: 80% of the whole picture is uninterrupted open walkable ground. There are four paths through beautiful dark blue-purple stone paving, one to the NORTH through the small gate, one WEST through a broken low wall at the center of the left edge, one EAST through a breach at center of right edge and one SOUTH exiting through a gap in the bottom edge. At the EXACT center of the picture, right in the middle, add a small beautiful old round ceremonial stone mosaic inlaid in the ground, weathered slate, fine subtle engraved antique gold and subtle turquoise concentric circles and a pawprint sigil, size only about 20% of the picture WIDTH, not raised. No objects or vegetation on the floor. Preserve lots of negative space all around this central inset arena emblem. Open, rugged individual cobblestones with nuanced hand painted color variation and worn mortar, soft moonlight. Most ground plain subdued dark midtone to allow colorful gameplay sprites to read clearly over it. At the outermost edges ONLY, dramatic torchlit parapets, autumn foliage, gold trim, warm amber lamps and braziers framing the breaches, glowing red embers blowing in from outside the walls, maybe torn burgundy banners. Interior remains cool and quiet, warm vs cool contrast. Depth and lush detail, beautiful confident brushwork like the reference. This is game background art ONLY. No characters of any kind, no HUD, no labels, no written symbols, no logo, no watermark, no extra rings or props in the playfield. No 3D render, no flat vector shapes. Landscape 16:9.
```

Actor atlas in `src/assets/patrol/siege-actors.webp`. The cutouts in `DefenseHall.js` use coordinates relative to the 1254-pixel source.

```text
Original painted fantasy RPG sprite sheet. SQUARE PNG with genuine alpha transparency, invisible 2x2 layout. EXACTLY FOUR beautiful, distinct, non-overlapping, equally sized game sprites arranged in FOUR EQUAL QUADRANTS. Each complete sprite must fit its own quadrant centered with a safe clear margin of empty alpha around it. Transparent around each silhouette. NO scenery, text, HUD, grid lines, dividers, ground or background, no dropshadow underneath. Designed to be extremely legible at 100 pixels wide. Premium hand-painted 2.5D fantasy survivor RPG art in an autumn gothic kingdom, with a dark plum illustrated keyline, crisp edges, rich luminous details, simplified bold chunky shapes and high contrast, textured stone and leather. All from the same perspective for a top down arena game, elevated camera 30 degrees looking down at these standing units. Colors rich and saturated, warm and cool rim light. No circles of ground underneath any sprites.
TOP LEFT QUADRANT: Treasured magical heartstone, an enormous radiant luminous turquoise CYAN faceted diamond-shaped floating crystal gemstone with a tiny gleaming gold paw print on its flat front. At the bottom of the crystal, golden filigree curls and short gold wings cradle it on a low circular dark carved stone altar with gold trim. Turquoise gem should be the main shape identifiable from very far away, brilliant inner glow. No figure.
TOP RIGHT QUADRANT: Lord of the siege, the massive, formidable bulky BLACK volcanic lion monster Ashmane. A feral dark lion on four powerful clawed paws with a flowing fiery crimson and orange magma mane and two curly black obsidian horns, roaring toward the viewer, gold armor plates, glowing white-hot eyes. Whole body including feet and tail, no rider. Fierce boss silhouette, facing slightly LEFT toward camera.
BOTTOM LEFT QUADRANT: a swift small raiding beast, a sly purple midnight fox with swept-back, bright violet spectral flame tails and big ears, glowing violet eyes, a tiny spiked bronze collar. Pouncing to the LEFT, front three-quarter view, full body.
BOTTOM RIGHT QUADRANT: A stout, low four-legged giant armored siege turtle with a dark spiky stone shell shot through with orange glowing magma cracks, big determined glowing orange eyes, a heavy square jaw and huge armored legs. Looks like an intimidating little living fortress, taking a step toward viewer, facing slightly LEFT.
All sprites only one per cell, no cropping. 2 by 2 genuine transparent texture atlas, each occupies 85% of its cell. No black or white or checkerboard background, no outside special effects.
```

</details>

<details>
<summary>Fortification art prompt</summary>

The built-in image generation tool produced the original transparent sheet. The game uses a 640 × 640 WebP at `src/assets/patrol/fortifications.webp`, loaded when the Defense hall opens. Sprite rectangles are in `src/systems/BuildView.js`.

```text
Use case: stylized-concept. Make ONE original game sprite atlas of buildable magical kingdom structures for Warrior Pets, a high fantasy painted action RPG. Square image with a genuine transparent alpha background. Exact invisible 2 by 2 grid of FOUR isolated sprites. Center one object in each quadrant, each strictly contained in its own quadrant with clear empty alpha margins about 8% of each cell. No touching, no grid lines, no labels, no text or interface. All face forward, viewed from slightly above, 3/4 top-down RPG perspective. Visually striking silhouettes legible even at tiny phone scale. Beautiful richly hand-painted dark indigo slate masonry, burnished antique gold edging, bold colored highlights, dark contour shadows, simple strong chunky forms, a gold paw print crest as a unifying motif. Crisp polished illustrated fantasy game sprites. No floor or scene, no people, no animals, no extra items.
TOP LEFT: One short powerful magical watchtower made of deep midnight-blue castle stone blocks, crenellated, stout tapered and slightly taller than wide. Huge luminous faceted electric blue crystal suspended in a gilded gold pronged crown at the top, brilliant cyan lightning highlights. Distinct glowing blue arrow slit in front.
TOP RIGHT: One stout low defensive wooden barricade of heavy chestnut timber beams reinforced with gold-capped iron bands, broad and horizontally oriented. Big central red enamel shield with golden paw crest, two short ends of sharpened posts, warm amber highlights. Wide and tall enough to read at small scale.
BOTTOM LEFT: One magical rune trap, a flat circular horizontal violet-magic pressure plate in perspective. An ellipse shaped dark stone disk with a gold rim and several inlaid glowing amethyst crystals. Center a dazzling bright violet sigil in the shape of a large four-pointed star, concentric rings of purple light. Keep the design graphic, compact and clear, only very short sparks within the silhouette.
BOTTOM RIGHT: One square wood supply crate with iron straps, red cloth lid and a large gold hammer emblem on the front. A builder's wooden mallet and rolled blueprint peek out of the open top. This is an icon for construction materials.
All four objects isolated on true transparent background, not a checkerboard. No frame, no cast shadows outside the sprites, no logo, no writing. Keep every object complete.
```

</details>

<details>
<summary>Defense rune artwork prompt</summary>

The built-in image generation tool used `src/assets/patrol/fortifications.webp` as a style reference. The game loads the six sprites in `src/assets/patrol/defense-runes.webp` (576 × 864) with Kingdom Defense. Sprite bounds and upgrade descriptions are in `src/systems/DefenseRunes.js`.

```text
Stylized concept art. Use the supplied base game structure sheet only as the art direction reference. Generate a NEW transparent 2:3 portrait game sprite atlas of six upgraded structures for my original fantasy RPG Warrior Pets, exactly TWO COLUMNS and THREE ROWS, 6 objects total. A different layout from the reference. Each sprite centered on its own equally-sized invisible square cell of the 2x3 grid. The left column centers at 25% of image width, right column at 75%. Row centers at 16.67%, 50%, 83.33% of image height. Strictly keep every sprite fully inside its cell, aim for a 7% clear space to its cell edges, no overlap. Transparent alpha around all objects. Beautifully hand-painted jewel-like chunky fantasy RPG structures viewed slightly from above, high contrast, bold outlines, bright gold trims and nuanced deeply shaded indigo stones, high quality craftsmanship exactly like the reference, consistent perspective and lighting. Readable silhouette in a phone game at 54 pixels.
TOP LEFT: a stout indigo stone storm tower with bright gold winged prongs around a dazzling sharp, gold lightning bolt-shaped crystal. A large glowing golden thunderbolt motif crowns the tower. Tiny yellow lightning arcs. A paw emblem on the front. TOP RIGHT: a blue glacial frost tower, indigo masonry with a crown of large luminous cyan ice crystals, frosted silver filigree, bright white snowflake emblem and blue icicles.
MIDDLE LEFT: an upgraded wide horizontal wooden barricade, heavy beams reinforced in dark bronze engulfed in living curly emerald green briars with prominent sharp long ivory thorns and a red rose with green leaves at center. MIDDLE RIGHT: a magical shield barricade, wide shorter wooden wall protected by a round luminous mint translucent magic barrier, foreground large teal enamel kite shield with golden wings and gold paw emblem centered. Same size as left barricade.
BOTTOM LEFT: one flat circular bright volcanic fire rune pressure plate in perspective like reference, horizontal ellipse obsidian with gold bands and orange glowing seams, vivid large red-orange flame sigil and ring of small flares. BOTTOM RIGHT: one flat circular gravity rune pressure plate in perspective like reference, horizontal ellipse with gold bands and a bright purple spiral vortex into a tiny dark center, a few suspended amethyst shards.
Only the six complete structures. Precise 2x3 grid. Short localized effects inside each sprite. No background, no people, no animals, no scene, no scenery or floor, no labels, no typography, no text, no borders, no UI. No shadows beyond objects. Genuine transparency.
```

</details>

## The wild hunt

Rimefang locks a charge direction before rushing. Step sideways or interrupt the rush. Shardback casts paired crystals across your route. Thornking calls down a wider volley and supports nearby enemies. Defeat the stag to heal, refresh your dash and skill, and ready the defense pulse during a siege. Watch the gate preview during the build phase. Endless Siege schedules Thornking on waves 4, 10, 16 and every sixth wave thereafter. Other invasions use chance.

Dash close to a golden bell to knock enemies back and interrupt elite attacks. Each bell recharges in 16 seconds. On patrol, steer around castle walls and statues. Blue shallows slow movement by 26% and mud by 45%. Dash at full speed to escape. Step away from lava before the red ring fills. Lure ordinary enemies through the pools to slow or burn them.

Open **Combos → Legendary** in the build phase. Each recipe needs a tower, a barricade and a trap with the indicated paths. One tap can place and upgrade all three when space, supplies and runes allow.

- **Eclipse** combines frost, ward and gravity. Pulse freezes enemies and deals 25 extra damage.
- **Sunfall** combines chain, thorn and fire. Wildfire launches up to four bolts for 32 damage each.
- **Rebirth** combines chain, ward and fire. When a shield breaks it restores 12 health and deals 44 area damage.

Run `node scripts/check-legend.cjs` and `node scripts/check-squad.cjs` with the local server on port 8765 and Playwright available. Both checks use temporary browser profiles, bundled assets and local requests.

<details><summary>Wild hunt and bell art</summary>

Generated with the built-in image generator using `src/assets/patrol/siege-actors.webp` as a style reference. The game uses `src/assets/patrol/wild-hunt.webp`.

```text
Stylized concept art. A production transparent sprite atlas for my original game Warrior Pets. Use the reference sprite sheet as art direction only. Paint four brand NEW original game sprites, exact square atlas, TWO columns by TWO rows, single isolated full body object per quadrant, equal size invisible square cells, generous transparent padding on all four sides within each individual cell so that NONE touch edges, NO overlap, leave a completely transparent horizontal and vertical gutter. Each object fills 86% of its own individual cell, anchored at center. Fantasy RPG game art, bold dark contours, crisp high contrast chunky details, polished enamel and jewel colored highlights, detailed painterly rendering and slightly top down perspective like the reference. For readability at small sizes. Creatures all facing diagonally LEFT, full body and four feet visible, running pose.
Top LEFT: Frost-blue elite fox, sleek midnight blue and white arctic fox leaping to the left with a sweeping bright cyan ice crystal tail, vivid cyan luminous eyes, a golden chevron on its forehead and a dark indigo collar, two clean cyan lightning streaks hugging the tail.
Top RIGHT: armored elite tortoise with indigo rock shoulders, bright magenta-violet amethyst crystal pillars growing from its back, gold and bronze head armor with pink jewel, glowing hot pink eyes, huge stomping feet.
Bottom LEFT: a mighty, menacing spectral emerald stag charging to the left, very recognizable stag with two great branching golden antlers kept inside frame, deep green forest fur, jade ghost fire mane, regal antique gold chestplate with green gem, glowing mint eyes, full body quadruped miniboss.
Bottom RIGHT: front-facing interactive fantasy sanctuary bell. A bright polished gold bell with a golden clapper and radiant cyan paw symbol on its face, suspended from a low carved dark stone ruined arch with golden trim, ivy, two dark stone legs resting on a shallow stone foundation, teal ribbon tied at the top. A visible bell as large as the arch allows. No characters in this quadrant.
ONLY these four sprites, no other objects, no shadows on ground, no backgrounds, no floor, no scenery, no rectangles or borders, no lettering, genuinely transparent real alpha.
```
</details>

<details><summary>Landmarks and terrain art</summary>

Generated with the built-in image generator using `src/assets/environment/court.phone.webp` as a style reference. The game uses `src/assets/environment/bastion.webp` and `bastion.phone.webp`.

```text
Style reference only. Paint a NEW transparent 2:3 portrait sprite atlas for Warrior Pets. EXACTLY SIX completely isolated objects, TWO columns and THREE rows, all centered in six equal invisible square cells. No background. True alpha. Centers x=25%,75% width, y=16.7%,50%,83.3% height. Leave 6% clear inside every side of EVERY CELL, never cross a cell edge. Clean richly painted fantasy RPG environment sprites for a slightly top-down three-quarter overhead 2D game. Same fine jewel-toned detail, dark purple slate gray block stone and warm gold trim as reference, bold readable silhouettes with careful painterly shading, subtle natural weathering. Original artwork, no lettering or captions.
TOP LEFT: a compact fairytale fortified medieval CASTLE KEEP with a grand sealed red double door with a golden paw emblem and flanking round turrets with burgundy pointed roofs and pennants, small glowing windows, ivy and gray stonework with gold trims, entire castle seen from above and front. Broad flat base faces directly forward.
TOP RIGHT: large WAR HOUND statue carved in pale gray stone depicting a proud sitting muscular pit bull guard dog with folded ears wearing gold and red knight's shoulder armor, on a chunky plinth decorated with gold laurel and ivy. Entire statue.
MIDDLE LEFT: long straight SOLID HORIZONTAL castle wall segment from left to right viewed from above, straight-on, no angle. Broad continuous grey masonry face, big crenellations and stone end pilasters, golden edging, little red ivy. No door. Twice as wide as tall.
MIDDLE RIGHT: shallow WATER pool, organic low horizontal oval of brilliant turquoise blue translucent shallows on bare ground, clear water reflections, lily pads and ripples, rim of wet pebbles, moss and a few little reeds. A flat terrain decal viewed from high above.
BOTTOM LEFT: brown sticky MUD pool in same view and shape, glossy swirly caramel and dark umber muddy muck, small bubbles, muddy pebbles and sparse tufts of straw along ragged flat edges.
BOTTOM RIGHT: dangerous bright orange-red LAVA pool in same view and shape, incandescence, small floating cracked dark basalt plates on molten hot red orange magma and a few glowing fissures in the black volcanic rock rim.
Keep all three pool objects broad, oval, roughly 1.65 as wide as tall, natural asymmetric irregular shoreline edges fade into transparency. Flat ground decals without any elevated borders or containers. No enclosing landscape, nothing else. The entire square around each sprite MUST have transparent alpha, NO other objects or borders.
```
</details>

## The Shattered Kingdom

Select The Shattered Kingdom from the title or Campaign in Town Square (C). Pick a hero in the Den first. Tap a map seal or use the arrow keys to browse. Begin chapter starts a solo standard run with a fresh build. Follow the chevrons to hold a site, escort a villager, hunt guards or activate beacons. Completing each stage heals the hero and offers an upgrade. Defeat the guardian to save the chapter and unlock the next road. The final battle adds a ring of delayed explosions.

Progress, best times and the three rescues live in the browser save under journey. First-clear coins are separate from the existing guardian town restorations. Replays can improve times. Practice clears do not advance the route. The campaign is excluded from survival leaderboards.

Chapter order matches the first ten patrol worlds and guardians. ShatteredKingdom.js defines the route and regional creature indices. KingdomArt.js loads the paintings and caches individual enemy sprites. Special encounters keep their own art. KingdomJourney.js handles objective logic and CampaignHall.js draws the map and results.

Run node scripts/check-campaign.cjs with Playwright and the local server (COOP_TEST_ORIGIN defaults to http://127.0.0.1:8787). This accelerated smoke test uses simulated touch, scripted movement and damage. It verifies all guardians, a loss and retry, progression locks, reload, portrait rotation, town and replay. Set CAMPAIGN_PREVIEW=1 for screenshots.

### Guardian encounters and breakable scenery

Chapter I has two sites, each requiring nine seconds in the circle. Every chapter adds two seconds per hold. Every two chapters add one site. In chapters III–VII an earlier guardian guards the second site. Chapters VIII–X have echoes at sites two and four. Only the final guardian awards the bell. Time outside a circle pauses its progress. Hunting adds a kill quota and escorts must reach the circle with you. The HUD uses 50 world units per metre.

Guardian introductions pause gameplay. Tap, click or press Space to skip. Timed races, active extraction gates, defense and online co-op keep the live combat HUD. Sixteen regional creatures share eight cached motion poses apiece.

In offline patrols and campaign runs, dash through glinting supplies, hit them with shots or use your hero skill nearby. Crates drop coins. Fragile natural and magical objects release XP and damage nearby regular enemies. Destroyed props remain gone for the run. Buildings, solid walls and navigation stay intact.

Use node scripts/check-action.cjs to check touch skipping, combat freeze, breakable props and pose generation. The server and environment match check-campaign.cjs.

### Vaults, elite spirits and weather

Vaults start counting seals after 100 seconds in solo patrols and 45 seconds in campaign chapters. Break glowing props for one seal or defeat elites for two. Four seals open a guarded entrance. Defeat the sentinel to unlock it. Boss fights pause discovery. The next entrance needs another 210 to 270 seconds of run time, even when you change biomes. Follow the vault arrow, approach the arch and tap Enter vault or press F. Vaults pause combat. Tap a chest or press 1–3 to inspect, then tap Claim or press Enter. Leave keeps the choice open. Take one prize per biome per run. Unclaimed entrances close on biome change. Rooms share a painted treasury with region-specific lighting and titles.

Weather events start ten seconds into a biome and last ten seconds. Lure enemies into lightning and slowing fields. Step into friendly circles to heal, reset Dash or accelerate skill recovery. The events stop during guardian battles. Races, defense, expeditions and co-op keep their regular rules. Elite deaths use up to six overlapping spirit effects.

Run node scripts/check-vault.cjs for mobile vault and weather checks. Use node scripts/stress-patrol.cjs --front for a phone-sized storm with repeated elite deaths and a vault entrance. Both use temporary browser profiles.

### The Armory and The Awakening

Open Armory from the Den or Blacksmith from Town Square. Select a pet across the top to change the active solo hero. Solo Patrol, Nightmare and Shattered Kingdom use the new gear and ultimates. Expeditions, online rooms, defense and Beacon races retain their existing balance. A profile starts with 12 ore and a Keeper Blade. Equip it and craft two Bronze pieces for the first three-piece bonus.

Gear is shared across the account. A loadout belongs to a pet slot, including when its photo changes. Craft Bronze and Tide pieces, or defeat guardians to learn Solar and Eclipse recipes. Each guardian grants a specific piece with a special effect and 5 ore, or 12 ore instead if already owned. Echoes do not grant gear. One ore drops per 40 kills and per elite. Upgrade three times to reach Mythic. Dismantling requires two taps, preserves the recipe, and is blocked while any pet wears the item. Progress is local to the browser save. Guardian rewards start with the next defeat after installing.

The Awakening tab offers two switchable paths per class. Pets gain 1 class XP per ordinary enemy, 5 per elite and 40 per guardian. Talents unlock at 60, 300 and 900 XP and take effect on the next run. Odin charges, Bruce fires arrow volleys, Minnie enters a life-stealing frenzy and Whiskers summons spectral wolves. Photo pets can choose any class. Existing hero mastery and the E skill stay tied to the base hero. Build ultimate charge with kills and boss hits, then press V or tap the ultimate on the right above Dash.

Use node scripts/check-armory.cjs with the same Playwright setup as check-campaign. The test uses a disposable profile. It checks the forge, armor saves, boss drops, four classes and photo character selection. FORGE_PREVIEW=1 saves screenshots of the test profile with simulated equipment.

### Living Kingdom and Legendary Transformations

In Town Square tap Tavern or press H. Talk to the crew and choose one contract. Eligible solo Patrol, Nightmare and campaign runs share progress. Return to claim ore. Two taps on Abandon reset the current job. Every two seals up to six hang banners and add a trophy at Home. The square uses the current season and alternates between day and night with completed solo runs. Memorials use existing kingdom restorations.

The Yard lets you compare base and legendary ultimates for all four squad members, including custom pets. Pick a pet and tap Cast or press V. It runs the actual attack against one or three stationary training targets using the pet’s class talents and gear. Training excludes meta bonuses, other weapons, record submissions and permanent rewards. DPS covers the time of the cast. The Yard keeps the last completed base and legendary totals separately for each pet and target layout until you leave the district.

In the Blacksmith, Legend shows the active class's form. Start a solo run with 300 class XP and three matching pieces equipped. V or the full ultimate button now transforms the pet during its ultimate. Class XP and loadouts remain slot-specific. Minnie’s preset uses her painted portrait. Photo replacements are preserved.

Run node scripts/check-district.cjs using the same browser environment as check-armory. DISTRICT_PREVIEW=1 captures disposable test screens. No production services are required.

### Playtest priorities from the design review

- [Blurbs, The 3 Pillars of Design](https://www.youtube.com/watch?v=y5DSSU_KsrQ&t=55s). Test first-run clarity. Give a new player the phone without instructions. Check whether they find their first fight, recognize the guardian warning and know what they want to try on retry.
- [Making a Roguelike? Watch This First](https://www.youtube.com/watch?v=0cvu_ZyBv8g&t=592s). Compare opposite builds under the same conditions. Start in the Yard. Follow up in Crown Gate with Odin using Close Guard and Hearth Ward, then Bruce using Sunlance and Kingslayer. Compare where players stand, what they target and when they dash. Damage alone will miss defense, healing and mobility.
- [Cross X Valor devlog](https://www.youtube.com/watch?v=yUleSsxbeZw&t=305s). Give attacks recognizable timing, shape and movement interactions. Check if a player can explain why they changed position after picking an upgrade. Keep danger warnings legible through the largest ultimate, and avoid interrupting a dodge for routine loot.

Before release, test on physical phones and measure frame pacing, readability and missed taps. The mobile browser checks above simulate touch and screen size on desktop hardware.

## Local combat playtest

Patrol, Nightmare, Shattered Kingdom and offline expeditions use the new combat rules in the overworld. Online co-op, Beacon and Kingdom Defense keep their existing balance. No new buttons are required.

- Dash with Space, Shift or the touch button. The starting weapon determines the attack even after evolution. Split Dawn fires a spread, Close Guard clears shots, Aftershock repeats the blast and Kingslayer prioritizes elites.
- Dash when a shot or blast hits, or dodge a hit in its final 120 milliseconds, to counter once, recover Dash sooner and charge Awakening where available. Ordinary invulnerability does not count.
- Combine two weapon elements on a foe within 1.75 seconds. Dawn with moon blades cuts a line, fire creates a blast and lightning strikes twice. Blades with fire leave burning ground, blades with lightning slow a pack, and fire with lightning chains across nearby targets.
- Levels 4 and 15 offer one of three run relics each. The six cards are shuffled once per run and resets do not change saved equipment. Pause to review your choices. The report shows combo and perfect dodge counts.
- Break crystals with a dash, shot or hero skill before the ring fills. Orange blasts, blue slows nearby enemies when shattered and violet chains lightning. Guardians add more crystals in later phases.
- Herb Grove is a healing clearing. Walk over five plants within 60 seconds and return through the center portal. Each restores 6% of max HP before modifiers. Completion heals another 25%, grants 8 RiverClan reputation and has a 42% chance to rescue Mistleaf if still locked. Timeouts keep individual heals without granting completion.

Run `node scripts/check-combat.cjs` with the local game running and Playwright available. Set `COOP_TEST_ORIGIN` to change the default local origin. Run `node scripts/stress-patrol.cjs --combat` with the site on port 8765 to exercise four weapons, relics, dash attacks and a storm in a phone-sized viewport. These simulations do not measure physical phone performance.

### Guardian trials and pacts

Patrol, Nightmare, Shattered Kingdom and offline expeditions share these combat rules. Expedition guardians have a smaller health increase to fit the extraction timer.

- Move out of the red ring before its edge fills. Remaining inside causes escalating hits and stops small recurring heals. A short circle inside a capture point is enough to escape.
- Archers lead moving targets. Switch direction after the line appears. Dash around golden shields to hit the exposed side. Avoid turning your back on red flankers and prioritize enemies marked with a green cross. Opposing elites can fire a crossfire volley.
- The first five regular kills drop small gems. Then every second regular kill drops a gem. Red gems enter that pool after three minutes. Elite chests have a 20-second cooldown. Guardians still guarantee their main chest in Patrol.
- At levels 6, 10, 14 and 18 a flexible card slot can offer a pact until you accept one. Glass Cannon trades maximum HP for double damage. Heavy Armor trades walking speed for protection. Blood Pact spends HP on volleys and recovers it on kills within the healing limit. Cursed Treasure grants a legendary relic and summons Thornking. Review your pact on Pause. It ends with the run.
- Ironmane breaks armor on pillars. Shoot or dash through Briarhart’s healing roots. Dash through the gold-ringed Vesper to clear its copies. Cross Akhru’s seals in order. Shelter inside Mourning Wing’s green circle. Stay inside Caldera’s shrinking arena. Dash through Lexara’s beam. Shatter Blighttail’s pods. Dash out of Rimehide’s ice. Ossaryn combines roots, copies and lava across three phases.

Run `node scripts/check-hunt.cjs` for the new mechanics and mobile choices. Set `HUNT_BALANCE` to include seeded stationary and moving playtests for all four starting weapons. These runs use temporary browser profiles, skip entrance cinematics and leave damage enabled.

## Crossroads and legendary forms

In solo Patrol and Nightmare, defeat a guardian to choose your next road. Select a card with a tap, click, arrow key or 1 or 2, then confirm with Travel, Space or Enter. You can compare both options while the game is paused. Unopened guardian chests follow you. Guardian health follows floor depth, so taking an early detour still gives you a fair fight. Each circuit visits all ten guardians and ends with Ossaryn. When one destination remains, choose how to approach it.

- Cursed Forest speeds up new enemies by 18% and pays four coins every 25 kills.
- Forgotten Crypt sends two packs ten seconds apart. Drop both captains for a rare chest.
- Warrior’s Sanctuary restores a quarter of maximum health. Tap the blessing or press B to trade the heal and 12 coins for a 24% shorter dash cooldown on this floor.
- Elite Territory sends two hunters together. Defeat both for a missing Tide piece or eight ore if you have them all.

In these modes, the campaign and offline expeditions, collect two different weapons with at least four ranks between them. Starting at level 7, a level-up can offer one of the following forms. Both weapons retain their branches and evolutions. One form lasts for the run. Pause to see your recipe or active effect. The icon above your health tracks the cooldown.

| Pair | Form | Effect |
| --- | --- | --- |
| Stormcall and Ember Bell | Volcanic Tempest | Stormcall triggers three explosions. |
| Dawn Bolt and Moon Blades | Winter’s Edge | Dash to summon orbiting frost swords. |
| Moon Blades and Ember Bell | Blood Moon | A blade hit summons two healing spectral wolves. |
| Dawn Bolt and Ember Bell | Phoenix Oath | Bell pulses unleash wings. Revive once at 35% health. |
| Moon Blades and Stormcall | Stormweave | Blade hits chain lightning through up to six enemies. |
| Dawn Bolt and Stormcall | Aurora Lance | Dawn Bolt fires a piercing beam. |

Run `node scripts/check-roads.cjs` against the local server with Playwright installed. Set `COOP_TEST_ORIGIN` to select a different local port. Set `ROAD_PREVIEW=1` to save screenshots in the working directory.

## Spellcraft

Open Spellcraft beside Pet Workshop in the Warriors’ Den. Pick an element, a trigger and a modifier. Try Frost, On dash and Vortex to pull enemies together and slow them when your dash ends. Tap the arena to replay the cast. Save spellbook keeps all three pages on this device and opens your selected page first. Back discards edits.

In solo Patrol, Nightmare, Campaign or an offline Expedition, open Spellcraft at a normal level-up from level 5 onward. Learning a spell spends that choice and lasts for the rest of the run. You can experiment here without changing your saved pages. Back returns to your original cards. One spell can be active per run. It fires automatically when its trigger occurs and the cooldown is ready. The first kill from each cast can call one spirit wolf if another enemy is nearby.

On a keyboard, press C in the Den or at an eligible level-up. Use arrows to pick runes, 1–3 for pages, Space to test, Enter to confirm and Esc to return.

With the game served locally and Playwright installed, run `node scripts/check-spellcraft.cjs` to exercise all 64 combinations and the touch flow. Set `COOP_TEST_ORIGIN` to change the local server address.

## Field adventures and forbidden runes

Solo Patrol, Nightmare, Campaign and offline Expeditions offer an optional encounter in each region. Follow the arrow on the left. During a guardian battle the side objective yields to the boss. Leaving for the next region retires the old encounter.

| Location | Objective | Bonus of four coins |
| --- | --- | --- |
| The Silent Ward | Touch both gold bells in order | Reach the second bell within six seconds |
| Shardfall Bridge | Touch the first flame, then reach the far bank. The collapsing span explodes in sections. You can go around. | Cross directly in under 1.65 seconds |
| Whispering Graves | Dash through both seals and use Descend. Defeat both waves within 38 seconds and return through the center. | Clear the Undercroft within 15 seconds |
| The Ember Keep | Defeat the crowned captain | Kill the captain before any of the squad |

The first completed adventure banks a forbidden rune. Later clears grant six coins each. With a crafted spell equipped, tap **Evolve spell** or press C outside a boss fight. Test the evolved spell, optionally change one rune, then seal it. Changing another row restores your previous swap. Gold underlines mark the original recipe. Back keeps your rune. Each evolution lasts for one run and leaves saved pages unchanged.

Fire gains a line of blue dragonfire, Frost plants exploding crystals, Storm calls three more strikes and Shadow summons a twin of the current pet. The original trigger, cooldown and one-wolf limit still apply.

A gold line connects a protected archer to its guard. Flank the guard to bypass protection. Sidestep the assassins’ red warning lines and kill a green-marked necromancer before its channel ends. Slaying the crowned captain breaks the shield line and interrupts the volley. Raised enemies give no repeat kill credit or loot.

With the same local server and Playwright setup, run `node scripts/check-adventure.cjs`. Set `ADVENTURE_PREVIEW=1` to capture the touch flow.

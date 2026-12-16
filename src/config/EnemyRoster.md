# Enemy spawn roster

This file documents which enemies are allowed in live spawns vs kept in config only.
See `EnemyRotationDefinitions.js` (spawn type rotation) and `GameConfig.bosses` (boss timer).

## SPAWN ROTATION (normal enemies)

Only **one enemy type** spawns at a time. The active type rotates through the full roster:

- **0:00–4:00** — new enemy every **1 minute**
- **4:00+** — new enemy every **2 minutes**

Rotation order: all **64x Tiny Monsters** (static sprites) plus **7 animated imports** (directional walk sheets), interleaved. See `EnemyRotationDefinitions.js`.

### Tiny Monsters (64)

Imported from `Tiny Dungeon Monsters` → `src/assets/imported/enemies/tinyMonsters/*.png`  
Run `npm run setup:enemies` after updating the download folder.

### Animated imports (7)

| ID | Notes |
|----|-------|
| `zombie` | Directional walk sheet |
| `brainZombie` | Directional walk sheet |
| `vikingUndead` | Directional walk sheet |
| `skeletonUndead` | Directional walk sheet |
| `popstarUndead` | Directional walk sheet |
| `knightUndead` | Directional walk sheet |
| `greenDragon` | Single sprite (flip for left) |

## Guardians

Each patrol biome has one guardian in `BiomeBosses.js`. See `GuardianBehavior.js` for phase patterns and `BossDirector.js` for timing. The old `skeletonCaptain` is no longer the timed patrol boss.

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

## LEGACY / DO NOT SPAWN

Old procedural types remain in `GameConfig.enemies` for future use only:

- `slime`, `bat`, `brute`, `crawler`, `elite`, `boss` (legacy packs)
- `polarDogBoss`, `spottedDogBoss`, `reaperBoss`
- `wolfPouncer`, `skeletonArcher`, `shieldBrute`, `goblinRunner`, `necromancer`, `fireImp`, `iceWraith`, `castleKnight`

# The native app (Unity)

**The app exists** (since 8 Dec 2026): repository `geospotter_unity`, project `GeoSpotter-Unity-v1`. It plays the same world with
the same rules as this web version, which stays live and stays the reference. This page says how the two stay the same, and what
only a native app can do. The vision, the plan and the open decisions are the same for both: [PROJECT.md](PROJECT.md). Which feature is where, and what still differs:
[FEATURES.md](FEATURES.md). How the app itself is built is in its own `Docs/` (start with `Docs/AGENTS.md`).

**Both are at build 23** (25 Dec 2026). How a build gets to the app: [below](#5-bringing-a-build-to-the-app).

## 1. One set of rules

| What | On the web | In the app |
|---|---|---|
| Every number, every kind of place, what the map's features mean | `js/config.js` | `Data/config.json` (copied) |
| Species, facts, 3D models, icons, how the world looks, film, credits, the words on the screens and what you can search for | `js/data/` | `Data/*.json` (copied) |
| The style of the screens: colours, type, corners | `js/data/theme.js` | `Data/theme.json`, and `UI/Theme.uss` (written from it; here that's `css/theme.css`) |
| What a button, a card or a fold is made of | `css/pieces.css` | `UI/Pieces.uss` (translated from it by `tools/uss.js`; a check here says what the app can't do) |
| Verified farms | `../data/geospotter-farms/farms.json` | `Data/farms.json` (copied) |
| Every rule | `js/core/` | `Code/Core/` and `Code/Tiles/` (C#, the same names) |
| The proof that they agree | `tools/golden/*.json` | `Tests/Golden/` (copied); its tests must reproduce them exactly |
| Which code does what | [FEATURES.md](FEATURES.md) | the same page: both check that none of their files is missing |

**Only drawing, platform screens and the network are written twice.** If something must look or behave the same, it's data or a rule, not code in two places.

**To change a rule, a number, a species or a look:**

1. Change it here: `config.js`, `js/data/` or `js/core/`, and the rule file that describes it ([AGENTS.md](../AGENTS.md#before-you-change) says which).
2. `python3 tools/check.py` names every golden output that changed. Only what you expected? Then `--save`. Give the build its number and history entry.
3. In the Unity project: `Tools/sync-web.sh`, then `Tools/run-core-tests.sh`. The failing test names the first difference; port the change.

**To add a check that holds for both,** pick the cheapest that covers it:

| Golden case | For | In the app |
|---|---|---|
| a row in `tools/golden-tables.js` | one function: these inputs, those answers | nothing to write; a *new* table needs one line in `Harness/Rules.cs` |
| a step or a story in `tools/golden-stories.js` | an object that lives through things: the collection, a session, a week of walking | nothing to write; a *new* method needs one line in `Harness/Stories.cs` |
| a feature in `tools/golden-tile.js` | what a map tile means: biomes, closed ground, places, names | nothing to write |
| a case in `tools/golden.js` | something bigger, like a stretch of the world | a test of its own |

`tools/mutate.py` says which changes to the rules no case would notice.

**What goes wrong easily in C#:**

- The hashes use JavaScript's 32-bit integers: `uint` / `int` with `unchecked` multiplication, `>>>` as a shift on `uint`, and `v | 0`
  wraps timestamps. Cell numbers can be negative. The player seed is a random uint32, passed as its int32 bits.
- Sort by id with ordinal comparison before picking, and keep sorts stable (`List.Sort` isn't, `OrderBy` is).
- `Math.round` rounds halves up; C#'s `Math.Round` doesn't.
- Drop tables roll in the order of their keys. In general the *order* of the draws is part of the rule.
- `null` (nothing lives here) and `undefined` (tile not loaded yet) are different answers for a biome.
- Both must read the same weekly version of the map tiles, or their worlds differ until the next one.
- three.js looks towards −z and winds triangles the other way round: the app mirrors z (`Parts.ThreePoint`, `ThreeEuler`).
- three.js mixes some colours as they are on screen, Unity in linear light: the app's shaders say which they use.

**Models of their own:** in the app five species wear a model from an animal pack: `red-junglefowl`, `bengal-tiger`, `chimpanzee`, `grey-wolf` and `mute-swan`, close by only. Everything
else, in both apps, is drawn from `js/data/models.js`, which has the right animal and colours for these five too, so they can go (PROJECT.md, decision 4).

## 2. What only native can do

| The web can't | The app can |
|---|---|
| **count walking while closed** (no step counter, no background location in browsers) | HealthKit and Health Connect: distance and steps since the last visit. **The main reason for the app**; the design is in [MOVEMENT-REWARDS.md](MOVEMENT-REWARDS.md) |
| bring you back | local notifications: a patient recovered, a weekly goal reached. Opt-in, few, never guilt-tripping (not in 1.0) |
| vibrate on iPhone; control the status bar | haptics for shots and rewards; the whole screen |
| keep a steady compass | the system's heading, smoothed |
| promise a stable world: it depends on live public services | region packs: places and biomes per area, made by a scheduled job, versioned, usable offline |
| have room to spare | authored animals and animation, shadows, more things further away |

An AR view for observing is possible later, as presentation only: the animal still comes from the seed, never from image recognition.

**Closed-app walking, in short:** read distance and steps on open, from the last time they were credited and at most 7 days back; ignore
samples entered by hand; use the system's activity type for the speed bands; call the same `Movement.credit(metres, …)`; show a "while you
were away" card. Health data stays on the device.

## 3. Stores

- **iOS:** HealthKit needs a health or fitness purpose that the app's description mentions; health and motion data may not be used for
  advertising; a usage text for location, motion and health.
- **Android:** the Play Store's health-apps declaration; reading in the background is a separate permission.
- **Location:** "while using the app" is enough. Asking for "always" is a hard sell for a cozy game, and health data covers the closed app.
- **Before a release:** walking in demo mode must no longer count.

## 4. Saves

The app writes the same fields as the web's `progress`, `inventory`, `collection`, `movement`, `passport` and `player` saves, with the same
version number (`saves`), so a web player's progress can be imported later. Photos are kept as pictures plus what it takes to take them again; a
picture that isn't there is made anew, so only the save has to move.

## 5. Bringing a build to the app

Builds 21 and 22 went over together, 23 by itself (25 Dec 2026). This order worked, and it's the one to use again:

1. **Sync:** `Tools/sync-web.sh`, then `Tools/run-core-tests.sh`. The tests name what follows: a key without its C# property, a golden case that differs. A species, a colour, a number, a shape or a word needs nothing more.
2. **Rules,** until all tests pass (`Code/Core/`). `git diff <the app's last build> -- GeoSpotter/js/core` in this repository shows what changed.
3. **What draws and glues,** one feature at a time, with the web's file next to it: [FEATURES.md](FEATURES.md) says which belong together, [UI.md](UI.md) what may be on a screen. Does a frame of film look different? Count the app's
   own number for its pictures on (`PhotoAlbum`).
4. **Checks:** a step for what's new in the app's `PlayMode…Steps`, then look at the pictures next to the web.
5. **Documents:** the ⬜ on [FEATURES.md](FEATURES.md), the build numbers here, on PROJECT.md and in both AGENTS.md.

Buzzes, less motion and hills are still missing in the app.

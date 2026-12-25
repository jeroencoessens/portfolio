# The native app (Unity)

**The app exists** (since 8 Dec 2026): repository `geospotter_unity`, project `GeoSpotter-Unity-v1`. It plays the same world with
the same rules as this web version, which stays live and stays the reference. This page says how the two stay the same, and what
only a native app can do. The vision, the plan and the open decisions are the same for both: [PROJECT.md](PROJECT.md). Which feature is where, and what still differs:
[FEATURES.md](FEATURES.md). How the app itself is built is in its own `Docs/` (start with `Docs/AGENTS.md`).

**The web is at build 21, the app at build 20.** What the app needs for 21: [below](#5-what-build-21-needs-in-the-app).

## 1. One set of rules

| What | On the web | In the app |
|---|---|---|
| Every number, every kind of place, what the map's features mean | `js/config.js` | `Data/config.json` (copied) |
| Species, facts, 3D models, our own icons, how the world looks, film, words and credits | `js/data/` | `Data/*.json` (copied) |
| Verified farms | `../data/geospotter-farms/farms.json` | `Data/farms.json` (copied) |
| Every rule | `js/core/` | `Code/Core/` and `Code/Tiles/` (C#, the same names) |
| The proof that they agree | `tools/golden/*.json` | `Tests/Golden/` (copied); its tests must reproduce them exactly |
| Which code does what | [FEATURES.md](FEATURES.md) | the same page: both check that none of their files is missing |

**Only drawing, platform screens and the network are written twice.** If something must look or behave the same, it's data or a rule, not code in two places.

**To change a rule, a number, a species or a look:**

1. Change it here: `config.js`, `js/data/` or `js/core/`, and "Rules that must not drift" in [AGENTS.md](../AGENTS.md).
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

## 5. What build 21 needs in the app

Build 21 changed the rules, the bag and every screen ([HISTORY.md](HISTORY.md), 21). In this order:

1. **Sync.** `Tools/sync-web.sh`, then the core tests: they name what follows. New in `Data/`: `types.json` (add `types.js` to the export), `role` and `approach` per species, `LEVEL_GIFTS`, `BLOOM`, `FILM`, `SNAP.APPROACH`, `SNAP.EXPOSURE`,
   `RENDER.KNOW_M` and `QUIET_GROWTH`. Changed: `labels.json` has one sentence per season, time and weather, and no zone names; the credits are in three parts; item ids `film800`, `film3200` and `meal`, without `berry` and `seed`.
2. **Rules** (`js/core/`):
   - new: `exposure.js` (what the camera was set to), `bloom.js` (flowers);
   - changed: `photo.js` and `photo-session.js` (At ease, an approach, no berry), `render-set.js` (`recognised`, `sizeAt` with `quiet`), `progress.js` (`levelGift`, blooms), `movement.js` (`feed`, `hasToday` and `takeToday` instead of the sanctuary's own,
     no `fosterAtLevel` and `weeklyRewards`), `rescue.js` (`dropsHere`), `collection.js` (`atEase`, `totals`, what `observe` returns), `field-guide.js` (`guideFilters`, `isOne`, `lastPhotos`, `frameNumbers`), `rolls.js` (no price),
     `world.js` (`noteFor`), `old-saves.js` (`oneUseEach`; `SAVES_VERSION` 3).
3. **The map:** dark animals beyond 100 m, flowers (`render/blooms.js`), rings round both buttons, what you earn in arcs (`ui/flight.js`), and a tap that ends it.
4. **The photo game:** the mode at the top left, the heart's green part, no berry button and no flash, the longer exposure at night, the card after a photo as film.
5. **Film:** the two types and the camera line on a frame and its back; count the app's own number for its pictures on.
6. **The pages:** [UI.md](UI.md) has the job of each and the words that may be on it.

Buzzes, less motion, hills and a debug panel were missing before and still are.

# The native app (Unity)

**The app exists** (since 8 Dec 2026): repository `geospotter_unity`, project `GeoSpotter-Unity-v1`. It plays the same world with
the same rules as this web version, which stays live and stays the reference. This page says how the two stay the same, what
only a native app can do. The vision, the plan and the open decisions are the same for both: [PROJECT.md](PROJECT.md). How the app itself is
built is in its own `Docs/` (start with `Docs/AGENTS.md`; `Docs/ROADMAP.md` has its status).

## 1. One set of rules

| What | On the web | In the app |
|---|---|---|
| Every number | `js/config.js` | `Data/config.json` (copied) |
| Species with their colours and facts, 3D models, our own icons, verified farms | `js/data/catalog.js`, `species-info.js`, `models.js`, `icons.js`, `../data/geospotter-farms/farms.json` | `Data/*.json` (copied) |
| Every rule | `js/core/` | `Code/Core/` (C#, the same names) |
| The proof that they agree | `tools/golden/*.json` | `Tests/Golden/` (copied); its tests must reproduce them exactly |

**To change a rule:**

1. Change it here: the number in `config.js` or the rule in `js/core/`, and "Rules that must not drift" in [AGENTS.md](../AGENTS.md).
2. Open `tools/golden.html`, check that only the expected cases differ, and save them. Give the build its number and history entry.
3. In the Unity project: `Tools/sync-web.sh`, then `Tools/run-core-tests.sh`. The failing test names the first difference; port the change.

Drawing, platform screens and health data belong to the app alone.

**The web is ahead (build 19): lost rolls of film.** The app was last synced with build 18. The next sync brings `CONFIG.ROLLS`, the item `roll`, other drops at signposts and weekly goals, and golden
outputs the C# can't give yet. To port, in this order; after the first two its tests pass again:

1. **The rule:** `core/rolls.js`, and `markerDrops` in `core/movement.js` (golden `rolls`, `inventory`). A roll's luck is `hash32(rollSeed, n)` with n counting every draw, so the *order* of the draws matters. For
   each frame: the species, shiny or not, the look (not for a shiny), one finish better or not, and then the biome and the time of day, each only when the pouch's own doesn't fit. The last sort is by finish and must
   be stable (LINQ's `OrderBy` is).
2. **Seen or met:** `found`, `rolls` and `perfect` in the collection's save, `knows` next to `has`, `cover`, `addRoll`; the order, numbers and counts in the field guide (golden `collection`, `fieldGuide`,
   `oldSaves`). Until the app can draw frames, a species you've only seen can show its portrait.
3. **Frames of film:** the shader of `render/film/frame.js` in URP. The backdrops are drawn once on the web and exported as pictures, the way models are data.
4. **Opening one:** the pouches, the strip and the light table, with recorded sounds and vibration.

**What goes wrong easily in C#:**

- The hashes use JavaScript's 32-bit integers: `uint` / `int` with `unchecked` multiplication, `>>>` as a shift on `uint`, and `v | 0`
  wraps timestamps. Cell numbers can be negative. The player seed is a random uint32, passed as its int32 bits.
- Sort by id with ordinal comparison before picking, and keep sorts stable.
- `Math.round` rounds halves up; C#'s `Math.Round` doesn't.
- Drop tables roll in the order of their keys.
- `null` (nothing lives here) and `undefined` (tile not loaded yet) are different answers for a biome.
- Both must read the same weekly version of the map tiles, or their worlds differ until the next one.

**Models of their own:** in the app, eleven species wear a model from an animal pack: `european-wildcat`, `golden-jackal`, `konik`,
`red-junglefowl`, `bengal-tiger`, `little-penguin`, `chimpanzee`, `mute-swan`, `roe-deer`, `grey-wolf` and `european-pond-turtle`. Everything
else, in both apps, is drawn from `js/data/models.js`. Since build 18 that file has the right animal and colours for these eleven too, so they can go
(PROJECT.md, decision 4).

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

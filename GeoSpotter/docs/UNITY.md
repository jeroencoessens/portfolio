# The native app (Unity)

**The app exists** (since 8 Dec 2026): repository `geospotter_unity`, project `GeoSpotter-Unity-v1`. It plays the same world with
the same rules as this web version, which stays live and stays the reference. This page says how the two stay the same, what
only a native app can do, and what is still open. How the app itself is built is in its own `Docs/` (start with `Docs/AGENTS.md`;
`Docs/ROADMAP.md` has its status).

## 1. Direction (what both keep)

The owner's decisions; they hold for both apps until the owner changes them:

- **Nature only.** Parks, forests, water, wild places, sanctuaries, vegan food, drinking water. No real businesses, brands or
  monuments, except fully vegan places (`diet:vegan=only`), which keep their names (owner, 22 Dec 2026). Kinds of business exist only as **symbolic scenes**, which say nothing about the spot they stand on.
- **Animals are companions, patients and neighbours, never prizes or fighters.** You observe them into a sticker book, walk with a
  buddy, and free, care for and release them. Farm animals move to a sanctuary.
- **A seeded world, the same for everyone.** No server decides what appears where.
- **No runtime AI.** A curated catalogue, plus the context, plus the seed.
- **The real world shows:** season, climate, daylight and weather; snow follows the weather, not the calendar.
- **Little text on the main view.** Words live in the menus.
- **Reward real movement, never punish rest.** No streaks that break, no sad buddy.
- **Cozy, not competitive.** No leaderboards, no shop.

## 2. One set of rules

| What | On the web | In the app |
|---|---|---|
| Every number | `js/config.js` | `Data/config.json` (copied) |
| Species, 3D models, verified farms | `js/data/catalog.js`, `js/data/models.js`, `../data/geospotter-farms/farms.json` | `Data/*.json` (copied) |
| Every rule | `js/core/` | `Code/Core/` (C#, the same names) |
| The proof that they agree | `tools/golden/*.json` | `Tests/Golden/` (copied); its tests must reproduce them exactly |

**To change a rule:**

1. Change it here: the number in `config.js` or the rule in `js/core/`, and "Rules that must not drift" in [AGENTS.md](../AGENTS.md).
2. Open `tools/golden.html`, check that only the expected cases differ, and save them. Give the build its number and history entry.
3. In the Unity project: `Tools/sync-web.sh`, then `Tools/run-core-tests.sh`. The failing test names the first difference; port the change.

Drawing, platform screens and health data belong to the app alone.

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
else, in both apps, is drawn from `js/data/models.js`.

## 3. What only native can do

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

## 4. Stores

- **iOS:** HealthKit needs a health or fitness purpose that the app's description mentions; health and motion data may not be used for
  advertising; a usage text for location, motion and health.
- **Android:** the Play Store's health-apps declaration; reading in the background is a separate permission.
- **Location:** "while using the app" is enough. Asking for "always" is a hard sell for a cozy game, and health data covers the closed app.
- **Before a release:** walking in demo mode must no longer count.

## 5. Saves

The app writes the same fields as the web's `progress`, `inventory`, `collection`, `movement`, `passport` and `player` saves, with the same
version number (`saves`), so a web player's progress can be imported later.

## 6. Open questions for the owner

1. **Biking:** half credit (now), or milestones only?
2. **Accounts and cloud saves:** when, if ever? Without them, progress belongs to one device. Postcards between friends (ROOST.md) need them,
   and moderation.
3. **Notifications:** which ones, and how often?
4. **Money:** none so far. Decide before anything is designed to be sold.

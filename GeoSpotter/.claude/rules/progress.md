---
paths:
  - "js/*/{walking,care,progress}/**"
  - "js/config/{walking,care,progress}.js"
  - "js/core/{base/events,places/passport,wildlife/bloom}.js"
  - "js/app/{wildlife/bloom,base/one-at-a-time}.js"
  - "js/ui/screens/moment.js"
---

# What you carry, walking, levels, and what's saved

## What you carry (`ITEMS`, `LEVEL_GIFTS`, `BLOOM`; owner: "clearer and understood")

- **One use for each, where you'd expect it:** film (200, 800, 3200: its speed) → photos; scents (from photographing plants, 30 at most) → putting an animal at ease in the photo game, only there; meals → patients in care, **never a wild animal**; pollen → the ring round the bag; XP → the ring round the
  profile; rolls → opening. A new thing to carry must replace one of these, or it's one too many.
- **The number on the bag** (`app/screens/hud.js`) is only what waits for you in it: animals that can go home, and rolls. The bag then opens on Care when somebody can go home.
- **Pollen** (`core/wildlife/bloom.js`): at 500 it empties by itself and flowers open around you; `CLEAR.ROAMERS` animals come for `ROAM_MIN`, pollinators first. Only after a photo on the map, on open land;
  otherwise the ring stays full until the next photo.
- **A level gives** `levelGift(level)`: film and meals always, a roll every 2nd, a foster place every 5th. Levels: `xpForLevel(L) = 100·L·(L−1)`.

## Walking (`core/walking/movement.js`, `core/walking/distance.js`)

- Only distance with the game open counts. Steps ≥ 5 m; ≥ 60 m at once is a jump and is dropped; very slow is drift. Bands: walk ≤ 2.0,
  run ≤ 5.5, bike ≤ 8.3 m/s → credit 1 / 1 / 0.5 / 0. Demo walking counts too (remove that in a release build).
- `credit(metres, {band, biome, buddy}, now)` is the one entry point (native health data must call the same, with the time it was walked: last week's km don't count for this week's goals).
- Markers every km (15 a day), their drops in turns (`markerDrops`; the 5th is a roll of film); weekly goals reset Monday 00:00 local; badges per total and per biome.
- Buddy: animals only (no plants, fungi, fish); 1/2/3/5 km per heart by rarity, ×2 in its favourite biome; bond levels at 5/15/40/100 hearts.
- **Counted for your profile:** circles drawn and your best one (`stats.drawn`, `bestCircle`: percents), At ease and species met (`collection.totals`). They're also how the photo screen knows what you've never done yet (`hints.js`).
- **Rewards are paid, and saved, when they happen**; only their cards wait. A double level up pays two gifts.

## Showing what you earned

- **`app/progress/rewards.js`**: `rewardFlow()` shows what you earned (and already have) flying to its button; don't `await` it unless something has to come after it. `payGift()` = items and maybe a care slot.
  **`ui/progress/flight.js`** draws it; `flight.land()` ends it at once, which every tap and every view that opens does.
- **`app/base/one-at-a-time.js`**: `exclusive(fn)` is what you do (a second tap meanwhile does nothing); `later(fn)` holds walking, buddy, care, level and stamp feedback until no overlay or action is busy, and
  waits for each to be over. `hud.toast()` lies over every page and gives a promise for that.

## What's saved (`app/progress/saves.js`, `core/progress/old-saves.js`)

- The settings, the player seed and the save adapters. Anything that was saved differently before is brought up to date here, once (`SETTINGS_VERSION`, `SAVES_VERSION`); an old collection does that
  itself whenever it's loaded. The app has the same steps.
- **A save you edit by hand** (keys `geospotter:v1:…`) is overwritten when the page closes: edit it on `tools/golden.html`, then open the game.

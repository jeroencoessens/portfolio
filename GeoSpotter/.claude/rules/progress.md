---
paths:
  - "js/*/{walking,care,progress}/**"
  - "js/config/{walking,care,progress}.js"
  - "js/core/{base/events,places/passport,wildlife/corner}.js"
  - "js/app/{wildlife/corner,base/one-at-a-time}.js"
  - "js/ui/wildlife/corner-card.js"
  - "js/ui/screens/moment.js"
---

# What you carry, care, walking, levels, and what's saved

## What you carry (`ITEMS`, `LEVEL_GIFTS`)

**One use for each, and pollen buys the others** (owner). A new thing to carry replaces one of these, or it's one too many.

| | For | From |
|---|---|---|
| **Film 200** | one per photo; pays a fifth more | every stop, signposts, a new level, your buddy, 5 km in a week, clearing, the shop |
| **Film 800, 3200** | one per photo; surer, and they see in the dark (from level 3 and 6 on) | signposts, parks and forests (800), wild places and sanctuaries, 25 and 50 km in a week, clearing; 800 also in the shop |
| **Scents** | put one animal at ease, in the photo game | a Great (1) or a Perfect (2) photo of a plant |
| **Meals** | as good as 1 km, for one animal in your care, **never for a wild one** | places where you free an animal, sanctuaries, vegan places, film boxes, the shop |
| **Pollen** | film and meals from the shop, or 1,000 for a wild corner | photos (of a plant 2.5 times as much, of a corner's guests none), stops in nature, clearing, letting an animal go, your buddy, spare frames, what doesn't fit in your bag; a pair gives 1,000 |
| **Lost rolls** | five photos from far away | every 5th signpost, weekly goals, every 2nd level, pairs, the first captive place of a day |
| **XP** | levels: which film you can use, how shy the animals are that you meet | everything you do |

- **One function pays:** `pay(items, { gift })` in `app/progress/rewards.js`. Film above your level becomes film 200 (`usableAt`). What doesn't fit in the bag becomes pollen (`ITEMS[id].spare`); a gift always fits: what has a card of its own (a level, a weekly goal, a pair).
- **The shop** (`Inventory.offer`, `buy`; `ui/progress/shop.js`) takes pollen, never money, and has no lost rolls (owner). It's on top of *Items*, and wherever you find out that you're out of something: the camera, the sign on the map without film, *Care* without meals, the flower's card. A spare one pays far less than a new one costs, so going round in circles gains nothing.
- **The Items page says where each comes from** (`ITEMS[id].from`): keep that true. How much there is of everything is in [GAME-STATE.md](../../docs/GAME-STATE.md#2-the-economy): when you change what something pays or costs, count again with `tools/economy.js`.
- **A level** gives film 200, and every 2nd a lost roll (`levelGift`). Level L takes 100 · L · (L − 1) XP in all (`xpForLevel`).
- **The number on the bag** (`app/screens/hud.js`) is what waits for you in it: animals that can go, pairs that are ready, rolls. It opens on Care when an animal can go.

## Care (`core/care/care.js`, `CARE`)

- **Six places.** Every animal in them gets better as you walk: 2, 5, 10, 10 km by rarity. When it's full, a sanctuary takes the next one and you get `FULL_XP`; a sanctuary's own animal of the day waits there until you have room.
- **Letting one go** pays XP and pollen, and it's in your collection from then on ("met in care"). Wild animals go back to the wild, farm animals to a sanctuary.
- Animals in care and your buddy count the same km: neither costs the other anything.

## A wild corner (`core/wildlife/corner.js`, `app/wildlife/corner.js`, `CORNER`)

- **You choose where and when** (owner): the flowers open where you stand, on open land, one corner at a time. For half an hour (`CLEAR.ROAM_MIN`) eight animals walk in, one every three minutes; its snails and mushrooms are simply there.
- **It isn't a lure:** no food, no bait, no calls. A good place grows, and who lives around comes to it, or doesn't. Keep every word on its card like that.
- **The ones you look out for come first,** if they can (`comesHere`): they live in this region, walk or fly (`roams`) or live between flowers (`nestles`), their ground is within `NEAR_M`, and it's their season and time of day. Then a chance by how rare they are, higher after every corner they stayed away from (`Lookout.tried`). The card says so before you pay.
- **What it was decided on is kept** (`progress.corner`: `as`, `comes`), so a reload, midnight or a new season changes nothing. Who comes, and when, is `guestsOf`: the card and the map both ask it.
- **A species that's there already comes less often** (`CLEAR.AGAIN`), also in a cleared area.

## Walking (`core/walking/movement.js`, `core/walking/distance.js`)

- Only distance with the game open counts. Steps under `STEP_M` are added up, over `JUMP_M` they're dropped, very slow is drift. A band by speed says how much of it counts: walking and running all, biking half, faster nothing. The demo walk counts too.
- `credit(metres, {band, biome, buddy}, now)` is the one way in. `now` is when it was walked: last week's km don't count for this week's goals.
- Signposts every km (`markerDrops`: what they give, in turns); weekly goals from Monday 00:00 local; badges for the total and per biome.
- **Buddy:** animals only (no plants, fungi, fish). A heart per 1, 2, 3 or 5 km by rarity, twice as fast in its favourite biome; bond levels at 5, 15, 40, 100 hearts: gifts, sensing its kind and the other half of its pair (`senses`), its kind calmer, every animal calmer (`calmFactor`).
- **Counted for your profile,** and for what the photo screen still explains (`hints.js`): circles drawn and your best one (`stats.drawn`, `bestCircle`), scents used, photos taken; At ease and species met come from the collection (`totals`).

## Showing what you earned

- **It's paid and saved when it happens;** only the show waits. `rewardFlow()` lets it fly to its button: don't `await` that unless something has to come after it. Every tap and every view that opens ends it (`flight.land()`).
- **`app/base/one-at-a-time.js`**: `exclusive(fn)` is what you do (a second tap meanwhile does nothing); `later(fn)` holds the cards of walking, care, levels and stamps until nothing is open or busy, and waits for each to be over. A toast lies over every page.

## What's saved (`app/progress/saves.js`, `core/progress/old-saves.js`)

- **A save that has to change** gets a step in `UPDATES`, which runs once, before anything reads it; the app has the same steps. The number of the last one that ran is `saves.v`. Settings have their own (`SETTINGS_VERSION`).
- **Never rename or empty a field that's saved.** GitHub Pages keeps files for ten minutes, so just after a deploy a phone can run an older module on a newer save.
- **To edit a save by hand** (keys `geospotter:v1:…`) do it on `tools/golden.html`, then open the game: an open game writes its own when the page closes.

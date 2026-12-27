---
paths:
  - "js/*/{film,collection}/**"
  - "js/config/{film,collection}.js"
  - "js/data/wildlife/pairs.js"
  - "js/app/wildlife/lookout.js"
  - "js/ui/base/page.js"
  - "js/app/debug/sample-photos.js"
  - "css/{film,collection,pairs,species,rolls}.css"
---

# Film, lost rolls and the collection

- **`app/collection/album.js`**: the collection's pictures: your photo (`thumb`, `print`) and its frame on film (`frame`, `slide`). It keeps them, and makes one again when it isn't there or the animal was redrawn since. **When frames start to look different, count its `FILM` on.**
- **`app/film/rolls.js`** opens lost rolls and holds a frame to the light; `ui/film/roll-view.js` has the flow and the words. `render/film/` is loaded the first time: `darkroom.js` makes a frame from a few words of data (`frame()` = one you can tilt, `still()` = a flat picture for the pages); `strip.js`, `canister.js` and `pouches.js` move on a `stage.js`.

## Lost rolls (`core/film/rolls.js`, `ROLLS`)

- **Earned only** ([progress.md](progress.md) says where). Never for sale, not for pollen either; never expiring, no timers or streaks (owner).
- **What's on one** follows from hash(player seed, rolls opened before, salt 40), the place you choose and what you know: starting over gives the same roll. Five different species, never farm animals; something new as long as its place has it; more often what doesn't live in your part of the world. The finest frame last (a **stable** sort).
- **Places:** every part of the world but your own, and "After dark" (what's never out by day).
- **The finish says how rare it is:** Colour film, Slide, Autochrome, Silver mirror by rarity, Spectrum for every shiny. One better, never past Silver mirror, for `STEP_UP` of the frames on a roll, for your own **Perfect** shot (`perfect` on the look: it counts for good, also when another photo scored higher), for a **full shot list** (`complete`) and for a pair you put together.
- **Seen, not met:** `collection.knows()` = you know its name and facts; `collection.has()` = you met it. Only `has` counts for XP, a buddy, a pair, "how far you are" and the gem on the map. Your own photo takes the frame's place; the finer finish of the two stays. A frame you already had as fine is a spare: it gives its rarity's pollen.
- **Everything is decided, paid and saved when the pouch is torn;** the view only plays it, so closing it halfway costs nothing.
- **A frame always develops, and never waits for you** (owner): what counts is how long it has been out (`out` in `strip.js`), wherever it is by then. What's still a negative develops on the light table. One pull = one frame, counted from where the strip was going.
- **What's new wears a golden flower** (`render/film/sticker.js`, on a page `sticker()`), never a coloured edge or a glow: how rare it is, the film says.
- **The clue never says the name** (`clueOf` skips facts that do; `check.py` wants at least one that doesn't), and nothing hints at how rare it is before the reveal. The odds on screen are counted with the rule itself (`rollOdds`).
- **The light on a frame follows the tilt, never the clock:** a frame that lies still is still, and nothing is drawn while nothing moves.

## Collection (`core/collection/collection.js`, `core/collection/field-guide.js`)

- **One photo per look:** a species has six (`allLooks`: five skins, then `shiny`, which hides the skin). A photo replaces the one of its look only when its score is higher (`shotScore`); every photo counts in `count`, `smallest`, `largest`.
- **The cover** of a species is its best photo, the newest of equals; without a photo, the finest frame you found. **Frame numbers** are the order in which you first met or saw the species, and never change.
- **It shows frames, not photos:** the portrait on the film it earned. Your photo is large on the species page and on the back of its frame.
- **The shot list** (`shotsOf`): every bonus you ever got of a species, kept as `shots` with its record.
- **A species' page** (`ui/collection/species.js`): its picture, its name, then *Facts*, *Photos* and *You two*. The tab stays on the next species; one you open from somewhere else starts with *Facts* (owner: they matter most). What threatens a species is in the last card of *Facts* and nowhere else (owner).
- **In 3D** (`ui/collection/stand.js`, `render/models/turntable.js`): only a species you photographed yourself, or a farm animal you freed (`outside`): seen on a roll or met in care isn't enough, and the page says how to get it. A look you don't have is only a dark shape. A finger turns it, a flick spins it, a tap makes it do its quirk.
- **Three views:** *Pairs*, and two lists (`SCOPES`): `mine` (all you know, the last one you photographed or found first (owner), also when it wasn't new; its frame then shows that look: `latestLook`) and `region` (all that lives at a place and farm animals, known or not: the locals, the country, the continent, brought, passing by). Groups always in the order of `GROUPS`, in each common ones first.
- **Your finest finds** on your profile (`finestFinds`): the finest film first, then the rarest, then the newest.
- **Search** (`core/collection/search.js`, `data/collection/search.js`): what's typed is the only state; a filter button, or a role you tap, writes or removes its word in the field. Words of one filter = or, of two = and; `& |` and `, : ;` say it yourself, `!` = not, and begins something of its own (`birds !rare`). A word may mean one thing only (`check.py`). Half a word counts as the first word it can become, when no name has it. Alone, a filter's word means only that, unless nobody is like that: then it's a name (`golden` finds the golden eagle). A filter that would leave nothing isn't shown.
- **Where a button takes you:** a role stays in the list you came from, *Now* and the card with where and when go to where you are. Another region has its own season and time of day.
- **What you don't know keeps its name to itself:** shape, rarity, biomes, seasons and time of day; no name, no facts.
- **The save holds what it takes to take a picture again** (`photo.view`, made by `viewOf`): how the animal stood, where you stood, the light. Never save a photo without it: the pictures themselves (`services/collection/photo-store.js`, IndexedDB) may disappear at any time.
- **Pictures are made one at a time,** the last one asked for first. One that's asked for again while it waits goes to the front (`hurry`), or it stays away while you type.

## Pairs (`data/wildlife/pairs.js`, `core/collection/pairs.js`, `ui/collection/pairs.js`)

- **Two species, one bond of six:** they help each other, one needs the other, they share a home, they keep each other in balance, they travel together, or they only look alike. Its id is both ids with a `+`, and permanent, like a species'.
- **Only what you met counts.** Seen on a roll is a hint, not a half.
- **The other half's name stays secret** until you know it: the title is a riddle and the clue. Where and when to look isn't secret (`finding.js`).
- **You put them together yourself,** and that's when it pays, once (`Pairs.make`, `PAIRS`), and says why they belong together. Both frames get one step finer.
- **The order** (`pairList`): ready, halves, made, those you could find here, one line for the ones whose other half lives elsewhere.
- **A new pair:** both halves can be met in one region at least (`check.py`), true in several sources (a row in `docs/PAIRS.md`), and why in two or three sentences, without gore. Where there are few of them it helps most: anywhere outside Europe.

## Looking out for a species (`core/collection/lookout.js`, `app/wildlife/lookout.js`)

- **Three at most** (`LOOKOUT.MOST`): the oldest makes room, and a toast says so. From a species' page, known or not, or from half a pair.
- **What it does:** a light and a button on the map ([map.md](map.md)), first in a wild corner ([progress.md](progress.md)), a word on the card after its photo. **One you had never met is off the list once you find it;** one you had stays until you take it off.
- Without a name it's called by its kind (*Unknown mammal*), everywhere.

## Drawing film

- **Four WebGL contexts at most:** the map, the photo game, the `Studio` (one, kept: the darkroom's, and it draws a species in 3D), and the `Stage` while a roll or a frame is open. Browsers only allow a handful, so `close()` gives the stage's back (`forceContextLoss`). Never make a renderer per frame.
- **One shader per frame** does all five finishes (`frame.js`); its colours are in `data/film/film.js`. Its noise takes `i = floor(p + 0.0001), f = p - i`, never `fract(p)`: on the border of two cells they can round differently, which draws hairlines. No `pow` of what can be negative and no `smoothstep` with its edges the wrong way round: both are undefined, so they go wrong on some phones only.
- **Two frames of a strip overlap by a hair,** or light shines through where they meet.
- **`Stage` measures in frames:** one is 1 wide, (0, 0) is the middle of the screen. A mover's `update(seconds)` returns whether something moved; nothing true = nothing drawn. After changing something from outside, set `stage.dirty`.
- **Only the frames near the one you look at exist** (`KEEP` in `strip.js`). A photo that comes in after its frame was turned over goes through `strip.addPhoto`.
- **The words are drawn on a canvas** in the phone's own narrow font. The list is written twice: `DISPLAY` in `render/film/layout.js` and `--display` in `css/base.css`.
- **The view lies over a menu** that goes on living: `menus.covered` keeps it from redrawing and from taking the keys.
- **Leaning the phone** moves the light. On an iPhone only if the compass was allowed at the start: nothing is asked here.

## Pages with pictures

- **Menus are drawn again every 2 s while you walk** (`menus.refresh`). Pages with pictures go through `drawPage` (`ui/base/page.js`), which skips identical HTML, or every photo blinks. Its pictures: nearest to the middle of the screen first, asked for again when one couldn't be made.
- **An `<img>` is only in one place:** the same picture can be on a page twice, so `drawPage` copies it; moving it empties the other one.
- **IndexedDB:** some iOS versions refuse Blobs (we store bytes) and close the database in the background, not always with an `onclose`: a read that fails tries once more with a new connection, or it would count as "no picture". A picture is kept with the number of its shape and colours (`stampOf`): after a redraw it's taken again.

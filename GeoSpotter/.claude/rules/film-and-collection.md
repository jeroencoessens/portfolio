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

- **`app/collection/album.js`**: the collection's pictures: your photo (`thumb`, `print`) and its frame on film (`frame`, `slide`). Keeps them, and makes one again when it isn't there or the animal was
  redrawn since. **When frames start to look different, count its `FILM` on:** also for an emblem on them, or another paper behind their holes. **`app/screens/pages.js`** opens the menus.
- **`app/film/rolls.js`**: opening lost rolls, holding a frame to the light. **`ui/film/roll-view.js`** has the flow and the words, `render/film/` what moves (loaded the first time):
  `darkroom.js` makes a frame from a few words of data (`frame()` = one you can tilt, `still()` = a flat picture for the pages) with `studio.js` (the animal), `backdrop.js`, `words.js` and
  `frame.js` (the shader); `strip.js`, `canister.js` and `pouches.js` move on a `stage.js`.

## Lost rolls (`core/film/rolls.js`, `CONFIG.ROLLS`)

- **Earned only:** every 5th signpost, the weekly goals (1, 1, 2), every 2nd level, the first captive place you free each day; everybody starts with one. Never for sale, not for pollen either;
  never expiring, no timers or streaks. About five a week for somebody who walks 15 km and takes 40 photos: count again when you change a source.
- **What's on one** follows from hash(player seed, rolls opened before, salt 40), the place you choose and what you know: starting over gives the same roll. Five different species, never farm
  animals; something new as long as its place has it; what doesn't live in your part of the world 4× as often; a shiny 1 in 40. The finest frame last (a **stable** sort).
- **Places:** every part of the world but your own, and "After dark" (what's never out by day). About 510 far-away species for a player in Amsterdam: more than a year of rolls.
- **The finish says how rare it is:** Colour film, Slide, Autochrome, Silver mirror by rarity, and Spectrum for every shiny. One better (never past Silver mirror) for 1 in 5 frames on a roll, for
  your own **Perfect** shot, which **counts for good** (`perfect` on the look), also when another photo scored higher, and for a **full shot list** (`complete`).
- **Seen, not met:** `collection.knows()` = you know its name and facts; `collection.has()` = you met it. Only `has` counts for XP, a buddy, "how far you are" and the gem on the map. Your own photo
  takes the frame's place; the finer finish of the two stays. A frame you already had as fine gives its rarity's pollen back.
- **Everything is decided, paid and saved when the pouch is torn;** the view only plays it. So closing it halfway costs nothing.
- **It never waits for you, and always develops** (owner): how long you've seen a frame is what counts (`out` in `strip.js`), wherever it is by then and also under your finger; what's still a negative develops on the light table. One pull = one frame, counted from where the strip was going.
- **What's new wears a golden flower** (`render/film/sticker.js`, on a page `sticker()`; its shape is `STICKER` in `theme.js`), never a coloured edge or a glow: how rare it is, the film says.
- **The clue never says the name** (`clueOf` skips facts that do; `tools/check.py` wants at least one that doesn't). **No hint of how rare it is before the reveal.** The odds on screen are
  counted with the rule itself (`rollOdds`), so they're always true.
- **The light on a frame follows the tilt, never the clock:** a frame that lies still is still, and nothing is drawn while nothing moves.

## Collection (`core/collection/collection.js`, `core/collection/field-guide.js`; owner: "a collection of film shots", "minus duplicates")

- **One photo per look:** a species has six (`allLooks`: the five skins, then `shiny`, which hides the skin). A photo replaces the one of
  its look only when its score is higher (`shotScore`: tier 1–3 + one per bonus); every photo counts in `count`, `smallest`, `largest`.
- **The cover** of a species is its best photo, the newest of equals; without a photo, the finest frame you found. **Frame numbers** are the order in which you first met or saw the species; they
  never change.
- **It shows frames, not photos:** the portrait on the film it earned. Your photo is large on the species page and on the back of its frame.
- **Your finest finds** are on your profile, as frames on one strip (`finestFinds`, `FILM.FINEST` 12): the finest film first, then the rarest, then the newest. To be proud of. What you photographed last is on top of the collection.
- **The shot list** (`shotsOf`): every bonus you ever got of a species, kept as `shots` with its record; for saves from before build 27 it follows from `atEase` and the kept photos, so nothing had to be brought up to date. The grade of a circle is kept with the photo (`circle`, in percents).
- **Three views:** *Pairs* (below), and two lists (`SCOPES`): `mine` (all you know, newest first: by `lastAt`, the last photo you took of it or the last look you found, whether it was new or not (owner); its frame then shows that look, `latestLook`; or in another order, `ORDERS`), `region` (all that lives at a place + farm animals, known or not, in parts: the locals, the country, the continent,
  brought, passing by). Groups always in the order of `CONFIG.GROUPS`, in each common ones first. A roll to open is on top of `mine`; that's where you come after one, and where a new player starts.
- **Search** (`core/collection/search.js`, `data/collection/search.js`; owner: "like pokemon go"): what's typed is the only state. A filter button writes or removes its word in the field; so does the tap on a role. Words of one filter = or, of two = and; `& |` and `, : ;` say it yourself, `!` = not, and begins something of its own (`birds !rare`).
  A word may mean one thing only (`check.py` looks). Half a word counts as the first word it can become, when no name has it. A filter that would leave nothing isn't shown.
  Alone, a filter's word means only that (`common` isn't every common frog), unless nobody is like that: then it's a name (`golden` finds the golden eagle).
- **Where a button takes you:** a role stays in the list you came from (from an unknown species your own film would be empty), *Now* and the card with where and when go to where you are. Another region has its own season and time of day.
- **What you don't know keeps its name to itself:** shape, rarity, biomes, seasons and time of day; no name, no facts.
- **The save holds what it takes to take a picture again** (`photo.view`, made by `viewOf`): how the animal stood as you met it (`facing`) as well as where
  you stood at the shot (`yaw`, `zoom`). Never save a photo without it. The pictures (`services/collection/photo-store.js`,
  IndexedDB: photos of 640 and 320 px, frames of 640 and 360 px) may disappear at any time.
- **They're made one at a time,** the last one asked for first. One that's asked for again while it waits goes to the front (`hurry`), or it stays away while you type.

## Pairs (`data/wildlife/pairs.js`, `core/collection/pairs.js`, `ui/collection/pairs.js`; owner: "I like the pairs … reward the player properly for finding pairs")

- **Two species, one bond of six:** they help each other, one needs the other, they share a home, they keep each other in balance, they travel together, or they only look alike. Its id is both ids with a `+`, and permanent, like a species'.
- **Only what you met counts**, also from before pairs existed: an old collection starts with some that are ready. Seen on a roll is a hint, not a half.
- **The other half's name stays secret** until you know it: the title is a riddle and the clue. Where and when to look isn't secret (`finding.js`, the same words as on a page of a species you don't know).
- **You put them together yourself,** and that's when it pays, once (`Pairs.join`; `PAIRS` in `config/collection.js`): XP by the rarest half, one lost roll, pollen for one wild corner. Both frames get one step finer. Then it says why they belong together.
- **The order** (`pairList`): ready, halves, made, those you could find here, one line for the ones whose other half lives elsewhere. Never a list of what you can't do. A species' page has a button for the same ones, no others.
- **A new pair:** both halves can be met in one region at least (`check.py` looks), true in several sources, and why in two or three sentences, without gore. The texts are drafts until a person has checked them in `tools/species.html`. Around London 23 can be finished, in São Paulo 3: that's where new ones help.

## Looking out for a species (`core/collection/lookout.js`, `app/wildlife/lookout.js`)

- **Three at most** (`LOOKOUT.MOST`): the oldest makes room, and a toast says so. From a species' page, known or not, or from half a pair.
- **What it does:** a light and a button on the map ([map.md](map.md)), first in a wild corner ([progress.md](progress.md)), a word on the card after its photo. **One you had never met is off the list once you find it;** one you had, because you want its other looks, stays until you take it off.
- Without a name it's called by its kind (*Unknown mammal*), everywhere.

## Drawing film

- **Four WebGL contexts at most:** the map, the photo game, the darkroom's `Studio` (one, kept), and the `Stage` while a roll or a frame is open. Browsers only allow a handful, so `close()` gives the
  stage's back (`forceContextLoss`). Never make a renderer per frame.
- **One shader per frame** does all five finishes (`frame.js`); its colours are in `data/film/film.js`. Its noise takes `i = floor(p + 0.0001), f = p - i`, never `fract(p)`: on the border of two cells they can round differently, which drew hairlines.
- **Two frames of a strip overlap by a hair,** or light shines through where they meet.
- **`Stage` measures in frames:** one is 1 wide, (0, 0) is the middle of the screen. A mover's `update(seconds)` returns whether something moved; nothing true = nothing drawn. After changing something
  from outside, set `stage.dirty`.
- **Only the frames near the one you look at exist** (`KEEP` in `strip.js`), so a species with six looks doesn't cost six sets of textures. A photo that comes in after its frame was turned over goes
  through `strip.addPhoto`.
- **The words are drawn on a canvas** in the phone's own narrow font. The list is written twice: `DISPLAY` in `render/film/layout.js` and `--display` in `css/base.css`. The screens' own typeface isn't on film.
- **The view lies over a menu** that goes on living: `menus.covered` keeps it from redrawing and from taking the keys.
- **Leaning the phone** moves the light. On an iPhone only if the compass was allowed at the start: nothing is asked here.

## Pages with pictures

- **Menus are drawn again every 2 s while you walk** (`menus.refresh`). Pages with pictures go through `drawPage` (`ui/base/page.js`) and skip identical HTML, or every photo blinks. Its pictures: nearest to
  the middle of the screen first, asked for again when one couldn't be made.
- **An `<img>` is only in one place:** the same picture can be on a page twice (a look on top, and in the strip), so `drawPage` copies it; moving it empties the other one.
- **IndexedDB:** some iOS versions refuse Blobs (we store bytes) and close the database in the background, not always with an `onclose`: a read that fails tries once
  more with a new connection, or it would count as "no picture" and the original be written over. A picture is kept with the number of its shape and colours
  (`stampOf`): after a redraw it's taken again.

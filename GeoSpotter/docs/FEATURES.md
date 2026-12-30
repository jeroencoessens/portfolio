# GeoSpotter, part by part

*What the game does in both apps, where its code is, and how to add to it. What's **in** the game (species, places, items, rewards) is in [CONTENT.md](CONTENT.md), which is made
from the data; every species with its picture is in `tools/species.html`.*

[How it's laid out](#how-its-laid-out) · [What still differs](#what-still-differs) · [Base](#base) · [World](#world) · [Map](#map) · [Wildlife](#wildlife) · [Places](#places) · [Photo](#photo) ·
[Care](#care) · [Walking](#walking) · [Film](#film) · [Progress](#progress) · [Collection](#collection) · [Models](#models) · [Screens](#screens) · [Debug](#debug) · [Not built yet](#not-built-yet)

## How it's laid out

The game has **14 parts**. A part is a folder with the same name in every layer, in both apps, so whatever you want to change about wildlife is in a folder called `wildlife`. A part only has the folders it needs.

| | Web (`js/`) | App (`Unity/Assets/GeoSpotter/Code/`) |
|---|---|---|
| **The numbers you can turn** | `config/<part>.js` | the same, from `Data/config.json` (`Core/Config/`) |
| **The content:** species, shapes, colours, words | `data/<part>/` | the same, from `Data/*.json` |
| **The rules** | `core/<part>/` | `Core/<Part>/` |
| **The outside world:** GPS, map data, storage | `services/<part>/` | `Services/<Part>/` |
| **Drawing in 3D** | `render/<part>/` | `Rendering/<Part>/`, `Art/Shaders/` |
| **Screens** | `ui/<part>/`, with a sheet in `css/` | `UI/<Part>/`, with a sheet in `UI/` |
| **The glue:** what happens when | `app/<part>/` | `App/<Part>/` |
| **What proves the rules** | `tools/golden/<part>.js` and `.json` | `Tests/EditMode/<Part>/`, `Editor/Checks/` |

Every file starts with what it does; the app's files name the web file they follow. The rules of a part only use those of the parts before it, in the order of this page, and no two modules need each other:
`tools/check.py` says so when it isn't true.

**A new feature**, in this order: numbers in `config/`, colours and words in `data/` → the rule in `core/`, with a row or a step in `tools/golden/<part>.js` → `services/` if it needs the network → `app/<part>/` → its
drawing in `ui/` or `render/` → a line here → the app ([UNITY.md](UNITY.md)). **More content** is often only data: look for *To add* below. After either: `python3 tools/check.py`, which names every step
you forgot; the same with `--save` once only the differences you meant are left; then the app's `Tools/sync-web.sh`.

## What still differs

**The app is at build 29, the web at build 31:** film boxes, the shop, *Surer now!*, a species in 3D and its page with tabs, the moonlit nights and the pages with pictograms instead of words aren't in the app yet. Apart from those, what a player can do on the web can be done in the app, with the same rules, the same species in the same places and the same words. What isn't the same:

| | Web | App | Why, or what to do |
|---|---|---|---|
| **Hills** | real relief | flat | not ported (plan) |
| **The typeface** | M PLUS Rounded 1c | the phone's own: Apple's rounded one on an iPhone, the plain one on Android | it needs the font's files in the app (free, open licence): the owner says when |
| **Walks while closed** | can't | not yet | the reason for the app: HealthKit (plan) |
| **Buzzes** at a photo, a visit, a rescue, a roll | on Android; iPhones don't let a browser buzz | none | needs a small native plugin (plan) |
| **Less motion** | follows the phone's setting | always moves | Unity doesn't know the setting; the same plugin can ask |
| **Debug panel** | also hills, public transport and turning with the phone, which the app's map doesn't have | also calls any animal to you, and says which look the next one has | on a computer the web has its console for that |
| **Keys** | also in the menus and while opening a roll | WASD, Q and E, + and −, Escape | a phone has none |
| **Buildings** | flat, see-through | low blocks | on purpose: they give the app's map its depth |
| **Models of their own** | — | five species wear one from an animal pack | only where it shows the right animal in the right colours; see the app's `Docs/ASSETS.md` |
| **The intro** | every time | until the GPS has found you once | an app doesn't ask twice |
| **Two small looks** | water has a lighter edge; on a tablet a species' picture stays while you read | not | when it's worth it |
| **Dates and numbers** | in the phone's language | in English | the rest of both is English too |

## Base

What every other part uses: events, seeded luck (`hash`), distances (`geo`), mixing colours, days and weeks; fetching with a time limit and storage; the pieces screens are made of (`ui/base/pieces.js`, `css/pieces.css`);
one show at a time (`app/base/one-at-a-time.js`), and what you switched on or off. In the app also JavaScript's way of rounding and printing numbers (`Js`), and the base classes `Feature` (App) and `ScreenView` (UI).

- Everything is kept on the device.

## World

*Where you are, and what it's like there now.* Read [world.md](../.claude/rules/world.md).

- Your position from the GPS, smoothed: you glide, you don't jump. Demo mode: tap the map to walk there.
- Season, time of day, climate and weather (Open-Meteo), for where you are; the map, the light and who's out follow them. The tropics have no winter. Snow and ice when it snows or freezes, frost up to 5 °C.
- 60 regions in rings around you: a landscape, a country, a continent. The neighbourhood, village or town you're in.
- What the map's data means: parks, water, woods, town; and **closed ground** (military, prisons, police, government, railways, schools…), where nothing of ours stands.
- What you do too fast to look around (above 3.4 m/s) says so.

**To add a region:** `data/world/regions.js` (its name, a town in it, its outline, its part of the world), and give it species of its own. **To read something else from the map:** `MAP_CLASSES` in `config/world.js`.
**How the world looks** by season, weather, time of day and biome: `data/world/atmosphere.js`.

## Map

*The map around you, and what stands on it.* Read [map.md](../.claude/rules/map.md).

- A tilted, stylised 3D map, coloured by biome, season, climate, time of day and weather, with a sky, haze and light that follow the sun. Rain and snow fall in 3D. At night the moon shines, and in town the streets are lit: you can always tell a path, the water and an animal apart.
- Spin with one finger (it rolls on a little), pinch along one curve from the horizon to bird's-eye; or with one finger: tap, tap again and hold, then slide. A double tap comes one step closer.
- Everything within 2.4 km is a real model, simpler with distance. It grows into view and never flickers. Light beams over places where an animal waits.
- You, with a cap, a camera bag and an arrow; the circle of your reach (100 m), and how sure the GPS is. What's in reach is gold.
- **Something rare has a gold light over it,** long before you know what it is, and the nearest one you look out for a blue one. The wide lights are places where an animal waits.
- What you look out for also has a button under the season's, with how far the nearest is: tap it, and the map turns there.
- 60 pictures a second while something moves, 30 otherwise.

**Where:** MapLibre draws the web's map; the app does it itself: `Tiles/` makes meshes of the tiles, `Rendering/Map/` shows them. What stands on it: `render/map/map-objects.js`, `Rendering/Map/MapObjects`.
**To add a layer to the map:** a row in `MAP_LAYERS` (`config/map.js`), for both apps; its colours in `data/world/atmosphere.js`.

## Wildlife

*Which animals and plants live around you.* Read [world.md](../.claude/rules/world.md) and, for a species, [species.md](../.claude/rules/species.md).

- 739 species where they'd live: by region, biome, season, time of day and weather. The nearer a species' home, the more often you meet it; now and then a rare visitor; winter guests, and who leaves in winter.
- The same ones for everybody, without a server; new ones every half hour. Busier around stops; water birds and fish on the bank; never in water or on closed ground. In a street full of houses they're where there's room.
- Every species in its own colours, five colour skins, a size and build of its own; rarely a shiny one, for you alone.
- Two types for each, in a colour and an icon you know anywhere: what it does for the rest of nature (ten **roles**) and how to photograph it with respect (six **approaches**).
- **How shy each one is,** from bold to very shy: used to people in a town, not in a forest, and the shyest only once you've some experience. The same for everybody.
- An animal out of your reach is a dark shape: you see who it is when you come close, and then it stays known. Your buddy knows its own kind from further away. Plants and mushrooms always show themselves.
- **Every kind of animal has a quirk:** an owl tilts its head, a robin hops, a duck shakes, a hedgehog puffs up. Now and then on the map once you know it, your buddy as you stand still, and in a *moment* on the photo screen.
- **Clearing an area:** visit a nature stop and photograph everything around it, and 3 to 5 animals come out and roam for half an hour. Dots show how far you are.
- **Look out for a species,** three at most, from its page or from a pair: it's lit up on the map, and comes to a wild corner first. One you had never met is off the list as soon as you find it.
- **A wild corner:** 1,000 pollen let flowers open where you stand. For half an hour animals walk in from around, eight in all, the ones you look out for first: if they live there, are about now, and the ground is right. The card says how likely each of them is before you spend anything, and it gets likelier each
  time one stayed away. No food, no calls, one at a time, and photos of who came give no pollen.

**The corner's numbers:** `CORNER` in `config/wildlife.js`; **how many you can look out for:** `LOOKOUT` in `config/collection.js`.
**To add a species:** a line in `data/wildlife/species/<part of the world>.js` and what there is to tell about it in the file with `-info` next to it; the headers of `catalog.js` and `species-info.js` explain every
field. Count `CATALOG_VERSION` on. One that isn't doing well also goes in `data/wildlife/threats.js`. Look at it in `tools/species.html`. **A role or an approach:** `data/wildlife/types.js`. **A skin, how many there are, what's rare:** `config/wildlife.js`.

## Places

*Stops to visit, places to free animals from, and stamps.* Read [world.md](../.claude/rules/world.md).

- Seven kinds of real stops: parks, forests, water, wild places, sanctuaries, drinking water, fully vegan food. From OpenStreetMap, the map's own tiles, and Wikipedia while OpenStreetMap is slow; one place is one place.
- **Film boxes,** the eighth, are our own: beside a path or a street, one in every 250 m where the map has nothing of its own, so there's a stop within a few minutes' walk nearly everywhere. The same ones for everybody, always at the same spot, and they say they're only in this game.
- Tap one: its card opens full screen. Swipe across the disc to visit, or use the quick button. Film, pollen, meals and XP; then it rests for 10 minutes, and fades back. Out of reach: how far it is.
- Real places that harm animals: captive places, factory farms (verified ones only), places to bear witness at. By what they are, never by a company's name.
- Symbolic scenes: about three within 500 m of you, new ones every three hours, always labelled as symbols.
- A stamp for every real place you claim (not for a film box), by neighbourhood, village or town, and one for each of those where you only took photos. Places near you that still need one (tap it, and the map turns there); what's resting.

**To add a kind of place:** a row in `POI_KINDS` (`config/places.js`: its words, colour, pay and model) and the features of the map it is (`MAP_CLASSES.TAGS`, `config/world.js`). **A symbolic scene:** a row there with
`symbolic({…})`, and where it fits in `SCENES.KINDS`. Both need a model (`data/models/shapes/places.js`), an icon and a crayon (`HUE_OF.kind`, `data/screens/theme.js`). **How many film boxes there are, and beside which ways:** `BOXES`, there too (the rule: `core/world/boxes.js`).

## Photo

*The photo game.* Read [photo-game.md](../.claude/rules/photo-game.md).

- The animal's own model in a small world of its biome, season, weather and real sun. The same spot gives the same surroundings in both apps.
- **The whole picture is for your finger:** tap, or draw. Two **wheels** at the bottom do the rest: one walks you round the animal, one brings you closer, and each has a lamp that lights up when that's worth a bonus (the sun behind you, a close-up). Little else is on screen: one bar with who it is, its heart on the line.
- **When to tap:** a ring closes in on a line around the animal, at a steady beat. On the line it's Perfect, close to it Great, in the rest of the band Good, past that nothing. The band is drawn to scale, and what you see when your finger comes down is what counts.
- **Will it be sharp?** The ring's colour says how likely: green, gold, orange, red. A rare or a shy animal starts red, and everything that's good photography makes it greener at once. Then the photo develops, step by step: sharp, or it turns out that the animal moved, and a tip says what would have helped.
- **What helps:** a calm heart (it gets nervous when you come close or move fast) · faster film · the sun behind you · a pose it strikes · a scent · a good circle · and every try: a film that came to nothing makes the next one of that species surer, until you have it.
- **Draw a circle round it** instead of tapping: it's graded against a perfect one, in percents, as you close it. The rounder, the surer, and it's never a miss; an okay one beats a Great tap even when its timing is off, a really bad one is worse than any tap that lands, and closing it as the ring lands makes it surer still.
  A hand shows how, until you've done it once. With a good circle the world behind the animal is out of focus on the photo.
- **Scents:** a plant you photograph leaves some on you. Use one, and the animal smells the place, not you.
- **Bonuses** to discover: **At ease** (it never minded you), a Moment (its quirk), a Close-up, Good light, a Circle, On the beat. One hint at a time. Together they're the **shot list** of every species: all of them, and its film gets finer. Plants, trees and mushrooms are studied: calm, they hold still, nothing to lose, and they give the most pollen.
- **Film** of three speeds, each with a canister of its own colour: 200 pays the most, 800 and 3200 are surer, most of all in the dark. The one in the camera is the button for another; a strip of it closes round the animal as you take the photo.
- A rare one opens with *Rare!* and a few notes, a shiny one with more.
- A card with your photo on that film, how rare it is, its name, a fact (another one each time you meet it) and where it lives, and one thing you're getting further with: the pair it makes (tap it), how much you've met of what lives around you, or its shot list. What it paid stands beside *Keep it*.

**To change how sure a photo is, what a shot needs or pays, a bonus, when a hint comes:** `SNAP` in `config/photo.js`; **how many are shy, and where:** `SHYNESS` in `config/wildlife.js`. **What stands around the animal:** `data/photo/surroundings.js` says which things in which biome,
`render/photo/scenery-kinds.js` and the app's `PhotoSceneryKinds` draw each.

## Care

*Rescued animals, until they can go.* Read [world.md](../.claude/rules/world.md) and [progress.md](../.claude/rules/progress.md).

- Press and hold to free an animal at a captive place, a farm (from 250 m away) or a symbolic scene. The same animal waits there for everybody. One a day at every sanctuary; sometimes one in a cleared area.
- Six of them at a time. With six in your care, a sanctuary takes the next one in, and you get a little XP for it.
- They all heal while you walk (2, 5 or 10 km), and a meal is as good as a km. Meals come from places where animals are helped, from film boxes and from the shop, and are only for who's in care: a wild animal finds its own food. Then wild ones go back to the wild and farm animals to a sanctuary. You see them leave, and it pays XP and pollen. Where animals wait near you: tap a place, and the map turns there.
- Bear witness at slaughterhouses, hunting stands, fish farms and farm sheds.

**The numbers:** `config/care.js`. **Who waits where:** `animals` and `wildlife` of a kind of place (`config/places.js`), and the lists of shapes above them.

## Walking

*Every metre counts, and somebody walks with you.* Read [progress.md](../.claude/rules/progress.md).

- Walking and running count, biking half, faster nothing; only while the game is open.
- A signpost every km with film (every 5th a lost roll). Weekly goals of 5, 25 and 50 km, for film and lost rolls; a calendar without a streak; badges for distance and biomes.
- A buddy from your collection walks beside you. It gets a heart per 1, 2, 3 or 5 km, by how rare it is, twice as fast in its favourite biome. Four bond levels: gifts of film and pollen, a sense for its own kind and for the other half of its pair, calmer animals of its kind, and at last every animal calmer.

**To add a goal, a badge, what a signpost gives, a perk of a buddy:** `config/walking.js`.

## Film

*What pictures look like, and lost rolls.* Read [film-and-collection.md](../.claude/rules/film-and-collection.md).

- Every picture is a frame of film, made on the phone from a few words of data. Five finishes show how rare it is; a Perfect shot gets a better one. Hold it to the light, tilt it, turn it over and read its back.
- **Lost rolls:** found every 5 km, at the weekly goals, with every second level, and at the first captive place you free each day; one to start with. Choose where it was lost, tear the pouch, pull out five frames; each is
  a negative with a clue for a moment, and develops by itself, however fast you go on. Then the light table, where what's new wears a golden flower. You've *seen* these, not *met* them.
- The odds are on screen, counted with the rule itself; closing halfway loses nothing. Sounds made in code.

**To add a place where rolls are lost, or a finish:** `ROLLS.PLACES`, `ROLLS.FINISHES` in `config/film.js`. **Poses, the studio's light, the colours of the backdrop:** `data/film/film.js`.

## Progress

*What you carry, XP, levels, and what's saved.* Read [progress.md](../.claude/rules/progress.md).

- One use for everything: film for photos, scents to put an animal at ease, meals for who's in care, lost rolls to open; pollen buys film and meals, or a wild corner. The bag says what each is for and where it comes from, and has a limit for each: what doesn't fit becomes pollen, and a gift always fits.
- **The shop** in *Items*: 5 films for 200 pollen, 5 of film 800 for 400, a meal for 150, each with one tap. It's also where you find out that you've run out: in the camera, in *Care*, on the flower's card. For pollen only, and never a lost roll. Who finds how much of what: `tools/economy.js`, and [GAME-STATE.md](GAME-STATE.md#2-the-economy).
- XP is a ring round your profile, pollen one round the flower button. Every level gives film, every 2nd a lost roll; faster film from level 3 and 6. Your profile shows what's next.
- What you earn flies to where it's kept, and the ring there fills. It's yours before it flies: tap anything and the show is over.
- An old save is brought up to date; the app also keeps the version before it.

**To add an item:** `ITEMS` in `config/progress.js` (with a `price` it's in the shop; `spare` is the pollen for one that doesn't fit), and where it comes from: `drops` of a place, `LEVEL_GIFTS`, `MARKER_DROPS`. One use, or it's one too many. **To change what's saved:** a step in
`core/progress/old-saves.js` and in the app's `OldSaves`.

## Collection

*Everything you've met and seen, on film.* Read [film-and-collection.md](../.claude/rules/film-and-collection.md).

- Three views: **My film**, in the order you like (newest first: whatever you photographed or found last, also when you knew it already), and **Region** (all that lives where you are or in any other region, and how far you are with it). What you don't know yet is an undeveloped frame: where and when to look, no name. The third is **Pairs**.
- **Pairs:** 82 of two species that belong together (they help each other, one can't do without the other, they share a home, they keep each other in balance, they travel together, or they only look alike). A riddle until you've met both; with one half you know where and when to look for the other, and can look out for it. Put them
  together, and you read why. A pair pays once: 250 to 1,000 XP by its rarest half, a lost roll, and enough pollen for a wild corner. Both frames get finer.
- **Search** by name or by words that mean something, put together with signs, as in Pokémon GO: `birds & rare`, `!common`. It suggests words while you type. **Filters** at a tap; one writes its word in the search field, and one that would
  leave nothing isn't there.
- **A page per species:** your photo, how rare it is and its name, then three tabs. **Facts:** something worth knowing, large (tap it for the next), where and when to find it, its pairs, what it does for nature, its size, food and family, and of one that isn't doing well what's wrong and what helps. **Photos:** your best one of each of six looks, its **shot list** (tap a pictogram for how), how to photograph it, and how you took this one. **You two:** walk with it, and what you did together.
- **In 3D:** a species you photographed yourself, or a farm animal you freed, stands on its page to be turned round with a finger, in the look you chose. Tap it, and it does its quirk.
- Your twelve finest finds on your profile. Your own photos are kept, and made again when one is missing.

**The little stage an animal stands on in 3D, how fast it turns, when it moves:** `data/models/stand.js` (`render/models/turntable.js` draws it, `ui/collection/stand.js` is what your finger does). **To add a pair:** a row in `data/wildlife/pairs.js` (both ids, the bond, a riddle, why), one with its source in [PAIRS.md](PAIRS.md), and look at it in `tools/species.html`. **What one pays:** `PAIRS` in `config/collection.js`.
**To add a word to search for, or a filter:** a row in `FILTERS` (`data/collection/search.js`), and what it asks in `core/collection/search.js`.

## Models

*The shapes everything is made of.* Read [species.md](../.claude/rules/species.md).

- 127 shapes of animals, plants and mushrooms, besides those of places, you, the signpost and the marks: recipes of simple parts that both apps build, painted in the colours of each species.
- Close by with moving parts; further away as copies, drawn together.

**To add a shape:** a recipe in `data/models/shapes/`, an icon with the same name (`art:` in `data/screens/icons.js`), and for an animal its quirk (`data/models/quirks.js`). It's a closed list, one per kind of animal: first try a part with `only: true` on a shape
that's there. Look at it in `tools/models.html`.

## Screens

*The pages, the map's buttons, and one style.* Read [screens.md](../.claude/rules/screens.md) and [UI.md](UI.md), which has every screen's one job.

- Hardly any text on the map: season and weather, what you look out for, profile, bag, the flower button, and one sign only when something is in reach: who it is, and a pictogram of what a tap does. On the pages numbers have pictograms instead of captions.
- **Upright screens,** from the smallest phone (320 wide) to a tablet. On the web a phone on its side is asked to turn; the app doesn't turn along. A computer shows the same pages in the middle.
- Full-screen menus: the bag (Collection, Items, Care, Stamps) and your profile (Me, Buddy, Walks). Swipe from tab to tab, and from species to species. One close button, always at the same place.
- "Now": the season, light and weather, what they mean, who's out, and the credits. Intro, loading card (7 s at most), a clear message when location is off or a part of the game didn't load (it tries again by itself first).
- One message at a time: big moments get a card, small ones a line. Short buzzes at the big ones (web, Android).
- One style: toys of painted wood. What you press is thick, round and goes down; every page has its own colour; one gold for what you can do now.

**To change a colour, a size, a corner:** `data/screens/theme.js`. **What a button or a card is made of:** `css/pieces.css`. **A word:** `data/screens/words.js`. **An icon:** `data/screens/icons.js`. All for both apps; try them in
`tools/style.html`. **To add a page:** a function that returns it, in `ui/<part>/`, and a row in `TABS` (`ui/screens/menus.js`); in the app a `…Page` with `Draw` and a row in `MenuPresenter`.

## Debug

*For testing.* Read [TESTING.md](TESTING.md).

- Be anywhere, any season and weather, a full bag, test objects and photos, a log and a GPS track to copy. The app's also calls any animal; a switch in the scene takes it away.

**To add something to it:** `ui/debug/template.js` and `app/debug/debug-hooks.js`; in the app a line in `App/Debug/DebugPanel`.

## Not built yet

What was thought through is in [IDEAS.md](IDEAS.md): walks with the app closed, lost rolls with a story, stories of your patients and your buddy, seasonal expeditions, camera gear, giving a print to a friend and swapping, a garden or a home. Besides:

- comparing your collection of a region with somebody else's ([PROJECT.md](PROJECT.md#7-the-plan));
- native or brought here, sounds, tracks and signs; watching without taking a photo; an exhibition of your favourites;
- lost rolls from smaller regions (Madagascar, the Galápagos);
- regions of their own for northern China (one with the warm south now, so Beijing has tropical butterflies) and for Antarctica (it counts as the continent it lies under): `data/world/regions.js`.

In which order, and why: [PROJECT.md](PROJECT.md#7-the-plan).

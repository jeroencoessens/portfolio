# GeoSpotter: why it is the way it is

*The reasons behind what still stands, by subject, for whoever is about to change it: what was decided, why, and what was looked at and turned down.*

*How the game is now: the [rule files](../AGENTS.md#before-you-change), [FEATURES.md](FEATURES.md) and the numbers in `js/config/`. They win when this page says something else. What isn't built: [IDEAS.md](IDEAS.md). What changed when: [HISTORY.md](HISTORY.md).*

**(owner)** = the owner decided it: ask before you change it. *(unverified)* = it couldn't be confirmed. Terms, limits and prices were read on the providers' own pages in the month that's named: look again before you build on one.

[1. Map data](#1-map-data) · [2. Engine](#2-engine) · [3. The map](#3-the-map) · [4. The seeded world](#4-the-seeded-world) · [5. Species](#5-species) · [6. Places, open land, rescue](#6-places) · [7. Care](#7-care) · [8. The photo game](#8-the-photo-game) · [9. Film, lost rolls](#9-film) · [10. The collection, pairs, a wild corner](#10-the-collection) · [11. What you carry](#11-what-you-carry) · [12. Walking](#12-walking) · [13. Screens](#13-screens) · [14. Learning](#14-learning) · [15. Structure, tests](#15-structure) · [16. Two apps](#16-two-apps)

## 1. Map data

No service needs a key or an account, and there's no server of our own. The traps of each are in [world.md](../.claude/rules/world.md), and what changes when money is involved in [PROJECT.md](PROJECT.md).

- **The map is [OpenFreeMap](https://openfreemap.org) in our own style.** No key, no limits, commercial use allowed, but without any guarantee (Nov 2026). The same tiles say what the land is, which ground is closed, which places there are and what an area is called, so everything depends on it. Spare: host an extract ourselves (Protomaps PMTiles on GitHub Pages: it answers range requests; 1 GB a site, about 100 GB a month). Turned down: MapTiler (5,000 sessions a month) and Stadia (200,000 credits a month), free for non-commercial use only; `tile.openstreetmap.org`, which only has pictures and forbids loading ahead around a player.
- **Places come from OpenStreetMap, through Overpass.** Its tags are the best there are for this kind of game, though some areas are mapped better than others. Guideline: 10,000 requests and 1 GB a day, two at a time per address (Nov 2026). The licence (ODbL) asks for a credit. A game that shows the data is a *produced work*, so it needn't be shared under the same licence *(our reading; there's no ruling about games)*.
- **Which servers:** `overpass-api.de` stays out, because its policy discourages apps that only use OpenStreetMap's data. The two we ask, private.coffee and VK Maps, welcome any project (OSM wiki, Dec 2026).
- **Overpass only adds, it never decides.** Public servers are slow (on one test day a simple question took 27 to 38 seconds) and often down, and two phones get different answers. So what lives somewhere, what's closed and where it's busy comes from the map's tiles. Places have two spares: the tiles' own list (at once, with fewer details) and Wikipedia. Film boxes ([6](#6-places)) need none of them.
- **Wikipedia only while Overpass is slow.** No key, 0.3 to 0.8 seconds, 200 requests a minute for a browser (Nov 2026), but it only has what's notable. We use titles and positions; its texts are CC BY-SA.
- **Places are kept by cells of a fixed grid,** so a street you know costs no request. At most 1 km around you: larger questions time out.
- **Hills from [Mapterhorn](https://mapterhorn.com):** free, no key, no limit for now, commercial use allowed (Nov 2026).
- **Weather from [Open-Meteo](https://open-meteo.com):** no key, 10,000 calls a day, data CC BY 4.0, but **free for non-commercial use only** (Nov 2026). It never gets your exact position.
- **Credits are on the first screen and in the card with where and when, not on the map** (owner). OpenStreetMap's guideline allows that as long as they're easy to find; only in the debug panel wouldn't do.
- **Tags nobody uses are no source:** `shop=fur` and `amenity=circus` have fewer than ten uses in the world, and there's no common tag for a sanctuary (taginfo, Nov 2026).

**Looked at and not used** (Nov 2026):

| Source | Why not, and when it would help |
|---|---|
| Google Places | its terms forbid another map than Google's, and only ids may be kept. After 5,000 searches a month $32 per 1,000 |
| Mapbox Search · HERE, TomTom, Esri, Radar | wants its own map · mostly businesses, $1.50 to $32 per 1,000 after a small free part (Radar has none) |
| Foursquare | mostly businesses, its key must stay secret (so a server), $15 per 1,000, its name on every screen. How many calls are free: *(unverified)* |
| [Geoapify](https://www.geoapify.com/pricing/) | **the best paid spare for Overpass:** OpenStreetMap's data, a key that can be tied to our address, commercial use allowed, 3,000 credits a day free, $59 a month for 10,000 a day, "Powered by Geoapify" on screen |
| [LocationIQ](https://locationiq.com/pricing) | OpenStreetMap's data too, but in beta, 50 places at a time, 5,000 a day free, and a key you can only tie to an address from $45 a month |
| OpenTripMap · Wikidata | non-commercial, and looks unmaintained · searching around a point ends in June 2027 |
| [Overture Maps](https://docs.overturemaps.org/examples/overture-tiles/) | files you read in pieces, no key, no limits: **the way to grow without a server.** Its places are mostly businesses; its base layer has fountains, ponds, dog parks and animal keeping (0.7 MB per city tile). The address changes every month. ODbL (base), CDLA-Permissive 2.0 (places) |
| Open data of a city | Paris, New York and Antwerp list their fountains, parks and trees. One city at a time; Paris is ODbL, the others *(unverified)* |
| Protected Planet · ESA WorldCover | a token, not to be passed on, non-commercial, and OpenStreetMap has the parks · land cover per 10 m, free (CC BY 4.0), not needed so far |

**Public transport** is only in the debug panel: the tiles have tracks and stations, no line numbers, colours or times. OpenStreetMap's routes have colours, but Overpass took some 40 seconds for central Antwerp. The companies' own feeds (GTFS) have everything: [Transitous](https://transitous.org/api/) gives them without a key to open-source, non-commercial apps (ask first above some 720 route questions a day), the [Mobility Database](https://mobilitydatabase.org) has the files, for which you need a build step (Nov 2026).

## 2. Engine

- **MapLibre GL JS, with three.js in the same WebGL context.** It tilts, it takes 3D models at a real place, its style is ours, and it needs no key (BSD). Turned down (Nov 2026): Mapbox GL JS (its own licence, a token, 50,000 loads a month free), deck.gl (can do it, but heavy for what we need), Leaflet (doesn't tilt), three.js alone (you'd rebuild tiles, detail and styling), Threebox (unmaintained since 2022, and MapLibre 6 took out what it needs).
- **A web version first, a native app in Unity next to it.** The web is the quickest place to find out what's fun: save, refresh, send a link. What only an app can do: [UNITY.md](UNITY.md#2-what-only-native-can-do). Turned down: Unity in the browser (some 10 MB before you see anything *(a figure from the community)*, against 0.7 MB now, and no compass without a bridge of our own); Godot (no location built in, and no C# on the web).
- **Map kits for Unity** (Nov 2026): Mapbox's runs on iOS and Android only, Cesium's web version needs headers that GitHub Pages can't send, Niantic's Lightship Maps closed in Oct 2025. The app draws the same tiles as the web, by itself.
- **No build step, so no TypeScript, bundler or framework.** They bring packages to keep up with, and the guards that matter fit in `tools/check.py`.
- **No server, no accounts.** A key in a web page is public. Swapping, shared goals and saves in the cloud need them ([PROJECT.md](PROJECT.md#8-decisions-for-the-owner)).
- **No AI while you play** (owner). Recognising a plant from a real photo was looked at: the key needs a server, every photo costs money, wrong answers need a way back, people get into the pictures, and it would still have to end at one of our own species. What's there follows from lists, the surroundings and the seed. AI may draft the lists; a person checks them.
- **Models are data, not files:** made once for both apps, and nothing to download.

## 3. The map

The traps are in [map.md](../.claude/rules/map.md).

**Camera**

- **You glide over a prediction, not from fix to fix.** GPS gives one position a second. In a simulated walk of 1.40 m/s with 5 m of noise your speed on screen went from 1.97 ± 3.40 to 1.60 ± 0.80. Turned down: a dead zone while you stand still (no gain that could be measured), a stiffer filter (you slide on for 5 to 7 m when you stop).
- **Zooming and tilting are one movement, and it tilts early. The ground follows your finger, and the compass turns you, not the camera** (all owner). It goes further out than Pokémon GO's camera, so you can plan a walk.
- **One-finger zoom: down is closer,** as in [Google Maps](https://developers.google.com/maps/documentation/android-sdk/controls) and [MapLibre](https://raw.githubusercontent.com/maplibre/maplibre-gl-js/main/src/ui/handler/tap_drag_zoom.ts). Apple's maps do the opposite. A level takes 96 px (MapLibre: 128), so the whole way fits under a thumb. A tap on a thing never waits for a second one: that makes a game feel slow.

**What's drawn**

- **Everything within 2.4 km is a real model, never a pin or a dot** (owner). A pin says nothing, and with a third of its segments an animal can still be recognised. All copies of a kind are one draw call and the graphics chip moves them: some 2,000 things take 110 to 150 draw calls, where 110 separate models and some 310 dots took 852. Not measured on a phone yet.
- **Beyond your reach an animal is a dark shape** (owner): who it is, you find out by walking there. It's its own shape, because guessing is looking; one shape for all would hide more and teach nothing. The same distance as your reach, so there's one to learn. Once recognised it stays so: going dark again looks like a fault.
- **A thing grows with distance or with zooming out, whichever is more.** With both, far things were larger than near ones.
- **Lights are shared:** one beam per 90 m (the thirty enclosures of London Zoo were a wall of light), one gold light per 400 m (38 in London became 15). The gold one says *that* something is rare, not what, so the surprise stays.
- **White ground follows the weather, not the season** (owner): snow on a mild day in December felt wrong outside.
- **At night the map is seen in blue light, not mixed with ink.** The owner found it dull and hard to read. Mixed with something dark, grass, water and streets all became the same grey; in moonlight grass stays green and water blue. In town the lamps are on: warm streets are what you find your way by, and it looks like somewhere you'd want to be.
- **Things are told apart by how light they are.** In the sun, on a dimmed screen or for who sees colours differently, hue is the first thing to go. So a check measures it for every season, light and weather: by eye you only see the one you're in.
- **30 pictures a second when nothing moves,** for battery and heat.

**Loading**

- **In pieces, nearest first; what comes grows, what goes shrinks** (owner: not often, not harsh). Even one animal that simply appears looks like a mistake.
- **A loading card** (owner's idea), because the wait is for downloads: the animals take milliseconds. At most 7 seconds, so a slow connection never locks anybody out.
- **No web worker for the tiles.** It would copy the ground to and fro, and short pauses already took the long frames away. It's the next step if a phone stutters.

## 4. The seeded world

The rules and the salts are in [world.md](../.claude/rules/world.md).

- **A seed decides what's where, not a server:** the same animals for everyone, at no cost. Whoever changes the seed, the catalogue or the map changes the world, as with Pokémon GO's spawns when OpenStreetMap changes.
- **The land is read from the map's tiles, in the browser.** A grid of the whole world made beforehand is the way to grow, but it needs a build step.
- **Weather only adds animals,** so a phone without it still sees the same base.
- **An animal looks for room at four spots of its cell.** In a city centre most spots are in a building, and with one spot a cell 13 to 43 % of the places there had nothing in reach. More animals per cell would have filled the parks instead.
- **Busy near stops, and in towns too** (owner: as in Pokémon GO).
- **An area is cleared within 50 m of a stop:** about four animals, so it takes minutes in the largest park, and we needn't know where a park ends.
- **Five colours for every species, for everyone; a shiny for you alone.** More to collect without more art, and two friends see the same fox. A shiny follows from your own seed, so nobody can predict it or pass on a spot where one is.
- **Every animal has a size:** the average of three rolls, so most are ordinary and a giant (1 in 45) is worth telling. Size and colours pay nothing.
- **Shy, instead of a level.** A level is about fighting. In towns birds let people come much closer than the same species in the country (75 studies, 212 species: [Nature Communications](https://www.nature.com/articles/ncomms9877.pdf)), so towns have the bold ones. The shyest wait for your own level 7: it gets harder as you get better.
- **At night one species is almost half of what you meet, and no rule solves that.** Counted over the world and the year (Dec 2026): by day the commonest is 16 % of what you meet, out of 19 species; at dusk 30 % of 9; at night 42 to 47 % of 6. Letting nearness count for less only brought that to 35 %, and the share of your own country fell from 76 to 61 %. The night needs more animals.

## 5. Species

How to add one: [species.md](../.claude/rules/species.md).

**Where they live**

- **Rings around you instead of a list per country** (owner: really local, about 100 species to find, enough overlap to compare). Nature works like that: Lapland has reindeer, and robins too. Lists per country would be long, mostly alike, and wrong at every border. With the present weights 58 % of what you meet in Lapland is Lapland's own, 16 % Nordic and 23 % European.
- **Outlines drawn by hand:** 60 rough shapes in 23 KB. A real map of ecoregions is hundreds of times larger, has a licence of its own and is finer than 739 species need.
- **A region on a border belongs to one part of the world first.** Otherwise a lost roll from Southeast Asia has red squirrels on it, because they live in China too.
- **Not live from [iNaturalist](https://api.inaturalist.org/v1/docs/) or [GBIF](https://techdocs.gbif.org).** Two phones would see two worlds, nobody could check it, and it hangs on their limits (iNaturalist: 60 requests a minute and 10,000 a day, often CC BY-NC; GBIF: fair use, a licence per dataset; both without a key, Nov 2026). They're good for checking our lists.
- **Rare visitors on 1 % of the spots:** rare enough to call somebody over.
- **Islands, winter guests, who's away in winter:** without a mark for each, Iceland would have Europe's frogs and snakes, and cranes would stand in Siberia at 30 below.
- **Plants get four picks in ten.** They're there day and night, so a winter night in Tokyo was 79 % plants.
- **Far islands, poles and deserts have fewer than 100 species, and that's right** (22 of 220 cities counted; the median is 125). Filling them with what doesn't live there would be wrong.

**How many**

- **Who checks them is the limit, not the phone.** A species costs a quarter of a kilobyte and a shape a third, because its picture is drawn on the phone: ready-made ones of 200 px, of one look of the six, would be 7 MB instead of 0.23. Only the 60 to 90 species around you are built. Working out what can come up takes 0.5 ms, and with 4,700 species 1.7.
- **No list is ever complete.** 2.17 million species are described, among them 6,800 mammals (we have 162), 11,200 birds (266) and a million insects (51) ([IUCN's count of 2025](https://ourworldindata.org/grapher/number-of-described-species?tab=table)). [How many there are](https://ourworldindata.org/how-many-species-are-there) nobody knows; the usual [estimate](https://journals.plos.org/plosbiology/article/info:doi/10.1371/journal.pbio.1001127) is 8.7 million, give or take 1.3. So the question is which ones a walker can see and would know again.
- **Facts are written beforehand, never looked up while you play:** no network in the woods, no licences, nothing that nobody read.

**Shapes and colours**

- **A shape per kind of animal, not per species,** from a closed list we made. A jackal is a small wolf, a mink a dark otter: most new species only need colours.
- **Each species has its real colours, next to one accent for icons and rings.** With one colour every songbird was the same bird, and a swan's white can't be read on paper.
- **A skin or a shiny changes the main colour only,** so you still recognise it: a blue badger keeps its stripes.
- **They're about as big as each other on the map.** In real sizes you'd never see a hedgehog.

**Two types**

- **What it does for the rest of nature, and how to photograph it with respect** (owner: something like Pokémon's types that also teaches photography). Nothing is strong or weak against something else: those types are for fighting, and here the question is who needs whom.
- **The second one changes how it plays** (a wary animal gets nervous sooner): a label that does nothing isn't learned. It's also what a photographer asks first: how close may I come?
- **Farm animals are *Free*.** Every other word would say what they're for.

## 6. Places

- **Only nature and animals** (owner): no businesses, brands, buildings or monuments. **Fully vegan places are the one exception** (owner), with their names: it does them good. `diet:vegan=yes` only means there's something vegan on the menu, which let in coffee chains, and an organic shop can sell meat.
- **Film boxes are our own** (owner: a stop near everyone). What the map names is thin outside a city centre: with the tiles alone the nearest stop was 250 to 530 m away in a village, and in the fields there was none.
  - A faster database of places wouldn't help there, because there's nothing to find; and each of them wants a key, an account or a build step ([1](#1-map-data)). The tiles we load anyway know every path and street, so our own stops stand beside those: at once, for nothing, the same for everyone.
  - One per 250 m is a few minutes' walk. Within 120 m of a place on the map there is none, and it gives less than a park (no pollen, no fast film, no stamp): a park stays the better reason to walk.
  - It says it's only in this game, because nothing is there. It isn't a letter box, a shop or anything else that could be somebody's.
- **Kinds of harm without a real place are symbolic scenes** (owner). Real shops (butchers, fast food, fur, pets) were turned down: pointing at one is a legal and a moral risk. A scene works everywhere, is the same for everyone and needs no data. It's honest as long as it says that it's a symbol, and looks like a prop, not like the house next to it.
- **About three scenes within 500 m, and new ones every three hours** (owner: places to free animals from were too rare).
- **Factory farms: only the verified ones of the owner's Animal Farming Atlas** (owner). 18,294, known from official registers, permits, farm-transparency lists or a look at the satellite picture. What the Atlas's own model guessed stays out: pointing at an innocent farmer would be wrong. They're in a few countries only, so they're an extra.
- **Nothing in water or where you can't go** (owner). The tiles say where that is: at once, and the same for everyone.
  - What's only a point on the map gets a circle, wide enough for the building and its yard. Wider ones would empty a city centre.
  - Tram lines aren't closed: they run where everybody walks.
  - Vegan places, farms, captive places and sanctuaries always show: a café next to an embassy is open to all, and a farm or a zoo is freed from outside.
  - A place in water moves to a bank with 50 m of land behind it, if there is one: otherwise the Serpentine's stop stands on an islet.
- **Reach is 100 m** (owner), much more than in Pokémon GO. Is there enough left to walk for? That's still open ([GAME-STATE.md](GAME-STATE.md)).
- **You visit a stop by hand, with one short swipe** (owner: no challenge there).
- **Where an animal waits there's a light you see from afar, and each sanctuary has one animal a day.** Rare is fine if it's easy to find, and a fixed rule is clearer than a hidden chance.
- **Stamps, for real places and for neighbourhoods and towns** (owner): places to collect, like animals.

## 7. Care

- **Free it, let it get better, let it go:** our answer to the eggs of other games. You help an animal instead of hatching a prize.
- **Six places, and everybody in them gets better as you walk.** There were three, with foster places as a gift of levels: those piled up unused. When it's full a sanctuary takes the next one, so a rescue is never refused and never for nothing.
- **A meal is as good as 1 km, and comes from places where animals are helped,** so one is worth something when you find it. Who has none near them finds one in a film box now and then, or buys it. Meals are for patients, never for wild animals: nobody should feed those for a photo.
- **Farm animals go to a sanctuary:** a hen can't live in a forest. They never turn up in the wild.
- **The first captive place of a day gives a lost roll:** film instead of cages, that's how you see animals from the other side of the world. Once a day, because a zoo has dozens of enclosures on the map.

## 8. The photo game

The rules: [photo-game.md](../.claude/rules/photo-game.md).

**The shot**

- **One ring, two questions** (owner: rarer and stronger should be redder). When you tap decides the shot, its colour says how likely the photo is sharp. In Pokémon GO it's the same: the size of the ring is about your throw, its colour about the Pokémon. The sum is theirs too: each thing always helps, most where it's hardest, and nothing makes it certain ([GamePress](https://pogo.gamepress.gg/node/14516), [Pokémon GO Hub](https://pokemongohub.net/post/guide/go-hub-guide-to-mastering-the-art-of-catching-pokemon/), read as summaries, Dec 2026).
- **Sharp or blurred, not caught or lost.** Rare and shy animals don't hold still: that's what a photographer worries about. *It moved!* happens to everybody and says what would have helped. A word like *startled* says you scared it.
- **Every film that came to nothing makes the next one surer** (owner), for that species, until you have it. With luck alone somebody misses a rare animal eight times in a row, and film is what they walked for. Five plain taps at a rare, curious one on film 200: 98 of 100 people have it, and 78 without this rule. It also holds when you come back another day, so it's never better to give up.
  Turned down: your film back after a miss (then a shot costs nothing, and a good one is worth nothing), and a certain photo after so many tries (then you count instead of looking).
- **The ring closes in at one pace and lands on the line** (owner). One that breathes is slowest just where you have to act, and a line halfway makes you guess.
- **What you see is what counts:** a tap is judged when your finger touches the screen, not when it lifts, some 100 ms later.
- **Or you draw a circle, as good as it's round and never a miss** (owner). It's what a curveball is for a throw: harder, surer, your own choice. Who can't time can draw. A bad one is worse than any tap that lands, an okay one better than a Great tap, even off the beat (owner). Turned down: a lens ring on the screen to turn by hand, one more thing to look at all the time for something you do now and then.

  Of a hundred first tries at a rare, curious animal on film 200, so many are sharp (counted with the rule; how round people really draw, nobody has measured):

  | | Good, or a scribble | Great, or okay (80 %) | Perfect, or good (90 %) | Excellent (96 %) |
  |---|---|---|---|---|
  | A tap | 28 | 39 | 51 | |
  | A circle | 15 | 43 | 54 | 62 |
  | A circle, closed on the beat | 20 | 53 | 65 | 73 |

- **The picture is for tapping and drawing, nothing else** (owner). With walking round and zooming on it too, one finger could mean three things and the game had to guess. Those have a wheel each: not a slider, because that has an end and a walk round an animal hasn't.
- **A shy animal pays up to 1.8 times as much.** With 2 times, on top of all the bonuses, a photo paid too much.

**Respect**

- **The best photo is the one the animal didn't mind,** so *At ease* pays the most. Walking round fast makes it nervous, or turning wildly to find the sun would be the best thing to do.
- **Nothing feeds, baits, calls or flashes.** Feeding a wild animal for a photo is what a photographer shouldn't do. Nature photographers agree on it: no bait, no playback of calls ([Audubon](https://www.audubon.org/get-outside/audubons-guide-ethical-bird-photography), [National Wildlife Federation](https://nwf.org/Magazines/National-Wildlife/2016/JuneJuly/PhotoZone/Photography-Ethics), [Expert Photography](https://expertphotography.com/wildlife-photography-ethics)).
- **A scent instead** (owner: rather smells, no feeding). It changes you, not the animal, and gives plants a use. **That it helps to hide your smell is a game idea:** no source was found, so never tell it as a fact. What is known: blue tits on Corsica line their nests with lavender, mint and yarrow ([University of Bergen](https://www.uib.no/en/node/59056), [the study](https://bio.uib.no/te/papers/Mennerat_2008_Blue_tits_respond.pdf)).
- **The animal stays where it is** (owner). One that turns along with the camera or sprints out of the picture doesn't look wild.
- **Plants are studied, not stalked** (owner): they don't flee, and that's what you should feel. There's less to do, so they pay in something else (owner): two and a half times the pollen, which is what a plant has, and pollen buys film. A field without an animal is a good place to fill up.

**The camera**

- **Three films, each best at something.** When faster was simply better there was nothing to choose. Now 200 pays more, and 800 and 3200 are surer and see in the dark.
- **The world behind a good circle is really out of focus:** a blur filter leaves hard edges where land meets sky, and Safari's canvas has none.
- **Reasons to photograph a robin again, without a new currency:** its shot list (the bonuses), and a little movement of its own for each kind, because cute is in how something moves. After twenty photos you see a pattern in the camera's settings too.

## 9. Film

How it works: [film-and-collection.md](../.claude/rules/film-and-collection.md). The research is from Dec 2026; its sources are at the end of this chapter.

**Why there are rolls**

- **A lost roll of film is our pack of cards, and a frame our card** (owner). The game is about photos, and a roll of film really is in a foil pouch you tear open. And it fills a hole: seven in ten species never live near a player in Europe.
- **Seen isn't met.** The collection is a diary of what *you* met, and a roll mustn't take that away. So a species from a roll pays no XP, can't be a buddy and is no half of a pair.
- **You earn them, they're never for sale, and they never expire** (owner). The law draws its line at paying: Belgium bans paid random boxes, Apple wants the odds shown (App Review 3.1.1), an EU law on fair digital design is coming, and the PEGI age rating counts streaks and daily quests since 2026.

**Opening one**

- **You choose where it was lost, and see the odds:** a real choice. In Pokémon TCG Pocket you pick one of some twenty packs that look the same, and its makers won't say whether it matters.
- **Five different species, something new as long as there is, the best one last.** The same card twice in a pack is what people hold against real ones.
- **Your own part of the world isn't there:** what lives around you, you photograph yourself.
- **Nothing hints at how rare a frame is before you see it.** Overwatch took such a light out, because it killed the suspense. Curiosity predicts best how much people enjoy opening something.
- **It never waits for you, and you never for it** (owner). Holding a negative to study it made every frame take twice as long, and slowness is what players say against TCG Pocket.
- **What's new wears a golden flower** (owner: a red ring looked amateurish). Gold means look here everywhere. Turned down: a glow (harsh), a ribbon (a shop), a coloured edge (how rare it is, the film says).
- **Some effects, not many:** medium ones work better than none and than extreme ones *(seen in a search result only)*.

**What a frame looks like**

- **How rare it is (to meet in the game, not in the world) is the kind of film it's on,** each from the history of photography: something to learn instead of a gold border. Autochromes (1907) were made with dyed potato starch, the first photos (1839) were silver mirrors, and in 1891 light itself made the colours, without dye.
- **The shine lies between the sky and the animal, and moves only when you tilt it.** That comes from LIFE TCG, printed cards of real animals, where only the background shines.
- **Every fact on it needs a person's check:** the collectors of LIFE TCG are hard on sloppy ones.
- **A frame is drawn from a few words of data:** the same everywhere, nothing to download, and it could travel in a link. On pages it's a flat picture: a hundred live ones are five hundred textures.

**What we stay away from**

- Names, logos, layouts, pictures and texts of card games. The site of LIFE TCG forbids automated tools, so don't scrape it.
- `pokemon-cards-css`, the well-known shine for web pages, is GPL-3.0: learn from it, don't paste it.
- A white photo border with a thick bottom is a registered mark, and there was a court case about it *(seen in a search result; the outcome wasn't checked)*. All four sides of ours are the same. Also not the yellow and green of real film brands.
- Numbers we can't source (speed, population), and claims about charity.

*Sources.* Opening packs: wargamer.com/pokemon-tcg-pocket/booster-pack-carousel-gamification · kotaku.com (1851696835: the choice; 1793446800: Overwatch) · androidauthority.com (3495367) · spiral.imperial.ac.uk (253c32f5: curiosity) · doi.org/10.1016/j.entcom.2020.100359 (effects). Law and marks: cms.law (Belgium) · developer.apple.com/app-store/review/guidelines · chambers.com (Digital Fairness Act) · osborneclarke.com (PEGI) · petapixel.com/2025/08/26. Film: blog.scienceandmediamuseum.org.uk · gvsu.edu/artmuseum · digitalcameraworld.com (Lippmann plates). Cards: lifetcg.com · emmydalas.com/portfolio/life-trading-card-game (the shine) · elitefourum.com/t/life-tcg/43441 (its collectors).

## 10. The collection

**The collection**

- **It shows film, not photos.** In a small picture a robin in a park is an orange dot; a portrait isn't.
- **One photo per look** (owner: no duplicates). Size isn't a look: no two animals would be the same.
- **Newest first goes by your last photo,** also of a species you had (owner).
- **What you don't know has no name:** the hint makes you look, the name is the reward.
- **A species' page has three tabs** (owner: the facts up, the rest away): what's wonderful about it, what there's left to get of it, and what you two did. As ten things to unfold under each other, nobody would find the good ones.
- **In 3D only who you photographed outside** (owner), and the farm animals you freed, which are nowhere to photograph. It's what you get for going there: a lost roll shows you an animal, it doesn't bring it to you. It takes the place of the photo at a tap, so a page still has one picture, and it wears the look you chose: one you don't have is a dark shape, to wish for.
- **Search as in Pokémon GO** (owner), with [its signs](https://scopelyexplore.helpshift.com/hc/faq/1126-searching-filtering-your-pokemon-inventory/). The buttons write their word in the field: one state instead of two, and you learn the words. A view for every question would never end, so what's out now is a filter. Saved searches: first see whether people search.
- **Pictures are in IndexedDB, and can be taken again from the save:** localStorage holds 5 MB, a look takes about 50 KB, and a browser may throw IndexedDB away.

**Pairs** (the sources of each: [PAIRS.md](PAIRS.md))

- **Only what you met counts, also long ago.** A roll shows you an animal, a walk makes you meet it.
- **The other half is a riddle, not a name:** with the name it's a shopping list.
- **You put them together yourself:** it's the moment the search was for. Done by itself it would be one more message. Why they belong together comes then, because you asked for it by looking.
- **It pays well** (owner), with exactly the pollen of one wild corner, to look for the next.
- **Six bonds, not friends:** a lynx and a deer aren't friends.
- **82 pairs, each true in several sources.** Three were dropped because the story wasn't. New ones are needed most outside Europe: [how many where](CONTENT.md#what-lives-where).

**Looking out for a species** (owner)

- **Three at a time:** you should know them by heart, and their buttons lie over the map. The oldest makes room, because a list you have to tidy up is work.

**A wild corner** (owner: a lure, in a more thought-out way)

- **A good place grows, nothing is lured.** Flowers open and animals come, or don't, as in a corner of a park nobody mows. Turned down: food, a scent, a call (that is luring), and a lure on a stop for everyone (needs a server).
- **You choose where and when** (owner). Flowers that open by themselves do so wherever you happen to be.
- **1,000 pollen is some ten photos,** and other things bring it too: about seven corners a week for who plays most days, or fewer and more film. Often enough to plan with, seldom enough to choose the place.
- **Eight guests, one every three minutes:** a reason to stay. All at once you'd photograph them and leave.
- **A rare one isn't certain, but likelier each time.** With certainty rare isn't rare; with luck alone somebody loses five times in a row. Now the fifth is sure at the latest.
- **Only who could be there,** and the card says what's wrong before you pay: you learn where it lives by choosing a better spot.
- **Photos of guests pay no pollen:** eight would pay for the next corner, and you'd never have to walk.

## 11. What you carry

What each thing is for: [progress.md](../.claude/rules/progress.md).

- **One use for each thing, and pollen buys the others** (owner). Berries and seeds went: nobody understood them.
- **Pollen is the money, not something new** (the owner left that open). A coin of its own for plants would be one more number to explain, and one more thing to run out of. Pollen you have most of where flowers are and stops aren't, so that's where it helps.
- **A small shop: three things, one tap each.** It's in *Items*, and in the place where you find out you're out of something. A new film costs four times what a spare one gives back, so going round in circles gains nothing. Film 3200 and scents are to be found, not bought: a wild place and a good photo of a plant should stay worth it.
- **What doesn't fit becomes pollen.** In a town more than a third of the film you find is too much. Lost, it made a visit feel like nothing.
- **Nobody runs out of film, and nothing you find is worthless.** That's what the numbers are set for, counted for six kinds of players with `tools/economy.js` ([what it says](GAME-STATE.md#2-the-economy)). That's why
  - signposts give film: who lives in the countryside, with few stops, ran out of it;
  - a meal counts for 1 km, and doesn't come from every stop;
  - your buddy's last level calms every animal, not only its own kind;
  - a gift (a level, a weekly goal, a pair) always fits, also in a full bag.
- **Rolls aren't for sale, not for pollen either** (owner). When they were, more than half came from pollen, and a higher price would only have been a longer wait for the same button.
- **Paid and saved first, shown after, and a tap ends the show** (owner). It held the map up for three seconds after a photo.

## 12. Walking

- **Only with the game open:** a browser can't count while it's closed. What the app could do is in [IDEAS.md](IDEAS.md#1-walks-while-the-app-is-closed-l-app-only), with the research.
- **Walking and running count in full, biking half, faster nothing** (owner). Adults walk 1.2 to 1.4 m/s, and start to run at about 2.0. **The web only knows your speed:** a bike in a city goes 14 to 20 km/h and most runners 8 to 14, so the line is at 4.2 m/s (15 km/h). A slow bike counts in full, a fast runner half. An app can ask the phone what it was.
- **No photos above 3.4 m/s** (12 km/h): it's a game for walkers, not for drivers.
- **No streaks, and a rest day costs nothing** (owner).
- **Weeks start on Monday** (owner).
- **A buddy is an animal: no plant, fungus or fish** (owner). It never leaves, starves or sulks. Its hearts cost 1 to 5 km (in Pokémon GO 1 to 20), and half in its favourite biome, which sends you to woods, water and meadows.

## 13. Screens

[UI.md](UI.md) has the style and the job of every screen, [screens.md](../.claude/rules/screens.md) the traps.

- **Toys: what you press is thick and round, the rest lies flat** (owner: playful, rounded, one style everywhere). The game's world is one of small toys, and a style that fits in one sentence can be followed by whoever makes the next screen. Turned down: flat trail signs in black and white (owner: stiff); a field guide with serif letters (every generated page looks like it, and thin letters are hard to read outside); a darkroom everywhere (gloomy, and hard to read in the sun).
- **Calm colours from a walk, on cream** (owner). Bright crayons of the same lightness all want to be looked at first, and white next to soft colours is the harshest thing there is. The tones are mixed in [Oklab](https://bottosson.github.io/posts/oklab/), each crayon at its own best lightness: with one for all, yellow turned to mustard and red to salmon.
- **One typeface, [M PLUS Rounded 1c](https://fonts.google.com/specimen/M+PLUS+Rounded+1c)** (SIL Open Font License, 42 KB for two weights): playful without being a comic, with a really heavy weight and round ends like the pictograms. Compared on real screens with Grandstander, Sour Gummy, Baloo 2 and Zen Maru Gothic.
- **Film keeps its own letters and stays dark** (owner): it's an object in the game, not a screen.
- **The sign on the map is about the nearest thing you can do something with.** With animals first, you couldn't visit a stop next to one. **It says who that is, not what you can do:** the name is what you're curious about, and a camera on a gold button says *photograph* as well as the word did.
- **Pictograms on what's always there, words on what you decide** (owner), as in [Field of Tiles](../../field-of-tiles/), the owner's other game: a caption tells you something once, and is in the way every time after that. Turned down: pictograms only. *Feed* and *Free* cost or end something, so they say so.
- **A budget of words per page:** every line was good by itself, and together they were noise.
- **You swipe from species to species** (owner), and choose a look by tapping its frame. Two kinds of swipes on one picture would each be right half of the time.
- **Upright only** (owner): every screen had a second layout, so everything new had to be looked at twice. A web page can't lock an iPhone ([caniuse](https://caniuse.com/mdn-manifests_webapp_orientation), [firt.dev](https://firt.dev/notes/pwa-ios/), Dec 2026), so a card asks you to turn it.
- **Sounds are made in code, with one switch:** nothing to download, nothing to license.

## 14. Learning

- **One good fact, large, right after the name** (owner): you've just met an animal, so that's when you want to know something about it. One at a time, another one at the next meeting. **It's told, never taught** (owner: being lectured is condescending): no quiz, no pay, no pop-up, and the rest is under a tab. [UI.md](UI.md#what-comes-first) has the rules. What research says (read as summaries, Dec 2026):
  - Knowing more hardly makes people do more: among 6,357 zoo visitors in 19 countries, what they understood of nature explained 0.6 % of what they knew they could do for it ([record](https://archive.informalscience.org/probing-link-between-biodiversity-related-knowledge-and-self-reported-proconservation-behavior), [the zoo that did it](https://www.chesterzoo.org/news/investigating-self-reported-proconservation-behaviour-in-a-global-study-of-zoo-visitors/)).
  - A warning works better together with what you can do about it (248 samples, 27,372 people: [abstract](https://pubmed.ncbi.nlm.nih.gov/26501228/)). So what goes wrong is never there without what helps, in the same line.
  - Whether hope or fear works better isn't settled ([article](https://www.nespthreatenedspecies.edu.au/media/onlnwc1j/6-3-neither-hope-nor-fear-empirical-evidence-should-drive-biodiversity-conservation-strategies.pdf), [newer work](https://pmc.ncbi.nlm.nih.gov/articles/PMC9103192)). We keep it hopeful and concrete.
  - Who knows more birds of the neighbourhood does more for nature, though which comes first isn't known (a survey in Bavaria: [article](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9454614/)). So we start with the animals around you.
- **What threatens a species is in short words,** after the official list of IUCN and CMP ([3.3](https://wiki.iucnapesportal.org/index.php/Threats), [4.0 of January 2025](https://conservationstandards.org/library-item/iucn-cmp-threats-classification-version-4-0/)).
- **The status we show is that of the whole world.** 131 of the 739 species are at least nearly threatened. Of Europe's 544 birds 13 % are threatened, and some that count as safe are declining ([BirdLife](https://datazone.birdlife.org/info/euroredlisteu2021), [FACE](https://www.face.eu/2021/10/the-european-red-list-of-birds-2021-update/)). So a list for one region needs a source for that region.
- **Before a release** a person has to compare the statuses with the Red List: they were drafted with an AI. Using the list seems fine with its name under it and without money, and has to be asked for otherwise *(unverified: its page with terms wasn't found)*.

What was turned down is in [IDEAS.md](IDEAS.md#7-turned-down).

## 15. Structure

The layers and parts are in [AGENTS.md](../AGENTS.md), how to add a check in [UNITY.md](UNITY.md).

- **Layers first, and in each the same parts.** With a folder per feature only, nothing stops a rule from drawing; with layers only, nobody finds anything. A layer can be guarded (here by `tools/check.py`, in Unity by the compiler), and with the same names everywhere a part is found in one look.
- **The parts have an order, and a rule only uses parts before its own.** Then the first ones can be understood and changed without the later ones: the collection knows about photos, a photo doesn't know there's a collection.
- **Who has news says so, who cares listens.** When features called each other, fifteen of them were one knot: none could be read, tried or taken out by itself.
- **Every rule has a question with its answer, and the app asks the same one by name.** A question that also had to be written in C# was the one that got forgotten.
- **Pages are checked by a script that goes through them, not by comparing pictures:** it says what is wrong, and doesn't fail when a colour changes on purpose.
- **Lists are made from the data** ([CONTENT.md](CONTENT.md)): kept by hand in five documents, they contradicted each other.
- **Shorter isn't always clearer.** The content, comments that say why, and the long files that draw one thing (a landscape, a strip of film, what stands on the map) are long on purpose.

## 16. Two apps

How they stay the same: [UNITY.md](UNITY.md).

- **The web leads, and the app gets a build when it's settled** (owner): trying things out is quicker there.
- **What isn't shared drifts:** icons, colours of the sky, words and closed ground were each a little different. So only drawing and the network are written twice, and the style has one source: Unity's style sheets are nearly CSS, so `css/pieces.css` is translated, and a check on the web says what Unity can't do.
- **How the world looks is data and one rule,** because season, weather, light and biome make a large table. What stands around an animal in a photo, and in which colours, is data too. **How a scene is built isn't:** that would be a language of its own, so those files of both apps mirror each other.
- **In the app no lamps in the scene:** the map, the photo and the film each have their own light, and a lamp would shine on all three. **A model from the animal pack only where it's the right animal in the right colours.**

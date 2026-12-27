---
paths:
  - "js/*/{world,places,wildlife,care}/**"
  - "js/config/{world,places,wildlife,care}.js"
  - "js/core/{base,map}/**"
  - "js/services/**"
  - "js/data/screens/credits.js"
  - "js/app/screens/actions.js"
---

# The world: places, rescue, wildlife, and where they come from

`app/map/world-objects.js` turns all sources into the game's state and says what's drawn; `app/places/rescue-places.js` adds the farms and the scenes. What the map's features mean is one table, `CONFIG.MAP_CLASSES`, read by `core/world/map-classes.js` (the question to Overpass, the tiles' places, Wikipedia's titles, biomes) and `core/world/tile-biomes.js` (one decoded tile).

## Reach and places

- **Proximity:** haversine distance; enter at `PROXIMITY.RADIUS_M` (100, owner), exit `HYSTERESIS_M` further. A kind can have its own reach (`reachM`: farms 250). Game logic uses the *filtered* fix, never the display prediction.
- **One place = one id** (`core/places/places.js`), whichever source it was read from: `osm:way/123`. The map tiles' feature id is the OSM id × 10 + 1 (node) / 2 (way) / 3 (relation). The id decides whether you've been there, its stamp and which animal waits. Merging: the most trusted source first; same id, same name within 60 m or same kind within 15 m = the same place.
- **Film boxes** (`core/world/boxes.js`, `BOXES`) are stops of our own, so nobody depends on what the map or a public server has: at most one per 250 m, beside a path or a street, never a motorway (read from the tiles' `transportation`), none within `FREE_M` of a place the tiles have. Only the tiles decide, so one stays when Overpass adds a real place beside it: the same for everyone, and permanent. They say *Only in this game* (`madeUp`), and give no stamp. `BoxFinder` keeps every box in one tile, so its neighbours never make it twice.
- **Stops** need an explicit **Visit**, then rest (`VISIT_COOLDOWN_MS`); they never pay on arrival. What each gives: `POI_KINDS[k].drops`, and `daily` for the first of a kind each day (a zoo has dozens of cages). Stops in nature also give pollen.
- **Bad places** have one action, once (`act` holds its texts and icon). Never branch on a display label.
- **Who can be met now, and why not:** `chanceNow` in `core/wildlife/habitat.js` (`now`, `time`, `season`, `visits`, `region`, `rescue`). Ask that everywhere: a species' page, half a pair, a wild corner.
- **The tropics have no winter:** `season` stays a calendar fact (the seeded picks go by it), but what you show goes through `seasonThere` and `signOf` (`core/world/world.js`): *Tropical* with a leaf, never a snowflake. What a note says must be true anywhere in the world.
- **Clearing** (`core/wildlife/clearing.js`): a nature stop you visited, and every spot within `CLEAR.RADIUS_M` of it photographed since. You may finish it from just outside; clearing it again takes new photos.

## Open land (owner: nothing in water or in places you can't go)

- **Nothing stands in water or on closed ground** (`core/world/open-land.js`, `OPEN_LAND`). `BiomeMap.groundAt` says land, water or closed; closed = polygons (`CLOSED_LAND`, airfields, swimming pools), circles round what the tiles only have as a point (`CLOSED_AROUND_M`) and strips along motorways and railways (`CLOSED_BESIDE_M`; not trams).
- **Places** go through `openSpot` (`SpawnService.onOpenLand`): in water → the nearest bank with room behind it; closed → not shown, except the `ALWAYS_OPEN` kinds. `undefined` = the tile isn't loaded: left out until it is.
- **Wildlife** looks for open ground at `SPAWNS.TRIES` spots of its cell (`homeIn` in `spawns.js`), so a street full of houses isn't empty. `habitatAt` in `core/wildlife/habitat.js` judges each: a point in water, on closed ground or on an islet has nothing; a point on the bank is a `water` spot for `BANK.SHARE` of them, so ducks and fish are where you can get to. **Scenes** use the biome (closed = null). **Roamers**, also on their way in: `roamOnLand`; where there's no room they stand.
- Anything new on the map goes through one of these.

## Rescue

- **Where an animal waits** (`core/care/rescue.js`): a kind with `rescue: 'liberated'` until you free it, always the same animal for everyone (seeded by the place id); `rescue: 'sanctuary'` once a day; a cleared area for `CARE.CLEAR_CHANCE` of them. What happens to it then: [progress.md](progress.md).
- **Symbolic scenes** (`core/places/scenes.js`, `SCENES`): one per 500 m cell, about 3 within 500 m of you, a new one every 3 hours (staggered), the same for everyone. The biome decides which fit. They **always say so** ("Symbolic: Wire snare" on the map's sign, "Symbolic scene" on its page and in the Care list); *About this place* adds that they stand for places like this everywhere, not for anything at that spot. They give no stamp, and are forgotten a day after you free one. Where one stands is looked up once and remembered (`knownSpot`): it asks the map up to 30 times.
- **Factory farms** (`core/places/farms.js`, `FARMS`): only the **verified** sites of the Animal Farming Atlas, as a position and a type letter: never a model's prediction, never a name. Freed from 250 m away, so nobody has to enter private land. An OSM farm shed within `SAME_SITE_M` of one is the same site. The file is `../data/geospotter-farms/farms.json`, made by `../tools/build_geospotter_farms.py`; `../data/README.md` says what may be public.
- **Farm animals** (`GROUPS.farm`: `farmed`, at home in no region) never spawn: you meet them as patients. Their `kin` (the group of their wild relatives) decides what they are as a buddy: a hen senses and calms birds, a carp is a fish and can't be one (`kinOf`, `canBeBuddy`).
- **Beams** (`beamsFor`): one light beam per `BEAM_SPACING_M` of rescue places, the ones where an animal waits first; never dependent on where you stand.

## The seeded world

- **Deterministic:** same seed + catalogue version + map data + clock = the same spawns, scenes and patients on every device. No `Math.random()` in `core/wildlife/spawns.js`, `scenes.js`, `clearing.js`, `rescue.js` (for a place). Changing `WORLD_SEED` reshuffles everything: only on purpose.
- **Salts** (`core/base/hash.js`; the result depends on how many values go in): spawns 0–6, skin 7, shiny 8, scenes 9 (phase), 10 + c and 20 + c (candidate c), 30 (kind), banks 31, size 32–34, build 35, how shy 36, rolls 40, rare visitors 41 and 42, where else in its cell something lives 43–48, film boxes 50 (is there one), 51 and 52 (what it's nearest to), 53 (which side of the way). Rescue uses `hash32(hashString(placeId), 7)`.
- **Catalogue ids are permanent**; sort by id (plain code-unit order) before picking. Adding species changes the seeded picks where they fit.
- **Who can come up** (`spawnPools`): the species at home in the regions of a chunk's middle ([species.md](species.md)), weighed by ring and rarity; plants together get `STILL.SHARE` of the picks; one spot in a hundred draws from the rare visitors. **`EMPTY_WEIGHT`** keeps rare-only pools mostly empty. **Weather** only *adds* spawns. **Near a stop** it's busier.
- **Biomes, closed ground and the map's places come from the z14 tiles at a fixed zoom** (`BiomeMap`), never from `queryRenderedFeatures` or Overpass: those differ per phone. `null` = no wildlife (buildings, zoos, closed ground); `undefined` = tile not loaded yet.
- **Chunks** (`chunkSpawns`): the world is made in blocks of 8 × 8 cells. A chunk may only depend on its own cells and the stops near them, never on where you stand (`tools/golden/wildlife.js` asks for the same ground in different chunks).

## Map data

- **What the tiles know about closed places** (checked in real tiles): `landuse` has military, railway, quarry, school, hospital… as polygons; most prisons and every police station, court, ministry and embassy are only points in `poi` (`subclass`). Points are repeated up to a quarter tile over the edge, so a circle never stops at one. `suburb`, `quarter` and `neighbourhood` in `landuse` are names, not land.
- **Point in polygon** is the slow part (a residential area has thousands of edges): `tile-biomes.js` sorts them into rows (`BANDS`). What lives at a spot never changes, so `SpawnService` remembers it (`habitats`, `spots`).
- **A big circle needs many tiles:** 2,600 m = up to 26 in London, more towards the poles. Four at a time, nearest first; kept until you're 0.6 tile past them, so walking to and fro loads nothing twice.

## Outside services (all without keys)

- **Overpass:** public servers are slow or down (502/504, or **200 with an HTML page**: counts as a failure). The one that answered last goes first; at most a 2 × 2 block of cells per request, nearest first. **overpass-api.de is left out on purpose** (its policy discourages apps). Failures are log lines; one message when nothing at all comes in. Kept cells are filed under a hash of `MAP_CLASSES`: change those and every cell is asked again by itself. Count `FORMAT` (`poi-service.js`) on when what's kept looks different.
- **Wikipedia:** `origin=*` plus an `Api-User-Agent` header. Only while Overpass is slow, and only titles that *are* a place ("Primrose Hill"), not that contain one ("Queen's Hotel, Primrose Hill"): `placeOfTitle`.
- **Nominatim:** only for the debug search, one user-typed query at a time. Its policy discourages automatic lookups, so area names for stamps come from the tiles' `place` labels (`services/world/area-names.js`).
- **Tiles at a fixed zoom:** through `services/world/vector-tiles.js`. **Open-Meteo:** coarse coordinates (0.1°), one saved answer for 30 min.
- **Credits:** every new source goes in `data/screens/credits.js`.
- **Avoid:** Google Places and Mapbox Search (their terms require their maps), Foursquare (secret key). **Candidates:** Overture places (PMTiles), a paid Overpass host with a public key, iNaturalist/GBIF to tune rarity.

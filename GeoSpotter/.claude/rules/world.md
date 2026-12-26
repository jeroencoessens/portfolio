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

`app/map/world-objects.js` turns all sources into the game's state and says what's drawn; `app/places/rescue-places.js` adds the farms and the scenes. What the map's features
mean is one table, `CONFIG.MAP_CLASSES`, read by `core/world/map-classes.js` (the question to Overpass, the tiles' places, Wikipedia's titles, biomes) and
`core/world/tile-biomes.js` (one decoded tile).

## Reach and places

- **Proximity:** haversine distance; enter at `PROXIMITY.RADIUS_M` (**100**, owner), exit 4 m further (`HYSTERESIS_M`). A kind can
  have its own reach (`POI_KINDS[k].reachM`: farms 250). Game logic uses the *filtered* fix, never the display prediction.
- **One place = one id** (`core/places/places.js`), whichever source it was read from: `osm:way/123`. The map tiles' feature id is the
  OSM id × 10 + 1 (node) / 2 (way) / 3 (relation), so tile places get the same id as Overpass ones. The id decides whether
  you've been there, its stamp and which animal waits. Merging: the most trusted source first; same id, same name within
  60 m or same kind within 15 m = the same place.
- **Stops** need an explicit **Visit**, then cool down for 10 min (`VISIT_COOLDOWN_MS`); never pay on arrival. Drops per kind in
  `POI_KINDS[k].drops`; faster film only from its `minLevel` (below that it becomes plain film). What only the first of a kind gives each day is its
  `daily` (`dropsHere`: a captive place's lost roll; a zoo has dozens of cages).
- **Bad places** have one action, once (`act` holds its texts and icon). Never branch on a display label.
- **Who can be met now, and why not:** `chanceNow` in `core/wildlife/habitat.js` (`now`, `time`, `season`, `visits`, `region`, `rescue`). Ask that everywhere: a species' page, half a pair, a wild corner.
- **The tropics have no winter:** `season` stays a calendar fact (the seeded picks go by it), but what you show goes through `seasonThere` and `signOf` (`core/world/world.js`): *Tropical* with a leaf, never a snowflake. What a note says must be true anywhere in the world.
- **Stops in nature give pollen,** besides film: something you can use with a full bag.
- **Clearing** (`core/wildlife/clearing.js`): a nature stop you visited, and every spot within 50 m of it photographed since. You may finish it from just outside;
  clearing it again takes new photos.

## Open land (owner: "nothing in water or inaccessible areas")

- **Nothing stands in water or on closed ground** (`core/world/open-land.js`, `CONFIG.OPEN_LAND`). `BiomeMap.groundAt` says land, water or closed; closed = polygons
  (`CLOSED_LAND`, airfields, swimming pools), circles round what the tiles only have as a point (`CLOSED_AROUND_M`: police, prisons, government…) and
  strips along motorways and railways (`CLOSED_BESIDE_M`; not trams).
- **Places** go through `openSpot` (`SpawnService.onOpenLand`): in water → the nearest bank with room behind it; closed → not shown, except `ALWAYS_OPEN`
  kinds (vegan, farm, captivity, sanctuary). `undefined` = the tile isn't loaded: left out until it is.
- **Wildlife:** `habitatAt` in `core/wildlife/habitat.js`: a point in water, on closed ground or on an islet has nothing; a point on the bank (water within `BANK.PROBE_M`)
  is a `water` spot for `BANK.SHARE` of them, so ducks and fish are where you can get to. **Scenes** use the biome (closed = null). **Roamers**, also on their way in from `FAR_M`: `roamOnLand`:
  round the middle, beside it on a bank, and where there's no room they stand. Those of a wild corner are on the map while it's within `SPAWNS.RADIUS_M` of you.
- Anything new on the map goes through one of these.

## Rescue (owner: "more rescue facilities everywhere")

- **Where an animal waits** (`core/care/rescue.js`): a kind with `rescue: 'liberated'` (captive places, `farm`, the ten symbolic kinds) until
  you free it, always the same animal for everyone (seeded by the place id); `rescue: 'sanctuary'` once a day; a cleared area 30 %.
- **Symbolic scenes** (`core/places/scenes.js`, `CONFIG.SCENES`): one per 500 m cell, about 3 within 500 m of you, a new one every 3 hours
  (staggered), the same for everyone. The biome decides which fit (snare, bird trap, ghost net, shed, truck, pet trade,
  fast food, fish counter, fur, animal testing). They **always say so** ("Symbolic: Wire snare" on the map's sign, "Symbolic scene" on its page and in the Care list);
  *About this place* adds that they stand for places like this everywhere, not for anything at that spot. They give no stamp, and are
  forgotten a day after you free one. Where one stands is looked up once and remembered (`knownSpot`): it asks the map up to 30 times.
- **Factory farms** (`core/places/farms.js`, `CONFIG.FARMS`): only the **verified** sites of the Animal Farming Atlas, as a position and a type
  letter: never a model's prediction, never a name. Freed from 250 m away, so nobody has to enter private land. An OSM farm
  shed (`shed`) within 200 m of one is the same site. The file is `../data/geospotter-farms/farms.json`, made by
  `../tools/build_geospotter_farms.py` from the release already published in this repository; `../data/README.md` says what may be public.
- **Farm animals** (`GROUPS.farm`: `farmed`, at home in no region) never spawn: you meet them as patients. They recover like the
  others and then **move to a sanctuary**, not into the wild. Their `kin` (the group of their wild relatives) decides what
  they are as a buddy: a hen senses and calms birds, a carp is a fish and can't be one (`kinOf`, `canBeBuddy` in `core/wildlife/groups.js`).
- **Care:** 3 permanent slots plus foster slots, at most 8 patients (`MAX_PATIENTS`); when it's full a sanctuary takes the next one in
  and you get `FULL_XP` (25). A sanctuary's own patient of the day then waits there until you have room. Recovery 2/5/10/10 km by
  rarity; a **meal** is as good as walking 500 m (`MEAL_M`), for a patient with a slot. Release pays XP, pollen, and a place in the collection ("met in care").
- **Beams** (`beamsFor`): one light beam per 90 m of rescue places, the ones where an animal waits first; never dependent on where you stand.

## The seeded world

- **Deterministic:** same seed + catalogue version + map data + clock = the same spawns, scenes and patients on every device. No
  `Math.random()` in `core/wildlife/spawns.js`, `scenes.js`, `clearing.js`, `rescue.js` (for a place). Changing `WORLD_SEED` reshuffles everything: only on purpose.
- **Salts** (`core/base/hash.js`; the result depends on how many values go in): spawns 0–6, skin 7, shiny 8, scenes 9 (phase), 10 + c and
  20 + c (candidate c), 30 (kind), banks 31, size 32–34, build 35, how shy 36, rolls 40, rare visitors 41 and 42. Rescue uses `hash32(hashString(placeId), 7)`.
- **Catalogue ids are permanent**; sort by id (plain code-unit order) before picking. Adding species changes the seeded picks where they fit.
- **Who can come up** (`spawnPools`): the species at home in the regions of a chunk's middle ([species.md](species.md)), weighed by ring and rarity. Plants together get `STILL.SHARE` (0.4) of the picks. One spot in a hundred
  draws from the rare visitors instead. Pools are made once per moment, set of regions and biome: with twice the species that's still under a millisecond.
- **`EMPTY_WEIGHT`** keeps rare-only pools mostly empty (without it the otter was at every pond on winter nights). **Weather** only *adds*
  bonus spawns. **Near a stop** (70 m) points spawn at least at 0.75.
- **Biomes, closed ground and the map's places come from the z14 tiles at a fixed zoom** (`BiomeMap`), never from `queryRenderedFeatures` or Overpass: those
  differ per phone. `null` = no wildlife (buildings, zoos, closed ground); `undefined` = tile not loaded yet.
- Wildlife is generated within 2,000 m, re-rolled every 30 min per point; about 6–8 around every stop, plants at night too.
- **Chunks** (`chunkSpawns`, `SPAWNS.CHUNK_CELLS`): both apps make the world in blocks of 8 × 8 cells. A chunk may only depend on its own cells and the stops near
  them, never on where you stand (`tools/golden/wildlife.js` asks for the same ground in different chunks).

## Map data

- **What the tiles know about closed places** (checked in real tiles): `landuse` has military, railway, quarry, school, hospital… as polygons; most prisons and every
  police station, court, ministry and embassy are only points in `poi` (`subclass`). Points are repeated up to a quarter tile over the edge, so a circle never
  stops at one. `suburb`, `quarter` and `neighbourhood` in `landuse` are names, not land: leave them out.
- **Point in polygon** is the slow part (a residential area has thousands of edges): `tile-biomes.js` sorts them into 64 rows (`BANDS`), 20 times faster. What lives at a spot
  never changes, so `SpawnService` remembers it (`habitats`, `spots`).
- **A big circle needs many tiles:** 2,600 m = up to 26 in London, more towards the poles. Four at a time, nearest first; kept until you're 0.6 tile past them, so
  walking to and fro loads nothing twice.

## Outside services (all without keys)

- **Overpass:** public servers are slow or down (502/504, or **200 with an HTML page**: counts as a failure). Endpoints: private.coffee and
  VK Maps, the one that answered last first; at most a 2 × 2 block of cells per request, nearest first. **overpass-api.de is left out on purpose** (its
  policy discourages apps). Failures are log lines; one message when nothing at all comes in. Kept cells are filed under a hash of `MAP_CLASSES`: change those and
  every cell is asked again by itself. Count `FORMAT` (`poi-service.js`) on when what's kept looks different.
- **Wikipedia:** `origin=*` plus an `Api-User-Agent` header. Only while Overpass is slow, and only titles that *are* a place ("Primrose Hill"), not that contain one
  ("Queen's Hotel, Primrose Hill"): `placeOfTitle`.
- **Nominatim:** only for the debug search, one user-typed query at a time. Its policy forbids automatic lookups, so area names for stamps
  come from the tiles' `place` labels (`services/world/area-names.js`), the same for everyone.
- **Tiles at a fixed zoom:** through `services/world/vector-tiles.js`. **Open-Meteo:** coarse coordinates (0.1°), one saved answer for 30 min.
- **Credits:** every new source goes in `data/screens/credits.js` (the intro screen and the context popover show them, whose map it is in one line, the rest folded up; the app too).
- **Avoid:** Google Places and Mapbox Search (their terms require their maps), Foursquare (secret key). **Candidates:** Overture places
  (PMTiles), a paid Overpass host with a public key, iNaturalist/GBIF to tune rarity.

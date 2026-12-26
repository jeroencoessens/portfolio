---
paths:
  - "js/data/{wildlife,models}/**"
  - "js/data/world/regions.js"
  - "js/data/screens/icons.js"
  - "js/config/wildlife.js"
  - "js/core/{world/regions,wildlife/groups,wildlife/skins,wildlife/size,base/colour}.js"
  - "js/render/models/**"
  - "tools/{check.js,content.js,models.html,species.html,species.js}"
  - "docs/CONTENT.md"
---

# Species: where they live, the catalogue, facts, types, shapes and colours

## Where a species lives (owner: "real local differentiation … so there should be overlap and players can compare their collections")

- **Regions in rings** (`data/world/regions.js`, `core/world/regions.js`): around every place a landscape with its own climate (1: Lapland), a country or a few (2: the Nordic countries), a continent (3: Europe), half the
  world and everywhere (4). A species counts for the nearest region it's at home in, and `SPAWNS.RING_WEIGHT` (8, 5, 1, 0.3) makes the near ones the usual ones: in Lapland six in ten are Lapland's own.
- **An `apart` region** (an island, the polar ice) leaves out the rings around it: Europe's frogs never reached Iceland. Only what lives everywhere stays.
- **Say the smallest regions that are true:** `'nordic british-isles'`, not `'europe'`. That's what makes places differ.
- **`winters`** = only there in the cold half of the northern year. **`away`** = lives there, but isn't about in winter: gone south, asleep, under the ice. **`brought`** = people took it there: at home, but
  never special (ring 4). **`visits`** = a rare visitor on its way: one spot in a hundred (`VISITOR_CHANCE`), and only in those seasons.
- **About 100 species or more to find in a year where most people live** (owner). `docs/CONTENT.md` counts them per place; far islands and the poles have fewer, as in the real world.
- **A new region** needs a name, a town in it that isn't in a smaller region too (`at`: the collection shows the region from there), its outline, its parts of the world (on a border the one it belongs to most first: that's whose lost rolls its species are on), and species of its own; `tools/check.py` says when an outline misses its own
  town, when two regions are out of order, or when two would show the same species. The
  outlines are drawn by hand and generous at sea; look at them on the map in `tools/species.html`.

## A species

- **`data/wildlife/species/*.js`**: a file for each part of the world, and one with what goes with it (`…-info.js`: size, food, family, facts). `data/wildlife/catalog.js` and `data/wildlife/species-info.js` join them, and their headers explain every field.
  Sizes are in centimetres, trees too; weights in grams.
- **Ids are permanent,** and picks go by them in plain code-unit order. Count `CATALOG_VERSION` on when species come, go or move: the seeded picks change with it.
- **How it's doing:** a species that's at least nearly threatened is in one or two lists of `data/wildlife/threats.js`. Each says in one line what's wrong **and what helps**, never one without the other, no blame and nothing you must do. It's in the field notes, for who's curious, and nowhere else (owner, build 27).
- **Facts:** own words, no gore, no shaky numbers; a status only where sources agree. At least one that doesn't say the name (the clue on a roll). They're drafts until a person has checked them, in
  `tools/species.html` (a tick and a note for each, and a button that copies the notes).
- **Two types for every species** (`data/wildlife/types.js`; owner: "a sort of typing system … how can it relate to film and photography"): **`role`** = what it does for the rest of nature (ten), **`approach`** =
  how to photograph it with respect, as a mode of a camera (six). One each, shared with the app.
- **Roles help each other** (`helps`), they're never strong or weak against one another. Farm animals are `free`: never write what they're "for".
- **Types replace words, they don't add any:** the reveal card, a species' page, a frame of film and its back, the photo game's top left, the collection's filters (groups and roles in one row:
  `FILTERS` in `data/collection/search.js`).
- **A species costs a quarter of a kilobyte** (compressed) and no picture: its shape is shared and its film is drawn on the phone. Only what stands around you is ever built, 60 to 90 species at once, so a longer
  catalogue doesn't slow the map down. What would: a new shape for every species.

## Shapes and colours

- **A closed list of 128 shapes** (`data/models/shapes/{birds,mammals,small,plants}.js`, joined in `data/models/models.js`), named after the animal it shows (`fox`, never "carnivore"): one per kind of animal, not per species (the
  Unity app has its own models for some). A new one needs its 2D icon (`art:` in `data/screens/icons.js`) and its model together, an animal also **its quirk** (`data/models/quirks.js`: one of eleven little movements, as a few keys), and its name in the rescue lists it
  belongs to (`ON_FOOT`, `PERCHING`, `ON_THE_SHORE`… in `config/places.js`), or no animal of that shape waits there.
- **Colours:** `coat` is what a species' model really looks like (`main` plus what differs: `light`, `head`, `cheek`, `dark`, `bar`, `beak`, `plume`…); `tint` is its
  accent in icons, dots and rings. A skin or shiny changes `main` only. Ask for a species' model with `creatureRecipe(entry)`, never for a shape by name.
- **One shape, many species:** a part with `only: true` is drawn only when the coat has that colour (a leopard's spots, a crest, a long tail). Try that before you draw a new shape.
- **Colours that follow another** when a coat leaves them out (`PAINT_LIKE`): `cheek` and `crest` the head, `bar` and `plume` the dark.
- **Icons are one list for both apps** (`icons.js`): one path each on a grid of 24, with only absolute `M L H V C Q Z` (a dot = `M{x} {y} H{x+0.01}`), because the app draws the same strings. One from an icon set is written out like that too, and its licence goes in
  `assets/icons/LICENSES.md`. `check.py` says when the code names one that isn't there, and when nothing shows one that is.
- **Data is only constants** (small helpers are fine, they run at export): `models.js` has one recipe per shape; also you, the signpost and the marks.
- **Some shapes never move** (`bracket`, `lichen`, `ivy`: no `motion`): nothing is in their body, so measure the root.
- **Up to 600 m each species with a coat is its own draw call,** on the horizon each shape (`low` takes the plain shape): that keeps ~2,000 things at 110 to 140 draw calls.

## Looking at them

- `/GeoSpotter/tools/species.html`: every species with its picture and texts, by region; pick one on the map.
- `/GeoSpotter/tools/models.html?only=fox,seal&size=300`: from all sides, as a copy and on the horizon (keep those near 500 and 300
  triangles), with its icon; `&species=grey-wolf` tries a colour on it. `/GeoSpotter/tools/film.html`: every species on film, with a look and a finish.
- Then look at it in the photo game: that's where it's biggest.

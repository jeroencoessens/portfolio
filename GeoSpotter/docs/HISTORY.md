# GeoSpotter: history

One entry per build, newest last. `BUILD.number` in `js/version.js` is the number in the debug panel's header. The reasons
behind the bigger choices are in [DECISIONS.md](DECISIONS.md); the current rules and gotchas are in [AGENTS.md](../AGENTS.md) and `.claude/rules/`
(older entries here may describe things that changed since).

1. **Phase 1 research + MVP:**
   - Overpass/Wikipedia POIs, MapLibre + three.js, Kalman GPS filter, sim mode, debug panel.
2. **Pro-animal theme + field-test tooling:**
   - Points/liberation, horizon fix, map-tile POIs, loading line, presets/search, terrain, GPS log, PWA.
3. **First phone test → polish:**
   - Jitter fix v1 (CV Kalman + spring, analytic look-ahead, camera height).
   - Performance sliders, transit overlay, HUD redesign, DEM maxzoom, no-cache dev server.
   - Data-source research, this file.
4. **Living world (3 Dec 2026):**
   - **Camera:** rebuilt Pokémon GO-style (own gestures, turntable drag reversed back, pinch with tilt, inertia),
     plus adaptive standing-still smoothing.
   - **World context:** biomes, seasons, climate zones and realms; seasonal and day/night palettes.
   - **Nature-only places;** dense mode removed.
   - **Seeded wildlife spawns** inside natural areas: a 139-species catalogue, observe mini-game, reveal card,
     field guide and walking log per biome.
   - **Open-Meteo weather.** Review of the "Photo Garden" and "Walk to Build" briefs (DECISIONS.md).
5. **Pokéstop loop + 3D wildlife (4 Dec 2026):**
   - **Camera:** a zoom ↔ tilt curve (horizon zoomed in, top-down bird's-eye zoomed out to z13.2), and objects scale up
     when zoomed out.
   - **Wildlife:** 30 procedural 3D archetypes replace the 2D badges, plus a two-pass decal render.
   - **HUD:** profile, bag and context buttons, the debug button moved top-right, an in-reach-only interaction pill.
   - **The loop:** stops with Visit → film, berries, seeds, XP, levels and reward bubbles. Film is used per Snap and
     berries widen the focus window.
   - **Clearing** a nature stop's area makes roaming animals appear.
6. **Feel + feedback (4 Dec 2026):**
   - **Camera:** an earlier tilt curve, softer controls with sensitivity sliders, no phone-heading camera by default.
   - **Interactables:** three visual states (reach marker).
   - **Photos:** Clear/Sharp/Perfect shots with escapes, three film tiers, and pollen.
   - **Context menu:** redesigned (tiles + "what this means").
   - **Environment:** winter snow and ice, 3D rain and snow, weather skies.
   - **Movement-rewards design doc.**
7. **Movement rewards + cleanup (4–5 Dec 2026):**
   - **Weather-driven snow/ice** (temperature thresholds), brighter snow and ice palette with slate streets, reach +20 % (36 m).
     Fixed palette changes being lost while tiles load.
   - **Movement web phase:** buddy, trail markers, weekly goals, calendar, badges, rescue & recovery, speed bands, the
     running/biking pill; Profile tabs (Me/Buddy/Walks), Bag → Care, moment cards, HUD buddy badge, weekly pips, care count.
   - **Refactor:** main.js split into `js/app/*`; shared `ui/base/format.js`; removed unused place builders (obelisk, crystal,
     tower, beacon), dead CSS and legacy fields; comprehensive README; docs/UNITY.md.
8. **Feel, places, photos, landmarks (5–6 Dec 2026):**
   - **Camera defaults:** reach 100 m, sensitivities 1.0, start zoom 25 % further back, tilt 25 % faster.
   - **Place card:** stops open full screen; spin the disc to visit, press and hold to liberate; quick button kept (×N).
   - **Photo game:** full screen with the 3D model, tap anywhere, Moment / Close-up / Good light bonuses, nervousness,
     the real sun, the photo on the reveal card, best photo per species.
   - **Rescue landmarks:** bigger captive places and sanctuaries with light beams from 1.5 km; one sanctuary patient per day.
   - **Docs:** docs/ROOST.md (Roost analysis and recommendations), docs/GAME-STATE.md (inventory, gaps, UX plan).
9. **Build 9: stamps, credits, a clean structure (6 Dec 2026):**
   - **Build number** in the debug panel (`js/version.js`). From now on, every committed pass bumps it.
   - **No (i) on the map:** credits on the intro screen, in the context popover and in the debug panel.
   - **Stamps** (the field passport, from docs/ROOST.md): place stamps and area postmarks, area names from the tiles;
     Bag → Places became Bag → Stamps (its stats kept).
   - **Restructure, no feature changes:**
     - `js/app/` split into one module per feature; `ui/ui.js` → `screens.js` + `hud.js`; menu tabs in `ui/tabs/`;
       `observe.js` → `photo-game.js` (CSS `photo-*`); `rewards.js` → `bubbles.js`; `data/world/world-labels.js`.
     - `services/world/vector-tiles.js` is shared by biomes and area names.
     - `config.js` grouped by feature (values checked identical); `style.css` → one stylesheet per feature.
     - Group nouns in one place (`CONFIG.GROUP_NOUNS`; fungi are "mushroom" everywhere now); place-kind icons in `POI_KINDS[k].icon`.
10. **Build 10: plants, an easy spin, the PWA status bar (7 Dec 2026):**
   - **Plants are studied:** a calm photo mode (brackets, no blur, no escape, no nervousness or berries; Good light
     counts); the map button says "Study".
   - **Stops:** any short swipe across the disc claims it.
   - **Home-screen app:** no blue bar; the map runs under the status bar with a soft shade; theme-color follows the sky.
   - Photo scene props stay beyond the camera, so nothing stands in front of the subject.
11. **Build 11: the photo game polished, status bar, quiet Overpass, a copyable log (7 Dec 2026):**
   - **Photo game:** drag direction reversed (owner); a dashed target ring and a ring that lingers as it meets it;
     timing sampled at touch-down with a 60 ms grace; a miss cooldown (no double film); session-safe async (leaving
     mid-shot); eye-level framing that fits each animal; a sky dome with the real sun's glare, clouds, stars, a shadow,
     a dappled ground and biome scenery (instanced); shutter, blur on a miss, "Darted off!"; fading hints; out-of-film
     state; a polaroid that develops; a shorter card for species you've met, with "Best photo yet".
   - **Status bar:** the page background and theme-color follow the map's sampled top colour (iOS 26 colours its bars
     from the page; some builds force an opaque bar).
   - **Overpass:** HTML answers count as failures; overpass-api.de dropped (policy), VK Maps' new host; the endpoint that
     worked goes first; no toast.
   - **Debug › Log:** a silent console recorder with Copy log.

12. **Build 12: a fuller map, more wildlife, a sturdier codebase (8 Dec 2026):**
   - **Map:** draw distance ×3 (1200 m, 360 objects) with far pins as the low-poly level of detail; pins no longer
     vanish when zooming in.
   - **Spawns:** denser everywhere (towns ×4), ~6–8 around every stop (stops from the z14 tiles, the same for
     everyone), plants at night too (catalogue v2), generated 700 m out; clearing radius 50 m, spots count once.
   - **Fixes from a code review:** frozen roamers and stale species models, rewards lost when the app closed before
     their card, double level ups paying one gift, tile fetches without a timeout, the buddy flying 1.5 km when the
     scene re-centred.
   - **Port contract:** every rule in core/ (new: clearing, rescue, distance, buddy, groups; drops by level in
     inventory.js; texts and roles on POI_KINDS instead of label checks; one `CONFIG.GROUPS` table; clocks threaded
     through movement), and `tools/golden.html` with 16 golden cases in `tools/golden/*.json`.
   - **Structure:** photo rules → core/photo/photo.js; snow/frost → core/world/world.js `groundCover`; app/ no longer draws
     (status bar, HUD icons, place-card extras, downloads); duplicates removed (sun maths, realm checks, wrapPi,
     helpers, decal code, item icons); dead code removed; numbers in text come from config; Overpass nearest-first.

13. **Build 13: Unity-model species, a calmer photo screen, collectible skins (10 Dec 2026):**
   - **Catalogue v3:** European wildcat, golden jackal, konik, red junglefowl, Bengal tiger, little penguin,
     chimpanzee, grey wolf, European pond turtle (mute swan and roe deer were already there), so the Unity app's
     prototype models show matching names (map in docs/UNITY.md). Changes the seeded spawns and rescue picks.
   - **Photo game:** the animal stays put (keeps its heading; no turning, wandering or dashing); walking around it
     fast makes it nervous (`moving`, `NERVOUS.MOVE_RATE` 0.3, `MOVE_FULL_DEG_S` 120); an escape is now "Startled!"
     (a blurred shot, film used, nothing recorded, try again).
   - **Skins:** five seeded colour skins per species (salt 7) and a local shiny per player (salt 8, 1/256); tints on
     the map and in the photo, stars around a shiny, "Shiny!" / "New look!" / "Dusky look" on the reveal card, skin dots
     and a shiny star in the sticker book; `collection.data.skins` / `.shiny`.
   - **Golden:** `photo` gained a `moving` sequence and `orbitMoving`; new `skins` case (17 cases); `spawns` and `rescue`
     changed with the catalogue; the page reports catalogue-version-only differences as "same output".
     **Save the new expected files on tools/golden.html** (not done by the agent: it needs a browser).
   - `core/base/hash.js` (the shared hashes, so skins.js and spawns.js don't import each other); build 13.

14. **Build 14: one close button, the nervousness meter, a seasonal photo backdrop (11 Dec 2026):**
   - **Bottom-centre X** (owner, Pokémon GO style, the same in the Unity app): `ui/close-dock.js` + `.btn-close-dock` for the
     Profile/Bag sheet (the head lost its X; bodies scroll clear of it), the place card, the photo game (between the film
     and the berry; the top row keeps the kicker centred and the light icon) and the context popover (which also closes
     on Escape now). Escape and tap-outside unchanged.
   - **Photo nervousness meter** (from the Unity app): under the title, green → amber → red, a beating heart, a shake while
     orbiting fast; hidden for plants.
   - **Layered seasonal photo backdrop** (from the Unity app's Rendering/Photo): ground, hills, mountains or a town edge,
     pond / lake / sea, tree lines and low cover by biome; blossom, autumn colours, bare winter trees, snow and frost;
     rain, snow, fog, storm flashes; twilight and night (stars, a moon, lit windows). Built once, re-tinted per open
     (checked: 54 opens across every biome, season and weather kept `vf.memory` flat). Presentation only: golden 17/17 pass.
   - **Fix:** the context popover threw on open since build 12 (a local `outNow` shadowed the imported function: TDZ), so
     the "where and when" popover never showed.

15. **Build 15: real models everywhere, rescue places everywhere, a full clean-up (22 Dec 2026):**
   - **Real models instead of dots** (owner): every place, animal and plant up to 1,200 m is drawn as its own model
     (`RENDER`, `core/map/render-set.js`): the whole model up close, a lighter copy that still moves a little further away, a
     pin only beyond that when you zoom out. Up to 800 things plus rescue places; wildlife is generated to 1,000 m.
     In Regent's Park about 700 models stand around you in ~50 draw calls (build 12–14: 110 models and ~310 pins in
     70–850 calls).
   - **Performance:** one mesh per model, copies drawn together and moved on the GPU, ground marks and beams in one draw
     call each, 30 frames a second while nothing much moves, height tiles at z12 (no more 404s), minified three.js
     (155 KB instead of 307 KB over the wire), farms loaded once as one small file.
   - **Rescue places everywhere** (owner: "still a bit too rare"): **symbolic scenes** (ten kinds, seeded, about 3 within
     500 m, a new set every 3 hours, always labelled as symbolic) and the **18,294 verified factory farms** of the Animal
     Farming Atlas (freed from 250 m away). No real businesses or brands: butcher shops are gone from the map, and
     slaughterhouses, fish farms and sheds show what they are instead of a company's name.
   - **Farm animals:** 11 species (catalogue v4) with six new models; you only meet them as patients, and once
     recovered they move to a sanctuary. Three permanent care slots, at most 8 patients (a sanctuary takes the rest, +25 XP).
   - **One place = one id** (`osm:way/…`) whichever source it comes from; old saves are renamed once (`core/progress/old-saves.js`).
   - **Clean-up:** every model is data (`js/data/models/models.js`, drawn by both apps); the photo game's state moved to
     `core/photo/photo-session.js` and its files into `ui/photo/` and `render/photo/`; the debug panel into `ui/debug/`;
     saves in `app/progress/saves.js`; one `http.js` with time limits; dead code, unused events, icons and CSS removed; colours
     named once in `css/base.css`; the optional `.glb` loading is gone.
   - **Fixes:** the blur of a missed shot and the "Startled!" smear never played (build 14); weekly dots were twice too
     big; fern and ivy leaves pointed into the ground; treetops were so pale they looked snowed on; hills no longer let
     rings shine through; a shot counts with the film it used, also for the last one of its kind; the "A bit blurry" hint
     no longer stays up during the next, good shot; the photo game takes the keyboard (arrows, Space, Escape); bats and
     butterflies keep flying when they walk with you or are let go; in the far north (Tromsø, Svalbard) the map no longer
     loads the same tiles for ever; the action button always does what it says, also when something else has just come nearer.
   - **Golden:** 24 cases (new: scenes, farms, places, drawing, photoSession, passport, oldSaves).

16. **Build 16: open land only, a horizon full of life, smooth loading (22 Dec 2026):**
   - **Nothing in water or in places you can't go** (owner): the new rule `core/world/open-land.js` with `OPEN_LAND` in the config. Closed: military
     land, prisons, airfields, railways and motorways, quarries, landfills, dams, schools and hospitals, and a circle around police and
     fire stations, courts, town halls, ministries and embassies. A stop in a lake or a fountain's basin moves to the nearest bank; ducks, fish and
     other water life stand on the bank (they had been on the water); roaming animals keep to a loop that stays dry.
   - **A much wider circle** (owner): things are drawn to 2,400 m (was 1,200) and wildlife is generated to 2,000 m (was 1,000). From 600 m on they're
     low-res models: the fewest triangles you can still recognise them by, no rings or shadows. They replace the pins, which are gone.
     About 1,700 things around you in Regent's Park (was 700) in ~65 draw calls.
   - **Fully vegan places stay, with their names** (owner): the one exception to "no real businesses". Only `diet:vegan=only` counts: a coffee chain with
     oat milk (`diet:vegan=yes`) and organic shops are gone.
   - **A loading card** (owner's idea) while the map around you loads: at least 0.7 s, 7 s at most.
   - **Loading and reloading in small pieces** (owner: "not super frequent and harsh"):
     - The wildlife is made in **chunks** of 280 m, nearest first, a few milliseconds per frame. A chunk is kept while you're near it. Before, everything was
       made again every 40 m or 15 s, in one frame. Dusk or rain now spreads outward from you over about half a minute.
     - **Nothing pops:** new things grow out of the ground, what leaves shrinks away, light beams fade.
     - Map tiles come four at a time, nearest first, are read in pieces, and stay a while after you've left them.
     - The loading dot only shows while there's little around you yet.
     - Walking through Regent's Park the slowest frame took 6 ms (was 90 ms, when tiles arrived); on a fast Mac.
   - **Places from the map's tiles** come from the same fixed-zoom tiles as the biomes now, not from what happens to be on screen, so everyone sees
     the same ones. `TilePoiSource` is gone.
   - **Performance:** looking up the ground is about 20 times faster (a polygon's edges are sorted into bands), and what lives at a spot is remembered.
   - **Golden:** 25 cases (new: `openLand`; `spawns` and `drawing` changed on purpose).

17. **Build 17: the collection, on film (23 Dec 2026):**
   - **Everything you've met, as film** (owner): the bag opens full screen on your own photos, in strips with sprocket holes and numbered
     frames. Three views: **My photos** (newest first), **Region** (all that lives in a part of the world, met or not; a list shows how far you
     are in all six) and **Here & now**. Chips narrow each of them down to one group. What you haven't met is a frame that isn't developed: its
     shape, how rare it is and where to look. It replaces the sticker book.
   - **A page for every species** (owner): your photo as a print, and under it the film of its six looks (five colours and the shiny). One
     photo per look, the best one, so nothing is in there twice. With it: when, where, the weather, the shot, the film, who walked with you;
     how big and heavy this one was, on a ruler; three facts, food, life span, family, how it's doing in the wild, how to find it; when it's about and
     whether it could be around you now; your history together; and a button to walk with it. Swipe across the print for the next look; the
     arrows step through the species.
   - **Every encounter has a size and a weight of its own** (`core/wildlife/size.js`), seeded like its colour: from Tiny to Giant, between the smallest and the
     largest a grown one gets. The card after a photo shows it too.
   - **Facts for all 159 species** (`data/wildlife/species-info.js`): drafted offline with AI, to be spot-checked.
   - **Photos are kept** on the device (`services/collection/photo-store.js`), about 50 KB per look. One that isn't there (from before this build, an animal
     you've only had in care, a browser that cleaned up) is taken again by the photo game's own camera, from the same side, in the same light.
   - **All menus redone in the same style:** full screen, tabs on top, each tab opening with the same kind of card; Care and Buddy show your
     photos. The map isn't drawn while a menu is open; walking still counts.
   - **At night** a photo is exposed longer: it shows more than the viewfinder did, so night photos aren't black squares.
   - **Low animals stay in sight:** grass and flowers around a lizard or a beetle grow lower; they used to hide it.
   - **Cleaner photos:** the puddle under a duck or a swan is whole (it was striped), and no coloured stains in a meadow close to the lens.
   - **Old saves** are brought up to date (`core/progress/old-saves.js`): the looks you had met keep their dates and get a picture.
   - **Debug → Tools → Add 60 test photos** fills the collection to look at it (Reset collection takes them out again, and your own).
   - **Golden:** 27 cases (new: `size`, `fieldGuide`; `skins`, `collection`, `passport` and `oldSaves` changed on purpose).

18. **Build 18: every animal looks like itself, and film packs to try out (24 Dec 2026):**
   - **A shape for every kind of animal and plant** (owner: "the correct and cool visuals for our animals"): 77 shapes instead of 36. A seal, a hedgehog and a badger were
     a fox in another colour, a dragonfly was a beetle, an owl a buzzard; now an owl has its face, a heron its neck, a kangaroo its tail. Plants too: poppies, dandelions,
     clover, ferns, water lilies, lichens. Twenty-one older shapes are redrawn (the songbird, the swan, the squirrel, the deer, the butterfly…).
   - **Its own colours** (`coat` in the catalogue, 117 species): a robin has a red breast, a blue tit is blue and yellow, a mallard has a green head. In another look only its main
     colour changes, so a golden robin keeps its red breast. The rest are right in one colour.
   - **Their icons** as well: on the map, in the menus, and on the frames of film that aren't developed, which now tell you who's still out there.
   - **Photos you already have are taken again** when the animal was redrawn since: the same photo, the new shape and colours.
   - **Film packs, a try-out** (owner: LIFE TCG and the joy of opening a pack): `tools/film-pack/`, outside the game. Tear open a foil pouch with a lost roll of film, pull out five
     frames, guess who's on the negative and watch it develop; five finishes from the history of photography, from colour film to a silver mirror. A frame of film as our
     collector's card. The research, the design and the decisions to make are in [FILM-PACKS.md](FILM-PACKS.md).
   - **The whole project on one page:** [PROJECT.md](PROJECT.md): the vision, how both apps are built, how work is done, the plan and what's still to decide.
   - **`tools/models.html`** shows every shape: from four sides, as a copy, on the horizon, with its icon and the species that share it.
     **`tools/film-pack/sheet.html`** shows every species in its own colours.
   - **Clean-up:** our own icons are one path each (`OWN` in `data/screens/icons.js`), which the Unity app now copies instead of redrawing them. What it takes to take a
     photo again is a rule now (`viewOf` in `core/collection/collection.js`), and "the nearest places" and the sun's height for a time of day are in one place each.
   - **Fixed in the collection, before it goes live:** a picture that's taken again shows the animal from the side you photographed it (it came back as a front view),
     and is taken again when only its colour changed; a dropped connection to the browser's storage no longer costs you the original; an old collection keeps
     its skins and shinies even when the browser was full; a postmark that gets its name later has the date of the photo.
   - **Fixed in the photo game:** the X right after a good shot no longer throws the photo away, it skips to the card. Clouds are soft all round; they had a straight edge at the
     bottom.
   - **Fixed in the menus:** the keyboard keeps working after a button disappears; tap an empty look again (or swipe) to go back to your photo; the arrows on
     a page you opened from the Buddy tab stay with species you've met; "Here & now" follows the hour and the weather; nothing runs under a notch on
     a phone on its side, and the first and last look are whole on a tablet.
   - **Fix:** what never moves (lichen, ivy, brackets) was filmed from inside in the photo game.
   - **No rule changed:** the same animals live in the same places and wait at the same snares and nets. All 27 golden cases pass. Three check more: `skins` what a species wears
     by itself, `collection` how a photo's view is saved, `passport` an area that gets its name later.
   - **Performance:** about 2,000 things around you in Regent's Park on a summer's day take 140 draw calls (85 in build 16) and 420,000 triangles (255,000), because up to 600 m
     every species has a paint of its own. The work per frame stays small at every zoom: 0.3–0.4 ms (was 0.2–0.3), on a fast Mac.

19. **Build 19: lost rolls of film (24 Dec 2026):**
   - **Film packs are in the game** (owner: "Build them in"), with the choices recommended in [FILM-PACKS.md](FILM-PACKS.md). Somewhere far away a photographer lost a roll of film. You find one at
     every 5th signpost and at the weekly goals (1, 1 and 2), or trade 500 pollen for one. Everybody has one to start with. Never for money, and they keep.
   - **Opening one** (Bag → Collection or Items → **Open**): choose where it was lost, tear the foil pouch along the line, pull the film out of its canister. Every frame is a negative first, with a
     clue: hold on to guess who it is, let go and it develops. At the end all five lie on a light table: pick one up, tilt it, turn it over. Always five different species, the best one last, and
     something new as long as there is. The odds are one tap away, the sound can be switched off, and it all works with keys and with less motion.
   - **Seen, not met:** a species from a roll is in the collection with its name, its facts and its frame, and counts as *seen*. No XP, it can't be a buddy, and the gem over it on the map stays until you
     meet one yourself.
   - **The collection is real film now:** every species is a frame with its portrait, on a backdrop of where you met it, on one of five kinds of film that say how rare it is: Colour film, Slide, Autochrome,
     Silver mirror and, for every shiny, Spectrum. A Perfect shot of yours goes one up, for good. Your own photo is large on the species page, with its frame against it: **Hold to the light** to tilt it
     and read its back.
   - **Pollen has a use:** a roll costs 500, and a frame you already had gives some back.
   - **Old saves** keep everything. Perfect shots from before count for the film they're on, and everybody finds one roll in the bag.
   - **The photo's border** is the same on all sides, on the card after a photo and on the species page. With its thick bottom it looked like a registered mark.
   - **Tools:** the try-out page of build 18 (`tools/film-pack/`) is gone: what it did is the game now (`js/core/film/rolls.js`, `js/render/film/`, `js/ui/rolls/`). **`tools/film.html`** shows every species on film, by group, look and
     finish. **Debug → Tools → Open 3 lost rolls.**
   - **Performance:** the film code loads the first time you open the bag (17 ms on a fast Mac), not at the start. The canvas you open a roll on exists only while that view is open; over twelve openings
     memory stayed flat.
   - **Golden:** 28 cases (new: `rolls`; `collection`, `fieldGuide`, `inventory` and `oldSaves` changed on purpose). The Unity app doesn't have this yet: [UNITY.md](UNITY.md).
20. **Build 20: both apps in step, on a stronger base (24 Dec 2026):**
   - **Owner:** a thorough check of both versions; the same structure and content in both; the web's rules as a solid base for what comes next; clean, fast, readable code; and documents that list everything.
   - **Fixed: the empty frame of film** (found by the owner in build 19). On the page of a species of which you have two or more looks, picking another look left only the colour of its frame. That
     look is on the page twice, large and in the strip of looks, and one `<img>` was used for both, but an element can only be in one place. `drawPage` (now `ui/base/page.js`) makes a copy when the picture
     is already there. **`tools/ui-check.js`** opens every page and every look and reports a picture that's missing, text that falls out of its box and buttons under each other: clean at five window sizes.
   - **What you may notice:**
     - Wikipedia no longer puts hotels, stations, barracks and offices on the map as nature stops while OpenStreetMap is slow: only articles whose name is the park, wood or lake itself.
     - Messages come one after the other, over open pages too, and stay clear of the photo game's hint. The hint while you pull the film is a dark pill, so it's readable on every frame.
     - The pictures in the middle of the screen are made first; one that couldn't be made is asked for again.
     - A picnic site or a cave without a name is called the same whichever source it came from. The names on your stamps are read within 2 km around you, instead of a quarter of a tile.
     - Eleven facts were reworded: as the clue on a lost roll they gave the name away.
     - You can finish an area from just outside it, and clearing it again takes new photos.
   - **Smoother:** where a symbolic scene stands is worked out once, a few per frame, instead of all hundred whenever anything changes: after a jump that took 30 ms at once, and the longest step is under 7 ms now (on a fast Mac). A
     film frame has one shader instead of one per finish. Drawing: 2.00 → 1.91 ms per frame, 115 → 110 draw calls.
   - **Everything both apps share is data or a rule now;** only drawing and the network are written twice:
     - new data: `data/world/atmosphere.js` (how the world looks by season, weather and light), `data/film/film.js` (backdrops, poses, studio), `world-labels.js` and `credits.js`, and you and the signpost as models in `models.js`;
     - new rules in `core/`: `atmosphere.js`, `colour.js`, `map-classes.js`, `tile-math.js`, `tile-biomes.js`, `place-cells.js`, `areas.js`. What the map's features mean is `CONFIG.MAP_CLASSES`: a change there asks for all
       places again by itself.
   - **The contract with the app:** 31 golden cases. The three new ones carry their questions with them: `tables` (one rule, many inputs), `stories` (a rule object lived through step by step, 28 of them) and
     `tile` (a whole map tile). A new row, story or step is checked in the app without writing any C#. `tools/mutate.py` changes the rules one bit at a time and lists what nobody would notice: 234 of
     2,465 changes, 638 before.
   - **`python3 tools/check.py`** checks everything that needs no browser in a second: imports, layers, unused code, whether species, models, icons and places fit together, the golden outputs, the documents.
   - **Documents:** [FEATURES.md](FEATURES.md) lists every feature with its code in both apps (and is checked: no file without a place), [CONTENT.md](CONTENT.md) lists every species, place, item and reward, made from the data.
   - **The app** has everything the web has now, except hills, a debug panel, buzzes and less motion: lost rolls, frames that shine, the place card, clearing, signposts and a buddy on the map, stamps for places, season and
     weather, places from OpenStreetMap. See FEATURES.md, "What still differs".
21. **Build 21: a photo is enough (25 Dec 2026):**
   - **Owner:** hide who an animal is until you're close; cut the tiny texts; what's missing about the species, something like Pokémon's types, tied to photography; let film teach respect; make pollen and the rest clear, and let what you
     earn fly without holding you up.
   - **Animals further away than your reach (100 m) are dark shapes.** You see that something is there and what it might be, not who it is; close by it shows its colours. Plants, places and your buddy's kind keep theirs. Once you've
     recognised one it stays that way. The popover at the top left shows which shapes are around. The distance is in the debug panel ("Know animals") and `RENDER.KNOW_M`.
   - **Two types for every species** (`data/wildlife/types.js`):
     - *what it does for nature*, ten roles: Bee café, Feeder, Pollinator, Seed carrier, Nibbler, Bug catcher, Hunter, Recycler, Home maker, Free. They don't beat each other, they help each other, round in a circle;
     - *how to photograph it with respect*, six ways that are modes of a real camera: Long lens, Fast shutter, Macro, Night, Portrait, Landscape. An animal that wants distance gets nervous sooner, a quick one moves its ring faster.
     - They're on the card after a photo, on the species' page, on every frame of film, in the photo game (the icon at the top left) and in the collection, where a tap on a role shows everybody who does the same.
   - **At ease:** a photo of an animal that didn't mind you, its heart green the whole time, pays more than coming close. The collection counts them. The berry is gone: you don't feed a wild animal for a photo. So is the white flash, and at
     night a photo is exposed longer instead, so you see on it what you hardly saw through the viewfinder.
   - **Under a photo are the camera's settings** (lens, opening, time), worked out from the animal, the light and the film: that's how you learn what they do. Film is called by its speed: 200, 800, 3200.
   - **The collection opens with your last photos on one strip** (36, a whole roll), as they came out of the camera, in place of the statistics. The round buttons filter by group and by role.
   - **Everything you carry has one use:**

     | | From | For |
     |---|---|---|
     | Film | stops, walking | photos |
     | Meals (new) | places where you free animals, vegan places, sanctuaries | a patient in your care: as good as walking 500 m |
     | Pollen | photos | fills the ring round your bag; at 500 it empties by itself and flowers open around you. 3 to 5 animals come to them, for half an hour |
     | XP | everything | the ring round your profile |
     | Lost rolls | walking, the weekly goals, every second level, the first captive place you free each day | opening |

     Berries, seeds and trading pollen for a roll are gone. In an old save every berry becomes a meal, and seeds and saved pollen become the lost rolls they could have bought (at most 10).
     Counted with the real rules: about seven rolls in the first week and five a week after that, for 15 km and 40 photos a week.
   - **What you earn flies in an arc** from where you got it to where it's kept, and that button counts up. It's yours at once, so nothing waits: tap something else and the show is over. Cards (a new level, a rescue) come when all is quiet.
   - **Every screen has one job** ([UI.md](UI.md)): with the same collection, seven pages went from 902 to 376 words. The profile from 59 to 25, your buddy from 61 to 20, a species from 283 to 100. Six sizes of type instead of 38, and nothing smaller
     than 12.8 px.
   - **Fixed, from build 20:** the map kept the colours it started with. Dusk, snow or rain that came later never reached the ground.
   - **Fixed along the way:** whether the sun is behind you is no longer a hint at night; the button to open a roll looks like a button; "48 m" isn't "48 M"; zoomed out, dark animals don't grow into blots.
   - **Guards:** `tools/ui-check.js` also counts the words on every page, finds type that's too small, and looks whether the map follows the light and the weather. `tools/check.py` refuses a seventh size of type.
   - **Golden:** still 31 cases; `collection`, `drawing`, `fieldGuide`, `inventory`, `oldSaves`, `photo`, `photoSession`, `progress`, `rescue`, `rolls`, `stories` and `tables` changed on purpose. New rules: `core/photo/exposure.js`, `core/wildlife/bloom.js`.
   - **Performance:** about the same per thing: 10 whole animals, 274 models and 1,906 far ones take 146 draw calls and 0.78 ms a frame on a fast Mac (build 20: 0.73 ms for 1,474).
   - **The Unity app** got this together with build 22.
22. **Build 22: wildlife from where you are (25 Dec 2026):**
   - **739 species instead of 159** (728 wild, 11 farm animals), in 128 shapes instead of 77, each in its own colours. Where most people live there are 100 to 200 to find; far islands and the poles have fewer, as in the real world.
   - **What you meet is really local, in rings** (`data/world/regions.js`, `core/world/regions.js`): your landscape and its climate, your country or its neighbours, your continent, the rest of the world. The nearer a species' home, the more often you meet it. 60 regions
     on the map, from Lapland to the Komodo islands:

     | Where | Of this landscape | Of this country | Of this continent | Everywhere, or brought by people | Rare visitors | In all |
     |---|---|---|---|---|---|---|
     | Rovaniemi | 48 | 22 | 74 | 27 | 5 | 176 |
     | Helsinki | – | 55 | 74 | 27 | 9 | 165 |
     | Amsterdam | 28 | 42 | 75 | 38 | 17 | 200 |
     | Barcelona | 32 | 29 | 76 | 37 | 6 | 180 |
     | New York | – | 39 | 41 | 49 | 13 | 142 |
     | Tokyo | – | 35 | 43 | 30 | 8 | 116 |
     | Sydney | – | 65 | 1 | 76 | 2 | 144 |

     In Lapland six encounters in ten are Lapland's own. Neighbours share a lot, so two players can compare what they have.
   - **Rare visitors:** one spot in a hundred can hold somebody who doesn't live there: a flamingo in Amsterdam, a snowy owl further south than usual, a crane on its way. Only in the seasons it really passes. 69 species do it.
   - **Winter is winter:** 40 species come for the winter only, and 54 leave it (gone south, asleep, under the ice). In Rovaniemi's midwinter there are reindeer, ptarmigans and Siberian jays, and no coots or robins.
   - **Plants share the picks:** they get four in ten wherever they live, so a winter night isn't all moss, and a summer meadow isn't all flowers.
   - **The collection by region:** pick any of the 60, by continent. It's in parts, from what lives only there to who was brought or passes by, and says how far you are with each. A species' page says where it's at home, and how it got to where you are.
   - **Lost rolls** have about 510 species from far away for somebody in Amsterdam (it was 42), and only what belongs on them: no squirrels on a roll from Southeast Asia because they live in China too, no sloths on one from North America.
   - **The whole library to review:** `tools/species.html`: every species with its picture, its facts, sizes, types and homes, by region on a map. A tick when it's right, a note when it isn't, and one button copies the notes. **Save as one file** makes a copy that works
     anywhere, without the game.
   - **Debug → Go to** lists every region, to see what lives there.
   - **What it costs:** a species is about a quarter of a kilobyte (compressed) and has no picture of its own; the four files of species and shapes are 225 KB together. The map is as fast as before: at any place only 60 to 90 different species stand around you.
     Counting the odds on a lost roll is ten times faster (110 → 10 ms).
   - **For agents:** AGENTS.md went from 498 to 150 lines. What it said about one subject is in `.claude/rules/`, and loads with the code it's about. How to test is in [TESTING.md](TESTING.md).
   - **Golden:** still 31 cases; all of them changed, because the catalogue did (version 5). New rows: `regions.*`, `spawns.pools`, `spawns.likelyNow`. New rule: `core/world/regions.js`.
   - **The Unity app has it too,** and everything of build 21: the same species in the same places, dark animals, the two types, At ease, flowers for pollen, the calm screens. It also has a debug panel now, to test it on a phone.
     How the two came together: [UNITY.md](UNITY.md#5-bringing-a-build-to-the-app).
   - **Sizes of 48 trees** were ten to a hundred times too small on their pages (metres where centimetres belong); fixed before anybody saw them, and `tools/check.py` looks at it now.
   - **Small things:** after a jump of more than 2 km the season, the regions and the weather follow at once (it took up to five seconds). An animal you only looked at on film no longer leaves its 3D model in memory. Your own region in the
     list counts what lives around you. Every other one shows its own species: the Arctic had exactly Lapland's, and Spain & Portugal the Mediterranean's, because their sample towns lay in both. No more hairlines in the foil of a pouch, and no more light between two frames of a lost roll. What the camera was set to no longer runs through itself under your last photos when you hold the phone
     sideways. Your flowers are still there when you open the game again: they wait for the map now, instead of staying away when it was slow. "An insect?", no longer "A insect?".
23. **Build 23: one style, and less of everything (25 Dec 2026):**
   - **One style for every screen: toys.** What you press is thick and round, and goes down when you press it; what's chosen stays down; what you only read lies flat. One yellow always says "you can do this now".
     Every page has a crayon of its own (Me purple, Walks blue, the collection green…), a species that of what it does, a place that of its kind. One round typeface (M PLUS Rounded 1c) in five sizes. A first version in flat black and white,
     as trail signs, was too stiff (owner). The rules: [UI.md](UI.md); why: [DECISIONS.md](DECISIONS.md).
   - **Easy to change, the same in both apps:** colours, corners and sizes are in `data/screens/theme.js`, what a button or a card is made of in `css/pieces.css`, the pictograms in `data/screens/icons.js`, the words in `data/screens/words.js`, and the app's are made from those. `tools/style.html` shows every piece in every crayon, with a
     knob for each number.
   - **Less on every screen.** What you need to play is large. Everything else is folded up under two or three words: facts about a species, where and when to look, how you took a photo, what a place is, the month, your badges, what an item is for. It stays
     open where you opened it. A species' page opens with 29 words (it was 100), Care with 29 (65), Items with 24 (47).
   - **Search and filters in the collection,** as in Pokémon GO: type a name (`fox`), or words that mean something, put together with signs: `birds & rare`, `night, dusk`, `!common`. The buttons under the field write those same words. One more button has all
     filters (kind, rarity, what you have of it, looks, season, time of day, land, role, camera) and the order your film lies in: newest, A to Z, rarest. Half a word will do, and it suggests the rest.
   - **Two views instead of three:** *My film* and *Around here*. What was *Here & now* is the filter **Now**. A new player starts on *My film*, with a lost roll to open.
   - **Zoom with one finger:** tap, tap again and hold, then slide: down comes closer, up shows more, as in Google Maps. A double tap comes one step closer. In demo mode you start to walk 0.3 s after a tap, in case it was the first of two.
   - **On the map** who's in reach and what to do are one sign now, with the film you have left only when it's five or fewer. **A place** has the colour of its kind, and its lock opens when you've held it long enough. **After a photo** there's the photo, a name, what you got and **Keep it**. In the **photo game** the camera's mode is said once, by a hint, instead of by an icon that's always there.
   - **Moved:** your last photos, from the collection to your profile; how far you've walked in all, from there to the badges on *Walks*. **Gone:** the line under every type, the round group buttons, "the two of you" and "more about it" as text you had to scroll past, the shapes in the *Now* card (it opens the collection
     on what's out now instead).
   - **Fixed along the way:** a picture you asked for while others were being made could stay away until you scrolled; words ran on under the round buttons of a species' page; a farm animal's page told you how to photograph it, which you never do; on a phone
     on its side the hint in the photo game lay over the animal, and the button of a card fell off the screen; "New stamp" lay over the numbers of what you'd just got (it waits until they're gone); butterflies and lizards came out to bask on a sunny day in winter; with your location blocked, the yellow button
     was the one that couldn't work; and a page that was drawn again while you walked could miss your tap, which waits now until your finger is gone.
   - **Guards:** `tools/check.py` looks whether every size of type is one of the five, every colour comes from the theme, every word can be read on its colour, every pictogram the code names is there, everything has a crayon, the app can make every piece, and every search word means one thing.
     `tools/ui-check.js` also counts yellow buttons and tries every filter; the budgets of words went down by a third.
   - **Golden:** still 31 cases; `fieldGuide`, `stories` and `tables` changed on purpose. New rules: `core/collection/search.js`, `core/map/tap-zoom.js`.
24. **Build 24: a structure to grow in (26 Dec 2026):** nothing you should notice while you play.
   - **Fourteen parts, the same everywhere.** Every layer (`core`, `services`, `render`, `ui`, `app`, and `data` and `config`) has a folder for each part of the game it does something for: world, map, wildlife, places, photo, care, walking, film, progress, collection… The app has the same ones. So what
     belongs to wildlife is in the folders called `wildlife`, and [FEATURES.md](FEATURES.md) goes through the parts: what each does, and where to add a species, a place, an item, a page. 183 files moved; `config.js`, 883 lines, is nine files now.
   - **No knots.** The features called each other in circles, so none could be read or changed by itself. Now who has news says so, and the map, the HUD and the menus listen. No two files need each other any more, also not by a detour, and the rules of a part only use those of the parts before it.
   - **Less of everything:** what nothing used is gone, what was written twice is written once: the frame around every screen (`ui/base/overlay.js`), the menus' pages as one table, the layers of the map as one list in the config for both apps, the edge printed on film. The app went from 41,000 to 34,500 lines, its tests to
     half, and it lost 31 MB of an animal pack that nothing used. The web was tight already: 600 lines less, without the content.
   - **The rules' questions are by part too:** `tools/golden/<part>.js` and what they answer in `<part>.json`, twelve files instead of 31 cases in four. Most of the app's tests ask them by name, so a new question needs no C# any more.
   - **Guards:** `tools/check.py` also stops at a file outside the parts, a circle, a rule that uses a later part, a name nobody made (that once kept the game from starting), a setting nobody reads, a function nobody calls, a part that's missing from FEATURES.md, or a file it names that isn't there.
     Adding content, it names each step you forgot (a species without facts, a stop without an icon, a model or a colour, a filter that asks nothing) instead of only failing.
   - **Fixed along the way:** what a walk paid was saved up to two seconds later than you got it, so closing the game right then could lose it; it's saved at once now. A stop without wildlife around it showed one lone dot in the sign. In the app five tabs of the menus had an empty yellow badge.
   - **Gone, because nothing asked for it:** `Progress.coolingDownCount`, the hemisphere in the world's context, the count of shinies in the totals, `CONFIG.DEBUG`, two settings of the map, and four pictograms that were there under two names (208 now).
   - **Golden:** the same answers, sorted by part. On purpose different: `photoRewards` says only `xp` and `pollen`, `totals` only `photos` and `atEase`, how far you are `met` and `total`; new rows for hints, the colours of print on film, and the grid.
   - **Documents:** the README is a third shorter, FEATURES.md goes by the same parts and says for each how to add to it, and what agents read says where things are now.
25. **Build 25: calmer, clearer, quicker (26 Dec 2026):** the web only. The app is still at build 24, until the owner is happy with how this looks and feels.
   - **Colours from a walk.** The crayons were bright as plastic, and fought each other. Now they're painted wood: leaf and moss, gold and amber, a dark auburn, a dusty pink, bramble, heather, a river and a lake, on cream instead of white. All about as strong as each other, so none of them shouts, and your film
     and the animals are the brightest things there are. Words on a dark one are cream, on a light one ink. The land, what stands on it, the photo scene and the app's icon came along; what's *on* film didn't change.
   - **Rings you can trust.** The target is drawn to scale: what you see of it is what counts. Gold in the middle is Perfect, green on both sides of it Sharp, its pale edges Clear, and a better film makes it wider before your eyes. The ring is cream with a dark edge, so you see it on grass, on snow and on the target, and turns gold when it's on the gold. Put your finger down and it
     stops where you saw it: that's the shot. After a miss it stays there for a moment, in red, so you see how far off you were. It used to breathe on under your finger, and the target was a dashed line that said nothing about how wide it was.
   - **You see which film is in the camera:** a canister in the colour of its film (200 amber, 800 blue, 3200 purple) with what's left sticking out; tap it for the next kind. As you take the photo, a strip of that film closes round the animal. Its canister is beside the photo afterwards, and the same colours are in *Items*.
   - **Swipe through the menus:** from tab to tab, and from species to species. The page follows your finger with the next one right beside it. On a computer with the mouse or two fingers on a trackpad; the tabs, the arrows and the keys still work. A look of a species you choose by tapping its frame.
   - **A lost roll never waits, and always develops.** A frame takes 0.7 to 1.3 seconds (it was 1.7 to 2.9), and begins when you see it, also with your finger on it. One pull is one frame, also when the last one is still on its way. Go as fast as you like, or press **Show all**: whatever is still a negative develops on the light table.
   - **New finds wear a golden flower** with one word, *New*, or *Finer* for a better print of one you had: on the light table, and on your photo of a new species or look. It took the place of a red pencil ring, that looked amateurish (owner).
   - **Fixed along the way:** the last frame of a roll could stay a negative for good, and one you left too early didn't develop until you came back to it; to the next species and back again could end somewhere else, because the list was sorted again at every step; every place showed a small dot on top of its disc; "320 m" broke over two lines on the smallest phone.
   - **Guards:** `tools/ui-check.js` swipes through every tab and between two species, opens the card of a place of every kind, and measures of every word and pictogram whether you can tell it from what's behind it. That found pictures on dark colours that were nearly gone.
   - **Golden:** `photo` (a finger that holds the ring and lets go of it, a ring that stands still after a miss) and the colours in `world`, on purpose. No rule about what a photo pays changed.
26. **Build 26: a photo you feel (26 Dec 2026):** the web only; the app is still at build 24. The owner: the circle "still doesn't feel very satisfying"; make rare and strong ones harder, find our curveball and our berries, "easy to figure out but hard to master".
   - **The ring's colour says how hard it is.** Green: it will come out sharp. Gold, orange, red: less and less likely. It starts with how rare an animal is and **how shy**: bold, curious, careful, shy or very shy, by its name on the screen. The shyer ones come as your level goes up, live in the wild rather than in a town, and pay up to 1.8 times as much. Everything that is good
     photography makes the ring greener before your eyes: a calm heart, faster film, the sun behind you, a pose it strikes.
   - **A steady beat.** The ring closes in on the line at one pace, like a heart, and again. It doesn't slow down near the middle any more (owner: that "might be throwing off my capture"). A tap is **Good**, **Great** or **Perfect** (they were called Clear, Sharp and Perfect).
   - **By hand, our curveball.** Put a finger on the ring and turn the lens all the way round: it clicks, fills with gold, and the world behind the animal melts away. Let go when the ring lands. That's harder to time, but 1.7 times surer, with a bonus of its own, and the photo is another one: the animal sharp in a world out of focus.
   - **Scents, our berries.** Photograph a plant and you take some of its scent along. Use one, and an animal smells the place instead of you: it calms down, minds you less and soon looks up. Nothing is fed and nothing is lured.
   - **The photo develops on its film**, step by step: clearer, clearer, sharp, with sparks. Or it turns out that the animal moved, and you read what would have helped most. This took the place of "Startled!": it isn't scared of you, it just didn't hold still.
   - **Every film has a use.** Film 200 pays a fifth more, for a green ring in daylight; 800 and 3200 make every ring greener, most of all in the dark.
   - **It sounds, and has a switch:** the shutter, the clicks of the lens, the steps of developing. On **Me** you turn all sound on or off (it could only be done with a lost roll open).
   - **Newest first is newest first:** in *My film* a species comes to the top with every photo you take of it and every look you find, and its frame shows that look. It went by the day you first met it (owner: "should count as newest").
   - **How shy it was** is with your photo, on its page.
   - **What it does to the rest** (simulated, 2,000 animals as they come): a beginner needs 1.7 films for a photo, a regular player 1.4, a good one just over 1; a photo pays 20 to 30 % more XP and pollen than in build 25, and some 40 % more to who is good at it.
   - **Fixed along the way:** "Too soon" was cream on cream; three bonuses ran off the screen, and lay under it on a phone on its side; a tip could come up over your photo, and on a phone on its side over the ring; when a picture was made again, a hopping bird hung in the air above its shadow.
   - **Golden:** `photo` (nearly all of it), `wildlife` (how shy), `collection` (newest), `progress` and `walking` (scents, films, what a buddy does), on purpose.
   - **Not built, a plan:** [CONSERVATION.md](CONSERVATION.md), how the game can teach what threatens the animals around you and what helps.
27. **Build 27: draw a circle, and the animals first (26 Dec 2026):** the web only; the app is still at build 24. The owner: no ring on the screen to turn by hand, but draw a circle that gets a grade; facts only "for the curious few"; the game is about cute, quirky animals, rare finds and getting further.
   - **Draw a circle round it** instead of tapping, and it's graded against a perfect one: 91 %. The rounder, the surer and the more it pays. It's never a miss: an okay circle beats a Great tap, also when its timing is off; a really bad one is worse than any tap that lands; and one that closes just as the ring lands is surer still. A line follows your finger in the colour of how
     round it is, and jumps into the perfect circle as it closes. A hand shows you how, once each time you play, until you've done it. It took the place of turning the lens, and a good circle still melts the world behind the animal away.
   - **Every kind of animal has a quirk.** An owl tilts its head, a robin hops, a duck shakes itself, a hedgehog puffs up, a fish leaps. You see it on the map once you know who it is, your buddy does it when you stand still, and in a *moment* you can catch it on your photo.
   - **Rare is something to be happy about.** A slim gold light stands over something rare long before you know what it is. The map's sign and the photo screen show how rare it is with four diamonds, and *Rare!*, *Very rare!* or *Shiny!* greets you with a few notes.
   - **A shot list for every species:** at ease, a moment, a close-up, good light, a circle, on the beat (three of them for a plant). Six pictograms on its page and on the card after a photo; tap one to read how. All of them, and its film gets finer for good. What you had already counts.
   - **The card after a photo** says how rare it is, who it is, what you got, and one thing you're getting further with: how much you've met of what lives around you, or the shot list.
   - **Me** shows your twelve finest finds, and your best circle.
   - **Reading is for who wants to.** Everything there is to know about an animal is in *Field notes*, folded up at the bottom. New in there: for the 131 species that aren't doing well what goes wrong, and in the same line what helps. Nothing about it ever comes up by itself.
   - **Fixed along the way:** the page of a species that only ever visits (the leopard seal) said *At home in*, and then nothing; `ui-check.js` counted the words of folds it had opened itself.
   - **Golden:** `photo` (circles, shot lists, moments), `wildlife` (quirks), `film` and `collection` (finer film for a full shot list, finest finds), `map` (lights), `progress` (circles drawn, the best one), `base`, on purpose. `totals` counts `species` and `atEase`.
   - **Written down:** what comes first on a screen is a rule now ([UI.md](UI.md#what-comes-first)); what to add next is in [PROJECT.md](PROJECT.md#7-the-plan).
28. **Build 28: room to draw, pairs, and a wild corner (26 Dec 2026):** the web only; the app is still at build 24. The owner: drawing a circle is good, but the sun and the zoom get in its way; do a lot more with pairs; tag a species to look out for; a lure that suits this game; look after the older parts; upright only, and a photo screen that isn't too busy.
   - **The picture is yours to draw on.** Walking round the animal and coming closer have a wheel each, at the bottom under your thumbs. Turn one until its lamp lights up: the sun is behind you, or you're close enough for a close-up. The rest of the screen got quieter: one small bar with its name, how rare and how shy it is, and its heart on the ring's own line.
   - **Pairs.** 82 times two species that belong together: a jay and its oak, a waxwing and its rowan, a hoverfly and the wasp it only looks like. A third view in the collection, where each is a riddle: with one half found you hear where and when to look for the other, not who it is. Put them together, and you hear why they're a pair, and get XP, a lost roll and enough pollen for a wild corner. What you photographed before counts. A page, a photo's card, the bag's number and *Me* all know about them.
   - **Look out for a species,** three at a time, from its page or from half a pair. The nearest one gets a blue light, all of them a pin, and a button on the map says how far it is and turns you there.
   - **A wild corner** is what pollen is for now. With 1,000 of it you choose a spot, flowers open where you stand, and for half an hour animals walk in one by one; who you look out for comes first, if it lives there and is about now. The card says how likely that is before you decide. No food, no calls. It took the place of flowers that opened by themselves.
   - **Upright only.** Every screen fits a phone from 320 wide to a tablet of 820, and a phone on its side gets a card that asks you to turn it back. On a computer it stays playable.
   - **The sky in a photo** is smooth: no more coloured stripes and squares round the sun. And its clouds are clouds, with an edge and a dark side: the old ones looked like the sun, where the sun wasn't.
   - **The older parts, looked at one by one:** the tropics have no winter any more (nor an autumn or spruces in their photos), palms stand where it's warm, and a note is only there where it's true. Your buddy gives pollen instead of meals and senses the other half of its pair; green stops give pollen too. A place in Care or Stamps is a button that turns the map there, and so are the numbers on *Me*. The same animal comes less often twice to a cleared area.
   - **Fixed along the way:** a file that didn't arrive left half a game, or a message that your phone can't show 3D (it loads again now, and says what's wrong); the error screen ran off a narrow phone; an animal that roams or walks in beside a lake went through the water; a night animal met by day came with a tip for the dark; numbers of things that no longer exist stayed in your save.
   - **Cleaner:** no layouts for a phone on its side, one way to list the nearest places, one answer to *can it be met now*, nothing left that nothing uses. `check.py` wants a source for every pair ([PAIRS.md](PAIRS.md)).
   - **Golden:** `collection` (pairs, looking out), `wildlife` (a wild corner instead of the flowers, guests that walk in and are less often alike, *can it be met now*), `photo` (a stroke is a circle or nothing, hints), `world` (no winter in the tropics, notes, hills), `walking` (what a buddy senses), `progress` (a wild corner, old saves) and `care`, on purpose.
   - **Written down:** the reasons in [DECISIONS.md](DECISIONS.md), what comes next in [PROJECT.md](PROJECT.md#7-the-plan).

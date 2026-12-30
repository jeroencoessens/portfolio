# GeoSpotter: history

One entry per build, newest last. `BUILD.number` in `js/version.js` is the number in the debug panel's header.
Older entries describe things that may have changed since. How it is now: [AGENTS.md](../AGENTS.md) and `.claude/rules/`. Why: [DECISIONS.md](DECISIONS.md).

1. **Phase 1 research + MVP:**
   - Places from Overpass and Wikipedia on a MapLibre and three.js map, a GPS filter, a sim mode and a debug panel.
2. **Pro-animal theme + field-test tooling:**
   - Points and liberation, places from map tiles, presets and search, terrain, a GPS log and an installable web app.
3. **First phone test → polish:**
   - Less GPS jitter, performance sliders, a transit overlay, a new HUD and a no-cache dev server.
4. **Living world (3 Dec 2026):**
   - A new Pokémon GO-style camera. Biomes, seasons, climate, day and night, and weather colour the map.
   - Seeded wildlife in natural areas (139 species), an observe mini-game, a field guide and a walking log.
5. **Pokéstop loop + 3D wildlife (4 Dec 2026):**
   - 3D wildlife models, and a camera that tilts as you zoom.
   - Visit stops for film, berries and seeds. XP and levels. Clearing a nature stop brings roaming animals.
6. **Feel + feedback (4 Dec 2026):**
   - Clear, Sharp and Perfect shots, three film tiers and pollen. A new context menu. Snow, ice, rain and weather skies.
7. **Movement rewards + cleanup (4–5 Dec 2026):**
   - Buddy, trail markers, weekly goals, calendar, badges, and rescue and recovery.
   - `main.js` split into `js/app/`.
8. **Feel, places, photos, landmarks (5–6 Dec 2026):**
   - Full-screen place card and photo game. Bigger captive places and sanctuaries with light beams. Reach of 100 m.
9. **Build 9: stamps, credits, a clean structure (6 Dec 2026):**
   - Place stamps and area postmarks, in Bag → Stamps.
   - A build number in the debug panel. Credits moved off the map.
   - Code split into one module, config group and stylesheet per feature.
10. **Build 10: plants, an easy spin, the PWA status bar (7 Dec 2026):**
   - Plants are studied in a calm photo mode: no blur, escape, nervousness or berries.
   - Any short swipe across a stop's disc claims it.
   - In the home-screen app the map runs under the status bar.
11. **Build 11: the photo game polished, status bar, quiet Overpass, a copyable log (7 Dec 2026):**
   - Photo game: a target ring, biome scenery, sky and sun, a developing polaroid, and drag direction reversed.
   - The status bar follows the map's top colour.
   - More reliable place loading, without pop-up messages. Debug › Log records the console and can copy it.
12. **Build 12: a fuller map, more wildlife, a sturdier codebase (8 Dec 2026):**
   - The map draws three times further, and far pins no longer vanish when you zoom in. More wildlife, especially in towns.
   - Fixed: rewards were lost when the app closed before their card.
   - Game rules moved into `core/`, checked by golden cases that the Unity app can share.
13. **Build 13: Unity-model species, a calmer photo screen, collectible skins (10 Dec 2026):**
   - Nine new species.
   - The animal stays put while you photograph it. Circling it fast makes it nervous and can startle it.
   - Five colour skins per species and a rare shiny. The collection saves which you have.
14. **Build 14: one close button, the nervousness meter, a seasonal photo backdrop (11 Dec 2026):**
   - One close button at the bottom centre of menus, place card, photo game and context popover.
   - A nervousness meter in the photo game.
   - Photo backdrops follow biome, season, weather and time of day.
15. **Build 15: real models everywhere, rescue places everywhere, a full clean-up (22 Dec 2026):**
   - Every place, animal and plant up to 1,200 m is a 3D model instead of a dot.
   - More rescue places: symbolic scenes and verified factory farms. Butcher shops and company names are gone.
   - 11 farm animals, met only as patients. Three care slots and at most 8 patients.
   - A place has one id whichever source it comes from. Old saves are renamed once.
   - All models are data for both apps. Photo game state moved to `core/`.
16. **Build 16: open land only, a horizon full of life, smooth loading (22 Dec 2026):**
   - Nothing stands in water or on closed ground such as military land, railways or schools.
   - Things are drawn to 2,400 m, with low-poly models far away instead of pins.
   - Only fully vegan places count, shown with their names.
   - A loading card, wildlife made in small chunks, and things grow in and shrink away instead of popping.
17. **Build 17: the collection, on film (23 Dec 2026):**
   - The bag shows your photos as strips of film, replacing the sticker book. A page for every species, with facts.
   - Every animal has its own size and weight.
   - Menus are full screen, in one style.
   - Photos are kept on the device. Old saves keep their looks and get pictures.
18. **Build 18: every animal looks like itself, and film packs to try out (24 Dec 2026):**
   - 77 shapes instead of 36, in species' own colours, on the map, in icons and in photos.
   - A film pack try-out outside the game, in `tools/film-pack/`. New: `tools/models.html`.
   - Fixed: a full browser or dropped storage connection could lose original photos, skins or shinies.
   - Fixed: closing right after a good shot threw the photo away.
19. **Build 19: lost rolls of film (24 Dec 2026):**
   - Find lost rolls on walks, or trade pollen. Each develops five species, counted as seen, not met.
   - The collection shows each species on one of five film finishes.
   - Old saves keep everything, earlier Perfect shots count, and everybody gets one roll.
20. **Build 20: both apps in step, on a stronger base (24 Dec 2026):**
   - Fixed an empty film frame on species pages and nature stops that were really hotels or offices.
   - Everything both apps share is now data or a rule in `core/`.
   - New tools: `tools/check.py`, `tools/mutate.py` and `tools/ui-check.js`.
   - The Unity app has almost everything the web has.
21. **Build 21: a photo is enough (25 Dec 2026):**
   - Animals beyond your reach are dark shapes until you come closer.
   - Every species has two types: its role in nature and how to photograph it with respect.
   - A photo of a calm animal pays more. Camera settings show under each photo.
   - Berries and seeds are gone; meals help patients, and full pollen opens flowers. Old saves are converted.
   - Rewards fly to where they are kept without holding you up. Screens have far fewer words.
22. **Build 22: wildlife from where you are (25 Dec 2026):**
   - 739 species instead of 159, in 60 regions. The closer a species' home, the more often you meet it.
   - Rare visitors, and species that arrive or leave for winter.
   - The collection can be browsed by region.
   - New: `tools/species.html` to review species. Agent notes split into `.claude/rules/`.
   - The Unity app got this and build 21.
23. **Build 23: one style, and less of everything (25 Dec 2026):**
   - One toy-like style on every screen, with a colour per page. Extra text is folded away.
   - Search and filters in the collection. Two views: My film and Around here.
   - Zoom with one finger: tap twice, hold and slide.
   - Theme, icons and words are data shared with the app.
24. **Build 24: a structure to grow in (26 Dec 2026):** nothing you should notice while you play.
   - Every layer has a folder for each part of the game. Features report events instead of calling each other.
   - `config.js` is nine files, and golden questions are sorted by part.
   - Unused and duplicate code is gone.
   - Fixed: closing the game right after a walk could lose what it paid.
25. **Build 25: calmer, clearer, quicker (26 Dec 2026):** the web only.
   - Calmer colours across the game.
   - The target ring is drawn to scale and stops when you touch. A film canister shows which film is loaded.
   - Swipe between menu tabs and between species.
   - Lost rolls develop faster, with Show all. New finds get a golden flower.
26. **Build 26: a photo you feel (26 Dec 2026):** the web only.
   - The ring's colour shows how likely a sharp photo is. Animals have levels of shyness, and shyer ones pay more.
   - The ring closes at a steady pace. Turning the lens by hand makes a shot surer.
   - Scents from photographed plants calm an animal.
   - The photo develops step by step. New sounds, with a switch on Me.
   - Newest first in My film now follows your latest photo of each species.
27. **Build 27: draw a circle, and the animals first (26 Dec 2026):** the web only.
   - Draw a circle round the animal for a grade. This replaces turning the lens.
   - Every kind of animal has a quirk. Rare ones have a gold light and diamonds.
   - A shot list for every species; completing it gives finer film. Me shows your finest finds and best circle.
   - Field notes, folded at the bottom of a species page, include threats and what helps.
28. **Build 28: room to draw, pairs, and a wild corner (26 Dec 2026):** the web only.
   - Two wheels in the photo game move around and closer, leaving the picture free to draw on.
   - 82 pairs of species that belong together, with rewards. Earlier photos count.
   - Look out for up to three species.
   - A wild corner: spend pollen to bring animals to a spot. It replaces automatic flowers.
   - Upright screens only, from phones to tablets.
29. **Build 29: everything has a use (27 Dec 2026):** the Unity app has builds 25 to 29 too.
   - Care holds six animals, and all of them recover. When it's full, a sanctuary takes the next one. No more foster places.
   - Meals come only from places where animals are helped, and count for 1 km. Signposts give film. Levels, weekly goals and clearing give simpler gifts.
   - Scents need a Great or Perfect photo of a plant. Best friends calm every animal. A bike counts half from 15 km/h.
   - The bag says where each thing comes from. *At ease* on your profile counts species, like the list behind it.
   - What stands around an animal in a photo has the right colours at dusk, and far hills lean back. Guests of a wild corner walk round you, not through you.
   - *Photograph* fits in its button on narrow phones, and every clue on a lost roll makes sense by itself.
   - Old saves are tidied up once. Comments and documents only say what's true now. `tools/economy.js` counts the economy.
30. **Build 30: stops for everyone, a shop, and facts first (28 Dec 2026):** the web only.
   - Film boxes: stops of our own along paths and streets, everywhere, also when no map server answers.
   - More wildlife in dense cities: an animal whose spot is built over finds open ground close by.
   - A shop in Items: pollen buys film and meals. A plant pays two and a half times as much pollen. What doesn't fit in your bag becomes pollen.
   - Every film that comes to nothing makes your next photo of that species surer.
   - Species you photographed yourself can be seen in 3D, on their page: turn them round, tap them.
   - After a photo and on a species' page a fact and where it lives come right after the name. The page has three tabs: Facts, Photos, You two.
31. **Build 31: easy to read, day and night (30 Dec 2026):** the web only.
   - Nights and evenings are moonlit instead of grey: grass stays green, water blue, and in town the streets are lit. Paths, streets and the dark shapes of animals stand out from the ground in every season, light and weather.
   - What stands on the map is brighter than the ground at night, and fades into the haze far away. Gold rings have a dark rim.
   - At night a photo looks like what you saw through the camera.
   - The sign on the map says who it is, in large letters; a pictogram says what a tap does. Every name fits.
   - Pictograms, numbers and arrows instead of captions on Me, Buddy, Walks, Items, Care, Stamps, the collection and the cards.
   - Fixed: after dark, streets kept the colours of the day. A bird or frog that leaps keeps its head in the photo.

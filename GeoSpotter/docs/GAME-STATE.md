# GeoSpotter: current state, content, and how to improve the experience

**Snapshot:** 24 Dec 2026, build 19 (the build number is in the debug panel header), the web version: played in demo mode at a desk and in GPS mode outdoors. This document lists what exists today, how much content there is, where the gaps are, and a step-by-step way to investigate and improve the experience. The vision, the plan and the state of the app are in [PROJECT.md](PROJECT.md), how the code is organised in the [README](../README.md).

**Verification:** everything below was checked in a desktop browser at phone size with simulated input. The owner plays each build on a phone; what isn't confirmed there yet is listed in AGENTS.md, "Open threads".

---

## 1. The experience today, step by step

1. **Intro:** a card with four lines of what the game is, "Use my location" or "Explore in demo mode", a privacy note and the data credits. Then a short loading card ("Waking up the wildlife…", 7 s at most).
2. **The map:** a tilted, stylised 3D map around you, coloured by biome, season, weather and time of day. Pinch zooms along one curve, from the horizon to a bird's-eye view. Drag spins the world.
3. **What's around:** everything within 2,400 m is its real low-poly model, in its own colours (simpler from 600 m on), on open land only: never in water, on military land, at a prison or police station…
   - animals and plants in natural areas, and a small crowd around every stop;
   - stops (trees, pines, ponds, peaks, hearts, sprouts, fountains);
   - rescue places with a **light beam**: zoos and enclosures, factory farms, symbolic scenes, sanctuaries (pink). About three symbolic scenes within 500 m, wherever you are.
4. **In reach (100 m; farms 250 m):** things you can act on turn gold with a bobbing chevron, and a pill plus one button appear at the bottom: Observe, Study, Visit (×N when several stops wait), Liberate, Rescue or Bear witness.
5. **Tap a place:** it opens full screen. Stops: swipe across the disc. Rescue places: press and hold. Symbolic scenes say that they're symbols. Out of reach, the card says how far it is.
6. **Tap an animal in reach:** the **photo game** opens full screen: tap anywhere when the rings meet; Moment, Close-up and Good light are bonuses to discover; a card shows your photo, the species, a fact and the rewards.
7. **Rewards:** items and XP fly as bubbles into the bag and profile; bigger moments (level up, rescue, goodbye, weekly goal, bond level) each get one card.
8. **Walking:** a signpost every km, a buddy that collects hearts, patients that recover with your km, weekly goals as pips under the profile button.
9. **A lost roll of film:** one in the bag to start with, then every 5 km, at the weekly goals or for 500 pollen. Choose where it was lost, tear the pouch, pull out five frames, guess who's on the negative, look at them on the light table.
10. **Menus:** full screen. Bag (Collection, Items, Care, Stamps) opens on your collection, as film; a tap on a frame opens that species' own page. Profile (Me, Buddy, Walks). And the small Context card (season, time, weather, region, what's out now, credits).

---

## 2. Feature inventory

Status: ✅ works in the browser · 🟡 works, needs tuning or a phone test · ⬜ designed, not built.

| Area | What exists | Code | Status |
|---|---|---|---|
| **Camera** | Pokémon GO-style rig: turntable drag with inertia, pinch on a zoom ↔ tilt curve, sensitivity sliders | `render/map-view.js` | 🟡 |
| **Location** | GPS with a Kalman filter and display spring; demo mode; teleport and search; GPS log export | `app/location.js`, `core/position-filter.js` | 🟡 |
| **World look** | Biome palettes × season × daylight × weather; snow and frost by temperature; 3D rain and snow; relief | `render/map-style.js`, `app/environment.js` | ✅ |
| **Real models everywhere** | Full models close by, lighter copies up to 600 m, low-res ones up to 2,400 m; 30 or 60 frames a second by need | `core/render-set.js`, `render/map-objects.js` | 🟡 frame rate on a phone |
| **Animals that look like themselves** | 77 shapes with an icon each; 117 species have a coat of their own colours | `data/models.js`, `data/catalog.js` | ✅ |
| **Open land** | Nothing in water or on closed ground; stops and water life on the bank | `core/open-land.js`, `services/biome-map.js` | 🟡 as complete as OpenStreetMap |
| **Places** | Nature and animal places from OpenStreetMap (Overpass), map tiles and Wikipedia; one id per place | `services/poi-*.js`, `core/places.js` | 🟡 Overpass is slow or down at times |
| **Rescue places** | Captive places, verified factory farms, ten kinds of symbolic scenes, sanctuaries; beams; press and hold | `core/scenes.js`, `core/farms.js`, `core/rescue.js`, `app/rescue-places.js` | 🟡 density, and how the symbols read |
| **Wildlife** | Seeded spawns (same for everyone), five colour skins, shinies, roaming animals after clearing an area | `core/spawns.js`, `core/skins.js` | ✅ |
| **Photo game** | Clear / Sharp / Perfect; Moment, Close-up, Good light; nervousness; startles; film types; berries; a seasonal diorama; plants are studied | `core/photo-session.js`, `ui/photo/`, `render/photo/` | 🟡 balance and feel on a phone |
| **Collection** | Every species as a frame of film that says how rare it is: My film, Region (six, with progress), Here & now; group chips; hints for what you don't know | `core/field-guide.js`, `ui/tabs/collection.js`, `ui/film.js` | 🟡 feel and speed on a phone |
| **Species pages** | The best photo of each of six looks, with its frame to hold to the light; where, when and how; size and weight; facts, status, how to find it; your history with it | `core/collection.js`, `core/size.js`, `data/species-info.js`, `ui/tabs/species.js` | 🟡 the facts need a spot check |
| **Stops and clearing** | Swipe to visit; quick button; 10 min cooldown; clearing brings 3–5 roamers | `app/stops.js`, `app/clearing.js` | ✅ |
| **Stamps** | One per real place, a postmark per neighbourhood, village or town | `core/passport.js`, `app/stamps.js` | ✅ |
| **Care** | Patients from rescue places, sanctuaries (one a day each) and cleared areas (30 %); 3 slots + foster slots, 8 patients at most; recovery 2/5/10 km; farm animals go to a sanctuary | `core/movement.js`, `app/care.js` | 🟡 untested on a real walk |
| **Buddy and walks** | Hearts per km, 4 bond levels with perks; markers, weekly goals, calendar, badges, speed bands | `core/movement.js`, `app/walking.js`, `app/buddy.js` | 🟡 |
| **XP and levels** | XP for everything; `100·L·(L−1)`; level gifts; every 5th level a care slot | `core/progress.js` | ✅ |
| **Debug** | World overrides, performance sliders and decoys, walk and care tools, a copyable log, GPS log | `ui/debug/`, `app/debug-hooks.js` | ✅ |
| **Lost rolls of film** | Five frames of wildlife from another part of the world, *seen*, not *met*; negatives with a clue; five finishes; odds; sound | `core/rolls.js`, `app/rolls.js`, `ui/rolls/`, `render/film/` ([FILM-PACKS.md](FILM-PACKS.md)) | 🟡 feel on a phone, and what one should cost |
| **Garden / home, seed use, daily notes, events, postcards, camera gear, giving prints** | — | — | ⬜ ([ROOST.md](ROOST.md)) |
| **Closed-app movement** | — | — | ⬜ native only ([UNITY.md](UNITY.md)) |

---

## 3. Content inventory

### Species catalogue (`js/data/catalog.js`, version 4)

**159 species** (148 wild, 11 farm animals) in 77 shapes, each in its own colours, with five colour skins and a shiny. 42 of the wild ones never live in or around Europe.

| By group | | By rarity | | By region (realm) | |
|---|---|---|---|---|---|
| Birds | 47 | Common | 80 | Europe, N. Africa, N. Asia (palearctic) | 100 |
| Mammals | 27 | Uncommon | 60 | North America | 29 |
| Plants | 20 | Rare | 15 | South & SE Asia | 14 |
| Trees | 17 | Very rare | 4 | Sub-Saharan Africa | 11 |
| Insects | 14 | | | Australasia | 9 |
| Farm animals | 11 | | | Central & South America | 8 |
| Fungi | 9 | | | everywhere | 6 |
| Reptiles | 5 | | | only in care (farm animals) | 11 |
| Amphibians, fish | 3 each | | | | |
| Snails, spiders | 2, 1 | | | | |

- **Time of day:** 141 species are out by day, 98 at twilight, 82 at night (plants, trees and fungi included).
- **Biomes:** park 100, forest 76, urban 67, meadow 66, farmland 53, water 34, wetland 33, mountain 18, beach 17.
- **Weather bonus species:** rain 5, sun 5, **snow 0**.

### Places, items and rewards

- **20 kinds of places:** 7 stops (sanctuary, fully vegan food, forest, park & garden, water, wild place, drinking water), captive places, bad places to bear witness at, factory farms (18,294 verified sites worldwide), and 10 symbolic scenes: snare, bird trap, ghost net, livestock shed, livestock truck, pet trade, fast food, fish counter, fur and leather, animal testing.
- **7 items:** 3 film types, berries, seed packets, lost rolls, pollen (currency).
- **Shots:** 3 tiers × 3 bonuses (a photo scores 1–6; the best one of each look is kept).
- **To collect:** 148 wild species × 6 looks = 888 photos, and 11 farm animals to rescue. On lost rolls: 78 species over six places for a player in Europe, 42 of which never live there. Sizes from Tiny (1 in 45) to Giant (1 in 45).
- **Facts:** 3 per species, plus size, family and how to find it for all 159; weight for 94, life span for 149, status for 125.
- **Movement:** 3 weekly goals, 5 lifetime and 9 biome badges, 4 buddy perks, 3 recovery distances.

### Economy at a glance

| Resource | Comes from | Goes to | Note |
|---|---|---|---|
| **Film** | 15 at the start, stops, trail markers, level ups, clearing, buddy gifts, weekly goal | 1 per Snap (misses too) | Balance untested outdoors |
| **Fine / Pro film** | stops (level 3+ / 6+), clearing, weekly goals | Snaps (wider window, fewer startles) | |
| **Berries** | 3 at the start, stops, rescues, markers, level ups, gifts | 1 per encounter (optional) | |
| **Seed packets** | stops, clearing, rescues, releases | **nothing yet** | A garden (ROOST.md) |
| **Pollen** | every photo, level ups, clearing, releases, spare frames | a lost roll for 500 | That's cheap: 8 to 14 photos (FILM-PACKS.md). Later: camera gear (ROOST.md §4.1) |
| **Lost rolls** | 1 at the start, every 5th signpost, weekly goals (1, 1, 2), 500 pollen | opening them | About nine a week for a regular player; everything from far away seen after about 20 |
| **XP** | everything (a symbolic rescue 30, a farm 60) | levels | level 5 at 2,000 XP |

---

## 4. Gaps and risks (what an investigation should look at first)

1. **Phone performance:** about 2,000 things around you (most of them low-res) in 140 draw calls, twice the map tiles and memory of build 15. Fast on a computer; on a phone, watch the frame rate, heat and battery first. Loading is spread over frames now (build 16); if it still stutters, reading the map tiles is the first suspect.
2. **Do the symbolic scenes work?** Are they read as symbols (not as an accusation of the shop next door)? Is one every few minutes of walking welcome, or too heavy next to the wildlife? With about three within 500 m that change every three hours, are three care slots enough?
3. **Reach is 100 m** (Pokémon GO: 80 m for stops since 2021, 40 m before 2020): the world feels generous, but many things are always "in reach", so the gold state loses meaning and you hardly need to walk.
4. **No use for seed packets:** the number grows without meaning. Pollen buys lost rolls now, maybe too many (see the economy above).
5. **Content:** nights and winters outside plants, regions outside Europe, no snow-weather species. Who never travels can only see 42 of the species on film, and has seen them all after about 20 rolls.
6. **Learnability of the photo game:** do players find the bonuses? Does "tap anywhere" cause accidental snaps while dragging? Is nervousness readable?
7. **Interruptions:** cards for rescues, weekly goals, bond levels and level ups can follow each other after a burst of walking.
8. **Data reliability:** public Overpass servers fail often; map tiles and Wikipedia fill in.
9. **Single device:** no accounts, so progress is lost with the browser data.

---

## 5. How to investigate and improve the experience

### Step 1: define what "good" means (goals and questions)

| Goal | Questions to answer |
|---|---|
| **Get started without help** | Can a first-time player find and photograph an animal within 3 minutes? Do they understand the gold state and the button? |
| **Walk more, and to nature** | Do players walk further or to different places than they would anyway? What share of distance is in nature biomes? |
| **Understand rescue** | Do players notice beams, know what they mean, and go to one? |
| **Find depth** | Within 3 sessions, how many players found each bonus (Moment, Close-up, Good light)? |
| **Feel calm, not nagged** | How many cards or toasts per 10 minutes? Do players skip them? |
| **Come back** | Do players return the next day? What brings them back (buddy, care, goals, collection)? |

### Step 2: instrument, without a backend

- Add a **local, opt-in event log** (the same idea as the GPS log). It records events such as `observe_open`, `shot{tier,bonuses}`, `escape`, `visit{via: card|quick}`, `rescue{source}`, `card_shown{type}`, `menu_open{tab}` and `km_credited{band}`.
- It's exported from the debug panel as JSON. Nothing leaves the phone unless the tester sends the file.
- A small analysis page (or a notebook) turns a set of logs into the funnel and metrics below.

### Step 3: run three kinds of test

1. **First-time sessions (5–8 people, think-aloud):**
   - **Protocol:** give them the link, and say nothing except "play for 15 minutes near a park". Record the screen and their words.
   - **Watch:**
     - first stop
     - first photo
     - first miss
     - whether they discover spinning
     - whether they notice the beam
     - what they say about cards
2. **A one-week diary study (5 people):**
   - Play normally; a two-question note each day (what did you do, what made you open it).
   - Export the event and GPS logs at the end.
3. **Expert review (heuristics), screen by screen** (§6 checklist): visibility of state, one-hand reach, glanceability while walking, safety (no reading needed when crossing roads), consistency of the three states, recovery from errors.

### Step 4: measure the funnel (first-session milestones)

`intro → location allowed → first object in reach → first photo → first stop visited → first buddy chosen → first km → first rescue → first release`

For each step, track the share of players who reach it and the median time to reach it. The biggest drop-off is the first thing to fix.

### Step 5: decide with impact × confidence × effort

Score each finding 1–5 on each axis and work top-down. Prefer changes that remove text and steps over ones that add explanation.

### Hypotheses worth testing first

| # | Hypothesis | How to test | Change if wrong |
|---|---|---|---|
| H1 | 100 m reach makes the world feel generous without killing exploration | km walked per session, objects collected without moving | Back to 50–60 m, or larger reach only for stops |
| H2 | Beams make rescue places obvious, and players understand that a symbolic scene is a symbol | first-session: "what are the beams?"; share who visit one; what they say about the place next to it | Beam pulse/colour, a one-time tip, a clearer label |
| H3 | Tap-anywhere lowers misses for new players | misses per photo, first vs later sessions | A short "hold steady" ring phase, larger tolerance for the first photos |
| H4 | Players discover bonuses by themselves within 3 sessions | share of shots with each bonus over time | Earlier tips, a one-time "pro tip" card after 3 photos |
| H5 | Spinning the stop disc feels good and fast enough | time per visit via card vs quick button | Shorter spin, tap-to-spin fallback |
| H6 | Cards don't feel like nagging | cards per 10 min, time to dismiss | Merge cards (one summary card after a burst), more bubbles |
| H7 | A lost roll is something to look forward to, and doesn't take over from walking | rolls opened a week and what they were paid with; do people use *Show all*; what they say when they get one | Price, fewer from pollen, a shorter opening |

---

## 6. UX checklist per screen

| Screen | Check |
|---|---|
| **Map** | Can you tell, without reading, what's in reach, what's done, and where to go next? Are beams and gold distinguishable for colour-blind players (motion, shape)? Thumb reach of the bottom buttons on large phones? |
| **Place card** | Is "spin" obvious without the text? Does a flick claim reliably? Is "out of reach" clear and does it say how far? |
| **Photo game** | Is the ring readable on bright and dark scenes? Does dragging ever trigger a snap? Are the controls (film, berry, leave) out of the way of thumbs? Is the sun icon understood? |
| **Reveal** | Is the photo the hero? Is the reward list short enough? One clear "continue" button? |
| **Profile / Bag** | Are tabs reachable with one hand? Do empty states say what to do next and where? |
| **Collection** | Does the film read as "what I found"? Is the difference between *seen* and *met* clear? Do people find the three views, the other regions, and the looks of one species? Is an undeveloped frame an invitation or a gap? |
| **Lost roll** | Do people understand what to tear, pull and hold without reading? Is the wait before a frame develops exciting or slow? Do they turn a frame over? |
| **Cards** | One message each; can be dismissed anywhere; never two at once |
| **Walking** | Can everything be ignored safely while walking? Are haptics and bubbles enough to know something happened? |

---

## 7. What to do with it

The plan is in [PROJECT.md](PROJECT.md#7-the-plan): phone tests first. What the tests above say goes there, with the finding that decides it. One thing to have ready: **one summary card**
after a burst of walking events, if H6 shows nagging.

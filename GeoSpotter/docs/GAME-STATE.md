# GeoSpotter: current state, content, and how to improve the experience

**Snapshot:** 8 Dec 2026, build 12 (the build number is in the debug panel header). A browser prototype (no build, no backend), played in demo mode at a desk and in GPS mode outdoors. This document lists what exists today, how much content there is, where the gaps are, and a step-by-step way to investigate and improve the experience. For how the code is organised see the [README](../README.md); for rules and gotchas see [AGENTS.md](../AGENTS.md).

**Verification status:**
- Everything below was checked in a desktop browser at phone and desktop size with simulated input.
- **Nothing has been tested on a real phone outdoors since the camera, photo game and place card changes.**

---

## 1. The experience today, step by step

1. **Intro:** a card with four lines of what the game is, "Use my location" or "Explore in demo mode", and a privacy note.
2. **The map:**
   - A tilted, stylised 3D map around you, coloured by biome, season, weather and time of day.
   - You start zoomed out a little (zoom 17.1, ~71° tilt).
   - Pinch zooms along one curve, from the horizon (zoom 18+) to a bird's-eye view (13.2). Drag spins the world.
3. **What's around:**
   - Low-poly animals and plants in natural areas.
   - Stops (trees, pines, ponds, peaks, hearts, sprouts, fountains).
   - Captive places (cages) and farm sheds.
   - Rescue places (zoos and enclosures in red, sanctuaries in pink) have **tall light beams**, visible from 1.5 km.
4. **In reach (100 m):**
   - Things you can act on turn gold with a bobbing chevron, and a pill plus one button appear at the bottom: Observe, Visit (×N when several stops wait), or Liberate.
   - Visited stops are lavender and fade back over 10 minutes.
5. **Tap a place:** it opens full screen.
   - **Stops:** spin the disc to visit.
   - **Captive places:** press and hold to open the gate.
   - Out of reach, the card says how far it is (and in demo mode offers "Walk there").
6. **Tap an animal in reach:** the **photo game** opens full screen with the animal's 3D model, lit by the real sun.
   - **The basic shot:** tap anywhere when the ring turns green.
   - **Bonuses to discover:** Moment, Close-up, Good light.
   - **The reveal:** a card with your photo, the species, a fact and the rewards.
7. **Rewards:**
   - Items and XP fly as bubbles into the bag and profile.
   - A level-up card shows every level.
   - Bigger moments (rescue, release, weekly goal, bond level) each get one card.
8. **Walking:**
   - **Every km:** a signpost pops up with film or berries.
   - **Buddy:** walks beside you and collects bond hearts.
   - **Patients:** recover with your km.
   - **Weekly goals:** fill the pips under the profile button.
9. **Menus:**
   - **Profile:** Me, Buddy and Walks.
   - **Bag:** Items, Care, Stickers and Stamps.
   - **Context:** season, time, weather, region and what's out now.

---

## 2. Feature inventory

Status: ✅ works in the browser · 🟡 works, needs tuning or a phone test · ⬜ designed, not built.

| Area | What exists | Code | Status |
|---|---|---|---|
| **Camera** | Pokémon GO-style rig: turntable drag with inertia, pinch on a zoom ↔ tilt curve, look-ahead framing, sensitivity sliders (default 1.0) | `render/map-view.js`, `CONFIG.MAP/CAMERA` | 🟡 the new curve (25 % faster tilt) and further start zoom are untested on a phone |
| **Location** | GPS with a Kalman filter and display spring; demo mode (tap to walk, WASD); teleport and search; GPS log export | `app/location.js`, `core/position-filter.js` | 🟡 |
| **World look** | Biome palettes × season × daylight × weather; snow and frost by temperature; 3D rain/snow; terrain relief; transit overlay (debug) | `render/map-style.js`, `app/environment.js` | ✅ |
| **Places** | 9 kinds from OpenStreetMap (Overpass), map tiles and Wikipedia; nature only | `services/poi-*.js`, `CONFIG.POI_KINDS` | 🟡 Overpass is slow or down at times |
| **Rescue landmarks** | Zoos/enclosures and sanctuaries are larger, with light beams drawn from 1.5 km; the beam dims when there's nothing to rescue | `render/assets.js` (beacon), `app/places.js` | ✅ new |
| **Wildlife** | Seeded spawns (same for everyone), 30 procedural archetypes, roaming animals after clearing an area | `core/spawns.js`, `render/creatures.js` | ✅ |
| **Photo game** | Full screen, eye-level 3D scene (sky with the real sun, clouds or stars, biome scenery, shadow); tap anywhere when the rings meet (judged at touch-down); Clear/Sharp/Perfect; bonuses: Moment, Close-up, Good light; nervousness; escapes; film types; berries; progressive, fading tips; a developing polaroid on the reveal card, a shorter card for repeats. Plants, trees and fungi: a calm **Study** mode (brackets, no blur, no escapes, light only) | `ui/photo-game.js`, `app/photo.js`, `render/viewfinder.js`, `CONFIG.SNAP` | 🟡 robustness tested (120 cycles, stale sessions, double taps); balance and gesture feel untested on a phone |
| **Sticker book** | By region, "here & now" filter, hints for empty slots; best photo per species (tier + bonuses), buddy heart, released mark | `ui/tabs/stickers.js`, `core/collection.js` | ✅ |
| **Stops** | Place card with spin-to-visit; quick Visit button (one per tap, ×N shown); 10 min cooldown with a lavender fade; drop tables | `ui/place-card.js`, `app/stops.js` | ✅ |
| **Clearing** | Visit a nature stop + observe all wildlife within 50 m (a spot counts once) → bonus + 3–5 roamers for 30 min; progress dots on the pill and card | `app/clearing.js` | ✅ |
| **Liberation** | Press and hold on the card, or the quick button; symbolic; the place stays freed | `app/stops.js` | ✅ |
| **Stamps** | A stamp per place claimed, a postmark per neighbourhood/village/town (places + species documented there), greyed stamps for places nearby; area names from map-tile labels | `core/passport.js`, `services/area-names.js`, `app/stamps.js`, `ui/tabs/stamps.js` | ✅ new (build 9) |
| **Rescue & care** | Patients from liberation (always), sanctuaries (one per sanctuary per day) and cleared areas (30 %); 1 home slot + foster slots; recovery 2/5/10 km; release ceremony; nearby rescue places listed in Care | `core/movement.js`, `app/care.js`, `ui/tabs/care.js` | 🟡 untested on a real walk |
| **Buddy** | Animal from the sticker book follows you; hearts per km (×2 in its favourite biome); 4 bond levels: gifts, senses its kind, calmer, best friends; moods | same | 🟡 |
| **Walks** | Trail markers per km (15/day), weekly goals 5/25/50 km, calendar, distance and biome badges, speed bands, running/biking pill | same | 🟡 |
| **XP and levels** | XP for everything; `100·L·(L−1)`; level gifts; every 5th level a care slot | `core/progress.js` | ✅ |
| **HUD** | Context (top-left), debug (top-right), profile with XP ring, buddy badge and weekly pips (bottom-left), bag with film and care counts (bottom-right), in-reach pill + button | `ui/hud.js`, `app/hud.js`, `index.html` | ✅ |
| **Feedback** | Reward bubbles, moment cards (queued), toasts, haptics (Android) | `ui/bubbles.js`, `ui/moment.js`, `app/feedback-queue.js` | ✅ |
| **Saves** | localStorage per device: progress, inventory, collection, movement, settings | `services/storage.js` | ✅ no accounts or sync |
| **Debug** | Overrides (season, time, weather, temperature), objects/perf sliders, walks/buddy/care tools, GPS log | `ui/debug-panel.js`, `app/debug-hooks.js` | ✅ |
| **Garden / home, pollen and seed use** | — | — | ⬜ |
| **Daily notes, events, postcards, camera gear** | — | — | ⬜ (see docs/ROOST.md) |
| **Closed-app movement** | — | — | ⬜ native only (docs/UNITY.md) |

---

## 3. Content inventory

### Species catalogue (`js/data/catalog.js`, version 1)

**139 species**, each on one of 30 art archetypes (27 in use) with a tint. (Catalogue v3, build 13: 148 species, each with five colour skins and a shiny; the counts below are from before.)

| By group | | By rarity | | By region (realm) | |
|---|---|---|---|---|---|
| Birds | 45 | Common | 73 | Europe, N. Africa, N. Asia (palearctic) | 95 |
| Mammals | 21 | Uncommon | 54 | North America | 28 |
| Plants | 20 | Rare | 10 | South & SE Asia | 11 |
| Trees | 17 | Very rare | 2 | Sub-Saharan Africa | 10 |
| Insects | 14 | | | Central & South America | 8 |
| Fungi | 9 | | | Australasia | 8 |
| Reptiles | 4 | | | everywhere | 6 |
| Amphibians, fish | 3 each | | | | |
| Snails, spiders | 2, 1 | | | | |

**By time, biome and weather:**
- **Time of day:** 124 species are out by day, 80 at twilight, **20 at night**.
- **Seasons:** winter has 101 species (others 126–132); **10 are out on winter nights**.
- **Biomes:** park 99, forest 68, urban 67, meadow 57, farmland 48, water 29, wetland 27, beach 16, mountain 15.
- **Weather bonus species:** rain 5, sun 4, **snow 0**.

### Places, items and rewards

- **9 place kinds:**
  - 2 bad: captivity, exploitation.
  - 7 stops: sanctuary, plant-based, forest, park & garden, water, wild place, drinking water.
  - 2 of them are rescue landmarks: captivity and sanctuary.
- **6 items:** 3 film types, berries, seed packets, pollen (currency).
- **Shots:** 3 tiers × 3 bonuses (best photo score 1–6 per species).
- **Movement:**
  - Trail markers: 2 drop types.
  - Weekly goals: 3 tiers.
  - Badges: 5 lifetime + 9 biome.
  - Buddy perks: 4.
  - Patient recovery: 3 distances.

### Economy at a glance

| Resource | Comes from | Goes to | Note |
|---|---|---|---|
| **Film** | 15 at the start, stops 1–5, trail markers, level ups (+10), clearing, buddy gifts, weekly goal | 1 per Snap (misses too) | Balance untested outdoors |
| **Fine / Pro film** | stops (level 3+ / 6+), clearing, weekly goals | Snaps (wider window, fewer escapes) | |
| **Berries** | 3 at the start, stops, markers, level ups, gifts | 1 per encounter (optional) | |
| **Seed packets** | stops, clearing, releases | **nothing yet** | Garden planned |
| **Pollen** | every photo (more for better shots and bonuses), level ups, clearing, releases | **nothing yet** | Gear upgrades proposed (ROOST.md §4.1) |
| **XP** | everything | levels | `100·L·(L−1)`: level 5 at 2,000 XP |

---

## 4. Gaps and risks (what an investigation should look at first)

1. **Reach is now 100 m** (Pokémon GO is roughly 40 m for stops).
   - **The good:** the world feels generous, and the quick button with ×N lets you collect several stops at once.
   - **The risks:**
     - Many things are always "in reach", so the gold state loses meaning and you hardly need to walk.
     - The pill is almost always there.
   - **To do:** watch for this in playtests.
2. **No sinks** for pollen and seed packets: numbers grow without meaning.
3. **Content gaps:**
   - Night (20 species) and winter nights (10).
   - Outside Europe.
   - Rare tiers (12 species).
   - **No snow-weather species**, although the world now turns white.
4. **Rescue depends on map data:** a town without a zoo, enclosure or mapped sanctuary has no rescue places. Cleared areas (30 %) are the only fallback.
5. **Learnability of the new photo game:**
   - Do players find the bonuses?
   - Does "tap anywhere" cause accidental snaps while trying to drag?
   - Is nervousness readable (the "!" and the animal turning away)?
6. **Interruptions:** cards for rescue, weekly goals, bond levels and level ups can stack after a burst of walking.
7. **Phone performance:**
   - Beams, the 3D photo scene and up to 360 objects (far ones as pins) on mid-range phones.
   - Two WebGL contexts while the photo game is open (the map pauses).
8. **Data reliability:** public Overpass servers time out (502/504 seen during testing); the game falls back to map tiles and Wikipedia.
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
| H2 | Beams make rescue places obvious | first-session: "what are the beams?"; share who visit one | Beam pulse/colour, a one-time tip, a Care-tab compass |
| H3 | Tap-anywhere lowers misses for new players | misses per photo, first vs later sessions | A short "hold steady" ring phase, larger tolerance for the first photos |
| H4 | Players discover bonuses by themselves within 3 sessions | share of shots with each bonus over time | Earlier tips, a one-time "pro tip" card after 3 photos |
| H5 | Spinning the stop disc feels good and fast enough | time per visit via card vs quick button | Shorter spin, tap-to-spin fallback |
| H6 | Cards don't feel like nagging | cards per 10 min, time to dismiss | Merge cards (one summary card after a burst), more bubbles |

---

## 6. UX checklist per screen

| Screen | Check |
|---|---|
| **Map** | Can you tell, without reading, what's in reach, what's done, and where to go next? Are beams and gold distinguishable for colour-blind players (motion, shape)? Thumb reach of the bottom buttons on large phones? |
| **Place card** | Is "spin" obvious without the text? Does a flick claim reliably? Is "out of reach" clear and does it say how far? |
| **Photo game** | Is the ring readable on bright and dark scenes? Does dragging ever trigger a snap? Are the controls (film, berry, leave) out of the way of thumbs? Is the sun icon understood? |
| **Reveal** | Is the photo the hero? Is the reward list short enough? One clear "continue" button? |
| **Profile / Bag** | Are tabs reachable with one hand? Do empty states say what to do next and where? |
| **Cards** | One message each; can be dismissed anywhere; never two at once |
| **Walking** | Can everything be ignored safely while walking? Are haptics and bubbles enough to know something happened? |

---

## 7. Recommended next steps

1. **Phone playtests** of this build with the event log (§5): camera feel, photo game, place card, 100 m reach, beams.
2. **A pollen sink:** camera gear upgrades (docs/ROOST.md §4.1).
3. **Daily field notes** with a no-loss weekly journal (ROOST.md §4.2).
4. **Content:** snow-weather species, night species, rare tiers, and a pass outside Europe.
5. **Field passport** and **postcards from released animals** (ROOST.md §4.3–4.4).
6. **One summary card** after a burst of walking events, if H6 shows nagging.

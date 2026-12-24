# GeoSpotter: how it plays, and how to make it better

**Snapshot:** 24 Dec 2026, build 20. The experience step by step, the economy, what may go wrong, and a way to investigate and improve it. It holds for both apps.

What it has is listed elsewhere: every feature and its state in [FEATURES.md](FEATURES.md), every species, place, item and reward in [CONTENT.md](CONTENT.md). The vision and the plan are in
[PROJECT.md](PROJECT.md).

**Verification:** everything below was checked in a desktop browser at phone size, and in Unity's editor, with simulated input. The owner plays each web build on a phone; what isn't confirmed there yet is
listed in [AGENTS.md](../AGENTS.md), "Open threads".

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

## 2. The economy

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

## 3. Gaps and risks (what an investigation should look at first)

1. **Phone performance:** about 2,000 things around you (most of them low-res) in 110 to 140 draw calls, twice the map tiles and memory of build 15. Fast on a computer; on a phone, watch the frame rate, heat and battery first. Loading is spread over frames now (build 16); if it still stutters, reading the map tiles is the first suspect.
2. **Do the symbolic scenes work?** Are they read as symbols (not as an accusation of the shop next door)? Is one every few minutes of walking welcome, or too heavy next to the wildlife? With about three within 500 m that change every three hours, are three care slots enough?
3. **Reach is 100 m** (Pokémon GO: 80 m for stops since 2021, 40 m before 2020): the world feels generous, but many things are always "in reach", so the gold state loses meaning and you hardly need to walk.
4. **No use for seed packets:** the number grows without meaning. Pollen buys lost rolls now, maybe too many (see the economy above).
5. **Content:** nights and winters outside plants, regions outside Europe, no snow-weather species. Who never travels can only see 42 of the species on film, and has seen them all after about 20 rolls.
6. **Learnability of the photo game:** do players find the bonuses? Does "tap anywhere" cause accidental snaps while dragging? Is nervousness readable?
7. **Interruptions:** cards for rescues, weekly goals, bond levels and level ups can follow each other after a burst of walking.
8. **Data reliability:** public Overpass servers fail often; map tiles and Wikipedia fill in.
9. **Single device:** no accounts, so progress is lost with the browser's data, or with the app.

---

## 4. How to investigate and improve the experience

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
3. **Expert review (heuristics), screen by screen** (§5): visibility of state, one-hand reach, glanceability while walking, safety (no reading needed when crossing roads), consistency of the three states, recovery from errors.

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

## 5. UX checklist per screen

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

## 6. What to do with it

The plan is in [PROJECT.md](PROJECT.md#7-the-plan): phone tests first. What the tests above say goes there, with the finding that decides it. One thing to have ready: **one summary card**
after a burst of walking events, if H6 shows nagging.

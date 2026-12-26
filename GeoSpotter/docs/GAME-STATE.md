# GeoSpotter: how it plays, and how to make it better

**Snapshot:** 26 Dec 2026, web build 28. The experience step by step, the economy, what may go wrong, and a way to investigate and improve it. The app plays the same
(what differs: [FEATURES.md](FEATURES.md#what-still-differs)).

What it has is listed elsewhere: every feature and its state in [FEATURES.md](FEATURES.md), every species, place, item and reward in [CONTENT.md](CONTENT.md). The vision and the plan are in
[PROJECT.md](PROJECT.md).

**Verification:** everything below was checked in a desktop browser at phone size, and in Unity's editor, with simulated input. The owner plays each web build on a phone; what isn't confirmed there yet is
listed in [AGENTS.md](../AGENTS.md), "Open threads".

---

## 1. The experience today, step by step

1. **Intro:** the name, one line, "Use my location" or "Try it without". How it works, what happens to your position and whose map it is are one tap away. Then a short loading card ("Waking up the wildlife…", 7 s at most).
2. **The map:** a tilted, stylised 3D map around you, coloured by biome, season, weather and time of day. Pinch zooms along one curve, from the horizon to a bird's-eye view; or tap, tap again and hold, and slide one finger. Drag spins the world.
3. **What's around:** everything within 2,400 m is its real low-poly model, in its own colours (simpler from 600 m on), on open land only: never in water, on military land, at a prison or police station…
   - animals and plants in natural areas, and a small crowd around every stop: mostly the ones of your own landscape and country, some of your continent, once in a while a rare visitor. What you're **looking out for** (three species at most) has a blue pin, the nearest one a blue light, and a button that points the way;
   - stops (trees, pines, ponds, peaks, hearts, sprouts, fountains);
   - rescue places with a **light beam**: zoos and enclosures, factory farms, symbolic scenes, sanctuaries (pink). About three symbolic scenes within 500 m, wherever you are.
   - **an animal further away than 100 m is a dark shape:** you see that something is there and what it might be, not who it is.
4. **In reach (100 m; farms 250 m):** things you can act on turn gold with a bobbing chevron, and one gold sign appears at the bottom, with what it is and what you can do: Photograph, Visit (×N when several stops wait), Liberate, Rescue or Bear witness.
5. **Tap a place:** it opens full screen. Stops: swipe across the disc. Rescue places: press and hold. Symbolic scenes say that they're symbols. Out of reach, it says how far it is.
6. **Tap an animal in reach:** the **photo game** opens full screen: a ring closes in on the line around it, and you tap anywhere when it lands. The ring's colour says how likely the photo comes out sharp: a rare or shy animal is red, and a calm heart, faster film, the light behind you, a pose or a scent make it greener. Or you **draw a circle round it**, and the rounder it is, the surer. The whole picture is for that; two **wheels** at the bottom walk you round the animal and bring you closer, and a lamp lights up when the sun is behind you or you're near enough for a close-up. How you go about it depends on who it is
   (long lens, fast shutter, macro…), and the best photo is the one it didn't mind (**At ease**). The photo develops on its film: sharp, or it moved and you try again. Then how rare it is, who it is, what you got, and one line about what's next: the pair it makes, how far your region is, or its shot list. What there's to read is folded up.
7. **Rewards:** what you earn flies to where it's kept: XP into the ring round your profile, pollen into the ring round the flower button, the rest into the bag. Nothing waits for it: tap the next thing and it's over. Bigger moments (a new level,
   a rescue, a goodbye, a weekly goal, a bond level) each get one card, when all is quiet.
8. **A wild corner:** when the ring round the flower button is full, you choose where to let flowers open. For half an hour animals walk in, one every three minutes, and the ones you look out for come first, if they live there and are about now. The card says how likely that is before you spend anything.
9. **Walking:** a signpost every km, a buddy that collects hearts (and later senses its kind, and the other half of its pair), patients that recover with your km (a meal helps), weekly goals.
10. **A lost roll of film:** one in the bag to start with, then every 5 km, at the weekly goals, with every second level and at the first captive place you free each day. Choose where it was lost, tear the pouch, pull out five frames, guess who's on the negative, look at them on the light table.
11. **Pairs:** 82 pairs of species that belong together, as riddles in the collection. Meet both, put them together, and read why they're a pair. With one half found you look out for the other: its name stays a secret, where and when to look doesn't.
12. **Menus:** full screen, one job each, one style ([UI.md](UI.md)). Bag (Collection, Items, Care, Stamps) opens on your film (on Care when an animal is ready to go home), with a search field and filters; a tap on a frame opens that species' own page. Profile (Me with your finest
    finds and six numbers that take you to their pages, Buddy, Walks). And the sign at the top left: season, time, weather, one sentence about now, and how many species are out.

---

## 2. The economy

Everything you carry has **one use**, and you see where it goes. How much there is of it, for somebody who walks 15 km a week, visits some 25 stops and takes 40 photos. (Counted with the real rules for build 26; what 28 changed is reckoned from the averages in `js/config/`, not counted.)

| Resource | Comes from | Goes to | In a week | Note |
|---|---|---|---|---|
| **Film 200** | 15 at the start, stops, signposts, level ups, clearing, buddy gifts, weekly goal | 1 per Snap (misses and smears too); pays a fifth more | about 100 of all kinds, and you use 52 | Still plenty, and kind to beginners. Since 28 a stop in nature gives one less, and pollen instead: something you can use with a full bag |
| **Film 800 / 3200** | stops (level 3+ / 6+), clearing, weekly goals | Snaps: a surer photo, most of all in the dark | | |
| **Scents** | photos of plants: 1, a Perfect one 2 | put one animal at ease: a surer photo | about 19, for some 26 animals | New in 26. Is using one still a choice, or something you do every time? |
| **Meals** | places where you free animals, vegan places, sanctuaries, signposts, level ups, clearing | a patient in care: as good as walking 500 m | about 17: 8 km for your patients, against 45 km from walking | No longer from your buddy: there were more than anybody used |
| **Pollen** | photos (not of who came to your corner), stops in nature, clearing, releases, spare frames, buddy gifts; a pair gives enough for one | 1,000 let **a wild corner** grow where and when you want: eight animals in half an hour, the ones you look out for first | 5 or 6 times: about once every 7 photos | Before 28 flowers opened by themselves at 500. Is it a moment you plan now? |
| **Lost rolls** | 1 at the start, every 5th signpost, weekly goals (1, 1, 2), every 2nd level, the first captive place each day, each pair | opening them | 5, and 7 in the first week | More than a year's worth: after 20 you've seen 82 of the 510 species from far away |
| **XP** | everything (a symbolic rescue 30, a farm 60; a pair 250 to 1,000, by its rarest half) | levels: film, meals, sometimes a lost roll or a foster place | level 7 after a week, 12 after four | |

---

## 3. Gaps and risks (what an investigation should look at first)

1. **Phone performance:** about 2,000 things around you (most of them low-res) in 110 to 140 draw calls, twice the map tiles and memory of build 15. Fast on a computer; on a phone, watch the frame rate, heat and battery first. Loading is spread over frames now (build 16); if it still stutters, reading the map tiles is the first suspect.
2. **Do the symbolic scenes work?** Are they read as symbols (not as an accusation of the shop next door)? Is one every few minutes of walking welcome, or too heavy next to the wildlife? With about three within 500 m that change every three hours, are three care slots enough?
3. **Reach is 100 m** (Pokémon GO: 80 m for stops since 2021, 40 m before 2020): the world feels generous, but many things are always "in reach", so the gold state loses meaning and you hardly need to walk.
4. **Film is never scarce** (see the economy above): kind to beginners, but it makes stops less worth a detour. Decide after the phone test.
5. **Is it right?** 739 species, their homes and their facts were drafted with an AI. Something that doesn't live where you are is worse than something that's missing: whoever knows the birds at home notices. `tools/species.html` is there to check them, a region at a time.
6. **Too much of the same, at night.** Counted over the world in every season (build 28): by day the commonest animal is 16 % of the ones you meet, out of 19 species; at twilight 30 % of 9; **at night 42 to 47 % of 6**. Letting closeness count for less
   when few species are about brings it down to 35 % only, and a quarter fewer of your own country's: not worth it. What the night needs is more night animals (PROJECT.md, plan 4).
7. **Learnability of the photo game:** there's more to it since build 26. Do people get that the ring's *colour* is about the animal and its *place* about their timing? Do they draw circles after the hand has shown it once, do they find the scent and the other films, or do they tap and hope? Is a grade felt to be fair? Is a smear bad luck to them, or do they know what to do next? Do they find the two wheels, and what their lamps are for?
   Counted with the rules: a beginner needs 1.7 films for a photo, a regular player 1.4, a good one just over 1.
8. **Interruptions:** cards for rescues, weekly goals, bond levels and level ups can follow each other after a burst of walking. They wait for a quiet moment since build 21.
9. **The types** are drafts, and a role is only a sentence so far: does anybody remember what a Recycler does the next day? Who belongs with whom is in the pairs now.
10. **Data reliability:** public Overpass servers fail often; map tiles and Wikipedia fill in.
11. **Is a pair a treasure hunt or a list?** In Europe you can finish 15 to 23, in North America 6 to 13, elsewhere 1 to 10. Three are too few for a player in São Paulo, and some halves are out one season only.
12. **Single device:** no accounts, so progress is lost with the browser's data, or with the app.

---

## 4. How to investigate and improve the experience

### Step 1: define what "good" means (goals and questions)

| Goal | Questions to answer |
|---|---|
| **Get started without help** | Can a first-time player find and photograph an animal within 3 minutes? Do they understand the gold state and the button? |
| **Walk more, and to nature** | Do players walk further or to different places than they would anyway? What share of distance is in nature biomes? |
| **Understand rescue** | Do players notice beams, know what they mean, and go to one? |
| **Find depth** | Within 3 sessions, how many players found each bonus (At ease, Moment, Close-up, Good light)? |
| **Learn respect** | Do players step back when the heart isn't green? Can they say afterwards what an animal does for nature, or why you don't use a flash? Do they look back at photos without wanting something? |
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
| H4 | Players discover bonuses by themselves within 3 sessions | share of shots with each bonus over time | Earlier tips |
| H5 | Spinning the stop disc feels good and fast enough | time per visit via card vs quick button | Shorter spin, tap-to-spin fallback |
| H6 | Cards don't feel like nagging | cards per 10 min, time to dismiss | Merge cards (one summary card after a burst) |
| H7 | A lost roll is something to look forward to, and doesn't take over from walking | rolls opened a week and where they came from; do people use *Show all*; what they say when they get one | Fewer of them, a shorter opening |
| H8 | A dark shape makes you walk up to it | share of dark animals somebody walks to; do they say a name before they're there? | A shorter or longer distance (`RENDER.KNOW_M`), one general shape for all |
| H9 | A stricter animal teaches patience, not frustration | smears per approach and per step of shyness, how often people leave one that's red | A slower `CLOSE` and `MOVE` in `SNAP.APPROACH`; a higher `CHANCE.START`; fewer very shy ones (`SHYNESS.ODDS`) |
| H13 | The colour of the ring is understood without a word | "why is this one red, and what can you do about it?" after ten photos | The tip about red earlier or more often; how shy it is, larger |
| H14 | Drawing a circle is worth it, and feels good | share of photos with a circle after a week, and their grades (they're kept with the photo); how often somebody still drags the picture | A milder grade (`CIRCLE.SLOPE`), other steps in `CIRCLE.SURE`; when it's told apart (`TELL`, `ROUGH`, `WIDEST`) |
| H15 | A light over something rare makes you walk there | how many of those lights people go to, and what they say when it isn't new to them | Fewer or more of them (`RARE_SPACING_M`), only for what you don't have yet |
| H16 | What there's to read is found by who wants it, and bothers nobody | who opens *Field notes*, and whether anybody says they were being taught | Another word on the fold |
| H10 | You see where pollen goes, and choose the moment for a wild corner | "what's the flower for?" after half an hour; where and when people let one grow | Another price (`CORNER.POLLEN`), a word on the first one |
| H17 | The wheels are found, and turned for their lamps | share of photos with the sun behind you or close by, with 27 and with 28; do people try to drag the picture first | Larger wheels, a hand on them once |
| H18 | Half a pair makes you go and look | how many pairs people finish, and how long that takes; do they press *Look out for it*, do they let a corner grow for it | Clearer riddles, more pairs where there are few, a surer corner (`CORNER.CHANCE`) |
| H19 | Nobody feels that a corner lures animals | "why do they come?" | Another word than *corner*, another line on its card |
| H11 | You find what's folded up when you want it, and don't miss it when you don't | which folds people open, and on their how manieth species; what they ask you instead | Another word on the fold, or back on the page |
| H12 | Searching with words is found and used | do people type a name, press a filter, or only scroll? which words did it not know? | Other words in `data/collection/search.js`, fewer filters |

---

## 5. UX checklist per screen

| Screen | Check |
|---|---|
| **Map** | Can you tell, without reading, what's in reach, what's done, and where to go next? Are beams and gold distinguishable for colour-blind players (motion, shape)? Thumb reach of the bottom buttons on large phones? |
| **Place card** | Is "spin" obvious without the text? Does a flick claim reliably? Is "out of reach" clear and does it say how far? |
| **Photo game** | Is the ring readable on bright and dark scenes? Is the shot you get the one you saw? Do people know which film they used? Are the controls (wheels, film, scent, leave) under your thumbs and out of the way of your drawing? Are the lamps and the heart understood? Can you see the animal while you draw round it? Is waiting for a photo to develop exciting, or just waiting? |
| **After a photo** | Is the photo the hero? Do people notice what's new on the shot list, and does it change what they try next? Does anybody unfold the notes? |
| **Profile / Bag** | Are tabs reachable with one hand? Do people find out that they can swipe? Do empty states say what to do next and where? Does anybody miss what was folded up? |
| **Pairs** | Is it clear without a word what a half is, and what to do about it? Is a riddle a clue, or a guess? Is putting them together a moment? Does anybody read why? |
| **Wild corner** | Do people see what it costs and who may come, before they press? Do they stay to wait, and is one every three minutes too slow? |
| **Collection** | Do they find the search field and the filters? Are they proud of their finest finds (Profile), and do they show them? Does the film read as "what I found"? Is the difference between *seen* and *met* clear? Do people find *Around here*, the other regions, and the looks of one species? Is an undeveloped frame an invitation or a gap? |
| **Lost roll** | Do people understand what to tear and pull without reading? Is there time to guess before a frame develops, and is it still quick enough? Do they turn a frame over? |
| **Cards** | One message each; can be dismissed anywhere; never two at once |
| **Walking** | Can everything be ignored safely while walking? Are a buzz and what flies to your bag enough to know something happened? |

---

## 6. What to do with it

The plan is in [PROJECT.md](PROJECT.md#7-the-plan): phone tests first. What the tests above say goes there, with the finding that decides it. One thing to have ready: **one summary card**
after a burst of walking events, if H6 shows nagging.

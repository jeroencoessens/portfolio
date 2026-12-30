# GeoSpotter: how it plays, and how to make it better

The economy, what may go wrong, and how to find out with players. What each part does is in [FEATURES.md](FEATURES.md), every species, place, item and reward in [CONTENT.md](CONTENT.md), the plan in [PROJECT.md](PROJECT.md#7-the-plan).

Everything here was checked on a computer with simulated input, or counted with the game's own rules. What a phone still has to confirm: [AGENTS.md](../AGENTS.md#open-threads).

## 1. A walk, step by step

1. **Start:** *Use my location*, a short loading card, and the map: tilted, coloured by biome, season, weather and time of day, with a light over every place where an animal waits.
2. **What's around:** animals and plants in natural areas and around stops, the ones further away than 100 m as dark shapes. Something rare has a slim gold light, what you look out for a blue one.
3. **In reach (100 m; farms 250 m)** a thing turns gold, and one sign at the bottom says who or what it is, with a pictogram of what you can do: photograph, visit, free, bear witness.
4. **A photo:** the ring lands on its line and you tap, or you draw a circle round the animal. It develops: sharp, or it moved, and then the next one is surer. Then who it is, how rare, a fact and where it lives, what you got, and one thing you're getting further with.
5. **What you earn** flies to where it's kept. Bigger moments (a level, a rescue, a goodbye, a weekly goal, a bond level) get one card each, when all is quiet.
6. **While you walk:** hearts for your buddy, animals in your care that recover, every km a signpost with film, every fifth a lost roll.
7. **With pollen:** film or a meal when you've run out, or a wild corner, where and when you want it.
8. **At home:** open lost rolls, put pairs together, look through your film, turn an animal round in 3D, choose who to look out for.

## 2. The economy

Everything you carry has **one use, and pollen buys the others**. The bag says what for and where from.

| What | Comes from | Is for |
|---|---|---|
| **Film 200** | 15 at the start; stops, signposts, levels, weekly goals, clearing, your buddy; 5 for 200 pollen | a photo each; pays a fifth more |
| **Film 800** (level 3) · **3200** (level 6) | stops, signposts, weekly goals, clearing; 5 of 800 for 400 pollen. Before you have the level it's plain film | a photo that's surer (1.5 and 2.2 times); of the dark, 800 feels half and 3200 nothing |
| **Scents** | a Great (1) or Perfect (2) photo of a plant | putting one wild animal at ease |
| **Meals** | places where animals are helped: captive places, farms, scenes, sanctuaries, vegan places; now and then a film box; one for 150 pollen | an animal in your care: as good as walking a km |
| **Pollen** | photos, most of all of plants (2.5 times), letting animals go, your buddy, stops in nature, clearing, what doesn't fit in your bag; a pair gives enough for one corner | **film and meals** in the shop, or a **wild corner**: 1,000 let it grow |
| **Lost rolls** | 1 at the start; every 5th signpost, weekly goals, every 2nd level, the first captive place each day, each pair | opening them: five frames from far away |
| **XP** | everything you do; about 85 % comes from photos | levels: film, a lost roll every 2nd one, and the two faster films |
| **Hearts** | walking with your buddy: one per 1, 2, 3 or 5 km by its rarity, twice as fast in its favourite biome | its four levels: gifts, a sense for its kind, calmer animals |

**Counted over twelve weeks** for six kinds of players, with the game's own rules (`tools/economy.js`; what they do in a day is made up). Per week, on average; *used / went into the bag / didn't fit, and became pollen*:

| | Film | Meals | Scents | Wild corners | Lost rolls | Animals freed | Level after 1, 4, 12 weeks |
|---|---|---|---|---|---|---|---|
| **Remote:** 5 km, 1 stop, 30 photos | 52 / 42 / 0, and 9 bought | 0 / 1 / 0 | 8 / 10 / 6 | 3 | 3 | – | 5, 14, 23 |
| **Village:** 8 km, 8 stops, 30 photos | 54 / 57 / 12 | 4 / 6 / 0 | 8 / 11 / 9 | 4 | 4 | 2 | 7, 13, 24 |
| **Countryside:** 15 km, 10 stops, 40 photos | 77 / 81 / 12 | 13 / 13 / 0 | 12 / 14 / 5 | 6 | 6 | 5 | 8, 18, 32 |
| **Now and then:** 5 km, 10 stops, 15 photos | 21 / 30 / 32 | 5 / 6 / 0 | 2 / 5 / 3 | 3 | 3 | 2 | 5, 10, 17 |
| **Regular, in town:** 15 km, 25 stops, 40 photos | 82 / 86 / 50 | 16 / 17 / 0 | 12 / 15 / 8 | 7 | 6 | 7 | 9, 20, 33 |
| **Keen:** 40 km, 60 stops, 110 photos | 231 / 236 / 83 | 28 / 31 / 15 | 38 / 40 / 13 | 21 | 14 | 17 | 17, 33, 56 |

- **Nobody is ever without film.** Only who has hardly a stop around needs the shop for it: a fifth of their film comes from there. For everybody else it's a choice, now and then.
- **A regular player gets 7,500 pollen a week:** half of it from photos, 15 % from their buddy, 15 % from letting animals go, 8 % for what didn't fit, the rest from stops in nature and clearing. That's seven wild corners, or 185 films.
- **In a town more than a third of the film you find doesn't fit any more,** and becomes pollen: 10 for a film, while a new one costs 40. So walking from stop to stop makes nobody rich.
- **Everybody has room in their care,** and almost every meal is used; only the keen one finds a third too many.
- **Lost rolls are plenty:** a regular player opens about 75 in twelve weeks, and has new species on them for more than a year.
- Not counted: what pairs and spare frames pay.

### Is there anything where you are?

Counted with the map's own tiles, as if Overpass and Wikipedia didn't answer: 25 spots, 250 m apart, in and around each place, on a winter's day.

| | How far to a stop (the median) | Stops within 1 km | Animals and plants in reach (the average) |
|---|---|---|---|
| **The middle of a city** (Madrid, Barcelona, Paris, London, New York, Tokyo) | 84 to 116 m | 46 to 117 | 4 to 7 |
| **A neighbourhood, a suburb** (Brooklyn, Neukölln, Mumbai, Croydon, Alcorcón, Naperville) | 77 to 119 m | 47 to 63 | 4 to 7 |
| **A village** (Herselt, Chinchón, Ledbury) | 87 to 142 m | 40 to 56 | 6 to 7 |
| **Fields, far from a town** (Picardy, La Mancha, Iowa, Mazovia, Lapland) | 133 to 244 m | 13 to 24 | 5 to 9 |

- **There's nearly always something in reach:** by day 0 to 15 % of the spots in a city have nothing within 100 m, at night 3 to 32 %. That last one is Tokyo: it lacks night animals of the city, not a rule.
- **In a suburb or a village most of these stops are film boxes.** What Overpass knows comes on top.

## 3. Gaps and risks

1. **Phone performance:** about 2,000 things around you in 110 to 150 draw calls. Fast on a computer; on a phone, watch the frame rate, heat and battery first.
2. **Symbolic scenes:** are they read as symbols, not as an accusation of the shop next door? Is one every few minutes of walking welcome, or too heavy next to the wildlife?
3. **Reach is 100 m** (Pokémon GO: 80 m for stops since 2021, 40 m before 2020): the world feels generous, but many things are always in reach, so gold loses meaning and you hardly need to walk.
4. **Is it right?** 739 species, their homes and their facts were drafted with an AI. Something that doesn't live where you are is worse than something that's missing.
5. **Too much of the same, at night.** Counted over the world in every season: by day the commonest animal is 16 % of the ones you meet, out of 19 species; at twilight 30 % of 9; at night 42 to 47 % of 6. Letting closeness count for less brings it down to 35 % only, and then the share of your own country's goes from 76 to 61 %: not worth it. What the night needs is more night animals.
6. **Learnability of the photo game:** do people get that the ring's *colour* is about the animal and its *place* about their timing? Do they draw circles after the hand has shown it once, do they find the scent, the other films and the wheels' lamps? Counted, for one sharp photo of an animal: a beginner needs 1.6 films for a common one and 3.4 for a very rare one, a good player 1.0 and 1.6. With five plain taps at a rare one on film 200, 98 out of 100 have it.
7. **Interruptions:** cards for rescues, weekly goals, bond levels and levels can follow each other after a burst of walking.
8. **Is a pair a treasure hunt or a list?** In Europe you can finish 15 to 23, in North America 6 to 13, elsewhere 1 to 10.
9. **Lost rolls:** a find, or a wage?
10. **Film boxes:** are they a stop like any other, or filler? Do people still walk to a park when there's a box in their street?
11. **Public Overpass servers fail often;** the map's own tiles, film boxes and Wikipedia fill in.
12. **One device:** no accounts, so progress is lost with the browser's data, or with the app.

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
3. **Expert review (heuristics), screen by screen** (section 5): visibility of state, one-hand reach, glanceability while walking, safety (no reading needed when crossing roads), consistency of the three states, recovery from errors.

### Step 4: measure the funnel (first-session milestones)

`intro → location allowed → first object in reach → first photo → first stop visited → first buddy chosen → first km → first rescue → first release`

For each step, track the share of players who reach it and the median time to reach it. The biggest drop-off is the first thing to fix.

### Step 5: decide with impact × confidence × effort

Score each finding 1–5 on each axis and work top-down. Prefer changes that remove text and steps over ones that add explanation.

### Hypotheses worth testing first

| Hypothesis | How to test | Change if wrong |
|---|---|---|
| 100 m reach makes the world feel generous without killing exploration | km walked per session, objects collected without moving | Back to 50–60 m, or larger reach only for stops |
| Beams make rescue places obvious, and players understand that a symbolic scene is a symbol | first session: "what are the beams?"; who visits one; what they say about the place next to it | Beam pulse or colour, a one-time tip, a clearer label |
| Players discover bonuses by themselves within 3 sessions | share of shots with each bonus over time | Earlier tips |
| Spinning the stop's disc feels good and fast enough | time per visit via the disc or the quick button | A shorter spin |
| Cards don't feel like nagging | cards per 10 minutes, time to dismiss | One summary card after a burst |
| A lost roll is something to look forward to, and doesn't take over from walking | rolls opened a week; do people use *Show all*; what they say when they get one | Fewer of them, a shorter opening |
| A dark shape makes you walk up to it | share of dark animals somebody walks to; do they say a name before they're there? | Another distance (`RENDER.KNOW_M`), one general shape for all |
| A stricter animal teaches patience, not frustration | smears per approach and per step of shyness, how often people leave one that's red | A slower `CLOSE` and `MOVE` in `SNAP.APPROACH`; a higher `CHANCE.START`; fewer very shy ones (`SHYNESS.ODDS`) |
| The colour of the ring is understood without a word | "why is this one red, and what can you do about it?" after ten photos | The tip about red earlier or more often |
| Drawing a circle is worth it, and feels good | share of photos with a circle after a week, and their grades | A milder grade (`CIRCLE.SLOPE`), other steps in `CIRCLE.SURE` |
| A light over something rare makes you walk there | how many of those lights people go to | Fewer or more of them (`RARE_SPACING_M`), only for what you don't have yet |
| A fact after every photo is something to look forward to, not a lesson | ask an hour later what they remember; does anybody tell one to somebody else, or say they were being taught? | A shorter fact, only for a new species, or one tap further |
| You know what pollen is for, and choose between film and a wild corner | "what's the flower for?" after half an hour; what people buy, and where they let a corner grow | Other prices (`ITEMS[id].price`, `CORNER.POLLEN`), a word on the first one |
| A miss doesn't hurt, because the next one is surer | how often people try again after one, and whether they noticed the ring turn greener | A higher `CHANCE.AGAIN`, another word than *Surer now!* |
| The wheels are found, and turned for their lamps | share of photos with the sun behind you or close by; do people try to drag the picture first | Larger wheels, a hand on them once |
| Half a pair makes you go and look | how many pairs people finish, and how long that takes; do they press *Look out for it* | Clearer riddles, more pairs where there are few, a surer corner (`CORNER.CHANCE`) |
| Nobody feels that a corner lures animals | "why do they come?" | Another word than *corner*, another line on its card |
| Pictograms are understood without their word | ask what each on the sign, on *Me* and in the collection means, before and after an hour of play | Give the ones people get wrong their word back |
| Searching with words is found and used | do people type a name, press a filter, or only scroll? which words did it not know? | Other words in `data/collection/search.js`, fewer filters |

## 5. What to look at per screen

| Screen | Check |
|---|---|
| **Map** | Can you tell, without reading, what's in reach, what's done, and where to go next? And in the sun, or after dark with the screen dimmed? Are beams and gold distinguishable for colour-blind players (motion, shape)? Thumb reach of the bottom buttons on large phones? |
| **Place card** | Is the spin obvious without the text? Does a flick claim reliably? Is it clear how far something out of reach is? |
| **Photo game** | Is the ring readable on bright and dark scenes? Is the shot you get the one you saw? Are the controls under your thumbs and out of the way of your drawing? Is waiting for a photo to develop exciting, or just waiting? |
| **After a photo** | Is the photo the hero? Does anybody read the fact, and out loud? Do people notice what's new on the shot list, and does it change what they try next? |
| **A species** | Do they find the tabs, and *3D*? Do they turn the animal, and find out that it does something when you tap it? |
| **Profile, bag** | Can you reach the tabs with one hand? Do people find out that they can swipe? Do empty states say what to do next and where? |
| **Pairs** | Is it clear what a half is, and what to do about it? Is putting them together a moment? Does anybody read why? |
| **Wild corner** | Do people see what it costs and who may come, before they press? Do they stay to wait? |
| **Collection** | Do they find the search field and the filters? Is the difference between *seen* and *met* clear? Is an undeveloped frame an invitation or a gap? |
| **Lost roll** | Do people understand what to tear and pull without reading? Is there time to guess before a frame develops? |
| **Walking** | Can everything be ignored safely while walking? |

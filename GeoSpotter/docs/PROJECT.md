# GeoSpotter: the whole project

*Start here. What the game wants to be, what's there, how both apps are built, how the work goes, what comes next and what still has to be decided.
Last updated: 26 Dec 2026, the web at build 28, the app at build 24. Update it with every build that changes the direction, the structure or the plan.*

[1. In one minute](#1-in-one-minute) · [2. The vision](#2-the-vision) · [3. The game](#3-the-game) · [4. Where it stands](#4-where-it-stands) ·
[5. How it's built](#5-how-its-built) · [6. How the work goes](#6-how-the-work-goes) · [7. The plan](#7-the-plan) ·
[8. Decisions](#8-decisions-for-the-owner) · [9. Risks](#9-risks) · [10. Words we use](#10-words-we-use)

---

## 1. In one minute

GeoSpotter is a game you play outside: **Pokémon GO meets a field guide**, on the side of the animals. The map around you is real. The animals on it
live where they would in nature, by season, weather and time of day. You meet them with a camera.

- **You** walk to a park and photograph a robin. It goes into your collection, as a frame of film. You free animals from places that use them, they
  heal while you walk, and then you let them go.
- **Two apps, one world.** The **web version** is live and leads: every idea and rule starts there. The **Unity app** (iPhone first) follows the same
  rules. It exists because only an app can count your walks with the phone in your pocket.
- **Status:** both can be played from start to end, and both have everything of build 24. Builds 25 to 28 are on the web only: there the look and the photo game are tried out, and the app gets them when they're settled. The app has only run on a Mac and in the iPhone simulator so far.
- **Newest (build 28):** **pairs**, 82 of them: who belongs with whom, as riddles you solve outside; **look out for** a species, and the map lights up where it is; **a wild corner** you let grow with your pollen, where the ones you look out for come first;
  two wheels for the sun and for closer, so the whole picture is yours to draw on; upright screens only.
- **Before that:** you draw a circle round an animal and it's graded, quirks, lights over what's rare, shot lists, facts only for who's curious (27); a ring at a steady beat in the colour of your chance, shy animals, scents, a photo that develops (26); calm colours, swiping (25);
  the same fourteen parts in both apps (24); one style, *toys* (23); 739 species where they really live (22); dark animals far away, two types, *at ease* (21). Everything, per build: [HISTORY.md](HISTORY.md). What still differs between the two: [FEATURES.md](FEATURES.md#what-still-differs).
- **Next:** play it on a phone, and put the app on an iPhone. Then more animals of the night and more pairs outside Europe, lost rolls with a story, comparing collections, and walks that count while the app is closed.

## 2. The vision

**A walk that makes you look at the life around you, and care about it.** *(A proposed sentence. The table is what the owner decided; it holds for both apps until the owner
changes it.)*

| We believe | So in the game |
|---|---|
| **Animals are companions, patients and neighbours**, never prizes or fighters | You photograph them, walk with them, free them, care for them and let them go. Farm animals move to a sanctuary |
| **A photo is enough** | You never catch, feed or touch a wild animal, and nothing flashes. The best photo is the one it didn't mind. Then you look back at it, instead of wanting the next thing |
| **The content is outside** | Real parks, water, seasons, weather and daylight decide who's there. Nothing stands where you can't or shouldn't go |
| **One world for everyone** | A seed decides, not a server. The heron at the pond is there for everybody, with the same size and colours |
| **Your own photos are the heart** | The collection keeps what *you* met apart from what you've only *seen* on a lost roll, and you learn by looking: how big it was, what it eats, how it's doing in the wild |
| **The animals come first; learning is for who's curious** (owner, build 27) | Cute, quirky animals, rare finds and getting further are what a screen shows. Facts are folded up, never pushed, and reading them pays nothing. What you learn pays off by itself: a better photo, a rarer find ([UI.md](UI.md#what-comes-first)) |
| **Reward walking, never punish rest** | No streak to lose, no energy, no timers, no sad buddy |
| **Honest** | No real businesses, brands or monuments; the exception is fully vegan places. Symbolic scenes say what they are. Farms only when verified, never with a name |
| **Calm and cosy** | Every screen has one job and few words. One message at a time. No leaderboards, no shop |
| **People choose, not an AI** | What appears comes from lists we made, the real surroundings and the seed. AI helps to draft (code, facts, designs), never while you play |

**It isn't** a hunt, a quiz, an app that recognises animals through the camera, or a map that points at people.

**How it should look and feel:** a tilted toy world of simple shapes that you recognise at once, in the calm colours of a walk. The buttons over it are **toys** of painted wood: thick, round, and they
go down when you press them. Every page has its own colour, and one gold always says "you can do this now". Everything you collect is **film**: dark, with amber numbers. The rules: [UI.md](UI.md); all of it on
one page, with knobs to try something else: `tools/style.html`.

## 3. The game

```
 WALK ──► something in reach ──┬─► photograph it ──► a frame of film, a page per species ──► a buddy to walk with
  ▲       (dark until then)    │                ├──► half a pair ─► look out for the other half ─► the map shows where
  │                            │                └──► pollen ─► a wild corner, where you want it ─► who you look out for comes first
  │                            ├─► visit a stop ───► film for photos, pollen, meals for patients
  │                            └─► free an animal ─► it heals while you walk ─► back to the wild, or to a sanctuary
  └── every km: a signpost (every 5th: a lost roll of film), hearts for your buddy, the week's goal ◄──────┘
```

| There is | How much |
|---|---|
| Species | 739: 728 wild and 11 farm animals, in 128 shapes, each species in its own colours |
| Where they live | 60 regions in rings around you: your landscape, your country, your continent, the world. 100 to 200 species to find where most people live, and now and then a rare visitor |
| Types | ten roles in nature and six ways to photograph; every species has one of each |
| To collect | six looks of every wild species: 4,368 photos |
| Pairs | 82, of 147 species. In Europe you can finish 15 to 23 of them, in North America 6 to 13, elsewhere 1 to 10 so far |
| Places | 20 kinds: 7 kinds of stops, 10 symbolic scenes, captive places, places to bear witness at, 18,294 verified farms |
| Around you at any moment | about 2,000 things within 2.4 km |
| To walk for | a signpost every km, three weekly goals, lost rolls of film, badges, a buddy with four bond levels, up to eight patients |
| On lost rolls | five frames each, from six places. For a player in Amsterdam they show about 530 species that don't live there |

**What the loop still misses:** a reason to come back tomorrow, enough to meet at night, and anything to do together: with every region its own wildlife, comparing collections is worth something now.
The [plan](#7-the-plan) has an answer to each.

The game part by part, with its code in both apps and how to add to it: [FEATURES.md](FEATURES.md). Every place, item and reward, and what lives where: [CONTENT.md](CONTENT.md). Every species with its picture: `tools/species.html`. How it plays, and what to find out: [GAME-STATE.md](GAME-STATE.md).

## 4. Where it stands

✅ works · 🟡 partly · ⬜ not yet · — can't

| | Web (build 28) | App (build 24) |
|---|---|---|
| Map, camera, zoom with one finger, walking; season, weather and night | ✅ | ✅ |
| Wildlife and places, to the horizon, on open land only | ✅ | ✅ |
| Photo game | ✅ | ✅ |
| Collection on film, with search and filters; a page per species | ✅ | ✅ |
| Lost rolls of film, *seen* or *met* | ✅ | ✅ |
| Stops, clearing an area, stamps | ✅ | ✅ |
| Rescue, care, letting go | ✅ | ✅ |
| Signposts, weekly goals, a buddy beside you | ✅ | ✅ |
| 739 species, each where it really lives, in rings around you | ✅ | ✅ |
| Dark animals far away, two types per species, At ease, the camera's settings | ✅ | ✅ |
| One use for everything you carry: film speeds, meals, flowers for pollen; rewards that never hold you up | ✅ | ✅ |
| Calm screens: one job each, one style for all | ✅ | ✅ |
| Calm colours, the film in your camera, swiping in the menus, rolls that never wait | ✅ | ⬜ after the owner's yes |
| The ring in the colour of your chance, shy animals, scents, a photo that develops, sound on or off | ✅ | ⬜ after the owner's yes |
| A circle you draw, quirks, lights over rare animals, shot lists, your finest finds, what's wrong and what helps in the field notes | ✅ | ⬜ after the owner's yes |
| Pairs, looking out for a species, a wild corner; wheels for the sun and for closer; upright screens only | ✅ | ⬜ after the owner's yes |
| Hills | ✅ | ⬜ |
| A debug panel on the phone | ✅ | ✅ |
| Short buzzes · less motion | 🟡 not on iPhones · ✅ | ⬜ · ⬜ both need a small native plugin |
| Counting walks while closed | — | ⬜ the reason for the app |
| **Played on a real phone** | 🟡 up to build 20 by the owner; builds 21 to 28 still to be judged | ⬜ only in the iPhone simulator |

Part by part: [FEATURES.md](FEATURES.md). What the app does next: `Docs/ROADMAP.md` in its repository.

## 5. How it's built

### Where everything is

| Where | What | Who can see it |
|---|---|---|
| `portfolio/GeoSpotter/` | the web version and its documents | **public**, and live on GitHub Pages |
| `portfolio/data/geospotter-farms/`, `portfolio/tools/build_geospotter_farms.py` | the verified farms, and the script that makes the file | public |
| `portfolio/index.html`, section **Field tests** | the link to the game | public |
| `geospotter_unity/GeoSpotter-Unity-v1/` | the app: `Unity/` (the project), `Docs/`, `References/` (an inbox for new art) | private |
| Animal Farming Atlas | where the farms come from. Only what it has published may be used (`portfolio/data/README.md`) | private |

### One set of rules

```
 WEB                                                      APP
 js/config/     every number     ─┐
 js/data/       species, facts,   ├─ Tools/sync-web.sh ─►  Data/*.json, UI/Theme.uss,
                3D models, icons, │                          UI/Pieces.uss
                words, colours,   │
                film, the world  ─┘
 js/core/       every rule       ─── ported by hand ────►  Code/Core/ (C#)
      │                                                          │
      └─► tools/golden/*.json    ─── Tools/sync-web.sh ───►  must give exactly the same answers
```

A rule, a number or an animal is changed **on the web first**. The app copies the data, and its tests show what has to change in the C#. How to do it: [UNITY.md](UNITY.md).
**Only drawing and the network are written twice.** Everything else both apps need is data or a rule: when something has to look or behave the same, it belongs there, not in two places.

### Layers and parts, the same in both

Two questions say where something is. **What kind of code?** gives the layer, the folder at the top. **Which part of the game?** gives the folder in it: base, world, map, wildlife, places, photo, care, walking, film, progress, collection, models, screens,
debug. So everything about wildlife is in the folders called `wildlife`, in both apps, and one part can be changed, grow or go without reading the rest. [FEATURES.md](FEATURES.md) goes through them one by one, and says for each how to add to it.

| Layer | Does | Never |
|---|---|---|
| **core** | every rule of the game | draws, asks the network, or looks at the clock by itself |
| **services** | the world outside: GPS, map data, weather, storage | decides a rule |
| **render, ui** | draw: the map in 3D, the photo scene, menus | decide anything |
| **app** | the glue: what happens when. Features don't know each other: who has news says so, and who cares listens | draws |

The web has no build step and no server: plain JavaScript files, with MapLibre and three.js from a CDN. The app is Unity 6 with its own map renderer. In
all about 20,200 lines of JavaScript for the web, 10,600 of content (species, shapes, words…), which both share, and 34,000 lines of C#. The app has more because MapLibre and three.js do for the web what it does by itself. Each has some 4,000 to 6,000
lines of tests and tools besides.

### How a world appears without a server

1. The map tiles around you say what the land is: forest, meadow, water, town, closed ground.
2. The world is cut into cells. For each cell, a fixed calculation with the place and the half hour says what lives there, from the species that fit the region,
   the land, the season and the time of day.
3. Same place, same time, same map: the same animal, for everyone. That's why nothing random may enter `core/wildlife/spawns.js`.

### What we get from others

No keys and no accounts anywhere; both apps ask the same services, except where the table says so. Checked against their own pages in Nov and Dec 2026; check again before a release.

| Service | For | Terms | When it fails | When we'd earn money |
|---|---|---|---|---|
| **OpenFreeMap** | the map, and with it land, water, stops and names | no limits; commercial use allowed | no new areas: **everything depends on it** | fine; or host a copy |
| **OpenStreetMap via Overpass** (two public servers) | names and details of places, vegan places | shared, often slow | fewer places | get our own extract |
| **Mapterhorn** (web only) | hills | free, commercial use allowed | flat land | fine |
| **Open-Meteo** | weather | free for **non-commercial** use, 10,000 calls a day | no weather: the season decides how it looks | **needs their paid plan**, or another source |
| **Wikipedia** | nature places while Overpass is slow | credit needed | fewer places | fine, with credit |
| **Nominatim** (web only) | searching a place in the debug panel | one at a time, never automatic | no search | leave it out |
| **jsDelivr** (web only) | the libraries | free | the web version doesn't start | fine; or host them ourselves |
| **Animal Farming Atlas** | verified farms | the owner's own | the file is ours | fine |

Credits are on the intro screen and in the context menu of both (`js/data/screens/credits.js`): required by several of these.

### What's kept where

Everything stays on the player's device: no accounts, no server, no analytics. The web keeps saves in `localStorage` and photos in IndexedDB; the app keeps JSON
files and JPEGs. Both use the same field names, so a web player could move to the app one day. A lost phone is a lost collection, for now.

## 6. How the work goes

### Who does what

| | |
|---|---|
| **The owner** | decides the direction, plays each build on a phone, commits and deploys the web version, checks facts, brings art and accounts (Apple) |
| **Claude** | designs, builds, tests and documents. On the web it leaves the changes for the owner to commit. In the app's repository it works on a branch, opens a pull request, reviews it and merges it |

### From an idea to both apps

1. **Decide** and write down why ([DECISIONS.md](DECISIONS.md)). Big or unsure? Build it next to the game first, as with lost rolls (build 18 a try-out page, build 19 in the game).
2. **Web:** find its part in [FEATURES.md](FEATURES.md): the number in `config/`, the rule in `core/` with its golden rows, then the glue, the drawing and a debug button.
3. **Check:** the table below.
4. **Document:** the build number, an entry in [HISTORY.md](HISTORY.md), test steps in the README, what an agent must know in the [rule file](../AGENTS.md#before-you-change) of that subject, and this page.
5. **The owner** commits, deploys and plays it outside. What comes back goes first.
6. **App:** sync, port what the tests point out, build the drawing, play-mode check, pull request. Soon after: the longer it waits, the more has to be ported at once.

### What must always pass

| Check | Where | It proves |
|---|---|---|
| `python3 tools/check.py`, two seconds | web | the code holds together, every file is in its part and nothing is left unused; species, models, icons and places fit; every word can be read on its colour; no rule changed by accident; the documents are up to date |
| Every page and every look | web, in the browser: `tools/ui-check.js`, a minute | no picture is missing, nothing sticks out, no page says too much, the map follows the light and the weather |
| `Tools/sync-web.sh --check` | app | it has the web's latest data and the same folders |
| Core tests | app: `Tools/run-core-tests.sh` | the app has the same rules as the web |
| Play-mode check, some 310 things | app: *GeoSpotter › Checks › Everything* | the app can be played from start to end |
| Performance check | app: *GeoSpotter › Checks › Performance Check* | frame time and memory stay flat |
| Every shape | web: `tools/models.html`, `tools/film.html` | every species looks like itself |
| The test steps | web README, A (computer) and B (phone) | what only a person can judge |

### Which document for what

| Web (`GeoSpotter/`) | |
|---|---|
| **docs/PROJECT.md** | this page: vision, structure, plan, decisions |
| [README.md](../README.md) | what the game does, running, testing |
| [AGENTS.md](../AGENTS.md), `.claude/rules/` | for AI agents: what every change needs; the rules and traps per subject, loaded with the code they're about |
| [docs/TESTING.md](TESTING.md) | for AI agents: how to test |
| **[docs/FEATURES.md](FEATURES.md)** | the game part by part: what it does, its code in both apps, how to add to it; what still differs |
| **[docs/CONTENT.md](CONTENT.md)** | every species, shape, place, item and reward, and where content is missing (made from the data) |
| **[docs/CONSERVATION.md](CONSERVATION.md)** | ideas for who's curious: stories, what threatens an animal and what helps, with the evidence; what's built of it and what isn't |
| [docs/PAIRS.md](PAIRS.md) | the pairs: what was checked of each, its source, and which ones to look at first |
| **[docs/UI.md](UI.md)** | the style and how to change it, and every screen: its one job, what's on it, what's folded up; the rules for a new one |
| [docs/GAME-STATE.md](GAME-STATE.md) | how it plays: the experience step by step, the economy, what may go wrong, how to test it with players |
| [docs/HISTORY.md](HISTORY.md) · [docs/DECISIONS.md](DECISIONS.md) | what changed in each build · why, with the research |
| [docs/UNITY.md](UNITY.md) | how web and app stay the same, what only an app can do |
| [docs/MOVEMENT-REWARDS.md](MOVEMENT-REWARDS.md) · [docs/FILM-PACKS.md](FILM-PACKS.md) · [docs/ROOST.md](ROOST.md) | designs: walking (partly built) · lost rolls of film (built, with the research) · ideas from the app Roost |

| App (`GeoSpotter-Unity-v1/Docs/`) | |
|---|---|
| README · AGENTS | status, opening, testing · rules and gotchas for agents |
| ARCHITECTURE · TESTING-AND-PARITY · ASSETS | how the code works · how it's checked and kept equal to the web · models, art and licences |
| ROADMAP · DECISIONS · SESSION-LOG | what's next in the app · choices · what each session did |

### When you change…

| …this | …then also |
|---|---|
| anything that both apps have | `python3 tools/check.py --save` (it also writes CONTENT.md), a look at what changed, a sync to the app |
| a rule | the file in `.claude/rules/` that describes it |
| a species | its facts (the `-info.js` file next to it), its colours (`coat`), its two types (`role`, `approach`), where it lives (`lives`, `winters`, `away`, `brought`, `visits`), `CATALOG_VERSION` one up |
| a shape | its icon, the lists of who waits where (`config/places.js`), a look at it in `models.html` |
| what a part of the game does, or where it is | its chapter in FEATURES.md |
| a screen | its row in UI.md: its job and its budget of words |
| a colour, a size of type, a corner; words on a screen | `data/screens/theme.js`; `data/screens/words.js`. `check.py --save` writes `css/theme.css`, the sync brings both to the app |
| what you can search for | `data/collection/search.js`: a word may mean one thing only |
| how a frame of film looks | `FILM` in `app/collection/album.js` one up, so its pictures are made again; a look at `tools/film.html` |
| an outside service | `credits.js`, the table in section 5, its gotchas in `.claude/rules/world.md` |
| what's saved | the save's version and the step that updates old saves (`core/progress/old-saves.js`), in both apps |
| the direction | section 2 here, and DECISIONS.md |

## 7. The plan

In this order, with the reason. S, M, L = how big it is.

### Now: find out if it's good outside

| # | What | Why first |
|---|---|---|
| 1 | **Play it on a phone** (README, testing B): can you read every screen in the sun, do you find what's folded up, does the one-finger zoom feel right? From 28, first of all: are the wheels under your thumbs, and is drawing free of them now? Does half a pair make you go and look, and is a wild corner worth its pollen? From 26 and 27: is a circle's grade fair, and do you understand the ring's colour by yourself? From 25: are these colours calm *and* clear enough outside, does a swipe go where you meant? And from 21 and 22: is what you meet really from where you are, do dark animals make you curious, do you notice At ease? | Builds 21 to 23 change how the game feels and looks more than any before, and a computer can't tell. Build 24 should look and play exactly like 23: anything that doesn't is a fault |
| 2 | **The app on a real iPhone** (M; needs the Apple team), with builds 25 to 28 in it once they're settled. Its debug panel is ready: be anywhere, call any animal, see how much the phone can take, copy the log | It has only run in the simulator. Whatever that brings up comes before new features |
| 3 | **Check the species** in `tools/species.html`: the homes, the pictures, the facts and the two types, a region at a time. Start with your own | They're drafts, 739 of them. A game that teaches must be right, and this is what limits how many we can have |

### Next: finish the loop

| # | What | Why |
|---|---|---|
| 4 | **Fill what's thin** (M, content, a region at a time): more animals of the night, and more pairs outside Europe. Then *lost rolls with a story:* five frames that belong together, like *They came back* ([CONSERVATION.md](CONSERVATION.md#3-rolls-with-a-story)) | At night almost half of what you meet is one species ([GAME-STATE.md](GAME-STATE.md), risk 6), and a player in São Paulo can finish three pairs, one in Perth a single one. Pairs are built (28), so this is only writing and checking |
| 5 | **Compare collections** (S): a page of your region as one picture or a code to share, side by side with somebody else's | Two players in two countries now have different collections, with a part they share. That's the first thing to do together that needs no accounts |
| 6 | **Walks with the app closed** (L): HealthKit, then Health Connect | The reason for the app, and its 1.0. The design is ready ([MOVEMENT-REWARDS.md](MOVEMENT-REWARDS.md)) |
| 7 | **What only the web has** (S to M): short buzzes and "less motion" (one small plugin), then hills | The buzzes matter for how a photo and a tear feel; hills are for the eye |

### Later

| # | What | Why |
|---|---|---|
| 8 | **An export of a save**, to a file and into the app | A lost phone is a lost collection, and a web player could move to the app |
| 9 | **Stories, for who wants them:** of your patient, of your buddy's year; what an animal sounds like, its tracks ([CONSERVATION.md](CONSERVATION.md)) | The longest reading there'll be, hung on an animal you chose. Folded up, like everything there is to read |
| 10 | **Something for tomorrow:** guests of the season as rare finds (the waxwings are here!), expeditions | Reasons to come back that never punish |
| 11 | **Giving a print to a friend**, first by link; swapping only with accounts | Social without a server first ([FILM-PACKS.md](FILM-PACKS.md)) |
| 12 | **A release** | See below |

### Before a release

- [ ] Decide what it is and for whom (section 8, decision 1); privacy texts to match. For children, much stricter rules apply.
- [ ] Facts checked by a person; the animals' status against the IUCN list.
- [ ] Walking in demo mode no longer counts.
- [ ] The animal pack out of the app, or its licence checked.
- [ ] Open-Meteo's paid plan if money is involved; our own extract of places instead of public Overpass servers.
- [ ] App icon, launch screen, Apple's privacy manifest and answers, the health purpose in the store text.
- [ ] The card on the portfolio page (text and picture) and the game's own description. They still show the first version, before the photo game.

## 8. Decisions for the owner

| # | To decide | My advice | What waits for it |
|---|---|---|---|
| 1 | **What should this become**, and for whom? A portfolio piece, a free app, or something that earns its keep? | Decide after the first phone tests, before accounts, money or notifications | privacy, licences, the whole of "Later" |
| 2 | **How much a dark animal may give away.** You see its shape: a bird, a fox. One general shape for all would hide more | Keep the shapes: guessing who it is, is the fun, and you learn to look. Decide on the phone | – |
| 3 | **An Apple developer team** | Needed to put the app on a phone | plan 2, 6, 12 |
| 4 | **The models from the animal pack in the app** | Five are left: hen, tiger, chimpanzee, wolf and swan. Six went in build 20, because they showed another animal or the wrong colours (the jackal was a dog with a collar). Drop these five too: they don't match the rest, our own shapes are right now, and their licence still has to be checked | the look of the app |
| 5 | **A font for the words on film, and the app's screens in the web's** | Film: Barlow Condensed (open source; check the licence), because it wants a narrow one. Until then it's the phone's own, a little different per phone. Screens: the web has M PLUS Rounded 1c (open licence); the app has Apple's rounded letters on an iPhone and plain ones on Android, until those files go along | the look of film in both apps, and of the app on Android |
| 6 | **Reach of 100 m** (Pokémon GO: 80 m, and 40 m before 2020) | Keep it until the phone tests; then look at whether people still walk up to things | – |
| 7 | **Biking counts half** | Keep it | plan 6 |
| 8 | **Accounts and saves in the cloud** | Not before 1.0. Exporting a save to a file first (plan 8) | plan 11 |
| 9 | **Notifications** | Not in 1.0. Then only "your patient is ready" and the weekly goal, off until you turn them on | – |
| 10 | **Money** | None now, no shop. If ever: a price or a gift, never anything random | – |
| 11 | **More night animals and pairs, or story rolls first?** | Night animals and pairs: at night almost half of what you meet is one species, and outside Europe there are few pairs. Story rolls lean on facts that somebody checked | plan 4 |

## 9. Risks

| Risk | You notice it by | What we have, what we can do |
|---|---|---|
| **Too heavy for a phone** | heat, a stuttering map, an empty battery | Every limit is a number in `RENDER`; the debug panel shows which one helps. Decoys find the ceiling of a phone |
| **The apps drift apart** | a failing golden answer, a folder that only one of them has | Web first, sync, tests. Never fix a rule only in C#. Port soon after the web changes: what waits piles up |
| **A free service stops** | an empty map | The table in section 5. OpenFreeMap is the one that matters: its tiles can be hosted elsewhere |
| **The map is wrong** | an animal on a building site, behind a fence | `OPEN_LAND` closes what OpenStreetMap knows. Players' reports, later |
| **A symbol is read as an accusation** | "why is there a fur shop at my bakery?" | Always labelled. Ask it in every test |
| **Wrong facts, or a species where it doesn't live** | somebody corrects us | `tools/species.html` to check them with notes; a status only where sources agree |
| **A lost phone** | a lost collection | Export and import; accounts later |
| **Too many systems** | menus nobody opens | A new one must feed the loop in section 3 or replace something. Build 21 took out three (berries, seeds, trading) and has a budget of words per page |
| **It's all in one head** | questions nobody can answer | These documents, updated in the same change as the code |
| **Too much code to oversee** | a small change that needs ten files; code nobody dares to take out | Parts that can be read by themselves; `check.py` says what nothing uses, and stops when parts start to depend on each other in circles |

## 10. Words we use

| Word | Means |
|---|---|
| **stop** | a real place you visit for film, some also for meals: a park, pond, wood, sanctuary, vegan café, drinking fountain |
| **symbolic scene** | a made-up spot that stands for a kind of harm (a snare, a ghost net, a livestock truck); never about what's really there |
| **patient · meal** | an animal you freed, healing while you walk · what helps it along: as good as 500 m |
| **role · approach** | the two types of a species: what it does for nature · how to photograph it with respect, as a mode of a camera |
| **shy** | how hard an animal is to get sharp, in five steps from bold to very shy: our word for a level. Part of the world, the same for everybody |
| **sharp · it moved** | how a photo came out · the smear you get when the animal didn't hold still |
| **circle** | what you draw round an animal instead of tapping. It's graded in percents next to a perfect one: the rounder, the surer |
| **shot list** | the bonuses there are to get of a species, as pictograms you fill. All of them make its film finer |
| **quirk** | the little thing a kind of animal does: an owl tilts its head, a robin hops. In a **moment** you can photograph it |
| **field notes** | what there is to read about a species, folded up |
| **scent** | what a plant leaves on you when you photograph it. Used once, it puts one animal at ease |
| **at ease** | its heart stayed green the whole time: a photo the animal didn't mind |
| **wild corner** | flowers you let grow where you stand, for 1,000 pollen. For half an hour animals walk in, the ones you look out for first. No food and no calls: they come because it's a good place |
| **pair · half** | two species that belong together, and why · a pair you've met one of. The name of the other half stays secret, the riddle is the clue |
| **look out for** | mark a species (three at most): the map lights it up and points the way |
| **wheel · lamp** | what you turn to walk round an animal or come closer · what lights up when that's worth a bonus |
| **look** | one of the six versions of a species to collect: five colours (**skins**) and the **shiny**, which only you see |
| **coat · tint** | the real colours of a species' model · its accent colour in icons and rings |
| **shape** | one of the 128 3D models. Several species can share one, each in its own coat |
| **region · ring** | an area with its own wildlife, like Lapland or Japan · how far it is from you: your landscape (1), your country or its neighbours (2), your continent (3), the rest (4) |
| **rare visitor** | a species that doesn't live where you are, but passes by once in a while |
| **clearing · roamers** | photographing everything around a stop · the animals that come out after that |
| **seed** | the number everything in the world is calculated from |
| **chunk** | 280 × 280 m of wildlife, made in one go |
| **golden outputs** | what the rules give for fixed questions, saved as files. Both apps must give the same answers |
| **lost roll · pouch** | five frames of film from far away · the foil bag it's in: our pack of cards |
| **frame · finish** | a species on film, made from its 3D model: our card · the kind of film it's on, which says how rare it is |
| **met · seen** | you photographed one yourself, or cared for one · you only know it from a lost roll |
| **build** | one pass of work on the web version, with its own number |

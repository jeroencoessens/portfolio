# Field of Tiles: from Unity to the web

Source: `MyVeganWorld/` in the separate VeganWorld project (Unity 6000.5, URP, mobile portrait). Result: this folder, a browser prototype. This started as the plan and now describes what was built, and why. How to run, tweak and share it is in [README.md](README.md).

## 1. What had to survive the move

| Pillar | What it means in practice |
|---|---|
| Proportional truth | About 35% of the planet's habitable tiles are animal farming. At life size that is 38 million km², the figure from Our World in Data. Every number in the game links to its source. |
| The economy | Same costs, growth curves, timers and rewards as the shipped Unity scene, in **one editable file**, covered by parity tests. |
| Sandbox on a hexagon planet | Same tile grid and numbering, same Earth colours and masks, same walking speeds. |
| Visual identity | Flat olive and straw hexes with thin darker edges, flat red farms with fences and red barns, purple "ready" tiles, lime partner tiles, long soft shadows, Wolfer in a blue jumper. Menus use the Unity palettes. |
| Soft education | Facts are offered when something happens in the game and never block play. |

## 2. Technology choices

| Choice | Why |
|---|---|
| Plain ES modules, no build step | Edit a file, refresh, see it. Nothing to install. |
| three.js 0.180, pinned, from a CDN through an import map | Small repo, and one line to change if you want to host it yourself. |
| Simulation without DOM or three.js imports | The economy runs headless in Node for tests, and in the browser for the forecast in the lab. |
| Models built from primitives in code, drawn with instancing | No model files. The only texture is one Earth colour map. A building or animal is a few lines. |
| Gamma-space rendering | The Unity project renders in Gamma, so the same RGB values give the same colours. |

```
js/config/   economy.js    every number that shapes pacing (start here)
             tunables.js   how the Economy Lab presents them, and the presets
             content.js    buildings, regions, cities, species, all texts of the tutorial and hints
             facts.js      figures, facts and their sources
             whatif.js     guesses about the land we need
             daily.js      friends and their stories, questions, goals of the day
             requests.js   what farmers and animals ask for
             farmers.js    who you can talk with, and what is said
             laws.js       laws and where they exist
             stars.js      what to work towards in a region
             levels.js     what opens at which level, and what is said about it
             look.js       colours and light
js/sim/      the rules: game, states, hexasphere, worldgen, rng, vector, walker, tutorial,
             missions, wildlife, guardians, atlas (cities), regions, talks, lessons, laws,
             requests, stars, levels and guide (what is open, and the lesson that comes with it),
             clock, wild and days (what goes on while the game is closed),
             workshop (better buildings, and looks), ways (what brings and takes a resource),
             impact, save, bot (the automatic player behind the forecast)
js/view/     scene puts everything together, reactions shows what happens in the game
             planet, ground, life                  the planet and what moves over it
             daytime, sky, shadows, lamps          sun and moon, and the lights at night
             space                                 small pictures of the planet for the menus
             props, models, shapes, things         what stands on the tiles
             animals, bodies, creatures            animals
             people, characters, player, vehicles  people
             markers, particles, effects, camera, portraits, materials, copies, place, motion, pace
js/ui/       hud puts the screen together: resources, quest, notes, tools, actions, questions
             situation   what you can do right here
             panels      opens the menus in menus/, one file for each
             labels, pins, globe, trip, compass    names, faces and travelling
             start, setup, reveal                  before and after the tutorial
             input, keys, tap, swipe, layout, hints, news, sound, haptics
             share, postcard, browser              what leaves the page
             parts, dom, format, icons, pictures   what the interface is made of
js/app.js    connects the three, js/main.js starts it
css/         base (colours, buttons), screen, world (labels), menus, start
tests/       rules and parity tests, plus a script that plays the real page
tools/       local server, single-file export, comparison of economies, simulation of
             several days, mask baking, test runner
gallery.html every model on one page
```

## 3. Unity → web

| Unity | Web | Notes |
|---|---|---|
| `Hexasphere` (vendor) | `sim/hexasphere.js` | Same subdivision order, so tile numbers match Unity. |
| `WorldGenerator.HexaModification` | `sim/worldgen.js`, `sim/rng.js` | Includes a port of .NET's seeded `System.Random`. The same numeric seed gives the same farm layout, apart from possible differences on coastlines (Unity compresses its mask textures). |
| Four overlapping tile dictionaries | One state per tile in `sim/game.js` | They caused most of the save and occupancy bugs listed in `CODEBASE_AUDIT.md`. |
| `NegativeTile`, `NeutralTile`, `NPCBehaviour` | Rules in `sim/game.js`, looks in `view/props.js` and `view/models.js` | |
| `BuildingMenu`, `BuildItem`, `TradeResources` | `config/economy.js`, `ui/menus/build.js`, `ui/menus/shop.js` | |
| `MissionManager` | `sim/missions.js` | One mission at a time plus a queue, as in Unity. |
| `AnimalPhotoManager`, `Habitat/*` | `sim/wildlife.js` | 77 species in 12 land regions, same rarity weights. Two small regions are topped up with city wildlife, so the codex has 79 entries. |
| `GuardianControls`, `WalkingAgent` | `sim/guardians.js` | Free a guardian's area to get a boat, bus or plane. Unity has three guardians, all in Europe. Here every region has one. |
| `SaveLoad`, `PlayerData` | `sim/save.js` | 3 slots in browser storage, versioned. Saves can be copied as text to another device. |
| `TutorialSteps`, onboarding world | `sim/tutorial.js`, `ui/quest.js`, `ui/hints.js`, `ui/menus/help.js` | **Redesigned**, see section 5. |
| `TouchInputController.QuickZoom` | `view/camera.js`, `view/markers.js` | When a Partner grows, the camera pulls back, the new land lights up, and the camera returns to where it was. It stays put while a menu is open and when the device asks for less motion. |
| `UnityGmail`, `IAP/` | Not ported | The mail script contains a personal address, and the purchases were simulated. The shop keeps its trades and the donation link. The two boxes that sold signups for mission credits are only in the preset Unity. |
| Third-party `A_*` packs | Not ported | Replaced by our own primitives, so the build does not redistribute paid assets. |

## 4. The economy as shipped in Unity

These are the values serialized in `EarthScene.unity` and the prefabs. They differ from the defaults in the scripts, and they are what a player of the Unity game actually gets. In the lab they are the preset Unity. What Unity calls pity is called insight here, see section 6.

- **Farm tile**: 7 steps to win over, one every 0.5 s while standing on it. 1 signup per step, 5 on the last one. Industrial hubs give 5 and 25, and need an Advisor.
- **No influence**: standing on a red tile gives 1 pity every 0.5 s instead. So does a peaceful tile, such as crops or a forest.
- **Touching**: a farm or peaceful tile counts from about 2.8 units from its middle, and a tile is 4 wide. Where three farms meet, you win over all three at once. A Partner takes your support from 3.3 units. Both follow from the colliders in the prefabs: radius × largest scale, plus the 0.5 radius of the player.
- **Partner**: levels cost 25, 25, 50, 100, 200 … doubling up to 6400. Each level adds one step of reach and +1 power, which is added to every signup you earn.
- **Income**: every 20 s, `floor(rate × 20) + number of Partners` for each resource you produce.
- **Where you can build**: inside your reach only on land you freed. A Partner covers the wild land around it with grass, and that counts as taken. Outside your reach any free land will do, but only for a new Partner: 30 pity (+10% each), or 500 signups, 250 votes, or 1 mission credit.
- **Missions**: 2 s after a Partner's first level-up it asks for 3 buildings or 5 freed tiles. Finishing it makes the Partner an Advisor and brings 25 votes and 10 pity.
- **Liberating**: 5 pity per tile, or take a real-world action for +50 votes and +1 mission credit per tile.
- **Buildings**: Crops 20, Forest 50, Township 100, Sanctuary 200, Reserve 200, Partner 300, Advisor 1000 signups; New Tech 200 pity. Forest, Township, Sanctuary, Reserve and New Tech get 10% more expensive with each one you buy.

## 5. A new, simpler tutorial

The Unity tutorial uses six blocking pop-ups inside a throwaway mini-world, which is wiped and rebuilt when it ends. It explains reach only after the player has already hit that wall.

The web version teaches the core loop **in the real world, by doing it**, in five one-line goals. Nothing pauses, everything built is kept, and it can be skipped at any time.

| # | Goal on screen | What it teaches | What helps |
|---|---|---|---|
| 1 | Build your first **Partner** here | Partners give you influence | The tile glows, then the Build button |
| 2 | Stand on a **red tile** to gather support | Influence lets you change farms | An arrow points the way |
| 3 | The residents are ready. **Liberate** this tile! | Purple means ready | The Liberate button |
| 4 | Give the land back: grow a **Forest** | A building earns for you | The Build button |
| 5 | Bring signups to your **Partner** | Investing grows your reach | An arrow points the way |

Then comes the second level. Its button pulls the camera back to show the whole planet in red: *this is what is left*. That is the point of the game, so it is where the tutorial ends.

Everything after that opens one by one, with a level for each: the animals, the farmers, wild places, flying and so on. A level-up screen says what is new, and its button starts a lesson of one or two steps that looks like the tutorial. Until then the button, the menu or the resource is not there.

What is not a feature but a situation, such as water, an industrial hub or a tile that nobody listens on yet, gets one hint the first time the player meets it. Only its title appears, for six seconds, and a tap opens the explanation. After that it waits under Help, which counts the ones nobody opened. Help also keeps the five steps, every level with its lesson, the resources and the controls.

A small button in the bottom left corner sometimes offers background information, such as "What do we get back for it?". The answer opens only if the player is curious.

## 6. Deliberate changes

Where it makes sense, each one has a number or switch in `config/economy.js`.

1. **Tiles keep their size.** A smaller or larger planet has fewer or more tiles of the same size, so walking feels the same everywhere.
2. **Regions follow real latitudes and longitudes.** This decides which wildlife lives where.
3. **You walk around large buildings.** Plants, barns and fences duck when the player gets close, so Wolfer stays visible.
4. **Each farm keeps its own animals** (cows, pigs or chickens), so what you free is what you saw.
5. **Discount on freed land.** Unity has a 25% discount, but it is gone while you stand on the freed tile itself, which is where you build. Here it works, so freed land stays the best place to build (`build.freedDiscount`).
6. **New Tech does something.** In Unity it takes the payment and builds nothing. Here it is a food lab that earns votes.
7. **Vehicles are earned, and every region has its own.** The Unity scene has all three unlocked by debug settings. Here fourteen guardians hand them out. A second bus or boat is not faster, it is another look. The lab has a button that gives them all.
8. **The resources stay in the top bar**, in order from common to rare. The first two are always there, votes and mission credits join at a level. A tap tells where a resource comes from and what it is for, and a mission shows the credit that it brings.
9. **CO₂ became CO₂e.** The 7.2 billion tonnes are CO₂ equivalents and our own calculation from published shares. The game says so.
10. **North stays on top**, on the globe and while you walk, also after a flight. So the stick always means the same. A setting lets the camera turn freely.
11. **Ocean layer left out.** It is switched off in the shipped scene.
12. **An economy that lasts for weeks.** In Unity, liberating can push pity below zero, a Partner level never costs more than 6,400, and votes, credits and pity pile up. All of that takes the choice out of the game after a while. The README lists what is different here and what it does. `OUR_CHANGES` holds our numbers, the preset Unity has the old ones.
13. **You can build on every free green tile.** Unity only allows it on land you freed, which is hard to tell apart from wild land there. Here a sprout marks what you freed, and `build.onlyFreed` brings the old rule back.
14. **Income starts with your first building.** Unity pays nothing until its tutorial is over. Here the tutorial is part of the real game.
15. **The daily sample is daily.** The Unity shop calls it that, but gives it as often as you ask.
16. **Animals pose on any free land near a new building.** In Unity they need a tile with nothing at all on it, not even grass, so they only show up around the edge of your reach.
17. **Tapping works up to six tiles away**, also during the tutorial. In Unity it works at any distance, but only after the tutorial.
18. **Guardians stand on land without a farm.** They move to the nearest free tile when needed.
19. **Two save problems are gone.** In Unity, buildings far away earn nothing after loading until you come near, and an unfinished mission is replaced by a new random one.
20. **You begin where you like.** Unity always starts in Germany. Here the first screen is the planet: tap a place, or pick a city. The game suggests Vienna, because there is a lot of red land around it. Planets from before this change keep their start.
21. **Pity became insight.** You also get it at crops, at a forest and from a talk, and there nobody deserves pity. It is what you learn from people, animals and places. In the code and in saves it is still `PITY`, so older planets keep working.
22. **More life on the planet, and more light.** The land has the colours of the same picture of the Earth as in Unity, brought up to daylight, because on a phone the originals were almost black. The coasts, the shadows of clouds, the sloping edges of the tiles, the light on the globe, and the birds and butterflies over freed land are ours. When you free a tile, the colours come back in a wave.
23. **One quiet interface.** The Unity screens have a colour for every button. Here everything that is always there looks the same and has an icon instead of a word, and a colour means that something can be done now.
24. **Every building has three looks.** They cost and earn the same. You unlock the second with votes and the third with mission credits, once (`looks`). Whoever asks you for a look brings it along. The build menu shows them as pictures, and suggests another one each time. Animals have their favourites, and those come to see it first.
25. **A strong Partner is heard further away.** In Unity a higher level only makes the area larger. Here the farms around you take the step as well, and you free them in one wave (`farm.waveEvery`).
26. **What you did in real life counts once a day.** In Unity it frees land as often as you press the button. Here each of the three actions brings votes and a credit, and frees the tiles that are ready (`liberation.activismPerTile`).
27. **Labels wait until you come close.** Unity writes above everything in view. Here at most four things have words, and the rest is a small sign.
28. **A quicker start.** With fewer than 30 signups, insight comes four times as fast, so you can always find a new Partner soon. After the tutorial you have 60 insight (`pity.lowSignups`, `tutorial.insightReward`).
29. **The player has a level, and everything opens one by one.** Unity shows every button, menu, building and price from the first minute. Here a level opens one thing at a time and teaches it (`levels.on`). Places never wait for a level.
30. **Where nobody helps you, there is one button.** Outside your reach a Partner is all you can build, for one of four prices. Here the menu says so, shows what this Partner would open, and has one green button.
31. **Every climate looks like itself.** In Unity the land under a farm is red and nothing else. Here you also see where on Earth it stands: snow, tundra, desert or jungle, each with its own plants.
32. **Day and night.** Unity has a sun that can turn, but it is switched off in the shipped scene. Here it goes around the planet, a day takes ten minutes, and at night the windows are lit. It changes nothing in the rules.
33. **Buildings keep their price, and get better.** In Unity the next one of a kind costs 10% more, so whoever builds a lot pays a lot. Here it always costs the same, and what opens later costs four or five times as much. Every Partner looks after a few of each kind (`income.X.care`), and insight makes all of a kind better at once (`workshop`).
34. **Every mission brings a mission credit, and the shop trades one way**: signups for votes, and votes for one credit a day. So the rarest resource has a source that everybody meets (`missions.credits`, `trades`).
35. **Pollution reaches two tiles.** The brown land around a farm is an idea from Unity, where it is one tile wide. Here it gets stronger with every farm around, and you also see it on the globe.
36. **A factory you freed stays standing.** It loses the red, the fence and the smoke, and nature grows around it.

## 7. Added after the move: people, and reasons to come back

The Unity game had no people to talk with, and one reason to come back: a free gift once a day. These parts are new, and a player who ignores them can still do everything else.

| Part | Files | What it adds |
|---|---|---|
| Talking with farmers | `config/farmers.js`, `sim/talks.js`, `ui/menus/talk.js`, `ui/pins.js`, `view/people.js` | Sixteen farmers with a story, at least one in every land region. The right question frees the farm and makes a Partner, anywhere on the planet. Others come up to you now and then. You can read every talk again. |
| Going anywhere | `sim/atlas.js`, `ui/menus/travel.js`, `ui/menus/region.js`, `ui/trip.js`, `ui/pins.js`, `ui/setup.js`, `view/vehicles.js` | You choose where to begin, and fly to farmers, 75 cities, guardians and your own Partners for free. One menu shows who wants to talk and has a page for every region, and every flight asks first. |
| Levels | `config/levels.js`, `sim/levels.js`, `sim/guide.js`, `ui/menus/level.js`, `ui/menus/levelup.js` | What you do brings XP. Sixteen levels open one thing each, with a screen, a gift and a short lesson. What is still closed is hidden, or grey in a menu that you already use. |
| Stars | `config/stars.js`, `sim/regions.js`, `sim/stars.js`, `ui/menus/star.js` | Something to work towards in every region: five in Europe, two in the others for now. |
| What freed land means | `sim/impact.js`, `config/facts.js`, `ui/menus/impact.js` | The Planet menu turns your freed tiles into land, animals and greenhouse gas on the real Earth, with the sum and its sources. |
| What if | `config/whatif.js`, `ui/menus/whatif.js` | Five guesses about how much farmland we would need, for example if everybody ate plants. The planet shows your guess, then the answer from a study. |
| Then and now | `view/space.js`, `ui/postcard.js` | Your planet on the first day next to today, also as a picture to share. |
| Lessons | `sim/lessons.js`, `ui/menus/talk.js` | Every region has something that already works. Talk with a farmer there, and it works on the whole planet. |
| Wild places | `sim/wild.js`, `sim/clock.js` | Freed land that grows in real time. The longer it takes, the rarer the animal that moves in. |
| Hours away | `sim/days.js` | Buildings earn a little while the game is closed. |
| Laws | `config/laws.js`, `sim/laws.js`, `ui/menus/laws.js` | Eight laws for every region, passed with votes on its page. Each one changes a rule there and shows where something like it exists in real life. |
| Small requests | `config/requests.js`, `sim/requests.js`, `ui/menus/today.js` | Farmers and animals you know ask for something to build or to free. There is no hurry. |
| Friends | `config/daily.js`, `ui/menus/today.js`, `ui/menus/friend.js` | Three animals from the freed farms. Each visit tells the next part of a story, followed by a fact with its source. |
| Goals and a question | `config/daily.js`, `ui/menus/today.js` | Three small goals a day, and a question to guess at before the answer opens. |

The rules behind them, worth keeping when you add something:

1. **Waiting ends in something that stays**: an animal in the codex, a place that is healed, a part of a story.
2. **Missing a day costs nothing.** Days are counted, never streaks. An animal waits as long as you need.
3. **The longest wait is 20 hours, not 24**, so nobody has to come back later every day.
4. **Hours away earn very little.** Eight hours are 1,440 payouts, so even 1% is worth almost five minutes of normal income.
5. **The stories are made up, the facts are not.** They are shown apart, and every fact has a source.
6. **Time follows the clock of the device.** Whoever changes it only skips their own waiting, because nothing is shared between players.
7. **Nobody is the enemy.** Every farmer has a good reason to go on. The answer that helps is about that reason, never about winning an argument.
8. **A talk never fails.** The other answers show what matters to this person, and then you try again.
9. **The whole planet takes part.** A part of the world may have more stories than another, but none has nothing, and none is closed.
10. **Every region teaches the others.** You come to help and you leave with something you learned. No region is only a problem that others solve.
11. **Travelling is never needed.** The lessons help a little, so whoever stays in one place does not fall behind.
12. **Nothing moves you without asking.** Every way to travel goes through the same card, which says where you go and stays until you are there.
13. **What somebody told you stays.** A talk can be stopped, continued and read again.
14. **A day has an end.** After the third goal the game says what you did, and that you can stop here.
15. **A star is a reward, never a gate.** Every region has some, in any order, and nowhere do you need one to go on.
16. **A level opens what you can do, never where you can go.** Whoever is in a hurry can skip every lesson, and nobody has to pay or wait for a day to go by.

## 8. How it was checked

- `tests/suite.js` compares the rules with the Unity numbers and with reference output of .NET's random generator. It runs in Node and in the browser.
- After the build, the rules were compared with the Unity code once more, separately from the first reading. The base numbers matched. The touch distances, the rule for where you can build and a few timings did not, and were corrected. What still differs is in section 6.
- `tests/play.js` plays the real page through its own buttons, talks included. The tutorial was completed this way on three planet sizes.
- Starting was checked from all 75 cities on four planet sizes: always in the same region, and with the tutorial working. Planets from the version before were loaded without changes.
- The first ten minutes were measured in the 57 cities that the game offers as a start, on several planets each. The README has the results.
- Every level-up screen and every lesson was played with real touches at four sizes. The first three days were simulated for seven kinds of players, slow and fast, to time the levels. How it feels to people was not tested yet.
- Layouts were checked at 15 sizes from 320 × 568 to 2560 × 1440 pixels, upright and sideways, in an emulated viewport: nothing overlaps, nothing is cut off, every text fits its button, also with very high prices, and how much of the middle stays free.
- The colours of the land were looked at in 26 places, and the light at nine hours of the day. Through a dark filter, farms still show at once by day, at dusk and at night, in four climates. While the sun moves, less than 1% of the picture flickers.
- The first minutes, the Today menu, a talk and the version on the home screen were also tried in Safari in the iPhone simulator (iOS 27). A real phone was not part of these checks.

# Field of Tiles: from Unity to the web

Source: `MyVeganWorld/` in the separate VeganWorld project (Unity 6000.5, URP, mobile portrait). Result: this folder, a browser prototype. This started as the plan and now describes what was built, and why. How to run, tweak and share it is in [README.md](README.md).

## 1. What had to survive the move

| Pillar | What it means in practice |
|---|---|
| Proportional truth | About 35% of the planet's habitable tiles are animal farming. At life size that is 38 million km², the figure from Our World in Data. Every number in the game links to its source. |
| The economy | Same costs, growth curves, timers and rewards as the shipped Unity scene, in **one editable file**, covered by parity tests. |
| Sandbox on a hexagon planet | Same tile grid and numbering, same Earth colours and masks, same walking speeds. |
| Visual identity | Flat olive hexes with thin dark edges, flat red farms with fences and red barns, purple "ready" tiles, lime partner tiles, long soft shadows, Wolfer in a blue jumper. Menus use the Unity palettes. |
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
             content.js    buildings, regions, species, all texts of the tutorial and hints
             facts.js      land-use figures and their sources
             look.js       colours and light
js/sim/      hexasphere, worldgen, rng, game (the rules), missions, wildlife, guardians,
             tutorial, walker, save, bot (the automatic player behind the forecast)
js/view/     scene, planet, ground, props, models, shapes, animals, creatures, player,
             markers, particles, sky, camera, portraits, materials, place, pace
js/ui/       hud, labels, hints, help, panels, lab, chart, landbar, start, input, sound,
             situation, share, icons, dom
js/main.js   connects the three
tests/       rules and parity tests, plus a script that plays the real page
tools/       local server, single-file export, comparison of economies, mask baking, test runner
gallery.html every model on one page
```

## 3. Unity → web

| Unity | Web | Notes |
|---|---|---|
| `Hexasphere` (vendor) | `sim/hexasphere.js` | Same subdivision order, so tile numbers match Unity. |
| `WorldGenerator.HexaModification` | `sim/worldgen.js`, `sim/rng.js` | Includes a port of .NET's seeded `System.Random`. The same numeric seed gives the same farm layout, apart from possible differences on coastlines (Unity compresses its mask textures). |
| Four overlapping tile dictionaries | One state per tile in `sim/game.js` | They caused most of the save and occupancy bugs listed in `CODEBASE_AUDIT.md`. |
| `NegativeTile`, `NeutralTile`, `NPCBehaviour` | Rules in `sim/game.js`, looks in `view/props.js` and `view/models.js` | |
| `BuildingMenu`, `BuildItem`, `TradeResources` | `config/economy.js`, `ui/panels.js` | |
| `MissionManager` | `sim/missions.js` | One mission at a time plus a queue, as in Unity. |
| `AnimalPhotoManager`, `Habitat/*` | `sim/wildlife.js` | 77 species in 12 land regions, same rarity weights. Two small regions are topped up with city wildlife, so the codex has 79 entries. |
| `GuardianControls`, `WalkingAgent` | `sim/guardians.js` | Free a guardian's area to unlock the boat, bus or plane. |
| `SaveLoad`, `PlayerData` | `sim/save.js` | 3 slots in browser storage, versioned. Saves can be copied as text to another device. |
| `TutorialSteps`, onboarding world | `sim/tutorial.js`, `ui/hints.js`, `ui/help.js` | **Redesigned**, see section 5. |
| `TouchInputController.QuickZoom` | `view/camera.js`, `view/markers.js` | When a Partner grows, the camera pulls back, the new land lights up, and the camera returns to where it was. It stays put while a menu is open and when the device asks for less motion. |
| `UnityGmail`, `IAP/` | Not ported | The mail script contains a personal address, and the purchases were simulated. The shop keeps its resource trades and the donation link. |
| Third-party `A_*` packs | Not ported | Replaced by our own primitives, so the build does not redistribute paid assets. |

## 4. The economy as shipped in Unity

These are the values serialized in `EarthScene.unity` and the prefabs. They differ from the defaults in the scripts, and they are what a player actually gets.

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
| 1 | Build your first **Partner** here | Partners give you influence | The tile glows, then the BUILD button |
| 2 | Stand on a **red tile** to gather support | Influence lets you change farms | An arrow points the way |
| 3 | The residents are ready. **Liberate** this tile! | Purple means ready | The LIBERATE button |
| 4 | Give the land back: grow a **Forest** | Freed land earns for you | The BUILD button |
| 5 | Bring signups to your **Partner** | Investing grows your reach | An arrow points the way |

Then the camera pulls back to show the whole planet in red: *this is what is left*. That is the point of the game, so it is where the tutorial ends.

Everything else (hubs, pity, missions, wildlife, guardians, auto-walk, water, far-away Partners) gets one hint the first time the player meets it. Only its title appears, for six seconds, and "More" opens the explanation. After that the hint moves to the Help button, which counts the ones nobody opened. The Help menu keeps them all, next to a summary of the five steps, the resources and the controls.

A small button in the bottom left corner sometimes offers background information, such as "What do we get back for it?". The answer opens only if the player is curious.

## 6. Deliberate changes

Where it makes sense, each one has a number or switch in `config/economy.js`.

1. **Tiles keep their size.** A smaller or larger planet has fewer or more tiles of the same size, so walking feels the same everywhere.
2. **Regions follow real latitudes and longitudes.** This decides which wildlife lives where.
3. **You walk around large buildings.** Plants, barns and fences duck when the player gets close, so Wolfer stays visible.
4. **Each farm keeps its own animals** (cows, pigs or chickens), so what you free is what you saw.
5. **Discount on freed land.** Unity has a 25% discount, but it is gone while you stand on the freed tile itself, which is where you build. It is 0 here for parity, and one number turns it on (`build.freedDiscount`).
6. **New Tech does something.** In Unity it takes the payment and builds nothing. Here it is a food lab that earns votes.
7. **Vehicles are earned.** The Unity scene has all three unlocked by debug settings. Here the guardians hand them out, and the lab has a button that gives them all.
8. **Votes and mission credits appear in the top bar once you have earned some**, so a new player sees only two resources.
9. **CO₂ became CO₂e.** The 7.2 billion tonnes are CO₂ equivalents and our own calculation from published shares. The game says so.
10. **The globe view keeps north up.**
11. **Ocean layer left out.** It is switched off in the shipped scene.
12. **Debt is still allowed.** As in Unity, liberating can push pity below zero. `liberation.allowDebt` turns that off, and the README explains why you may want to.
13. **A sprout marks freed land.** That is where you can build, and in Unity it is hard to tell apart from wild land. `build.onlyFreed` opens up wild land too.
14. **Income starts with your first building.** Unity pays nothing until its tutorial is over. Here the tutorial is part of the real game.
15. **The daily sample is daily.** The Unity shop calls it that, but gives it as often as you ask.
16. **Animals pose on any free land near a new building.** In Unity they need a tile with nothing at all on it, not even grass, so they only show up around the edge of your reach.
17. **Tapping works up to six tiles away**, also during the tutorial. In Unity it works at any distance, but only after the tutorial.
18. **Guardians stand on land without a farm.** They move to the nearest free tile when needed.
19. **Two save problems are gone.** In Unity, buildings far away earn nothing after loading until you come near, and an unfinished mission is replaced by a new random one.

## 7. How it was checked

- `tests/suite.js` compares the rules with the Unity numbers and with reference output of .NET's random generator. It runs in Node and in the browser.
- After the build, the rules were compared with the Unity code once more, separately from the first reading. The base numbers matched. The touch distances, the rule for where you can build and a few timings did not, and were corrected. What still differs is in section 6.
- `tests/play.js` plays the real page through its own buttons. The tutorial was completed this way on three planet sizes.
- Layouts were checked at 13 sizes from 320 × 568 to 1920 × 1080 pixels, upright and sideways, in an emulated viewport. Real phones were not part of these checks.

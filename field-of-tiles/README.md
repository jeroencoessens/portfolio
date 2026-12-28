# Field of Tiles, web version

A browser prototype of a Unity game (`MyVeganWorld` in the separate VeganWorld project). It is live at https://jeroencoessens.github.io/portfolio/field-of-tiles/. Walk around a hexagon planet where every red tile is land we use for farmed animals, in true proportion. Begin where you like, talk with the farmers, win over the residents, free the land, and decide what grows there instead.

There is nothing to install and no build step: edit a file, refresh the page. A refresh puts you back where you were.

## Run it

From this folder:

```bash
python3 tools/serve.py
```

Open http://localhost:8080. An internet connection is needed, because three.js comes from a CDN. To try it on your phone, on the same wifi:

```bash
python3 tools/serve.py --lan
```

## Tune the economy

Press **L** in the game, or open it from the settings. The Economy Lab lets you:

- **change any number while playing.** It works at once. Changed numbers turn yellow, with the standard value and an undo button below them.
- **see the effect before you play.** An automatic player runs 10 to 60 minutes in a moment and compares your numbers with the standard. It plays without talking to farmers.
- **start from a preset**: Full game (the standard), Unity, Quick demo, Builder or Long haul.
- **share it.** "Copy link" gives a link that opens the game with your numbers and the same planet.
- **skip the waiting** with the test tools: free resources, 10× speed, an hour or a day later, all vehicles, all lessons.

The standard is `OUR_CHANGES`, at the top of [`js/config/economy.js`](js/config/economy.js). It lists only what differs from Unity, and those two lines are the preset Full game:

- Partner levels keep getting dearer until 100,000. In Unity the price stops at 6,400.
- You earn insight before you spend it. In Unity it can go below zero.

To make your own numbers the standard, press "Copy JSON" and paste the result there. The Unity values stay below it as the reference, and the preset Unity plays them.

### What the forecast says about the Unity numbers

Tiles freed after 20 minutes. Each row is the average of 12 automatic runs on four planets, and chance alone can move it by about 7%. The automatic player never hesitates, so compare the numbers with each other and not with real players.

| Change | Tiles freed | Compared with Unity |
|---|---|---|
| Unity as shipped | 196 | |
| No insight debt | 134 | −32% |
| No insight debt, and 10 insight per tile | 112 | −43% |
| 10 insight per tile, debt allowed | 192 | −2% |
| No signup power from Partner levels | 131 | −33% |
| Only one farm at a time (touch distance 1.08) | 174 | −12% |
| 10 steps per farm instead of 7 | 180 | −8% |
| Each Partner level 1.6× as expensive, instead of 2× | 234 | +19% |
| Preset Full game, the standard here | 134 | −32% |

**Insight is not a real cost in Unity**, where it is called pity. Liberating may push it below zero without limit: the automatic player ends up hundreds of points in debt and nothing happens. That is why doubling the price hardly matters, while switching debt off slows the game down by a third. The standard switches it off, so insight and the real-world actions are a real choice. Talks make up for part of it: each one brings 20 or 40 insight.

To make this table again, or to compare sets of your own, edit the list at the top of [`tools/compare.mjs`](tools/compare.mjs) and run:

```bash
tools/node.sh tools/compare.mjs
```

### What happens over several days

The forecast plays one session. This plays three short sessions a day, with the hours in between, and shows where the signups come from:

```bash
tools/node.sh tools/days.mjs
```

Examples for other days, sessions and numbers are at the top of [`tools/days.mjs`](tools/days.mjs). After four weeks:

| Numbers | Tiles freed |
|---|---|
| Unity (add `28 3 4 '{}'` to the command) | 668, of which 662 in the first two weeks |
| The standard (add `28`) | 2,087 |

In Unity a Partner level never costs more than 6,400. After a while another level is always the best buy, so the automatic player hardly frees land any more. With the standard numbers the price rises until 100,000.

## The whole planet is open

Nothing is locked, and no part of the world is finished.

- **You choose where to begin.** Tap the planet on the first screen, or pick a city. The game suggests one with the same clock as your device, and nothing leaves the device for that. Later you can zoom in on the title screen, look around and tap a city to begin a new planet there. Your first Partner then stands on a free tile close by, in the same region.
- **You can fly anywhere, for free.** The menu "People and places" (V) lists everyone you can talk with, and by region the guardians, 51 big cities and your own Partners. On the globe you tap them.
- **Every flight asks first**, wherever you press it. A card then shows where you are going until you stand on the ground, and "Fly back" brings you back. What is close by you can also walk to: "Show me the way" gives you an arrow.
- **Every region has a guardian with a vehicle from there**, such as a felucca on the Nile or a school bus on the Great Plains. One bus is as fast as another, so this is about how they look. In the shop you choose between the ones you have.
- **Every region teaches something that works everywhere.** Talk with one farmer in Niger, and wild places take 20% less time on the whole planet.

| You learn it in | What it does everywhere |
|---|---|
| Europe | Missions bring 40% more votes |
| Sub-Saharan Africa | Wild places need 20% less time |
| North Africa & Middle East | Townships bring 50% more insight |
| Siberia & Northern Asia | Animals come out for a photo 25% more often |
| East Asia | Every step on crops brings 1 more insight |
| South Asia | Your land earns 4 hours longer while you are away |
| Southeast Asia & Indonesia | Farmers nearby want to talk 5 farms sooner |
| Australia & Oceania | Reserves bring 50% more votes |
| North America | Building on freed land costs 10% less |
| Central America & Caribbean | Forests bring 50% more signups |
| South America | Forests cost 25% less |
| Polar Regions | Room for 1 more wild place |

The numbers are under `lessons` in `js/config/economy.js`, and under "What regions teach" in the lab. With all twelve from the first minute, automatic players freed about 5% more tiles after four weeks and 12% more after twenty. Chance alone can move that by 5%. So a lesson is a nice extra, and nobody has to travel to keep up.

**Some places are quieter.** Islands and deserts have fewer farms, so a game there starts more slowly. This is what automatic players freed. Everybody can fly to a busier place as soon as the tutorial is over.

| Begin near | Tiles after 5 minutes | After 20 minutes |
|---|---|---|
| Berlin, Nairobi, Delhi, São Paulo | 30 to 45 | 115 to 160 |
| Tokyo, Cairo, Manila, Havana | 10 to 30 | 60 to 120 |
| Reykjavík, Auckland | 7 to 20 | 35 to 75 |

## Talking with farmers

Sixteen farmers have a story: five in Europe, and one in each of the eleven other land regions. They live near the same place on every planet, they wave at you, and the globe shows their faces. Whoever wants to talk stands in a golden circle, whoever you talked with in a green one. Next to one, press the Talk button.

- **A talk is one question back.** You choose from three answers. One asks about what matters to this person. The other two do not help yet, but they spoil nothing: you try again, and every talk ends well.
- **The farm is free at once**, and the farmer becomes a Partner on the spot. The first talk in a region also teaches you something that works everywhere.
- **Then comes what changed, and a fact with its source.** The people are made up, the facts are not.
- **Others come up to you.** After every 15 farms you free, somebody nearby wants to talk. There are 12 of these short talks. The farm and its neighbours can then be freed at once.
- **Nothing that was said gets lost.** You can stop halfway and go on later. You can read every talk again, next to the person or under "People and places", also when somebody who came up to you has left. The game keeps the last 40 of those.

The numbers are under `talks` in `js/config/economy.js` and under "Talking with farmers" in the lab. The Today menu says who to visit next.

## What a freed tile stands for

All red tiles together stand for all livestock farming on Earth, and every tile for an equal share of it. The Data menu (M) shows what your freed tiles would mean there. On the standard planet, with 6,185 red tiles:

| | One tile | All red tiles | Where it comes from |
|---|---|---|---|
| Land | 6,100 km², larger than Brunei | 38 million km² | Our World in Data |
| Animals not killed for meat, every year | 13 million | 83 billion | Our World in Data, for 2022. Without fish, and without the male chicks of the egg industry |
| Greenhouse gas, every year | 1.2 million tonnes of CO₂e | 7.2 billion tonnes | Our own sum, from shares published by Our World in Data |

Real farms differ a lot, because cows need far more land than chickens. The menu says so too, and links to every source. The sum is in `js/sim/impact.js`. The figures, and the countries to compare with, are in `js/config/facts.js`. The animals you rescue in the game are counted apart, under Animals.

## Coming back tomorrow

These parts are our own, Unity only had a free gift once a day. All their numbers are in `js/config/economy.js` and in the lab.

| What | How it works | Numbers |
|---|---|---|
| **Wild places** | Leave freed land to nature. A meadow takes 15 minutes, a thicket 4 hours, a woodland 20 hours, also while the game is closed. Then an animal moves in and waits for its photo. | `wild` |
| **Hours away** | Your buildings earn 2% of their normal income while the game is closed, for 8 hours at most. | `away` |
| **Today** | What came in, what grows, friends whose story goes on every day, three small goals and a question. | `daily` |

**To try it without waiting:** free a tile, build a Meadow, and press "1 day" under "Skip time" in the lab's test tools. The game then says hello as if you had been away.

## Share it

- **One file:** the command below writes `dist/field-of-tiles.html` (3 MB), which opens with a double click and can be sent in a chat. Links that carry your numbers only work from a website, so the file offers "Copy JSON" instead.

  ```bash
  python3 tools/build_single_file.py
  ```

- **On a home screen:** open the website on a phone and choose "Add to Home Screen". The game gets its own icon and opens without the browser around it. The name and the icons are in `manifest.webmanifest` and `assets/icons/`. Do not add Apple's transparent status bar (`black-translucent`): on an iPhone it moves every touch by the height of that bar.
- **A website:** upload this folder to any static host. There is nothing to build. In this portfolio, a push to `main` puts it online.

## Add things

**A building** takes three small edits. It then appears in the build menu, on the map, in the lab and in the forecast.

1. `js/config/economy.js`: a price under `build.inside`, and optionally what it earns under `income`.
   ```js
   ORCHARD: { resource: 'SIGNUPS', cost: 80, growth: 0.1 },    // in build.inside
   ORCHARD: { resource: 'SIGNUPS', perSecond: 0.3 },           // in income
   ```
2. `js/config/content.js`: its name in `BUILDINGS`, and its place in `BUILD_ORDER`.
   ```js
   ORCHARD: { name: 'Orchard', palette: ['#50685b', '#8dc1a6'], about: 'Fruit and nuts for people.' },
   ```
3. `js/view/models.js`: what it looks like. A tile is about 4 units wide.
   ```js
   ORCHARD() {
     const s = new Shape();
     for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) s.next([x, 0, z], true).tree(x, z, 1.1);
     return s;
   },
   ```

**An animal**: add it to a region in `js/config/content.js`, for example `u('otter', 'Eurasian Otter')`, where `c`, `u` and `r` mean common, uncommon and rare. Then describe it in `js/view/animals.js`: `otter: rodent({ color: '#7a5a40', len: 1.0, leg: 0.15, tail: ['long', 0.6] })`.

**A friend, a story or a question of the day**: all in `js/config/daily.js`. Every fact needs a source that people can open. Add it to `SOURCES` in `js/config/facts.js` first, then use its name. The tests fail when a source is missing.

```js
{ id: 'emissions', ask: 'How much of all greenhouse gas comes from food?', options: ['6%', '26%', '56%'],
  answer: 1, text: 'About 26%. Animal products make up about half of that.', source: 'emissions' },   // answer counts from 0
```

**A farmer or a short talk**: in `js/config/farmers.js`, where the top of the file explains how a talk is written. A farmer needs a place on the map, a look, three answers and a fact with a source. The first answer in the list is the one that helps, and the game mixes them. The list `WORRIES` below it holds the short talks, `LOCALS` the names for each region, `WARDROBE` the clothes. The tests check that every region keeps somebody to talk with, and that Europe has the most.

**A city**: one line in `CITIES` in `js/config/content.js`. The words at the end are parts of time zone names, for example `Nairobi` from `Africa/Nairobi`. A new game suggests the city that has the zone of the player's device.

**A vehicle, or a guardian**: a vehicle needs a name in `VEHICLES` in `content.js` and a model with the same id in `js/view/vehicles.js`, where the top of the file explains how. Then give it to somebody in `GUARDIANS`.

**What a region teaches**: the text is in `LESSONS` in `content.js`, the number under `lessons` in `economy.js`. A lesson that does something new also needs one line in the rules, with `lessons.value('africa')` where the number is used. It is 0 until the player knows it.

**Another word for insight**: change `INSIGHT` in `js/config/content.js`. Every text in the game follows.

**Texts, facts and colours**: tutorial and hints are in `content.js`, figures and sources in `facts.js`, colours and light in `look.js`. The Help menu shows the same tutorial and hints, so there is only one place to edit.

**Something on screen**: keep the middle free, because that is where players drag and tap. Resources, the mission and menus are at the top, buttons at the bottom, and one short message at a time appears below the resources (`note` and `tip` in `js/ui/hud.js`). Longer text belongs in a menu. Two rules keep the menus scrolling smoothly:

- Only the layer `.pad` listens to the mouse wheel and to touch, and it ends where a menu begins. A listener on the whole window makes the browser wait for the game at every step. The names and faces on the globe are inside that layer, so you can also drag and zoom on them.
- While a menu is open, nothing moves underneath it. The resources only change their number.

Open http://localhost:8080/gallery.html to see every model, every vehicle and every farmer on one page.

## Controls

| | Mouse and keyboard | Touch |
|---|---|---|
| Move | W A S D, arrows, or drag | Drag anywhere |
| Sprint | Shift, or drag further | Drag further |
| Main action | E or Space | The button at the bottom |
| Act on a tile, or talk with somebody | Click it | Tap it |
| Zoom, out to the globe and in on a part of it | Scroll, + and − | Pinch, or + and − on the globe |
| Turn the camera | Right mouse button, Z and X | |
| Build, photograph, talk, auto-walk, globe | B, P, G, Q, M | Buttons |
| Today | N | The Today button |
| People and places: talk and travel | V | The button next to the globe |
| Animals: rescued, and the codex | R, C | The button with the heart |
| Economy Lab | L | In the settings |
| Help: how to play, and every hint | ? | The ? button |

## Tests

```bash
tools/node.sh tests/run.mjs
```

It takes about a second. Without Node or VS Code, open http://localhost:8080/tests/ instead. The tests check the rules against the Unity numbers, so they keep passing when you use `OUR_CHANGES`.

[`tests/play.js`](tests/play.js) plays the real page through its own buttons, which helps after changes to the interface.

## Good to know

- How the Unity project was translated, and what is different on purpose: [MIGRATION_PLAN.md](MIGRATION_PLAN.md).
- Progress is kept in the browser, per device. The settings can copy a save to another device. **Safari deletes it** after [seven days of use without a visit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/), but not when the game is on the home screen. On an iPhone or iPad the game says so itself.
- **Sources.** The figures on land and livestock come from Our World in Data (CC BY). Facts about animals, nature and farmers come from single studies, reports and news pages. The sizes of countries come from the World Bank, and what a car emits from the US EPA. All of them link to their page in the game, with a note when a study was small or when somebody has an interest in it. The main one, [Half of the world's habitable land is used for agriculture](https://ourworldindata.org/global-land-for-agriculture), shows 2019 as its publication date, but its figures were revised later: a [copy from 2019](https://www.weforum.org/stories/2019/12/agriculture-habitable-land/) says livestock takes 77% of farmland, the page now says 80%. The page does not say when that happened. The game uses the figures as they were on the page in December 2026. The CO₂e figure is our own calculation from published shares, and the game says so.
- **Licences.** The font is Lato (Open Font License, in `assets/fonts/OFL.txt`). The Earth colour map and land mask are baked from the textures in the Unity project. No licence is noted there, so check where they came from before a public launch. The colour map looks like NASA's Blue Marble, which is free to use, but nothing in the project confirms that.

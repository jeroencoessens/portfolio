# Field of Tiles, web version

A browser prototype of a Unity game (`MyVeganWorld` in the separate VeganWorld project). It is live at https://jeroencoessens.github.io/portfolio/field-of-tiles/. Walk around a hexagon planet where every red tile is land we use for farmed animals, in true proportion. Win over the residents, free the land, and decide what grows there instead.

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

Press **L** in the game, or the flask button. The Economy Lab lets you:

- **change any number while playing.** It works at once. Changed numbers turn yellow, with the Unity value and an undo button below them.
- **see the effect before you play.** An automatic player runs 10 to 60 minutes in a moment and compares your numbers with Unity's.
- **start from a preset**: Unity, Quick demo, Builder or Long haul.
- **share it.** "Copy link" gives a link that opens the game with your numbers and the same planet.
- **skip the waiting** with the test tools: free resources, 10× speed, travel to any region, all vehicles.

To make your numbers the standard for everyone, press "Copy JSON" and paste the result into `OUR_CHANGES`, at the top of [`js/config/economy.js`](js/config/economy.js). The Unity values stay below it as the reference.

### What the forecast says about the Unity numbers

Tiles freed after 20 minutes. Each row is the average of 12 automatic runs on four planets, and chance alone can move it by about 5%. The automatic player never hesitates, so compare the numbers with each other and not with real players.

| Change | Tiles freed | Compared with Unity |
|---|---|---|
| Unity as shipped | 196 | |
| No pity debt | 134 | −32% |
| No pity debt, and 10 pity per tile | 113 | −43% |
| 10 pity per tile, debt allowed | 192 | −2% |
| No signup power from Partner levels | 129 | −35% |
| Only one farm at a time (touch distance 1.08) | 172 | −12% |
| 10 steps per farm instead of 7 | 180 | −8% |
| Each Partner level 1.6× as expensive, instead of 2× | 233 | +19% |

**Pity is not a real cost in Unity.** Liberating may push it below zero without limit: the automatic player ends up hundreds of points in debt and nothing happens. That is why doubling the price hardly matters, while switching debt off slows the game down by a third. If you want pity and the real-world actions to be a real choice, start with "Allow negative pity" in the lab. The Long haul preset does this.

To make this table again, or to compare sets of your own, edit the list at the top of [`tools/compare.mjs`](tools/compare.mjs) and run:

```bash
tools/node.sh tools/compare.mjs
```

## Share it

- **One file:** the command below writes `dist/field-of-tiles.html` (3 MB), which opens with a double click and can be sent in a chat. Links that carry your numbers only work from a website, so the file offers "Copy JSON" instead.

  ```bash
  python3 tools/build_single_file.py
  ```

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

**Texts, facts and colours**: tutorial and hints are in `content.js`, figures and sources in `facts.js`, colours and light in `look.js`. The Help menu shows the same tutorial and hints, so there is only one place to edit.

**Something on screen**: keep the middle free, because that is where players drag and tap. Resources and menus are at the top, buttons at the bottom, and one short message at a time appears below the resources (`note` and `tip` in `js/ui/hud.js`). Longer text belongs in a menu. Two rules keep the menus scrolling smoothly:

- Only the layer `.pad` listens to the mouse wheel and to touch, and it ends where a menu begins. A listener on the whole window makes the browser wait for the game at every step.
- While a menu is open, nothing moves underneath it. The resources only change their number.

Open http://localhost:8080/gallery.html to see every model on one page.

## Controls

| | Mouse and keyboard | Touch |
|---|---|---|
| Move | W A S D, arrows, or drag | Drag anywhere |
| Sprint | Shift, or drag further | Drag further |
| Main action | E or Space | The button at the bottom |
| Act on a tile | Click it | Tap it |
| Zoom, out to the globe | Scroll | Pinch |
| Turn the camera | Right mouse button, Z and X | |
| Build, photograph, auto-walk, globe | B, P, Q, M | Buttons |
| Economy Lab | L | Flask button |
| Help: how to play, and every hint | ? | The ? button |

## Tests

```bash
tools/node.sh tests/run.mjs
```

It takes about a second. Without Node or VS Code, open http://localhost:8080/tests/ instead. The tests check the rules against the Unity numbers, so they keep passing when you use `OUR_CHANGES`.

[`tests/play.js`](tests/play.js) plays the real page through its own buttons, which helps after changes to the interface.

## Good to know

- How the Unity project was translated, and what is different on purpose: [MIGRATION_PLAN.md](MIGRATION_PLAN.md).
- Progress is kept in the browser, per device. Settings in the game can copy a save to another device.
- **Sources.** All figures come from Our World in Data (CC BY) and link to their page in the game. The main one, [Half of the world's habitable land is used for agriculture](https://ourworldindata.org/global-land-for-agriculture), shows 2019 as its publication date, but its figures were revised later: a [copy from 2019](https://www.weforum.org/stories/2019/12/agriculture-habitable-land/) says livestock takes 77% of farmland, the page now says 80%. The page does not say when that happened. The game uses the figures as they were on the page in December 2026. The CO₂e figure is our own calculation from published shares, and the game says so.
- **Licences.** The font is Lato (Open Font License, in `assets/fonts/OFL.txt`). The Earth colour map and land mask are baked from the textures in the Unity project. No licence is noted there, so check where they came from before a public launch. The colour map looks like NASA's Blue Marble, which is free to use, but nothing in the project confirms that.

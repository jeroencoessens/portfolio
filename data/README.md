# data/

The farm datasets the portfolio's pages and games read, one folder per dataset. They load them with relative
paths (`../../data/<dataset>/…`), so keep the folder names stable or update the pages listed below.

Everything here is **public**: this repository is public and served by GitHub Pages. Only put data
here that is already public, or that was made from public data. The Animal Farming Atlas's current
data and the Farm Spotter game itself stay in their own private repositories.

| Folder | What | Used by | Made by |
|---|---|---|---|
| [`farm-spotter/`](farm-spotter/) | Farm Spotter's test deck: 13,508 sites in Southeast Asia and Brazil, with the model's prediction and, for 1,915 of them, a verified answer; 1,508 model patches; the Mission Map areas | [`farm-spotter/`](../farm-spotter/) (the arcade and its three games) | [`tools/build_farm_spotter.py`](../tools/build_farm_spotter.py) |
| [`asia-farms/`](asia-farms/) | 15,487 Southeast Asia prediction points (GeoJSON) and their metadata | [`farm-map-game/asia-farms/`](../farm-map-game/asia-farms/) (2D map and globe) | [`farm-map-game/asia-farms/scripts/extract_data.py`](../farm-map-game/asia-farms/scripts/extract_data.py) |
| [`geospotter-farms/`](geospotter-farms/) | The 18,294 *verified* farms of the newest public Atlas release, as rounded positions and a farm type only (no names, no predictions) | [`GeoSpotter/`](../GeoSpotter/) (its factory farms) and the GeoSpotter Unity app, which copies the file | [`tools/build_geospotter_farms.py`](../tools/build_geospotter_farms.py) |
| [`vietnam-farms/`](vietnam-farms/) | The early Vietnam farm probabilities (the first prototypes' data) | [`farm-map-game/farm-map/`](../farm-map-game/farm-map/), [`farm-map-zones/`](../farm-map-game/farm-map-zones/), [`zone-quest-v2/`](../farm-map-game/zone-quest-v2/) | by hand, from an early model run |

All of them come from Atlas releases published earlier in this repository, under
[`farm-map-game/farm-mapping-web-main/public/data/`](../farm-map-game/farm-mapping-web-main/public/data/)
(`registry.json` lists them). That folder is the source, not something pages read.

## farm-spotter/

| File | |
|---|---|
| `cards.json` | the deck in the game's own format (`meta` and `cards`); each card has the Atlas site id (`src`), position, country, pool (`gold` known answer / `mystery` unknown / `guide` field-guide example), the model's class and probabilities, and the answer (`truth`) where one is known |
| `missions.json` | Mission Map's monthly areas, copied from the game; the last one's end date is moved to 2099 so the test site always has a mission |
| `explore.json` | Mission Map's explore areas (8 in Southeast Asia, 2 in Brazil) |
| `patches/<card id>.jpg` | the model's 10 m Sentinel-2 view of a card, where the release has one |
| `build.json` | when and from what it was built, with counts per country and pool |

Built from release `world_v10_fourclass_r4_c_s44` (Round 4, arm C, seed 44; 26 August 2026), the newest
release published here and the same model recipe as the game's current deck. Countries: Brazil,
Thailand, Malaysia, Indonesia, Vietnam, the Philippines, and a few sites in Myanmar, Brunei, Laos,
Singapore and Timor-Leste. The release has almost no verified cattle farms in these countries, so the
field guide's Cows tab has no examples.

To rebuild it (after a newer public release, or to change the countries):

```bash
python3 tools/build_farm_spotter.py
```

## geospotter-farms/

One file, `farms.json`: `release` (which Atlas release), `count`, and `cells` (the farms per whole degree, so the game
only looks around the player; the format is explained in the script). Built from the same release as `farm-spotter/`,
with only the sites labelled as a farm (from official registers and permits, farm-transparency lists or a look at
the satellite image): the model's own predictions stay out, so the game never points at a place that may not be one.

```bash
python3 tools/build_geospotter_farms.py
```

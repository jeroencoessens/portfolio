# GeoSpotter

A location-based nature game: **Pokémon GO meets a field guide**, on the side of the animals. Walk through your own town, photograph the wildlife that lives there, collect it on film, and free animals from places that use them. You never feed, bait, call, catch or touch a wild animal.

- **Live:** https://jeroencoessens.github.io/portfolio/GeoSpotter/ (the folder name is case-sensitive), also linked from the portfolio's **Extra projects** section.
- **Demo at a desk:** add `?sim=1&debug=1` to the URL.
- **Which version?** The debug panel's header shows the build number (`js/version.js`).
- **Stack:** static ES modules, no build step, no backend, no API keys. MapLibre GL JS 6.18.0, three.js r187, @mapbox/vector-tile 2.0.4 and pbf 4.0.1, pinned on jsDelivr in `index.html`.

| Doc | What's in it |
|---|---|
| **[docs/PROJECT.md](docs/PROJECT.md)** | **start here:** the vision, both apps, how the work goes, the plan, open decisions |
| **[docs/FEATURES.md](docs/FEATURES.md)** | **the game part by part:** what it does, where its code is in the web version and the app, how to add to it |
| [docs/CONTENT.md](docs/CONTENT.md) | every species, place, item and reward, made from the data |
| [docs/GAME-STATE.md](docs/GAME-STATE.md) | how it plays, the economy, what to find out |
| [docs/UI.md](docs/UI.md) | how the screens look, and what each is for |
| [docs/DECISIONS.md](docs/DECISIONS.md) · [docs/IDEAS.md](docs/IDEAS.md) | why it is like this · what was worked out and isn't built |
| [docs/HISTORY.md](docs/HISTORY.md) | what changed in each build |
| [docs/UNITY.md](docs/UNITY.md) | how web and app stay the same |
| [AGENTS.md](AGENTS.md) · [docs/TESTING.md](docs/TESTING.md) | for AI agents: what every change needs · how to drive the game from a script |

---

## Running it

### On your computer

1. From the portfolio root (the folder above `GeoSpotter/`):
   ```bash
   python3 GeoSpotter/tools/serve.py
   ```
   It's `python3 -m http.server` with caching switched off, so edits show up on reload.
2. Open http://localhost:8000/GeoSpotter/?sim=1&debug=1&lat=51.5313&lng=-0.1600 (Regent's Park, London).

### On a phone before deploying

- **Android:** run `tools/serve.py`, connect over USB, open `chrome://inspect` on the computer and enable **Port forwarding** `8000 → localhost:8000`. On the phone, open `http://localhost:8000/GeoSpotter/`.
- **iPhone:** iOS needs HTTPS for location. Run the tunnel below and open the printed `https://….trycloudflare.com` URL. It's public while it runs, so stop it afterwards.
  ```bash
  cloudflared tunnel --url http://localhost:8000
  ```

### Deploying

Commit and push `GeoSpotter/` **and** `data/geospotter-farms/` (the farms file); GitHub Pages serves them a minute or two later. Browsers keep files for 10 minutes, so until then a phone can show the old version, or half of each and stay on the loading card: open it again after that.

### Controls and URL parameters

| | Desktop | Phone |
|---|---|---|
| Walk (demo mode) | click the map, or WASD / arrow keys (Shift = run) | tap the map |
| Spin the camera | drag, Q / E | one-finger drag, two-finger twist |
| Zoom (tilt follows) | scroll wheel, trackpad pinch, + / − | pinch; or with **one finger**: tap, tap again and hold, then slide down (closer) or up (further) |
| One step closer | double-click | double tap |
| In a photo: walk around it, come closer | drag the wheels, or the arrow keys; the scroll wheel comes closer | turn the wheels |
| Act on what's in reach | the bottom button, or click the object | the bottom button, or tap the object |
| The next tab, the next species | drag sideways, two fingers on a trackpad, the ← → keys, the tabs and the arrows | swipe, or tap the tabs and the arrows |
| Close | the X at the bottom centre, or Escape | the X at the bottom centre |
| Debug panel | `` ` `` key or the bug button | bug button |

`?sim=1` starts in demo mode, `?lat=…&lng=…` sets where, `?debug=1` opens the debug panel and exposes `window.geospotter` (see [docs/TESTING.md](docs/TESTING.md)).

---

## Testing steps

### A. On your computer (10 minutes)

Open the demo URL above. Make the window tall and narrow, like a phone (or use the browser's phone view, 390 × 844). The debug panel's header should say **build 31**.

1. **The map.** Scroll out and in: trees, animals and places stand all the way to the horizon. Click the ground: you walk there. Click, click again and hold, slide down and up: the camera comes closer and goes away. The lake in Regent's Park is empty; ducks stand on its banks.
2. **Who's that?** Animals further away than 100 m are dark shapes; walk towards one and it shows itself. A slim gold light stands over something rare, the wide lights over places where an animal waits.
3. **A photo.** First **Debug → Tools → Fill the bag**. Click the gold sign at the bottom when it shows a camera:
   - **Tap** when the ring lands on the line. The photo develops in steps: sharp, or *It moved!* with a tip.
   - **Colour:** turn the right-hand wheel fast to come closer: its heart fills up and the ring goes towards red. Click the canister for film 800 and 3200, or the round button on the right for a scent: greener. Turn the left-hand wheel to its gold: its lamp lights up (the sun is behind you).
   - **Draw a circle** round the animal with the mouse button down: a good one, a potato, one that closes as the ring lands, half of one, and a straight line (nothing happens, no film used).
   - **Miss a few times:** after each miss or smear the ring is greener, and it says *Surer now!*
   - Afterwards the card says how rare it is, who it is, a fact and where it lives, what you got and what's next. Photograph the same species again: another fact. Try a plant too: always sharp, a lot of pollen, and a Great or Perfect one gives a scent.
4. **Stops, and what you earn.** Click a stop and swipe across its disc: what you get flies to the bag and the profile. Click something else while it flies: it lands at once and your click counts. **Film boxes** (small, plum) stand along the streets, also far from any park: put `lat=52.0370&lng=-2.4240` in the URL (Ledbury, a small town in England).
5. **Rescue and care.** Click a light beam with a symbolic scene: **Walk there**, then press and hold its disc. **Bag → Care:** the hand with a heart says how many of the six places are taken. **Feed** the animal, **Debug → Walks, buddy & care → +1 km walked** a few times, and **Free** it. A farm: **Debug → Go to → Umbria · two factory farms**; a captive place: the zoo next to the park.
6. **Items and the shop.** **Bag → Items:** 200 pollen become 5 films at a tap, 400 become 5 of film 800, 150 a meal (after **Fill the bag** there's only room once you've used some); below it, what each thing is for and where it comes from. In a photo with a kind of film you've run out of, its grey canister sells you some.
7. **The collection.** **Debug → Tools → Add 60 test photos** (**Reset collection** takes them out again, with your own). Type `fox`, `birds & rare`, `birds !swan`; click the filters; look at your region (the pin). Open a species: a fact (click it for the next), then the tabs *Photos* and *You two*. Press **3D**: drag the animal round, give it a push, click it. Drag the page sideways for the next one. **Hold to the light** tilts its frame, a click turns it over.
8. **Pairs.** **Bag → Collection → Pairs**. Open one that's ready and **Put them together**. Open one under **Find the other half**, press **Look out for it**, and close the menu: a button at the top left points to one if it's around, under a blue light.
9. **A wild corner.** Click the flower above the bag: what it costs, and who of the ones you look out for would come. **Let it grow**: an animal walks in at once and every three minutes.
10. **A lost roll.** The gold button on top of the collection, with the sound on. Tear along the dotted line and pull the film up. Press **Show all** halfway: on the light table all five are developed, and only new ones have a golden flower.
11. **Your profile.** **Me**, **Buddy** and **Walks**. Pick a buddy, then **+1 km walked** five times: a signpost per km (film, or a lost roll at the fifth), hearts, the weekly goal's card.
12. **Elsewhere, another season, other weather.** **Debug → Go to → What lives in: Lapland**, then **Japan** and **East Africa**: other animals and trees each time. **Debug → World:** winter, −5 °C, rain, snow, fog, night; take a photo in each. Can you tell a path, a street, an animal and a gold ring from the ground in all of them, also with your screen dimmed?
13. **Performance.** Raise **Decoys** until the frame rate drops. The same part of the panel shows how many things stand around you, and the draw calls (110 to 150).

**Without playing:**

- `python3 GeoSpotter/tools/check.py` (macOS, two seconds): every line should say **ok**. After a deliberate change to a rule or the data, look at the differences it names, then run it with `--save` and commit the changed files with the rule. Without a Mac: http://localhost:8000/GeoSpotter/tools/golden.html, where every rule should say **pass**.
- **All pages at once:** in the console, `await geospotter.addSamplePhotos(60)`, then `await (await import('./tools/ui-check.js')).checkPages()`. After about a minute (keep the window in view) it answers `[]`.
- **To look at:** [every species](http://localhost:8000/GeoSpotter/tools/species.html) with its picture and texts (tick what's right, write down what isn't, **Copy my notes**) · [every shape](http://localhost:8000/GeoSpotter/tools/models.html) from all sides · [every species on film](http://localhost:8000/GeoSpotter/tools/film.html) · [the style](http://localhost:8000/GeoSpotter/tools/style.html), with a knob for every colour, size and corner.

### B. On your phone (after deploying)

1. Open the portfolio → **Extra projects** → **Play** → **Use my location**. Check the build number.
2. **Is everything still there?** Your photos, stamps, film, animals in care, buddy, and the level you had.
3. **The loading card:** how long does it stay on mobile data (7 s at most)? Does anything still pop in after it?
4. **Outside:** can you read every screen in the sun, at arm's length? Do you find what to do without reading (it's gold)? The same after dark, with the screen dimmed. Which pictograms did you have to guess?
5. **One finger:** tap, tap again and hold, slide your thumb. Swipe from tab to tab and from species to species. Does it go where you meant?
6. **Is it smooth?** Walk a few hundred metres, then pan and zoom in a busy park. Note the FPS in the debug panel, and whether the phone gets hot. If it stutters: lower **Max drawn** or **Draw radius** and tell which value felt fine.
7. **Really local?** Who stands there that you'd never see on that walk, and who is missing?
8. **Photos:** is a tap on the beat satisfying? Do you do something about a red ring? Are the wheels where your thumbs are? Is the grade of a circle fair? Does *Surer now!* make you try once more?
9. **Do you have what you need?** Is there a stop within a few minutes' walk wherever you are, and is it one too many anywhere? Does film ever run out, or pile up? What do you buy with your pollen, or do you save it?
10. **Facts and 3D:** do you read the fact after a photo, or tap it away? Does the animal turn with your finger, without the page swiping along?
11. **Pairs, looking out, a wild corner:** does half a pair make you go and look? Do you choose a place for a corner, and wait to see who comes?
12. **Rescue places:** is there nearly always a beam in view? Do the symbolic scenes read as symbols, not as an accusation of the shop next to them?
13. **A real walk** of a kilometre: signpost, hearts, an animal recovering, stamps with the right neighbourhood names. Can you get everywhere things stand?
14. **A lost roll:** does the tear follow your finger, is the pace right, does the light move when you lean the phone? After a week: is a roll a find, or a wage?
15. **A day later:** are the pictures in your collection still there at once?
16. Anything odd: **Debug → Log → Copy log** (its header also says how iOS treats a coloured bar behind the clock). Movement feels off: **Debug → Tools → Export GPS log**.

---

## API keys on a static site

None are needed. If you add a provider with a key later: treat any key in the page as **public**, only use providers that let you **restrict a key by HTTP referrer** (`https://jeroencoessens.github.io/*`), and set a usage cap. Secret keys need a backend.

## Attribution

The credits (`js/data/screens/credits.js`) are on the intro screen and at the bottom of the *Now* card (top left). Map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap / OpenMapTiles, terrain © Mapterhorn, places from OpenStreetMap and Wikipedia (CC BY-SA), farms from the Animal Farming Atlas, weather from Open-Meteo (CC BY 4.0), conservation status after the IUCN Red List. Icons are from Lucide (ISC) and Tabler (MIT), plus our own; licences in `assets/icons/LICENSES.md`. The typeface is [M PLUS Rounded 1c](https://github.com/coz-m/MPLUS_FONTS) by the M+ FONTS Project Authors (SIL Open Font License 1.1), loaded from jsDelivr like the libraries.

## Known limitations

- **Phone feel is untested by the agents:** everything was checked in a desktop browser at phone size with simulated input.
- **Movement** only counts with the game open and the screen on. Demo walking counts too.
- **Real farms are rare for most players:** the verified list is dense in some countries and empty in others. Symbolic scenes do the everyday work.
- **The catalogue** was drafted offline with AI: where the 739 species live, their types, facts and sizes, and the 82 pairs, still need a person's check (`tools/species.html`). Regions are rough outlines: near a border you may meet the neighbours.
- **Closed ground** is only as complete as OpenStreetMap: private land, building sites and fences that aren't mapped can still have things on them. Unmapped land and private gardens count as town.
- **Overpass:** public servers are slow or down at times; a big park is one *place* point (wildlife spawns all over it).
- **The letters on film** are in the narrow font the phone happens to have.
- **The economy** is counted, not played ([docs/GAME-STATE.md](docs/GAME-STATE.md#2-the-economy)).

What comes next, and what's still to decide: [docs/PROJECT.md](docs/PROJECT.md#7-the-plan).

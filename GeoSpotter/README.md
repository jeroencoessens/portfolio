# GeoSpotter

A location-based nature game prototype (Pokémon GO meets a field guide) about walking your city for the animals. A tilted, stylised 3D map shows your avatar at your real position. The map follows the real **season, climate, time of day and weather**, and real places and wildlife appear around you.

- **Live:** https://jeroencoessens.github.io/portfolio/GeoSpotter/ (the folder name is case-sensitive). It's also linked from the portfolio's **Field tests** section.
- **Demo at a desk:** add `?sim=1&debug=1` to the URL.
- **Which version?** The debug panel's header shows the build number (`js/version.js`).
- **Stack:** static ES modules, no build step, no backend, no API keys. MapLibre GL JS 6.18.0, three.js r187, @mapbox/vector-tile 2.0.4 and pbf 4.0.1, pinned on jsDelivr in `index.html`.

| Doc | What's in it |
|---|---|
| **[docs/PROJECT.md](docs/PROJECT.md)** | **the whole project on one page: vision, both apps, how the work goes, the plan, open decisions; and a list of all documents** |
| **[docs/FEATURES.md](docs/FEATURES.md)** | **the game part by part: what each part does, where its code is in the web version and the app, how to add to it** |
| **[docs/CONTENT.md](docs/CONTENT.md)** | **every species, place, item and reward in the game**, made from the data |
| [docs/UI.md](docs/UI.md) · [docs/GAME-STATE.md](docs/GAME-STATE.md) | how the screens look and what each is for · how it plays, the economy, what to find out |
| [docs/HISTORY.md](docs/HISTORY.md) · [docs/DECISIONS.md](docs/DECISIONS.md) | what changed in each build · research and reasons |
| [AGENTS.md](AGENTS.md) · [docs/TESTING.md](docs/TESTING.md) | for AI agents: what every change needs · how to drive the game from a script |

---

## The game

### What you do

- **Photograph wildlife.** Animals and plants stand in real natural areas, picked by **region, biome, season, time of day and weather**; everyone sees the same ones in the same spots. **739 species, and really local ones:** in Lapland mostly Lapland's own, then those of the Nordic countries, now and then Europe's, and once in a while somebody on its way. An animal further away than 100 m is a **dark shape**: walk up to find out who it is. Then tap **Photograph**: the photo game opens full screen with the animal's 3D model at eye level, lit by the real sun. A ring closes in on a line around it, at a steady beat: **tap anywhere** when it lands. The photo develops on its film, and goes into your **collection**.
  - **When you tap** makes it a Good, a Great or a Perfect shot. What you see when your finger comes down is what counts.
  - **The colour of the ring** says how likely it comes out sharp: green, gold, orange, red. Rare animals start redder, and so do shy ones: from bold (often in a town) to very shy (in the wild, once you've some experience). If it moved, the film is used and you try again.
  - **What makes the ring greener:** a calm heart (keep your distance, move slowly) · faster film · the sun behind you · a pose it strikes · a scent.
  - **Or draw a circle round it,** and it's graded against a perfect one: the rounder, the surer. An okay circle beats a Great tap, a really bad one is worse than any; close it just as the ring lands and it's surer still. A good one puts the world behind the animal out of focus. A hand shows you how, the first time.
  - **Every kind of animal has a quirk:** an owl tilts its head, a robin hops, a hedgehog puffs up. Catch it when it sparkles.
  - **Scents:** photograph a plant and you take some of its scent along. Use one and an animal smells the place, not you: it calms down and soon looks up. You never feed or call a wild animal.
  - **A shot list for every species:** **At ease** (its heart stayed green the whole time: it didn't mind you, and that pays most), a **Moment** (its quirk), a **Close-up** and **Good light** (below), a **Circle**, and **On the beat**. All of them, and its film gets finer.
  - **Two wheels** under your thumbs: one walks you around the animal, one brings you closer (which makes it nervous). A lamp lights up beside each when that's worth something: the sun is behind you, you're near enough for a close-up. The picture itself is only for tapping and drawing.
  - **Rare ones** have a gold light over them on the map, long before you know who it is, and say so when you meet them.
  - **Looks:** five colours per species (Classic, Golden, Dusky, and the rarer Ember and Frost), the same for everyone at a spot. Very rarely (1 in 256) an encounter is **shiny**, for you alone. Every animal and plant also has its own **size and weight**.
  - **Plants, trees and mushrooms are studied:** calm, they hold still, and every photo is sharp.
  - **Every species has its way:** a long lens for who wants distance, a fast shutter for who never sits still, macro, night, portrait, landscape. Its page says which, and unfolds what the camera was set to for your photo.
  - **Film:** every Snap uses one, and the canister at the bottom shows which: tap it for another. Film 200 pays a fifth more; faster film (800 from level 3, 3200 from level 6) makes a photo surer, most of all in the dark.
- **Collect them all on film.** Every species is a frame with its portrait, and the kind of film says how rare it is, from Colour film to a Silver mirror. Three views: **Pairs** (next), **My film** (newest first: what you photographed last is on top, also when you knew it already; or by name, or the rarest first) and **Around here** (everything that lives where you are, or in any other of the 60 regions; what you don't know yet is a frame that isn't developed). **Search** by name, or with words: `birds & rare`, `night`, `!common`; the filter buttons write those same words for you. Tap a frame for that species' own page:
  - your own photo, with its frame against it (**Hold to the light** to tilt it, turn it over and read its back), and the film of its **six looks** (five colours and the shiny): one photo each, your best, so no duplicates;
  - its **two types**: what it does for nature (Pollinator, Seed carrier, Recycler…), and how to photograph it with respect; and a button to walk with it;
  - its **shot list**: six pictograms to fill, and how;
  - folded up, for who wants to know: **Where and when**, **This photo**, **The two of you** and the **Field notes**: facts, and of one that isn't doing well what goes wrong and what helps. What you open stays open on the next animal.
- **Find pairs.** Some species belong together: a jay and its oak, a bird and the berries it lives on all winter, two that only look alike. There are 82 pairs, each a riddle until you've met both. With one half found you know where and when to look for the other, not who it is. **Put them together**, and you hear why they're a pair, and get XP, a lost roll and enough pollen for a wild corner.
- **Look out for a species,** three at a time: with the button on its page, or from half a pair. The map lights up the nearest one, and a button at the top left points the way.
- **Open lost rolls of film.** Somewhere far away a photographer lost one, and you find it on a walk: every 5 km, at the weekly goals, with every second level, and at the first captive place you free each day. Choose where it was lost, tear the pouch open and pull out five animals or plants, many of which you'd never meet at home. Each is a negative for a moment, with a clue to guess by; go as fast as you like, they all develop, and what's new wears a golden flower. They count as *seen*; only your own photo counts as *met*. Never for money, and they don't expire.
- **Visit stops.** Parks, forests, water, wild places, sanctuaries, vegan food, and drinking water. Tap one on the map and swipe across its disc, or use the quick **Visit** button. Film, pollen, meals and XP fly to where they're kept; the stop turns lavender and fades back over 10 minutes.
- **Let a wild corner grow.** Every photo and every green place leaves some pollen on you, as on a bee. When the ring round the flower button is full, you choose the spot: flowers open where you stand, and for half an hour animals walk in, one after another. Who you look out for comes first, if it lives there and is about now; the card tells you how likely that is before you decide. No food, no calls: it's a good place, so they come.
- **Clear an area.** Visit a nature stop and photograph everything within 50 m of it: 3–5 animals come out and roam there for 30 minutes.
- **Rescue animals.** Open the place and **press and hold** (symbolic, in the game only). Where an animal waits, a beam of light stands on the map:
  - **captive places:** zoos, aquariums and enclosures from OpenStreetMap;
  - **factory farms:** verified ones from the Animal Farming Atlas, freed from 250 m away, so you never have to enter private land;
  - **symbolic scenes:** a snare in the woods, a ghost net by the water, a livestock truck in town… They stand for places like that everywhere, **not for anything at that spot**, and say so. There are about three within 500 m of you, wherever you are, and they change every three hours;
  - **sanctuaries** (pink): one animal a day needs you.
- **Bear witness** at slaughterhouses, hunting stands, fish farms and farm sheds on the map. They're shown by what they are, never by a company's name.
- **Take care of them.** A rescued animal recovers while you walk (2, 5 or 10 km by rarity); a **meal** is as good as 500 m. Then wild animals go back to the wild; hens, pigs, cows, sheep and other **farm animals move to a sanctuary**. You can care for three at a time (more with foster slots).
- **Walk with a buddy.** Pick an animal from your collection. It walks beside you, and every kilometre adds to your bond: gifts, a sense for its kind and for the other half of its pair, calmer encounters, a heart on the photos you take together.
- **Collect stamps:** one for every real place, and for every neighbourhood, village or town where you took a photo.
- **Walks:** a signpost every km with a small reward (every fifth one has a roll of film), weekly goals at 5 / 25 / 50 km, a calendar with no streak to lose, distance badges.
- **XP and levels:** every action gives XP; each level gives film and meals, every second one a lost roll, every fifth a foster place.

Real businesses, brands, buildings and monuments are left out on purpose: the game is about nature and animals. The one exception: fully vegan places keep their names, as friendly stops.

### What you see

The main view is almost text-free. What you can press is a toy: thick, round, and it goes down when you press it. What's chosen stays down, every page has its own colour, and one gold means *you can do this now*. In the menus you swipe from tab to tab, and from species to species. What every screen is for: [docs/UI.md](docs/UI.md).

| Where | What |
|---|---|
| Top-left | **Now**: the weather, the time of day or the season, whichever matters most. Tap it for what that means, how many species are out, and whose map it is. |
| Top-right | A small **debug** button; next to it **Demo**, or how far off your position may be when that's a lot. |
| Under it | A button for each species you **look out for**: how far the nearest one is, and where. Tap it, and the map turns there. |
| Bottom-left | **Profile**: your level in a ring of XP, and your buddy. Tabs: Me, Buddy, Walks. |
| Bottom-right | **Bag**, with a gold count of what waits for you in it: a patient that can go home, a pair that's ready, a lost roll to open. Tabs: Collection, Items, Care, Stamps. Above it the **flower**, in a ring of pollen: a wild corner. |
| Bottom-centre | Only when something is in reach (100 m): one sign with what it is and what you can do. Gold when you can do it now. |

- **Three looks** for everything you can act on: its own colour (out of reach), gold with a bobbing chevron (ready), lavender or washed out (done).
- **Closing:** every card and full-screen view has the same round X at the bottom centre. From a species' page it goes back to the collection, then to the map. Escape works too.
- **The world looks like outside:** snow and ice follow the real weather, not the calendar; rain and snow fall in 3D; nights are dark and blue.
- **What you see is what is there:** everything within 2,400 m is drawn as its own model, from about 600 m on in a simple low-res version, so there's something on the horizon in every direction.
- **You can get there:** nothing stands in water or on closed ground (military land, prisons, police stations, government buildings, railways, airfields, schools…). Water birds and fish wait on the bank.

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

Commit and push `GeoSpotter/` **and** `data/geospotter-farms/` (the farms file); GitHub Pages serves them a minute or two later. Browsers may keep files for 10 minutes, so a phone can show the old version for a while (reload twice). Were files
moved, as in build 24, it can also stay on the loading card, with half of each: open it again after those 10 minutes.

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

Open the demo URL above. Make the window tall and narrow, like a phone (or use the browser's phone view, 390 × 844). The debug panel's header should say **build 28**. New in it: the wheels and the calm photo screen (step 3), pairs and looking out for a species (7), and a wild corner (8). A short **Waking up the wildlife…** card shows first, while the map around you loads.

1. **The map.** Scroll out and in: trees, animals and places stand all the way to the horizon. Click the ground, click again and hold, slide down and up: the camera comes closer and goes away, and nobody walks. The lake in Regent's Park is empty; ducks stand on its banks.
2. **Who's that?** Animals further away than 100 m are dark shapes. Walk towards one: it shows itself, and stays that way when you walk back. A slim gold light in the distance stands over something rare: walk there, and see what the sign says. (The wide lights are places where an animal waits.)
3. **A photo.** First **Debug → Tools → Fill the bag**, for every film and some scents. Click **Photograph**:
   - **Tap:** click when the ring lands on the line. It closes in at one pace, never slower near the end. The photo develops in steps: sharp, or *It moved!* with a tip.
   - **Colour:** what colour is the ring, and what does it say under the name (bold … very shy)? Turn the right-hand wheel fast to come closer: its heart fills up and the ring goes towards red. Click the canister for film 800 and 3200: greener. Turn the left-hand wheel to its gold, where the sun is behind you: the lamp beside it lights up, and the ring is greener again. **Debug → World → night:** redder.
   - **Draw a circle** round the animal with the mouse button down: a hand shows it after your third photo. A line follows in the colour of how round it is, and its grade shows as it closes. Do a good one, a potato, one that closes as the ring lands, half of one, and a straight line (nothing happens, no film used; a hint says what the wheels are for). A good one leaves the world behind out of focus, and it stays so in your collection.
   - **The sky:** by day, at twilight and at night, and with the sun in view: smooth, no stripes or squares of colour in it.
   - **A moment:** when it sparkles, the animal does its quirk. Is it in the photo?
   - **Scent:** click the round button on the right: the ring gets greener, the heart calms down, and it soon strikes a pose. More of them come from photographing plants.
   - Afterwards the card says how rare it is, who it is, what you got, and what's next: the pair it makes (click it), how much you've met of what lives there (a new species), or its shot list. **Field notes** has the rest, **Keep it** goes on. Try a plant too: no colour to worry about, always sharp.
   - A rare or very shy one to practise on: in the console, `geospotter.photoGame.session.shy = 5` while it's open (its ring turns redder; the word under its name stays what it was).
4. **What you earn.** Click a stop and swipe across its disc: what you get flies to the bag and the profile. **Click something else while it flies:** it lands at once and your click counts.
5. **Rescue and care.** Click a light beam with a symbolic scene (a truck, a snare, a shop front…): **Walk there**, then press and hold its disc. **Bag → Care:** **Feed** the animal, then **Debug → Walks, buddy & care → +1 km walked** a few times, and **Let it go**. A farm: **Debug → Go to → Umbria · two factory farms**; a captive place: the zoo next to the park.
6. **The collection.** Photograph an animal you know already: it's the first one in **My film**, with the photo you just took. Open its page: its shot list has what you just did; tap a pictogram for how. Unfold **Field notes** at the bottom, also of a hedgehog or a puffin: what helps it is there. With little in it, use **Debug → Tools → Add 60 test photos** (**Reset collection** takes them out again, with your own). Type `fox`, `birds & rare`, `birds !swan`; click the filters; look at **Around here**, and at another region by clicking its name. Click a frame, then its looks one after the other: each shows the animal, never only a colour. Then drag the page sideways, or use two fingers on a trackpad: the next species comes along, and back again is the one you came from. **Hold to the light** tilts it, a click turns it over. Reload the page: your photos are still there.
7. **Pairs.** **Bag → Collection → Pairs**. After **Add 60 test photos** at least one is ready: open it and **Put them together**. The two frames slide together, and it says why they're a pair. Open one under **Find the other half**: it says where and when to look, not who it is. Press **Look out for it**, and close the menu: a button at the top left points to one if it's around, and that one has a blue light. Click it: the map turns there. Not around? Then a wild corner may help, or another season (**Debug → World**).
8. **A wild corner.** Click the flower above the bag: who of the ones you look out for would come, and what it costs. With **Fill the bag** you have the pollen; **Let it grow**. Flowers open, and an animal walks in at once and every three minutes. Click the flower again: who came, and how long it lasts. In the lake of Regent's Park it says that you can't.
9. **A lost roll.** The gold button on top of the collection (for more: **Debug → Tools → Open 3 lost rolls**), with the sound on. Drag along the dotted line to tear it and pull the film up: each frame develops within a second or so. Open another and pull as fast as you can, or press **Show all** at once: on the light table all five are developed, and only the new ones have a golden flower. Click one to pick it up. The arrows, Enter, Space and Escape work too.
10. **Your profile.** **Me**, **Buddy** and **Walks**, by dragging from one to the next: one thing large, few words, the rest folded up. On **Me** lie your twelve finest finds, and six numbers: click one, and you're on its page. The round button in its corner turns all sound off and on. Pick a buddy, then **+1 km walked** five times: a signpost per km, hearts, the weekly goal's card, and a roll of film at the fifth.
11. **Elsewhere, another season, other weather.** **Debug → Go to → What lives in: Lapland**, then **Japan** and **East Africa**: other animals and trees each time; in Singapore never a winter, a bare tree or snow on the hills. **Debug → World:** winter, −5 °C, rain, snow, fog, night. Take a photo in each: its scene follows.
12. **Performance.** Raise **Decoys** until the frame rate drops. The same part of the panel shows how many things stand around you, and the draw calls (110 to 150).

On demand, in the browser's console: `geospotter.forceLook({shiny: true})` before a photo, `geospotter.corner()` for a wild corner where you stand; in the photo game `geospotter.photoGame.session.rand = () => 0.999` for a photo that fails, `() => 0` for one that's sharp.

**Without playing:**

- `python3 GeoSpotter/tools/check.py` (macOS, two seconds): every line should say **ok**. After a deliberate change to a rule or the data, look at the differences it names, then run it with `--save` and commit the changed files with the rule. Without a Mac: http://localhost:8000/GeoSpotter/tools/golden.html, where
  every rule should say **pass**.
- **All pages at once:** in the console, `await geospotter.addSamplePhotos(60)`, then `await (await import('./tools/ui-check.js')).checkPages()`. After about a minute (keep the window in view) it answers `[]`: no picture missing, no text cut off or too small, no word or pictogram that fades into its background, no page that says too much or has two gold buttons, no swipe that ends elsewhere, no filter that finds nothing.
- **To look at:** [every species](http://localhost:8000/GeoSpotter/tools/species.html) with its picture and texts, by region (tick what's right, write down what isn't, **Copy my notes**) · [every shape](http://localhost:8000/GeoSpotter/tools/models.html) from all sides · [every species on film](http://localhost:8000/GeoSpotter/tools/film.html) ·
  [the style](http://localhost:8000/GeoSpotter/tools/style.html), with a knob for every colour, size and corner.

### B. On your phone (after deploying)

1. Open the portfolio → **Field tests** → **Play** → **Use my location**. Check the build number.
2. **The loading card:** how long does it stay on mobile data (7 s at most)? Does anything still pop in after it? **Debug → Log** has a line `[start] the world was ready after … s`.
3. **Is everything still there?** Your photos, stamps, film, patients and buddy, and the level you had. The frames in your collection are drawn again once, as you come across them.
4. **One finger:** tap, tap again and hold, slide your thumb down and up. Is it the right way round for you? Fast enough? Do you ever zoom when you wanted to tap something?
5. **Every screen, outside:** can you read them in the sun, at arm's length? Are the colours calm, and still clear enough? Do you find what to do without reading (it's gold)? Playful enough, or too much? What do you miss, and did you find it folded up?
6. **Swiping:** from tab to tab and from species to species. Does it go where you meant, also while you scroll? Does your browser go back a page when you start at the very edge of the screen? **Your collection:** look for a species by typing, and with the filters. Does the keyboard get in the way? Which word did you try that it didn't know?
7. **Is it smooth?** Walk a few hundred metres: things should grow into view quietly, never flicker. Then pan and zoom in a busy park. Note the FPS in the debug panel, and whether the phone gets hot. If it stutters: lower **Max drawn** or **Draw radius** and tell which value felt fine.
8. **Really local?** Is what you meet what lives where you are? Who stands there that you'd never see on that walk, and who is missing? Do the dark shapes make you curious, and should they show themselves sooner, or later?
9. **Photos, the most important one of this build:**
   - Is a tap on the beat satisfying? Is the pace right, or too fast for a rare one? Is the shot you get the one you saw?
   - Do you understand the colour without anybody telling you, and do you do something about a red one?
   - **The wheels** (new): are they where your thumbs are? Can you turn one while you draw? Do you notice their lamps, and understand them? Do you still try to drag the picture?
   - **Is the screen calm enough now?** What could still go, what is too small? Is the sky smooth, also with the sun in view?
   - **Drawing a circle:** can you see the animal under your finger? Is the grade fair? Is it worth it next to a tap? Does the screen stand still for a moment as it closes (the photo takes longer to make)?
   - Does the hand show it clearly enough, the first time, and not too often?
   - Do the quirks make you smile? Do you wait for one?
   - Is a photo that develops exciting, or do you tap it away? Is *It moved!* fair, or annoying? How often do you use a scent?
   - The sounds: do they help? Does the switch on **Me** work? What does it sound like with the phone on silent?
   - Is the ring clear on every background? Do you notice when an animal is at ease, and when it isn't? Is a photo at night light enough on your screen?
   - And do you see where what you earn goes, and does anything hold you up while it flies?
10. **Pairs and looking out** (new): does half a pair make you go and look? Is the riddle a clue or a guess? Is putting them together a moment? Do you find the animal with its button and the blue light?
11. **A wild corner** (new): do you see what it's for without being told? Do you choose a place for it, and wait to see who comes? Is every three minutes too slow? Is it worth 1,000 pollen (about seven photos)?
12. **Hold the phone on its side:** a card asks you to turn it back, and the game goes on where it was. On an Android home screen it doesn't turn at all.
13. **Rescue places:** is there nearly always a beam in view? Do the symbolic scenes read as symbols, not as an accusation of the shop next to them?
14. **A real walk** of a kilometre: signpost, hearts, a patient recovering, stamps with the right neighbourhood names. Can you get everywhere things stand? The map data doesn't know every fence.
15. **A lost roll:** does the tear follow your finger? Is pulling the film smooth, and is the pace right now: too quick to guess, still too slow? Is anything ever a negative on the light table? Does the light move when you lean the phone (on an iPhone only if you allowed the compass at the start)? How do the sounds feel? After a week: is a roll a find, or a wage?
16. **A day later:** are the pictures in your collection still there at once?
17. **Home-screen app:** if there's still a coloured bar behind the clock, delete the icon, add it again, then **Debug → Log → Copy log** and paste it: its header says how iOS treats the bar.
18. Anything odd: **Debug → Log → Copy log**. Movement feels off: **Debug → Tools → Export GPS log**.

---

## How the code is organised

Two questions say where something is: **what kind of code**, and **which part of the game**. The first is the folder at the top, the second the folder in it, with the same names everywhere:
`base, world, map, wildlife, places, photo, care, walking, film, progress, collection, models, screens, debug`. So all of wildlife is in the folders called `wildlife`. [docs/FEATURES.md](docs/FEATURES.md) goes through the parts one by one; the app has the same layout.

| Folder | What's in it |
|---|---|
| `index.html`, `js/main.js` | the page, with the pinned versions of the libraries; starting up, and the frame loop |
| **`js/config/`** | **every number you can turn,** a file per part |
| **`js/data/`** | **the content:** species and where they live, shapes, how the world and film look, colours, icons, words |
| **`js/core/`** | **the rules.** No page, map, 3D or network, so the app has the same ones in C# |
| `js/services/` | the outside world: GPS, map tiles, places, weather, what's kept on the device |
| `js/render/`, `js/ui/` | drawing: the map and everything in 3D; the screens |
| `js/app/` | the glue: what happens when |
| `css/` | a sheet per screen. `pieces.css` is what a button, a card, a fold… is made of, in both apps; `theme.css` is made from `js/data/screens/theme.js` |
| `tools/` | `serve.py` (the local server), `check.py` (everything that can be checked without a browser), `golden/` (what the rules answer, shared with the app), `mutate.py` (which mistake in a rule would nobody notice?), and the pages to look at species, shapes, film and the style |
| `docs/`, `AGENTS.md`, `.claude/rules/` | the documents; for AI agents, what every change needs, and the rules and traps per subject |

A folder only uses those above it in `core → services → render, ui → app`, and no two files need each other. `tools/check.py` guards that. Outside this folder: `../data/geospotter-farms/farms.json` (the verified farms) and the script that makes it, `../tools/build_geospotter_farms.py`.

## How it works

### The living world (no server)

- **Wildlife** (`core/wildlife/spawns.js`): the world is cut into ~35 m cells with one fixed spawn point each, hashed from a **world seed**. A point spawns with a chance set by the real **biome** under it (never inside buildings, zoos or closed ground; water life stands on the bank), more often near a stop. Every 30 minutes, staggered, it re-rolls *which* species is there, from the catalogue entries that fit the region, biome, season and time of day, weighted by rarity. Biomes and stops come from the OpenFreeMap tiles at a fixed zoom, so everyone gets the same answer. Which species can come up follows from the **regions** the place is in (`core/world/regions.js`): the nearer its home, the more often.
- **In chunks:** the wildlife is made in blocks of 280 m, nearest first, a few milliseconds per frame, and kept while you're near. So walking only adds what comes into view.
- **Symbolic scenes** (`core/places/scenes.js`) work the same way, with 500 m cells and three-hour slots. The land decides what fits: a snare in a forest, a ghost net on a shore, a truck or a fur shop in town.
- **Farms** (`core/places/farms.js`): 18,294 verified sites in one file (about 100 KB over the wire): a position and a type each, no names.
- Same seed + catalogue version + map data + clock = the same world.
- **Open land** (`core/world/open-land.js`, `OPEN_LAND`): a place whose point lies in water moves to the nearest bank; one on closed ground isn't shown, except vegan places, farms, captive places and sanctuaries. What's closed comes from the same map tiles, so it's only as complete as OpenStreetMap: a police station or ministry is usually just a point there, so a circle around it is kept free.

### Rescue and care

Which animal waits at a place is seeded by the place's id, so it's the same for everyone: a pig at a pig farm, a hen in an egg shed, a wild animal in a snare. It joins your care (three slots, plus foster slots from levels and the 25 km goal), recovers with your distance, and then leaves for the wild or a sanctuary. With eight patients your care is full: a sanctuary takes the next one in and you get a little extra XP.

### Drawing a lot of real things

`core/map/render-set.js` picks what to draw and how: the nearest things and everything in reach as a full model with moving parts, everything else within 600 m as a lighter one-piece copy, and the rest up to 2,400 m in a low-res version without marks on the ground. All copies of one model are one draw call and move on the GPU. Within 600 m every species has a model painted in its own colours (`coat` in the catalogue); on the horizon the plain shape in its main colour will do. So around 2,000 things take 110 to 150 draw calls and less than a millisecond per frame on a fast Mac at phone size (build 21: 10 whole animals, 274 models and 1,906 far ones in 146 draw calls and 0.78 ms). While nothing much moves, the game draws 30 frames a second instead of 60. Not measured on a phone yet.

### The photo

The screen (`ui/photo/`) draws what one encounter (`core/photo/photo-session.js`) says and passes in what the player does. The scene (`render/photo/`) is a small diorama of the animal's biome around its own 3D model: sky with the real sun, ground, hills or a town edge, water, trees and flowers by season, rain or snow. Everything is made once and only repainted per opening. There's no AI: what you find is decided by the spawn, never by recognising a photo.

### The collection

`core/collection/collection.js` keeps one record per species and, for each of its six looks, the best photo with everything about it. `core/collection/field-guide.js` decides which species a view lists, in what order, and how far you are; `core/collection/search.js` narrows that down to what you type. Every encounter's size is seeded (`core/wildlife/size.js`): the average of three rolls between the smallest and the largest a grown one gets, so most are average and a giant is rare.

The pictures themselves (your photo and its frame on film, each small and large) are in IndexedDB. The save remembers how each photo was taken: the side you stood on, the zoom, the light, the scene's seed. So when a picture is missing, or the animal has got another shape since, `app/collection/album.js` makes it again while you look at it: a photo with the photo game's camera, a frame in the darkroom. That also gives animals you only had in care a portrait.

What a species' page tells comes from `js/data/wildlife/species-info.js`: no network, the same in both apps.

### Film, and lost rolls

**A frame is drawn, never stored as a design:** the animal and its look, a biome, a time of day, a finish and a seed are enough to make it again on any device (`render/film/`). The animal is the game's own 3D model, lit like a portrait. Sky, land and plants are layers behind and in front of it that slide apart when you tilt it, and one shader does the five finishes. The collection shows flat pictures of frames; only the one you hold is live.

**What's on a roll** (`core/film/rolls.js`) follows from your player seed, how many you opened before, the place you choose and what you know already: five different species, something new as long as there is, and what doesn't live near you four times as often. It's decided, paid for and in your collection the moment the pouch is torn, so closing halfway loses nothing. The odds on screen are counted with that same rule.

### Movement rewards

`core/walking/distance.js` decides which movement counts, `core/walking/movement.js` what it gives. Only distance with the game open counts (a browser can't do more). Walking and running count fully, biking half, anything faster nothing. The native phase (HealthKit / Health Connect) is in docs/MOVEMENT-REWARDS.md and docs/UNITY.md.

### Places and their sources

| Source | What | Speed | Notes |
|---|---|---|---|
| **OpenStreetMap via Overpass** | the nature and animal places of `MAP_CLASSES` | 5–60 s, sometimes down | two public servers that welcome apps; the main one (overpass-api.de) is left out because its policy discourages apps |
| **OpenStreetMap via map tiles** | the `poi` layer of the tiles the map loads anyway | instant | fewer details |
| **Wikipedia GeoSearch** | articles whose title is a park, wood, lake or animal place itself, never a building with that in its name | < 1 s | fills in while Overpass is slow |
| **Animal Farming Atlas** | verified factory farms | one small file | never a model's guess, no names |
| **Symbolic scenes** | seeded, from the world seed and the biome | instant | not real places |

The same place from two sources becomes one (`core/places/places.js`). To change which features of the map count, and as what, edit `MAP_CLASSES` in `js/config/world.js`: the question to Overpass, the map's own tiles, Wikipedia's titles and the biomes all follow from
it (`core/world/map-classes.js`), and places kept from before are asked for again by themselves.

### Saves

Everything is in `localStorage` on the device (`geospotter:v1:*`), without accounts: `progress` (XP, visits, rescues), `inventory`, `collection` (species, looks, frames from rolls, and what it takes to make each picture again), `pairs` (which ones you put together), `lookout` (what you look out for), `passport` (stamps), `movement` (distance, goals, buddy, care), `player` (this device's seed for shinies), `settings` (debug panel, sound), `saves` (their version), `lastpos` (rounded to ~10 m), `weather` and cached map areas. The pictures are in IndexedDB (`geospotter`); without them the game takes them again.

---

## Configuration

Every number is in [js/config/](js/config/), a file per part of the game:

| File | What |
|---|---|
| `world.js` | the GPS filter; demo mode and test spots; biomes, and what the map's features mean (`MAP_CLASSES`); closed ground (`OPEN_LAND`); neighbourhoods; when it's snow or frost, how often the weather is asked; how long the loading card may stay |
| `map.js` | the map's layers, zoom range and tilt, how the camera feels, zooming with one finger, relief; how much is drawn, in how much detail, and how many frames a second; the colours of rings |
| `wildlife.js` | groups of life, how many animals come and how rare they are, looks, sizes, clearing an area, a wild corner |
| `places.js` | reach; every kind of place (`POI_KINDS`: XP, drops, colour, model, texts, who waits there); symbolic scenes; farms; loading and drawing distances; when a stop is ready again |
| `photo.js` | the photo game: shots, bonuses, hints, nerves, how each kind likes to be approached, the camera's settings |
| `collection.js` | what a pair pays; how many species you can look out for |
| `film.js` | film and lost rolls: the places, how often a species comes up, the finishes |
| `walking.js`, `care.js` | speed bands, signposts, goals, badges, the buddy; patients, meals, letting go |
| `progress.js` | what's in the bag, and what a level gives |

To add a species, append to the file of its part of the world in [js/data/wildlife/species/](js/data/wildlife/species/) (the header of [js/data/wildlife/catalog.js](js/data/wildlife/catalog.js) explains the fields; ids are permanent) and to the `-info.js` file next to it. It uses one of the 128 shapes in [js/data/models/shapes/](js/data/models/shapes/) (see them all in `tools/models.html`), painted in its own colours when you give it a `coat`. Look at it in `tools/species.html`. A new shape needs an icon with the same name in `js/data/screens/icons.js`. Then `python3 tools/check.py --save`: it says what doesn't fit yet, and writes the golden outputs and docs/CONTENT.md.

Colours of the map, the sky and the light are in [js/data/world/atmosphere.js](js/data/world/atmosphere.js), those of film in [js/data/film/film.js](js/data/film/film.js), those of the screens in [js/data/screens/theme.js](js/data/screens/theme.js), with the sizes of type (then `check.py --save`, which writes `css/theme.css`). The words on the screens are in [js/data/screens/words.js](js/data/screens/words.js), what you can search with in [js/data/collection/search.js](js/data/collection/search.js).

## API keys on a static site

None are needed. If you add a keyed provider later: treat any key in the page as **public**, only use providers that let you **restrict a key by HTTP referrer** (`https://jeroencoessens.github.io/*`), and set a usage cap. Secret keys need a backend.

## Attribution

There's no (i) button on the map. The credits (`js/data/screens/credits.js`) are on the intro screen and at the bottom of the *Now* card (top left), which the OSM attribution guideline allows. Map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap / OpenMapTiles, terrain © Mapterhorn, places from OpenStreetMap and Wikipedia (CC BY-SA), farms from the Animal Farming Atlas, weather from Open-Meteo (CC BY 4.0), conservation status after the IUCN Red List. Icons are from Lucide (ISC) and Tabler (MIT), plus our own; licences in `assets/icons/LICENSES.md`. The typeface is [M PLUS Rounded 1c](https://github.com/coz-m/MPLUS_FONTS) by the M+ FONTS Project Authors (SIL Open Font License 1.1), loaded from jsDelivr like the libraries.

## Known limitations

- **Phone feel is untested by the agents:** everything was checked in a desktop browser at phone size with simulated input.
- **Movement** only counts with the game open and the screen on. Demo walking counts too (handy for testing, easy to farm).
- **Real farms are rare for most players:** the verified list is dense in some countries and empty in others (about 100 within 30 km in parts of Iowa, none near most European cities). Symbolic scenes do the everyday work.
- **Catalogue:** 739 species, drafted offline with AI: where they live, their types, facts and sizes still need a person's check (`tools/species.html`). Far islands, poles and deserts have fewer than 100 to find. Regions are rough outlines: near a border you may meet the neighbours.
- **Closed ground** is only as complete as OpenStreetMap: private land, building sites and fences that aren't mapped can still have things on them.
- **Data:** the wider circle needs up to 26 map tiles around you (it was 12); they're kept by the browser, so a second visit loads much less.
- **Biomes:** unmapped land and private gardens count as town.
- **Overpass:** public servers are slow or down at times; a big park is one *place* point (wildlife spawns all over it).
- **The letters on film** are in the narrow font the phone happens to have, so they differ a little per phone. Those on the screens are the same everywhere.
- **Economy:** the numbers are counted, not played: there may be more film and meals than anybody needs ([docs/GAME-STATE.md](docs/GAME-STATE.md#2-the-economy)).
- **The two types** of every species are drafts, like the facts.

What comes next, and what's still to decide: [docs/PROJECT.md](docs/PROJECT.md#7-the-plan).

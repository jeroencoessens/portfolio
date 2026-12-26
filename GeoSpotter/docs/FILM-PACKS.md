# Lost rolls of film: collecting that feels like opening a pack

**Status:** in the web version since build 19 and in the app since build 20 (24 Dec 2026), after a try-out next to the game in build 18. The rules are in
[film-and-collection.md](../.claude/rules/film-and-collection.md), the numbers in `CONFIG.ROLLS`; this page is the why. The owner asked how the two strengths of the trading card game LIFE TCG (great animal art with facts; the joy of opening a pack) could work here.
Facts come from the public sources at the end; *(search only)* means seen in a search result, not on the page itself.

---

## In one minute

**The idea: lost film.** Somewhere in the world a photographer lost a roll of film. You find it on a walk, tear open its foil pouch, pull the
film out of its canister frame by frame, and watch five animals or plants appear that nobody has ever seen a photo of. A frame of film is our card.

- **It fits what we have.** The game is about photographs, the collection already is a strip of film, and a pack of film really is a foil
  pouch you tear open.
- **It fills a hole.** Seven in ten of our species never live near a player in Europe. On a roll they can *see* them.
- **It stays honest.** Your own photo is always worth more than one from a roll. Rolls come from walking, never from money, and never expire.

**Try it:** Bag → Collection → **Open**; more rolls with Debug → Tools → **Open 3 lost rolls**. Every species as a frame: `tools/film.html`.

**What's left:** more species from far away, and a font: see [What's next](#whats-next).

---

## LIFE TCG, the facts

| | |
|---|---|
| **What** | A trading card game about real animals, from a small British company. Printed cards only; the one digital thing is a checklist. |
| **History** | A Kickstarter in Nov 2022 (£54,132 *(search only)*) [1]; Mammals in 2023, Birds in Sept 2025 [2], a Mammals Special Edition in April 2026 [3], Fish and aquatic invertebrates in Nov 2026 [4]. |
| **Pack** | 10 cards; £15, £30 or £90 for 4, 10 or 36 packs [5]. |
| **On a card** | An illustration, a fact, and four numbers: weight, speed, population, lifespan [2]. |
| **Rarity** | Holo cards of the first editions are printed in a number that matches (or stays below) how many of the animal are left in the wild [2][6]. Common species share a cap of 30,000 *(their own FAQ only)* [7]. |
| **The shine** | The foil is masked: only the background shines, so the animal stands out in front of it [6]. |
| **Playing** | Comparing numbers, as in Top Trumps [8]. Most people collect. |
| **Charity** | £1 a box, and less for smaller packs, goes to a wildlife charity [9]: about 1 % of a big box. |

**What people like:** the art, animals they had never heard of, facts that stick [10], and that a rare card is rare *for a reason*.
**What they criticise:** the same card twice in one pack, a plain layout, badly written facts, holo layers printed off-centre [11].

Others in this corner: *The Creature Cards* (stars follow the conservation status; no repeats in a pack) [12], *Phylo* (in a study, players remembered
more about ecology) [13], *Wingspan* (a fact on every card, and a hit) [14].

## Opening a pack, the facts

What Pokémon TCG Pocket does, and what players say:

- **You choose a pack** from a ring of about twenty identical ones [15]. The makers won't say whether it matters [16]; it feels like it does.
- **The tear follows your finger** [17], with a line to show where, and a hint when you wait [18]. The sound was recorded from many real packs [19].
- **One card at a time.** You can turn the pack around first, so the cards come out face down and you decide when to look [20].
- **A light tick per card and a running count** [21]. A pack every 12 hours, and points to pick a card you miss [22].
- **Criticism:** the opening is slow once you've seen it often [23], and trading was so restricted at the start that it was rebuilt [24].

What research and other games add:

- *Overwatch* removed the rarity-coloured light **before** the reveal: it killed the suspense [25].
- Curiosity predicted best how much people enjoy opening something [26]. Medium effects work better than none, and better than extreme ones *(search only)* [27].
- The legal line is **payment**: Belgium bans paid random boxes [28], Apple wants the odds shown [29], and an EU law on fair digital design is on its way [30].
  Since 2026 the PEGI age rating also counts streaks and daily quests [31]. Free and without a timer, we stay clear of all of it.

---

## What we take, and what we leave

| We take | From | In our words |
|---|---|---|
| Rarity that means something | LIFE TCG | The rarer the animal, the rarer the *kind of photo* it's on |
| Foil that frames the animal | LIFE TCG | The shine sits between the sky and the animal, and only moves when you tilt it |
| Numbers you can compare, and one surprising fact | LIFE TCG | This very animal's size and weight; a clue to guess it by; field notes on the back |
| The tear, the count, one at a time | TCG Pocket | A foil pouch, and a click per frame of film |
| The pack you choose | TCG Pocket | A **real** choice: the place the roll was lost, with its odds shown |

**We leave:** money, timers, streaks, limited editions, duplicates in one pack, rarity colours before the reveal, false precision (no "speed" or
"population" we can't source), and charity claims.

**We never copy** their names, logos, card layouts, illustrations or texts. LIFE TCG's site also forbids automated tools, so don't scrape it.
The well-known holographic web effect (pokemon-cards-css) is GPL-3.0: learn from it, don't paste it; our shader is our own.
**Avoid the white instant-photo border** with the thick bottom: it's a registered mark, and there was a court case about it *(search only)* [32]. Ours was like it until
build 19; now all four sides are the same. Stay away from the yellow and green of real film brands too.

### Ten rules

1. **Earned only**, never for money; the odds are one tap away.
2. **Nothing expires.** No streaks, no timers.
3. **A roll never replaces your own photo.**
4. **The tear follows the finger** along a line you can see; a hint when you wait; a tap or a key works too.
5. **It never waits for you, and you never for it:** a moment as a negative, then it develops, whatever your finger does. No colour gives the rarity away. (Until build 25 you could hold a negative to study it. It made every frame take twice as long.)
6. **One frame at a time,** with a click, a count and a fact; the best is last; then the contact sheet.
7. **Short by default,** and there's always *Show all*.
8. **The shine follows tilt or drag, never the clock.** With reduced motion it stands still.
9. **Every roll helps:** five different species, more often the ones you can't meet at home, spares are worth something.
10. **Sound first, effects in moderation,** vibration in the native app.

---

## The design

### A frame of film is our card

A portrait photo on 35 mm film: sprocket holes left and right, and its number printed on the edge.
Behind each other: a sky with one big sun or moon, hills, what grows there, **the animal** (the game's own 3D model, lit like a portrait), and grass
close to the lens. Tilt it and the layers slide apart. The backdrop has the biome and the time of day the animal was met in.

- **Front:** the name and scientific name, how rare it is (four diamonds), the finish, the look (Golden, Frost… or Shiny), and this very animal's length and weight.
- **Back:** the field notes: facts, what it eats, where to look, and your own photo of it, or the place where that goes.
- **A species has its own colours** (`coat` in the catalogue), so a blue tit is blue and yellow, and a robin has its red breast.

### Finishes: rarity as the history of photography

Each finish is a real way to make a photo, and does what the real one does when you tilt it. That makes it a fact to learn, not only a shine.

| Finish | For | What it does | True story |
|---|---|---|---|
| **Colour film** | common | plain, light falls through | three layers of dye |
| **Slide** | uncommon | glows, with a sheen in the sky | people held them up to the light |
| **Autochrome** | rare | grains of orange, green and violet sparkle | colour photos from 1907, made with dyed potato starch [33] |
| **Silver mirror** | very rare | turns from positive to negative | the first photos were silver mirrors [34] |
| **Spectrum** | every shiny | all colours, by angle | in 1891 light itself made the colours, without dye [35] |

A **Perfect** photo of your own goes one finish up, for good, and so does one in five frames on a roll. The pattern in the shine comes from the kind of animal: feathers, fur, wing
scales, fish scales, leaf veins, spores.

### Opening a roll

1. **Choose** one of six pouches: the parts of the world you're not in, and "After dark". *What can be on it?* shows the odds.
2. **Tear** it open along the line (or tap it). From that moment on it's in your collection: closing halfway loses nothing.
3. **Pull** the film up, a frame at a time and as fast as you like. Every frame comes out as a **negative** with a **clue** ("guess who"), and develops within about a second. Every species has a clue that doesn't give its name away.
4. **Five frames,** the best one last. *Show all* skips to the end.
5. **The light table:** all five together, and what was still a negative develops there. New ones have a golden flower with a word on it. Pick one up, turn it over, read.
6. **Back in the collection** the new frames are on top.

### What's on a roll

Counted over 4,000 rolls per place with the rule itself (`core/film/rolls.js`), for somebody in Europe who hasn't opened any yet:

| Place | Species (never in Europe) | Film | Slide | Autochrome | Silver mirror | Spectrum |
|---|---|---|---|---|---|---|
| South & Southeast Asia | 147 (113) | 45 % | 32 % | 12 % | 8 % | 2.7 % |
| Central & South America | 149 (134) | 44 % | 34 % | 13 % | 6 % | 2.4 % |
| After dark | 121 (98) | 30 % | 33 % | 21 % | 14 % | 2.3 % |
| Sub-Saharan Africa | 121 (104) | 37 % | 37 % | 16 % | 8 % | 2.6 % |
| Australia & the Pacific | 124 (114) | 46 % | 29 % | 16 % | 7 % | 2.3 % |
| North America | 160 (124) | 42 % | 36 % | 14 % | 6 % | 2.1 % |

A region on a border (Mexico, China, the Arctic) belongs to the part of the world it names first. What lives nowhere but on borders, like the giant panda, is on the rolls of both sides; a mallard isn't
on one from Southeast Asia because it lives in China too (`isFrom` in `core/world/regions.js`).

**Enough for a year and more** (since build 22). Somebody in Amsterdam who chooses well has seen 24 of the 509 far-away species after 5 rolls, 89 after 20, 312 after 100, and all of them after about 300 (played out eight times). The
twentieth roll still has four species you don't know, the hundredth three. With the 159 species of build 21 it was over after 20.

### Where rolls come from

| Source | Rolls | Why |
|---|---|---|
| Every 5th signpost (5 km) | 1 | Walking is the heart of the game; no luck involved |
| Weekly goals (5, 25, 50 km) | 1, 1, 2 | The goals get something to look forward to |
| Every second level | 1 | The first days have something to open; later on levels come slowly |
| The first captive place you free each day | 1 | *Film instead of cages:* that's how you see animals from the other side of the world. Once a day, because a zoo has dozens of cages on the map |

A spare print gives pollen back (its rarity's, as for a photo), so nothing is wasted and there's no new currency.

**How many that is.** The design aimed at about five rolls a week for somebody who walks 15 km and takes 40 photos. Played out with the real rules (twelve weeks, forty times):

| Rolls a week for… | the first week | weeks 2 to 4 | after that |
|---|---|---|---|
| 5 km and 15 photos | 4 | 3 | 3 |
| 15 km and 40 photos | 7 | 5 | 5 |
| 30 km and 100 photos | 13 | 10 | 9 |

**Until build 21 a roll could also be bought,** for 500 pollen. That gave the same player nearly nine a week, more than half of them for pollen, and everything from far away had been seen in three weeks. A higher price would have
been a longer wait for the same button in a menu. Pollen opens flowers now, outside, where you see it (GAME-STATE.md, the economy).

### Seen or met: the most important rule

The collection is your diary: what *you* met. A frame from a roll must not take that away, so a species gets three states:

- **Not known:** a shape and hints.
- **Seen on film:** its name, facts and the frame from the roll. It doesn't count as met, gives no XP and can't be your buddy; on the map it keeps its gem.
- **Met:** your own photo. The frame then shows the animal as *you* met it, with your photo on its back, on the finer film of the two.

### Later: giving prints

From one negative you can make as many prints as you like. So **giving costs nothing and there's nothing to cheat**: you give a print, you keep the negative.
The one who gets it has *seen* the species, and the print says who made it.

- **Without a server:** a link or QR code that holds the species, look, size and finish. Never a place, a time or free text (privacy, and no moderation needed).
  The phone's own camera opens it. One catch: a game on the iPhone's home screen doesn't share its save with Safari [36], so this works best in the native app.
- **Swapping,** where both lose something, needs accounts and a server. Wait until people ask for it.
- **Comparing** ("whose otter is bigger?") is possible with what's on the frame, and close to how LIFE TCG is played.

---

## What's built

| File | Does |
|---|---|
| `js/core/film/rolls.js` | the rules: what's on a roll, on which film a frame is, the odds, what a spare gives back (`tools/golden/film.js` asks them) |
| `js/core/collection/collection.js`, `field-guide.js` | what you met and what you've only seen |
| `js/app/film/rolls.js` | opening one, holding a frame to the light |
| `js/render/film/`: `darkroom`, `studio`, `backdrop`, `words` | make a frame: the animal's portrait, the landscape in layers, the texts |
| `frame` | a frame as one mesh with one shader: layers, negative, finishes |
| `strip`, `canister`, `pouches`, `stage` | the film, what it comes out of, the pouches, the canvas they're on |
| `js/ui/film/`: `roll-view`, `texts`, `gestures`; `js/ui/base/sound.js` | the flow, the words, the gestures; every sound, made in code |
| `tools/film.html` | every species on film, by group, look and finish |

The try-out's **Film book** and **Finishes** pages became the collection itself and **Hold to the light** on a species' page. The pages show flat pictures of frames, so only the one you hold is live.

**Checked** in a desktop browser at four sizes, with mouse, touch events, keys and reduced motion. It draws nothing while nothing moves, and memory stayed flat over twelve rolls.
**Not checked:** a real phone (frame rate, heat, the feel of the tear, leaning it), and how the sounds sound.

## What's next

S, M, L = how big it is.

| What | How |
|---|---|
| **Play it on a phone** | Is a roll a find or a wage? Is the opening too long, or over too soon? Then tune: how many, the pace, the sounds |
| **More species** (M) | 20–30 from South America, Africa and Australia, each with a shape, a coat and facts that a person checks |
| **Vibration** (S) | The tear, the clicks of the film and a sticker that lands, on an iPhone too: the app needs a small plugin for it |
| **Giving prints** (M) | A link and a QR code, see above; universal links in the app |

## Decisions

The owner said **"Build them in"** on 24 Dec 2026, with the recommended choices:

| | Decided | Still open |
|---|---|---|
| 1 | **Seen, not met.** A species from a roll counts as seen; only your own photo counts as met | |
| 2 | **The collection shows frames:** the portrait on its film. Your own photo is on its back, and large on the species page. Portraits make a beautiful strip; small photos of a distant animal don't | |
| 3 | **Rolls come from** every 5 km, the weekly goals, levels and freeing captive animals. They can't be bought, with money or with pollen (build 21; it was 500 pollen before) | |
| 4 | **The phone's own narrow font** on film, so it differs a little per phone | A font of our own. The screens have a round one since build 23 (open source); film wants a narrow one, like Barlow Condensed (open source too; check the licence). It has to be downloaded for both apps |
| 5 | **More species** come after this, not first | Which ones, and who checks the facts |
| 6 | **The white photo border** is changed | |

## Risks

- **It takes over from walking.** Then rolls are too easy to get. Watch it: a roll should feel like a find, not a wage.
- **It needs a good phone.** Only the frame you hold is live, the rest are pictures, and nothing is drawn while nothing moves. Still, no phone has run it yet.
- **Facts are drafts.** Collectors of LIFE TCG are hard on sloppy facts. Every fact on a frame needs a person's check (`data/wildlife/species-info.js`).
- **Rarity is ours, not nature's.** It says how rarely you meet a species in the game. Real conservation status is on the species page; letting it decide the finish is a nice
  next step, once every status has been checked.

## Sources

LIFE TCG and others: [1] kickstarter.com/projects/lifetcg · [2] taclaco.com/blogs/life-tcg-guide/what-is-life-tcg · [3] taclaco.com/blogs/life-report (Mammals Special Edition) ·
[4] taclaco.com/blogs/life-tcg-guide (Fish) · [5] lifetcg.com · [6] emmydalas.com/portfolio/life-trading-card-game (one of the artists) · [7] lifetcg.com/pages/faq ·
[8] lifetcg.com/pages/rules · [9] lifetcg.com/pages/charity · [10] labnews.co.uk/article/2097812 · [11] elitefourum.com/t/life-tcg/43441 · [12] thecreaturecards.com ·
[13] science.ubc.ca/news (Phylo) · [14] audubon.org/news (Wingspan)

Opening packs: [15] wargamer.com/pokemon-tcg-pocket/booster-pack-carousel-gamification · [16] kotaku.com (1851696835) · [17] serebii.net/tcgpocket/preview ·
[18] ixd.prattsi.org/2025/09 (design critique) · [19] 4gamer.net/games/779/G077901/20251212107 · [20] escapistmagazine.com/?p=289163 · [21] famitsu.com/article/202412/27581 ·
[22] serebii.net/tcgpocket/boosterpacks.shtml · [23] androidauthority.com (3495367), comicbook.com/gaming · [24] pokemon.com/uk/pokemon-news, dena.com/intl/news/4758 ·
[25] kotaku.com (1793446800) · [26] spiral.imperial.ac.uk (253c32f5) · [27] doi.org/10.1016/j.entcom.2020.100359

Law and marks: [28] cms.law (loot boxes, Belgium) · [29] developer.apple.com/app-store/review/guidelines (3.1.1) · [30] chambers.com (Digital Fairness Act) ·
[31] osborneclarke.com (PEGI) · [32] petapixel.com/2025/08/26 (the outcome wasn't checked)

Film and technique: [33] blog.scienceandmediamuseum.org.uk (autochromes) · [34] gvsu.edu/artmuseum (daguerreotypes) · [35] digitalcameraworld.com (Lippmann plates) ·
[36] bugs.webkit.org/show_bug.cgi?id=181849

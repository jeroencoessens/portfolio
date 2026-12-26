---
paths:
  - "js/ui/**"
  - "js/app/screens/**"
  - "js/data/screens/{theme,crayons,words}.js"
  - "css/**"
  - "index.html"
  - "docs/UI.md"
---

# Screens, and what browsers and phones do

Read [docs/UI.md](../../docs/UI.md) before you add a button or a line of text anywhere: **every screen has one job, and a budget of words** (owner: "very busy with a lot of tiny texts", then "too AI-looking … pick a style and stick with it").

## The style: toys

- **What you press is thick** (`.toy`: a darker edge at its bottom, and it goes down), **what's chosen stays down** in the bright colour, what you read lies flat. Never thick without being a button, never a flat button.
- **Colours, sizes of type, corners: `js/data/screens/theme.js`,** nowhere else: `css/theme.css` is written from it (`check.py --save`), the app's `UI/Theme.uss` too. Which page, role, biome or kind has which crayon: `HUE_OF`, there. **Words on the screens:
  `js/data/screens/words.js`,** filled in by `say` and `sayMany` (`ui/base/format.js`). See and try all of it: `tools/style.html`.
- **What a button, a card, a fold… is made of: `css/pieces.css`, for both apps** (`tools/uss.js` makes the app's `Pieces.uss` from it). So it only has what Unity knows too: classes, flex rows and columns with a `gap`, plain colours; no gradient, shadow, `calc`,
  `:first-child`, `::before` or grid. `check.py` says when it doesn't. What only the web does (the finger's cursor, a spring) is in `base.css` or the screen's own sheet, which otherwise only says where things are.
- **A class `hue-…` gives a crayon to whatever is in it** (`--bright`, `--edge`, `--deep`, `--tint`, `--wash`); an animal's own colour is `--own`. **Words on a colour are `--on`:** ink on a light crayon, cream on a dark one. So what lies on paper inside something in colour needs
  `color: var(--ink)` of its own, or it's cream on cream. Over the map or a photo: `.over`, for a darker edge.
- **Calm** (owner: "too bright and harsh"): a new crayon is about as strong as the others, never stronger than gold.
- **Gold (`.go`) = you can do this now.** At most one `.btn.go` on a screen (in a list, one in each row that's ready), never for what's chosen.
- **No** gradient, shadow, blur or see-through panel. Info that you can't press has `pointer-events: none`.
- **Five sizes of type** (`--f-small … --f-huge`), nothing under 14 px, two weights, no capitals, no letter-spacing. Only film has letters of its own (`--display`).
- **What isn't needed to play is folded up** (`fold()`; owner), under two or three words, and stays open on the next page (`unfold`).
- `tools/check.py` and `tools/ui-check.js` guard the sizes, the colours, whether words and pictograms can be told from what's really behind them, the gold buttons, swiping and the names of pictograms.

## The HUD and the pages

- **What comes first** (owner, build 27; UI.md): 1. the animal: who, how rare, is it new; 2. what's next: what you can do, what you're getting further with; 3. what there is to read: folded, last, never by itself. A fact on a card, a toast or the map is one too many.
- **As little text as possible on the main view.** Context top-left, under it a button for each species you look out for, debug and mode tag top-right (only "Demo", or "±48 m" when it's more than 30 m off), profile bottom-left, bag
  bottom-right with the flower button above it; bottom-centre one sign, with what it is and what you can do, **only when something is in reach**. The film you have left is on it only from `FILM.LOW` down.
- **A bar is progress,** and full means something happens; round the profile (XP) and the flower button (pollen) it's a ring. **What you earn flies there,** and never holds you up.
- **Three looks** for everything you can act on: out of reach (its own colour), ready (gold, chevron, ripple), done (lavender fading
  back, or washed out). Never gold while cooling down.
- **One close button:** the round X at the bottom centre (`closeButton`; owner, both apps).
  Nothing else sits under it (scrolling content gets ~100 px of padding). Cards with their own Continue button have none. Escape and
  tapping outside still work. In the menus it goes one level back: species → collection → map.
- **Menus are full screen** (Bag, Profile): a band with the tabs in the page's crayon, then what the page is about, large (`.lead`, `.big`, `.huge`), its list, and what's folded up. A species' page lies over it, with a band of its own at the bottom for the
  arrows and the X (from 540 px high).
- **You swipe to what's next to it** (`ui/base/swipe.js`; owner): a tab, a species. The menus have two bodies and two pages for a species, and draw the next one beside this one as soon as a swipe starts, so `menus.body` and `menus.page` are another element after each. What you slide along, drag or type in keeps its finger (`.swipe`, `input`,
  `dialog`: give a new strip that class), and the end of a swipe isn't a tap. The list of species you step through is decided when you open one (`menus.list`): sorted again at every step, back wasn't where you came from.
- **Full-screen views make what's under them `inert`** (the HUD, the menu under a species' page), so keys and screen readers don't end up there. Toasts lie over everything, and wait until the numbers of what you just earned are gone (`flight.quiet`).
- **Credits instead of an (i) button** (owner): on the intro screen and in the context popover.
- **Shared parts:** `ui/base/pieces.js` (the pieces as HTML: `closeButton`, `fold`, `pebble`, `kind`, `bar`, `facts`, `gifts`…), `ui/base/overlay.js` (`Overlay`: what everything that lies over the map is made from: is it open, whom it tells, Escape and the other keys), `ui/base/page.js` (`drawPage`: draws a
  page, and again without a blink), `ui/base/motion.js` (`replay`, `everyFrame`), `ui/base/format.js` (words with numbers), `ui/film/film.js` (film frames, `sideFilm`: a photo between its holes), `ui/screens/moment.js` (cards that wait their turn).
- **A page of the menus is a function that returns its HTML** (`carePage` in `ui/care/care.js`), and a row in the one table of `ui/screens/menus.js` (`TABS`): its icon, that function, how many things wait there.
- **CSS:** one file per feature, linked in this order: `theme → base → pieces → screens → hud → hanging → moment → menus → pages → film → collection → pairs → species → place-card → photo-game →
  photo-reveal → rolls → debug`. What's the same everywhere is a class in `pieces.css` (UI.md has the list). One global rule handles `prefers-reduced-motion`.
- **Upright only** (owner, build 28): no layouts for a phone on its side. Look at 390 × 844, 320 × 568 and 820 × 1180 after every change, and once at a computer's window: there it only has to be playable.
- **A card that hangs from its button** (`.hanging`, `css/hanging.css`): *Now* and the wild corner. A row for a place anywhere (`ui/places/nearest.js`) is a button: the page closes and the map turns there (`data-face`).

## Browsers and phones

- **Nobody can lock an iPhone's web page upright:** Safari doesn't know `screen.orientation.lock`, and a home-screen app ignores `orientation` in the manifest (Android's follows it). So a touch screen that's wider than 8:5 and low gets the card `#upright` (`css/screens.css`), and the game waits under it.
- **A row of tags or words widens its grid** on a phone of 320: let it wrap (`.tags`), and give the column `minmax(0, 1fr)`.
- **`setPointerCapture` throws** for unknown pointer ids: wrap it. **`navigator.vibrate`** only works after user activation.
- **iOS:** ask for `DeviceOrientationEvent.requestPermission()` inside the tap handler; the heading is `webkitCompassHeading`.
- **iOS status bar** (open: the owner still saw a light-blue bar): Safari 26 ignores `theme-color` and colours its bars from
  the page (a full-width fixed element at the top edge, else `<body>`), and some iOS 26/27 builds draw an opaque bar in home-screen apps
  despite `black-translucent` (WebKit bug 301994). So the map's top-edge colour is sampled every 2 s and drives `<body>` and
  `theme-color` (`ui/base/status-bar.js`); full-screen views set their own. Ask for Debug › Log › Copy log: its header has the insets and colours.
- **Grids:** a scrolling row (the filters) widens its grid unless the column is `minmax(0, 1fr)` and the item `min-width: 0`. The
  bottom bar's columns are pinned (`grid-column`), or a hidden middle pulls the bag next to the profile.
- **Nothing is drawn again under a finger:** a button that's made anew between down and up misses the tap (`touched` in `ui/screens/menus.js`). What changed meanwhile, like the km while you walk, is drawn a moment after. What's typed is kept at every letter, not when the search runs.
- **The keyboard:** a button that's redrawn away takes the focus with it, and then Escape and the arrows go to the map. Menus end every redraw with `#keepFocus`; the search field isn't redrawn at all.
- **Links pasted from chat** arrive with `&amp;`: app/app.js un-escapes them.

---
paths:
  - "js/ui/**"
  - "css/**"
  - "index.html"
  - "docs/UI.md"
  - "js/app/{hud,pages,actions}.js"
---

# Screens, and what browsers and phones do

Read [docs/UI.md](../../docs/UI.md) before you add a line of text anywhere: **every screen has one job, and a budget of words** (owner: "very busy with a lot of tiny texts").
Six sizes of type (`--f-label … --f-huge`), nothing under 12.8 px; `tools/check.py` and `tools/ui-check.js` count.

## The HUD and the pages

- **As little text as possible on the main view.** Context top-left, debug and mode tag top-right (only "Demo", or "GPS ±48 m" when it's more than 30 m off), profile bottom-left, bag
  bottom-right; bottom-centre a "what is this" pill and the action button **only when something is in reach**.
- **Tappable** = raised with a hard bottom edge (`.btn-game`, `.btn-round`, `.btn-white`, `.btn-pill`); info = a flat label with `pointer-events: none`.
- **A ring is progress,** and full means something happens: XP round the profile, pollen round the bag, a patient, this week. **What you earn flies there,** and never holds you up.
- **Three looks** for everything you can act on: out of reach (its own colour), ready (gold, chevron, ripple), done (lavender fading
  back, or washed out). Never gold while cooling down.
- **One close button:** the round white X at the bottom centre (`closeDock`; owner, both apps): 60 px, `22px + safe area` from the bottom.
  Nothing else sits under it (scrolling content gets ~100 px of padding). Cards with their own Continue button have none. Escape and
  tapping outside still work. In the menus it goes one level back: species → collection → map.
- **Menus are full screen** (Bag, Profile): tabs on top, then what the page is about, large (`hero`), or small above a list (`headCard`); light page, white cards.
- **Full-screen views make what's under them `inert`** (the HUD, the menu under a species' page), so keys and screen readers don't end up there. Toasts lie over everything.
- **Credits instead of an (i) button** (owner): on the intro screen and in the context popover.
- Shared parts: `ui/close-dock.js`, `ui/moment.js` (queued cards), `ui/types.js` (the chips of the two types), `ui/motion.js` (`replay`), `ui/format.js`, `ui/film.js` (film frames), `ui/page.js`
  (`drawPage`: draws a page, and again without a blink), `ui/tabs/parts.js` (`hero`, `goals`, `headCard`, `ring`…).
- **CSS:** one file per feature, linked in this order: `base → controls → screens → hud → context-popover → moment → menus → film → collection → species → movement → stamps → place-card → photo-game →
  photo-reveal → rolls → debug`. Colours have names in `base.css` (`--gold --amber --green --violet --rose --camera --track --edge`); `.dots` (controls.css) is every row of progress dots; one global
  rule handles `prefers-reduced-motion`.

## Browsers and phones

- **`setPointerCapture` throws** for unknown pointer ids: wrap it. **`navigator.vibrate`** only works after user activation.
- **iOS:** ask for `DeviceOrientationEvent.requestPermission()` inside the tap handler; the heading is `webkitCompassHeading`.
- **iOS status bar** (open: the owner still saw a light-blue bar): Safari 26 ignores `theme-color` and colours its bars from
  the page (a full-width fixed element at the top edge, else `<body>`), and some iOS 26/27 builds draw an opaque bar in home-screen apps
  despite `black-translucent` (WebKit bug 301994). So the map's top-edge colour is sampled every 2 s and drives `<body>` and
  `theme-color` (`ui/status-bar.js`); full-screen views set their own. Ask for Debug › Log › Copy log: its header has the insets and colours.
- **Grids:** a scrolling row (the group chips) widens its grid unless the column is `minmax(0, 1fr)` and the item `min-width: 0`. The
  bottom bar's columns are pinned (`grid-column`), or a hidden middle pulls the bag next to the profile.
- **The keyboard:** a button that's redrawn away takes the focus with it, and then Escape and the arrows go to the map. Menus end every redraw with `#keepFocus`.
- **Links pasted from chat** arrive with `&amp;`: app/app.js un-escapes them.

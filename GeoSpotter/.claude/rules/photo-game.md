---
paths:
  - "js/*/photo/**"
  - "js/config/photo.js"
  - "js/core/wildlife/size.js"
  - "css/photo-*.css"
---

# The photo game

`core/photo/photo.js` has the rules, `core/photo/photo-session.js` one encounter, `core/photo/exposure.js` the camera's settings; `render/photo/` draws the scene, `ui/photo/` the screen.

## Rules

- **One ring, two questions.** *When* you tap decides the shot: how close the ring is to the line (the best of the last 40 ms) → Good / Great / Perfect. *Its colour* says how likely the photo comes out **sharp**: `chanceOf`, green → gold → orange → red
  (`hueOfChance`). Colour is never the only sign: the word by its name says how shy it is, and after a smear a tip says what would have helped most (`hints.js` `whatHelps`).
- **Or you draw a circle round it** (owner, build 27; our curveball), and the app grades it against a perfect one (`core/photo/circle.js`, `SNAP.CIRCLE`). **A tap is as good as its timing, a circle as good as it's round, whenever you close it, and never a miss** (`shotOf`): under 65 % it's worse than any tap that lands,
  at 80 % surer than a Great shot, at 90 % surer than a Perfect one; × 1.35 when it closes on the beat (where a tap would be Great). The photo is taken as it closes. From 70 % it's the bonus *Circle* (its id is still `hand`, from build 26), on the beat *On the beat*. The grade is kept with the photo (`circle`, in percents).
- **Nothing on the screen asks for it:** no handle, no second ring (owner: "don't show the circle to capture by hand"). A hand shows it once each time you play, after your third photo, until you've drawn one; then two hints about when to close it. Its line is in the colour of how round it is so far, and jumps into the circle it was nearest to.
- **The picture is for tapping and drawing, nothing else** (owner, build 28: sun and zoom "get in the way"; "leave the toucharea for drawing the circle"). One finger draws, and others may turn a wheel meanwhile; one that only rests there makes way. Whatever else you do on it counts for nothing and uses nothing: a line, a scribble, too small, too wide, lifted before 83 % of the way round. A hint then says what the wheels are for (`photo.wheels`), or to go all the way round (`photo.further`).
- **Two wheels** (`ui/photo/dial.js`), above your thumbs: one walks you round the animal, one brings you closer. Each has a stretch of gold and **a lamp that lights up when it's worth a bonus:** the sun behind you (Good light), close enough (Close-up). By night the first has a moon and no gold; for a plant the second has none. The arrow keys do the same, and a mouse's wheel zooms.
- **The chance** = 1 − (1 − start) ^ (everything that helps, multiplied), so each thing always helps and nothing makes it certain. Start: how rare (`CHANCE.START`) and how shy (`SHYNESS`, 1–5). What helps: a calm heart (`MOOD`), faster film, daylight (`DARK`; fast film minds the dark less),
  the sun behind you, a pose, a scent, and the shot itself (a tap `TIERS.sure`, a circle `CIRCLE.SURE`). One film a shot, whatever comes of it. Tuned with a simulation (DECISIONS, builds 26 and 27): a beginner's first photo of something common and bold is sharp nine times in ten, of something very rare two or three times.
- **How shy it is** (`core/wildlife/shyness.js`): seeded per animal and by biome (used to people in a town, not in a forest); careful, shy and very shy ones come from level 3, 5 and 7. So the rings get redder as you do, like a Pokémon's level. It pays up to 1.8 ×.
- **The ring closes in at one pace** (owner: slowing down near the middle "might be throwing off my capture"), again and again: the animal's heartbeat, faster for a rare or nervous one, never within a beat. **What you see is what counts:** a finger stops the ring (`hold`), lifting it takes the shot, drawing lets
  it go (`release`): the ring beats on while you do. After a miss it stands still while the shutter rests (380 ms). The band round the line is drawn to scale from the rule's own numbers (`windowOf`, `PARTS`; `overlay.js`). Round a plant it's four corners.
- **A moment is its quirk** (`data/models/quirks.js`, `core/wildlife/quirks.js`): an owl tilts its head, a robin hops, a duck shakes, a hedgehog puffs up. One for each shape of animal, and it's in the photo. The ring doesn't jump with it (`animal.leap`). On the map an animal you know does it now and then, and so does your buddy.
- **A scent** (our berry; owner: no feeding): comes from photographing plants (1, a Perfect one 2). Used on an animal it smells the place, not you: calm at once, half the nerves, it soon strikes a pose, 1.5 × surer; one per encounter. It's a game idea, not a fact about animals: never explain it as science, and never let it attract one.
- **Each film has its use:** 200 pays 1.2 ×, 800 and 3200 are surer and see in the dark. **Which one is in the camera** you see before, during and after (owner: "like in pokemon go you can see which pokeball"): its canister is the button for the next kind, a strip of it closes round the animal (`#wind`), and it lies beside the photo.
- **Bonuses:** **At ease** (its heart stayed green from the first moment to the shot: `METER[0]`; it pays the most), Moment (its quirk), Close-up (zoom ≥ 0.7), Good light
  (`goodLight`: the sun within 60° of straight behind you), Circle, On the beat. The collection counts At ease (`atEase`), your profile your best circle.
- **They're also the shot list** of every species (`hints.js` `shotList`; of a plant only what can be had of it, no *Good light* of what's only out at night): on its page and on the card after a photo, as pictograms you fill. All of them: its film gets one step finer (`finishOf`).
- **Nervousness** 0…1 rises with closeness, fast orbiting and misses, settles when you keep still and away; it
  makes the ring greener or redder (`MOOD`). The formula is `nervousnessStep`; its numbers are in `SNAP.NERVOUS`, times what its `approach` makes of it (`SNAP.APPROACH`: a wary one minds you sooner).
- **Respect is the message, so never contradict it:** nothing to lure or feed an animal with, no white flash, no hint about the sun when it's down and none about the dark by day (`firstHint`), and at night the photo is exposed longer instead.
- **The camera's settings** (lens, opening, time, ISO; on the edge of the photo's film, and folded up on its pages) follow from the approach, the zoom, the light, the weather and the film (`cameraOf`); they're never saved, so photos from before have them too.
- **The animal stays put** (owner): it keeps the heading it opened with; the wheel walks you round it. **It moved!** is a smear of
  a photo: film used, nothing recorded, try again after 0.95 s. No running off, and it isn't scared of you: it just didn't hold still. What would have helped comes after that: both at once cover each other.
- **It develops in steps** (`develop`): blurred, clearer, clearer, sharp; or it turns out to have moved. It's certain from the moment you took it; one that was as good as certain (`CERTAIN`) is sharp at once. A tap goes on. The sounds follow what happened, and never tell you when to act.
- **Plants, trees and fungi are studied** (owner; `SNAP.PLANT`): any tap is at least Good, and they always hold still: no colour, no nerves, no moments. A circle round one counts too.
- **Pay** (`photoRewards`): XP = `POINTS[rarity]` (×2 for your first photo of a species) + tier XP + bonus XP; pollen = `POLLEN[rarity] × (tier.pollen + Σ bonus.pollen)`; both times how shy it was (`SHYNESS.PAY`) and the film (`film.pay`).
- No observing above 3.4 m/s in GPS mode.
- **On the screen, and no more** (owner, build 28: not "too busy, especially on low DPI phones"): one small bar with its name, how rare (four diamonds) and how shy it is; the ring, with its heart *on* the line; one hint at a time; the two wheels; your film, the X, your scents. The name is small on purpose. Something rare or shiny opens with that word and three to five notes (`sound.found`). The approach is said once, by a hint, when it's new to you (`ui/photo/tips.js`); after a dozen photos there are only hints about what you never did.
- **After a photo, in this order:** the photo, how rare, the name, what you got, and one thing you're getting further with: the pair it makes or is half of (a button that takes you there), else of a new species the bar of your region, after that its shot list; **Keep it**. *Field notes* (a fact, how you took it) stay folded, and on a small phone they're only on its page.
  A farm animal's page has nothing about photographing it: you only meet one in care.
- **Looks:** five seeded colour skins (the same for everyone at a spot) and a **shiny** only you see: `playerSeed`, a random
  uint32 made once per device, never derived from the world. `skinTint` is exact integer maths (halves up). No XP for looks.
- **Size and build** (`core/wildlife/size.js`, `CONFIG.SIZES`): seeded per encounter like the skin; cm and grams follow from `data/wildlife/species-info.js`.
  Tiny … Giant is a class of the size, not a look. No XP either.

## The scene

- **The sky** (`sky.js`) is one box with a shader of its own: the colours from horizon to top and the sun's glow are worked out per pixel, with a fine grain over it. It used to be painted on a small picture first, with the glow added on top: too few steps, so stripes of pink and green, coloured squares and a green rim round the sun. Don't go back to either. Nothing else in it may look like the sun's glow: clouds have an edge, and a sun that's under has no disc.
- **Warm places:** palms and conifers go by climate (`PALMS` and `PINES` in `data/photo/surroundings.js`), no snow caps where it doesn't freeze (`backdropFor`). The tropics are green all year, and in the subtropics no leaf turns or falls (`seasonSeen` in `core/world/atmosphere.js`).
- Its own WebGL renderer on `#photo-canvas`; two passes (the sky scene, clear depth, the scene), or three.js draws the see-through clouds
  over distant mountains. The photo is copied right after `render()` (no `preserveDrawingBuffer`).
- **Everything is built once** and repainted per opening (3 ms); `photoGame.vf.memory` must stay flat over many openings.
- Laid out in reference metres (the opening camera distance = 12), so a beetle and a deer get the same picture. Tall props stay outside the camera's orbit.
- Models face −z, so facing the camera is `π − yaw`. It needs its own shadow (the map's marks need the map's two passes).
- **Sessions:** every `await` in a shot checks that the same session is still open, so closing mid-shot can't resolve the next one. The X while a photo develops
  doesn't close: it only ends the developing, because the film is used and the photo may be yours.
- **One CSS animation per element at a time:** `replay(el, class, group)` removes the group's other classes, or the opening animation overrules the blur of a miss and the smear of *It moved!*
- **At night a photo is exposed longer** than the viewfinder (`EXPOSURE_AT_NIGHT` 4 in `data/world/atmosphere.js`, only while it's taken): you see on it what you hardly saw, and it isn't a black square at 105 px.
- **The app's `Rendering/Photo/` mirrors `render/photo/` file by file,** with the same counts, the same seeds and the same *order* of luck: the same spot has the same trees and clouds in both. Change one, change the other.
- **`develop()` takes a picture without opening the photo game** (the album, ~10 ms). It borrows the same scene: never while the game is open.
  It picks the moment (`STILL_S`): wings up, feet on the ground, a fish at the surface.
- **The ground lies a hair lower** (`ground.js`) than what's flat on it, the puddle under a duck: at the same height they fight, and it comes out striped.
- **With a circle round it the photo is an average of 32 views** from all over a wide-open lens, all aimed at the animal (`OPEN` in `viewfinder.js`): real depth of field, without a blur filter (Safari's canvas has none, and a blurred background gets hard edges). About 0.1 s on a computer, so the shutter closes first (`SHUTTER_MS`).
- The debug "time of day" also moves the photo's sun (day 40°, twilight 3°, night −20°), so Good light can be tested at night.

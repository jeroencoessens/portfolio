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
- **The chance** = 1 − (1 − start) ^ (everything that helps, multiplied), so each thing always helps and nothing makes it certain. Start: how rare (`CHANCE.START`) and how shy (`SHYNESS`, 1–5). What helps: a calm heart (`MOOD`), faster film, daylight (`DARK`; fast film minds the dark less),
  the sun behind you, a pose, a scent, the lens by hand, and the shot itself (`TIERS.sure`). One film a shot, whatever comes of it. Tuned with a simulation (DECISIONS, build 26): a beginner's first photo of something common and bold is sharp nine times in ten, of something very rare two or three times.
- **How shy it is** (`core/wildlife/shyness.js`): seeded per animal and by biome (used to people in a town, not in a forest); careful, shy and very shy ones come from level 3, 5 and 7. So the rings get redder as you do, like a Pokémon's level. It pays up to 1.8 ×.
- **The ring closes in at one pace** (owner: slowing down near the middle "might be throwing off my capture"), again and again: the animal's heartbeat, faster for a rare or nervous one, never within a beat. **What you see is what counts:** a finger stops the ring (`hold`), lifting it takes the shot, dragging lets
  it go (`release`), after a miss it stands still while the shutter rests (380 ms). The band round the line is drawn to scale from the rule's own numbers (`windowOf`, `PARTS`; `overlay.js`). Round a plant it's four corners.
- **By hand** (our curveball; owner: "satisfying to hit"): a finger on the ring goes round it, 330° or more; the notches fill with gold and the world behind melts away (`turnBy`). Letting go is the shot, so it has to be when the ring lands: only Great or Perfect counts, *Good* is a miss. 1.7 × surer, the bonus *By hand*, and a
  photo with real depth of field. Turned back too far, or a second finger: it's off again (`letGo`).
- **A scent** (our berry; owner: no feeding): comes from photographing plants (1, a Perfect one 2). Used on an animal it smells the place, not you: calm at once, half the nerves, it soon strikes a pose, 1.5 × surer; one per encounter. It's a game idea, not a fact about animals: never explain it as science, and never let it attract one.
- **Each film has its use:** 200 pays 1.2 ×, 800 and 3200 are surer and see in the dark. **Which one is in the camera** you see before, during and after (owner: "like in pokemon go you can see which pokeball"): its canister is the button for the next kind, a strip of it closes round the animal (`#wind`), and it lies beside the photo.
- **Bonuses:** **At ease** (its heart stayed green from the first moment to the shot: `METER[0]`; it pays the most), Moment (it poses), Close-up (zoom ≥ 0.7), Good light
  (`goodLight`: the sun within 60° of straight behind you), By hand. The collection counts At ease (`atEase`).
- **Nervousness** 0…1 rises with closeness, fast orbiting and misses, settles when you keep still and away; it
  makes the ring greener or redder (`MOOD`). The formula is `nervousnessStep`; its numbers are in `SNAP.NERVOUS`, times what its `approach` makes of it (`SNAP.APPROACH`: a wary one minds you sooner).
- **Respect is the message, so never contradict it:** nothing to lure or feed an animal with, no white flash, no hint about the sun when it's down (`sunless`), and at night the photo is exposed longer instead.
- **The camera's settings** (lens, opening, time, ISO; on the edge of the photo's film, and folded up on its pages) follow from the approach, the zoom, the light, the weather and the film (`cameraOf`); they're never saved, so photos from before have them too.
- **The animal stays put** (owner): it keeps the heading it opened with; dragging orbits the camera. **It moved!** is a smear of
  a photo: film used, nothing recorded, try again after 0.95 s. No running off, and it isn't scared of you: it just didn't hold still.
- **It develops in steps** (`develop`): blurred, clearer, clearer, sharp; or it turns out to have moved. It's certain from the moment you took it; one that was as good as certain (`CERTAIN`) is sharp at once. A tap goes on. The sounds follow what happened, and never tell you when to act.
- **Plants, trees and fungi are studied** (owner; `SNAP.PLANT`): any tap is at least Good, and they always hold still: no colour, no nerves, no moments. They can be taken by hand.
- **Pay** (`photoRewards`): XP = `POINTS[rarity]` (×2 for your first photo of a species) + tier XP + bonus XP; pollen = `POLLEN[rarity] × (tier.pollen + Σ bonus.pollen)`; both times how shy it was (`SHYNESS.PAY`) and the film (`film.pay`).
- No observing above 3.4 m/s in GPS mode.
- **On the screen:** the ring, its name and how shy it is, its heart, how close you are, your film, your scents. The approach is said once, by a hint, when it's new to you (`ui/photo/tips.js`); after a dozen photos there are only hints about what you never did. **After a photo:** the photo, the name, what you got, **Keep it**.
  A farm animal's page has nothing about photographing it: you only meet one in care.
- **Looks:** five seeded colour skins (the same for everyone at a spot) and a **shiny** only you see: `playerSeed`, a random
  uint32 made once per device, never derived from the world. `skinTint` is exact integer maths (halves up). No XP for looks.
- **Size and build** (`core/wildlife/size.js`, `CONFIG.SIZES`): seeded per encounter like the skin; cm and grams follow from `data/wildlife/species-info.js`.
  Tiny … Giant is a class of the size, not a look. No XP either.

## The scene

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
- **By hand the photo is an average of 32 views** from all over a wide-open lens, all aimed at the animal (`OPEN` in `viewfinder.js`): real depth of field, without a blur filter (Safari's canvas has none, and a blurred background gets hard edges). About 0.1 s on a computer, so the shutter closes first (`SHUTTER_MS`).
- The debug "time of day" also moves the photo's sun (day 40°, twilight 3°, night −20°), so Good light can be tested at night.

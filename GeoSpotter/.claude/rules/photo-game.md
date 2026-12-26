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

- **Shot:** how close the ring is to the target at touch-down (the best of the last 60 ms) → Clear / Sharp / Perfect. One film per Snap,
  misses and startles too; a shot counts with the film it used. After a miss the shutter rests 380 ms.
- **What you see is what counts** (owner: "it doesn't always seem accurate"): a finger stops the ring where it was at its best (`hold`), lifting it takes the shot, dragging lets it go (`release`), and after a miss it stands still while the shutter rests.
  The target is drawn from the rule's own number (`window`; `overlay.js`): gold = Perfect, green = Sharp, its pale edges = Clear, wider with a faster film. Round a plant it's four corners. The ring is cream with an edge of ink, and gold on the gold; never the colour of the part it's over, or you don't see where it stopped.
- **Which film is in the camera** you see before, during and after (owner: "like in pokemon go you can see which pokeball"): its canister is the button for the next kind, a strip of it closes round the animal (`#wind`), and it lies beside the photo. Its colour: `HUE_OF.film`.
- **Bonuses:** **At ease** (its heart stayed green from the first moment to the shot: `METER[0]`; no startle, and it pays the most), Moment (it poses), Close-up (zoom ≥ 0.7), Good light
  (`goodLight`: the sun within 60° of straight behind you). The collection counts At ease (`atEase`).
- **Nervousness** 0…1 rises with closeness, fast orbiting and misses, settles when you keep still and away; it
  scales the startle chance ×0.6…×1.5. The formula is `nervousnessStep`; its numbers are in `SNAP.NERVOUS`, times what its `approach` makes of it (`SNAP.APPROACH`: a wary one minds you sooner).
- **Respect is the message, so never contradict it:** nothing to lure or feed an animal with, no white flash, no hint about the sun when it's down (`sunless`), and at night the photo is exposed longer instead.
- **The camera's settings** (lens, opening, time, ISO; on the edge of the photo's film, and folded up on its pages) follow from the approach, the zoom, the light, the weather and the film (`cameraOf`); they're never saved, so photos from before have them too.
- **The animal stays put** (owner): it keeps the heading it opened with; dragging orbits the camera. **A startle** shows
  "Startled!" (a smeared shot): film used, nothing recorded, try again after 1.1 s. No running off.
- **Plants, trees and fungi are studied** (owner; `SNAP.PLANT`): any tap is at least Clear, no nerves, moments or startles.
- **Pay:** XP = `POINTS[rarity]` (×2 for your first photo of a species) + tier XP + bonus XP; pollen = `POLLEN[rarity] × (tier.pollen + Σ bonus.pollen)`.
- No observing above 3.4 m/s in GPS mode.
- **On the screen:** the ring, its name, its heart, how close you are, your film. The approach is said once, by a hint, when it's new to you (`ui/photo/tips.js`); after a dozen photos there are no hints. **After a photo:** the photo, the name, what you got, **Keep it**.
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
- **Sessions:** every `await` in a shot checks that the same session is still open, so closing mid-shot can't resolve the next one. The X within the 0.85 s after a
  good shot doesn't close: it skips to the card, because the film is used and the photo is yours.
- **One CSS animation per element at a time:** `replay(el, class, group)` removes the group's other classes, or the opening animation overrules the blur of a miss and the "Startled!" smear.
- **At night a photo is exposed longer** than the viewfinder (`EXPOSURE_AT_NIGHT` 4 in `data/world/atmosphere.js`, only while it's taken): you see on it what you hardly saw, and it isn't a black square at 105 px.
- **The app's `Rendering/Photo/` mirrors `render/photo/` file by file,** with the same counts, the same seeds and the same *order* of luck: the same spot has the same trees and clouds in both. Change one, change the other.
- **`develop()` takes a picture without opening the photo game** (the album, ~10 ms). It borrows the same scene: never while the game is open.
  What flies gets its wings up first: level ones hardly show at eye level.
- **The ground lies a hair lower** (`ground.js`) than what's flat on it, the puddle under a duck: at the same height they fight, and it comes out striped.
- The debug "time of day" also moves the photo's sun (day 40°, twilight 3°, night −20°), so Good light can be tested at night.

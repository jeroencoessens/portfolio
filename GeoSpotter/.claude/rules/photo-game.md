---
paths:
  - "js/*/photo/**"
  - "js/config/photo.js"
  - "js/core/wildlife/size.js"
  - "css/photo-*.css"
---

# The photo game

`core/photo/photo.js` has the rules, `core/photo/photo-session.js` one encounter, `core/photo/exposure.js` the camera's settings; `render/photo/` draws the scene, `ui/photo/` the screen. The numbers are `SNAP` in `config/photo.js`.

## Rules

- **One ring, two questions.** *When* you tap decides the shot: how close the ring is to the line → Good, Great, Perfect. *Its colour* says how likely the photo comes out **sharp** (`chanceOf`, `hueOfChance`: green, gold, orange, red). Colour is never the only sign: the bar by its name says how shy it is, and after a blurred photo a tip says what would have helped most (`whatHelps`).
- **Or you draw a circle round it,** and it's graded against a perfect one (`core/photo/circle.js`). **A tap is as good as its timing, a circle as good as it's round, whenever you close it, and never a miss** (`shotOf`): a poor one is worse than any tap that lands, an okay one better than a Great shot, and closing it on the beat makes it surer still. The photo is taken as it closes. The grade is kept with the photo (`circle`, in percents).
- **Nothing on the screen asks for a circle** (owner): no handle, no second ring. A hand shows it once each time you play, from your third photo on, until you've drawn one.
- **The picture is for tapping and drawing, nothing else** (owner). One finger draws, others may turn a wheel meanwhile. A line, a scribble, too small, too wide or not far enough round counts for nothing and uses nothing; a hint then says what to do.
- **Two wheels** (`ui/photo/dial.js`) above your thumbs: one walks you round the animal, one brings you closer. Each has a stretch of gold and a lamp that lights up when it's worth a bonus: the sun behind you, close enough. No gold where there's none to get (by night, a plant). The arrow keys and a mouse's wheel do the same.
- **The chance** = 1 − (1 − start) ^ (everything that helps, multiplied), so each thing always helps and nothing makes it certain. Start: how rare (`CHANCE.START`) and how shy. What helps: a calm heart, faster film, daylight, the sun behind you, a pose, a scent, your buddy's bond, and the shot itself. One film a shot, whatever comes of it.
- **Every film that came to nothing makes the next one surer** (owner; `CHANCE.AGAIN`): a miss or a smear counts for its whole species, also when you come back later, until you have a sharp one (`collection.tries`). *Surer now!* says so, and the ring is greener at once.
- **How shy it is** (`core/wildlife/shyness.js`): seeded per animal and by biome; the shyer ones come from level 3, 5 and 7 on. It pays more.
- **The ring closes in at one steady pace** (owner), again and again: the animal's heartbeat, faster for a rare or nervous one, never changing within a beat. **What you see is what counts:** a finger stops the ring (`hold`), lifting it takes the shot, drawing lets it go (`release`). After a miss it stands still for `MISS_COOLDOWN_MS`. The band round the line is drawn to scale from the rule's own numbers (`windowOf`, `PARTS`).
- **A moment is its quirk** (`data/models/quirks.js`): an owl tilts its head, a duck shakes. It's in the photo, and the ring doesn't jump with it (`animal.leap`).
- **A scent** comes from photographing plants, and hides your own smell from one animal: calm at once, half the nerves, it soon strikes a pose, and a surer photo. It's a game idea, not a fact about animals: never explain it as science, never let it attract one.
- **Which film is in the camera** you see before, during and after (owner): its canister is the button for the next kind, a strip of it closes round the animal (`#wind`), and it lies beside the photo.
- **Bonuses:** At ease (its heart stayed green from the first moment to the shot; it pays the most), Moment, Close-up, Good light, Circle (id `hand`), On the beat. Together they're the **shot list** of a species (`shotList`): all of them, and its film gets one step finer.
- **Nervousness** 0…1 rises with closeness, moving fast and misses, and settles when you keep still and away (`nervousnessStep`); how much depends on its `approach`.
- **Respect is the message:** nothing to lure or feed an animal with, no white flash, no hint about the sun when it's down.
- **The camera's settings** (lens, opening, time, ISO) follow from the approach, the zoom, the light, the weather and the film (`cameraOf`); they're never saved.
- **The animal stays put** (owner): it keeps the heading it opened with, and never runs off. A blurred photo is *It moved!*: film used, nothing recorded, try again.
- **It develops in steps** (`develop`), also when it's lost, or at once when it was as good as certain. A tap goes on. Sounds follow what happened, and never tell you when to act.
- **Plants, trees and fungi are studied** (`SNAP.PLANT`): any tap is at least Good and always sharp; no colour, no nerves, no moments. Four corners instead of a ring.
- **Pay** (`photoRewards`): XP by rarity (twice for your first photo of a species), the shot and the bonuses; pollen by rarity times the shot and the bonuses, and for a plant times `PLANT.POLLEN`, because there's less to do; both times how shy it was and the film.
- **On the screen, and no more** (owner): one small bar with its name, how rare and how shy it is; the ring with its heart *on* the line; one hint at a time; two wheels; your film, the X, your scents. Something rare or shiny opens with that word and a few notes. After a dozen photos there are only hints about what you never did.
- **After a photo, in this order** (owner: facts first): the photo, how rare, the name, a fact and where it lives (another fact each time you meet it: `nthFact`), one thing you're getting further with (its pair, else your region, else its shot list). What you got and **Keep it** stay in sight at the bottom.
- **Without film** the grey canister sells you some, and the sign on the map takes you to the shop.
- **Looks:** five seeded skins, the same for everyone at a spot, and a **shiny** only you see (`playerSeed`, made once per device, never from the world). `skinTint` is exact integer maths. **Size and build** (`core/wildlife/size.js`) are seeded too. None of it pays XP.

## The scene

- Its own WebGL renderer on `#photo-canvas`; two passes (the sky, clear depth, the scene), or three.js draws the see-through clouds over distant mountains. The photo is copied right after `render()` (no `preserveDrawingBuffer`).
- **The sky** (`sky.js`) is one box with a shader: colours and the sun's glow are worked out per pixel, with a fine grain, or it gets coloured stripes. Nothing else in it may look like the sun's glow: clouds have an edge, and a sun that's under has no disc.
- **What stands where, and in which colours,** is data (`SCENERY`, `COLORS`, `MIXED`, `SHINES` in `data/photo/surroundings.js`): `scenery.js` runs the steps of a biome, `skyOf` and `backdropFor` (`core/world/atmosphere.js`) say how it looks now.
- **Warm places:** palms and conifers go by climate (`PALMS` and `PINES` in `data/photo/surroundings.js`), no snow caps where it doesn't freeze, no bare trees in the tropics (`seasonSeen`).
- **Everything is built once** and repainted per opening; `photoGame.vf.memory` must stay flat over many openings.
- Laid out in reference metres (the opening camera distance = 12), so a beetle and a deer get the same picture. Tall props stay outside the camera's orbit. Models face −z, so facing the camera is `π − yaw`.
- **Sessions:** every `await` in a shot checks that the same session is still open. The X while a photo develops only ends the developing: the film is used and the photo may be yours.
- **One CSS animation per element at a time:** `replay(el, class, group)` removes the group's other classes, or the opening animation overrules the blur of a miss.
- **The photo is what you saw,** at night too: a bright moon lights the scene for both (`LIGHT.DOWN` in `surroundings.js`), and nothing is exposed longer. **It keeps the animal's head,** also of one that's too tall for the square or leaps (`squareIn` in `viewfinder.js`).
- **The app's `Rendering/Photo/` mirrors `render/photo/` file by file,** with the same counts, seeds and *order* of luck: the same spot has the same trees and clouds in both. Change one, change the other.
- **`develop()` takes a picture without opening the photo game** (the album). It borrows the same scene: never while the game is open. It picks the moment (`STILL_S`): wings up, feet on the ground.
- **The ground lies a hair lower** than what's flat on it (the puddle under a duck), or it comes out striped.
- **With a good circle the photo is an average of 32 views** from all over a wide-open lens, aimed at the animal (`OPEN` in `viewfinder.js`): real depth of field, because Safari's canvas has no blur filter. The shutter closes first (`SHUTTER_MS`).

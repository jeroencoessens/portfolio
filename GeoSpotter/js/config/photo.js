// The photo game.

// Full screen with the real 3D animal (ui/photo/ + render/photo/; rules in
// core/photo/photo.js; flow in app/photo/photo.js). Easy to start: tap anywhere when the ring is on the target. How
// close to its middle decides the shot: the outer third of the window = Clear, middle = Sharp,
// centre = Perfect. Depth to discover: four bonuses (below), the animal's nerves, and how each kind likes to be approached.
// `hue`: the crayon of its word (data/screens/theme.js); none: white.
export const SNAP = {
  TIERS: {
    clear: { label: 'Clear shot', xp: 5, pollen: 1, escape: 1 },
    sharp: { label: 'Sharp shot', xp: 20, pollen: 1.3, escape: 0.6, hue: 'leaf' },
    perfect: { label: 'Perfect shot', xp: 50, pollen: 1.7, escape: 0.3, hue: 'gold' },
  },
  // Chance an animal startles as the shutter clicks (the shot is lost: "Startled!", try again),
  // before the multipliers above (shot tier × film × buddy × nervousness). It stays put
  // either way: it never runs out of frame. Plants never startle (see PLANT).
  ESCAPE_BASE: { 1: 0.12, 2: 0.2, 3: 0.3, 4: 0.4 },
  POLLEN: { 1: 25, 2: 50, 3: 100, 4: 200 }, // base pollen per photo, by rarity
  // Bonuses stack on top of the shot tier. `tip` is shown the first times (progressive hints). At ease is worth the most: a good
  // photo is one the animal didn't mind.
  BONUSES: {
    ease: { label: 'At ease', icon: 'ui:heart', xp: 30, pollen: 0.4, tip: 'Keep its heart green the whole time.' },
    moment: { label: 'Moment', icon: 'ui:sparkles', xp: 25, pollen: 0.3, tip: 'Sparkles: it strikes a pose. Snap now for a Moment.' },
    closeup: { label: 'Close-up', icon: 'ui:zoom-in', xp: 15, pollen: 0.2, tip: 'Pinch or drag up to come closer. Not every animal likes that.' },
    light: { label: 'Good light', icon: 'ui:sun', xp: 15, pollen: 0.2, tip: 'Drag sideways to walk around it, slowly, until the sun is behind you.' },
  },
  // Hints (core/photo/hints.js): when to tap for your first photos, what's different about a plant, and how each
  // kind likes to be photographed; then a bonus at a time, each from so many photos on; and after LAST the game leaves you alone.
  HINTS: { RINGS: 2, PLANT: 4, APPROACH: 6, LAST: 12, FROM: { moment: 1, ease: 2, closeup: 2, light: 3 } },
  // The focus ring breathes around the animal and lingers as it passes the target (its outline), so you can
  // see the moment coming. The target is as wide as the window, drawn to scale: a better film makes it wider. Rarer animals breathe
  // faster with a tighter window. Within the window: the outer third is Clear, the middle Sharp, the inner Perfect.
  RING: {
    AMPLITUDE: 0.55, // how far the ring swings in and out (× the target's size)
    DWELL: 1.5, // > 1: slows down near the target (1 = a plain sine)
    SPEED: { 1: 1.9, 2: 2.25, 3: 2.6, 4: 3 }, // radians per second (one full breath = 2π / speed)
    WINDOW: { 1: 0.16, 2: 0.13, 3: 0.1, 4: 0.08 }, // in focus while |ring − target| < this
    GRACE_S: 0.06, // a tap counts the best ring of the last 60 ms you saw (screen and finger lag)
    MISS_COOLDOWN_MS: 380, // after a blurry shot, taps wait this long (a double tap never burns two films)
  },
  MOMENT_FIRST_S: 2.5, // a "moment" (it stands tall and alert: sparkles; it doesn't turn): the first comes soon…
  MOMENT_EVERY_S: [4, 9], // …the next ones every 4–9 s…
  MOMENT_S: 1.2, // …and it lasts this long…
  MOMENT_GRACE_S: 0.12, // …plus this for a tap that comes just too late
  START_ZOOM: 0.35, // lens zoom 0 (wide) … 1 (close) when the screen opens
  CLOSEUP_ZOOM: 0.7, // from here on it's a close-up
  LIGHT_ANGLE: 60, // good light: the sun within this many degrees of straight behind you…
  LIGHT_MIN_ALT: -4, // …and at least this high (degrees; just below the horizon still lights the sky)
  SUN_ALTITUDE: { day: 40, twilight: 3, night: -20 }, // where only the time of day is known: a portrait, the debug panel (degrees)
  STARTLE_S: 1.1, // after a startle, the next shot waits this long
  // Nervousness 0…1: rises while you're close, while you walk around it fast (orbit speed: `moving`
  // 0…1) and with every blurry shot; it settles only while you're neither close nor moving. It scales
  // the startle chance from ×0.6 (calm) to ×1.5 (nervous).
  NERVOUS: {
    START: 0.15,
    CLOSE_FROM: 0.45, // zoom from which you're close…
    CLOSE_RATE: 0.16, // …and what that adds per second at full zoom
    MOVE_RATE: 0.3, // added per second at full orbit speed…
    MOVE_FULL_DEG_S: 120, // …which is this many degrees per second…
    MOVE_SMOOTH: 6, // …measured from the drag, smoothed this fast (per second)
    MISS: 0.25, // a blurry shot
    STARTLE: 0.1, // a startle
    SETTLE_RATE: 0.1, // taken off per second while you hold back
    EDGY: 0.6, // from here on the screen warns you ("!")
    METER: [0.35, 0.8], // its heart is green up to here (at ease: BONUSES.ease wants it to stay so), then yellow, then red
    NO_MOMENT: 0.75, // from here on it strikes no poses
    ESCAPE_CALM: 0.6,
    ESCAPE_NERVOUS: 1.5,
  },
  // How each species wants to be photographed (its `approach` in the catalogue; the words are in data/wildlife/types.js).
  //   CLOSE, MOVE  how much more, or less, coming close and walking around it add to its nerves
  //   RING         how fast the focus ring breathes
  //   LENS_MM      the lens, from wide to close, and F its opening: the camera's part of the photo (core/photo/exposure.js)
  APPROACH: {
    wary: { CLOSE: 1.5, MOVE: 1.3, RING: 1, LENS_MM: [300, 600], F: 5.6 },
    quick: { CLOSE: 1, MOVE: 1, RING: 1.2, LENS_MM: [200, 400], F: 4 },
    tiny: { CLOSE: 0.4, MOVE: 1, RING: 1, LENS_MM: [60, 100], F: 8 },
    night: { CLOSE: 1, MOVE: 1.5, RING: 0.9, LENS_MM: [85, 200], F: 2 },
    calm: { CLOSE: 0.7, MOVE: 0.7, RING: 1, LENS_MM: [50, 135], F: 2.8 },
    scenic: { CLOSE: 1, MOVE: 1, RING: 1, LENS_MM: [24, 50], F: 8 },
  },
  // How long the shutter is open (core/photo/exposure.js): the light there is (in EV), minus what the weather takes away.
  EXPOSURE: {
    EV: { day: 15, twilight: 7, night: 3 },
    LESS_IN: { cloudy: 2, fog: 3, rain: 3, storm: 4, snow: 2 },
    STOPS: [8000, 4000, 2000, 1000, 500, 250, 125, 60, 30, 15, 8, 4, 2, 1], // 1/8000 s … 1 s: what a camera can be set to
  },
  // Plants, trees and fungi are studied, not stalked (owner, Dec 2026): a calm mode with focus
  // brackets that pull in and out slowly. Any tap is at least a Clear shot (no blur), nothing
  // startles, no nervousness, no moments. Timing still decides the tier, and the
  // light still counts (walk around it).
  PLANT: {
    // Which groups: GROUPS[g].still.
    FOCUS_PULL_S: 4, // one full pull in and out
    WINDOW: 0.2, // focus window (wider than for animals)
    BONUSES: ['light'],
    TIP: 'Plants hold still: tap anywhere when the corners are on the gold.',
  },
};

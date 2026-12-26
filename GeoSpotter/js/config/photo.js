// The photo game.

// Full screen with the real 3D animal (ui/photo/ + render/photo/; rules in core/photo/photo.js; flow in app/photo/photo.js). Easy to start: a ring
// closes in, tap when it lands on the line. How close decides the shot (TIERS), and the colour of the ring says how likely it is that the
// photo comes out sharp (CHANCE). Hard to master: draw a circle round it instead (CIRCLE). Depth to discover: everything that makes the ring greener, and the bonuses.
// `hue`: the crayon of its word (data/screens/theme.js); none: white. `sure`: a sharp photo is this many times surer.
export const SNAP = {
  TIERS: {
    clear: { label: 'Good shot', xp: 5, pollen: 1, sure: 1 },
    sharp: { label: 'Great shot', xp: 20, pollen: 1.3, sure: 1.5, hue: 'leaf' },
    perfect: { label: 'Perfect shot', xp: 50, pollen: 1.7, sure: 2.2, hue: 'gold' },
  },
  // Does it hold still while the shutter is open? If not the photo is blurred ("It moved!"): the film is used, and you try again. It starts with how rare
  // it is and how shy (SHYNESS); all the rest makes it so many times surer: chance = 1 − (1 − start) ^ (all of them multiplied), so they always help
  // and it's never quite certain. Plants always hold still.
  CHANCE: {
    START: { 1: 0.75, 2: 0.45, 3: 0.3, 4: 0.18 }, // of a bold one, by rarity…
    SHY: 0.28, // …divided by 1 + this for every step it's shyer
    MOOD: [1.3, 0.5], // its heart: as calm as can be … as nervous as can be
    DARK: { day: 1, twilight: 0.85, night: 0.65 }, // less light, so a longer shutter; fast film minds it less (ITEMS[id].film.dark)
    LIGHT: 1.15, // the sun is behind you
    MOMENT: 1.3, // it strikes a pose
    SCENT: 1.5, // you smell of the place
    // What the ring shows of it (without how well you time it): the crayon at each of these chances, mixed in between.
    HUES: [[0.12, 'auburn'], [0.35, 'amber'], [0.57, 'gold'], [0.74, 'moss'], [0.9, 'leaf']],
    // The photo develops in so many steps before you know, or in one when it was as good as certain.
    STEPS: 3,
    CERTAIN: 0.9,
  },
  POLLEN: { 1: 25, 2: 50, 3: 100, 4: 200 }, // base pollen per photo, by rarity
  // Bonuses stack on top of the shot tier. `tip` is shown the first times (progressive hints). At ease is worth the most: a good
  // photo is one the animal didn't mind.
  BONUSES: {
    ease: { label: 'At ease', icon: 'ui:heart', xp: 30, pollen: 0.4, tip: 'Keep its heart green the whole time.' },
    moment: { label: 'Moment', icon: 'ui:sparkles', xp: 25, pollen: 0.3, tip: 'Sparkles: it strikes a pose. Snap now for a Moment.' },
    closeup: { label: 'Close-up', icon: 'ui:zoom-in', xp: 15, pollen: 0.2, tip: 'Pinch or drag up to come closer. Not every animal likes that.' },
    light: { label: 'Good light', icon: 'ui:sun', xp: 15, pollen: 0.2, tip: 'Drag sideways to walk around it, slowly, until the sun is behind you.' },
    hand: { label: 'Circle', icon: 'ui:circle', xp: 20, pollen: 0.3, tip: 'Draw a circle round it with your finger. The rounder, the surer.' }, // (its name is from build 26: turning the lens by hand)
    beat: { label: 'On the beat', icon: 'ui:beat', xp: 15, pollen: 0.2, tip: 'Close your circle just as the ring lands on the line.' },
  },
  // Hints (core/photo/hints.js): when to tap for your first photos, what's different about a plant, what a red ring means (a chance below RED), and how
  // each kind likes to be photographed; then a bonus at a time, each from so many photos on; and after LAST the game leaves you alone. Only what
  // you never did is still told then: drawing a circle (from CIRCLE photos on, once each time you play; and when to close it, after the first BEAT of them), and
  // using a scent (one time in EVERY).
  HINTS: { RINGS: 2, PLANT: 4, APPROACH: 6, LAST: 12, FROM: { moment: 1, ease: 2, closeup: 2, light: 3 }, RED: 0.45, CIRCLE: 3, BEAT: 2, EVERY: 3 },
  // The focus ring closes in on the line around the animal, at one pace all the way (owner, build 26: slowing down there "might be throwing off my capture"),
  // and then again: a beat you can feel. It's the animal's heartbeat: faster for a rarer one, and as it gets nervous. Never within a beat.
  RING: {
    FROM: 1.6, // where it comes from…
    TO: 0.6, // …and where it's gone (× the size of the line)
    BEAT_S: { 1: 1.5, 2: 1.35, 3: 1.2, 4: 1.1 }, // one time closing in, of a calm one…
    HURRY: 0.3, // …and this much of it less when it's as nervous as can be
    WINDOW: { 1: 0.15, 2: 0.14, 3: 0.13, 4: 0.12 }, // in focus while |ring − line| < this: the band around the line, drawn to scale
    PARTS: { perfect: 0.12, sharp: 0.5 }, // of it, from the middle: this much is Perfect, this much Great, the rest Good
    GRACE_S: 0.04, // a tap counts the best ring of the last 40 ms you saw (screen and finger lag)
    MISS_COOLDOWN_MS: 380, // after a miss, taps wait this long (a double tap never burns two films)
  },
  // Drawing a circle round it (owner, build 27: the app "should grade the circle based on how good it is compared to a perfect circle"). The photo is taken as
  // it closes. A tap is as good as its timing; a circle as good as it's round, whenever you close it, and never a miss. A really bad one is worse than any tap that
  // lands, an okay one still better than a Great shot, and closing it as the ring lands makes it surer still.
  CIRCLE: {
    FROM: { hand: 0.7, sharp: 0.8, perfect: 0.92 }, // its grade, 0…1: from here on it's a bonus (BONUSES.hand), a Great shot, a Perfect one
    SURE: [[0.5, 0.5], [0.7, 1.2], [0.8, 1.7], [0.9, 2.4], [1, 3.4]], // so many times surer at this grade, and in between (a tap: TIERS[tier].sure)…
    BEAT: 1.35, // …times this when it closes on the beat: where a tap would be Great
    HUES: [[0.5, 'auburn'], [0.65, 'amber'], [0.78, 'gold'], [0.87, 'moss'], [0.94, 'leaf']], // the colour of the line you draw: how round it is so far
    // How it's read (core/photo/circle.js). Lengths are parts of the narrow side of the screen.
    SLOPE: 4, // the grade is 1 − this × how far off a perfect circle it is on average, in parts of its radius: an oval of 9 by 10 has 85 %, a square 58 %
    STEP: 0.012, // it's looked at in steps of this…
    TELL: 0.16, // …and after this much of it you can tell a circle from a drag…
    SETTLED: 0.4, // …and this far round it's surely one
    SMALLEST: 0.09, // its radius: smaller is a scribble…
    WIDEST: 0.48, // …and wider the way a thumb bends as it drags
    ROUGH: [0.05, 0.3], // it may be this far off to count as one: at the start … all the way round
    LONGEST: 4, // longer is no circle any more
    ENOUGH: 0.83, // so far round when the finger lifts, and it counts (what's missing lowers the grade)
  },
  // A scent (ITEMS.scent) hides your own smell for the rest of this meeting: its heart goes down to CALM, and rises only so many times as fast (NERVES);
  // and soon it looks up. What it smells of there: WORDS.photo.smells.
  SCENT: { CALM: 0.05, NERVES: 0.5, POSES_IN_S: 1.4 },
  MOMENT_FIRST_S: 2.5, // a "moment" (sparkles: it does what it does, data/models/quirks.js, and doesn't turn away): the first comes soon…
  MOMENT_EVERY_S: [4, 9], // …the next ones every 4–9 s…
  MOMENT_S: 1.6, // …and it lasts this long: the ring always lands once in it…
  MOMENT_GRACE_S: 0.12, // …plus this for a tap that comes just too late
  START_ZOOM: 0.35, // lens zoom 0 (wide) … 1 (close) when the screen opens
  CLOSEUP_ZOOM: 0.7, // from here on it's a close-up
  LIGHT_ANGLE: 60, // good light: the sun within this many degrees of straight behind you…
  LIGHT_MIN_ALT: -4, // …and at least this high (degrees; just below the horizon still lights the sky)
  SUN_ALTITUDE: { day: 40, twilight: 3, night: -20 }, // where only the time of day is known: a portrait, the debug panel (degrees)
  // Nervousness 0…1: rises while you're close, while you walk around it fast (orbit speed: `moving`
  // 0…1) and with every shot that failed; it settles only while you're neither close nor moving. It makes the ring redder
  // (CHANCE.MOOD) and faster (RING.HURRY).
  NERVOUS: {
    START: 0.15,
    CLOSE_FROM: 0.45, // zoom from which you're close…
    CLOSE_RATE: 0.16, // …and what that adds per second at full zoom
    MOVE_RATE: 0.3, // added per second at full orbit speed…
    MOVE_FULL_DEG_S: 120, // …which is this many degrees per second…
    MOVE_SMOOTH: 6, // …measured from the drag, smoothed this fast (per second)
    MISS: 0.15, // you missed the ring
    MOVED: 0.08, // it moved: it heard the shutter
    SETTLE_RATE: 0.1, // taken off per second while you hold back
    EDGY: 0.6, // from here on the screen warns you ("!")
    METER: [0.35, 0.8], // its heart is green up to here (at ease: BONUSES.ease wants it to stay so), then yellow, then red
    NO_MOMENT: 0.75, // from here on it strikes no poses
  },
  // How each species wants to be photographed (its `approach` in the catalogue; the words are in data/wildlife/types.js).
  //   CLOSE, MOVE  how much more, or less, coming close and walking around it add to its nerves
  //   RING         how fast its heart beats, and so the focus ring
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
  // brackets that pull in and out slowly. Any tap is at least a Good shot and always sharp: no nervousness, no moments. Timing still decides the tier,
  // and the light and a circle still count.
  PLANT: {
    // Which groups: GROUPS[g].still.
    FOCUS_PULL_S: 4, // one full pull in and out…
    SWING: 0.55, // …this far (× the size of the line)
    WINDOW: 0.2, // focus window (wider than for animals)
    BONUSES: ['light', 'hand', 'beat'],
    SCENT: { clear: 1, sharp: 1, perfect: 2 }, // how much of its smell it leaves on you
    TIP: 'Plants hold still: tap anywhere when the corners are on the line.',
  },
};

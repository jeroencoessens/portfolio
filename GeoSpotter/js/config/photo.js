// The photo game: a tap as the ring lands, or a circle you draw, makes a shot (TIERS); CHANCE decides whether it comes out sharp.

// "Surer" everywhere here: a sharp photo is so many times surer. All of them are multiplied: chance = 1 − (1 − START) ^ (their product).
export const SNAP = {
  // hue: the crayon of its word (data/screens/theme.js); none: white. sure: how much surer.
  TIERS: {
    clear: { label: 'Good shot', xp: 5, pollen: 1, sure: 1 },
    sharp: { label: 'Great shot', xp: 20, pollen: 1.3, sure: 1.5, hue: 'leaf' },
    perfect: { label: 'Perfect shot', xp: 50, pollen: 1.7, sure: 2.2, hue: 'gold' },
  },
  // Does it hold still while the shutter is open? If not the photo is blurred and the film is used. Plants always do.
  CHANCE: {
    START: { 1: 0.75, 2: 0.45, 3: 0.3, 4: 0.18 }, // of a bold one, by rarity…
    SHY: 0.28, // …divided by 1 + this for every step it's shyer
    MOOD: [1.3, 0.5], // its heart: as calm as can be … as nervous as can be
    DARK: { day: 1, twilight: 0.85, night: 0.65 }, // less light, so a longer shutter; fast film minds it less (ITEMS[id].film.dark)
    LIGHT: 1.15, // the sun is behind you
    MOMENT: 1.3, // it strikes a pose
    SCENT: 1.5, // you smell of the place
    AGAIN: 1.5, // for every film that came to nothing since your last sharp photo of its species
    // The ring's colour (it leaves out how well you time it): the crayon at each of these chances, mixed in between.
    HUES: [[0.12, 'auburn'], [0.35, 'amber'], [0.57, 'gold'], [0.74, 'moss'], [0.9, 'leaf']],
    STEPS: 3, // the photo develops in so many steps before you know…
    CERTAIN: 0.9, // …or in one, from this chance on
  },
  POLLEN: { 1: 25, 2: 50, 3: 100, 4: 200 }, // base pollen per photo, by rarity
  // On top of the tier. At ease is worth the most: a good photo is one the animal didn't mind.
  BONUSES: {
    ease: { label: 'At ease', icon: 'ui:heart', xp: 30, pollen: 0.4, tip: 'Keep its heart green the whole time.' },
    moment: { label: 'Moment', icon: 'ui:sparkles', xp: 25, pollen: 0.3, tip: 'Sparkles: it strikes a pose. Snap now for a Moment.' },
    closeup: { label: 'Close-up', icon: 'ui:zoom-in', xp: 15, pollen: 0.2, tip: 'Turn the right wheel until its lamp lights up. Not every animal likes you that close.' },
    light: { label: 'Good light', icon: 'ui:sun', xp: 15, pollen: 0.2, tip: 'Turn the left wheel until its lamp lights up: then the sun is behind you.' },
    hand: { label: 'Circle', icon: 'ui:circle', xp: 20, pollen: 0.3, tip: 'Draw a circle round it with your finger. The rounder, the surer.' },
    beat: { label: 'On the beat', icon: 'ui:beat', xp: 15, pollen: 0.2, tip: 'Close your circle just as the ring lands on the line.' },
  },
  // What the screen explains, by how many photos you took (core/photo/hints.js).
  HINTS: {
    RINGS: 2, // when to tap: for your first photos
    PLANT: 4, // what's different about a plant: up to here
    APPROACH: 6, // how this kind likes to be photographed: up to here, and later when it's new to you
    LAST: 12, // no more hints after this, but for what you never did (CIRCLE, EVERY)
    FROM: { moment: 1, ease: 2, closeup: 2, light: 3 }, // a bonus: from here on
    RED: 0.45, // what a red ring means: when the chance is below this
    CIRCLE: 3, // drawing a circle: from here on, once each time you play
    BEAT: 2, // when to close it: after so many circles
    EVERY: 3, // using a scent: one time in so many
    SHY: 3, // how shy it is (1–5) is said from here on
    UNEASY: 0.8, // about its heart: at this share of what keeps it green (NERVOUS.METER)
    HALFWAY: 0.4, // a line that came this far round was going to be a circle, and gets a tip about that
  },
  // The focus ring closes in on the line around the animal at one steady pace, and then again: its heartbeat. The pace never changes within a beat.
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
  // Drawing a circle round it takes the photo as it closes: as good as it's round, never a miss. A bad one is worse than any tap that lands, an okay one
  // better than a Great shot, whenever you close it.
  CIRCLE: {
    FROM: { hand: 0.7, sharp: 0.8, perfect: 0.92 }, // its grade, 0…1: from here on it's a bonus (BONUSES.hand), a Great shot, a Perfect one
    SURE: [[0.5, 0.5], [0.7, 1.2], [0.8, 1.7], [0.9, 2.4], [1, 3.4]], // so many times surer at this grade, and in between (a tap: TIERS[tier].sure)…
    BEAT: 1.35, // …times this when it closes on the beat: where a tap would be Great
    HUES: [[0.5, 'auburn'], [0.65, 'amber'], [0.78, 'gold'], [0.87, 'moss'], [0.94, 'leaf']], // the colour of the line you draw: how round it is so far
    // How it's read (core/photo/circle.js). Lengths are parts of the narrow side of the screen.
    SLOPE: 4, // the grade is 1 − this × how far off a perfect circle it is on average, in parts of its radius: an oval of 9 by 10 has 85 %, a square 58 %
    STEP: 0.012, // it's looked at in steps of this
    SMALLEST: 0.09, // its radius: smaller is a scribble
    LONGEST: 4, // longer is no circle any more
    ENOUGH: 0.83, // so far round when the finger lifts, and it counts (what's missing lowers the grade)
  },
  // A scent works for the rest of this meeting: its nerves go down to CALM and rise only NERVES times as fast, and it looks up within POSES_IN_S.
  SCENT: { CALM: 0.05, NERVES: 0.5, POSES_IN_S: 1.4 },
  MOMENT_FIRST_S: 2.5, // a "moment" (it strikes a pose: data/models/quirks.js): the first comes soon…
  MOMENT_EVERY_S: [4, 9], // …the next ones every 4–9 s…
  MOMENT_S: 1.6, // …and it lasts this long: the ring always lands once in it…
  MOMENT_GRACE_S: 0.12, // …plus this for a tap that comes just too late
  START_ZOOM: 0.35, // lens zoom 0 (wide) … 1 (close) when the screen opens
  CLOSEUP_ZOOM: 0.7, // from here on it's a close-up
  LIGHT_ANGLE: 60, // good light: the sun within this many degrees of straight behind you…
  LIGHT_MIN_ALT: -4, // …and at least this high (degrees; just below the horizon still lights the sky)
  SUN_ALTITUDE: { day: 40, twilight: 3, night: -20 }, // where only the time of day is known: a portrait, the debug panel (degrees)
  // How nervous it is, 0…1. It settles less the closer you are and the faster you move. It makes the ring redder (CHANCE.MOOD) and faster (RING.HURRY).
  NERVOUS: {
    START: 0.15,
    CLOSE_FROM: 0.45, // zoom from which you're close…
    CLOSE_RATE: 0.16, // …and what that adds per second at full zoom
    MOVE_RATE: 0.3, // added per second at full orbit speed…
    MOVE_FULL_DEG_S: 120, // …which is this many degrees per second…
    MOVE_SMOOTH: 6, // …as you turn the wheel, smoothed this fast (per second)
    MISS: 0.15, // you missed the ring
    MOVED: 0.08, // it moved: it heard the shutter
    SETTLE_RATE: 0.1, // taken off per second while you hold back
    EDGY: 0.6, // from here on the screen warns you ("!")
    METER: [0.35, 0.8], // its heart is green up to here (at ease), then yellow, then red
    NO_MOMENT: 0.75, // from here on it strikes no poses
  },
  // How each species wants to be photographed (its `approach` in the catalogue; words: data/wildlife/types.js).
  //   CLOSE, MOVE  coming close and walking around it add so many times as much to its nerves
  //   RING         how fast its heart beats, and so the focus ring
  //   LENS_MM, F   the lens, from wide to close, and its opening (core/photo/exposure.js)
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
  // Plants, trees and fungi (GROUPS[g].still): brackets that pull in and out slowly. Any tap is at least a Good shot, always sharp; no nerves, no moments.
  PLANT: {
    FOCUS_PULL_S: 4, // one full pull in and out…
    SWING: 0.55, // …this far (× the size of the line)
    WINDOW: 0.2, // focus window (wider than for animals)
    BONUSES: ['light', 'hand', 'beat'],
    POLLEN: 2.5, // so many times as much as an animal's: plants pay for your film
    SCENT: { clear: 0, sharp: 1, perfect: 2 }, // how much of its smell it leaves on you
    TIP: 'Plants hold still: tap anywhere when the corners are on the line.',
  },
};

// The one style of both apps: TOYS OF PAINTED WOOD. What you press is one: thick, round, and it goes down when you press it. What you can't
// press lies flat. The colours are those of a walk: leaf, moss, gold, amber, auburn, bark, a lake; calm, on cream paper, so your film and the
// animals are the brightest things there are. The rules: docs/UI.md. To see all of it and try other values: tools/style.html.
//
// Another colour, corner, size or typeface: change it here and nowhere else. The web's css/theme.css is written from this
// (tools/check.py --save), and so is the app's UI/Theme.uss (its Tools/sync-web.sh). What a button or a card is made of is in
// css/pieces.css, also for both. Only constants, and the colours mixed from them.

import { boxOf, mixed } from './crayons.js';

// ---------- colours: a box of crayons ----------

/** Each crayon as it is at its brightest: [how light, how much colour, its place on the circle] (crayons.js). The dark ones have paper-coloured
 *  words on them, the light ones ink: which, follows. */
export const HUES = {
  gold: [0.81, 0.135, 84],
  amber: [0.71, 0.115, 62],
  auburn: [0.46, 0.115, 33],
  blossom: [0.77, 0.075, 20],
  bramble: [0.5, 0.095, 356],
  heather: [0.54, 0.075, 308],
  river: [0.52, 0.07, 240],
  lake: [0.52, 0.06, 195],
  leaf: [0.54, 0.11, 133],
  moss: [0.74, 0.1, 112],
};

/** …and the tones each of them comes in: so much darker, or as light as this with no more colour than `most`, or only this much of it in linen. */
export const TONES = {
  bright: {}, // a band, what's chosen, the pebble under a pictogram
  edge: { darker: 0.11 }, // the side of something bright
  deep: { light: 0.42, most: 0.11 }, // words and pictograms of this colour, on paper
  tint: { in: 0.32 }, // the side of something white; what's still empty
  wash: { in: 0.07 }, // a page
};

/** What's under the colours: the words, a card, and the linen every page is made of. */
export const GROUND = { ink: mixed([0.31, 0.03, 135]), paper: mixed([0.99, 0.012, 90]), linen: [0.965, 0.018, 88] };

/** crayon → its tones: '#rrggbb' each, and `on`: the colour of the words on its bright one. On a screen the class `hue-…` gives them to whatever is
 *  in it, as --bright, --edge… */
export const CRAYONS = boxOf(HUES, TONES, GROUND);

/** Whose crayon is which. A page has one of its own, so you know where you are before you've read a word. */
export const HUE_OF = {
  game: 'leaf', // what isn't on a page: the map, the first screen
  page: { me: 'heather', buddy: 'bramble', walks: 'river', collection: 'leaf', items: 'amber', care: 'auburn', stamps: 'lake' },
  role: { blossom: 'bramble', feeder: 'leaf', pollinator: 'gold', sower: 'amber', nibbler: 'moss', catcher: 'lake', hunter: 'auburn', recycler: 'heather', builder: 'river', free: 'blossom' },
  biome: { forest: 'leaf', park: 'moss', meadow: 'bramble', wetland: 'lake', water: 'river', beach: 'gold', farmland: 'amber', mountain: 'heather', urban: 'blossom' },
  // Places are close to their colour on the map (CONFIG.POI_KINDS): red where animals are held, orange for what's only a symbol.
  kind: {
    captivity: 'auburn', exploitation: 'auburn', farm: 'auburn',
    snare: 'amber', birdtrap: 'amber', ghostnet: 'amber', shed: 'amber', truck: 'amber', pettrade: 'amber', fastfood: 'amber', fishcounter: 'amber', fur: 'amber', lab: 'amber',
    sanctuary: 'blossom', vegan: 'moss', forest: 'leaf', green: 'leaf', water: 'river', wild: 'gold', fountain: 'lake',
  },
  film: { film: 'amber', film800: 'river', film3200: 'heather' }, // the label of a canister: for the day, for shade, for the night
  season: { spring: 'moss', summer: 'gold', autumn: 'amber', winter: 'river', tropical: 'leaf' },
  daylight: { day: 'gold', twilight: 'blossom', night: 'heather' },
  weather: { clear: 'gold', cloudy: 'river', fog: 'heather', rain: 'river', snow: 'lake', storm: 'heather' },
};

/** What has one meaning, everywhere. */
export const COLORS = {
  ink: GROUND.ink, // words, pictograms, what lies over the map or a photo
  veil: `${GROUND.ink}80`, // over whatever is under a card
  paper: GROUND.paper, // a card, a button, words on something dark
  quiet: mixed([0.5, 0.025, 130]), // words that come second
  faint: mixed([0.83, 0.02, 120]), // …on ink
  go: CRAYONS.gold.bright, // you can do this now: one button on a screen, a thing in reach (CONFIG.COLORS.POI_NEAR)
  goEdge: CRAYONS.gold.edge,
  help: CRAYONS.auburn.bright, // something ran out, or went wrong
};

/** Film: its black edge, the letters the camera prints on it, and a frame that isn't developed yet with what's drawn on it. The rest of a
 *  frame is in film.js. */
export const FILM = { base: '#1d1b19', print: '#f3a63b', blank: '#5a3c28', shape: '#c79a68', hint: '#d9ac79' };

/** The light in the room where you open a lost roll, from the middle out: a darkroom's red lamp, and then the light table. In between it
 *  takes the colours of the frame you look at. */
export const ROOMS = {
  dark: ['#4a100c', '#210908', '#0b0706'],
  table: ['#ffffff', '#ffffff', '#efede8'],
};

/** Who's on the strip of film of the first screen, each on the colour of its picture. */
export const FIRST_FILM = [
  { icon: 'art:frog', color: '#4a8a3c' },
  { icon: 'art:owl', color: '#35466b' },
  { icon: 'art:fox', color: '#d0692a' },
  { icon: 'art:butterfly', color: '#2f7fae' },
  { icon: 'art:stag', color: '#7a5a34' },
];

// ---------- letters ----------

/** The typeface of everything but film: round and thick, with strokes that end like those of the pictograms. On the web it comes in parts, a
 *  file for each weight, and a browser only asks for the ones it needs: name of a part → the characters in it. */
export const FONT = {
  family: 'M PLUS Rounded 1c',
  file: 'https://cdn.jsdelivr.net/npm/@fontsource/m-plus-rounded-1c@6.0.0/files/m-plus-rounded-1c-{0}-{1}-normal.woff2', // part, weight
  parts: {
    latin: 'U+20-7E, U+A0-FF, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+2002, U+2009, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215',
    'latin-ext': 'U+100-130, U+132-151, U+154-2BA, U+2BD-2C5, U+2C7-2CC, U+2CE-2D7, U+2DD-2FF, U+1E00-1E9F, U+1EF2-1EFF',
  },
};

/** Two weights: to read, and to see from afar. */
export const WEIGHTS = { text: 500, bold: 900 };

/** The sizes of type, in px at the usual setting of a phone. Nothing is smaller: what doesn't fit like this doesn't belong on the screen. */
export const TYPE = {
  small: 14, // a second line, a label
  text: 17, // to read
  title: 22, // of a card, on a big button
  big: 32, // of a page
  huge: 56, // one number, the name of the game
};

// ---------- shapes, in px ----------

export const SHAPES = {
  card: 26, // the corners of a card
  tile: 22, // …of one you can press
  picture: 16, // …of a picture on it
  pill: 40, // …of what's round at both ends: more than half as high as the highest one
  base: 6, // how thick a button is: what you see of its side
  stroke: 2, // an outline
  button: 58, // how high a button is
};

const PETALS = 11;
const around = (r, petal) => [Math.sin, Math.cos].map((f, i) => (12 + (i ? -r : r) * f((petal / PETALS) * 2 * Math.PI)).toFixed(2)).join(' ');
/** The sticker on what's new to you: a golden flower with a word on it. Its outline, on a grid of 24. */
export const STICKER = `M${around(9.9, 0)} ${Array.from({ length: PETALS }, (_, i) => `Q${around(13.6, i + 0.5)} ${around(9.9, i + 1)}`).join(' ')} Z`;

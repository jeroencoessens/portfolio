// The one style of both apps: TOYS. The world of the game is made of small bright toys, so what you press is one too: thick, round, and
// it goes down when you press it. What you can't press lies flat. The rules: docs/UI.md. To see all of it and try other values:
// tools/style.html.
//
// Another colour, corner, size or typeface: change it here and nowhere else. The web's css/theme.css is written from this
// (tools/check.py --save), and so is the app's UI/Theme.uss (its Tools/sync-web.sh). What a button or a card is made of is in
// css/pieces.css, also for both. Only constants, and the colours mixed from them.

import { boxOf, mixed } from './crayons.js';

// ---------- colours: a box of crayons ----------

/** Each crayon: where it is on the colour circle (degrees), and how light it is where it's brightest (0…1). */
export const HUES = {
  sun: [90, 0.88],
  tangerine: [62, 0.8],
  coral: [28, 0.75],
  rose: [8, 0.76],
  berry: [345, 0.78],
  grape: [298, 0.76],
  sky: [243, 0.79],
  lagoon: [192, 0.83],
  leaf: [150, 0.82],
  lime: [126, 0.86],
};

/** …and the tones each of them comes in: `darker` than its brightest or as `light` as this, with as much `colour` (or as much as a screen can
 *  show), and turned to violet by so many degrees of `shade`. */
export const TONES = {
  bright: { darker: 0, colour: 0.18 }, // a band, what's chosen, the pebble under a pictogram. Ink reads on it
  edge: { darker: 0.14, colour: 0.18, shade: 12 }, // the side of something bright
  deep: { light: 0.5, colour: 0.15 }, // words and pictograms of this colour, on white
  tint: { light: 0.9, colour: 0.08 }, // the side of something white; what's still empty
  wash: { light: 0.96, colour: 0.035 }, // a page
};

/** crayon → its tones: '#rrggbb' each. On a screen the class `hue-…` gives them to whatever is in it, as --bright, --edge… */
export const CRAYONS = boxOf(HUES, TONES);

/** Whose crayon is which. A page has one of its own, so you know where you are before you've read a word. */
export const HUE_OF = {
  game: 'leaf', // what isn't on a page: the map, the first screen
  page: { me: 'grape', buddy: 'berry', walks: 'sky', collection: 'leaf', items: 'tangerine', care: 'coral', stamps: 'lagoon' },
  role: { blossom: 'berry', feeder: 'leaf', pollinator: 'sun', sower: 'tangerine', nibbler: 'lime', catcher: 'lagoon', hunter: 'coral', recycler: 'grape', builder: 'sky', free: 'rose' },
  biome: { forest: 'leaf', park: 'lime', meadow: 'berry', wetland: 'lagoon', water: 'sky', beach: 'sun', farmland: 'tangerine', mountain: 'grape', urban: 'rose' },
  // Places are close to their colour on the map (CONFIG.POI_KINDS): red where animals are held, orange for what's only a symbol.
  kind: {
    captivity: 'coral', exploitation: 'coral', farm: 'coral',
    snare: 'tangerine', birdtrap: 'tangerine', ghostnet: 'tangerine', shed: 'tangerine', truck: 'tangerine', pettrade: 'tangerine', fastfood: 'tangerine', fishcounter: 'tangerine', fur: 'tangerine', lab: 'tangerine',
    sanctuary: 'rose', vegan: 'lime', forest: 'leaf', green: 'leaf', water: 'sky', wild: 'sun', fountain: 'lagoon',
  },
  season: { spring: 'lime', summer: 'sun', autumn: 'tangerine', winter: 'sky' },
  daylight: { day: 'sun', twilight: 'rose', night: 'grape' },
  weather: { clear: 'sun', cloudy: 'sky', fog: 'grape', rain: 'sky', snow: 'lagoon', storm: 'grape' },
};

const INK = mixed(0.3, 0.06, 200);

/** What has one meaning, everywhere. */
export const COLORS = {
  ink: INK, // words, pictograms, what lies over the map or a photo
  veil: `${INK}80`, // over whatever is under a card
  paper: '#ffffff', // a card, a button
  quiet: mixed(0.5, 0.04, 200), // words that come second
  faint: mixed(0.8, 0.03, 200), // …on ink
  go: CRAYONS.sun.bright, // you can do this now: one button on a screen, a thing in reach (CONFIG.COLORS.POI_NEAR)
  goEdge: CRAYONS.sun.edge,
  help: CRAYONS.coral.deep, // something ran out, or went wrong
};

/** Film: its black edge, the letters the camera prints on it, a frame that isn't developed yet with what's drawn on it, and the red pencil
 *  round your pick. The rest of a frame is in film.js. */
export const FILM = { base: '#1d1b19', print: '#f3a63b', blank: '#5a3c28', shape: '#c79a68', hint: '#d9ac79', pencil: '#ff4f3f' };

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

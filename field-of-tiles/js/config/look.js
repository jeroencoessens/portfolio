/**
 * Colours and light: a calm, light country, in which only what matters is bright.
 * What you have to tell apart differs in how light it is, not only in its hue, so it also works at night on a dimmed
 * screen and for whoever sees red and green alike.
 */
export const TILES = {
  farm: '#ee2d35', // farm in reach
  farmOutside: '#b84f42',
  hub: '#d4222c', // one you can change: almost as bright
  hubLocked: '#3a0e14', // it still needs an Advisor
  hubOutside: '#4c2625',
  ready: '#be7ad6',
  partner: '#6fdd28',
  overviewFarm: '#ff2d35', // every farm on the globe
  overviewFreed: '#8dff5a',
  crops: '#b7a25a',
  grown: '#6f9f45',
};

/** The picture of the Earth was taken from space, so its land is dark. This makes it ground to walk on. */
export const LAND = {
  lift: 0.42, // how much lighter black land gets, 0 to 1. Sand and snow stay as they are
  /** How much the colour of a farm takes over from the land around it, 0 to 1: its hue, and how light it is. */
  farm: { outside: { tint: 0.1, light: 1 }, inReach: { tint: 0, light: 0.5 } },
  /** What farms do to the land around them: its colour, how much of it, and how much darker the land gets. */
  dirt: { color: '#8a5f33', tint: 0.5, dark: 0.1, full: 5, hub: 2 }, // full = farms next to a tile that spoil it all
};

/**
 * What the land looks like in every climate, how much it leans towards that (0 to 1), and how it is where somebody
 * cares for it: in your reach, and around land you freed.
 */
export const CLIMATES = {
  ice: { land: '#f1f6fa', lean: 0.85, fresh: '#ffffff' },
  tundra: { land: '#b8ae88', lean: 0.7, fresh: '#bdc583' },
  taiga: { land: '#7a9b69', lean: 0.65, fresh: '#84b65e' },
  meadow: { land: '#93b35c', lean: 0.3, fresh: '#8fc84a' },
  jungle: { land: '#5f983f', lean: 0.7, fresh: '#62ae38' },
  savanna: { land: '#c9b35d', lean: 0.55, fresh: '#b7c453' },
  steppe: { land: '#cdb878', lean: 0.4, fresh: '#b9c76a' },
  desert: { land: '#e6c68c', lean: 0.25, fresh: '#d5cd78' },
};

export const SEA = {
  shallow: '#6fc3c4',
  foam: '#f2fbf4',
  sand: '#ead7a0',
  deep: '#2a6c9e',
};

/** Signs on the ground. */
export const SIGNS = {
  goal: '#ffd83d', // where you can go: the arrow, the golden tile, the edge of your reach
  rim: '#2b2413', // around the arrow, so it shows on every ground
  here: '#ffffff', // the tile you are on
};

export const LIFE = {
  butterflies: ['#ffd23a', '#ff9a5c', '#fff6dc', '#9fd8ff', '#ff9db0'],
  bird: '#fbf8ec',
  firefly: '#dcff62',
};

/** A day where you are: dawn, day, dusk and night, with how many minutes each takes and its light for photos. */
export const DAY = [
  { from: 5, minutes: 1, light: 'golden' },
  { from: 7.5, minutes: 4.5, light: 'day' },
  { from: 16.5, minutes: 1.5, light: 'golden' },
  { from: 19.5, minutes: 3, light: 'night' },
];
/** The hour at which every visit begins. */
export const MORNING = 8.5;
/** The hour of who chose in the settings that time stands still. */
export const ALWAYS = { day: 11, evening: 17.8, night: 22.5 };

export const NOON = {
  sun: '#fffcf0', sunPower: 0.92, shade: '#8e8277', shadePower: 0.86, shadow: 0.4,
  horizon: '#a9c6e4', top: '#4f7fb8', haze: '#8fb0d6', mist: 0.0085, veil: 0, lamps: 0,
};
const NIGHT = {
  sun: '#a9c0ff', sunPower: 0.5, shade: '#5163ab', shadePower: 0.78, shadow: 0.34,
  horizon: '#2f4483', top: '#0e1840', haze: '#2c3f7c', mist: 0.009, veil: 0, lamps: 1,
};
/**
 * The light through the day. Between two hours it changes gradually.
 * sun      its colour and power, at night those of the moon
 * shade    the same for the light that comes from everywhere
 * shadow   how dark shadows are: 0 = none, 1 = black. None while the moon takes over from the sun, or gives back
 * horizon, top, haze    the sky, and the air in between: `mist` hides what is far away, `veil` (0 to 1) is everywhere
 * lamps    how many lights are on, 0 to 1
 */
export const HOURS = [
  { hour: 3.8, ...NIGHT },
  {
    hour: 5, sun: '#d9a8cc', sunPower: 0.16, shade: '#8f86cc', shadePower: 1.06, shadow: 0,
    horizon: '#d198b6', top: '#44549a', haze: '#9c8cc4', mist: 0.0125, veil: 0.06, lamps: 1,
  },
  {
    hour: 6.2, sun: '#ffcba6', sunPower: 1.34, shade: '#ab9cc0', shadePower: 0.96, shadow: 0.32,
    horizon: '#ffd3b4', top: '#8ba3d6', haze: '#f6c8bc', mist: 0.0165, veil: 0.12, lamps: 0.35,
  },
  {
    hour: 7.6, sun: '#ffeccb', sunPower: 1.05, shade: '#948a88', shadePower: 0.89, shadow: 0.38,
    horizon: '#d3dbe2', top: '#648fc4', haze: '#c4cddb', mist: 0.0115, veil: 0.03, lamps: 0,
  },
  { hour: 10, ...NOON },
  { hour: 14.5, ...NOON },
  {
    hour: 16.8, sun: '#ffdfa2', sunPower: 1.22, shade: '#a08c84', shadePower: 0.9, shadow: 0.42,
    horizon: '#fae0b2', top: '#7a9ac6', haze: '#f2d8b0', mist: 0.0115, veil: 0.04, lamps: 0,
  },
  {
    hour: 18, sun: '#ffb47c', sunPower: 1.45, shade: '#b38fb0', shadePower: 0.96, shadow: 0.34,
    horizon: '#ffb27c', top: '#7674ba', haze: '#fba385', mist: 0.0145, veil: 0.14, lamps: 0.4,
  },
  {
    hour: 19, sun: '#d48fc0', sunPower: 0.16, shade: '#957fce', shadePower: 1.06, shadow: 0,
    horizon: '#cf78a4', top: '#404a98', haze: '#9a72b4', mist: 0.0125, veil: 0.08, lamps: 1,
  },
  { hour: 20.4, ...NIGHT },
];

/** The night side of the globe, compared with its day side, and the line in between. */
export const GLOBE = { night: '#6474b8', dusk: '#6b3a22' };

export const SPACE = '#0b1a36';
export const LAMP = '#ffa244'; // in houses and streets
/** What Wolfer carries at night: how much light it gives, as red, green and blue, and how far, in units. */
export const LANTERN = { light: [0.5, 0.29, 0.06], reach: 3.8 };

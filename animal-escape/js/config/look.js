/**
 * The light. A lap round the planet is a day: morning at home, evening halfway, and night in the last part.
 * Calm colours, in which only what matters is bright. What you have to tell apart also differs in how light it is.
 */

/** The hour at a tile. Between them it goes gradually; above 24 is the next morning. */
export const DAY = [
  [0, 8], [5, 10], [11, 13.5], [16, 16.6], [20, 18.3], [22.5, 19.6], [25, 21.5], [30, 26.5], [32.5, 29.3], [35, 30.4], [40, 32],
];
/** From far away this part of the planet is dark: where it begins, is dark, ends, and is light again, in tiles. */
export const NIGHT_SIDE = [20, 24, 31, 34.5];

/**
 * sun      its colour and power, at night those of the moon
 * from     where the light comes from: degrees to the right of where you go, and above the horizon
 * disc     where you see it in the sky, in the same way. Close to the horizon, as you do not look higher
 * shade    the light that comes from everywhere, and `ground` what the land gives back
 * shadow   how dark shadows are: 0 = none, 1 = black
 * top, middle, horizon    the sky
 * haze     far away everything gets this colour, and `shine` near the sun
 * lamps, stars    0 to 1
 */
export const HOURS = [
  {
    hour: 8, sun: '#ffe6b8', power: 1.08, from: [62, 38], disc: [34, 20], shade: '#b8c6ea', ground: '#b5a878', fill: 0.64, shadow: 0.62,
    top: '#5b9edb', middle: '#a9d2ec', horizon: '#fbf0d4', haze: '#dfe8dc', shine: '#fff0cc', lamps: 0, stars: 0,
  },
  {
    hour: 10, sun: '#fff4da', power: 0.93, from: [88, 50], disc: [48, 30], shade: '#aec6ea', ground: '#a3a471', fill: 0.59, shadow: 0.6,
    top: '#4a93d8', middle: '#98cbee', horizon: '#eaf4ea', haze: '#d2e6e8', shine: '#fff5da', lamps: 0, stars: 0,
  },
  {
    hour: 13.5, sun: '#fff3d4', power: 0.91, from: [138, 56], disc: [80, 40], shade: '#afc6ea', ground: '#a7a36c', fill: 0.59, shadow: 0.58,
    top: '#4a93d8', middle: '#98cbee', horizon: '#eef4e4', haze: '#d4e6e4', shine: '#fff5da', lamps: 0, stars: 0,
  },
  {
    hour: 16.6, sun: '#ffd795', power: 1.09, from: [-72, 32], disc: [-40, 16], shade: '#b7b0d6', ground: '#b8965f', fill: 0.59, shadow: 0.6,
    top: '#5d93d0', middle: '#b9cbe0', horizon: '#ffe6b2', haze: '#f2deba', shine: '#ffe0a0', lamps: 0, stars: 0,
  },
  {
    hour: 18.3, sun: '#ffad68', power: 1.19, from: [-34, 17], disc: [-9, 7], shade: '#ab93cc', ground: '#b07a62', fill: 0.62, shadow: 0.5,
    top: '#5270bd', middle: '#d79ab4', horizon: '#ffc27c', haze: '#f0ac92', shine: '#ffcf80', lamps: 0.45, stars: 0,
  },
  {
    hour: 19.6, sun: '#e08a98', power: 0.34, from: [-22, 12], disc: [-8, -3], shade: '#8b7ecb', ground: '#6d5480', fill: 0.69, shadow: 0,
    top: '#2c3a84', middle: '#8360a8', horizon: '#f59a88', haze: '#9a6fa8', shine: '#ff9f80', lamps: 1, stars: 0.35,
  },
  {
    hour: 21.5, sun: '#b4caff', power: 0.55, from: [40, 44], disc: [7, 12.5], shade: '#5468ba', ground: '#33406e', fill: 0.55, shadow: 0.5,
    top: '#0c1642', middle: '#1f3478', horizon: '#4c6cab', haze: '#31508f', shine: '#7f9ad8', lamps: 1, stars: 1,
  },
  {
    hour: 26.5, sun: '#b4caff', power: 0.54, from: [16, 40], disc: [2, 13], shade: '#5468ba', ground: '#33406e', fill: 0.55, shadow: 0.5,
    top: '#0c1642', middle: '#20367a', horizon: '#5070ae', haze: '#335391', shine: '#7f9ad8', lamps: 1, stars: 1,
  },
  {
    hour: 29.3, sun: '#ffb09a', power: 0.34, from: [20, 12], disc: [9, -3], shade: '#9492d6', ground: '#77688e', fill: 0.69, shadow: 0,
    top: '#4059a8', middle: '#b291c6', horizon: '#ffc0a0', haze: '#b79cc8', shine: '#ffb898', lamps: 0.9, stars: 0.3,
  },
  {
    hour: 30.4, sun: '#ffc894', power: 1.04, from: [30, 18], disc: [10, 7], shade: '#b0a9d8', ground: '#a88b76', fill: 0.62, shadow: 0.5,
    top: '#6592d2', middle: '#c6c6e2', horizon: '#ffdcb0', haze: '#f2d3c0', shine: '#ffdca8', lamps: 0.2, stars: 0,
  },
  {
    hour: 32, sun: '#ffe6b8', power: 1.08, from: [62, 38], disc: [34, 20], shade: '#b8c6ea', ground: '#b5a878', fill: 0.64, shadow: 0.62,
    top: '#5b9edb', middle: '#a9d2ec', horizon: '#fbf0d4', haze: '#dfe8dc', shine: '#fff0cc', lamps: 0, stars: 0,
  },
];

/** Around the planet, seen from far away. `water` is what the water mirrors there: lighter than space, or the planet has holes. */
export const SPACE = { top: '#101b44', middle: '#1d3068', horizon: '#33508f', water: '#a4daf0' };
/** And the light there, as the camera sees it. */
export const OVER_THE_SHOULDER = { from: [-138, 40], sun: '#fff0d0', power: 1.1, shade: '#a8b6e6', ground: '#7d7c94', fill: 0.59, shadow: 0.5 };

/** What lies on the route. `tile` is the slab, and `icon` the pictogram on it, in the colour `sign`. `carved`: in the wood itself. */
export const TILES = {
  home: { icon: 'home', tile: '#f2bf4f', sign: '#fffaf0', edge: '#c98f27' },
  meadow: { icon: 'flower', tile: '#efdcb2', sign: '#e0c48c', edge: '#c9ab74', carved: true },
  surprise: { icon: 'butterfly', tile: '#9a78cf', sign: '#fffaf0', edge: '#6d4fa3' },
  shed: { icon: 'shed', tile: '#b8503a', sign: '#fff2e0', edge: '#853524' },
  watch: { icon: 'lantern', tile: '#4079b8', sign: '#fff6d8', edge: '#2a568a' },
  mud: { icon: 'mud', tile: '#8a6244', sign: '#fbe9cf', edge: '#62432c' },
  pen: { icon: 'pen', tile: '#5d6675', sign: '#f4f1e6', edge: '#414855' },
};

export const WOOD = { light: '#dcb37c', plain: '#b98a58', dark: '#8a6040', deep: '#5c4030', white: '#f7efdf', iron: '#5f6772' };
/** The farm: nothing ugly, only closed. */
export const FARM = { wall: '#a9503e', wallDark: '#7f3a2f', roof: '#6a5a63', roofLight: '#857480', door: '#5d2f29', trim: '#e6d3ba' };

/** Brothers and sisters differ a bit: like butter, like toast, plain, and like dusk. */
export const TONES = [[1.05, 0.98, 0.86], [0.89, 0.8, 0.7], [1, 1, 1], [0.84, 0.83, 0.88]];
/** Which of them somebody has. @param {number} [n] the number of a friend; without one it is plain */
export const toneOf = (n = 2) => n % TONES.length;

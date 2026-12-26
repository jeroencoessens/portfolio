// How the colours of theme.js are mixed: by how they look, not by how much red, green and blue is in them. Two colours that are equally
// light here also look equally light, so a whole box of them stays one set (OKLCH: https://bottosson.github.io/posts/oklab/).
// It runs when the page loads and when the app's data is written: the app gets the results, not this.

/** Red, green and blue as light; below 0 or over 1: no screen can show it. */
function light(l, colour, hue) {
  const a = colour * Math.cos((hue * Math.PI) / 180);
  const b = colour * Math.sin((hue * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
}

const shows = (rgb) => rgb.every((v) => v > -0.0005 && v < 1.0005);
const byte = (v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * Math.max(0, v) : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055));

/**
 * '#rrggbb' of a colour by its looks.
 * @param {number} l  how light, 0 (black) … 1 (white)
 * @param {number} colour  how much of it, 0 (grey) … 0.3; more than a screen can show is taken back until it fits
 * @param {number} hue  degrees round the circle: 30 red, 90 yellow, 150 green, 240 blue, 300 violet
 */
export function mixed(l, colour, hue) {
  let c = colour;
  while (c > 0 && !shows(light(l, c, hue))) c -= 0.001;
  return `#${light(l, Math.max(0, c), hue).map((v) => byte(v).toString(16).padStart(2, '0')).join('')}`;
}

/** A hue as it is in the shade: some degrees closer to violet, as a painter does it (yellow turns orange, green turns blue). */
function shaded(hue, by) {
  const way = ((285 - hue + 540) % 360) - 180;
  return hue + Math.sign(way) * Math.min(Math.abs(way), by);
}

const each = (table, make) => Object.fromEntries(Object.entries(table).map(([name, value]) => [name, make(value)]));

/** Every crayon in every tone: { sun: { bright: '#rrggbb', edge… }… }. What's in the two tables: theme.js. */
export const boxOf = (hues, tones) =>
  each(hues, ([hue, brightest]) => each(tones, ({ darker, light = brightest - darker, colour, shade = 0 }) => mixed(light, colour, shaded(hue, shade))));

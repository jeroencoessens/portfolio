// How the colours of theme.js are mixed: by how they look, not by how much red, green and blue is in them. Two colours that are equally
// light here also look equally light, so a whole box of them stays one set (OKLCH: https://bottosson.github.io/posts/oklab/).
// A colour is [how light, 0 black … 1 white; how much colour, 0 grey … 0.3; its place on the circle in degrees: 30 red, 90 yellow, 130 leaf
// green, 240 blue, 300 violet]. It runs when the page loads and when the app's data is written: the app gets the results, not this.

const around = ([l, colour, hue]) => [l, colour * Math.cos((hue * Math.PI) / 180), colour * Math.sin((hue * Math.PI) / 180)];

/** Red, green and blue as light; below 0 or over 1: no screen can show it. */
function light(l, a, b) {
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
}

const byte = (v) => Math.round(255 * Math.min(1, v <= 0.0031308 ? 12.92 * Math.max(0, v) : 1.055 * v ** (1 / 2.4) - 0.055));
const hex = (lab) => `#${light(...lab).map((v) => byte(v).toString(16).padStart(2, '0')).join('')}`;

/** '#rrggbb' of a colour; mixed with another one: this `much` (0…1) of the second. */
export function mixed(colour, other = colour, much = 0) {
  const [a, b] = [around(colour), around(other)];
  return hex(a.map((v, i) => v + (b[i] - v) * much));
}

/** How well you can read one colour on another: 1 (not at all) … 21. Words need 4.5 (WCAG AA), a pictogram 3. */
export function contrast(a, b) {
  const bright = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [low, high] = [bright(a), bright(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/**
 * Every crayon in every tone: { gold: { bright: '#rrggbb', edge…, on }… }. `on`: what you can read on its bright tone, ink or paper.
 * @param {object} crayons  name → its colour
 * @param {object} tones  name → {darker: how much; light: exactly this light; most: with no more colour than this; in: only so much of it, in `linen`}
 * @param {{ink:string, paper:string, linen:number[]}} on
 */
export function boxOf(crayons, tones, { ink, paper, linen }) {
  const tone = ([l, colour, hue], t) => (t.in ? mixed(linen, [l, colour, hue], t.in) : mixed([t.light ?? l - (t.darker || 0), Math.min(colour, t.most ?? 1), hue]));
  return Object.fromEntries(Object.entries(crayons).map(([name, own]) => {
    const box = Object.fromEntries(Object.entries(tones).map(([t, how]) => [t, tone(own, how)]));
    return [name, { ...box, on: contrast(box.bright, ink) > contrast(box.bright, paper) ? ink : paper }];
  }));
}

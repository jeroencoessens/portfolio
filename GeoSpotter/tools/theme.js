// The style (js/data/screens/theme.js) as style sheets: the web's css/theme.css (check.js gives it, check.py compares it, --save writes it) and the
// app's UI/Theme.uss (its Tools/sync-web.sh). tools/style.html makes them from values that are only being tried.

import { COLORS, CRAYONS, FILM, FONT, HUE_OF, SHAPES, TYPE, WEIGHTS } from '../js/data/screens/theme.js';

const NOTE = '/* Written from js/data/screens/theme.js by tools/check.py --save. Change it there: what each one is for is there too. */';
const NOTE_APP = "/* Written from the web's js/data/screens/theme.js by Tools/sync-web.sh. Change it there: what each one is for is there too. */";

const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const lines = (prefix, table, value = (v) => v) => Object.entries(table).map(([name, v]) => `  --${prefix}${kebab(name)}: ${value(v)};`);

/** Every file of the typeface: [url, weight, the characters in it]. */
export const fontFiles = () => Object.entries(FONT.parts).flatMap(([part, characters]) => Object.values(WEIGHTS).map((weight) => [FONT.file.replace('{0}', part).replace('{1}', weight), weight, characters]));

/** What both have. type: how a size of type is written */
const shared = ({ colors, crayons, film, type, shapes }, size) => [
  ...lines('', colors),
  ...lines('film-', film),
  ...lines('f-', type, size),
  ...lines('', shapes, (v) => `${v}px`),
  ...lines('', crayons[HUE_OF.game]),
  '}',
  ...Object.entries(crayons).flatMap(([name, tones]) => [`.hue-${name} {`, ...lines('', tones), '}']),
  '',
];
const STYLE = { colors: COLORS, crayons: CRAYONS, film: FILM, type: TYPE, shapes: SHAPES };

/** @param {object} [style]  other values to try, in the same tables */
export const themeCss = (style = {}) =>
  [
    NOTE,
    '',
    ...fontFiles().flatMap(([url, weight, characters]) => [
      '@font-face {',
      `  font-family: '${FONT.family}';`,
      `  font-weight: ${weight};`,
      '  font-display: swap;',
      `  src: url(${url}) format('woff2');`,
      `  unicode-range: ${characters};`,
      '}',
    ]),
    ':root {',
    `  --font: '${FONT.family}', ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif;`,
    ...lines('w-', WEIGHTS),
    ...shared({ ...STYLE, ...style }, (v) => `${v / 16}rem`),
  ].join('\n');

/** The app's: a px is a point there. Without --pill: tools/uss.js says why. Its letters: Rendering/Common/PhoneFonts.cs. */
export const themeUss = () => {
  const { pill, ...shapes } = SHAPES;
  return [NOTE_APP, '', ':root {', ...shared({ ...STYLE, shapes }, (v) => `${v}px`)].join('\n');
};

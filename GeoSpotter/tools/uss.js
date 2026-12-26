// css/pieces.css as a style sheet for the app. Unity's UI Toolkit reads USS: a small part of CSS, some of it under names of its own. The
// app's Tools/sync-web.sh writes UI/Pieces.uss with this, and tools/check.js runs it too, so you hear it here when pieces.css asks for
// something the app can't do.
//
// What's different there:
//   gap      isn't known. Whatever comes after something else has the class `beside` (UI/Pieces.cs), and that has the room; where things go
//            on to a next line everything has it, at its right and below it.
//   states   are classes: .pressed, .focused (somebody types in it), .selected (chosen), .open.
//   display  everything is a flex box already, and a column unless it says so.
//   corners  a browser makes both ends round when a corner is too large (--pill), Unity an ellipse of the whole thing. So what's round at
//            both ends needs a height here, and gets half of that; so does any other size of it (.btn.low).
//   an edge  at one side only is cut off slantwise at a round corner there, unless the other sides have its colour too: `border: 0 solid …`
//            and then the width of that side.

import { SHAPES } from '../js/data/screens/theme.js';

const CLEAR = 'rgba(0, 0, 0, 0)';
const NOTE = "/* Written from the web's css/pieces.css by Tools/sync-web.sh (its tools/uss.js). Change it there: it's for both. */";
const STATES = { ':active': '.pressed', ':focus-within': '.focused', "[aria-pressed='true']": '.selected', "[aria-selected='true']": '.selected', '[open]': '.open' };
const SELECTOR = /^\.[a-z][a-z-]*(\.[a-z-]+)*(:disabled)?(( > | )(\*|\.[a-z][a-z-]*(\.[a-z-]+)*(:disabled)?))*$/;

const COMMENT = /(\/\*[\s\S]*?\*\/)/g;
const RULE = /([^{}]+)\{([^}]*)\}/g;

const same = (name) => (v) => [[name, v]];
/** Property → what it is in USS: [name, value] each. What isn't here the app can't do. */
const PROPERTIES = {
  ...Object.fromEntries(
    ['align-items', 'align-self', 'border-color', 'border-radius', 'border-width', 'border-top-width', 'border-bottom-width', 'color', 'flex-direction', 'flex-wrap', 'font-size', 'height', 'justify-content', 'margin', 'max-width', 'min-height', 'min-width', 'opacity', 'overflow', 'padding', 'rotate', 'white-space', 'width'].map((name) => [name, same(name)])
  ),
  background: (v) => [['background-color', v === 'none' ? CLEAR : v]],
  border: (v) => ['width', 'color'].map((part) => [`border-${part}`, edge(v)[part]]),
  flex: (v) => ({ none: [['flex-shrink', '0']], 1: [['flex-grow', '1'], ['flex-shrink', '1'], ['flex-basis', '0']] })[v],
  'font-weight': (v) => ({ 'var(--w-bold)': [['-unity-font-style', 'bold']], 'var(--w-text)': [['-unity-font-style', 'normal']] })[v],
  'text-align': (v) => [['-unity-text-align', { left: 'middle-left', center: 'middle-center', right: 'middle-right' }[v]]],
  'line-height': () => [], // the letters of the app have their own
};
const edge = (v) => {
  const [width, line, color] = v.split(' ');
  return line === 'solid' ? { width, color } : {};
};

const PILL = 'var(--pill)';
/** Half of a height in px; NaN when it isn't one. */
const half = (height = '') => (height === 'var(--button)' ? SHAPES.button : /^[\d.]+px$/.test(height) ? parseFloat(height) : NaN) / 2;
/** What a rule is about: `.row > .btn.low` → `.btn`. */
const piece = (name) => name.split(/[ >]+/).pop().match(/^\.[a-z-]+/)?.[0];

/** One rule in USS: its text, or several. `pills`: the pieces that are round at both ends. */
function rule(selector, body, wrong, pills) {
  const names = selector.split(',').map((one) => {
    let name = one.trim().replace(/\s+/g, ' ');
    for (const [state, cls] of Object.entries(STATES)) name = name.replaceAll(state, cls);
    if (!SELECTOR.test(name)) wrong.push(`${one.trim()}: only classes, :active, :focus-within, :disabled, chosen and open`);
    return name;
  });
  const own = Object.fromEntries(body.split(';').filter((d) => d.trim()).map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]));
  const { display, gap, ...rest } = own;
  const round = half(rest.height ?? rest['min-height']);
  if (rest['border-radius'] === PILL) {
    names.forEach((n) => pills.add(piece(n)));
    if (!round) wrong.push(`${selector}: round at both ends (${PILL}) needs a height in px`);
  }
  if (round && names.every((n) => pills.has(piece(n)))) rest['border-radius'] = `${round}px`;
  const out = [];
  if (display) {
    if (display !== 'flex') wrong.push(`${selector}: display is flex, or nothing`);
    if (!rest['flex-direction']) out.push(['flex-direction', 'row']);
  }
  for (const [name, value] of Object.entries(rest)) {
    const there = PROPERTIES[name]?.(value);
    if (!there || there.some(([, v]) => !v) || /calc\(|gradient|min\(|max\(|\dr?em\b|vw|vh/.test(value)) wrong.push(`${selector}: the app can't do ${name}: ${value}`);
    else out.push(...there);
  }
  const more = [];
  if (gap && rest['flex-wrap']) {
    out.push(['margin-right', `-${gap}`], ['margin-bottom', `-${gap}`]);
    more.push([names.map((n) => `${n} > *`), [['margin-right', gap], ['margin-bottom', gap]]]);
  } else if (gap) more.push([names.map((n) => `${n} > .beside`), [[rest['flex-direction'] === 'column' ? 'margin-top' : 'margin-left', gap]]]);
  return [[names, out], ...more].filter(([, all]) => all.length).map(([n, all]) => `${n.join(',\n')} {\n${all.map(([name, value]) => `    ${name}: ${value};`).join('\n')}\n}`).join('\n');
}

/**
 * @param {string} css  the text of css/pieces.css
 * @returns {{uss:string, wrong:string[]}}  wrong: what the app can't do
 */
export function piecesUss(css) {
  const wrong = [];
  const pills = new Set();
  const bare = css.replace(/\{[^}]*\}/g, (body) => body.replace(COMMENT, '')); // what's said inside a rule is about the web's
  const [, ...parts] = bare.split(COMMENT).filter((part) => part.trim()); // the first one is about the file
  const uss = parts.map((part) => {
    if (part.startsWith('/*')) return part;
    const rest = part.replace(RULE, '').trim();
    if (rest || part.includes('@')) wrong.push(`only rules, one after the other: ${(rest || part.trim()).slice(0, 60)}`);
    return [...part.matchAll(RULE)].map(([, selector, body]) => rule(selector.trim(), body, wrong, pills)).join('\n');
  });
  return { uss: `${NOTE}\n\n${uss.filter(Boolean).join('\n')}\n`, wrong };
}

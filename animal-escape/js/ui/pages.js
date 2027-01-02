/** The pages behind the buttons: your friends, today, and the menu. */
import { DAY, FRIENDS } from '../config/economy.js';
import { HERO } from '../config/friends.js';
import { look } from '../config/planets.js';
import { CARDS, SHEETS, TASKS } from '../config/words.js';
import { button, el, icon, short } from './dom.js';
import { barOf, gainsOf } from './parts.js';

const PLANETS = 12; // so many of the last planets are on the page with friends
const TASK_SIGNS = {
  roll: 'die', plant: 'flower', lap: 'home', free: 'paw', build: 'build', shed: 'shed', surprise: 'butterfly', truck: 'truck', feed: 'apple', parade: 'star',
};

// ── Who is free ─────────────────────────────────────────────────────────

/**
 * Everybody you know, planet by planet, and who is still inside.
 * @param {import('./sheets.js').Sheets} sheets @param {import('../sim/game.js').Game} game
 * @returns {Promise<[number, number] | 'pip' | null>} who runs in front from now on
 */
export function friendsPage(sheets, game) {
  const { state } = game, { runner } = state, words = SHEETS.friends, pip = { pip: true, ...HERO };
  const leads = (one) => (runner ? runner[0] === one.planet && runner[1] === one.n : Boolean(one.pip));
  const detail = el('div.detail'), faces = [], waiting = [];
  const portrait = (who) => {
    if (sheets.portraits.has(who)) return sheets.picture(who);
    const img = el('img', { alt: '', draggable: 'false' });
    waiting.push([img, who]);
    return img;
  };
  /** Who you touched, and what you can do. */
  const tell = (one, face) => {
    sheets.tap();
    for (const other of faces) other.classList.toggle('chosen', other === face);
    detail.replaceChildren(
      el('div', {}, el('h3', {}, one.name), el('p', {}, one.about || ''), el('small', {}, one.number ? `${CARDS.friend.was} ${one.number}` : '')),
      leads(one) ? el('span.lead', {}, icon('check'), words.leads)
        : button('button', { on: { click: () => sheets.close(one.pip ? 'pip' : [one.planet, one.n]) } }, icon('leap'), words.lead));
    detail.classList.add('there');
  };
  const faceOf = (one, free) => {
    const face = button(`face${free ? '' : '.hidden'}${leads(one) ? '.leads' : ''}`, { label: free ? one.name : words.hidden, disabled: !free },
      portrait(free ? one : { kind: one.kind, young: one.young }), el('span', {}, free ? one.name : String(one.number)));
    if (!free) return face;
    face.addEventListener('click', () => tell(one, face));
    faces.push(face);
    return face;
  };
  /** Four who belong together, and what they bring when all of them are free. */
  const familyOf = (planet, n, isFree) => {
    const members = Array.from({ length: FRIENDS.family }, (_, i) => game.friend(planet, n * FRIENDS.family + i)), whole = members.every((one) => isFree(one.n));
    return el(`div.kin${whole ? '.done' : ''}`, {},
      el('div.faces', {}, members.map((one) => faceOf(one, isFree(one.n)))),
      el('span.whole', {}, whole ? icon('check') : gainsOf({ dice: game.reunion })));
  };
  const planetOf = (planet) => {
    const isFree = (n) => planet < state.planet || state.home.includes(n), free = Array.from({ length: FRIENDS.planet }, (_, n) => n).filter(isFree).length;
    return el('section', {}, el('h3', {}, look(planet).name, el('small', {}, `${free} / ${FRIENDS.planet}`)),
      Array.from({ length: FRIENDS.planet / FRIENDS.family }, (_, n) => familyOf(planet, n, isFree)));
  };
  const { have, size, dice } = game.gift, { nextTimes } = game;
  const node = el('section.sheet.friends', {},
    sheets.head(words.title, el('span.count', {}, icon('paw'), el('b', {}, short(state.freed)))),
    el('div.until', { title: words.gift }, icon('gift'), barOf(have, size), gainsOf({ dice })),
    nextTimes && el('div.until', { title: words.times }, icon('paw'), barOf(game.known, nextTimes.friends), el('b', {}, `×${nextTimes.times}`)),
    detail,
    el('div.scroll', {}, el('div.faces', {}, faceOf(pip, true)), Array.from({ length: Math.min(PLANETS, state.planet + 1) }, (_, i) => planetOf(state.planet - i))));
  const shown = sheets.show(node, { label: words.title });
  sheets.take(waiting);
  return shown;
}

// ── Today ───────────────────────────────────────────────────────────────

/**
 * A gift for the morning, and three things to do.
 * @param {import('./sheets.js').Sheets} sheets @param {import('../sim/game.js').Game} game
 * @param {(what:'gift' | number, node:HTMLElement) => void} take you touch what is ready
 */
export function todayPage(sheets, game, take) {
  const words = SHEETS.today, node = el('section.sheet.today'), { day } = game.state;
  const inside = ({ sign, text, part, gains, state }) => [
    el('span.sign', {}, icon(state === 'done' ? 'check' : sign)), el('span.what', {}, el('b', {}, text), part && barOf(...part)), el('span.gains', {}, gainsOf(gains)),
  ];
  const row = ({ state, what, ...o }) => {
    const own = button(`task.${state}`, { disabled: state !== 'ready' }, inside({ state, ...o }));
    own.addEventListener('click', () => {
      take(what, own);
      draw();
      node.querySelector('button.ready')?.focus({ preventScroll: true });
    });
    return own;
  };
  const task = ({ id, n, have, paid }, i) =>
    row({ sign: TASK_SIGNS[id], text: TASKS[id], part: [have, n], gains: { dice: DAY.task }, state: paid ? 'done' : have >= n ? 'ready' : 'open', what: i });
  const draw = () => {
    const { tasks } = day, paid = tasks.filter((one) => one.paid).length, state = paid === tasks.length ? 'done' : 'open';
    node.replaceChildren(sheets.head(words.title),
      row({ sign: 'sun', text: words.gift, gains: game.breakfast, state: day.gift ? 'done' : 'ready', what: 'gift' }),
      ...tasks.map(task),
      el(`div.task.all.${state}`, {}, inside({ sign: 'gift', text: words.all, part: [paid, tasks.length], gains: { dice: DAY.all }, state })));
  };
  draw();
  return sheets.show(node, { label: words.title });
}

// ── The menu ────────────────────────────────────────────────────────────

/**
 * @param {import('./sheets.js').Sheets} sheets @param {object} settings @param {() => void} change one of them is different now
 * @returns {Promise<'guide' | 'dice' | 'finish' | 'again' | null>} what you want to do
 */
export function menuPage(sheets, settings, change) {
  const words = SHEETS.settings;
  const toggle = (name, sign) => {
    const own = button('row.toggle', { role: 'switch', 'aria-checked': String(Boolean(settings[name])) }, icon(sign), el('span', {}, words[name]), el('i'));
    own.addEventListener('click', () => {
      settings[name] = !settings[name];
      own.setAttribute('aria-checked', String(settings[name]));
      change();
      sheets.tap();
    });
    return own;
  };
  const act = (name, sign) => button('row', { on: { click: () => sheets.close(name) } }, icon(sign), el('span', {}, words[name]), icon('next', 'quiet'));
  const node = el('section.sheet.menu', {}, sheets.head(words.title),
    act('guide', 'help'),
    el('hr'), toggle('sound', 'sound'), 'vibrate' in navigator ? toggle('buzz', 'buzz') : null, toggle('calm', 'leaf'),
    el('hr'), act('dice', 'die'), act('finish', 'planet'), act('again', 'again'),
    el('hr'), el('a.row', { href: '../index.html' }, icon('home'), el('span', {}, words.back), icon('next', 'quiet')));
  return sheets.show(node, { label: words.title });
}

// Goes through the pages of the menus like a player does, the card of a place of each kind and the big button, and tells what's wrong with them: pictures,
// layout, words, type, colours, errors in the log. It runs inside the game (?debug=1), in a window of any size, on what's in the collection,
// so fill that first:
//
//   await geospotter.addSamplePhotos(60)
//   await (await import('./tools/ui-check.js')).checkPages()      // [] = all is well; about half a minute

import { app, collection, game, hud, menus, placeCard, world } from '../js/app/app.js';
import { tapPlace } from '../js/app/screens/actions.js';
import { updateInteraction } from '../js/app/screens/hud.js';
import { refreshWorld } from '../js/app/world/environment.js';
import { CONFIG } from '../js/config.js';
import { SCOPES } from '../js/core/collection/field-guide.js';
import { groupHas } from '../js/core/wildlife/groups.js';
import { FILTERS } from '../js/data/collection/search.js';
import { contrast } from '../js/data/screens/crayons.js';
import { TYPE } from '../js/data/screens/theme.js';
import { WORDS } from '../js/data/screens/words.js';
import { consoleLog } from '../js/services/debug/console-log.js';
import { say } from '../js/ui/base/format.js';

const PATIENCE_MS = 5000; // for the next picture of a page
/** How many words may be on the screen when a page opens, without the names on film. For 390 × 844: a wider screen may have more. */
const MOST_WORDS = { me: 15, buddy: 15, walks: 25, items: 35, care: 35, stamps: 60, collection: 15, pairs: 75, species: 60 };
const LETTERS_PX = 4; // so much more than its lines a text can be high, by its letters
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const onScreen = (el, page) => {
  const [r, p] = [el, page].map((e) => e.getBoundingClientRect());
  return el.checkVisibility() && r.width > 0 && r.bottom > p.top && r.top < p.bottom && r.right > p.left && r.left < p.right;
};

/** What's wrong with the pictures on screen. */
function pictures(page) {
  const out = [];
  for (const el of page.querySelectorAll('[data-picture]')) {
    if (!onScreen(el, page)) continue;
    const img = el.querySelector('img');
    if (!img?.complete || !img.naturalWidth) out.push(`${el.dataset.size} of ${el.dataset.picture} ${img ? 'doesn’t load' : 'isn’t there'}`);
  }
  return out;
}

const FAINT = '.frame, .side-film, .film-edge, .off'; // may be hard to see: film is a picture, and what's off is meant to be
const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
/** Any colour of css, as [r, g, b, a]. */
function rgba(colour) {
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data];
}

/** The contrast of a colour with what's behind it: the first one up the tree you can't see through, of a gradient the one it starts with. */
function clearness(el, colour) {
  let back;
  for (let up = el; !back; up = up.parentElement) {
    const { backgroundImage, backgroundColor } = getComputedStyle(up);
    back = [backgroundImage.match(/(rgb|color|okl)\w*\([^)]+\)/)?.[0], backgroundColor, up.parentElement ? '' : 'white'].filter(Boolean).map(rgba).find((c) => c[3] === 255);
  }
  const [r, g, b, a] = rgba(colour);
  const [front, ground] = [[r, g, b].map((v, i) => (v * a + back[i] * (255 - a)) / 255), back].map((c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`);
  return contrast(front, ground);
}

/** Type that's too small or too faint, and too many words on the first screen. most: from MOST_WORDS */
function reading(page, most) {
  let words = 0;
  const small = new Set();
  const faint = new Set();
  const texts = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const el = texts.currentNode.parentElement;
    const said = texts.currentNode.textContent.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    if (!said || !el.checkVisibility({ visibilityProperty: true })) continue;
    const { color, fontSize } = getComputedStyle(el);
    if (!el.closest('.frame-words') && parseFloat(fontSize) < TYPE.small) small.add(texts.currentNode.textContent.trim()); // (a name on film is as wide as its frame)
    if (!el.closest(FAINT) && clearness(el, color) < (parseFloat(fontSize) < TYPE.title ? 4.5 : 3)) faint.add(`"${texts.currentNode.textContent.trim()}"`);
    if (onScreen(el, page) && !el.closest('.frame-words')) words += said;
  }
  for (const svg of page.querySelectorAll('svg')) {
    const { fill, stroke } = getComputedStyle(svg);
    const ink = fill === 'none' ? stroke : fill;
    if (ink === 'none' || svg.closest(FAINT) || !svg.checkVisibility({ visibilityProperty: true })) continue;
    if (clearness(svg, ink) < 3) faint.add(`the picture in ${svg.parentElement.outerHTML.slice(0, 60)}`);
  }
  const out = [...[...small].map((text) => `too small to read: "${text}"`), ...[...faint].map((what) => `you can hardly see ${what}`)];
  if (words > most && innerWidth <= 390) out.push(`${words} words on the screen, at most ${most}`);
  return out;
}

/** Words that only show when something is missing. */
const words = (page) => (page.textContent.match(/\b(undefined|NaN|null|Infinity)\b|\[object/g) || []).map((word) => `it says "${word}"`);

function layout(page) {
  const out = [];
  if (page.scrollWidth > page.clientWidth) out.push(`it's ${page.scrollWidth - page.clientWidth} px too wide`);
  for (const b of page.querySelectorAll('button')) if (!(b.getAttribute('aria-label') || b.textContent).trim() && b.checkVisibility()) out.push(`a button without a name: ${b.outerHTML.slice(0, 80)}`);
  // At most one, but in a list every row can have one.
  const yellow = new Set([...page.querySelectorAll('.btn.go')].filter((b) => onScreen(b, page)).map((b) => b.closest('ul') || b)).size;
  if (yellow > 1) out.push(`${yellow} yellow buttons on one screen`);
  const at = page.scrollTop;
  page.scrollTop = page.scrollHeight;
  const last = Math.max(...[...page.querySelectorAll('*')].filter((e) => !e.children.length && e.textContent.trim() && e.checkVisibility()).map((e) => e.getBoundingClientRect().bottom));
  const under = last - document.getElementById('menu-close').getBoundingClientRect().top;
  if (under > 0) out.push(`it ends ${Math.round(under)} px under the X`);
  page.scrollTop = at;
  return out;
}

/** A finger that slides over the page: way 1 to the right, −1 to the left. */
async function swipe(page, way) {
  const finger = (type, at) => page.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, clientX: innerWidth * (0.5 + 0.3 * way * at), clientY: 300 }));
  finger('pointerdown', -1);
  for (const at of [-0.5, 0, 0.5, 1]) finger('pointermove', at);
  finger('pointerup', 1);
  await pause(100); // right after a swipe nothing is a tap
}

/** One species for every way to know one: [way, entry]. */
function kinds() {
  const { GROUPS } = CONFIG;
  const looks = (e) => collection.looksOf(e.id);
  const tried = {
    'all kinds of looks': [...app.catalog].sort((a, b) => looks(b).length - looks(a).length)[0],
    'two looks': app.catalog.find((e) => looks(e).length === 2),
    'only seen on film': app.catalog.find((e) => collection.knows(e.id) && !collection.has(e.id)),
    'met in care': app.catalog.find((e) => collection.has(e.id) && !looks(e).length),
    unknown: app.catalog.find((e) => !collection.knows(e.id) && !groupHas(GROUPS, e, 'farmed')),
    'an unknown farm animal': app.catalog.find((e) => !collection.knows(e.id) && groupHas(GROUPS, e, 'farmed')),
  };
  return Object.entries(tried).filter(([, e]) => e);
}

/** The map takes other colours by day, at dusk, at night and in the snow. On a mild day: in the cold the ground is white already. */
function colours() {
  const kept = { ...world.overrides };
  const skies = [['day', 'clear'], ['twilight', 'clear'], ['night', 'clear'], ['day', 'snow']].map(([daylight, weather]) => ({ daylight, weather, tempC: 15 }));
  const seen = skies.map((sky) => {
    Object.assign(world.overrides, sky);
    refreshWorld(true);
    return JSON.stringify(app.mapView.map.getPaintProperty('background', 'background-color'));
  });
  for (const key of Object.keys(skies[0])) delete world.overrides[key];
  Object.assign(world.overrides, kept);
  refreshWorld(true);
  return new Set(seen).size === skies.length ? [] : [`the map: its colours don't follow the light or the weather: ${seen.join(' ')}`];
}

/** The big button on the map: every name you can meet there is on it from beginning to end. */
function sign() {
  const { run, bike, vehicle, symbol } = WORDS.hud;
  const kinds = Object.values(CONFIG.POI_KINDS).map(({ label }) => label);
  const names = [run, bike, vehicle, ...kinds, ...kinds.map((label) => say(symbol, label)), ...app.catalog.map(({ name }) => name)];
  const cut = names.filter((name) => {
    hud.setInteraction({ key: name, art: 'art:fox', name, act: name, sign: 'ui:camera', can: true });
    const { scrollWidth, clientWidth, scrollHeight, clientHeight } = document.querySelector('#sign b');
    return scrollWidth > clientWidth || scrollHeight > clientHeight + LETTERS_PX;
  });
  updateInteraction();
  return cut.map((name) => `the big button: "${name}" doesn't fit`);
}

/** @returns {Promise<string[]>} what's wrong: 'where: what' */
export async function checkPages() {
  const found = colours();
  const before = consoleLog.counts().errors;
  const check = async (where, page, whole = true, most = Infinity) => {
    for (let left = Infinity, since = performance.now(); performance.now() - since < PATIENCE_MS; await pause(50)) {
      const now = pictures(page).length;
      if (!now) break;
      if (now < left) [left, since] = [now, performance.now()];
    }
    for (const what of [...pictures(page), ...words(page), ...reading(page, most), ...(whole ? layout(page) : [])]) found.push(`${where}: ${what}`);
  };
  const tap = (page, selector) => page.querySelector(selector).click();
  const { sheet } = menus.collection; // all filters, over the collection
  const all = (page, selector, key) => [...page.querySelectorAll(selector)].map((b) => b.dataset[key]);

  for (const [menu, tabs] of [['profile', ['me', 'buddy', 'walks']], ['bag', ['items', 'care', 'stamps', 'collection']]]) {
    for (const tab of tabs) {
      menus.open(menu, tab);
      await check(tab, menus.body, true, MOST_WORDS[tab]);
    }
    const names = [...document.getElementById('menu-tabs').children].map((b) => b.dataset.tab);
    menus.open(menu, names[0]);
    for (const [way, tab] of [...names.slice(1).map((n) => [-1, n]), [-1, names.at(-1)], ...names.toReversed().slice(1).map((n) => [1, n])]) {
      await swipe(menus.body, way);
      if (menus.tab !== tab) found.push(`a swipe to ${tab}: it's on ${menus.tab}`);
      await check(`${tab}, swiped to`, menus.body, false);
    }
  }
  for (const view of SCOPES) {
    tap(menus.body, `[data-view="${view}"]`);
    await check(`collection, ${view}`, menus.body, true, MOST_WORDS.collection);
    tap(menus.body, '[data-act="filters"]');
    for (const fold of sheet.querySelectorAll('details')) fold.open = true;
    if (sheet.scrollWidth > sheet.clientWidth) found.push(`the filters of ${view}: too wide`);
    for (const word of all(sheet, '[data-word]', 'word')) {
      tap(sheet, `[data-word="${word}"]`);
      if (!menus.collection.ids.length) found.push(`collection, ${view}: nothing is "${word}", so it shouldn't be a button`);
      tap(sheet, `[data-word="${word}"]`);
    }
    tap(sheet, '[data-act="found"]');
    for (const { words } of FILTERS) {
      const [[word]] = Object.values(words);
      menus.openCollection(view, word);
      await check(`collection, ${view}, "${word}"`, menus.body, false);
    }
    menus.openCollection(view, 'xyz');
    await check(`collection, ${view}, nothing found`, menus.body);
  }
  menus.openCollection('pairs');
  await check('pairs', menus.body, true, MOST_WORDS.pairs);
  for (const fold of menus.body.querySelectorAll('details')) {
    fold.open = true; // (closes the one before)
    await check(`the pair ${fold.dataset.pair}`, menus.body, true);
  }
  menus.openCollection('region');
  tap(menus.body, '[data-act="regions"]');
  await check('the list of places', menus.body);

  for (const [kind, entry] of kinds()) {
    const where = `${entry.id} (${kind})`;
    menus.openSpecies(entry.id);
    await check(where, menus.page, true, MOST_WORDS.species);
    for (const tab of all(menus.page, '[data-tab]', 'tab').toReversed()) {
      tap(menus.page, `[data-tab="${tab}"]`);
      await check(`${where}, ${tab}`, menus.page);
    }
    if (menus.page.querySelector('[data-act="solid"]')) {
      tap(menus.page, '[data-act="solid"]');
      await check(`${where}, in 3D`, menus.page);
      if (!menus.page.querySelector('.stand canvas')) found.push(`${where}: it isn't there in 3D`);
      tap(menus.page, '[data-act="solid"]');
    }
    menus.page.querySelector('[data-tab="photos"]')?.click();
    for (const look of all(menus.page, '[data-look]', 'look')) {
      tap(menus.page, `[data-look="${look}"]`);
      await check(`${where}, its look ${look}`, menus.page, false);
      menus.refresh(); // as it's drawn again while you walk
      for (const what of pictures(menus.page)) found.push(`${where}, ${look}, drawn again: ${what}`);
    }
    document.getElementById('menu-next').click();
    await check(`the one after ${where}`, menus.page, false);
    const { entry: next } = menus.speciesPage;
    for (const way of [-1, 1]) await swipe(menus.page, way);
    if (menus.speciesPage.entry !== next) found.push(`a swipe on from ${next.id} and back: it's ${menus.speciesPage.entry.id}`);
  }
  menus.close();

  for (const [kind, poi] of new Map([...game.pois.values()].filter((p) => !p.spawn).map((p) => [p.kind, p]))) {
    const where = `the card of a place (${kind})`;
    tapPlace(poi);
    await pause(20);
    if (!placeCard.isOpen) found.push(`${where}: it doesn't open`);
    await check(where, placeCard.el, false);
    placeCard.close();
    await pause(20); // the next one opens when this one is done
  }
  found.push(...sign());
  const errors = consoleLog.counts().errors - before;
  if (errors) found.push(`${errors} errors in the log; the end of it: ${consoleLog.tail(5)}`);
  return found;
}

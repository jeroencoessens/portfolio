// Goes through the pages of the menus like a player does, and tells what's wrong with them: a frame that lost its animal, a
// picture that doesn't load, something that sticks out of the screen or ends under the X, a button without a name, a word that
// was never meant to be read ("undefined"), type too small to read, a page that says too much, two yellow buttons on one screen
// (docs/UI.md), an error in the log. And whether the map takes the colours of the time of day and the weather. It runs inside
// the game (?debug=1), in a window of any size, on what's in the collection, so fill that first:
//
//   await geospotter.addSamplePhotos(60)
//   await (await import('./tools/ui-check.js')).checkPages()      // [] = all is well; about half a minute
//
// The app's counterpart: PlayModeCheck.RunMenus (Code/Editor/Checks/MenuSteps.cs).

import { app, collection, menus, world } from '../js/app/app.js';
import { refreshWorld } from '../js/app/world/environment.js';
import { CONFIG } from '../js/config.js';
import { SCOPES } from '../js/core/collection/field-guide.js';
import { groupHas } from '../js/core/wildlife/groups.js';
import { FILTERS } from '../js/data/collection/search.js';
import { TYPE } from '../js/data/screens/theme.js';
import { consoleLog } from '../js/services/debug/console-log.js';

const PATIENCE_MS = 5000; // for the next picture of a page
/** How many words may be on the screen when a page opens (390 × 844; a wider screen may have more). What's cut can be a tap away. The
 *  collection and the stamps are mostly names: a full screen of them is what they're for. */
const MOST_WORDS = { me: 40, buddy: 25, walks: 30, items: 35, care: 35, stamps: 60, collection: 60, species: 45 };
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const onScreen = (el, page) => {
  const [r, p] = [el, page].map((e) => e.getBoundingClientRect());
  return r.width > 0 && r.bottom > p.top && r.top < p.bottom && r.right > p.left && r.left < p.right;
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

/** How it reads: the type, and how much there is of it on the first screen. most: a budget from MOST_WORDS */
function reading(page, most) {
  let words = 0;
  const small = new Set();
  const texts = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const el = texts.currentNode.parentElement;
    const said = texts.currentNode.textContent.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    if (!said || !el.checkVisibility({ visibilityProperty: true })) continue;
    if (!el.closest('.frame-words') && parseFloat(getComputedStyle(el).fontSize) < TYPE.small) small.add(texts.currentNode.textContent.trim()); // (a name on film is as wide as its frame)
    if (onScreen(el, page)) words += said;
  }
  const out = [...small].map((text) => `too small to read: "${text}"`);
  if (words > most && innerWidth <= 390) out.push(`${words} words on the screen, at most ${most}`);
  return out;
}

/** Words that only show when something is missing. */
const words = (page) => (page.textContent.match(/\b(undefined|NaN|null|Infinity)\b|\[object/g) || []).map((word) => `it says "${word}"`);

/** What's wrong with how it's laid out. */
function layout(page) {
  const out = [];
  if (page.scrollWidth > page.clientWidth) out.push(`it's ${page.scrollWidth - page.clientWidth} px too wide`);
  for (const b of page.querySelectorAll('button')) if (!(b.getAttribute('aria-label') || b.textContent).trim() && b.checkVisibility()) out.push(`a button without a name: ${b.outerHTML.slice(0, 80)}`);
  // One thing to do now. In a list that can be every row: each animal in Care that's well again.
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

/** One species for every way to know one. */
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

/** The map looks different by day, at dusk, at night and in the snow, also when that comes later (it didn't in build 20). On a mild day: in Lapland it's white already. */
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

/** @returns {Promise<string[]>} what's wrong: 'where: what' */
export async function checkPages() {
  const found = colours();
  const before = consoleLog.counts().errors;
  const { body, page: species } = menus;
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
      await check(tab, body, true, MOST_WORDS[tab]);
    }
  }
  for (const view of SCOPES) {
    tap(body, `[data-view="${view}"]`);
    await check(`collection, ${view}`, body, true, MOST_WORDS.collection);
    tap(body, '[data-act="filters"]');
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
      await check(`collection, ${view}, "${word}"`, body, false);
    }
    menus.openCollection(view, 'xyz');
    await check(`collection, ${view}, nothing found`, body);
  }
  menus.openCollection('region');
  tap(body, '[data-act="regions"]');
  await check('the list of places', body);

  for (const [kind, entry] of kinds()) {
    const where = `${entry.id} (${kind})`;
    menus.openSpecies(entry.id);
    await check(where, species, true, MOST_WORDS.species);
    for (const fold of species.querySelectorAll('details')) fold.open = true;
    await check(`${where}, unfolded`, species);
    for (const look of all(species, '[data-look]', 'look')) {
      tap(species, `[data-look="${look}"]`);
      await check(`${where}, its look ${look}`, species, false);
      menus.refresh(); // as it's drawn again while you walk
      for (const what of pictures(species)) found.push(`${where}, ${look}, drawn again: ${what}`);
    }
    document.getElementById('menu-next').click();
    await check(`the one after ${where}`, species, false);
  }
  menus.close();
  const errors = consoleLog.counts().errors - before;
  if (errors) found.push(`${errors} errors in the log; the end of it: ${consoleLog.tail(5)}`);
  return found;
}

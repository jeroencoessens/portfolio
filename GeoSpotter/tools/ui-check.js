// Goes through the pages of the menus like a player does, and tells what's wrong with them: a frame that lost its animal, a
// picture that doesn't load, something that sticks out of the screen or ends under the X, a button without a name, a word that
// was never meant to be read ("undefined"), an error in the log. It runs inside the game (?debug=1), in a window of any size,
// on what's in the collection, so fill that first:
//
//   await geospotter.addSamplePhotos(60)
//   await (await import('./tools/ui-check.js')).checkPages()      // [] = all is well; about half a minute
//
// The app's counterpart: PlayModeCheck.RunMenus (Code/Editor/Checks/PlayModeMenuSteps.cs).

import { app, collection, menus } from '../js/app/app.js';
import { CONFIG } from '../js/config.js';
import { SCOPES } from '../js/core/field-guide.js';
import { groupHas } from '../js/core/groups.js';
import { consoleLog } from '../js/services/console-log.js';

const PATIENCE_MS = 5000; // for the next picture of a page
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const onScreen = (el, page) => {
  const [r, p] = [el, page].map((e) => e.getBoundingClientRect());
  return r.width > 0 && r.bottom > p.top && r.top < p.bottom;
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

/** Words that only show when something is missing. */
const words = (page) => (page.textContent.match(/\b(undefined|NaN|null|Infinity)\b|\[object/g) || []).map((word) => `it says "${word}"`);

/** What's wrong with how it's laid out. */
function layout(page) {
  const out = [];
  if (page.scrollWidth > page.clientWidth) out.push(`it's ${page.scrollWidth - page.clientWidth} px too wide`);
  for (const b of page.querySelectorAll('button')) if (!(b.getAttribute('aria-label') || b.textContent).trim()) out.push(`a button without a name: ${b.outerHTML.slice(0, 80)}`);
  const at = page.scrollTop;
  page.scrollTop = page.scrollHeight;
  const last = Math.max(...[...page.querySelectorAll('*')].filter((e) => !e.children.length && e.textContent.trim()).map((e) => e.getBoundingClientRect().bottom));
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

/** @returns {Promise<string[]>} what's wrong: 'where: what' */
export async function checkPages() {
  const found = [];
  const before = consoleLog.counts().errors;
  const { body, page: species } = menus;
  const check = async (where, page, whole = true) => {
    for (let left = Infinity, since = performance.now(); performance.now() - since < PATIENCE_MS; await pause(50)) {
      const now = pictures(page).length;
      if (!now) break;
      if (now < left) [left, since] = [now, performance.now()];
    }
    for (const what of [...pictures(page), ...words(page), ...(whole ? layout(page) : [])]) found.push(`${where}: ${what}`);
  };
  const tap = (page, selector) => page.querySelector(selector).click();
  const all = (page, selector, key) => [...page.querySelectorAll(selector)].map((b) => b.dataset[key]);

  for (const [open, tabs] of [['openProfile', ['me', 'buddy', 'walks']], ['openBag', ['items', 'care', 'stamps', 'collection']]]) {
    for (const tab of tabs) {
      menus[open](tab);
      await check(tab, body);
    }
  }
  for (const view of SCOPES) {
    tap(body, `[data-view="${view}"]`);
    await check(`collection, ${view}`, body);
    for (const group of all(body, '[data-group]', 'group').slice(1)) {
      tap(body, `[data-group="${group}"]`);
      await check(`collection, ${view}, ${group}`, body, false);
    }
    tap(body, '[data-group]');
  }

  for (const [kind, entry] of kinds()) {
    const where = `${entry.id} (${kind})`;
    menus.openSpecies(entry.id);
    await check(where, species);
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

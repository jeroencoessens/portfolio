// What you earn: in your bag at once, and then the show of it, which nothing waits for. Also what you buy, and what the HUD shows of your bag.

import { CONFIG } from '../../config.js';
import { usableAt } from '../../core/progress/inventory.js';
import { levelGift, levelProgress } from '../../core/progress/progress.js';
import { buzz } from '../../ui/base/motion.js';
import { itemIcon, say } from '../../ui/base/format.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { flight, hud, inventory, menus, moment, progress } from '../app.js';
import { allQuiet, later } from '../base/one-at-a-time.js';

// --- what the HUD shows ---

const drawProfile = () => hud.setXp(progress.level, levelProgress(progress.total));
export const drawPollen = () => hud.setPollen(inventory.count('pollen') / CONFIG.CORNER.POLLEN);
const drawBagButton = () => hud.setFilm(inventory.filmTotal);

let stale = true; // the HUD still says what you had
for (const save of [progress, inventory]) save.on('changed', () => (stale = true));

/** For every so often: say what you have now. What you just got first has to fly there. */
export function drawHave() {
  if (!stale || !allQuiet()) return;
  stale = false;
  drawProfile();
  drawPollen();
  drawBagButton();
}

progress.on('reward', () => buzz([30, 40, 60]));

progress.on('level', ({ level }) => {
  const rewards = rewardIcons(pay(levelGift(level, CONFIG.LEVEL_GIFTS), { gift: true }));
  later(() => moment.open({ icon: 'ui:award', hue: HUE_OF.page.me, title: say(WORDS.moment.level, level), sub: WORDS.moment.levelSub, rewards, autoCloseMs: 3600 }));
});

/** Items go in your bag, faster film as plain film until your level is up to it. Returns what fitted, and the pollen for what didn't. */
export const pay = (items, { gift = false } = {}) => inventory.add(usableAt(progress.level, items, CONFIG.ITEMS), gift);

menus.on({ buy: (id) => inventory.buy(id, progress.level) && buzz([15, 40, 25]) });

/** As icons for a card: {icon, count}. */
export const xpIcon = (xp) => ({ icon: 'ui:star', count: xp });
export const rewardIcons = (items) => Object.entries(items).map(([id, count]) => ({ icon: itemIcon(id), count }));

// --- the show ---

/**
 * What you just earned flies to where it's kept.
 * @param {{x:number, y:number}} from  a point on the screen
 * @param {Record<string, number>} [items]  as pay() returns them
 * @param {{stamp?:boolean, more?:object[], print?:{src:string, rect:DOMRect}|null}} [o]
 *   stamp: a new one; more: what flies along, {icon, count, target}; print: the photo you took
 * @returns {Promise<void>} when it has landed
 */
export function rewardFlow(from, xp, items = {}, { stamp = false, more = [], print = null } = {}) {
  const loot = [];
  if (xp) loot.push({ kind: 'xp', ...xpIcon(xp), target: 'profile' });
  for (const [id, n] of Object.entries(items)) loot.push({ kind: id === 'pollen' ? 'pollen' : 'item', icon: itemIcon(id), count: n, target: id === 'pollen' ? 'corner' : 'bag' });
  if (stamp) loot.push({ icon: 'ui:stamp', count: 1, target: 'bag' });
  loot.push(...more);
  return flight.launch(from, loot, { print, onLand: (target) => ({ profile: drawProfile, corner: drawPollen, bag: drawBagButton })[target]() });
}

// Tapping a button ends the show.
document.getElementById('hud').addEventListener('click', () => flight.land(), true);

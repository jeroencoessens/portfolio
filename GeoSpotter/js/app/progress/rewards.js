// Rewards: rolling drops, and the show when you earn something: it flies from where you got it to where it's kept (ui/progress/flight.js),
// and the ring there fills as it lands. Nothing waits for that show: whatever you tap next ends it. A new level gets its card when
// all is quiet. Also keeps what the HUD shows of your bag current: film, XP, pollen.

import { CONFIG } from '../../config.js';
import { dropsAtLevel } from '../../core/progress/inventory.js';
import { levelGift, levelProgress } from '../../core/progress/progress.js';
import { buzz } from '../../ui/base/motion.js';
import { itemIcon, say } from '../../ui/base/format.js';
import { showMoment } from '../../ui/screens/moment.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { care, flight, hud, inventory, overlayOpen, progress } from '../app.js';
import { later } from '../base/one-at-a-time.js';

// --- progress and items → HUD -------------------------------------------------------------------

const SOON_MS = 300; // whatever you just got has taken off by then
const drawProfile = () => hud.setXp(progress.level, levelProgress(progress.total));
const drawPollen = () => hud.setPollen(inventory.count('pollen') / CONFIG.CORNER.POLLEN);
const drawBagButton = () => hud.setFilm(inventory.filmTotal);

/** Show what you have now, unless some of it is still on its way: then it shows when it lands. Also called now and then (main.js). */
export function drawHave() {
  if (flight.busy || overlayOpen()) return;
  drawProfile();
  drawPollen();
  drawBagButton();
}

let drawing;
function drawSoon() {
  clearTimeout(drawing);
  drawing = setTimeout(drawHave, SOON_MS);
}

progress.on('reward', () => buzz([30, 40, 60]));
progress.on('changed', drawSoon);
inventory.on('changed', drawSoon);

// A new level pays its gift at once; its card comes later.
progress.on('level', ({ level }) => {
  const { icons } = payGift(levelGift(level, CONFIG.LEVEL_GIFTS));
  later(() => showMoment({ icon: 'ui:award', hue: HUE_OF.page.me, title: say(WORDS.moment.level, level), sub: WORDS.moment.levelSub, rewards: icons, autoCloseMs: 3600 }));
});

/** Roll a drop table for your level (core/progress/inventory.js: better film turns into plain film below its level). */
export const dropsFor = (table) => dropsAtLevel(table, progress.level, CONFIG.ITEMS);

/** XP, and items ({film: 2}), as icons for a card: {icon, count}. */
export const xpIcon = (xp) => ({ icon: 'ui:star', count: xp });
export const rewardIcons = (items) => Object.entries(items).map(([id, count]) => ({ icon: itemIcon(id), count }));

/** Pay a gift: items, and maybe `foster`, a care slot. Returns the items that fitted in the bag, and the icons for its card. */
export function payGift({ foster = 0, ...gift }) {
  const items = inventory.add(gift);
  if (foster) care.addFosterSlot();
  return { items, icons: rewardIcons({ ...items, ...(foster && { foster }) }) };
}

// --- the show --------------------------------------------------------------------------------------------

/**
 * What you just earned (and already have) flies to where it's kept.
 * @param {{x:number, y:number}} from  screen point (app/map/points.js)
 * @param {Record<string, number>} [items]  as Inventory.add gives them
 * @param {{stamp?:boolean, more?:object[], print?:{src:string, rect:DOMRect}|null}} [o]
 *   stamp: a new one; more: other things that fly along ({icon, count, target}); print: the photo you took
 * @returns {Promise<void>} when it has landed; only what has to come after it waits for that
 */
export function rewardFlow(from, xp, items = {}, { stamp = false, more = [], print = null } = {}) {
  const loot = [];
  if (xp) loot.push({ kind: 'xp', ...xpIcon(xp), target: 'profile' });
  for (const [id, n] of Object.entries(items)) loot.push({ kind: id === 'pollen' ? 'pollen' : 'item', icon: itemIcon(id), count: n, target: id === 'pollen' ? 'corner' : 'bag' });
  if (stamp) loot.push({ icon: 'ui:stamp', count: 1, target: 'bag' });
  loot.push(...more);
  return flight.launch(from, loot, { print, onLand: (target) => ({ profile: drawProfile, corner: drawPollen, bag: drawBagButton })[target]() });
}

// Tapping a button ends the show; so does a tap on the map (app/screens/actions.js).
document.getElementById('hud').addEventListener('click', () => flight.land(), true);

// Rewards: rolling drops, and the show when you earn something: it flies from where you got it to where it's kept (ui/flight.js),
// and the ring there fills as it lands. Nothing waits for that show: whatever you tap next ends it. A new level gets its card when
// all is quiet. Also keeps what the HUD shows of your bag current: film, XP, pollen.

import { CONFIG } from '../config.js';
import { dropsAtLevel } from '../core/inventory.js';
import { levelGift, levelProgress } from '../core/progress.js';
import { buzz } from '../ui/device.js';
import { itemIcon } from '../ui/format.js';
import { app, flight, hud, inventory, menus, movement, overlayOpen, progress } from './app.js';
import { later } from './feedback-queue.js';
import { refreshVisualState } from './places.js';

// --- progress and items → HUD -------------------------------------------------------------------

const SOON_MS = 300; // whatever you just got has taken off by then
const drawProfile = () => hud.setXp(progress.level, levelProgress(progress.total));
const drawBagButton = () => {
  hud.setPollen(inventory.count('pollen') / CONFIG.BLOOM.POLLEN);
  hud.setFilm(inventory.filmTotal);
};

/** Show what you have now, unless some of it is still on its way: then it shows when it lands. Also called now and then (main.js). */
export function drawHave() {
  if (flight.busy || overlayOpen()) return;
  drawProfile();
  drawBagButton();
}

let drawing;
function drawSoon() {
  clearTimeout(drawing);
  drawing = setTimeout(drawHave, SOON_MS);
}

progress.on('reward', ({ poi }) => {
  if (poi) {
    app.layer?.objects.celebrate(poi.id);
    refreshVisualState(poi);
  }
  buzz([30, 40, 60]);
});
progress.on('total', drawSoon);

// A new level pays its gift at once; its card comes later.
progress.on('level', ({ level }) => {
  const { icons } = payGift(levelGift(level, CONFIG.LEVEL_GIFTS));
  later(() => menus.levelUp(level, icons));
});
inventory.on('changed', () => {
  drawSoon();
  menus.refresh();
});

/** Roll a drop table for your level (core/inventory.js: better film turns into plain film below its level). */
export const dropsFor = (table) => dropsAtLevel(table, progress.level, CONFIG.ITEMS);

/** XP, and items ({film: 2}), as icons for a card: {icon, count}. */
export const xpIcon = (xp) => ({ icon: 'ui:star', count: xp });
export const rewardIcons = (items) => Object.entries(items).map(([id, count]) => ({ icon: itemIcon(CONFIG.ITEMS, id), count }));

/** Pay a gift: items, and maybe `foster`, a care slot. Returns the items that fitted in the bag, and the icons for its card. */
export function payGift({ foster = 0, ...gift }) {
  const items = inventory.add(gift);
  if (foster) movement.addFosterSlot();
  return { items, icons: rewardIcons({ ...items, ...(foster && { foster }) }) };
}

// --- where it starts: screen points of 3D objects --------------------------------------------------

/** Map-container point (from ThreeLayer) → viewport point; the screen centre if it isn't drawn. */
function toViewport(p) {
  const el = app.mapView?.map.getContainer();
  if (!p || !el) return { x: innerWidth / 2, y: innerHeight * 0.55 };
  const r = el.getBoundingClientRect();
  return { x: r.left + p.x, y: r.top + p.y };
}

/** Viewport position of a place or animal. */
export const screenPointOf = (id) => toViewport(app.layer?.objects.pointOf(id));
/** Viewport position of the buddy, of any 3D object we made (a signpost), of the avatar, or of a spot on the map. */
export const buddyPoint = () => toViewport(app.layer?.companions.buddyPoint());
export const objectPoint = (obj) => toViewport(app.layer?.screenOfObject(obj));
export const avatarPoint = () => toViewport(app.layer?.screenOfObject(app.layer.player.root, 3));
export const groundPoint = (lat, lng) => {
  const { x, z } = app.layer.toLocal(lat, lng);
  return toViewport(app.layer.screenOf(x, app.layer.elevationAt(lat, lng), z));
};

// --- the show --------------------------------------------------------------------------------------------

/**
 * What you just earned (and already have) flies to where it's kept.
 * @param {{x:number, y:number}} from  screen point
 * @param {Record<string, number>} [items]  as Inventory.add gives them
 * @param {{stamp?:boolean, more?:object[], print?:{src:string, rect:DOMRect}|null}} [o]
 *   stamp: a new one; more: other things that fly along ({icon, count, target}); print: the photo you took
 * @returns {Promise<void>} when it has landed; only what has to come after it waits for that
 */
export function rewardFlow(from, xp, items = {}, { stamp = false, more = [], print = null } = {}) {
  const loot = [];
  if (xp) loot.push({ kind: 'xp', ...xpIcon(xp), target: 'profile' });
  for (const [id, n] of Object.entries(items)) loot.push({ kind: id === 'pollen' ? 'pollen' : 'item', icon: itemIcon(CONFIG.ITEMS, id), count: n, target: 'bag' });
  if (stamp) loot.push({ icon: 'ui:stamp', count: 1, target: 'bag' });
  loot.push(...more);
  return flight.launch(from, loot, { print, onLand: (target) => (target === 'profile' ? drawProfile() : drawBagButton()) });
}

// Tapping a button ends the show; so does a tap on the map (app/map.js).
document.getElementById('hud').addEventListener('click', () => flight.land(), true);

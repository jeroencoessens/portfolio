// Rewards: rolling drops, reward bubbles flying from a 3D object into the bag and profile, and
// the level-up card once they land. Also keeps the HUD's XP ring and film count current.

import { CONFIG } from '../config.js';
import { rollDrops } from '../core/inventory.js';
import { buzz } from '../ui/bubbles.js';
import { app, bubbles, hud, inventory, menus, movement, progress } from './app.js';
import { refreshVisualState } from './places.js';

const FILMS = Object.entries(CONFIG.ITEMS).filter(([, it]) => it.film).map(([id]) => id);

/** Film of every kind together. */
export const filmTotal = () => FILMS.reduce((n, id) => n + inventory.count(id), 0);

// --- progress and items → HUD -------------------------------------------------------------------

progress.on('reward', ({ poi }) => {
  if (poi) {
    app.layer?.celebrate(poi.id);
    refreshVisualState(poi);
  }
  buzz([30, 40, 60]);
});
progress.on('total', ({ level, progress: f }) => hud.setXp(level, f));
let pendingLevel = 0;
progress.on('level', ({ level }) => (pendingLevel = level)); // shown after the reward bubbles land
inventory.on('changed', () => {
  hud.setFilm(filmTotal());
  menus.refresh();
});

/** Roll a drop table; items above your level (better film) turn into plain film instead. */
export function dropsFor(table) {
  const out = {};
  for (const [id, n] of Object.entries(rollDrops(table))) {
    const key = (CONFIG.ITEMS[id]?.minLevel || 0) > progress.level ? 'film' : id;
    out[key] = (out[key] || 0) + n;
  }
  return out;
}

/** Items as icons for a moment card: {film: 2} → [{icon, color, count}]. */
export const rewardIcons = (items) => Object.entries(items).map(([id, n]) => ({ icon: CONFIG.ITEMS[id].icon, color: CONFIG.ITEMS[id].color, count: n }));

// --- where bubbles start: screen points of 3D objects ----------------------------------------------

/** Map-container point (from ThreeLayer) → viewport point; the screen centre if it isn't drawn. */
function toViewport(p) {
  const el = app.mapView?.map.getContainer();
  if (!p || !el) return { x: innerWidth / 2, y: innerHeight * 0.55 };
  const r = el.getBoundingClientRect();
  return { x: r.left + p.x, y: r.top + p.y };
}

const mapSize = () => {
  const el = app.mapView?.map.getContainer();
  return el ? [el.clientWidth, el.clientHeight] : [innerWidth, innerHeight];
};

/** Viewport position of a place or animal. */
export const screenPointOf = (id) => toViewport(app.layer?.screenPoint(id, ...mapSize()));
/** Viewport position of the buddy, of any 3D object we made (a signpost), or of the avatar. */
export const buddyPoint = () => toViewport(app.layer?.buddyScreenPoint(...mapSize()));
export const objectPoint = (obj) => toViewport(app.layer?.objectScreenPoint(obj, ...mapSize()));
export const avatarPoint = () => toViewport(app.layer?.objectScreenPoint(app.layer?.player?.root, ...mapSize(), 3));

// --- the flow ----------------------------------------------------------------------------------------

/** XP flies into the profile, items into the bag; then a level-up card if one is due. */
export async function rewardFlow(from, xp, items = {}) {
  const list = [];
  if (xp) list.push({ kind: 'xp', count: xp, color: '#3ccf6b', target: 'profile' });
  for (const [id, n] of Object.entries(items)) list.push({ icon: CONFIG.ITEMS[id].icon, color: CONFIG.ITEMS[id].color, count: n, target: 'bag' });
  await bubbles.burst(from, list);
  if (pendingLevel) {
    const L = pendingLevel;
    pendingLevel = 0;
    const gift = inventory.add(CONFIG.LEVEL_UP_GIFT);
    const extra = [];
    // Every few levels: an extra (foster) care slot for rescued animals.
    if (L % CONFIG.MOVEMENT.CARE.FOSTER_PER_LEVELS === 0) {
      movement.addFosterSlot();
      extra.push({ icon: 'ui:hand-heart', color: '#ff6f91', count: '+1 care slot' });
    }
    await menus.levelUp(L, gift, extra);
  }
}

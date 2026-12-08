// Rewards: rolling drops, reward bubbles flying from a 3D object into the bag and profile, and
// the level-up card once they land. Also keeps the HUD's XP ring and film count current.

import { CONFIG } from '../config.js';
import { dropsAtLevel } from '../core/inventory.js';
import { buzz } from '../ui/bubbles.js';
import { FOSTER_LOOK, itemLook } from '../ui/format.js';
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
// A level up pays its gift at once (and a foster care slot every few levels); the card waits
// until the reward bubbles have landed (rewardFlow).
const levelCards = [];
progress.on('level', ({ level }) => {
  const gift = inventory.add(CONFIG.LEVEL_UP_GIFT);
  const extra = [];
  if (level % CONFIG.MOVEMENT.CARE.FOSTER_PER_LEVELS === 0) {
    movement.addFosterSlot();
    extra.push({ ...FOSTER_LOOK, count: '+1 care slot' });
  }
  levelCards.push({ level, gift, extra });
});
inventory.on('changed', () => {
  hud.setFilm(filmTotal());
  menus.refresh();
});

/** Roll a drop table for your level (core/inventory.js: better film turns into plain film below its level). */
export const dropsFor = (table) => dropsAtLevel(table, progress.level, CONFIG.ITEMS);

/** Items as icons for a moment card: {film: 2} → [{icon, color, count}]. */
export const rewardIcons = (items) => Object.entries(items).map(([id, n]) => ({ ...itemLook(CONFIG.ITEMS, id), count: n }));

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
  for (const [id, n] of Object.entries(items)) list.push({ ...itemLook(CONFIG.ITEMS, id), count: n, target: 'bag' });
  await bubbles.burst(from, list);
  while (levelCards.length) {
    const { level, gift, extra } = levelCards.shift();
    await menus.levelUp(level, gift, extra);
  }
}

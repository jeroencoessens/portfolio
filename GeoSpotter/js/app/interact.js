// Doing things: the bottom action button (Observe / Visit / Liberate), the observe flow, and
// rewards flying into the bag and profile (with a level-up card when one is due).

import { CONFIG } from '../config.js';
import { rollDrops } from '../core/inventory.js';
import { svgIcon } from '../data/icons.js';
import { SEASON_ICON, DAYLIGHT_ICON } from '../ui/menus.js';
import { buzz } from '../ui/rewards.js';
import { cap } from '../ui/format.js';
import { app, collection, filter, fx, game, inventory, menus, movement, observeUI, progress, spawnService, ui, view, world } from './app.js';
import { actionable, checkClears, kindOf, readyHere, refreshRoamers, zoneStatus } from './places.js';
import { bestFriends, calmFactor, fastHint, maybeRescue } from './walking.js';

const FILMS = Object.entries(CONFIG.ITEMS).filter(([, it]) => it.film).map(([id]) => id);
export const filmTotal = () => FILMS.reduce((n, id) => n + inventory.count(id), 0);

// Small icon per place kind, for the "what's in reach" pill.
const KIND_ICON = {
  captivity: 'ui:lock', exploitation: 'ui:eye', sanctuary: 'ui:heart', vegan: 'ui:sprout', forest: 'art:conifer',
  green: 'art:tree', water: 'ui:waves', wild: 'ui:mountain', fountain: 'ui:droplets',
};

// --- progress → HUD -----------------------------------------------------------------------------

progress.on('reward', ({ poi }) => {
  if (poi) {
    app.layer?.celebrate(poi.id);
    app.layer?.setPoiState(poi.id, { near: readyHere(poi), spent: progress.isSpent(poi), visited: progress.visitedFraction(poi) });
  }
  buzz([30, 40, 60]);
});
progress.on('total', ({ level, progress: f }) => ui.setXp(level, f));
let pendingLevel = 0;
progress.on('level', ({ level }) => (pendingLevel = level)); // shown after the reward bubbles land
inventory.on('changed', () => {
  ui.setFilm(filmTotal());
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

/** Viewport position of a place or animal (where reward bubbles come from). */
export const screenPointOf = (id) => toViewport(app.layer?.screenPoint(id, ...mapSize()));
/** Viewport position of the buddy, of any 3D object we made, or of the avatar. */
export const buddyPoint = () => toViewport(app.layer?.buddyScreenPoint(...mapSize()));
export const objectPoint = (obj) => toViewport(app.layer?.objectScreenPoint(obj, ...mapSize()));
export const avatarPoint = () => toViewport(app.layer?.objectScreenPoint(app.layer?.player?.root, ...mapSize(), 3));

/** Items as icons for a moment card: {film: 2} → [{icon, color, count}]. */
export const rewardIcons = (items) => Object.entries(items).map(([id, n]) => ({ icon: CONFIG.ITEMS[id].icon, color: CONFIG.ITEMS[id].color, count: n }));

/** XP flies into the profile, items into the bag; then a level-up card if one is due. */
export async function rewardFlow(from, xp, items = {}) {
  const bubbles = [];
  if (xp) bubbles.push({ kind: 'xp', count: xp, color: '#3ccf6b', target: 'profile' });
  for (const [id, n] of Object.entries(items)) bubbles.push({ icon: CONFIG.ITEMS[id].icon, color: CONFIG.ITEMS[id].color, count: n, target: 'bag' });
  await fx.burst(from, bubbles);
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

// --- what's in reach -----------------------------------------------------------------------------

/**
 * What's in reach: something you tapped (if still in reach), else the nearest thing with an
 * action waiting (wildlife or place), else any place in reach. null = nothing in reach.
 */
function focusInteraction() {
  const sel = view.selected;
  if (sel && performance.now() - sel.at < 15000 && game.isNear(sel.id) && game.pois.has(sel.id)) return game.pois.get(sel.id);
  view.selected = null;
  let best = null;
  let bestScore = Infinity;
  for (const id of game.nearIds) {
    const poi = game.pois.get(id);
    if (!poi) continue;
    const score = (game.distances.get(id) ?? Infinity) + (actionable(poi) ? 0 : 5000);
    if (score < bestScore) {
      best = poi;
      bestScore = score;
    }
  }
  return best;
}

/** Select something (as if tapped), so the next act() uses it. */
export const select = (id) => (view.selected = { id, at: performance.now() });

/** Too fast to observe? (GPS only: bikes, cars and trains don't count as a nature walk.) */
const tooFast = () => app.mode === 'gps' && filter.speedMps > CONFIG.SPAWNS.MAX_OBSERVE_SPEED_MPS;

const FAST_PILL = {
  run: { icon: 'ui:footprints', color: '#1f9e6e', name: 'Running · your km count' },
  bike: { icon: 'ui:bike', color: '#2fa8ef', name: 'Biking · half your km count' },
  vehicle: { icon: 'ui:hourglass', color: '#8a979e', name: 'Too fast · km paused' },
};

/** The bottom-centre pill + button: only when something is in reach (or you're moving fast). */
export function updateInteraction() {
  // Running or biking for a while: wildlife waits for walking pace, so say what still counts.
  const fast = fastHint();
  if (fast) {
    const f = FAST_PILL[fast];
    return ui.setInteraction({ key: `fast:${fast}`, artSvg: svgIcon(f.icon, { size: 18, color: '#fff' }), color: f.color, name: f.name });
  }
  const poi = focusInteraction();
  if (!poi) return ui.setInteraction(null);
  const film = filmTotal();
  if (poi.spawn) {
    const e = poi.spawn.entry;
    const action =
      film === 0
        ? { icon: 'ui:film', label: 'No film', style: 'observe', dim: true }
        : tooFast()
          ? { icon: 'ui:footprints', label: 'Slow down', style: 'observe', dim: true }
          : { icon: 'ui:camera', label: 'Observe', style: 'observe', cost: `${svgIcon('ui:film', { size: 14 })}1` };
    return ui.setInteraction({ key: poi.id, artSvg: svgIcon(`art:${e.art}`, { size: 20, color: '#fff' }), color: e.tint, name: poi.name, action });
  }
  const k = kindOf(poi);
  const state = progress.stateOf(poi);
  let action = null;
  if (state === 'open') action = { icon: k.action === 'Liberate' ? 'ui:lock-open' : 'ui:eye', label: k.action, style: 'bad' };
  else if (state === 'ready') action = { icon: 'ui:hand', label: 'Visit', style: 'stop' };
  else if (state === 'cooldown') action = { icon: 'ui:hourglass', label: `${Math.ceil(progress.cooldownLeft(poi) / 60000)} min`, style: 'stop', dim: true };
  let dots;
  if (k.nature) {
    const z = zoneStatus(poi);
    dots = z.cleared ? null : [z.visited, ...z.spawns].slice(0, 9);
  }
  ui.setInteraction({
    key: poi.id,
    artSvg: svgIcon(KIND_ICON[poi.kind] || 'ui:map-pin', { size: 18, color: '#fff' }),
    color: k.color,
    name: poi.name,
    dots: dots || undefined,
    action,
  });
}

// --- acting ------------------------------------------------------------------------------------

let acting = false;
/** True while an action (and its reward bubbles) is playing. */
export const isActing = () => acting;

/** The bottom action button (or a tap on something in reach): Observe / Visit / Liberate. */
export async function act() {
  const poi = focusInteraction();
  if (!poi || !game.isNear(poi.id) || acting || observeUI.isOpen || menus.isOpen) return;
  acting = true;
  try {
    if (poi.spawn) return await observe(poi);
    const k = kindOf(poi);
    const state = progress.stateOf(poi);
    if (state === 'open') {
      const xp = progress.act(poi);
      await rewardFlow(screenPointOf(poi.id), xp, inventory.add(dropsFor(k.drops)));
      if (k.action === 'Liberate') maybeRescue('liberated', poi); // always: one of its animals needs care
    } else if (state === 'ready') {
      const xp = progress.visit(poi);
      await rewardFlow(screenPointOf(poi.id), xp, inventory.add(dropsFor(k.drops)));
      if (poi.kind === 'sanctuary') maybeRescue('sanctuary', poi);
      checkClears();
    }
  } finally {
    acting = false;
  }
}

async function observe(poi) {
  if (tooFast()) return ui.toast('Slow down to a walk to observe.', { icon: 'ui:footprints', warn: true });
  if (!filmTotal()) return ui.toast('No film. Visit a stop for more.', { icon: 'ui:film', warn: true });
  const { entry } = poi.spawn;
  const res = await observeUI.open({ entry, known: poi.spawn.known, biomeLabel: CONFIG.BIOMES[poi.spawn.biome]?.label || 'wild', calm: calmFactor(entry) });
  if (res?.result !== 'observed') return;
  const ctx = world.ctx;
  const record = collection.observe(entry, poi.spawn, ctx);
  if (!record) return;
  if (bestFriends()) collection.tagWithBuddy(entry.id);
  // Rewards: base XP by rarity (×2 for a new species) + a bonus for the shot; pollen scales with the shot.
  const first = record.count === 1;
  const T = CONFIG.SNAP.TIERS[res.tier];
  const base = (CONFIG.SPAWNS.POINTS[entry.rarity] || 10) * (first ? 2 : 1);
  const xp = base + T.xp;
  const pollen = Math.round((CONFIG.SNAP.POLLEN[entry.rarity] || 25) * T.pollen);
  inventory.add({ pollen });
  progress.grant(poi, xp, first ? 'New species' : 'Observed');
  const B = CONFIG.BIOMES[poi.spawn.biome];
  const P = CONFIG.ITEMS.pollen;
  const closed = new Promise((resolve) => (observeUI.onClosed = resolve));
  observeUI.reveal({
    entry,
    record,
    first,
    tier: res.tier,
    rewards: [
      { icon: 'ui:star', label: first ? 'New species (×2)' : 'Observation', value: `+${base} XP`, color: '#3ccf6b' },
      { icon: 'ui:camera', label: T.label, value: `+${T.xp} XP`, color: T.color },
      { icon: P.icon, label: P.label, value: `+${pollen}`, color: P.color },
    ],
    chips: [
      B && { icon: B.icon, label: B.label },
      { icon: SEASON_ICON[ctx.season], label: cap(ctx.season) },
      { icon: DAYLIGHT_ICON[ctx.daylight], label: cap(ctx.daylight) },
    ].filter(Boolean),
  });
  spawnService.dirty = true; // drop the observed one (and turn same-species models "known")
  refreshRoamers();
  await closed;
  await rewardFlow(screenPointOf(poi.id), xp, { pollen });
  checkClears();
}

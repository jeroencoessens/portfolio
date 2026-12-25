// What the HUD shows (ui/hud.js draws it):
//   • the sign at the bottom: only when something is in reach (or while you run or bike, what still counts)
//   • your buddy on the profile button, and on the bag how many things wait in it
// Also decides what "the thing in reach" is, which the sign acts on.

import { CONFIG } from '../config.js';
import { HUE_OF } from '../data/theme.js';
import { WORDS } from '../data/words.js';
import { say } from '../ui/format.js';
import { app, game, hud, inventory, movement, progress, view } from './app.js';
import { actionable, kindOf } from './places.js';
import { zoneStatus } from './clearing.js';
import { buddyEntry, buddyMood } from './buddy.js';
import { rescueWaiting } from './care.js';
import { speedNow } from './location.js';
import { fastHint } from './walking.js';

const W = WORDS.hud;

/**
 * What's in reach: something you tapped (if still in reach), else the nearest thing with an
 * action waiting (wildlife or place), else any place in reach. null = nothing in reach.
 */
export function focusInteraction() {
  const sel = view.selected;
  if (sel && performance.now() - sel.at < 15000 && game.isNear(sel.id) && game.pois.has(sel.id)) return game.pois.get(sel.id);
  view.selected = null;
  let best = null;
  let bestScore = Infinity;
  for (const id of game.nearIds) {
    const poi = game.pois.get(id);
    const score = game.distances.get(id) + (actionable(poi) ? 0 : 5000);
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
export const tooFast = () => app.mode === 'gps' && speedNow() > CONFIG.SPAWNS.MAX_OBSERVE_SPEED_MPS;

const FAST = {
  run: { art: 'ui:footprints', hue: 'leaf', name: W.run },
  bike: { art: 'ui:bike', hue: 'sky', name: W.bike },
  vehicle: { art: 'ui:hourglass', hue: 'grape', name: W.vehicle },
};

/** The sign at the bottom. Called a few times a second. */
export function updateInteraction() {
  // Running or biking for a while: wildlife waits for walking pace, so say what still counts.
  const fast = fastHint();
  if (fast) return hud.setInteraction({ key: `fast:${fast}`, ...FAST[fast] });
  const poi = focusInteraction();
  if (!poi) return hud.setInteraction(null);
  hud.setInteraction({ key: poi.id, ...(poi.spawn ? wildlife(poi) : place(poi)) });
}

/** An animal or a plant: take its picture, if you have film and don't rush by. Its colour is its look's, like its ring on the map. */
function wildlife({ name, spawn }) {
  const film = inventory.filmTotal;
  const act = !film ? W.noFilm : tooFast() ? W.slowDown : W.photograph;
  const can = act === W.photograph;
  const cost = can && film <= CONFIG.FILM.LOW ? { icon: 'ui:film', text: String(film) } : undefined;
  return { art: `art:${spawn.entry.art}`, own: spawn.tint || spawn.entry.tint, name, act, can, cost };
}

/** A place: visit it, free who's there, or wait until it's ready again. */
function place(poi) {
  const k = kindOf(poi);
  const state = progress.stateOf(poi);
  const heart = rescueWaiting(poi) ? { icon: 'ui:hand-heart' } : undefined;
  const zone = k.nature && zoneStatus(poi);
  const it = {
    art: k.icon,
    hue: HUE_OF.kind[poi.kind],
    name: k.symbolic ? say(W.symbol, poi.name) : poi.name,
    dots: zone && !zone.cleared ? [zone.visited, ...zone.spawns].slice(0, 9) : undefined,
  };
  if (state === 'open') return { ...it, act: k.action, can: true, cost: heart };
  if (state === 'cooldown') return { ...it, act: say(W.minutes, Math.ceil(progress.cooldownLeft(poi) / 60000)) };
  if (state !== 'ready') return it;
  // One tap per stop. With several in reach, show how many are waiting.
  const waiting = [...game.nearIds].map((id) => game.pois.get(id)).filter((q) => !q.spawn && progress.stateOf(q) === 'ready').length;
  return { ...it, act: W.visit, can: true, cost: heart || (waiting > 1 ? { text: `×${waiting}` } : undefined) };
}

/** Your buddy in your profile; on the bag how many things wait in it: animals that can go home, and rolls to open. */
export function refreshBadges() {
  const e = buddyEntry();
  hud.setBuddy(e ? { art: e.art, mood: buddyMood() } : null);
  hud.setTodo(movement.readyCount + inventory.count('roll'));
}

// What the HUD shows (ui/hud.js draws it):
//   • the bottom-centre pill + action button: only when something is in reach (or while you run
//     or bike, what still counts)
//   • the badges: buddy on the profile button, weekly-goal pips, rescued animals ready to go home
// Also decides what "the thing in reach" is, which the action button acts on.

import { CONFIG } from '../config.js';
import { svgIcon } from '../data/icons.js';
import { app, filter, game, hud, movement, progress, view } from './app.js';
import { actionable, kindOf } from './places.js';
import { zoneStatus } from './clearing.js';
import { buddyEntry, buddyMood } from './buddy.js';
import { rescueWaiting } from './care.js';
import { filmTotal } from './rewards.js';
import { fastHint } from './walking.js';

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
export const tooFast = () => app.mode === 'gps' && filter.speedMps > CONFIG.SPAWNS.MAX_OBSERVE_SPEED_MPS;

const FAST_PILL = {
  run: { icon: 'ui:footprints', color: '#1f9e6e', name: 'Running · your km count' },
  bike: { icon: 'ui:bike', color: '#2fa8ef', name: 'Biking · half your km count' },
  vehicle: { icon: 'ui:hourglass', color: '#8a979e', name: 'Too fast · km paused' },
};

/** The bottom-centre pill + button. Called a few times a second. */
export function updateInteraction() {
  // Running or biking for a while: wildlife waits for walking pace, so say what still counts.
  const fast = fastHint();
  if (fast) {
    const f = FAST_PILL[fast];
    return hud.setInteraction({ key: `fast:${fast}`, artSvg: svgIcon(f.icon, { size: 18, color: '#fff' }), color: f.color, name: f.name });
  }
  const poi = focusInteraction();
  if (!poi) return hud.setInteraction(null);
  if (poi.spawn) {
    const e = poi.spawn.entry;
    // Animals are observed (the full photo game); plants, trees and fungi are studied (the calm mode).
    const plant = CONFIG.SNAP.PLANT.GROUPS.includes(e.group);
    const action =
      filmTotal() === 0
        ? { icon: 'ui:film', label: 'No film', style: 'observe', dim: true }
        : tooFast()
          ? { icon: 'ui:footprints', label: 'Slow down', style: 'observe', dim: true }
          : { icon: plant ? 'ui:leaf' : 'ui:camera', label: plant ? 'Study' : 'Observe', style: 'observe', cost: `${svgIcon('ui:film', { size: 14 })}1` };
    return hud.setInteraction({ key: poi.id, artSvg: svgIcon(`art:${e.art}`, { size: 20, color: '#fff' }), color: e.tint, name: poi.name, action });
  }
  const k = kindOf(poi);
  const state = progress.stateOf(poi);
  const heart = rescueWaiting(poi) ? svgIcon('ui:hand-heart', { size: 16 }) : '';
  let action = null;
  if (state === 'open') action = { icon: k.action === 'Liberate' ? 'ui:lock-open' : 'ui:eye', label: k.action, style: 'bad', cost: heart || undefined };
  else if (state === 'ready') {
    // Quick claim: one tap per stop. With several in reach, show how many are waiting.
    const waiting = [...game.nearIds].filter((id) => {
      const q = game.pois.get(id);
      return q && !q.spawn && progress.stateOf(q) === 'ready';
    }).length;
    action = { icon: 'ui:hand', label: 'Visit', style: 'stop', cost: heart || (waiting > 1 ? `×${waiting}` : undefined) };
  } else if (state === 'cooldown') action = { icon: 'ui:hourglass', label: `${Math.ceil(progress.cooldownLeft(poi) / 60000)} min`, style: 'stop', dim: true };
  let dots;
  if (k.nature) {
    const z = zoneStatus(poi);
    dots = z.cleared ? null : [z.visited, ...z.spawns].slice(0, 9);
  }
  hud.setInteraction({
    key: poi.id,
    artSvg: svgIcon(k.icon || 'ui:map-pin', { size: 18, color: '#fff' }),
    color: k.color,
    name: poi.name,
    dots: dots || undefined,
    action,
  });
}

/** Buddy badge + weekly pips on the profile button, care badge on the bag. */
export function refreshBadges() {
  const e = buddyEntry();
  hud.setBuddyBadge(e ? { art: e.art, tint: e.tint, mood: buddyMood() } : null);
  hud.setWeekPips(movement.weekReached.length, CONFIG.MOVEMENT.WEEKLY_KM.length);
  hud.setCareBadge(movement.readyCount);
}

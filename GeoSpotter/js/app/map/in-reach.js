// What's in reach and gets the action button.

import { game, view } from '../app.js';
import { actionable } from './world-objects.js';

const SELECTED_MS = 15000; // what you tapped comes first for this long
const NOTHING_TO_DO_M = 5000; // something with nothing to do comes after everything else

/** Something you tapped (if still in reach), else the nearest thing with an action waiting, else anything in reach. null = nothing. */
export function thingInReach() {
  const sel = view.selected;
  if (sel && performance.now() - sel.at < SELECTED_MS && game.isNear(sel.id)) return game.pois.get(sel.id);
  view.selected = null;
  let best = null;
  let bestScore = Infinity;
  for (const id of game.nearIds) {
    const poi = game.pois.get(id);
    const score = game.distances.get(id) + (actionable(poi) ? 0 : NOTHING_TO_DO_M);
    if (score < bestScore) {
      best = poi;
      bestScore = score;
    }
  }
  return best;
}

/** Select something (as if tapped), so the next act() uses it. */
export const select = (id) => (view.selected = { id, at: performance.now() });

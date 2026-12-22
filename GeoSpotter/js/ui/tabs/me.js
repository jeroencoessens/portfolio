// Profile → Me: level, XP to the next level, and your stats across every feature.

import { xpForLevel } from '../../core/progress.js';
import { livesIn } from '../../core/spawns.js';
import { km } from '../format.js';
import { stat } from './parts.js';

/** @param {{progress, movement, collection, passport, catalog:object[], ctx:object}} d */
export function renderMe(el, { progress, movement, collection, passport, catalog, ctx = {} }) {
  const xp = progress.total;
  const L = progress.level;
  const a = xpForLevel(L);
  const b = xpForLevel(L + 1);
  const s = progress.stats;
  const inRealm = catalog.filter((e) => livesIn(e, ctx.realm));
  const found = inRealm.filter((e) => collection.has(e.id)).length;
  el.innerHTML = `
    <div class="level-card">
      <div class="level-num"><span>Level</span><b>${L}</b></div>
      <div class="level-bar"><i style="width:${Math.round(((xp - a) / (b - a)) * 100)}%"></i></div>
      <p>${xp - a} / ${b - a} XP to level ${L + 1}</p>
    </div>
    <div class="stats">
      ${stat('ui:sticker', `${found}/${inRealm.length}`, 'species here')}
      ${stat('ui:eye', s.observed || 0, 'observations')}
      ${stat('ui:stamp', passport.placeCount, 'places stamped')}
      ${stat('ui:hand', s.visited || 0, 'stops visited')}
      ${stat('ui:paw-print', s.cleared || 0, 'areas cleared')}
      ${stat('ui:lock-open', s.acted || 0, 'liberated')}
      ${stat('ui:heart', s.released || 0, 'released')}
      ${stat('ui:footprints', km(movement.data.totalM), 'walked')}
      ${stat('ui:route', km(movement.weekM()), 'this week')}
      ${stat('ui:medal', movement.data.badges.length, 'badges')}
      ${stat('ui:map', passport.areaCount, 'areas stamped')}
    </div>`;
}

// Profile → Me: your level, and how far you are with everything else.

import { xpForLevel } from '../../core/progress.js';
import { regionProgress } from '../../core/field-guide.js';
import { km } from '../format.js';
import { drawPage } from '../page.js';
import { counted, headCard, stat } from './parts.js';

/** @param {{cfg, progress, movement, collection, passport, catalog:object[], ctx:object}} d */
export function renderMe(el, { cfg, progress, movement, collection, passport, catalog, ctx }) {
  const L = progress.level;
  const from = xpForLevel(L);
  const need = xpForLevel(L + 1) - from;
  const got = progress.total - from;
  const s = progress.stats;
  const [here] = regionProgress([ctx.realm], { catalog, groups: cfg.GROUPS, collection });
  const { photos, looks, shinies } = collection.totals;
  const group = (title, stats) => `<h3>${title}</h3><div class="stats">${stats.join('')}</div>`;
  drawPage(el, `
    ${headCard({
      color: 'var(--green)',
      share: got / need,
      mark: L,
      title: `Level ${L}`,
      sub: `${(need - got).toLocaleString()} XP to level ${L + 1}`,
      facts: [['ui:star', `${counted(progress.total, 'XP', 'XP')} in all`]],
    })}
    ${group('Wildlife', [
      stat('ui:globe', `${here.met}/${here.total}`, 'species in this region'),
      stat('ui:camera', photos, 'photos'),
      stat('ui:photos', looks, 'looks'),
      stat('ui:sparkles', shinies, 'shinies'),
      stat('ui:paw-print', s.cleared || 0, 'areas cleared'),
    ])}
    ${group('Animals helped', [
      stat('ui:lock-open', s.acted || 0, 'places liberated'),
      stat('ui:hand-heart', movement.data.care.patients.length, 'in your care'),
      stat('ui:sprout', s.released || 0, 'released'),
    ])}
    ${group('Out and about', [
      stat('ui:footprints', km(movement.data.totalM), 'walked'),
      stat('ui:route', km(movement.weekM()), 'this week'),
      stat('ui:medal', movement.data.badges.length, 'badges'),
      stat('ui:hand', s.visited || 0, 'stops visited'),
      stat('ui:stamp', passport.placeCount, 'places stamped'),
      stat('ui:map', passport.areaCount, 'areas stamped'),
    ])}`);
}

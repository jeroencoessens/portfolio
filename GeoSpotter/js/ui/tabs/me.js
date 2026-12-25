// Profile → Me: your level and what comes with the next one, and six numbers, each a way to the page that's about it.

import { levelGift, xpForLevel } from '../../core/progress.js';
import { regionProgress } from '../../core/field-guide.js';
import { svgIcon } from '../../data/icons.js';
import { km } from '../format.js';
import { drawPage } from '../page.js';
import { hero, rewardIcons } from './parts.js';

/**
 * @param {{cfg, progress, movement, collection, passport, catalog:object[], ctx:object}} d
 * @param {{go:(menu:string, tab:string)=>void}} on
 */
export function renderMe(el, { cfg, progress, movement, collection, passport, catalog, ctx }, on) {
  const L = progress.level;
  const from = xpForLevel(L);
  const need = xpForLevel(L + 1) - from;
  const got = progress.total - from;
  const [here] = regionProgress([ctx.realm], { catalog, groups: cfg.GROUPS, collection });
  const { photos, atEase } = collection.totals;
  const tile = (icon, color, value, label, go) =>
    `<button type="button" class="tile" style="--c:${color}" data-go="${go}">${svgIcon(icon, { size: 27 })}<b>${value}</b><span>${label}</span></button>`;
  drawPage(el, `
    ${hero({
      color: 'var(--green)',
      share: got / need,
      mark: `<small>Level</small>${L}`,
      title: `${(need - got).toLocaleString()} XP to go`,
      sub: rewardIcons(cfg, levelGift(L + 1, cfg.LEVEL_GIFTS)),
    })}
    <div class="tiles">
      ${tile('ui:globe', 'var(--violet)', `${here.met}/${here.total}`, 'species here', 'bag/collection')}
      ${tile('ui:camera', 'var(--ink)', photos, 'photos', 'bag/collection')}
      ${tile('ui:heart', 'var(--green)', atEase, 'at ease', 'bag/collection')}
      ${tile('ui:sprout', 'var(--rose)', progress.stats.released || 0, 'set free', 'bag/care')}
      ${tile('ui:footprints', 'var(--accent)', km(movement.data.totalM), 'walked', 'profile/walks')}
      ${tile('ui:stamp', '#c0392b', passport.placeCount, passport.placeCount === 1 ? 'place' : 'places', 'bag/stamps')}
    </div>`)?.addEventListener('click', (e) => {
    const { go } = e.target.closest('button')?.dataset || {};
    if (go) on.go(...go.split('/'));
  });
}

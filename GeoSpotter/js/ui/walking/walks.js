// Profile → Walks: this week and its goals. Folded in: this month day by day, the badges for how far you've come, in all and in each biome,
// and what counts.

import { CONFIG } from '../../config.js';
import { svgIcon } from '../../data/screens/icons.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { dayKey } from '../../core/base/days.js';
import { metresToRoll } from '../../core/walking/movement.js';
import { WORDS } from '../../data/screens/words.js';
import { cap, esc, km, say } from '../base/format.js';
import { bar, facts, fold, gifts, pebble } from '../base/pieces.js';

const W = WORDS.walks;

/** This month, Monday first: a darker day is a longer walk, a star a really long one. */
function calendar(days, now, { CALENDAR_KM, LONG_WALK_KM }) {
  const [y, m] = [now.getFullYear(), now.getMonth()];
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const cells = Array.from({ length: lead }, () => '<span></span>');
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const walked = days[dayKey(new Date(y, m, d))] || 0;
    const shade = walked && 1 + CALENDAR_KM.filter((k) => walked >= k * 1000).length;
    cells.push(`<span class="day l${shade}${d === now.getDate() ? ' today' : ''}${d > now.getDate() ? ' later' : ''}" title="${d}${walked ? `: ${km(walked)}` : ''}">${walked >= LONG_WALK_KM * 1000 ? svgIcon('ui:star', { size: 18 }) : d}</span>`);
  }
  return `<div class="cal">${cells.join('')}</div>`;
}

export function walksPage({ movement }) {
  const M = CONFIG.MOVEMENT;
  const D = movement.data;
  const reached = movement.weekReached();
  const weekM = movement.weekM();
  const now = new Date();
  const todayM = movement.todayM();
  const most = M.WEEKLY_KM.at(-1);
  const biomes = Object.entries(D.biomes).sort((a, b) => b[1] - a[1]);
  const badge = (icon, text, on, hue) => `<li class="${on ? 'on' : ''}">${pebble(icon, { hue, size: 30 })}${text}</li>`;

  return `
    <div class="card">
      <p class="lead"><b class="huge">${km(weekM)}</b>${W.week}</p>
      ${bar(weekM / (most * 1000), W.week)}
      <ol class="columns week-goals">${M.WEEKLY_KM.map((g) => `<li class="${reached.includes(g) ? 'on' : ''}"><b>${g} km</b>${gifts(M.WEEKLY_REWARDS[g])}</li>`).join('')}</ol>
      ${facts([
        todayM > 0 && ['ui:footprints', say(W.today, km(todayM))],
        ['ui:canister', say(W.roll, km(metresToRoll(D, M)))],
      ])}
    </div>
    ${fold('month', cap(esc(now.toLocaleDateString(undefined, { month: 'long' }))), calendar(D.days, now, M))}
    ${fold('badges', W.badges, `<p>${say(W.total, km(D.totalM))}</p><ul class="badges">
      ${M.BADGES_KM.map((k) => badge('ui:medal', `${k} km`, D.badges.includes(`km${k}`), 'gold')).join('')}
      ${biomes.map(([b, m]) => badge(CONFIG.BIOMES[b].icon, km(m), D.badges.includes(`biome:${b}`), HUE_OF.biome[b])).join('')}
    </ul>`)}
    ${fold('counts', W.how, `<p>${W.counts}</p>`)}`;
}

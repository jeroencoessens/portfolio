// Profile → Walks: today / week / total, weekly goals, this month's calendar, badges, distance per biome.

import { svgIcon } from '../../data/icons.js';
import { dayKey } from '../../core/movement.js';
import { metresToRoll } from '../../core/rolls.js';
import { esc, km } from '../format.js';
import { drawPage } from '../page.js';
import { clamp01, headCard, rewardIcons } from './parts.js';

/** @param {{cfg, movement}} d */
export function renderWalks(el, { cfg, movement }) {
  const M = cfg.MOVEMENT;
  const D = movement.data;
  const goals = M.WEEKLY_KM;
  const reached = movement.weekReached();
  const weekM = movement.weekM();
  const maxM = goals[goals.length - 1] * 1000;

  // This month, Monday first. Shade = distance; a star = a long walk.
  const now = new Date();
  const y = now.getFullYear();
  const mo = now.getMonth();
  const lead = (new Date(y, mo, 1).getDay() + 6) % 7;
  const daysIn = new Date(y, mo + 1, 0).getDate();
  let out = 0;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span></span>');
  for (let d = 1; d <= daysIn; d++) {
    const m = D.days[dayKey(new Date(y, mo, d))] || 0;
    if (m > 0) out++;
    const shade = m && 1 + M.CALENDAR_KM.filter((k) => m >= k * 1000).length;
    const long = m >= M.LONG_WALK_KM * 1000;
    cells.push(`<span class="d l${shade}${d === now.getDate() ? ' today' : ''}" title="${m ? km(m) : ''}">${d}${long ? '<i>★</i>' : ''}</span>`);
  }
  const month = now.toLocaleDateString(undefined, { month: 'long' });

  const biomes = Object.entries(D.biomes).sort((a, b) => b[1] - a[1]);
  const top = biomes[0]?.[1] || 1;

  drawPage(el, `
    ${headCard({
      color: 'var(--violet)',
      share: weekM / maxM,
      mark: svgIcon('ui:footprints', { size: 28 }),
      title: `${km(weekM)} this week`,
      sub: `${km(movement.todayM())} today`,
      facts: [
        ['ui:route', `${km(D.totalM)} in all`],
        ['ui:canister', `a lost roll of film in ${km(metresToRoll(D, M))}`],
      ],
    })}
    <h3>Weekly goals <span>Monday to Sunday</span></h3>
    <div class="week-track"><i style="width:${(clamp01(weekM / maxM) * 100).toFixed(1)}%"></i>${goals
      .map((g) => `<b class="${reached.includes(g) ? 'on' : ''}" style="left:${((g * 1000) / maxM) * 100}%"></b>`)
      .join('')}</div>
    <ul class="goals">${goals
      .map((g) => `<li class="${reached.includes(g) ? 'on' : ''}">${svgIcon(reached.includes(g) ? 'ui:check' : 'ui:route', { size: 18 })}<b>${g} km</b><span class="goal-gifts">${rewardIcons(cfg, M.WEEKLY_REWARDS[g])}</span></li>`)
      .join('')}</ul>
    <h3>${esc(month)} <span>${out} ${out === 1 ? 'day' : 'days'} out</span></h3>
    <div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((h) => `<b>${h}</b>`).join('')}${cells.join('')}</div>
    <h3>Distance badges</h3>
    <div class="badges">${M.BADGES_KM.map(
      (k) => `<span class="badge${D.badges.includes(`km${k}`) ? ' on' : ''}">${svgIcon('ui:medal', { size: 22 })}<b>${k} km</b></span>`
    ).join('')}</div>
    ${
      biomes.length
        ? `<h3>Walked per biome <span>badge at ${M.BIOME_BADGE_KM} km</span></h3><ul class="bars">${biomes
            .map(([b, m]) => {
              const B = cfg.BIOMES[b];
              const badge = D.badges.includes(`biome:${b}`);
              return `<li>${svgIcon(B.icon, { size: 16 })}<span>${esc(B.label)}</span><i style="width:${Math.max(4, (m / top) * 100)}%;background:${B.color}"></i><em>${badge ? svgIcon('ui:medal', { size: 14, color: 'var(--amber)' }) : ''}${km(m)}</em></li>`;
            })
            .join('')}</ul>`
        : ''
    }
    <p class="muted">Distance counts while the game is open: walking and running fully, biking half, vehicles not at all. Counting with the game closed needs the phone app.</p>`);
}

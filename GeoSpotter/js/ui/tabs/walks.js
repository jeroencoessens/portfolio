// Profile → Walks: this week and its goals, this month day by day, and the badges for how far you've come, in all and in each biome.

import { svgIcon } from '../../data/icons.js';
import { dayKey } from '../../core/movement.js';
import { metresToRoll } from '../../core/rolls.js';
import { esc, km } from '../format.js';
import { drawPage } from '../page.js';
import { goals, hero, rewardIcons } from './parts.js';

const STARTING_M = 1000; // until you've walked this much, it says how it counts

/** This month, Monday first: a darker day is a longer walk, a star a really long one. */
function calendar(days, now, { CALENDAR_KM, LONG_WALK_KM }) {
  const [y, m] = [now.getFullYear(), now.getMonth()];
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const cells = Array.from({ length: lead }, () => '<span></span>');
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const walked = days[dayKey(new Date(y, m, d))] || 0;
    const shade = walked && 1 + CALENDAR_KM.filter((k) => walked >= k * 1000).length;
    cells.push(`<span class="d l${shade}${d === now.getDate() ? ' today' : ''}${d > now.getDate() ? ' later' : ''}" title="${d}${walked ? `: ${km(walked)}` : ''}">${walked >= LONG_WALK_KM * 1000 ? svgIcon('ui:star', { size: 17 }) : ''}</span>`);
  }
  return `<div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((h) => `<b>${h}</b>`).join('')}${cells.join('')}</div>`;
}

/** @param {{cfg, movement}} d */
export function renderWalks(el, { cfg, movement }) {
  const M = cfg.MOVEMENT;
  const D = movement.data;
  const reached = movement.weekReached();
  const weekM = movement.weekM();
  const next = (M.WEEKLY_KM.find((g) => !reached.includes(g)) || M.WEEKLY_KM.at(-1)) * 1000;
  const now = new Date();
  const todayM = movement.todayM();
  const [number, unit] = km(weekM).split(' ');
  const biomes = Object.entries(D.biomes).sort((a, b) => b[1] - a[1]);

  drawPage(el, `
    ${hero({
      color: 'var(--violet)',
      share: weekM / next,
      mark: `${number}<small>${unit}</small>`,
      title: 'This week',
      sub: `${todayM ? `<i>${svgIcon('ui:footprints', { size: 18 })}${km(todayM)} today</i>` : ''}<i>${svgIcon('ui:canister', { size: 18, color: cfg.ITEMS.roll.color })}in ${km(metresToRoll(D, M))}</i>`,
    })}
    ${goals(M.WEEKLY_KM.map((g) => ({ mark: reached.includes(g) ? svgIcon('ui:check', { size: 27 }) : `${g}<small>km</small>`, under: rewardIcons(cfg, M.WEEKLY_REWARDS[g]), on: reached.includes(g) })), 'var(--violet)')}
    ${D.totalM < STARTING_M ? '<p class="muted">Counts while the game is open, by bike half.</p>' : ''}
    <h3>${esc(now.toLocaleDateString(undefined, { month: 'long' }))}</h3>
    ${calendar(D.days, now, M)}
    <h3>${D.totalM ? `${km(D.totalM)} in all` : 'In all'}</h3>
    ${goals(M.BADGES_KM.map((k) => ({ mark: svgIcon('ui:medal', { size: 27 }), under: `${k} km`, on: D.badges.includes(`km${k}`) })), 'var(--amber)')}
    ${biomes.length ? `<div class="biome-badges">${goals(biomes.map(([b, m]) => {
      const { icon, color, label } = cfg.BIOMES[b];
      return { mark: svgIcon(icon, { size: 25, title: label }), under: km(m), on: D.badges.includes(`biome:${b}`), share: m / (M.BIOME_BADGE_KM * 1000), color };
    }), '')}</div>` : ''}`);
}

// Small pieces shared by the menu tabs.

import { svgIcon } from '../../data/icons.js';

export const clamp01 = (f) => Math.min(1, Math.max(0, f || 0));

/** A progress ring (SVG) with content laid on top by CSS (.ring-wrap > span). */
export function ring(fraction, color, size = 64) {
  const r = 26;
  const len = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 60 60" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="30" cy="30" r="${r}" class="ring-track"/>
    <circle cx="30" cy="30" r="${r}" class="ring-fill" style="stroke:${color};stroke-dasharray:${len.toFixed(1)};stroke-dashoffset:${(len * (1 - clamp01(fraction))).toFixed(1)}"/>
  </svg>`;
}

/** A stat tile: icon, value, label. */
export const stat = (icon, value, label) => `<div class="stat">${svgIcon(icon, { size: 22 })}<b>${value}</b><span>${label}</span></div>`;

/** Reward icons for a drop table like {film: 10, berry: 3, foster: 1}. */
export function rewardIcons(cfg, rewards) {
  return Object.entries(rewards)
    .map(([id, n]) => {
      const it = id === 'foster' ? { icon: 'ui:hand-heart', color: '#ff6f91' } : cfg.ITEMS[id] || {};
      return `<span>${svgIcon(it.icon || 'ui:gift', { size: 16, color: it.color })}${n}</span>`;
    })
    .join('');
}

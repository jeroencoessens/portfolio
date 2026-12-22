// The sticker book (field guide): every species your region can offer, grouped, with the
// ones you've observed in colour and the rest as grey slots with a hint of where and when
// to look. "Here & now" lists what can appear right now (this season and time of day), so
// empty slots become a reason to go for a walk somewhere specific. Each found species shows
// its five colour skins as dots (filled once met) and a shiny star (core/skins.js). Farm animals have
// their own page part: you meet them by rescuing them, so they get no "here & now", skins or photos.
// Bag → Stickers (rendered by ui/menus.js).

import { svgIcon } from '../../data/icons.js';
import { esc, cap } from '../format.js';
import { REALM_NAMES } from '../../data/world-labels.js';
import { SEASONS } from '../../core/world.js';
import { livesIn } from '../../core/spawns.js';
import { groupHas, groupLabel } from '../../core/groups.js';
import { skinTint } from '../../core/skins.js';

export class StickerBook {
  /** @param {{cfg:object, collection:import('../core/collection.js').Collection, container:HTMLElement}} o */
  constructor({ cfg, collection, container }) {
    this.cfg = cfg;
    this.collection = collection;
    this.catalog = [];
    this.filter = 'now';
    this.el = container;
    this.el.innerHTML = `
      <p class="guide-sub" data-g="sub"></p>
      <div class="chips-row" role="tablist" aria-label="Show">
        <button type="button" class="chip-btn" role="tab" data-filter="now">${svgIcon('ui:eye', { size: 15 })}Here &amp; now</button>
        <button type="button" class="chip-btn" role="tab" data-filter="region">${svgIcon('ui:globe', { size: 15 })}This region</button>
        <button type="button" class="chip-btn" role="tab" data-filter="found">${svgIcon('ui:sticker', { size: 15 })}Found</button>
      </div>
      <div class="guide-body" data-g="body"></div>`;
    this.el.querySelectorAll('[data-filter]').forEach((b) =>
      b.addEventListener('click', () => {
        this.filter = b.dataset.filter;
        this.render(this.ctx);
      })
    );
  }

  setCatalog(catalog) {
    this.catalog = catalog;
  }

  /** Five skin dots in each skin's colour (filled once met) and a star for a shiny. */
  #looks(e) {
    const K = this.cfg.SKINS;
    const met = this.collection.skinsOf(e.id);
    const shiny = this.collection.shinyOf(e.id) !== null;
    const dots = K.LIST.map((k) => {
      const got = met.includes(k.id);
      return `<i class="skin-dot${got ? ' got' : ''}" style="--c:${skinTint(e.tint, k.id, false, K)}" title="${esc(k.label)}${got ? '' : ': not met yet'}"></i>`;
    }).join('');
    const star = `<i class="skin-shiny${shiny ? ' got' : ''}" title="${shiny ? 'Shiny met' : 'Shiny: not met yet'}">★</i>`;
    return `<span class="tile-looks" aria-label="Looks: ${met.length} of ${K.LIST.length}${shiny ? ', and a shiny' : ''}">${dots}${star}</span>`;
  }

  #isFarmed = (e) => groupHas(this.cfg.GROUPS, e, 'farmed');

  /** Where to find a species you haven't met. */
  #hint(e) {
    if (this.#isFarmed(e)) {
      const kinds = Object.values(this.cfg.POI_KINDS).filter((k) => k.animals?.includes(e.id));
      return `Rescue one: ${kinds.map((k) => k.label.toLowerCase()).slice(0, 2).join(', ')}`;
    }
    const B = this.cfg.BIOMES;
    const where = e.biomes.map((b) => B[b]?.label || b).slice(0, 3).join(', ');
    const when = e.seasons.length === 4 ? 'all year' : SEASONS.filter((s) => e.seasons.includes(s)).map(cap).join(', ');
    const time = e.time.length === 3 ? '' : ` · ${e.time.map(cap).join(' & ')}`;
    return `${where} · ${when}${time}`;
  }

  render(ctx = {}) {
    this.ctx = ctx;
    const col = this.collection;
    const q = (k) => this.el.querySelector(`[data-g="${k}"]`);
    this.el.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.filter === this.filter)));

    const inRealm = this.catalog.filter((e) => livesIn(e, ctx.realm));
    const farmed = this.catalog.filter(this.#isFarmed); // live nowhere in the wild
    let list = [...inRealm, ...farmed];
    if (this.filter === 'now') list = inRealm.filter((e) => e.seasons.includes(ctx.season) && e.time.includes(ctx.daylight));
    if (this.filter === 'found') list = this.catalog.filter((e) => col.has(e.id));

    const count = (entries) => entries.filter((e) => col.has(e.id)).length;
    q('sub').textContent = `${REALM_NAMES[ctx.realm] || 'Your region'}: ${count(inRealm)} of ${inRealm.length} found · farm animals: ${count(farmed)} of ${farmed.length} rescued`;

    const groups = new Map();
    for (const e of [...list].sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name))) {
      if (!groups.has(e.group)) groups.set(e.group, []);
      groups.get(e.group).push(e);
    }
    const order = Object.keys(this.cfg.GROUPS);
    const html = [...groups.entries()]
      .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
      .map(([g, entries]) => {
        const tiles = entries
          .map((e) => {
            const rec = col.record(e.id);
            if (rec) {
              // Extras: a heart frame = photographed with your buddy (best friends); a leaf = released.
              const seen = rec.count ? `×${rec.count} · first in ${(this.cfg.BIOMES[rec.firstBiome]?.label || rec.firstBiome || '').toLowerCase()}` : this.#isFarmed(e) ? 'lives at a sanctuary' : 'met in care';
              const marks = `${rec.withBuddy ? svgIcon('ui:heart', { size: 13, color: '#ff6f91' }) : ''}${rec.released ? `${svgIcon('ui:sprout', { size: 13, color: '#1f9e6e' })}${rec.released > 1 ? rec.released : ''}` : ''}`;
              // Your best photo: the tier's colour on the camera, plus one icon per bonus.
              const S = this.cfg.SNAP;
              const best = rec.best
                ? `<span class="tile-shot" title="Best photo: ${esc(S.TIERS[rec.best.tier]?.label || '')}${rec.best.bonuses.map((b) => ` · ${S.BONUSES[b]?.label}`).join('')}">${svgIcon('ui:camera', { size: 13, color: S.TIERS[rec.best.tier]?.color })}${rec.best.bonuses.map((b) => svgIcon(S.BONUSES[b]?.icon, { size: 12, color: '#e7a800' })).join('')}</span>`
                : '';
              return `<li class="tile found${rec.withBuddy ? ' buddy' : ''}" style="--tint:${e.tint}">
                <span class="tile-art">${svgIcon(`art:${e.art}`, { size: 28, color: '#fff', stroke: 2 })}</span>
                <span class="tile-name">${esc(e.name)}${marks ? ` <span class="tile-marks">${marks}</span>` : ''}</span>
                <span class="tile-meta">${esc(seen)}${best}</span>
                ${this.#isFarmed(e) ? '' : this.#looks(e)}
              </li>`;
            }
            return `<li class="tile">
              <span class="tile-art">${svgIcon(`art:${e.art}`, { size: 28, color: '#9aa8a0', stroke: 2 })}</span>
              <span class="tile-name">${'★'.repeat(e.rarity)} ???</span>
              <span class="tile-meta">${esc(this.#hint(e))}</span>
            </li>`;
          })
          .join('');
        return `<section><h3>${esc(groupLabel(this.cfg.GROUPS, g))} <span>${count(entries)}/${entries.length}</span></h3><ul class="tiles">${tiles}</ul></section>`;
      })
      .join('');
    q('body').innerHTML =
      html ||
      `<p class="guide-empty">${
        this.filter === 'found' ? 'Nothing yet. Walk to a park, a forest or some water and look for animals on the map.' : 'Nothing listed here for this region yet.'
      }</p>`;
  }
}

// The field guide (album): every species your region can offer, grouped, with the ones
// you've observed in colour and the rest as grey slots with a hint of where and when to
// look. "Here & now" lists what can appear right now (this season and time of day), so
// empty slots become a reason to go for a walk somewhere specific.

import { svgIcon } from '../data/icons.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const REALM_NAMES = {
  palearctic: 'Europe, North Africa & North Asia',
  nearctic: 'North America',
  neotropic: 'Central & South America',
  afrotropic: 'Sub-Saharan Africa',
  indomalayan: 'South & Southeast Asia',
  australasian: 'Australia, New Guinea & the Pacific',
};
const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter'];

export class FieldGuideUI {
  /**
   * @param {{cfg:object, collection:import('../core/collection.js').Collection}} o
   */
  constructor({ cfg, collection }) {
    this.cfg = cfg;
    this.collection = collection;
    this.catalog = [];
    this.filter = 'now';
    this.el = $('guide');
    this.el.innerHTML = `
      <div class="guide-head">
        <div>
          <h2 id="guide-title">${svgIcon('ui:book-open', { size: 22 })}<span>Field guide</span></h2>
          <p class="guide-sub" id="guide-sub"></p>
        </div>
        <button class="btn-round btn-small-round" id="guide-close" type="button" aria-label="Close field guide">${svgIcon('ui:x', { size: 20 })}</button>
      </div>
      <div class="guide-tabs" role="tablist">
        <button type="button" role="tab" data-filter="now">Here &amp; now</button>
        <button type="button" role="tab" data-filter="region">This region</button>
        <button type="button" role="tab" data-filter="found">Found</button>
      </div>
      <p class="guide-walked" id="guide-walked"></p>
      <div class="guide-body" id="guide-body"></div>`;
    $('guide-close').addEventListener('click', () => this.close());
    this.el.querySelectorAll('[data-filter]').forEach((b) =>
      b.addEventListener('click', () => {
        this.filter = b.dataset.filter;
        this.render();
      })
    );
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
      e.stopPropagation();
    });
  }

  setCatalog(catalog) {
    this.catalog = catalog;
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open(ctx) {
    this.ctx = ctx;
    this.el.hidden = false;
    this.render();
    $('guide-close').focus({ preventScroll: true });
  }

  close() {
    this.el.hidden = true;
    this.onClose?.();
  }

  #hint(e) {
    const B = this.cfg.BIOMES;
    const where = e.biomes.map((b) => B[b]?.label || b).slice(0, 3).join(', ');
    const when = e.seasons.length === 4 ? 'all year' : SEASON_ORDER.filter((s) => e.seasons.includes(s)).map(cap).join(', ');
    const time = e.time.length === 3 ? '' : ` · ${e.time.map(cap).join(' & ')}`;
    return `${where} · ${when}${time}`;
  }

  render() {
    const ctx = this.ctx || {};
    const col = this.collection;
    this.el.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.filter === this.filter)));

    const inRealm = this.catalog.filter((e) => e.realms.includes('*') || e.realms.includes(ctx.realm));
    let list = inRealm;
    if (this.filter === 'now') list = inRealm.filter((e) => e.seasons.includes(ctx.season) && e.time.includes(ctx.daylight));
    if (this.filter === 'found') list = this.catalog.filter((e) => col.has(e.id));

    const found = inRealm.filter((e) => col.has(e.id)).length;
    $('guide-sub').textContent = `${REALM_NAMES[ctx.realm] || 'Your region'}: ${found} of ${inRealm.length} found · ${col.speciesCount} species in total`;

    const walked = Object.entries(col.data.walked)
      .filter(([, m]) => m >= 50)
      .sort((a, b) => b[1] - a[1])
      .map(([b, m]) => `${this.cfg.BIOMES[b]?.label || b} ${m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`}`);
    $('guide-walked').innerHTML = walked.length ? `${svgIcon('ui:footprints', { size: 16 })} Walked: ${esc(walked.join(' · '))}` : '';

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
            const rec = col.data.species[e.id];
            if (rec) {
              return `<li class="tile found" style="--tint:${e.tint}">
                <span class="tile-art">${svgIcon(`art:${e.art}`, { size: 28, color: '#fff', stroke: 2 })}</span>
                <span class="tile-name">${esc(e.name)}</span>
                <span class="tile-meta">×${rec.count} · first in ${esc((this.cfg.BIOMES[rec.firstBiome]?.label || rec.firstBiome || '').toLowerCase())}</span>
              </li>`;
            }
            return `<li class="tile">
              <span class="tile-art">${svgIcon(`art:${e.art}`, { size: 28, color: '#9aa8a0', stroke: 2 })}</span>
              <span class="tile-name">${'★'.repeat(e.rarity)} ???</span>
              <span class="tile-meta">${esc(this.#hint(e))}</span>
            </li>`;
          })
          .join('');
        return `<section><h3>${esc(this.cfg.GROUPS[g] || g)} <span>${entries.filter((e) => col.has(e.id)).length}/${entries.length}</span></h3><ul class="tiles">${tiles}</ul></section>`;
      })
      .join('');
    $('guide-body').innerHTML =
      html ||
      `<p class="guide-empty">${
        this.filter === 'found' ? 'Nothing yet. Walk to a park, a forest or some water and look for badges on the map.' : 'Nothing listed here for this region yet.'
      }</p>`;
  }
}

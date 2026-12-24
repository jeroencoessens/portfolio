// Bag → Collection: every species you know, on film. Three views (the rules: core/field-guide.js):
//   My film     one long film, the newest species first: what you met, and what you've only seen on a lost roll
//   Region      everything that lives in a part of the world, met or not, group by group
//   Here & now  what could be out at this moment
// The chips narrow a view down to one group; a tap on a frame opens the species' own page (species.js). As long as you have a
// lost roll to open, it's on top of every view: the badge on the bag leads here.

import { SCOPES, frameNumbers, guideEntries, guideSections, howFar, regionProgress } from '../../core/field-guide.js';
import { groupHas, groupLabel } from '../../core/groups.js';
import { SHINY } from '../../core/skins.js';
import { svgIcon } from '../../data/icons.js';
import { DAYLIGHT_ICON, REALM_NAMES, SEASON_ICON, WEATHER_ICON } from '../../data/world-labels.js';
import { coverFrame, drawPage, filmFrame, lookDots } from '../film.js';
import { cap, esc } from '../format.js';
import { counted, headCard, rollCard } from './parts.js';

const VIEWS = { mine: ['ui:photos', 'My film'], region: ['ui:globe', 'Region'], now: ['ui:eye', 'Here & now'] };
const ALL = 'all'; // the first chip
const EMPTY = {
  mine: 'Your film is still blank. Walk up to an animal or a plant on the map and photograph it: it gets the first frame.',
  region: 'Nothing listed for this region yet.',
  now: 'Nothing in this group is out right now. Look again at another time of day.',
};

export class CollectionPage {
  /** @param {{cfg:object, collection:import('../../core/collection.js').Collection, inventory:object, movement:object}} services */
  constructor({ cfg, collection, inventory, movement }) {
    Object.assign(this, { cfg, collection, inventory, movement });
    this.view = null; // one of SCOPES; chosen when it first opens
    this.group = ALL;
    this.realm = null; // the region to show; null = where you are
    this.choosing = false; // the list of regions is open
    this.ids = []; // the species on screen, in order: the species page steps through them
    this.html = '';
  }

  /** Your film from the start: what you just found is on top. */
  toNewest() {
    Object.assign(this, { view: 'mine', group: ALL, choosing: false });
  }

  /**
   * @param {HTMLElement} el  empty when another tab was open; otherwise nothing happens if nothing changed
   * @param {{ctx:object, catalog:object[], picture:Function, open:(id:string)=>void, openRolls:Function}} d
   */
  render(el, d) {
    this.view ??= this.collection.knownIds.length ? 'mine' : 'now';
    const html = this.#html(d);
    if (html === this.html && el.childElementCount) return;
    this.html = html;
    const page = drawPage(el, html, d.picture);
    page.addEventListener('click', (e) => this.#tap(e.target.closest('button'), el, d));
    const chip = page.querySelector('.group-chips [aria-selected="true"]');
    if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - (chip.parentElement.clientWidth - chip.offsetWidth) / 2;
  }

  #tap(button, el, d) {
    if (!button) return;
    const { species, view, group, realm, act } = button.dataset;
    if (species) return d.open(species);
    if (act === 'rolls') return d.openRolls();
    if (view) Object.assign(this, { view, choosing: false });
    if (group) this.group = group;
    if (realm) Object.assign(this, { realm: realm === d.ctx.realm ? null : realm, choosing: false });
    if (act === 'regions') this.choosing = !this.choosing;
    this.render(el, d);
    // Another list starts at its top: right under the chips if they were scrolled up there, otherwise everything stays put.
    if (view) el.scrollTop = 0;
    if (group) el.scrollTop = Math.min(el.scrollTop, el.querySelector('.guide-head').offsetHeight);
  }

  #html({ ctx, catalog }) {
    const { cfg, collection, view } = this;
    const realm = this.realm || ctx.realm;
    const entries = guideEntries({ scope: view, catalog, groups: cfg.GROUPS, collection, ctx, realm });
    const sections = guideSections(entries, collection, cfg.GROUPS);
    if (this.group !== ALL && !sections.some((s) => s.group === this.group)) this.group = ALL;
    const shown = this.group === ALL ? entries : entries.filter((e) => e.group === this.group);
    this.ids = shown.map((e) => e.id);
    const numbers = frameNumbers(collection);
    const film = (list) => `<ul class="film">${list.map((e) => this.#frame(e, numbers[e.id])).join('')}</ul>`;
    const strips = view === 'mine' ? film(shown) : guideSections(shown, collection, cfg.GROUPS).map((s) => `<section>${this.#sectionHead(s)}${film(s.entries)}</section>`).join('');

    return `<div class="guide-head">
        <div class="segments" role="tablist" aria-label="Show">${SCOPES.map(
          (id) => `<button type="button" role="tab" data-view="${id}" aria-selected="${id === view}">${svgIcon(VIEWS[id][0], { size: 17 })}${esc(VIEWS[id][1])}</button>`
        ).join('')}</div>
        ${this.#summary(howFar(entries, collection), { ctx, catalog, realm })}
        ${this.inventory.count('roll') ? rollCard(this) : ''}
      </div>
      ${sections.length > 1 ? `<div class="group-chips" role="tablist" aria-label="Group">${this.#chip(ALL, 'All', null, howFar(entries, collection))}${sections.map((s) => this.#chip(s.group, groupLabel(cfg.GROUPS, s.group), cfg.GROUPS[s.group].icon, s)).join('')}</div>` : ''}
      ${strips || `<div class="empty-card">${svgIcon(VIEWS[view][0], { size: 34 })}<p>${EMPTY[view]}</p></div>`}`;
  }

  #chip(id, label, icon, { met, total }) {
    const count = this.view === 'mine' ? total : `${met}/${total}`;
    return `<button type="button" class="chip-btn" role="tab" data-group="${id}" aria-selected="${id === this.group}">${icon ? svgIcon(icon, { size: 16 }) : ''}${esc(label)}<small>${count}</small></button>`;
  }

  #sectionHead({ group, met, total }) {
    const { GROUPS } = this.cfg;
    return `<h3>${svgIcon(GROUPS[group].icon, { size: 16 })}${esc(groupLabel(GROUPS, group))}<span>${met} of ${total}</span></h3>`;
  }

  /** The card on top: how far you are, in the words of this view. */
  #summary({ met, seen, total }, { ctx, catalog, realm }) {
    const { collection, cfg } = this;
    const more = seen ? ` · ${seen} seen on film` : '';
    if (this.view === 'mine') {
      const { species, looks, shinies, photos } = collection.totals;
      return headCard({
        color: '#3ccf6b',
        share: species / (catalog.length || 1),
        mark: species,
        title: `${species} species met`,
        sub: `of ${catalog.length} in the world${more}`,
        facts: [['ui:camera', counted(photos, 'photo')], ['ui:photos', counted(looks, 'look')], ['ui:sparkles', counted(shinies, 'shiny', 'shinies')]],
      });
    }
    if (this.view === 'now') {
      const now = [[SEASON_ICON[ctx.season], ctx.season], [DAYLIGHT_ICON[ctx.daylight], ctx.daylight], [WEATHER_ICON[ctx.weather], ctx.weather]];
      return headCard({
        color: '#2fb6ff',
        share: met / (total || 1),
        mark: met,
        title: `${total} could be out now`,
        sub: `You've met ${met} of them${more}`,
        facts: now.filter(([, word]) => word).map(([icon, word]) => [icon, cap(word)]),
      });
    }
    const card = headCard({
      color: '#6c63ff',
      share: met / (total || 1),
      mark: met,
      title: esc(REALM_NAMES[realm] || 'Your region'),
      sub: `${met} of ${total} met${realm === ctx.realm ? ' · you are here' : ''}${more}`,
      more: `<button type="button" class="btn-round btn-sm regions-open" data-act="regions" aria-expanded="${this.choosing}" aria-label="Other regions">${svgIcon('ui:chevron-down', { size: 20 })}</button>`,
    });
    return this.choosing ? card + this.#regions(realm, ctx, catalog) : card;
  }

  #regions(realm, ctx, catalog) {
    const regions = regionProgress(Object.keys(REALM_NAMES), { catalog, groups: this.cfg.GROUPS, collection: this.collection });
    return `<ul class="regions">${regions
      .map(
        (r) => `<li><button type="button" data-realm="${r.realm}" aria-current="${r.realm === realm}">
          <b>${esc(REALM_NAMES[r.realm])}</b>${r.realm === ctx.realm ? '<em>You are here</em>' : ''}<span>${r.met}/${r.total}</span>
          <i class="level-bar"><i style="width:${Math.round((r.met / r.total) * 100)}%"></i></i>
        </button></li>`
      )
      .join('')}</ul>`;
  }

  #frame(e, number) {
    const { cfg, collection } = this;
    const farmed = groupHas(cfg.GROUPS, e, 'farmed');
    const frame = { data: `data-species="${esc(e.id)}"`, icon: `art:${e.art}`, rarity: e.rarity };
    if (!collection.knows(e.id)) {
      const where = farmed ? [svgIcon('ui:lock-open', { size: 15 }), 'rescue'] : e.biomes.slice(0, 3).map((b) => svgIcon(cfg.BIOMES[b].icon, { size: 15 }));
      return filmFrame({ ...frame, data: `${frame.data} aria-label="A ${cfg.RARITY[e.rarity].toLowerCase()} species you haven't met"`, name: '', sub: `<span class="frame-hint">${where.join('')}</span>` });
    }
    const record = collection.record(e.id);
    const looks = collection.looksOf(e.id);
    const mark = (icon, color, title) => `<span title="${title}">${svgIcon(icon, { size: 13, color })}</span>`;
    const marks = [
      !record && mark('ui:eye', '#fff', 'Seen on film, not met yet'),
      looks.includes(SHINY) && mark('ui:sparkles', '#ffd84d', 'A shiny one'),
      record?.withBuddy && mark('ui:heart', '#ff8fa9', 'Your buddy was there'),
      record?.released && mark('ui:sprout', '#7fe39a', farmed ? 'Rehomed' : 'Released'),
    ].filter(Boolean);
    const sub = looks.length ? lookDots(e, looks, cfg.SKINS) : `<span class="frame-sub">${farmed ? 'rescued' : 'met in care'}</span>`;
    return filmFrame({ ...frame, ...coverFrame(collection, e, cfg), name: e.name, sub, tint: e.tint, number, marks });
  }
}

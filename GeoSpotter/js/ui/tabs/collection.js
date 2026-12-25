// Bag → Collection: every species you know, on film. Three views (the rules: core/field-guide.js):
//   My film     your last photos on one strip, to look back on, and under it every species you know, the newest first: what you
//               met, and what you've only seen on a lost roll
//   Region      everything you can meet at a place, met or not, its own species first, then what it shares with its neighbours
//   Here & now  what could be out at this moment
// The round buttons narrow a view down to one group, or to one role (data/types.js), which then says what it's about. A tap on a frame
// opens the species' own page (species.js). As long as you have a lost roll to open, it's on top of every view: the badge on the bag
// leads here.

import { SCOPES, frameNumbers, guideEntries, guideFilters, guideSections, homeSections, howFar, isOne, lastPhotos, placeProgress } from '../../core/field-guide.js';
import { groupHas, groupLabel } from '../../core/groups.js';
import { placesByContinent, regionsAt } from '../../core/regions.js';
import { SHINY } from '../../core/skins.js';
import { svgIcon } from '../../data/icons.js';
import { REGIONS } from '../../data/regions.js';
import { ROLES } from '../../data/types.js';
import { DAYLIGHT_ICON, NOT_AT_HOME, SEASON_ICON, WEATHER_ICON } from '../../data/world-labels.js';
import { coverFrame, edgePrint, filmFrame } from '../film.js';
import { cap, day, esc } from '../format.js';
import { drawPage } from '../page.js';
import { roleChip } from '../types.js';
import { headCard, rollCard } from './parts.js';

const VIEWS = { mine: ['ui:photos', 'My film'], region: ['ui:globe', 'Region'], now: ['ui:eye', 'Here & now'] };
const ALL = 'all'; // the first button
const EMPTY = {
  mine: 'Your film is still blank. Walk up to an animal or a plant and take its photo.',
  region: 'Nothing listed for this region yet.',
  now: 'Nothing like that is out right now.',
};

export class CollectionPage {
  /** @param {{cfg:object, collection:import('../../core/collection.js').Collection, inventory:object, movement:object}} services */
  constructor({ cfg, collection, inventory, movement }) {
    Object.assign(this, { cfg, collection, inventory, movement });
    this.view = null; // one of SCOPES; chosen when it first opens
    this.filter = ALL; // or the id of a group or a role
    this.place = null; // the region to show (an id of REGIONS); null = where you are
    this.choosing = false; // the list of regions is open
    this.ids = []; // the species on screen, in order: the species page steps through them
  }

  /** Your film from the start: what you just found is on top. */
  toNewest() {
    Object.assign(this, { view: 'mine', filter: ALL, choosing: false });
  }

  /**
   * @param {HTMLElement} el
   * @param {{ctx:object, catalog:object[], byId:Map<string, object>, picture:Function, open:(id:string, look?:string)=>void, openRolls:Function}} d
   */
  render(el, d) {
    this.view ??= this.collection.knownIds.length ? 'mine' : 'now';
    const along = el.querySelector('.photo-strip')?.scrollLeft; // where you were on the strip
    const page = drawPage(el, this.#html(d), d.picture);
    if (!page) return;
    page.addEventListener('click', (e) => this.#tap(e.target.closest('button'), el, d));
    if (along) page.querySelector('.photo-strip')?.scrollTo({ left: along });
    const chosen = page.querySelector('.filters [aria-selected="true"]');
    if (chosen) chosen.parentElement.scrollLeft = chosen.offsetLeft - (chosen.parentElement.clientWidth - chosen.offsetWidth) / 2;
  }

  /** Only the species of one role: from a species' own page. */
  showRole(role) {
    this.filter = role;
  }

  /** Under the buttons, where the list starts. */
  toList(el) {
    el.scrollTop = el.querySelector('.guide-head').offsetHeight;
  }

  #tap(button, el, d) {
    if (!button) return;
    const { species, look, view, filter, place, act } = button.dataset;
    if (species) return d.open(species, look);
    if (act === 'rolls') return d.openRolls();
    if (view) Object.assign(this, { view, choosing: false });
    if (filter) this.filter = filter;
    if (place) Object.assign(this, { place: place === d.ctx.regions[0].id ? null : place, choosing: false });
    if (act === 'regions') this.choosing = !this.choosing;
    const { scrollTop } = el;
    this.render(el, d);
    // Another list starts at its top: right under the buttons if they were scrolled up there, otherwise everything stays put.
    if (view || place) el.scrollTop = 0;
    if (filter) el.scrollTop = Math.min(scrollTop, el.querySelector('.guide-head').offsetHeight);
  }

  #html(d) {
    const { cfg, collection, view } = this;
    const { ctx, catalog } = d;
    const regions = this.place ? regionsAt(...REGIONS[this.place].at, REGIONS) : ctx.regions;
    const entries = guideEntries({ scope: view, catalog, groups: cfg.GROUPS, collection, ctx, regions });
    const filters = guideFilters(entries, collection, cfg.GROUPS, ROLES);
    if (!filters.some((f) => f.id === this.filter)) this.filter = ALL;
    const shown = this.filter === ALL ? entries : entries.filter((e) => isOne(e, this.filter));
    this.ids = shown.map((e) => e.id);
    const film = (list) => `<ul class="film">${list.map((e) => this.#frame(e)).join('')}</ul>`;
    const strip = (head, s) => `<section>${this.#sectionHead(head, s)}${film(s.entries)}</section>`;
    const strips = {
      mine: () => film(shown),
      region: () => homeSections(shown, collection, regions, cfg.GROUPS).map((s) => strip(NOT_AT_HOME[s.id] || { name: REGIONS[s.id].name, icon: s.id === regions[0].id ? 'ui:map-pin' : 'ui:globe' }, s)).join(''),
      now: () => guideSections(shown, collection, cfg.GROUPS).map((s) => strip({ name: groupLabel(cfg.GROUPS, s.group), icon: cfg.GROUPS[s.group].icon }, s)).join(''),
    };

    return `<div class="guide-head">
        <div class="segments" role="tablist" aria-label="Show">${SCOPES.map(
          (id) => `<button type="button" role="tab" data-view="${id}" aria-selected="${id === view}">${svgIcon(VIEWS[id][0], { size: 17 })}${esc(VIEWS[id][1])}</button>`
        ).join('')}</div>
        ${this.#summary(howFar(entries, collection), d, this.place || regions[0].id)}
        ${this.inventory.count('roll') ? rollCard(this) : ''}
      </div>
      ${filters.length > 1 ? this.#filters([{ id: ALL, ...howFar(entries, collection) }, ...filters]) : ''}
      ${ROLES[this.filter] ? this.#role(this.filter, filters) : ''}
      ${shown.length ? strips[view]() : `<div class="empty-card">${svgIcon(VIEWS[view][0], { size: 40 })}<p>${EMPTY[view]}</p></div>`}`;
  }

  /** The groups, then the roles in their own colours. Only the one you picked says its name, and how far you are with it. */
  #filters(filters) {
    const button = ({ id, met, total }) => {
      const role = ROLES[id];
      const { label, icon } = id === ALL ? { label: 'All', icon: 'ui:film' } : role || { label: groupLabel(this.cfg.GROUPS, id), icon: this.cfg.GROUPS[id].icon };
      const picked = id === this.filter;
      return `<button type="button" class="filter${role ? ' role' : ''}" role="tab" data-filter="${id}" aria-selected="${picked}" aria-label="${esc(label)}"${role ? ` style="--c:${role.color}"` : ''}>${svgIcon(icon, { size: 23 })}${picked ? `<b>${esc(label)}</b><span>${this.view === 'mine' ? total : `${met}/${total}`}</span>` : ''}</button>`;
    };
    return `<div class="filters" role="tablist" aria-label="Groups and roles">${filters.map(button).join('')}</div>`;
  }

  /** What the role you picked does, and whom it helps: one tap further round the circle. */
  #role(id, filters) {
    const { label, icon, color, does, helps } = ROLES[id];
    const other = (role) => roleChip({ role }, filters.some((f) => f.id === role) ? `data-filter="${role}"` : '');
    return `<div class="role-card" style="--c:${color}">
      <span>${svgIcon(icon, { size: 34 })}</span>
      <p><b>${esc(label)}</b>${esc(does)}</p>
      ${helps.length ? `<div>${svgIcon('ui:heart', { size: 18, color: 'var(--rose)' })}helps ${helps.map(other).join('')}</div>` : ''}
    </div>`;
  }

  #sectionHead = ({ name, icon }, { met, total }) => `<h3>${svgIcon(icon, { size: 18 })}${esc(name)}<span>${met}/${total}</span></h3>`;

  /** What's on top: your photos, or how far you are in the words of this view. */
  #summary({ met, total }, d, place) {
    const { ctx, catalog } = d;
    if (this.view === 'mine') return this.#photos(d) + this.#tally(catalog.length);
    if (this.view === 'now') {
      const now = [[SEASON_ICON[ctx.season], ctx.season], [DAYLIGHT_ICON[ctx.daylight], ctx.daylight], [WEATHER_ICON[ctx.weather], ctx.weather]].filter(([, word]) => word);
      return headCard({
        color: 'var(--accent)',
        share: met / (total || 1),
        mark: met,
        title: `${total} could be out now`,
        sub: `You've met ${met} of them`,
        facts: now.map(([icon, word]) => [icon, cap(word)]),
      });
    }
    const card = headCard({
      color: 'var(--violet)',
      share: met / (total || 1),
      mark: met,
      title: esc(REGIONS[place].name),
      sub: `${met} of ${total} met`,
      more: `<button type="button" class="btn-round btn-sm regions-open" data-act="regions" aria-expanded="${this.choosing}" aria-label="Other regions">${svgIcon('ui:chevron-down', { size: 22 })}</button>`,
    });
    return this.choosing ? card + this.#places(place, ctx, catalog) : card;
  }

  /** Your last photos on one strip, as they came out of the camera: to look back on, not only to add to. */
  #photos({ byId }) {
    const { cfg, collection } = this;
    const numbers = frameNumbers(collection);
    const photos = lastPhotos(collection, cfg.FILM.LAST_PHOTOS).filter(({ id }) => byId.has(id));
    const one = ({ id, look, photo }) => {
      const e = byId.get(id);
      const { top, bottom } = edgePrint(e, photo, numbers[id], cfg);
      const calm = photo.bonuses?.includes('ease') ? svgIcon('ui:heart', { size: 18, color: 'var(--green)', title: cfg.SNAP.BONUSES.ease.label }) : '';
      return `<li><button type="button" data-species="${esc(id)}" data-look="${look}" style="--tint:${e.tint}">
        <span class="film-edge" aria-hidden="true">${top}</span>
        <span class="side-photo" data-picture="${esc(id)}/${look}" data-size="print">${svgIcon(`art:${e.art}`, { size: 72, stroke: 1.6 })}</span>
        <span class="film-edge" aria-hidden="true">${bottom}</span>
        <span class="side-words"><b>${esc(e.name)}${calm}</b>${[photo.area && esc(photo.area.name), day(photo.at)].filter(Boolean).join(' · ')}</span>
      </button></li>`;
    };
    return photos.length ? `<div class="photo-strip"><ul class="side-film">${photos.map(one).join('')}</ul></div>` : '';
  }

  /** The numbers that count: whom you met, and how many of them didn't mind you. */
  #tally(species) {
    const { species: met, photos, atEase } = this.collection.totals;
    const facts = [['ui:paw-print', `${met}/${species}`, 'met', 'var(--ink-soft)'], ['ui:camera', photos, 'photos', 'var(--ink-soft)'], ['ui:heart', atEase, 'at ease', 'var(--green)']];
    return `<ul class="tally">${facts.map(([icon, n, word, color]) => `<li>${svgIcon(icon, { size: 20, color })}<b>${n}</b>${word}</li>`).join('')}</ul>`;
  }

  /** Everywhere you could go, per continent, and how far you are with what lives there. The one you're looking at is open. */
  #places(place, ctx, catalog) {
    const here = (id) => (ctx.regions.some((r) => r.id === id) ? svgIcon('ui:map-pin', { size: 17, color: 'var(--violet)', title: 'You are here' }) : '');
    const around = (id) => (id === ctx.regions[0].id ? ctx.regions : regionsAt(...REGIONS[id].at, REGIONS)); // yours is about where you stand
    const row = (id) => {
      const { met, total } = placeProgress(around(id), { catalog, groups: this.cfg.GROUPS, collection: this.collection });
      return `<li><button type="button" data-place="${id}" aria-current="${id === place}">
        <b>${esc(REGIONS[id].name)}${here(id)}</b><span>${met}/${total}</span>
        <i class="how-far" style="--met:${Math.round((met / total) * 100)}%"></i>
      </button></li>`;
    };
    return `<div class="regions">${placesByContinent(REGIONS)
      .map(({ id, places }) => `<details name="continent"${places.includes(place) ? ' open' : ''}><summary>${esc(REGIONS[id].name)}${here(id)}${svgIcon('ui:chevron-down', { size: 20 })}</summary><ul>${places.map(row).join('')}</ul></details>`)
      .join('')}</div>`;
  }

  #frame(e) {
    const { cfg, collection } = this;
    const frame = { data: `data-species="${esc(e.id)}"`, icon: `art:${e.art}`, rarity: e.rarity, role: e.role };
    if (!collection.knows(e.id)) {
      const where = groupHas(cfg.GROUPS, e, 'farmed') ? ['ui:lock-open'] : e.biomes.slice(0, 3).map((b) => cfg.BIOMES[b].icon);
      return filmFrame({
        ...frame,
        data: `${frame.data} aria-label="A ${cfg.RARITY[e.rarity].toLowerCase()} species you haven't met"`,
        name: '',
        sub: `<span class="frame-hint">${where.map((icon) => svgIcon(icon, { size: 18 })).join('')}</span>`,
      });
    }
    const marks = [
      !collection.has(e.id) && svgIcon('ui:eye', { size: 15, title: 'Seen on film, not met yet' }),
      collection.looksOf(e.id).includes(SHINY) && svgIcon('ui:sparkles', { size: 15, color: '#ffd84d', title: 'A shiny one' }),
    ].filter(Boolean);
    return filmFrame({ ...frame, ...coverFrame(collection, e, cfg), name: e.name, tint: e.tint, marks });
  }
}

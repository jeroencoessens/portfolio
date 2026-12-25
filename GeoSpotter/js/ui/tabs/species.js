// One species' own page, over the collection. On top your photo of each of its looks, with its frame on film leaning against it (tap it
// to hold it to the light) and how the camera was set. Then what you want to know at a glance: its two types (data/types.js), one fact,
// how big it is, what it eats, how it's doing, and where and when to look. Everything else (data/species-info.js) is folded up:
// about this photo, about the species, and about the two of you.
//
// What you've only seen on a lost roll shows that frame. What you don't know keeps its name to itself: only its shape, how rare it
// is, its types, and where and when to look.

import { bondLevel } from '../../core/movement.js';
import { cameraOf, exposureText } from '../../core/exposure.js';
import { chanceNow, nextSeason, rescuedFrom } from '../../core/field-guide.js';
import { canBeBuddy, foodLabel, groupHas, groupNoun } from '../../core/groups.js';
import { homeHere } from '../../core/regions.js';
import { frameOf } from '../../core/rolls.js';
import { lengthRange, lengthText, measure, sizeClass, weightRange, weightText } from '../../core/size.js';
import { SHINY, allLooks, lookName, lookOdds, lookTint, usualLook } from '../../core/skins.js';
import { SEASONS } from '../../core/world.js';
import { svgIcon } from '../../data/icons.js';
import { REGIONS } from '../../data/regions.js';
import { APPROACHES, ROLES } from '../../data/types.js';
import { DAYLIGHT_ICON, DAYLIGHT_NAMES, MORE_IN, SEASON_ICON, WEATHER_ICON, WHEN_ABOUT, WHEN_TAKEN } from '../../data/world-labels.js';
import { filmFrame, framePicture, rarityMark } from '../film.js';
import { cap, day, esc } from '../format.js';
import { replay } from '../motion.js';
import { drawPage } from '../page.js';
import { approachChip, roleChip } from '../types.js';
import { stat } from './parts.js';

const SWIPE_PX = 36; // across the picture: the next look
const PLAIN = ['length', 'height']; // sizes that need no word: "wingspan" does

const or = (words, last = 'or') => (words.length > 1 ? `${words.slice(0, -1).join(', ')} ${last} ${words[words.length - 1]}` : words[0] || '');
/** Regions in a sentence: "Lapland, the Alps and Siberia"; most: this many, and the rest as a number. */
const regionList = (ids, most = Infinity) => {
  const names = ids.map((id) => (id === '*' ? 'all over the world' : REGIONS[id].name.replace(/^The /, 'the ')));
  return or(names.length > most ? [...names.slice(0, most - 1), `${names.length - most + 1} more`] : names, 'and');
};
const time = (t) => new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
const degrees = (c) => `${String(Math.round(c)).replace('-', '−')} °C`;
/** A line with an icon that says what it's about. */
const line = (icon, title, html, color = 'var(--ink-soft)') => `<li title="${esc(title)}">${svgIcon(icon, { size: 21, color })}<span>${html}</span></li>`;
/** A place, a season or a time of day, as its icon: those that count are filled, now has a ring. */
const sign = (icon, label, { color = 'var(--ink)', on = true, now = false } = {}) => `<li class="${on ? 'on' : ''}${now ? ' now' : ''}" style="--c:${color}" title="${esc(label)}">${svgIcon(icon, { size: 23, title: label })}</li>`;
/** Something for whoever wants to know more: a tap unfolds it. */
const fold = (id, icon, title, html) => (html ? `<details class="fold" data-fold="${id}"><summary>${svgIcon(icon, { size: 21 })}${title}${svgIcon('ui:chevron-down', { size: 20 })}</summary>${html}</details>` : '');

export class SpeciesPage {
  /** @param {{cfg:object, collection:object, passport:object, movement:object}} services */
  constructor({ cfg, collection, passport, movement }) {
    Object.assign(this, { cfg, collection, passport, movement });
    this.unfolded = new Set(); // stays as you left it, also for the next species
  }

  /**
   * @param {HTMLElement} el
   * @param {object} entry  the species
   * @param {{context:()=>object, info:object, byId:Map<string, object>, picture:Function, hold:(id:string, look:string|null)=>void,
   *          showRole:(role:string)=>void, chooseBuddy:(id:string)=>void}} d
   *   context: the world now; info: data/species-info.js, or {} while it isn't loaded; picture: see drawPage in ui/page.js;
   *   hold: hold its film to the light
   * @param {string|null} [look]  the one to show first; null: its best
   */
  open(el, entry, d, look = null) {
    Object.assign(this, { el, entry, d });
    this.look = look || this.#best;
    this.draw();
  }

  /** The look of its best picture; null: there's only its portrait, or nothing yet. */
  get #best() {
    return this.collection.cover(this.entry.id)?.look || null;
  }

  /** Draw it (again): nothing happens when nothing changed. */
  draw() {
    const { el, entry, d } = this;
    this.record = this.collection.record(entry.id); // null: you haven't met it…
    this.known = this.collection.knows(entry.id); // …but you may have seen it on a lost roll
    this.info = d.info.SPECIES_INFO?.[entry.id];
    this.farmed = groupHas(this.cfg.GROUPS, entry, 'farmed');
    const page = drawPage(el, this.#html(), d.picture);
    if (!page) return;
    page.addEventListener('click', (e) => this.#tap(e.target.closest('button')));
    for (const part of page.querySelectorAll('[data-fold]')) {
      part.open = this.unfolded.has(part.dataset.fold);
      part.addEventListener('toggle', () => this.unfolded[part.open ? 'add' : 'delete'](part.dataset.fold));
    }
    this.#swipe(page.querySelector('.hero-picture'));
  }

  #tap(button) {
    if (!button || performance.now() - this.swipedAt < 80) return; // the click that ends a swipe
    const { look, role, act } = button.dataset;
    const again = look === this.look && !this.collection.looksOf(this.entry.id).includes(look); // one you haven't met: back to what you have
    if (look) this.#choose(again ? this.#best : look, 'swap-next');
    if (role) this.d.showRole(role);
    if (act === 'hold') this.d.hold(this.entry.id, this.look);
    if (act === 'buddy') this.d.chooseBuddy(this.entry.id);
  }

  #choose(look, swap) {
    if (look === this.look) return;
    this.look = look;
    this.draw();
    replay(this.el.querySelector('.hero-picture'), swap);
  }

  /** Swipe across the picture for the next look you have. */
  #swipe(picture) {
    let from = null;
    picture.addEventListener('pointerdown', (e) => (from = e.clientX));
    picture.addEventListener('pointercancel', () => (from = null)); // it became a scroll
    picture.addEventListener('pointerup', (e) => {
      const d = from === null ? 0 : e.clientX - from;
      from = null;
      if (Math.abs(d) < SWIPE_PX) return;
      this.swipedAt = performance.now();
      this.#choose(this.#lookNextTo(d < 0 ? 1 : -1), d < 0 ? 'swap-next' : 'swap-prev');
    });
  }

  /** The nearest look you have, that way along the film and round again; null (the portrait) without any. */
  #lookNextTo(by) {
    const looks = allLooks(this.cfg.SKINS);
    const mine = this.collection.looksOf(this.entry.id);
    const at = looks.indexOf(this.look);
    for (let i = 1; i <= looks.length; i++) {
      const look = looks[(at + i * by + 2 * looks.length) % looks.length];
      if (mine.includes(look)) return look;
    }
    return null;
  }

  // --- the picture on top -------------------------------------------------------------------------------

  #lookName = (look) => lookName(look, this.cfg.SKINS);
  /** The finish of a look's frame. have: core/collection.js picturesOf */
  #finish = (look, have) => frameOf(this.entry, look || usualLook(this.cfg.SKINS), have, { rules: this.cfg.ROLLS, groups: this.cfg.GROUPS }).finish;

  /** Where and when, and what the camera was set to. */
  #caption(look, { photo, found }) {
    const { record, farmed, cfg, entry } = this;
    if (photo) {
      const camera = cameraOf(entry, photo, cfg);
      return `<b>${esc(photo.area?.name || cfg.BIOMES[photo.biome]?.label || this.#lookName(look))}</b><span>${day(photo.at)}</span>${camera ? `<p>${svgIcon('ui:camera', { size: 17 })}${exposureText(camera)}</p>` : ''}`;
    }
    if (found) return `<b>From a lost roll</b><span>${day(found.at)}</span>`;
    if (look) return `<b>${this.#lookName(look)}</b><span>not met yet</span>`;
    return record ? `<b>${farmed ? 'At the sanctuary' : 'Met in care'}</b><span>${day(record.firstAt)}</span>` : '<b>Not met yet</b>';
  }

  /** The look you picked: your photo with its frame against it, that frame alone when you have no photo, or only its shape. */
  #picture(look, have) {
    const { entry: e, known, cfg } = this;
    const icon = `art:${e.art}`;
    const picture = `${e.id}/${look || ''}`;
    const onFilm = have.photo || have.found || (known && !look);
    const paper = (cls, attributes) => `<div class="print-paper ${cls}"><div class="print-photo"${attributes}>${svgIcon(icon, { size: 110, stroke: 1.3 })}</div></div>`;
    const film = `<button type="button" class="hold ${have.photo ? '' : 'alone'}" data-act="hold" aria-label="Hold its film to the light">
        <span class="frame-film loose">${framePicture({ icon, picture, finish: this.#finish(look, have), size: have.photo ? 'frame' : 'slide' })}</span>
        <span class="hold-hint">${svgIcon('ui:sun', { size: 22 })}</span>
      </button>`;
    return `<figure class="hero-picture" style="--tint:${lookTint(e.tint, look || usualLook(cfg.SKINS), cfg.SKINS)}">
      <div class="hero-pictures">${have.photo ? paper('', ` data-picture="${esc(picture)}" data-size="print"`) : ''}${onFilm ? film : paper('blank', '')}</div>
      <figcaption>${this.#caption(look, have)}</figcaption>
    </figure>`;
  }

  // --- the page -----------------------------------------------------------------------------------------

  #html() {
    const { entry: e, known, cfg, collection, farmed, info, look: picked } = this;
    const { GROUPS, RARITY, SKINS } = cfg;
    const have = picked ? collection.picturesOf(e.id, picked) : {};
    const mine = collection.looksOf(e.id);
    const strip = allLooks(SKINS).map((look) =>
      filmFrame({
        data: `data-look="${look}"`,
        icon: `art:${e.art}`,
        name: this.#lookName(look),
        picture: mine.includes(look) ? `${e.id}/${look}` : null,
        finish: this.#finish(look, collection.picturesOf(e.id, look)),
        tint: lookTint(e.tint, look, SKINS),
        cls: look === picked ? 'current' : '',
      })
    );
    const rare = known ? `${RARITY[e.rarity]} ${groupNoun(GROUPS, e)}` : RARITY[e.rarity];
    return `<article class="species" style="--tint:${e.tint}">
      <div class="species-hero">
        ${this.#picture(picked, have)}
        ${known && !farmed ? `<ul class="film looks">${strip.join('')}</ul>` : ''}
      </div>
      <div class="species-text">
        <header>
          <h2>${esc(known ? e.name : `Unknown ${groupNoun(GROUPS, e)}`)}</h2>
          <p>${known ? `<i>${esc(e.sci)}</i>` : ''}<span>${rarityMark(e.rarity)}${rare}</span></p>
        </header>
        ${known ? this.#note(picked, have) : ''}
        <ul class="species-types">
          <li>${roleChip(e, `data-role="${e.role}"`)}<span>${esc(ROLES[e.role].does)}</span></li>
          <li>${approachChip(e)}<span>${esc(APPROACHES[e.approach].tip)}</span></li>
        </ul>
        ${known && info ? this.#glance() : ''}
        ${this.#whereAndWhen()}
        ${this.#buddy()}
        ${have.photo ? fold('photo', 'ui:camera', 'This photo', this.#photo(picked, have)) : ''}
        ${known && info ? fold('more', 'ui:book', 'More about it', this.#more()) : ''}
        ${this.record ? fold('you', 'ui:heart', 'The two of you', this.#together()) : ''}
      </div>
    </article>`;
  }

  /** Why there's no photo of yours here (yet). */
  #note(look, { photo, found }) {
    const { cfg, farmed, record } = this;
    if (photo) return '';
    const odds = look && `1 in ${lookOdds(look, cfg.SKINS)}`;
    const text = !look
      ? farmed ? 'You rescued this one.' : 'You met this one in care. Now find one outside.'
      : found ? `Somebody else took this one. ${record ? 'Take your own!' : 'Meet one yourself!'}`
        : look === SHINY ? `About ${odds} is shiny, and only you can see it.` : `About ${odds} looks like this.`;
    return `<p class="species-note">${text}</p>`;
  }

  /** At a glance: a fact, how big it gets, what it eats, how long it lives, and how it's doing. */
  #glance() {
    const { entry: e, info: i, d, cfg } = this;
    const { MEASURES, STATUS } = d.info;
    const [what, ...size] = i.size;
    const status = STATUS[i.status];
    const big = [`${lengthRange(size)}${PLAIN.includes(what) ? '' : ` ${MEASURES[what].toLowerCase()}`}`, i.weight && weightRange(i.weight)];
    return `<p class="species-fact">${esc(e.fact)}</p>
      <ul class="glance">
        ${line('ui:ruler', MEASURES[what], big.filter(Boolean).join(' · '))}
        ${i.food ? line('ui:apple', foodLabel(cfg.GROUPS, e), esc(i.food)) : ''}
        ${i.life ? line('ui:hourglass', 'Lives', esc(i.life)) : ''}
        ${status ? line('ui:shield', 'In the wild', `<b style="color:${status.colour}">${status.label}</b>`, status.colour) : ''}
      </ul>`;
  }

  /** Whether you could meet it right now, where it lives, and when it's about. */
  #whereAndWhen() {
    const { entry: e, farmed, cfg } = this;
    const ctx = this.d.context();
    const box = (kind, icon, text, signs) => `<div class="where"><p class="chance ${kind}">${svgIcon(icon, { size: 23 })}<span>${text}</span></p>${signs}</div>`;
    if (farmed) {
      const places = rescuedFrom(e, cfg.POI_KINDS, cfg.FARMS.TYPES).map((id) => cfg.POI_KINDS[id]);
      return box('care', 'ui:lock-open', 'Rescue one: it recovers while you walk, and moves to a sanctuary.', `<ul class="signs">${places.map((k) => sign(k.icon, k.label, { color: k.color })).join('')}</ul>`);
    }
    const chance = chanceNow(e, ctx, cfg.GROUPS);
    const home = homeHere(e, ctx.regions);
    const seasons = home?.seasons ?? e.seasons;
    const back = nextSeason(seasons, ctx.season);
    const [icon, text] = {
      now: ['ui:eye', 'Could be around you right now'],
      time: ['ui:hourglass', `Look ${or(e.time.map((t) => WHEN_ABOUT[t]))}`],
      season: [SEASON_ICON[back], `Back in ${back}`],
      visits: ['ui:sparkles', `A rare visitor here, in ${or(seasons)}`],
      region: ['ui:globe', 'Lives far from here'],
    }[chance];
    // The region it's at home in for someone here comes first: that's how local it is.
    const homes = [...e.lives].sort((a, b) => (b === home?.region) - (a === home?.region));
    return box(chance, icon, esc(text), `
      <p class="home">${svgIcon('ui:map-pin', { size: 19 })}${esc(e.lives.includes('*') ? 'At home all over the world' : `At home in ${regionList(homes, 3)}`)}</p>
      <ul class="signs">${e.biomes.map((b) => sign(cfg.BIOMES[b].icon, cfg.BIOMES[b].label, { color: cfg.BIOMES[b].color })).join('')}</ul>
      <ul class="signs">
        ${SEASONS.map((s) => sign(SEASON_ICON[s], cap(s), { on: seasons.includes(s), now: s === ctx.season })).join('')}
        <li class="between" aria-hidden="true"></li>
        ${Object.entries(DAYLIGHT_NAMES).map(([t, label]) => sign(DAYLIGHT_ICON[t], label, { on: e.time.includes(t), now: t === ctx.daylight })).join('')}
      </ul>`);
  }

  #buddy() {
    const { entry: e, cfg, movement, record } = this;
    if (!record || !canBeBuddy(cfg.GROUPS, e)) return '';
    const paw = svgIcon('ui:paw-print', { size: 21 });
    return movement.data.buddyId === e.id ? `<p class="species-walk">${paw}Your buddy</p>` : `<button type="button" class="btn-pill species-walk" data-act="buddy">${paw}Walk with it</button>`;
  }

  // --- what's folded up ---------------------------------------------------------------------------------

  /** Where, when and how this photo was taken, and how big the animal was. */
  #photo(look, have) {
    const { cfg, entry, info, d, collection } = this;
    const { SNAP, SKINS, BIOMES, ITEMS, SIZES, ROLLS } = cfg;
    const p = have.photo;
    const { count } = collection.looks(entry.id)[look];
    const shot = SNAP.TIERS[p.tier];
    const finish = this.#finish(look, have);
    const finer = this.#finish(look, { ...have, perfect: true });
    const buddy = p.buddy && d.byId.get(p.buddy);
    const bonuses = (p.bonuses || []).map((b) => `<i>${svgIcon(SNAP.BONUSES[b].icon, { size: 15, color: 'var(--amber)' })}${SNAP.BONUSES[b].label}</i>`).join('');
    const weather = [p.weather && cap(p.weather), p.tempC !== undefined && degrees(p.tempC)].filter(Boolean);
    const tile = (icon, text, more = '', color = 'currentColor') => `<li>${svgIcon(icon, { size: 21, color })}<b>${text}</b>${more && `<span>${more}</span>`}</li>`;
    const tiles = [
      tile('ui:calendar', day(p.at, 'short'), time(p.at)),
      p.area && tile('ui:map-pin', esc(p.area.name), esc(p.area.city || '')),
      p.biome && tile(BIOMES[p.biome]?.icon, BIOMES[p.biome]?.label, p.realm && esc(REGIONS[p.realm]?.name || ''), BIOMES[p.biome]?.color),
      p.season && tile(SEASON_ICON[p.season], cap(p.season), WHEN_TAKEN[p.daylight] || ''),
      weather.length && tile(WEATHER_ICON[p.weather] || 'ui:thermometer', weather[0], weather[1] || ''),
      shot && tile('ui:focus', shot.label, bonuses, shot.color),
      ITEMS[p.film] && tile('ui:film', ITEMS[p.film].label, ITEMS[p.film].about, ITEMS[p.film].color),
      tile(look === SHINY ? 'ui:sparkles' : 'ui:photos', this.#lookName(look), `1 in ${lookOdds(look, SKINS)} · met ${count === 1 ? 'once' : `${count} times`}`, look === SHINY ? 'var(--amber)' : lookTint(entry.tint, look, SKINS)),
      tile('ui:canister', ROLLS.FINISHES[finish].name, finer > finish ? `a Perfect shot: ${ROLLS.FINISHES[finer].name}` : '', ITEMS.roll.color),
      buddy && tile('ui:paw-print', esc(buddy.name), 'was with you', 'var(--rose)'),
    ];
    const why = cameraOf(entry, p, cfg) ? `<p class="species-note">${APPROACHES[entry.approach].why}</p>` : '';
    return `${why}<ul class="photo-facts">${tiles.filter(Boolean).join('')}</ul>${info && p.size !== undefined ? this.#gauge(p, SIZES) : ''}`;
  }

  /** How big this one was, on a ruler from the smallest to the largest. */
  #gauge(photo, SIZES) {
    const { info } = this;
    const [, min, max] = info.size;
    const { cm, g } = measure(info, photo, SIZES);
    const value = (icon, text) => `<span>${svgIcon(icon, { size: 21 })}<b>${text}</b></span>`;
    return `<div class="gauge">
      <div class="gauge-values">${value('ui:ruler', lengthText(cm))}${g === null ? '' : value('ui:weight', weightText(g))}<em class="tag">${sizeClass(photo.size, SIZES).label}</em></div>
      <div class="gauge-bar"><i style="left:${photo.size * 100}%"></i></div>
      <div class="gauge-ends"><span>${lengthText(min)}</span><span>${lengthText(max)}</span></div>
    </div>`;
  }

  #more() {
    const { entry: e, info: i, farmed } = this;
    return `<ul class="species-facts">${i.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <ul class="glance">
        ${line('ui:eye', farmed ? 'At a sanctuary' : 'How to find it', esc(i.spot))}
        ${(e.weather || []).map((w) => line(WEATHER_ICON[w], 'Weather', MORE_IN[w])).join('')}
        ${e.lives.length > 3 ? line('ui:map-pin', 'At home', esc(`At home in ${regionList(e.lives)}`)) : ''}
        ${e.winters ? line('ui:snowflake', 'In winter', esc(`Spends the winter in ${regionList(e.winters)}`)) : ''}
        ${e.brought ? line('ui:footprints', 'Brought by people', esc(`Brought by people to ${regionList(e.brought)}`)) : ''}
        ${e.visits ? line('ui:sparkles', 'Rare visitor', esc(`A rare visitor in ${regionList(e.visits.regions)}`)) : ''}
        ${line('ui:family', 'Family', esc(i.family))}
      </ul>`;
  }

  /** Your history with it. */
  #together() {
    const { entry: e, record: r, cfg, collection, passport, movement, info, farmed } = this;
    const bond = movement.data.bonds[e.id];
    const areas = passport.areasWith(e.id);
    const size = (s) => lengthText(measure(info, { size: s, build: 0 }, cfg.SIZES).cm);
    const measured = info && r.smallest !== undefined && r.count > 1;
    const inCare = movement.data.care.patients.filter((p) => p.speciesId === e.id).length;
    const stats = [
      stat('ui:calendar', day(r.firstAt), 'first met'),
      r.count && stat('ui:camera', r.count, r.count === 1 ? 'photo' : 'photos'),
      r.count && stat('ui:heart', r.atEase || 0, 'at ease'),
      r.count && stat('ui:photos', `${Object.keys(collection.looks(e.id)).length}/${allLooks(cfg.SKINS).length}`, 'looks'),
      measured && stat('ui:ruler', size(r.smallest), 'smallest'),
      measured && stat('ui:ruler', size(r.largest), 'largest'),
      inCare && stat('ui:hand-heart', inCare, 'in your care'),
      r.released && stat('ui:sprout', r.released, farmed ? 'rehomed' : 'released'),
      bond && stat('ui:paw-print', `${bond.hearts} ♥`, `bond level ${bondLevel(bond.hearts, cfg.MOVEMENT.BUDDY.LEVELS)}`),
    ];
    return `<div class="stats">${stats.filter(Boolean).join('')}</div>
      ${areas.length ? `<ul class="glance">${line('ui:map-pin', 'Seen in', esc(or(areas.map((a) => a.name), 'and')))}</ul>` : ''}`;
  }
}

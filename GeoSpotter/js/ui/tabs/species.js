// One species' own page, over the collection: your photo of each of its looks, with where, when and how you took it, its frame
// on film leaning against it (tap it to hold it to the light), and everything there is to tell about the species
// (data/species-info.js). What you've only seen on a lost roll shows that frame. What you don't know keeps its name to itself:
// only its shape, how rare it is, and where and when to look.

import { bondLevel } from '../../core/movement.js';
import { chanceNow, frameNumbers, nextSeason, rescuedFrom } from '../../core/field-guide.js';
import { canBeBuddy, groupHas, groupLabel, groupNoun } from '../../core/groups.js';
import { frameOf } from '../../core/rolls.js';
import { lengthRange, lengthText, measure, sizeClass, weightRange, weightText } from '../../core/size.js';
import { SHINY, allLooks, lookOdds, lookTint, skinById, usualLook } from '../../core/skins.js';
import { SEASONS } from '../../core/world.js';
import { svgIcon } from '../../data/icons.js';
import { DAYLIGHT_ICON, REALM_NAMES, SEASON_ICON, WEATHER_ICON } from '../../data/world-labels.js';
import { drawPage, filmFrame, framePicture } from '../film.js';
import { cap, day, esc, km } from '../format.js';
import { replay } from '../motion.js';
import { stat } from './parts.js';

const WHEN = { day: 'by day', twilight: 'at dawn and dusk', night: 'at night' };
const EXTRA = { rain: ['ui:cloud-rain', 'More of them come out in the rain'], snow: ['ui:cloud-snow', 'More of them come out in the snow'], clear: ['ui:sun', 'More of them come out in the sunshine'] };
const FEEDS = { plant: 'Feeds', tree: 'Feeds', fungus: 'Grows on' }; // what `food` means for what doesn't eat
const SWIPE_PX = 36; // across the picture: the next look

const or = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}` : words[0] || '');
const time = (t) => new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
const degrees = (c) => `${String(Math.round(c)).replace('-', '−')} °C`;
const chip = (icon, text, color = '') => `<span class="chip"${color && ` style="--c:${color}"`}>${icon && svgIcon(icon, { size: 15, color: color || 'currentColor' })}${esc(text)}</span>`;
const section = (icon, title, html) => `<section><h3>${svgIcon(icon, { size: 16 })}${esc(title)}</h3>${html}</section>`;
/** Rows of icon, label and text; empty ones are left out. */
const rows = (list) => `<dl class="facts">${list.filter(Boolean).map(([icon, label, text, color]) => `<div${color ? ` style="--c:${color}"` : ''}><dt>${svgIcon(icon, { size: 18 })}${esc(label)}</dt><dd>${text}</dd></div>`).join('')}</dl>`;
/** A row of steps (seasons, times of day): the ones that count are filled, now has a ring. */
const steps = (list) => `<ul class="steps">${list.map(({ icon, label, on, now }) => `<li class="${on ? 'on' : ''} ${now ? 'now' : ''}">${svgIcon(icon, { size: 20 })}<span>${label}</span></li>`).join('')}</ul>`;

export class SpeciesPage {
  /** @param {{cfg:object, collection:object, passport:object, movement:object}} services */
  constructor({ cfg, collection, passport, movement }) {
    Object.assign(this, { cfg, collection, passport, movement });
  }

  /**
   * @param {HTMLElement} el
   * @param {object} entry  the species
   * @param {{context:()=>object, info:object, byId:Map<string, object>, picture:Function, hold:(id:string, look:string|null)=>void, chooseBuddy:(id:string)=>void}} d
   *   context: the world now; info: data/species-info.js, or {} while it isn't loaded; picture: see drawPage in ui/film.js;
   *   hold: hold its film to the light
   */
  open(el, entry, d) {
    Object.assign(this, { el, entry, d, html: '' });
    this.look = this.#best;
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
    const html = this.#html();
    if (html === this.html) return;
    this.html = html;
    const page = drawPage(el, html, d.picture);
    page.addEventListener('click', (e) => this.#tap(e.target.closest('button')));
    this.#swipe(page.querySelector('.hero-picture'));
  }

  #tap(button) {
    if (!button || performance.now() - this.swipedAt < 80) return; // the click that ends a swipe
    const { look, act } = button.dataset;
    const again = look === this.look && !this.collection.looksOf(this.entry.id).includes(look); // one you haven't met: back to what you have
    if (look) this.#choose(again ? this.#best : look, 'swap-next');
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

  #lookName = (look) => (look === SHINY ? 'Shiny' : skinById(look, this.cfg.SKINS).label);
  #lostIn = (found) => this.cfg.ROLLS.PLACES.find((p) => p.id === found.place)?.name || '';
  /** The finish of a look's frame. have: core/collection.js picturesOf */
  #finish = (look, have) => frameOf(this.entry, look || usualLook(this.cfg.SKINS), have, { rules: this.cfg.ROLLS, groups: this.cfg.GROUPS }).finish;

  #caption(look, { photo, found }) {
    const { record, farmed, cfg } = this;
    if (photo) return `<b>${esc(photo.area?.name || cfg.BIOMES[photo.biome]?.label || this.#lookName(look))}</b><span>${day(photo.at)}</span>`;
    if (found) return `<b>On a lost roll</b><span>${day(found.at)}</span>`;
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
    const film = `<button type="button" class="hold ${have.photo ? '' : 'alone'}" data-act="hold">
        <span class="frame-film loose">${framePicture({ icon, picture, finish: this.#finish(look, have), size: have.photo ? 'frame' : 'slide' })}</span>
        <span class="hold-hint">${svgIcon('ui:sun', { size: 15 })}Hold to the light</span>
      </button>`;
    return `<figure class="hero-picture" style="--tint:${lookTint(e.tint, look || usualLook(cfg.SKINS), cfg.SKINS)}">
      ${have.photo ? paper('', ` data-picture="${esc(picture)}" data-size="print"`) : ''}
      ${onFilm ? film : paper('blank', '')}
      <figcaption>${this.#caption(look, have)}</figcaption>
    </figure>`;
  }

  // --- the page -----------------------------------------------------------------------------------------

  #html() {
    const { entry: e, record, known, cfg, collection, farmed, info, look: picked } = this;
    const { GROUPS, RARITY, SPAWNS, SKINS } = cfg;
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
    const chips = [
      chip(GROUPS[e.group].icon, groupLabel(GROUPS, e.group)),
      `<span class="chip"><i class="stars">${'★'.repeat(e.rarity)}${'☆'.repeat(4 - e.rarity)}</i>${RARITY[e.rarity]}</span>`,
      !farmed && chip('ui:camera', `${SPAWNS.POINTS[e.rarity]} XP a photo`),
      known && !record && chip('ui:eye', 'Seen on film, not met yet'),
    ].filter(Boolean);
    return `<article class="species" style="--tint:${e.tint}">
      <div class="species-hero">
        ${this.#picture(picked, have)}
        ${known && !farmed ? `<ul class="film looks">${strip.join('')}</ul>` : ''}
      </div>
      <div class="species-text">
        <header>
          ${known ? `<p class="species-no">No. ${frameNumbers(collection)[e.id]} in your collection</p>` : ''}
          <h2>${esc(known ? e.name : `Unknown ${groupNoun(GROUPS, e)}`)}</h2>
          ${known ? `<p class="species-sci">${esc(e.sci)}</p>` : ''}
          <div class="chip-line">${chips.join('')}</div>
        </header>
        ${this.#photo(picked, have)}
        ${known && info ? this.#about() : ''}
        ${this.#whereAndWhen()}
        ${record ? this.#together() : ''}
      </div>
    </article>`;
  }

  /** Where, when and how this photo was taken, and how big the animal was. */
  #photo(look, have) {
    const { cfg, known, record, farmed, entry, info, d, collection } = this;
    const { SNAP, SKINS, BIOMES, ITEMS, SIZES, ROLLS } = cfg;
    const { photo: p, found } = have;
    const note = (text) => `<p class="species-note">${text}</p>`;
    if (!known) return '';
    if (!look) return note(farmed ? 'You rescued one. Farm animals live nowhere in the wild, so there are no photos to take: this is its portrait.' : 'You met this one in care. Photograph one outside, and your own photo goes on the back of its film.');
    if (!p && found) return note(`Somebody else took this one: it was on a lost roll of film (${esc(this.#lostIn(found))}). ${record ? 'Photograph one like it' : 'Meet one and photograph it'}, and your own photo goes on its back.`);
    if (!p) return note(look === SHINY ? `About 1 in ${lookOdds(look, SKINS)} is shiny, and only you can see it. Keep looking!` : `You haven't met a ${this.#lookName(look).toLowerCase()} one yet: about 1 in ${lookOdds(look, SKINS)} looks like this.`);
    const { count } = collection.looks(entry.id)[look];
    const shot = SNAP.TIERS[p.tier];
    const finish = this.#finish(look, have);
    const finer = this.#finish(look, { ...have, perfect: true });
    const buddy = p.buddy && d.byId.get(p.buddy);
    const bonuses = (p.bonuses || []).map((b) => `<i>${svgIcon(SNAP.BONUSES[b].icon, { size: 14, color: '#e7a800' })}${SNAP.BONUSES[b].label}</i>`).join('');
    const weather = [p.weather && cap(p.weather), p.tempC !== undefined && degrees(p.tempC)].filter(Boolean);
    const tile = (icon, label, text, more = '', color = 'currentColor') => `<li>${svgIcon(icon, { size: 20, color })}<span>${label}</span><b>${text}</b>${more && `<small>${more}</small>`}</li>`;
    const tiles = [
      tile('ui:calendar', 'When', day(p.at, 'short'), time(p.at)),
      p.area && tile('ui:map-pin', 'Where', esc(p.area.name), esc(p.area.city || '')),
      p.biome && tile(BIOMES[p.biome]?.icon, 'Place', BIOMES[p.biome]?.label, p.realm && esc(REALM_NAMES[p.realm] || ''), BIOMES[p.biome]?.color),
      p.season && tile(SEASON_ICON[p.season], 'Season', cap(p.season), WHEN[p.daylight] || ''),
      weather.length && tile(WEATHER_ICON[p.weather] || 'ui:thermometer', 'Weather', weather[0], weather[1] || ''),
      shot && tile('ui:camera', 'Shot', shot.label, bonuses, shot.color),
      ITEMS[p.film] && tile('ui:film', 'Film', ITEMS[p.film].label, '', ITEMS[p.film].color),
      buddy && tile('ui:paw-print', 'With you', esc(buddy.name), 'your buddy', '#ff6f91'),
      tile(look === SHINY ? 'ui:sparkles' : 'ui:photos', 'Look', this.#lookName(look), `1 in ${lookOdds(look, SKINS)} · met ${count === 1 ? 'once' : `${count} times`}`, look === SHINY ? '#e7a800' : lookTint(entry.tint, look, SKINS)),
      tile('ui:canister', 'Kept on', ROLLS.FINISHES[finish].name, finer > finish ? `a Perfect shot: ${ROLLS.FINISHES[finer].name}` : '', ITEMS.roll.color),
    ];
    const gauge = info && p.size !== undefined ? this.#gauge(p, SIZES) : '';
    return section('ui:camera', 'This photo', `<ul class="photo-facts">${tiles.filter(Boolean).join('')}</ul>${gauge}`);
  }

  /** How big this one was, on a ruler from the smallest to the largest. */
  #gauge(photo, SIZES) {
    const { info, d } = this;
    const [what, min, max] = info.size;
    const { cm, g } = measure(info, photo, SIZES);
    const { label } = sizeClass(photo.size, SIZES);
    const value = (icon, text, of) => `<span>${svgIcon(icon, { size: 20 })}<b>${text}</b><small>${of}</small></span>`;
    return `<div class="gauge">
      <div class="gauge-values">${value('ui:ruler', lengthText(cm), d.info.MEASURES[what].toLowerCase())}${g === null ? '' : value('ui:weight', weightText(g), 'weight')}<em class="tag">${label}</em></div>
      <div class="gauge-bar"><i style="left:${photo.size * 100}%"></i></div>
      <div class="gauge-ends"><span>smallest: ${lengthText(min)}</span><span>largest: ${lengthText(max)}</span></div>
    </div>`;
  }

  /** What it's like: facts, and its size, food, family… */
  #about() {
    const { entry: e, info: i, d, farmed } = this;
    const { MEASURES, STATUS } = d.info;
    const [what, ...size] = i.size;
    const status = STATUS[i.status];
    return section('ui:book', 'About', `<ul class="species-facts">${[e.fact, ...i.facts].map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      ${rows([
        ['ui:ruler', MEASURES[what], lengthRange(size)],
        i.weight && ['ui:weight', 'Weight', weightRange(i.weight)],
        i.food && ['ui:apple', FEEDS[e.group] || 'Eats', esc(i.food)],
        i.life && ['ui:hourglass', 'Lives', esc(i.life)],
        ['ui:family', 'Family', esc(i.family)],
        status && ['ui:shield', 'In the wild', status.label, status.colour],
        ['ui:eye', farmed ? 'At a sanctuary' : 'How to find it', esc(i.spot)],
      ])}`);
  }

  /** Where it lives, when it's about, and whether you could meet it right now. */
  #whereAndWhen() {
    const { entry: e, farmed, cfg } = this;
    const ctx = this.d.context();
    if (farmed) {
      const places = rescuedFrom(e, cfg.POI_KINDS, cfg.FARMS.TYPES).map((id) => cfg.POI_KINDS[id]);
      return section('ui:map-pin', 'Where to meet one', `
        <p class="chance care">${svgIcon('ui:lock-open', { size: 20 })}<span>Rescue one. It recovers while you walk, then moves to a sanctuary.</span></p>
        <div class="chip-line">${places.map((k) => chip(k.icon, k.label, k.color)).join('')}</div>`);
    }
    const chance = chanceNow(e, ctx, cfg.GROUPS);
    const everywhere = e.realms.includes('*');
    const say = {
      now: ['ui:eye', 'Could be around you right now'],
      time: ['ui:hourglass', `Not at this hour: look ${or(e.time.map((t) => WHEN[t]))}`],
      season: [SEASON_ICON[nextSeason(e, ctx.season)], `Not this season: back in ${nextSeason(e, ctx.season)}`],
      region: ['ui:globe', 'Lives in another part of the world'],
    }[chance];
    return section('ui:map-pin', 'Where and when', `
      <p class="chance ${chance}">${svgIcon(say[0], { size: 20 })}<span>${say[1]}</span></p>
      <div class="chip-line">${e.biomes.map((b) => chip(cfg.BIOMES[b].icon, cfg.BIOMES[b].label, cfg.BIOMES[b].color)).join('')}</div>
      ${steps(SEASONS.map((s) => ({ icon: SEASON_ICON[s], label: cap(s), on: e.seasons.includes(s), now: s === ctx.season })))}
      ${steps(Object.keys(WHEN).map((t) => ({ icon: DAYLIGHT_ICON[t], label: { day: 'Day', twilight: 'Dawn & dusk', night: 'Night' }[t], on: e.time.includes(t), now: t === ctx.daylight })))}
      ${rows([
        ...(e.weather || []).map((w) => [EXTRA[w][0], 'Weather', EXTRA[w][1]]),
        ['ui:globe', 'Region', everywhere ? 'All over the world' : e.realms.map((r) => `${esc(REALM_NAMES[r])}${r === ctx.realm ? ' <em>(you are here)</em>' : ''}`).join('<br>')],
      ])}`);
  }

  /** Your history with it, and what it does as a buddy. */
  #together() {
    const { entry: e, record: r, cfg, collection, passport, movement, info, farmed, d } = this;
    const B = cfg.MOVEMENT.BUDDY;
    const bond = movement.data.bonds[e.id];
    const areas = passport.areasWith(e.id);
    const size = (s) => lengthText(measure(info, { size: s, build: 0 }, cfg.SIZES).cm);
    const measured = info && r.smallest !== undefined && r.count > 1;
    const inCare = movement.data.care.patients.filter((p) => p.speciesId === e.id);
    const stats = [
      stat('ui:calendar', day(r.firstAt), 'first met'),
      r.count && stat('ui:camera', r.count, r.count === 1 ? 'photo' : 'photos'),
      r.count && stat('ui:photos', `${Object.keys(collection.looks(e.id)).length} of ${allLooks(cfg.SKINS).length}`, 'looks photographed'),
      measured && stat('ui:ruler', size(r.smallest), 'your smallest'),
      measured && stat('ui:ruler', size(r.largest), 'your largest'),
      r.released && stat('ui:sprout', r.released, farmed ? 'rehomed' : 'released'),
      bond && stat('ui:heart', bond.hearts, `hearts · level ${bondLevel(bond.hearts, B.LEVELS)}`),
    ];
    return section('ui:heart', 'You and this species', `<div class="stats">${stats.filter(Boolean).join('')}</div>
      ${areas.length ? `<div class="chip-line">${areas.map((a) => chip('ui:map-pin', a.name)).join('')}</div>` : ''}
      ${inCare.length ? `<p class="species-note">${svgIcon('ui:hand-heart', { size: 18 })}${inCare.length === 1 ? 'One is' : `${inCare.length} are`} recovering in your care.</p>` : ''}
      ${canBeBuddy(cfg.GROUPS, e) ? this.#buddy(B) : ''}`);
  }

  #buddy(B) {
    const { entry: e, cfg, movement } = this;
    const home = cfg.BIOMES[e.biomes[0]]?.label.toLowerCase();
    const mine = movement.data.buddyId === e.id;
    return `<div class="species-buddy">${svgIcon('ui:paw-print', { size: 22, color: '#ff6f91' })}
      <p><b>${mine ? 'Your buddy' : 'As your buddy'}</b>${mine ? 'It walks with you now. ' : ''}A heart for every ${km(B.M_PER_HEART[e.rarity])} together${home ? `, twice as fast in its favourite place: ${home}` : ''}.</p>
      ${mine ? '' : '<button type="button" class="btn-pill" data-act="buddy">Walk with it</button>'}</div>`;
  }
}

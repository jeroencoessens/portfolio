// One species' own page: its photos on film or itself in 3D, and under that three tabs: what there is to know about it, your photos of it, and the
// two of you. One you've only seen on a lost roll shows that frame; one you don't know keeps its name to itself.

import { CONFIG } from '../../config.js';
import { bondLevel } from '../../core/walking/movement.js';
import { cameraOf, exposureWords } from '../../core/photo/exposure.js';
import { shotList } from '../../core/photo/hints.js';
import { factsOf, frameNumbers, nthFact, rescuedFrom } from '../../core/collection/field-guide.js';
import { pairList, pairsOf } from '../../core/collection/pairs.js';
import { canBeBuddy, groupHas, groupNoun } from '../../core/wildlife/groups.js';
import { frameOf } from '../../core/film/finish.js';
import { lengthRange, lengthText, measure, sizeClass, weightRange, weightText } from '../../core/wildlife/size.js';
import { SHINY, allLooks, coatOf, lookName, lookOdds, lookTint, usualLook } from '../../core/wildlife/skins.js';
import { seasonsHere } from '../../core/world/regions.js';
import { SEASONS, seasonThere } from '../../core/world/world.js';
import { svgIcon } from '../../render/base/icon.js';
import { CRAYONS, HUE_OF } from '../../data/screens/theme.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { APPROACHES, ROLES } from '../../data/wildlife/types.js';
import { WORDS } from '../../data/screens/words.js';
import { DAYLIGHT_ICON, DAYLIGHT_NAMES, MORE_IN, SEASON_ICON, WEATHER_ICON, WHEN_TAKEN } from '../../data/world/world-labels.js';
import { filmFrame, framePicture, rarityTag, shotSigns, shotWords, sideFilm } from '../film/film.js';
import { cap, day, esc, listOf, say, sayMany } from '../base/format.js';
import { replay } from '../base/motion.js';
import { drawPage } from '../base/page.js';
import { facts, pebble, wonder } from '../base/pieces.js';
import { chanceText, homeText, lookButton, regionList } from './finding.js';
import { pairLine } from './pairs.js';
import { Stand } from './stand.js';

const { BIOMES, GROUPS, ITEMS, POI_KINDS, ROLLS, SIZES, SKINS, SNAP } = CONFIG;
const W = WORDS.species;
const PLAIN = ['length', 'height']; // sizes that need no word: "wingspan" does

/** What you're looking at, on every species you go to: which tab, and whether it's in 3D. */
const shown = { tab: 'facts', solid: false };

const time = (t) => new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
const degrees = (c) => `${String(Math.round(c)).replace('-', '−')} °C`;
/** A row of pictograms: [[icon, label, hue, on?, now?], …]. */
const signs = (all) => `<ul class="signs">${all.map(([icon, title, hue, on = true, now = false]) => `<li>${pebble(icon, { hue, title, size: 20, cls: `low${on ? '' : ' off'}${now ? ' now' : ''}` })}</li>`).join('')}</ul>`;
/** What something is called, and under it what that means. attributes: they make it a button */
const line = (icon, name, more, attributes) => {
  const inside = `${pebble(icon)}<span class="row-words"><b>${name}</b><small>${esc(more)}</small></span>`;
  return attributes ? `<button type="button" class="toy tile row" ${attributes}>${inside}${svgIcon('ui:chevron-right')}</button>` : `<div class="row">${inside}</div>`;
};
const card = (html) => `<div class="card">${html}</div>`;

export class SpeciesPage {
  /**
   * @param {HTMLElement} el
   * @param {{collection, pairs, lookout, passport, movement, care}} saves
   * @param {{hold:(id:string, look:string|null)=>void, role:(role:string)=>void, buddy:(id:string)=>void, lookFor:(id:string)=>void,
   *          pair:(id:string)=>void}} on
   *   hold its film to the light; who else has this role; walk with it; look out for it, or stop doing so; go to a pair it's in
   */
  constructor(el, { collection, pairs, lookout, passport, movement, care }, on) {
    Object.assign(this, { el, collection, pairs, lookout, passport, movement, care, on });
    el.addEventListener('click', (e) => this.#tap(e.target.closest('button')));
  }

  /** You come from somewhere else, not from the species next to it. */
  start() {
    shown.tab = 'facts';
  }

  /** @param {object} entry  the species  @param {string|null} look  the one to show first; null: its best  @param {object} d  see draw() */
  open(entry, look, d) {
    this.entry = entry;
    this.look = look || this.#best;
    this.shot = null; // of its shot list: the one you tapped
    this.fact = 0; // which one you're reading
    this.draw(d);
  }

  /** The look of its best picture; null: there's only its portrait, or nothing yet. */
  get #best() {
    return this.collection.cover(this.entry.id)?.look || null;
  }

  /**
   * Draw it (again): nothing happens when nothing changed.
   * @param {{ctx:object, info:object, byId:Map<string, object>, picture:Function}} [d]
   *   ctx: the world now; info: data/wildlife/species-info.js, or {} while it isn't loaded; picture: see drawPage in ui/base/page.js
   */
  draw(d = this.d) {
    this.d = d;
    const { entry, collection } = this;
    this.record = collection.record(entry.id); // null: you haven't met it…
    this.known = collection.knows(entry.id); // …but you may have seen it on a lost roll
    this.info = d.info.SPECIES_INFO?.[entry.id];
    this.farmed = groupHas(GROUPS, entry, 'farmed');
    this.outside = this.record?.count > 0 || (this.farmed && !!this.record); // you stood before it: a photo of yours, or you freed it
    drawPage(this.el, this.#html(), d.picture);
    const place = this.el.querySelector('.stand-place');
    if (!place) return;
    this.stand ??= new Stand();
    this.stand.show(place, {
      entry,
      tint: lookTint(coatOf(entry), this.look || usualLook(SKINS), SKINS),
      edge: CRAYONS[HUE_OF.role[entry.role]].tint,
      dark: !!this.look && !collection.looksOf(entry.id).includes(this.look),
    });
  }

  #tap(button) {
    if (!button) return;
    const { look, shot, role, lookout, pair, tab, act } = button.dataset;
    const again = look === this.look && !this.collection.looksOf(this.entry.id).includes(look); // tapped again, and you don't have it: back to your best
    if (look) this.#choose(again ? this.#best : look);
    if (shot) this.shot = shot === this.shot ? null : shot;
    if (tab) shown.tab = tab;
    if (act === 'fact') this.fact++;
    if (act === 'solid') shown.solid = !shown.solid;
    if (shot || tab || ['fact', 'solid'].includes(act)) this.draw();
    if (role) this.on.role(role);
    if (act === 'hold') this.on.hold(this.entry.id, this.look);
    if (act === 'buddy') this.on.buddy(this.entry.id);
    if (lookout) this.on.lookFor(lookout);
    if (pair) this.on.pair(pair);
  }

  #choose(look) {
    if (look === this.look) return;
    this.look = look;
    this.draw();
    replay(this.el.querySelector('.species-film > *'), 'from-right');
  }

  // --- what you see ---

  /** have: see Collection.picturesOf */
  #finish = (look, have) => frameOf(this.entry, look || usualLook(SKINS), have, { rules: ROLLS, groups: GROUPS }).finish;

  #html() {
    const { entry: e, known, farmed, record, look, outside } = this;
    const have = look ? this.collection.picturesOf(e.id, look) : {};
    const tabs = ['facts', known && !farmed && 'photos', record && 'you'].filter(Boolean);
    const tab = tabs.includes(shown.tab) ? shown.tab : 'facts';
    const inside = { facts: () => this.#facts(), photos: () => this.#photos(look, have), you: () => this.#together() }[tab]();
    return `<article class="species" style="--own:${lookTint(e.tint, look || usualLook(SKINS), SKINS)}">
      <div class="species-film">${outside ? this.#solid(look, have) : this.#picture(look, have)}</div>
      <div class="stack">
        <div class="tags">${rarityTag(e.rarity)}</div>
        <h2 class="big">${esc(known ? e.name : say(W.unknown, groupNoun(GROUPS, e)))}</h2>
        ${known && !outside ? `<p>${record ? W.inCare : W.fromRoll}</p>` : ''}
        ${tabs.length > 1 ? `<div class="columns">${tabs.map((t) => `<button type="button" class="toy chip bold" data-tab="${t}" aria-pressed="${t === tab}">${W.tabs[t]}</button>`).join('')}</div>` : ''}
        ${inside}
      </div>
    </article>`;
  }

  /** On film or in 3D, and the button for the other one. */
  #solid(look, have) {
    const { solid } = shown;
    return `${solid ? '<div class="stand-place"></div>' : this.#picture(look, have)}
      <button type="button" class="toy round low other" data-act="solid" aria-label="${solid ? W.onFilm : W.solid}">${solid ? svgIcon('ui:film', { size: 26 }) : `<b>${W.threeD}</b>`}</button>`;
  }

  /** The look you picked: your photo on its film, or the one frame you have of it, or only its shape. */
  #picture(look, have) {
    const { entry: e, known, collection } = this;
    const light = `<span class="toy round low">${svgIcon('ui:sun', { size: 26 })}</span>`;
    const button = (cls, html) => `<button type="button" class="${cls}" data-act="hold" aria-label="${W.light}">${html}${light}</button>`;
    if (have.photo) return button('side-film', sideFilm(e, have.photo, frameNumbers(collection)[e.id], { look }));
    const onFilm = have.found || (known && !look);
    const frame = `<span class="frame-film loose">${framePicture({ icon: `art:${e.art}`, picture: onFilm ? `${e.id}/${look || ''}` : null, finish: this.#finish(look, have), size: 'slide' })}</span>`;
    return onFilm ? button('slide', frame) : `<div class="slide blank">${frame}</div>`;
  }

  // --- what there is to know ---

  #facts() {
    const { entry: e, known, info, pairs, collection, lookout, d } = this;
    const all = factsOf(e, info);
    const list = pairList(pairsOf(PAIRS, e.id), { saved: pairs, collection, byId: d.byId, regions: d.ctx.regions, groups: GROUPS });
    const its = ['ready', 'half', 'made', 'here', 'far'].flatMap((part) => list[part]);
    const role = ROLES[e.role];
    return `
      ${known ? wonder(nthFact(e, info, this.fact), { attributes: 'data-act="fact"', of: all.length, at: this.fact % all.length }) : ''}
      ${card(this.#where())}
      ${lookButton(e, { lookout, ctx: d.ctx })}
      ${its.map((p) => `<button type="button" class="toy tile pair" data-pair="${p.id}">${pairLine(p, { ...d, pairs, collection, lookout })}</button>`).join('')}
      ${line(role.icon, role.label, role.does, `data-role="${e.role}"`)}
      ${known && info ? card(this.#notes()) : ''}`;
  }

  #where() {
    const { entry: e, farmed, known, info } = this;
    const { ctx } = this.d;
    if (farmed) {
      const places = rescuedFrom(e, POI_KINDS, CONFIG.FARMS.TYPES);
      return `<p>${W.rescue}</p>${signs(places.map((id) => [POI_KINDS[id].icon, POI_KINDS[id].label, HUE_OF.kind[id]]))}`;
    }
    const seasons = seasonsHere(e, ctx.regions);
    return `<p class="bold">${esc(chanceText(e, ctx))}</p>
      ${signs(e.biomes.map((b) => [BIOMES[b].icon, BIOMES[b].label, HUE_OF.biome[b]]))}
      ${signs([
        ...SEASONS.map((s) => [SEASON_ICON[s], cap(s), HUE_OF.season[s], seasons.includes(s), s === ctx.season]),
        ...Object.entries(DAYLIGHT_NAMES).map(([t, label]) => [DAYLIGHT_ICON[t], label, HUE_OF.daylight[t], e.time.includes(t), t === ctx.daylight]),
      ])}
      ${facts([known && info && ['ui:eye', esc(info.spot)], e.lives.length && ['ui:map-pin', esc(homeText(e, ctx))]])}`;
  }

  #notes() {
    const { entry: e, info: i, d } = this;
    const { MEASURES, STATUS, THREATS } = d.info;
    const [what, ...size] = i.size;
    const big = [`${lengthRange(size)}${PLAIN.includes(what) ? '' : ` ${MEASURES[what].toLowerCase()}`}`, i.weight && weightRange(i.weight)];
    return facts([
      ['ui:ruler', big.filter(Boolean).join(' · ')],
      ['ui:apple', i.food && esc(i.food)],
      ['ui:hourglass', i.life && esc(i.life)],
      ['ui:family', `<i>${esc(e.sci)}</i>, ${esc(i.family)}`],
      ['ui:shield', STATUS[i.status]],
      ...(i.threats || []).map((t) => [THREATS[t].icon, esc(THREATS[t].text)]),
      e.lives.length > CONFIG.LOOKOUT.REGIONS && ['ui:map-pin', esc(say(W.homes.lives, regionList(e.lives)))],
      e.winters?.length && ['ui:snowflake', esc(say(W.winters, regionList(e.winters)))],
      e.brought?.length && ['ui:footprints', esc(say(W.brought, regionList(e.brought)))],
      e.visits && ['ui:sparkles', esc(say(W.visitor, regionList(e.visits.regions)))],
      ...(e.weather || []).map((w) => [WEATHER_ICON[w], MORE_IN[w]]),
    ]);
  }

  // --- your photos ---

  #photos(look, have) {
    const { entry: e, collection, outside } = this;
    const mine = collection.looksOf(e.id);
    const strip = allLooks(SKINS).map((l) =>
      filmFrame({
        data: `data-look="${l}"`,
        icon: `art:${e.art}`,
        name: lookName(l, SKINS),
        picture: mine.includes(l) ? `${e.id}/${l}` : null,
        finish: this.#finish(l, collection.picturesOf(e.id, l)),
        tint: lookTint(e.tint, l, SKINS),
        cls: l === look ? 'current' : '',
      })
    );
    const approach = APPROACHES[e.approach];
    return `
      <ul class="film looks">${strip.join('')}</ul>
      ${outside && !have.photo ? `<p>${have.found ? W.foundLook : say(look === SHINY ? W.oddsShiny : W.odds, lookOdds(look, SKINS))}</p>` : ''}
      ${card(`${outside ? this.#shots() : ''}${line(approach.icon, approach.mode, approach.tip)}`)}
      ${have.photo ? card(this.#photo(look, have)) : ''}`;
  }

  #shots() {
    const { entry: e, collection, shot } = this;
    const [list, have] = [shotList(e, CONFIG), collection.shotsOf(e.id)];
    const got = list.filter((b) => have.includes(b)).length;
    const how = shot && [`<b>${SNAP.BONUSES[shot].label}.</b>`, SNAP.BONUSES[shot].tip, shot === 'ease' && APPROACHES[e.approach].tip].filter(Boolean).join(' ');
    return `<p class="shot-list"><b>${W.shots}</b><b>${got}/${list.length}</b></p>
      ${shotSigns({ list, have }, (b) => `data-shot="${b}" aria-pressed="${b === shot}"`)}
      <p>${how || (got < list.length ? W.shotsTo : W.shotsDone)}</p>`;
  }

  #photo(look, have) {
    const { entry, info, d } = this;
    const { photo: p } = have;
    const camera = cameraOf(entry, p, CONFIG);
    const buddy = p.buddy && d.byId.get(p.buddy);
    const { cm, g } = info && p.size !== undefined ? measure(info, p, SIZES) : {};
    const biome = BIOMES[p.biome];
    const season = p.season && seasonThere({ season: p.season, zone: p.view?.zone });
    const when = [season && cap(season), WHEN_TAKEN[p.daylight]].filter(Boolean).join(', ');
    return facts([
      ['ui:focus', shotWords(p)],
      [look === SHINY ? 'ui:sparkles' : 'ui:photos', `${lookName(look, SKINS)}: ${say(W.odds, lookOdds(look, SKINS)).toLowerCase()}`],
      ['ui:calendar', `${day(p.at, 'short')}, ${time(p.at)}`],
      ['ui:map-pin', p.area && esc([p.area.name, p.area.city].filter(Boolean).join(', '))],
      biome && [biome.icon, biome.label],
      season && [SEASON_ICON[season], when],
      [WEATHER_ICON[p.weather] || 'ui:thermometer', [p.weather && cap(p.weather), p.tempC !== undefined && degrees(p.tempC)].filter(Boolean).join(', ')],
      cm && ['ui:ruler', [lengthText(cm), g !== null && weightText(g), sizeClass(p.size, SIZES).label.toLowerCase()].filter(Boolean).join(' · ')],
      p.shy && ['ui:heart', WORDS.photo.shy[p.shy - 1]],
      buddy && ['ui:paw-print', esc(buddy.name)],
      ['ui:film', [ITEMS[p.film]?.label, ROLLS.FINISHES[this.#finish(look, have)].name].filter(Boolean).join(' · ')],
      camera && ['ui:camera', `${exposureWords(camera).join(' · ')}<br>${APPROACHES[entry.approach].why}`],
    ]);
  }

  // --- the two of you ---

  #together() {
    const { entry: e, record: r, collection, passport, movement, care, info, farmed } = this;
    const buddy = canBeBuddy(GROUPS, e) && (movement.data.buddyId === e.id ? `<p class="kind">${svgIcon('ui:paw-print')}<b>${W.isBuddy}</b></p>` : `<button type="button" class="toy btn wide" data-act="buddy">${svgIcon('ui:paw-print')}${W.walk}</button>`);
    const bond = movement.data.bonds[e.id];
    const areas = passport.areasWith(e.id);
    const size = (s) => lengthText(measure(info, { size: s, build: 0 }, SIZES).cm);
    const inCare = care.data.patients.filter((p) => p.speciesId === e.id).length;
    return `${buddy || ''}${card(facts([
      ['ui:calendar', say(W.first, day(r.firstAt))],
      r.count > 0 && ['ui:camera', `${sayMany(W.photos, r.count)}, ${say(W.atEase, r.atEase || 0)}`],
      r.count > 0 && ['ui:photos', say(W.looks, Object.keys(collection.looks(e.id)).length, allLooks(SKINS).length)],
      info && r.smallest !== undefined && r.count > 1 && ['ui:ruler', say(W.sizes, size(r.smallest), size(r.largest))],
      inCare > 0 && ['ui:hand-heart', say(W.caring, inCare)],
      r.released > 0 && ['ui:sprout', sayMany(farmed ? W.rehomed : W.released, r.released)],
      bond && ['ui:heart', `${bond.hearts} ♥ · ${say(W.bond, bondLevel(bond.hearts, CONFIG.MOVEMENT.BUDDY.LEVELS))}`],
      areas.length > 0 && ['ui:map-pin', esc(say(W.seenIn, listOf(areas.map((a) => a.name), W.and)))],
    ]))}`;
  }
}

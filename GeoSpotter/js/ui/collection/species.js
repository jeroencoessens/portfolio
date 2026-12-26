// One species' own page, over everything else. In front: your photo of each of its looks on film (tap it to hold it to the light), its name, how rare
// it is, and its shot list (tap one: how you get it). Folded up, what helps you to find the next one, and what you did together. Last, for who's
// curious: field notes, with everything there is to know about it.
//
// What you've only seen on a lost roll shows that frame. What you don't know keeps its name to itself: only its shape, how rare it is, its
// types, and where and when to look.

import { CONFIG } from '../../config.js';
import { bondLevel } from '../../core/walking/movement.js';
import { cameraOf, exposureText } from '../../core/photo/exposure.js';
import { shotList } from '../../core/photo/hints.js';
import { chanceNow, frameNumbers, nextSeason, rescuedFrom } from '../../core/collection/field-guide.js';
import { canBeBuddy, groupHas, groupNoun } from '../../core/wildlife/groups.js';
import { homeHere } from '../../core/world/regions.js';
import { frameOf } from '../../core/film/finish.js';
import { lengthRange, lengthText, measure, sizeClass, weightRange, weightText } from '../../core/wildlife/size.js';
import { SHINY, allLooks, lookName, lookOdds, lookTint, usualLook } from '../../core/wildlife/skins.js';
import { SEASONS } from '../../core/world/world.js';
import { svgIcon } from '../../data/screens/icons.js';
import { REGIONS } from '../../data/world/regions.js';
import { THREATENED } from '../../data/collection/search.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { APPROACHES, ROLES } from '../../data/wildlife/types.js';
import { WORDS } from '../../data/screens/words.js';
import { DAYLIGHT_ICON, DAYLIGHT_NAMES, MORE_IN, SEASON_ICON, WEATHER_ICON, WHEN_ABOUT, WHEN_TAKEN } from '../../data/world/world-labels.js';
import { filmFrame, framePicture, rarityTag, shotSigns, shotWords, sideFilm } from '../film/film.js';
import { cap, day, esc, say, sayMany } from '../base/format.js';
import { replay } from '../base/motion.js';
import { drawPage } from '../base/page.js';
import { facts, fold, kind, pebble, tag } from '../base/pieces.js';

const { BIOMES, GROUPS, ITEMS, POI_KINDS, ROLLS, SIZES, SKINS, SNAP } = CONFIG;
const W = WORDS.species;
const PLAIN = ['length', 'height']; // sizes that need no word: "wingspan" does

const list = (words, last = W.or) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} ${last} ${words[words.length - 1]}` : words[0] || '');
/** Regions in a sentence: "Lapland, the Alps and Siberia"; most: this many, and the rest as a number. */
const regionList = (ids, most = Infinity) => {
  const names = ids.map((id) => (id === '*' ? W.everywhere : REGIONS[id].name.replace(/^The /, 'the ')));
  return list(names.length > most ? [...names.slice(0, most - 1), say(W.more, names.length - most + 1)] : names, W.and);
};
const time = (t) => new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
const degrees = (c) => `${String(Math.round(c)).replace('-', '−')} °C`;
/** A row of pictograms: [[icon, label, hue, on?, now?], …]. */
const signs = (all) => `<ul class="signs">${all.map(([icon, title, hue, on = true, now = false]) => `<li>${pebble(icon, { hue, title, cls: `${on ? '' : 'off'}${now ? ' now' : ''}` })}</li>`).join('')}</ul>`;

export class SpeciesPage {
  /**
   * @param {HTMLElement} el
   * @param {{collection:object, passport:object, movement:object, care:object}} saves
   * @param {{hold:(id:string, look:string|null)=>void, role:(role:string)=>void, buddy:(id:string)=>void}} on
   *   hold its film to the light; who else has this role; walk with it
   */
  constructor(el, { collection, passport, movement, care }, on) {
    Object.assign(this, { el, collection, passport, movement, care, on });
    el.addEventListener('click', (e) => this.#tap(e.target.closest('button')));
  }

  /** @param {object} entry  the species  @param {string|null} look  the one to show first; null: its best  @param {object} d  see draw() */
  open(entry, look, d) {
    this.entry = entry;
    this.look = look || this.#best;
    this.shot = null; // of its shot list: the one you tapped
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
    const { entry } = this;
    this.record = this.collection.record(entry.id); // null: you haven't met it…
    this.known = this.collection.knows(entry.id); // …but you may have seen it on a lost roll
    this.info = d.info.SPECIES_INFO?.[entry.id];
    this.farmed = groupHas(GROUPS, entry, 'farmed');
    drawPage(this.el, this.#html(), d.picture);
  }

  #tap(button) {
    if (!button) return;
    const { look, shot, role, act } = button.dataset;
    const again = look === this.look && !this.collection.looksOf(this.entry.id).includes(look); // one you haven't met: back to what you have
    if (look) this.#choose(again ? this.#best : look);
    if (shot) {
      this.shot = shot === this.shot ? null : shot;
      this.draw();
    }
    if (role) this.on.role(role);
    if (act === 'hold') this.on.hold(this.entry.id, this.look);
    if (act === 'buddy') this.on.buddy(this.entry.id);
  }

  #choose(look) {
    if (look === this.look) return;
    this.look = look;
    this.draw();
    replay(this.el.querySelector('.species-film > *'), 'from-right');
  }

  // --- what you see ---------------------------------------------------------------------------------------

  /** The finish of a look's frame. have: core/collection/collection.js picturesOf */
  #finish = (look, have) => frameOf(this.entry, look || usualLook(SKINS), have, { rules: ROLLS, groups: GROUPS }).finish;

  #html() {
    const { entry: e, known, collection, look, farmed, info } = this;
    const have = look ? collection.picturesOf(e.id, look) : {};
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
    const status = known && THREATENED.includes(info?.status) && this.d.info.STATUS[info.status];
    const now = chanceNow(e, this.d.ctx, GROUPS) === 'now' ? tag(W.outNow) : '';
    const buddy = this.record && canBeBuddy(GROUPS, e) && (this.movement.data.buddyId === e.id ? 'is' : 'can');
    const paw = svgIcon('ui:paw-print');
    const [role, approach] = [ROLES[e.role], APPROACHES[e.approach]];
    return `<article class="species" style="--own:${lookTint(e.tint, look || usualLook(SKINS), SKINS)}">
      <div>
        <div class="species-film hands-on${have.photo ? '' : ' alone'}">${this.#picture(look, have)}</div>
        ${known && !farmed ? `<ul class="film looks">${strip.join('')}</ul>` : ''}
      </div>
      <div>
        <div class="tags">${rarityTag(e.rarity)}${now}</div>
        <h2 class="big">${esc(known ? e.name : say(W.unknown, groupNoun(GROUPS, e)))}</h2>
        ${known && !have.photo ? `<p>${this.#why(look, have)}</p>` : ''}
        ${this.record?.count && !farmed ? this.#shots() : ''}
        <div class="kinds">${kind(role.icon, role.label, { attributes: `data-role="${e.role}"` })}${farmed ? '' : kind(approach.icon, approach.mode)}</div>
        ${buddy === 'can' ? `<button type="button" class="toy btn wide" data-act="buddy">${paw}${W.walk}</button>` : ''}
        ${buddy === 'is' ? `<p class="kind">${paw}<b>${W.isBuddy}</b></p>` : ''}
        <div class="stack">
          ${known ? fold('where', W.where, this.#where()) : `<div class="card">${this.#where()}</div>`}
          ${have.photo ? fold('photo', W.photo, this.#photo(look, have)) : ''}
          ${this.record ? fold('you', W.you, this.#together()) : ''}
          ${known && info ? fold('notes', W.notes, this.#notes(), status ? tag(status, 'auburn') : '') : ''}
        </div>
      </div>
    </article>`;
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

  /** Why there's no photo of yours here (yet). */
  #why(look, { found }) {
    if (!look) return this.farmed ? W.rescued : W.inCare;
    if (found) return W.fromRoll;
    return say(look === SHINY ? W.oddsShiny : W.odds, lookOdds(look, SKINS));
  }

  // --- what there's to read ---------------------------------------------------------------------------------

  /** What there is to get of it, and how: that depends on how it wants to be photographed. */
  #shots() {
    const { entry: e, collection, shot } = this;
    const [list, have] = [shotList(e, CONFIG), collection.shotsOf(e.id)];
    const got = list.filter((b) => have.includes(b)).length;
    const how = shot && [`<b>${SNAP.BONUSES[shot].label}.</b>`, SNAP.BONUSES[shot].tip, shot === 'ease' && APPROACHES[e.approach].tip].filter(Boolean).join(' ');
    return `<div class="shot-list">
      <p><b>${W.shots}</b><b>${got}/${list.length}</b></p>
      ${shotSigns({ list, have }, (b) => `data-shot="${b}" aria-pressed="${b === shot}"`)}
      <p>${how || (got < list.length ? W.shotsTo : W.shotsDone)}</p>
    </div>`;
  }

  /** A fact, what it does, how big it gets, what it eats, how long it lives, how it's doing (if that isn't well: why, and what helps), and more facts. */
  #notes() {
    const { entry: e, info: i, d } = this;
    const { MEASURES, STATUS, THREATS } = d.info;
    const [what, ...size] = i.size;
    const role = ROLES[e.role];
    const big = [`${lengthRange(size)}${PLAIN.includes(what) ? '' : ` ${MEASURES[what].toLowerCase()}`}`, i.weight && weightRange(i.weight)];
    return `<p><i>${esc(e.sci)}</i></p><p>${esc(e.fact)}</p>
      ${facts([
        [role.icon, esc(role.does)],
        ['ui:ruler', big.filter(Boolean).join(' · ')],
        ['ui:apple', i.food && esc(i.food)],
        ['ui:hourglass', i.life && esc(i.life)],
        ['ui:family', esc(i.family)],
        ['ui:shield', STATUS[i.status]],
        ...(i.threats || []).map((t) => [THREATS[t].icon, esc(THREATS[t].text)]),
      ])}
      ${i.facts.map((f) => `<p>${esc(f)}</p>`).join('')}`;
  }

  /** Whether you could meet it right now, where it lives, and when it's about. */
  #where() {
    const { entry: e, farmed, known, info } = this;
    const { ctx } = this.d;
    if (farmed) {
      const places = rescuedFrom(e, POI_KINDS, CONFIG.FARMS.TYPES);
      return `<p>${W.rescue}</p>${signs(places.map((id) => [POI_KINDS[id].icon, POI_KINDS[id].label, HUE_OF.kind[id]]))}`;
    }
    const chance = chanceNow(e, ctx, GROUPS);
    const home = homeHere(e, ctx.regions);
    const seasons = home?.seasons ?? e.seasons;
    const text = {
      now: W.now,
      time: say(W.time, list(e.time.map((t) => WHEN_ABOUT[t]))),
      season: say(W.season, nextSeason(seasons, ctx.season)),
      visits: say(W.visits, list(seasons)),
      region: W.far,
    }[chance];
    // The region it's at home in for someone here comes first: that's how local it is.
    const homes = [...e.lives].sort((a, b) => (b === home?.region) - (a === home?.region));
    const places = [
      homes.length && ['ui:map-pin', esc(homes.includes('*') ? W.world : say(W.home, regionList(homes, known ? Infinity : 3)))],
      e.winters?.length && ['ui:snowflake', esc(say(W.winters, regionList(e.winters)))],
      e.brought?.length && ['ui:footprints', esc(say(W.brought, regionList(e.brought)))],
      e.visits && ['ui:sparkles', esc(say(W.visitor, regionList(e.visits.regions)))],
    ].filter(Boolean);
    const more = [...(e.weather || []).map((w) => [WEATHER_ICON[w], MORE_IN[w]]), info && ['ui:eye', esc(info.spot)]];
    return `<p><b>${esc(text)}</b></p>
      ${facts(known ? [...places, ...more] : places.slice(0, 1))}
      ${signs(e.biomes.map((b) => [BIOMES[b].icon, BIOMES[b].label, HUE_OF.biome[b]]))}
      ${signs(SEASONS.map((s) => [SEASON_ICON[s], cap(s), HUE_OF.season[s], seasons.includes(s), s === ctx.season]))}
      ${signs(Object.entries(DAYLIGHT_NAMES).map(([t, label]) => [DAYLIGHT_ICON[t], label, HUE_OF.daylight[t], e.time.includes(t), t === ctx.daylight]))}`;
  }

  /** How well you did it, and where and when; in what weather, how big the animal was, and what the camera did. */
  #photo(look, have) {
    const { entry, info, d } = this;
    const { photo: p } = have;
    const camera = cameraOf(entry, p, CONFIG);
    const buddy = p.buddy && d.byId.get(p.buddy);
    const { cm, g } = info && p.size !== undefined ? measure(info, p, SIZES) : {};
    const biome = BIOMES[p.biome];
    const when = [p.season && cap(p.season), WHEN_TAKEN[p.daylight]].filter(Boolean).join(', ');
    return facts([
      ['ui:focus', shotWords(p)],
      [look === SHINY ? 'ui:sparkles' : 'ui:photos', `${lookName(look, SKINS)}: ${say(W.odds, lookOdds(look, SKINS)).toLowerCase()}`],
      ['ui:calendar', `${day(p.at, 'short')}, ${time(p.at)}`],
      ['ui:map-pin', p.area && esc([p.area.name, p.area.city].filter(Boolean).join(', '))],
      biome && [biome.icon, biome.label],
      p.season && [SEASON_ICON[p.season], when],
      [WEATHER_ICON[p.weather] || 'ui:thermometer', [p.weather && cap(p.weather), p.tempC !== undefined && degrees(p.tempC)].filter(Boolean).join(', ')],
      cm && ['ui:ruler', [lengthText(cm), g !== null && weightText(g), sizeClass(p.size, SIZES).label.toLowerCase()].filter(Boolean).join(' · ')],
      p.shy && ['ui:heart', WORDS.photo.shy[p.shy - 1]],
      buddy && ['ui:paw-print', esc(buddy.name)],
      ['ui:film', [ITEMS[p.film]?.label, ROLLS.FINISHES[this.#finish(look, have)].name].filter(Boolean).join(' · ')],
      camera && ['ui:camera', `${exposureText(camera)}<br>${APPROACHES[entry.approach].why}`],
    ]);
  }

  /** Your history with it. */
  #together() {
    const { entry: e, record: r, collection, passport, movement, care, info, farmed } = this;
    const bond = movement.data.bonds[e.id];
    const areas = passport.areasWith(e.id);
    const size = (s) => lengthText(measure(info, { size: s, build: 0 }, SIZES).cm);
    const inCare = care.data.patients.filter((p) => p.speciesId === e.id).length;
    return facts([
      ['ui:calendar', say(W.first, day(r.firstAt))],
      r.count > 0 && ['ui:camera', `${sayMany(W.photos, r.count)}, ${say(W.atEase, r.atEase || 0)}`],
      r.count > 0 && ['ui:photos', say(W.looks, Object.keys(collection.looks(e.id)).length, allLooks(SKINS).length)],
      info && r.smallest !== undefined && r.count > 1 && ['ui:ruler', say(W.sizes, size(r.smallest), size(r.largest))],
      inCare > 0 && ['ui:hand-heart', say(W.caring, inCare)],
      r.released > 0 && ['art:sprout', sayMany(farmed ? W.rehomed : W.released, r.released)],
      bond && ['ui:heart', `${bond.hearts} ♥ · ${say(W.bond, bondLevel(bond.hearts, CONFIG.MOVEMENT.BUDDY.LEVELS))}`],
      areas.length > 0 && ['ui:map-pin', esc(say(W.seenIn, list(areas.map((a) => a.name), W.and)))],
    ]);
  }
}

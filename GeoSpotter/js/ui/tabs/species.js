// One species' own page, over everything else: your photo of each of its looks on film (tap it to hold it to the light), its name, what it
// does for nature, how you photograph it, and how rare it is. What there's to read is folded up by what you'd want to know: about it,
// where and when to look, how to photograph it, this photo, and the two of you.
//
// What you've only seen on a lost roll shows that frame. What you don't know keeps its name to itself: only its shape, how rare it is, its
// types, and where and when to look.

import { bondLevel } from '../../core/movement.js';
import { cameraOf, exposureText } from '../../core/exposure.js';
import { chanceNow, frameNumbers, nextSeason, rescuedFrom } from '../../core/field-guide.js';
import { canBeBuddy, groupHas, groupNoun } from '../../core/groups.js';
import { homeHere } from '../../core/regions.js';
import { frameOf } from '../../core/rolls.js';
import { lengthRange, lengthText, measure, sizeClass, weightRange, weightText } from '../../core/size.js';
import { SHINY, allLooks, lookName, lookOdds, lookTint, usualLook } from '../../core/skins.js';
import { SEASONS } from '../../core/world.js';
import { svgIcon } from '../../data/icons.js';
import { REGIONS } from '../../data/regions.js';
import { THREATENED } from '../../data/search.js';
import { HUE_OF } from '../../data/theme.js';
import { APPROACHES, ROLES } from '../../data/types.js';
import { WORDS } from '../../data/words.js';
import { DAYLIGHT_ICON, DAYLIGHT_NAMES, MORE_IN, SEASON_ICON, WEATHER_ICON, WHEN_ABOUT, WHEN_TAKEN } from '../../data/world-labels.js';
import { edgePrint, filmFrame, framePicture, rarityMark } from '../film.js';
import { cap, day, esc, say, sayMany } from '../format.js';
import { replay } from '../motion.js';
import { drawPage } from '../page.js';
import { facts, fold, kind, pebble, tag, unfold } from '../pieces.js';

const W = WORDS.species;
const SWIPE_PX = 36; // across the picture: the next look
const PLAIN = ['length', 'height']; // sizes that need no word: "wingspan" does
const SWAPS = ['swap-next', 'swap-prev'];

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
  /** @param {{cfg:object, collection:object, passport:object, movement:object}} services */
  constructor({ cfg, collection, passport, movement }) {
    Object.assign(this, { cfg, collection, passport, movement });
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
    unfold(page);
    page.addEventListener('click', (e) => this.#tap(e.target.closest('button')));
    this.#swipe(page.querySelector('.species-film'));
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
    replay(this.el.querySelector('.species-film > *'), swap, SWAPS);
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

  // --- what you see ---------------------------------------------------------------------------------------

  #lookName = (look) => lookName(look, this.cfg.SKINS);
  /** The finish of a look's frame. have: core/collection.js picturesOf */
  #finish = (look, have) => frameOf(this.entry, look || usualLook(this.cfg.SKINS), have, { rules: this.cfg.ROLLS, groups: this.cfg.GROUPS }).finish;

  #html() {
    const { entry: e, known, cfg, collection, look, farmed, info } = this;
    const { GROUPS, RARITY, SKINS } = cfg;
    const have = look ? collection.picturesOf(e.id, look) : {};
    const mine = collection.looksOf(e.id);
    const strip = allLooks(SKINS).map((l) =>
      filmFrame({
        data: `data-look="${l}"`,
        icon: `art:${e.art}`,
        name: this.#lookName(l),
        picture: mine.includes(l) ? `${e.id}/${l}` : null,
        finish: this.#finish(l, collection.picturesOf(e.id, l)),
        tint: lookTint(e.tint, l, SKINS),
        cls: l === look ? 'current' : '',
      })
    );
    const status = known && THREATENED.includes(info?.status) && this.d.info.STATUS[info.status].label;
    const now = chanceNow(e, this.d.context(), GROUPS) === 'now' ? tag(W.outNow) : '';
    const buddy = this.record && canBeBuddy(GROUPS, e) && (this.movement.data.buddyId === e.id ? 'is' : 'can');
    const paw = svgIcon('ui:paw-print');
    const [role, approach] = [ROLES[e.role], APPROACHES[e.approach]];
    return `<article class="species" style="--own:${lookTint(e.tint, look || usualLook(SKINS), SKINS)}">
      <div>
        <div class="species-film${have.photo ? '' : ' alone'}">${this.#picture(look, have)}</div>
        ${known && !farmed ? `<ul class="film looks">${strip.join('')}</ul>` : ''}
      </div>
      <div>
        <h2 class="big">${esc(known ? e.name : say(W.unknown, groupNoun(GROUPS, e)))}</h2>
        ${known ? `<p class="quiet"><i>${esc(e.sci)}</i></p>` : ''}
        <div class="kinds">${kind(role.icon, role.label, { attributes: `data-role="${e.role}"` })}${kind(approach.icon, approach.mode)}<span class="kind">${rarityMark(e.rarity)}${RARITY[e.rarity]}</span></div>
        ${known && !have.photo ? `<p>${this.#why(look, have)}</p>` : ''}
        ${buddy === 'can' ? `<button type="button" class="toy btn wide" data-act="buddy">${paw}${W.walk}</button>` : ''}
        ${buddy === 'is' ? `<p class="kind">${paw}<b>${W.isBuddy}</b></p>` : ''}
        <div class="stack">
          ${known && info ? fold('about', W.about, this.#about(), status ? tag(status, 'coral') : '') : ''}
          ${known ? fold('where', W.where, this.#where(), now) : `<div class="card">${this.#where()}</div>`}
          ${farmed ? '' : fold('camera', W.camera, this.#camera(look, have))}
          ${have.photo ? fold('photo', W.photo, this.#photo(look, have.photo)) : ''}
          ${this.record ? fold('you', W.you, this.#together()) : ''}
        </div>
      </div>
    </article>`;
  }

  /** The look you picked: your photo on its film, or the one frame you have of it, or only its shape. */
  #picture(look, have) {
    const { entry: e, known, cfg, collection } = this;
    const icon = `art:${e.art}`;
    const picture = `${e.id}/${look || ''}`;
    const light = `<span class="toy round low">${svgIcon('ui:sun', { size: 26 })}</span>`;
    const button = (cls, html) => `<button type="button" class="${cls}" data-act="hold" aria-label="${W.light}">${html}${light}</button>`;
    if (have.photo) {
      const { top, bottom } = edgePrint(e, have.photo, frameNumbers(collection)[e.id], cfg);
      return button('side-film', `<span class="film-edge">${top}</span><span class="side-photo" data-picture="${esc(picture)}" data-size="print">${svgIcon(icon, { size: 110, stroke: 1.4 })}</span><span class="film-edge">${bottom}</span>`);
    }
    const onFilm = have.found || (known && !look);
    const frame = `<span class="frame-film loose">${framePicture({ icon, picture: onFilm ? picture : null, finish: this.#finish(look, have), size: 'slide' })}</span>`;
    return onFilm ? button('slide', frame) : `<div class="slide blank">${frame}</div>`;
  }

  /** Why there's no photo of yours here (yet). */
  #why(look, { found }) {
    if (!look) return this.farmed ? W.rescued : W.inCare;
    if (found) return W.fromRoll;
    return say(look === SHINY ? W.oddsShiny : W.odds, lookOdds(look, this.cfg.SKINS));
  }

  // --- what there's to read ---------------------------------------------------------------------------------

  /** A fact, what it does, how big it gets, what it eats, how long it lives, how it's doing, and more facts. */
  #about() {
    const { entry: e, info: i, d } = this;
    const { MEASURES, STATUS } = d.info;
    const [what, ...size] = i.size;
    const role = ROLES[e.role];
    const status = STATUS[i.status];
    const big = [`${lengthRange(size)}${PLAIN.includes(what) ? '' : ` ${MEASURES[what].toLowerCase()}`}`, i.weight && weightRange(i.weight)];
    return `<p>${esc(e.fact)}</p>
      ${facts([
        [role.icon, esc(role.does)],
        ['ui:ruler', big.filter(Boolean).join(' · ')],
        ['ui:apple', i.food && esc(i.food)],
        ['ui:hourglass', i.life && esc(i.life)],
        ['ui:shield', status?.label],
        ['ui:family', esc(i.family)],
      ])}
      ${i.facts.map((f) => `<p>${esc(f)}</p>`).join('')}`;
  }

  /** Whether you could meet it right now, where it lives, and when it's about. */
  #where() {
    const { entry: e, farmed, known, info, cfg } = this;
    const ctx = this.d.context();
    if (farmed) {
      const places = rescuedFrom(e, cfg.POI_KINDS, cfg.FARMS.TYPES);
      return `<p>${W.rescue}</p>${signs(places.map((id) => [cfg.POI_KINDS[id].icon, cfg.POI_KINDS[id].label, HUE_OF.kind[id]]))}`;
    }
    const chance = chanceNow(e, ctx, cfg.GROUPS);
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
    const rare = known ? [
      e.winters?.length && ['ui:snowflake', esc(say(W.winters, regionList(e.winters)))],
      e.brought?.length && ['ui:footprints', esc(say(W.brought, regionList(e.brought)))],
      e.visits && ['ui:sparkles', esc(say(W.visitor, regionList(e.visits.regions)))],
      ...(e.weather || []).map((w) => [WEATHER_ICON[w], MORE_IN[w]]),
      info && ['ui:eye', esc(info.spot)],
    ] : [];
    return `<p><b>${esc(text)}</b></p>
      ${facts([['ui:map-pin', esc(e.lives.includes('*') ? W.world : say(W.home, regionList(homes, known ? Infinity : 3)))], ...rare])}
      ${signs(e.biomes.map((b) => [cfg.BIOMES[b].icon, cfg.BIOMES[b].label, HUE_OF.biome[b]]))}
      ${signs(SEASONS.map((s) => [SEASON_ICON[s], cap(s), HUE_OF.season[s], seasons.includes(s), s === ctx.season]))}
      ${signs(Object.entries(DAYLIGHT_NAMES).map(([t, label]) => [DAYLIGHT_ICON[t], label, HUE_OF.daylight[t], e.time.includes(t), t === ctx.daylight]))}`;
  }

  /** What to do, and what the camera did when you took this one. */
  #camera(look, { photo, ...have }) {
    const { entry: e, cfg } = this;
    const { SNAP, ITEMS, ROLLS } = cfg;
    const { icon, tip, why } = APPROACHES[e.approach];
    const camera = photo && cameraOf(e, photo, cfg);
    const shot = photo && [SNAP.TIERS[photo.tier]?.label, ...(photo.bonuses || []).map((b) => SNAP.BONUSES[b].label)];
    const finish = this.#finish(look, { photo, ...have });
    return facts([
      [icon, tip],
      camera && ['ui:camera', `${exposureText(camera)}<br>${why}`],
      shot && ['ui:focus', shot.filter(Boolean).join(', ')],
      photo && ['ui:film', [ITEMS[photo.film]?.label, ROLLS.FINISHES[finish].name].filter(Boolean).join(' · ')],
    ]);
  }

  /** Where and when you took this photo, in what weather, and how big the animal was. */
  #photo(look, p) {
    const { cfg, entry, info, d, collection } = this;
    const { SKINS, BIOMES, SIZES } = cfg;
    const buddy = p.buddy && d.byId.get(p.buddy);
    const { cm, g } = info && p.size !== undefined ? measure(info, p, SIZES) : {};
    const biome = BIOMES[p.biome];
    const when = [p.season && cap(p.season), WHEN_TAKEN[p.daylight]].filter(Boolean).join(', ');
    return facts([
      ['ui:calendar', `${day(p.at, 'short')}, ${time(p.at)}`],
      ['ui:map-pin', p.area && esc([p.area.name, p.area.city].filter(Boolean).join(', '))],
      biome && [biome.icon, biome.label],
      p.season && [SEASON_ICON[p.season], when],
      [WEATHER_ICON[p.weather] || 'ui:thermometer', [p.weather && cap(p.weather), p.tempC !== undefined && degrees(p.tempC)].filter(Boolean).join(', ')],
      cm && ['ui:ruler', [lengthText(cm), g !== null && weightText(g), sizeClass(p.size, SIZES).label.toLowerCase()].filter(Boolean).join(' · ')],
      [look === SHINY ? 'ui:sparkles' : 'ui:photos', `${this.#lookName(look)}: ${say(W.odds, lookOdds(look, SKINS)).toLowerCase()}`],
      buddy && ['ui:paw-print', esc(buddy.name)],
      ['ui:camera', sayMany(W.photos, collection.looks(entry.id)[look].count)],
    ]);
  }

  /** Your history with it. */
  #together() {
    const { entry: e, record: r, cfg, collection, passport, movement, info, farmed } = this;
    const bond = movement.data.bonds[e.id];
    const areas = passport.areasWith(e.id);
    const size = (s) => lengthText(measure(info, { size: s, build: 0 }, cfg.SIZES).cm);
    const inCare = movement.data.care.patients.filter((p) => p.speciesId === e.id).length;
    return facts([
      ['ui:calendar', say(W.first, day(r.firstAt))],
      r.count > 0 && ['ui:camera', `${sayMany(W.photos, r.count)}, ${say(W.atEase, r.atEase || 0)}`],
      r.count > 0 && ['ui:photos', say(W.looks, Object.keys(collection.looks(e.id)).length, allLooks(cfg.SKINS).length)],
      info && r.smallest !== undefined && r.count > 1 && ['ui:ruler', say(W.sizes, size(r.smallest), size(r.largest))],
      inCare > 0 && ['ui:hand-heart', say(W.caring, inCare)],
      r.released > 0 && ['ui:sprout', sayMany(farmed ? W.rehomed : W.released, r.released)],
      bond && ['ui:heart', `${bond.hearts} ♥ · ${say(W.bond, bondLevel(bond.hearts, cfg.MOVEMENT.BUDDY.LEVELS))}`],
      areas.length > 0 && ['ui:map-pin', esc(say(W.seenIn, list(areas.map((a) => a.name), W.and)))],
    ]);
  }
}

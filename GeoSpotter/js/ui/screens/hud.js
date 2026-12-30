// The HUD: everything drawn over the map. It only draws: app/screens/hud.js decides what to show.

import { CONFIG } from '../../config.js';
import { clamp } from '../../core/base/maths.js';
import { svgIcon } from '../../render/base/icon.js';
import { WORDS } from '../../data/screens/words.js';
import { away, esc, km, say, sayMany } from '../base/format.js';
import { amount, dots, pebble } from '../base/pieces.js';
import { rarityMark } from '../film/film.js';

const W = WORDS.hud;
const $ = (id) => document.getElementById(id);
const LONG = { WORD: 10, NAME: 15 }; // letters: a name with more than this is written smaller, or it wouldn't fit on the sign

export class Hud {
  constructor() {
    this.handlers = {};
    this.toastTimer = null;
    this.toastRead = null; // tells whoever showed the message on screen that it's gone
    this.inBag = {}; // {film, todo}
    const buttons = { 'btn-debug': 'toggleDebug', 'btn-profile': 'openProfile', 'btn-bag': 'openBag', 'btn-context': 'openContext', 'btn-corner': 'openCorner', sign: 'act' };
    for (const [id, handler] of Object.entries(buttons)) {
      $(id).addEventListener('click', () => {
        this.used = $(id);
        this.handlers[handler]?.(this.shown);
      });
    }
    $('lookout').style.setProperty('--sought', CONFIG.COLORS.SOUGHT);
    $('lookout').addEventListener('click', (e) => this.handlers.faceTo?.(e.target.closest('button')?.dataset.id));
    $('btn-debug').innerHTML = svgIcon('ui:bug', { size: 18 });
    $('bag-icon').innerHTML = svgIcon('ui:backpack', { size: 32 });
    $('corner-icon').innerHTML = svgIcon('art:flower', { size: 26 });
  }

  /** Its callbacks: toggleDebug, openProfile, openBag, openContext, openCorner, act(key of what's shown), faceTo(id of what you look out for). */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  /** Something lies over the whole map: the keyboard stays out of here, and comes back to the button you used. */
  set covered(on) {
    const el = $('hud');
    if (el.inert === on) return;
    el.inert = on;
    if (!on && document.activeElement === document.body) this.used?.focus({ preventScroll: true });
  }

  showHud(mode) {
    $('hud').hidden = false;
    this.setMode(mode);
  }

  /** False until the world is there: nobody sees what it says before that. */
  get isShown() {
    return !$('hud').hidden;
  }

  /** The tag at the top right: "Demo", or how far off your position may be, when that's a lot. */
  setMode(mode, accuracyM = 0) {
    const weak = mode === 'gps' && accuracyM > CONFIG.GEO.WEAK_M;
    const tag = $('mode-badge');
    tag.hidden = mode === 'gps' && !weak;
    tag.classList.toggle('hue-auburn', weak);
    tag.textContent = weak ? say(W.weakGps, Math.round(accuracyM)) : W.demoTag;
  }

  setDebugOpen(open) {
    $('btn-debug').setAttribute('aria-expanded', String(open));
  }

  /** What to see at a glance about where and when you are. label: for screen readers */
  setContextButton(icon, label) {
    if (icon === this.context) return;
    this.context = icon;
    $('btn-context').innerHTML = svgIcon(icon, { size: 28 });
    $('btn-context').setAttribute('aria-label', `${W.now}: ${label}`);
  }

  /**
   * What's in reach, and what you can do with it; null: nothing is.
   * @param {{key:string, art:string, own?:string, hue?:string, name:string, rarity?:number, act?:string, sign?:string, can?:boolean,
   *          more?:{icon?:string, text?:string}, dots?:boolean[]}|null} it
   *   art: an icon id ('art:…' for wildlife, 'ui:…' for places); own: an animal's own colour; hue: the crayon of anything else; rarity: of wildlife;
   *   act: what you can do, or what keeps you from it, for a screen reader, and sign: its pictogram; can: you can do it now;
   *   more: under its name: your last film, how many are waiting, how long still; dots: how much of its area you've done
   */
  setInteraction(it) {
    const key = it ? JSON.stringify(it) : '';
    if (key === this.interactKey) return;
    this.interactKey = key;
    this.shown = it?.key;
    const el = $('sign');
    el.hidden = !it;
    if (!it) return;
    const long = it.name.length > LONG.NAME || it.name.split(/[ -]/).some((word) => word.length > LONG.WORD);
    el.className = `toy btn sign${it.can ? ' go' : ''}${it.act ? '' : ' still'}${long ? ' long' : ''}`;
    const { icon, text = '' } = it.more || {};
    const under = (it.rarity >= CONFIG.RARE_FROM ? rarityMark(it.rarity) : '') + (it.more ? amount(icon, esc(text), { size: 18 }) : '');
    el.innerHTML = `
      <span class="sign-art">${pebble(it.art, { ...it, size: 38 })}${it.sign ? `<span class="sign-does">${svgIcon(it.sign, { size: 20 })}</span>` : ''}</span>
      <span class="sign-words">
        <b class="two-lines">${esc(it.name)}</b>
        ${under && `<span class="gifts small">${under}</span>`}
        ${dots(it.dots)}
      </span>`;
    el.setAttribute('aria-label', [it.act, it.name].filter(Boolean).join(': '));
  }

  /**
   * What you look out for and is around: who, how far, and which way.
   * @param {{id:string, art:string, own:string, name:string, d:number, bearing:number}[]} list  own: its colour; d: metres; bearing: from north
   */
  setLookout(list) {
    const el = $('lookout');
    const who = list.map(({ id }) => id).join();
    if (who !== this.sought) {
      this.sought = who;
      el.innerHTML = list.map(({ id, art, own }) => `<button type="button" class="sought" data-id="${esc(id)}">${pebble(`art:${art}`, { own, size: 28 })}<b></b></button>`).join('');
    }
    list.forEach(({ name, d, bearing }, i) => {
      const button = el.children[i];
      button.style.setProperty('--at', `${Math.round(bearing)}deg`);
      button.lastChild.textContent = km(d);
      button.setAttribute('aria-label', `${name}: ${away(d)}`);
    });
  }

  /** Which way the map is turned: the arrows of what you look out for turn with it. */
  setBearing(degrees) {
    if (this.sought) $('lookout').style.setProperty('--map', `${-degrees.toFixed(1)}deg`);
  }

  /** The ring around a button: 0 = empty, 1 = full. */
  #fill(ring, fraction) {
    ring.style.strokeDashoffset = String(1 - clamp(fraction));
  }

  /** fraction: of this level, 0…1 */
  setXp(level, fraction) {
    $('level-badge').textContent = String(level);
    $('btn-profile').setAttribute('aria-label', say(W.profile, level));
    this.#fill($('xp-fill'), fraction);
  }

  /** fraction: of the pollen a wild corner takes, 0…1; full, the flower beats */
  setPollen(fraction) {
    this.#fill($('pollen-fill'), fraction);
    $('btn-corner').classList.toggle('ripe', fraction >= 1);
  }

  setCorner(open) {
    $('btn-corner').classList.toggle('open', open);
  }

  /** Your buddy on the profile button; null: you walk alone. @param {{art:string, mood:'happy'|'calm'|'sleepy'}|null} b */
  setBuddy(b) {
    const icon = !b ? 'ui:user-round' : b.mood === 'sleepy' ? 'ui:moon' : `art:${b.art}`;
    if (icon === this.buddy && b?.mood === this.mood) return;
    [this.buddy, this.mood] = [icon, b?.mood];
    $('profile-icon').innerHTML = svgIcon(icon, { size: 36 });
    $('profile-icon').className = b?.mood === 'happy' ? 'buddy-happy' : '';
  }

  /** How many things wait in the bag for you to do. */
  setTodo(todo) {
    this.#sayBag({ todo });
  }

  /** Out of film the badge of the bag says so, unless something waits there. */
  setFilm(film) {
    this.#sayBag({ film });
  }

  #sayBag(part) {
    const { film = 1, todo = 0 } = Object.assign(this.inBag, part);
    const el = $('bag-badge');
    el.hidden = !todo && film > 0;
    el.classList.toggle('out', !todo);
    el.innerHTML = todo ? String(todo) : svgIcon('ui:film', { size: 14, stroke: 3 });
    $('btn-bag').setAttribute('aria-label', [W.bag, sayMany(W.film, film), todo && sayMany(W.todo, todo)].filter(Boolean).join(', '));
  }

  /** The spinner while places are looked up ('loading'), red while that has to wait ('busy'). */
  setLoader(state) {
    $('loader').hidden = !state;
    $('loader').classList.toggle('warn', state === 'busy');
  }

  /**
   * A short message; '' takes it away. `sticky` keeps it until then, or until the next one.
   * @returns {Promise<void>} when it's gone, or the next one took its place
   */
  toast(text, { warn = false, sticky = false, ms = 3500, icon = null } = {}) {
    const el = $('toast');
    clearTimeout(this.toastTimer);
    this.toastRead?.();
    this.toastRead = null;
    el.hidden = !text;
    if (!text) return Promise.resolve();
    el.innerHTML = `${icon ? svgIcon(icon, { size: 22 }) : ''}<span>${esc(text)}</span>`;
    el.className = `label toast${warn ? ' warn' : ''}`;
    if (!sticky) this.toastTimer = setTimeout(() => this.toast(''), ms);
    return new Promise((read) => (this.toastRead = read));
  }
}

// The HUD: everything drawn over the map. Round buttons that go somewhere (where and when, your profile, your bag, a wild corner), the sign
// for what's in reach, what you look out for when it's around, and messages. Drawing only: js/app/screens/hud.js decides what to show.
// Owner's rule: as little text as possible here.

import { CONFIG } from '../../config.js';
import { clamp } from '../../core/base/maths.js';
import { svgIcon } from '../../data/screens/icons.js';
import { WORDS } from '../../data/screens/words.js';
import { away, esc, km, say, sayMany } from '../base/format.js';
import { dots, pebble } from '../base/pieces.js';
import { rarityMark } from '../film/film.js';

const W = WORDS.hud;
const $ = (id) => document.getElementById(id);
const WEAK_M = 30; // a position this far off gets a warning
const LONG = 8; // letters: what's longer than "Liberate" is written smaller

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
    $('lookout').style.setProperty('--sought', CONFIG.COLORS.SOUGHT); // as on the map
    $('lookout').addEventListener('click', (e) => this.handlers.faceTo?.(e.target.closest('button')?.dataset.id));
    $('btn-debug').innerHTML = svgIcon('ui:bug', { size: 18 });
    $('bag-icon').innerHTML = svgIcon('ui:backpack', { size: 32 });
    $('corner-icon').innerHTML = svgIcon('art:flower', { size: 26 });
  }

  /** Register callbacks: toggleDebug, openProfile, openBag, openContext, openCorner, act(key of what's shown), faceTo(id of what you look out for). */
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

  /** Show the HUD (after the first position) with the mode tag. */
  showHud(mode) {
    $('hud').hidden = false;
    this.setMode(mode);
  }

  /** Not before the world is there (app/screens/loading.js): until then nobody sees what it says. */
  get isShown() {
    return !$('hud').hidden;
  }

  /** Small top-right tag: Demo, or how far off your position may be, when that's a lot. */
  setMode(mode, accuracyM = 0) {
    const weak = mode === 'gps' && accuracyM > WEAK_M;
    const tag = $('mode-badge');
    tag.hidden = mode === 'gps' && !weak;
    tag.classList.toggle('hue-auburn', weak);
    tag.textContent = weak ? say(W.weakGps, Math.round(accuracyM)) : W.demoTag;
  }

  setDebugOpen(open) {
    $('btn-debug').setAttribute('aria-expanded', String(open));
  }

  /** The one thing to see at a glance about where and when you are (core/world/world.js signOf). label: in words */
  setContextButton(icon, label) {
    if (icon === this.context) return;
    this.context = icon;
    $('btn-context').innerHTML = svgIcon(icon, { size: 28 });
    $('btn-context').setAttribute('aria-label', `${W.now}: ${label}`);
  }

  /**
   * What's in reach, and what you can do with it. null when nothing is: there's no sign then, exploring is the point.
   * @param {{key:string, art:string, own?:string, hue?:string, name:string, rarity?:number, act?:string, can?:boolean, cost?:{icon?:string, text?:string}, dots?:boolean[]}|null} it
   *   art: an icon id ('art:…' for wildlife, 'ui:…' for places); own: an animal's own colour; hue: the crayon of anything else; rarity: of wildlife; act: the verb, or what keeps you from it; can: you can do it now;
   *   cost: in the corner: your last film, how many are waiting; dots: how much of its area you've done
   */
  setInteraction(it) {
    const key = it ? JSON.stringify(it) : '';
    if (key === this.interactKey) return;
    this.interactKey = key;
    this.shown = it?.key;
    const el = $('sign');
    el.hidden = !it;
    if (!it) return;
    el.className = `toy btn sign${it.can ? ' go' : ''}${it.act ? '' : ' still'}${it.act?.length > LONG ? ' long' : ''}`;
    const { icon, text = '' } = it.cost || {};
    el.innerHTML = `
      ${pebble(it.art, { ...it, size: 36 })}
      <span class="sign-words">
        ${it.rarity >= CONFIG.RARE_FROM ? rarityMark(it.rarity) : ''}
        <small class="two-lines">${esc(it.name)}</small>
        ${it.cost ? `<small class="cost">${icon ? svgIcon(icon, { size: 18 }) : ''}${esc(text)}</small>` : ''}
        ${it.act ? `<b>${esc(it.act)}</b>` : ''}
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

  /** Your level, and how far you are with it. */
  setXp(level, fraction) {
    $('level-badge').textContent = String(level);
    $('btn-profile').setAttribute('aria-label', say(W.profile, level));
    this.#fill($('xp-fill'), fraction);
  }

  /** The ring of pollen around the flower. Full (1), it beats: enough for a wild corner. */
  setPollen(fraction) {
    this.#fill($('pollen-fill'), fraction);
    $('btn-corner').classList.toggle('ripe', fraction >= 1);
  }

  /** Your wild corner is open: its flower too. */
  setCorner(open) {
    $('btn-corner').classList.toggle('open', open);
  }

  /** Your buddy in the middle of your profile, or you, when you walk alone. @param {{art:string, mood:'happy'|'calm'|'sleepy'}|null} b */
  setBuddy(b) {
    const icon = !b ? 'ui:user-round' : b.mood === 'sleepy' ? 'ui:moon' : `art:${b.art}`;
    if (icon === this.buddy && b?.mood === this.mood) return;
    [this.buddy, this.mood] = [icon, b?.mood];
    $('profile-icon').innerHTML = svgIcon(icon, { size: 36 });
    $('profile-icon').className = b?.mood === 'happy' ? 'buddy-happy' : '';
  }

  /** How many things wait in the bag for you to do: a yellow number. */
  setTodo(todo) {
    this.#sayBag({ todo });
  }

  /** Out of film: a red 0. As long as there's some, the sign says how much. */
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

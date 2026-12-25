// The HUD: everything drawn over the map. Buttons (context, debug, profile, bag, the action
// button), the flat labels (mode tag, loader dot, in-reach pill, badges, toasts). Drawing only:
// js/app/hud.js decides what to show. Owner's rule: as little text as possible here.

import { svgIcon } from '../data/icons.js';
import { dotsHtml, esc } from './format.js';

const $ = (id) => document.getElementById(id);
const RING_LENGTH = 2 * Math.PI * 29; // its radius in index.html
const WEAK_M = 30; // a position this far off gets a warning

export class Hud {
  constructor() {
    this.handlers = {};
    this.toastTimer = null;
    this.toastRead = null; // tells whoever showed the message on screen that it's gone
    this.inBag = {}; // what waits in there, in words: {film, care, roll}
    const buttons = { 'btn-debug': 'toggleDebug', 'btn-profile': 'openProfile', 'btn-bag': 'openBag', 'btn-context': 'openContext', 'nearest-action': 'act' };
    for (const [id, handler] of Object.entries(buttons)) {
      $(id).addEventListener('click', () => {
        this.used = $(id);
        this.handlers[handler]?.(this.shown);
      });
    }
    $('btn-debug').innerHTML = svgIcon('ui:bug', { size: 18 });
    $('profile-icon').innerHTML = svgIcon('ui:user-round', { size: 28 });
    $('bag-icon').innerHTML = svgIcon('ui:backpack', { size: 28 });
    $('roll-badge').innerHTML = svgIcon('ui:canister', { size: 15, stroke: 2.4 });
  }

  /** Register callbacks: toggleDebug, openProfile, openBag, openContext, act(key of what's shown). */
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

  /** Small top-right tag: Demo, or how far off your position may be, when that's a lot. */
  setMode(mode, accuracyM = 0) {
    const weak = mode === 'gps' && accuracyM > WEAK_M;
    const badge = $('mode-badge');
    badge.hidden = mode === 'gps' && !weak;
    badge.classList.toggle('weak', weak);
    badge.textContent = weak ? `GPS ±${Math.round(accuracyM)} m` : 'Demo';
  }

  setDebugOpen(open) {
    $('btn-debug').setAttribute('aria-expanded', String(open));
  }

  /** Context button face: season icon, with daylight (or weather) as a small badge. */
  setContextButton(mainIcon, badgeIcon) {
    const key = `${mainIcon}|${badgeIcon}`;
    if (key === this.ctxKey) return;
    this.ctxKey = key;
    $('ctx-icon').innerHTML = svgIcon(mainIcon, { size: 24 });
    $('ctx-badge').innerHTML = badgeIcon ? svgIcon(badgeIcon, { size: 14, stroke: 2.4 }) : '';
  }

  /**
   * What's in reach, and the one action. Pass null when nothing is in reach: the bottom
   * centre then stays empty (exploring is the point).
   * @param {{key:string, art:string, color:string, name:string, label?:string, dots?:boolean[],
   *          action?:{icon:string, label:string, style:'observe'|'stop'|'bad', cost?:{icon?:string, text?:string}, dim?:boolean}}|null} it
   *   art: an icon id ('art:…' for wildlife, 'ui:…' for places); cost: what the action uses or a count (×3)
   */
  setInteraction(it) {
    const key = it ? JSON.stringify([it.key, it.name, it.label, it.dots, it.action]) : '';
    if (key === this.interactKey) return;
    this.interactKey = key;
    this.shown = it?.key;
    $('interact').hidden = !it;
    if (!it) return;
    $('target-art').style.setProperty('--tint', it.color);
    $('target-art').innerHTML = svgIcon(it.art, { size: it.art.startsWith('art:') ? 20 : 18, color: '#fff' });
    $('target-name').textContent = it.name;
    $('target-label').textContent = it.label || '';
    $('target-dots').innerHTML = dotsHtml(it.dots);
    const btn = $('nearest-action');
    btn.hidden = !it.action;
    if (!it.action) return;
    btn.className = `btn-game ${it.action.style || ''}${it.action.dim ? ' dim' : ''}`;
    $('action-icon').innerHTML = svgIcon(it.action.icon, { size: 22 });
    $('action-label').textContent = it.action.label;
    const cost = it.action.cost;
    $('action-cost').hidden = !cost;
    $('action-cost').innerHTML = cost ? `${cost.icon ? svgIcon(cost.icon, { size: cost.text ? 14 : 16 }) : ''}${esc(cost.text || '')}` : '';
    btn.setAttribute('aria-label', [it.action.label, it.name, it.label].filter(Boolean).join(' '));
  }

  /** The ring around a button: 0 = empty, 1 = full. */
  #fill(ring, fraction) {
    ring.style.strokeDashoffset = String(RING_LENGTH * (1 - Math.min(1, Math.max(0, fraction))));
  }

  /** Level badge + XP ring around the profile button. */
  setXp(level, fraction) {
    $('level-badge').textContent = String(level);
    this.#fill($('xp-fill'), fraction);
  }

  /** The ring of pollen around the bag. Full (1), it glows: your next photo makes flowers bloom. */
  setPollen(fraction) {
    this.#fill($('pollen-fill'), fraction);
    $('btn-bag').classList.toggle('full-of-pollen', fraction >= 1);
  }

  /**
   * Your buddy on the profile button: its icon on a small disc, coloured by mood.
   * @param {{art:string, tint:string, mood:'happy'|'calm'|'sleepy'}|null} b
   */
  setBuddyBadge(b) {
    const key = b ? `${b.art}|${b.tint}|${b.mood}` : '';
    if (key === this.buddyKey) return;
    this.buddyKey = key;
    const el = $('buddy-badge');
    el.hidden = !b;
    if (!b) return;
    el.className = `buddy-badge mood-${b.mood}`;
    el.style.setProperty('--tint', b.tint);
    el.innerHTML = svgIcon(b.mood === 'sleepy' ? 'ui:moon' : `art:${b.art}`, { size: 14, color: '#fff', stroke: 2.4 });
  }

  /** Pink heart count on the bag: rescued animals ready to be released. */
  setCareBadge(n) {
    $('care-badge').textContent = n ? String(n) : '';
    this.#sayBag({ care: n && `${n} ${n === 1 ? 'animal' : 'animals'} ready to release` });
  }

  /** A little canister on the bag: a lost roll of film to open. */
  setRollBadge(shown) {
    $('roll-badge').hidden = !shown;
    this.#sayBag({ roll: shown && 'a lost roll of film to open' });
  }

  /** Film count on the bag button (red when out). */
  setFilm(n) {
    const b = $('bag-badge');
    b.textContent = String(n);
    b.classList.toggle('out', n === 0);
    this.#sayBag({ film: n ? `${n} film` : 'no film left' });
  }

  /** The badges on the bag, for who can't see them. */
  #sayBag(part) {
    const { film, care, roll } = Object.assign(this.inBag, part);
    $('btn-bag').setAttribute('aria-label', ['Bag', film, care, roll].filter(Boolean).join(', '));
  }

  /** Tiny spinner top-left while places load; details live in the debug panel. */
  setLoader(info) {
    const el = $('loader');
    if (!info) {
      el.hidden = true;
      return;
    }
    el.title = info.detail || info.text;
    el.setAttribute('aria-label', info.text);
    el.classList.toggle('warn', !!info.warn);
    el.hidden = false;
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
    if (!text) {
      el.hidden = true;
      return Promise.resolve();
    }
    el.innerHTML = icon ? `${svgIcon(icon, { size: 18 })}<span></span>` : '<span></span>';
    el.querySelector('span').textContent = text;
    el.className = warn ? 'toast warn' : 'toast';
    el.hidden = false;
    if (!sticky) this.toastTimer = setTimeout(() => this.toast(''), ms);
    return new Promise((read) => (this.toastRead = read));
  }
}

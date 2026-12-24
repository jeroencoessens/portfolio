// The HUD: everything drawn over the map. Buttons (context, debug, profile, bag, the action
// button), the flat labels (mode tag, loader dot, in-reach pill, badges, toasts). Drawing only:
// js/app/hud.js decides what to show. Owner's rule: as little text as possible here.

import { svgIcon } from '../data/icons.js';
import { dotsHtml, esc } from './format.js';

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor() {
    this.handlers = {};
    this.toastTimer = null;
    $('btn-debug').addEventListener('click', () => this.handlers.toggleDebug?.());
    $('btn-profile').addEventListener('click', () => this.handlers.openProfile?.());
    $('btn-bag').addEventListener('click', () => this.handlers.openBag?.());
    $('btn-context').addEventListener('click', () => this.handlers.openContext?.());
    $('btn-debug').innerHTML = svgIcon('ui:bug', { size: 18 });
    $('profile-icon').innerHTML = svgIcon('ui:user-round', { size: 28 });
    $('bag-icon').innerHTML = svgIcon('ui:backpack', { size: 28 });
    $('roll-badge').innerHTML = svgIcon('ui:canister', { size: 15, stroke: 2.4 });
    $('nearest-action').addEventListener('click', (e) => {
      e.stopPropagation();
      this.handlers.act?.(this.shown);
    });
  }

  /** Register callbacks: toggleDebug, openProfile, openBag, openContext, act(key of what's shown). */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  /** Show the HUD (after the first position) with the mode tag. */
  showHud(mode) {
    $('hud').hidden = false;
    this.setMode(mode);
  }

  /** Small top-right tag: Demo, or GPS with a warning colour when accuracy is poor. */
  setMode(mode, accuracyM = null) {
    const badge = $('mode-badge');
    badge.classList.toggle('sim', mode === 'sim');
    badge.classList.toggle('weak', mode === 'gps' && Number.isFinite(accuracyM) && accuracyM > 30);
    badge.textContent = mode === 'sim' ? 'Demo' : Number.isFinite(accuracyM) ? `GPS ±${Math.round(accuracyM)}` : 'GPS';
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

  /** Level badge + XP ring around the profile button. */
  setXp(level, fraction) {
    $('level-badge').textContent = String(level);
    const len = 182.2; // 2πr for r = 29
    $('xp-fill').style.strokeDashoffset = String(len * (1 - Math.min(1, Math.max(0, fraction))));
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

  /** Three small pips under the profile button: weekly goals reached. */
  setWeekPips(reached, total) {
    const key = `${reached}/${total}`;
    if (key === this.pipsKey) return;
    this.pipsKey = key;
    $('week-pips').innerHTML = dotsHtml(Array.from({ length: total }, (_, i) => i < reached));
  }

  /** Pink heart count on the bag: rescued animals ready to be released. */
  setCareBadge(n) {
    const el = $('care-badge');
    el.textContent = n ? String(n) : '';
  }

  /** A little canister on the bag: a lost roll of film to open. */
  setRollBadge(shown) {
    $('roll-badge').hidden = !shown;
  }

  /** Film count on the bag button (red when out). */
  setFilm(n) {
    const b = $('bag-badge');
    b.textContent = String(n);
    b.classList.toggle('out', n === 0);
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

  /** Small status pill. `sticky` keeps it until replaced or hidden. */
  toast(text, { warn = false, sticky = false, ms = 3500, icon = null } = {}) {
    const el = $('toast');
    clearTimeout(this.toastTimer);
    if (!text) {
      el.hidden = true;
      return;
    }
    el.innerHTML = icon ? `${svgIcon(icon, { size: 18 })}<span></span>` : '<span></span>';
    el.querySelector('span').textContent = text;
    el.className = warn ? 'toast warn' : 'toast';
    el.hidden = false;
    if (!sticky) this.toastTimer = setTimeout(() => (el.hidden = true), ms);
  }
}

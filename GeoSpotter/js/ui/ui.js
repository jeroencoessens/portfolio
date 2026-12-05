// DOM-side UI: intro / status / error screens, HUD, toasts. No game logic here.

import { svgIcon } from '../data/icons.js';

const $ = (id) => document.getElementById(id);

const SCREENS = ['screen-intro', 'screen-status', 'screen-error'];

function platform() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support gives it away.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}

const DENIED_HELP = {
  ios: `<p>Location is blocked for this site. To allow it:</p>
    <ul>
      <li>Settings › Privacy &amp; Security › Location Services: turn it on, and set <b>Safari Websites</b> to “While Using”.</li>
      <li>In Safari, tap <b>aA</b> (or the page menu) › Website Settings › Location › <b>Allow</b>.</li>
    </ul><p>Then tap “Try again”.</p>`,
  android: `<p>Location is blocked for this site. To allow it:</p>
    <ul>
      <li>Tap the icon left of the address bar › Permissions › Location › <b>Allow</b>.</li>
      <li>Check that location is switched on in Android's quick settings.</li>
    </ul><p>Then tap “Try again”.</p>`,
  desktop: `<p>Location is blocked for this site. Click the icon left of the address bar,
    allow Location, then “Try again”. Desktop positions come from Wi-Fi and can be
    hundreds of metres off, so demo mode is usually better at a desk.</p>`,
};

export class UI {
  constructor() {
    this.handlers = {};
    this.toastTimer = null;

    $('btn-start-gps').addEventListener('click', () => this.handlers.startGps?.());
    $('btn-start-sim').addEventListener('click', () => this.handlers.startSim?.());
    $('btn-status-sim').addEventListener('click', () => this.handlers.startSim?.());
    $('btn-error-sim').addEventListener('click', () => this.handlers.startSim?.());
    $('btn-error-retry').addEventListener('click', () => this.handlers.retry?.());
    $('btn-debug').addEventListener('click', () => this.handlers.toggleDebug?.());
    $('btn-profile').addEventListener('click', () => this.handlers.openProfile?.());
    $('btn-bag').addEventListener('click', () => this.handlers.openBag?.());
    $('btn-context').addEventListener('click', () => this.handlers.openContext?.());
    $('btn-debug').innerHTML = svgIcon('ui:bug', { size: 18 });
    $('profile-icon').innerHTML = svgIcon('ui:user-round', { size: 28 });
    $('bag-icon').innerHTML = svgIcon('ui:backpack', { size: 28 });
    $('nearest-action').addEventListener('click', (e) => {
      e.stopPropagation();
      this.handlers.act?.();
    });
  }

  /** Register callbacks: startGps, startSim, retry, toggleDebug, openProfile, openBag, openContext, act. */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  #show(id) {
    for (const s of SCREENS) $(s).hidden = s !== id;
  }

  hideScreens() {
    this.#show(null);
  }

  /**
   * @param {{canUseGps:boolean, reason?:string, permission?:string}} opts
   */
  showIntro({ canUseGps, reason = '', permission = 'unknown' }) {
    const btn = $('btn-start-gps');
    btn.disabled = !canUseGps;
    btn.textContent = permission === 'granted' ? 'Play with my location' : 'Use my location';
    $('intro-note').textContent = reason;
    this.#show('screen-intro');
  }

  showStatus(text, sub = '', { offerDemo = false } = {}) {
    $('status-text').textContent = text;
    $('status-sub').textContent = sub;
    $('btn-status-sim').hidden = !offerDemo;
    this.#show('screen-status');
  }

  /** kind: 'denied' | 'nofix' | 'unsupported' | 'insecure' | 'webgl' */
  showError(kind, detail = '') {
    const content = {
      denied: ['Location is off', "GeoSpotter can't see where you are.", DENIED_HELP[platform()], 'Try again'],
      nofix: [
        "Can't find you yet",
        'Your device has not reported a position.',
        `<p>Location can take a while indoors. Step outside or near a window, and make sure
         location services are on. ${detail ? `<br><small>(${detail})</small>` : ''}</p>`,
        'Keep trying',
      ],
      unsupported: ['No location support', "This browser can't share your location.", '', null],
      insecure: [
        'Needs a secure page',
        'Browsers only share location with https:// pages (or localhost).',
        '<p>Open the GitHub Pages URL, or see the README for testing on a phone.</p>',
        null,
      ],
      webgl: [
        "Can't draw the map",
        'This browser or device has no WebGL2, which the 3D map needs.',
        `<p>Try a recent Chrome, Safari or Firefox, and check hardware acceleration is on.
         ${detail ? `<br><small>(${detail})</small>` : ''}</p>`,
        'Reload',
      ],
    }[kind];
    const [title, text, help, retryLabel] = content;
    $('error-title').textContent = title;
    $('error-text').textContent = text;
    $('error-help').innerHTML = help;
    $('btn-error-retry').hidden = !retryLabel;
    if (retryLabel) $('btn-error-retry').textContent = retryLabel;
    $('btn-error-sim').hidden = kind === 'webgl';
    this.errorKind = kind;
    this.#show('screen-error');
  }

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
   * @param {{key:string, artSvg:string, color:string, name:string, dots?:boolean[],
   *          action?:{icon:string, label:string, style:'observe'|'stop'|'bad', cost?:string, dim?:boolean}}|null} it
   */
  setInteraction(it) {
    const key = it ? JSON.stringify([it.key, it.name, it.dots, it.action]) : '';
    if (key === this.interactKey) return;
    this.interactKey = key;
    $('interact').hidden = !it;
    if (!it) return;
    $('target-art').style.setProperty('--tint', it.color);
    $('target-art').innerHTML = it.artSvg;
    $('target-name').textContent = it.name;
    $('target-dots').innerHTML = (it.dots || []).map((on) => `<i class="${on ? 'on' : ''}"></i>`).join('');
    const btn = $('nearest-action');
    btn.hidden = !it.action;
    if (!it.action) return;
    btn.className = `btn-game ${it.action.style || ''}${it.action.dim ? ' dim' : ''}`;
    $('action-icon').innerHTML = svgIcon(it.action.icon, { size: 22 });
    $('action-label').textContent = it.action.label;
    $('action-cost').hidden = !it.action.cost;
    $('action-cost').innerHTML = it.action.cost || '';
    btn.setAttribute('aria-label', `${it.action.label} ${it.name}`);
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
    $('week-pips').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < reached ? 'on' : ''}"></i>`).join('');
  }

  /** Pink heart count on the bag: rescued animals ready to be released. */
  setCareBadge(n) {
    const el = $('care-badge');
    el.textContent = n ? String(n) : '';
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

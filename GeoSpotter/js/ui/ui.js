// DOM-side UI: intro / status / error screens, HUD, toasts. No game logic here.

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
    this.lastNearestKey = '';

    $('btn-start-gps').addEventListener('click', () => this.handlers.startGps?.());
    $('btn-start-sim').addEventListener('click', () => this.handlers.startSim?.());
    $('btn-status-sim').addEventListener('click', () => this.handlers.startSim?.());
    $('btn-error-sim').addEventListener('click', () => this.handlers.startSim?.());
    $('btn-error-retry').addEventListener('click', () => this.handlers.retry?.());
    $('btn-debug').addEventListener('click', () => this.handlers.toggleDebug?.());
    $('btn-guide').addEventListener('click', () => this.handlers.openGuide?.());
    $('nearest-action').addEventListener('click', (e) => {
      e.stopPropagation();
      this.handlers.act?.();
    });
  }

  /** Register callbacks: startGps, startSim, retry, toggleDebug, openGuide, act. */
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

  setMode(mode, accuracyM = null) {
    const badge = $('mode-badge');
    badge.classList.toggle('sim', mode === 'sim');
    badge.textContent = mode === 'sim' ? 'Demo' : Number.isFinite(accuracyM) ? `GPS ±${Math.round(accuracyM)} m` : 'GPS';
  }

  /**
   * The line under the place card: biome · season · time of day · weather.
   * @param {{icon:string, label:string}[]} parts  icons are SVG strings
   */
  setContext(parts) {
    const el = $('context');
    const key = parts.map((p) => p.label).join('|');
    if (key === this.contextKey) return;
    this.contextKey = key;
    el.innerHTML = parts.map((p) => `<span>${p.icon}${p.label.replace(/[&<>]/g, '')}</span>`).join('');
    el.hidden = !parts.length;
  }

  /** Small number on the field-guide button: species found. */
  setGuideCount(n) {
    $('guide-count').hidden = !n;
    $('guide-count').textContent = String(n);
  }

  setDebugOpen(open) {
    $('btn-debug').setAttribute('aria-expanded', String(open));
  }

  /**
   * Update the place card and the bottom action button. Skips DOM writes when nothing changed.
   * @param {{name:string, line:string, inRange:boolean, bad:boolean, color:string,
   *          action:{label:string, points:number}|null}} c
   */
  updateNearest(c) {
    const key = JSON.stringify(c);
    if (key === this.lastNearestKey) return;
    this.lastNearestKey = key;
    $('nearest-name').textContent = c.name;
    $('nearest-dist').textContent = c.line;
    $('nearest-dot').style.background = c.color || '#ccc';
    $('nearest').classList.toggle('in-range', c.inRange);
    $('nearest').classList.toggle('bad', c.bad);
    $('range-tag').hidden = !c.inRange;
    const btn = $('nearest-action');
    btn.hidden = !c.action;
    $('hud').classList.toggle('has-action', !!c.action);
    if (c.action) {
      $('action-label').textContent = c.action.label;
      $('action-points').textContent = `+${c.action.points}`;
      btn.setAttribute('aria-label', `${c.action.label} ${c.name} for ${c.action.points} points`);
    }
  }

  setPoints(total, { bump = false } = {}) {
    $('points-value').textContent = String(total);
    if (bump) {
      const el = $('points');
      el.classList.remove('bump');
      void el.offsetWidth; // restart the animation
      el.classList.add('bump');
    }
  }

  /** Big friendly "+40" in the middle of the screen. */
  reward(points, title, name) {
    const el = $('toast');
    clearTimeout(this.toastTimer);
    el.innerHTML = '';
    const b = document.createElement('b');
    b.textContent = `+${points}`;
    el.append(b, document.createElement('br'), `${title}: ${name}`);
    el.className = 'toast reward';
    el.hidden = false;
    this.toastTimer = setTimeout(() => (el.hidden = true), 2600);
  }

  /** Loading pill; pass null to hide. */
  setLoader(info) {
    const el = $('loader');
    if (!info) {
      el.hidden = true;
      return;
    }
    $('loader-text').textContent = info.text;
    el.title = info.detail || info.text; // full details on hover (desktop)
    el.classList.toggle('warn', !!info.warn);
    el.querySelector('.mini-spinner').hidden = !info.busy;
    el.hidden = false;
  }

  /** Small status pill. `sticky` keeps it until replaced or hidden. */
  toast(text, { warn = false, sticky = false, ms = 3500 } = {}) {
    const el = $('toast');
    clearTimeout(this.toastTimer);
    if (!text) {
      el.hidden = true;
      return;
    }
    el.textContent = text;
    el.className = warn ? 'toast warn' : 'toast';
    el.hidden = false;
    if (!sticky) this.toastTimer = setTimeout(() => (el.hidden = true), ms);
  }
}

export function formatDistance(m) {
  if (!Number.isFinite(m)) return '';
  if (m < 1000) return `${Math.round(m)} m away`;
  return `${(m / 1000).toFixed(1)} km away`;
}

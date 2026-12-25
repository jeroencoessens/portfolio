// The full-page screens before the game: intro, "finding your location", and errors (with
// platform-specific help for blocked location). No game logic here.

import { MAP_CREDITS_HTML, MORE_CREDITS_HTML } from '../data/credits.js';
import { svgIcon } from '../data/icons.js';

const $ = (id) => document.getElementById(id);

const SCREENS = ['screen-intro', 'screen-status', 'screen-error'];

/** What you do in the game, in the words of the first screen. */
const LEGEND = [
  ['ui:camera', 'var(--green)', 'Photograph wild animals'],
  ['ui:footprints', 'var(--accent)', 'Walk with a buddy'],
  ['ui:lock-open', 'var(--rose)', 'Free the ones locked up'],
];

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

export class Screens {
  constructor() {
    this.handlers = {};
    $('btn-start-gps').addEventListener('click', () => this.handlers.startGps?.());
    $('btn-start-sim').addEventListener('click', () => this.handlers.startSim?.());
    $('btn-status-sim').addEventListener('click', () => this.handlers.startSim?.());
    $('btn-error-sim').addEventListener('click', () => this.handlers.startSim?.());
    $('btn-error-retry').addEventListener('click', () => this.handlers.retry?.());
    $('intro-legend').innerHTML = LEGEND.map(([icon, color, text]) => `<li style="--c:${color}">${svgIcon(icon, { size: 26 })}${text}</li>`).join('');
    // Data credits at start (the map itself has no (i) button; see data/credits.js).
    $('intro-credits').innerHTML = MAP_CREDITS_HTML;
    $('intro-more-credits').innerHTML = MORE_CREDITS_HTML;
  }

  /** Register callbacks: startGps, startSim, retry. */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  #show(id) {
    for (const s of SCREENS) $(s).hidden = s !== id;
  }

  /** The world is loading: `part` = 0…1. */
  showLoading(part) {
    if ($('status-bar').hidden) {
      this.showStatus('Waking up the wildlife…');
      $('status-bar').hidden = false;
    }
    $('status-bar').value = part;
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
    $('status-bar').hidden = true;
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
}

// The full-page screens before the game: intro, "finding your location", and errors (with
// platform-specific help for blocked location). No game logic here.

import { MAP_CREDITS_HTML, MORE_CREDITS_HTML } from '../../data/screens/credits.js';
import { svgIcon } from '../../data/screens/icons.js';
import { FIRST_FILM } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { esc } from '../base/format.js';
import { foldOf, pebble } from '../base/pieces.js';

const W = WORDS.intro;
const NO = WORDS.noPosition;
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

export class Screens {
  constructor() {
    this.handlers = {};
    $('intro-film').innerHTML = FIRST_FILM.map(({ icon, color }) => `<span style="background:${color}">${svgIcon(icon, { size: 84, stroke: 1.7 })}</span>`).join('');
    $('intro').innerHTML = `
      <p class="title">${W.lead}</p>
      <button id="btn-start-gps" class="toy btn go wide" type="button">${svgIcon('ui:map-pin')}${W.gps}</button>
      <button id="btn-start-sim" class="toy btn wide" type="button">${W.demo}</button>
      <p id="intro-note" class="card"></p>
      ${foldOf('', W.how, `<div class="steps">${W.steps.map(({ icon, hue, text }) => `<p>${pebble(icon, { hue })}<span>${text}</span></p>`).join('')}</div>`)}
      ${foldOf('', W.privacy, `<p>${W.privacyText}</p>`)}
      ${foldOf('', W.credits, `<p>${MORE_CREDITS_HTML}</p>`)}
      <p class="small-print">${MAP_CREDITS_HTML}</p>`; // in sight at start: the map itself has no (i) button (data/screens/credits.js)
    for (const id of ['btn-status-sim', 'btn-error-sim']) $(id).textContent = WORDS.loading.demo;
    $('btn-start-gps').addEventListener('click', () => this.handlers.startGps?.());
    for (const id of ['btn-start-sim', 'btn-status-sim', 'btn-error-sim']) $(id).addEventListener('click', () => this.handlers.startSim?.());
    $('btn-error-retry').addEventListener('click', () => this.handlers.retry?.());
  }

  /** Register callbacks: startGps, startSim, retry. */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  /** Once a part of the game is missing that's all you see: what still comes in after it can't mend it. */
  #show(id) {
    if (this.broken && id !== 'screen-error') return;
    for (const s of SCREENS) $(s).hidden = s !== id;
  }

  /** The world is loading: `part` = 0…1. */
  showLoading(part) {
    const bar = $('status-bar');
    if (bar.hidden) {
      this.showStatus(WORDS.loading.world);
      bar.hidden = false;
      $('status-spinner').hidden = true;
    }
    bar.setAttribute('aria-valuenow', Math.round(part * 100));
    bar.firstElementChild.style.width = `${part * 100}%`;
  }

  hideScreens() {
    this.#show(null);
  }

  /** The first screen. Its buttons come with it: they work as soon as you see them. reason: why your position can't be used */
  showIntro({ canUseGps, reason = '' }) {
    $('btn-start-gps').disabled = !canUseGps;
    $('btn-start-gps').classList.toggle('go', !reason);
    $('btn-start-sim').classList.toggle('go', !!reason);
    $('intro-note').textContent = reason;
    $('intro-note').hidden = !reason;
    $('intro').hidden = false;
    this.#show('screen-intro');
  }

  showStatus(text, sub = '', { offerDemo = false } = {}) {
    $('status-text').textContent = text;
    $('status-sub').textContent = sub;
    $('btn-status-sim').hidden = !offerDemo;
    $('status-bar').hidden = true;
    $('status-spinner').hidden = false;
    this.#show('screen-status');
  }

  /** kind: 'denied' | 'nofix' | 'webgl' (this browser can't draw it) | 'load' (some of the game never came) */
  showError(kind, detail = '') {
    if (this.broken) return;
    const [title, text, help, retryLabel] = {
      denied: [NO.off, NO.offText, DENIED_HELP[platform()], NO.again],
      nofix: [NO.notYet, WORDS.loading.indoors, `<p>${NO.notYetHelp}</p>`, NO.wait],
      webgl: ["Can't draw the map", 'This browser or device has no WebGL2, which the 3D map needs.', '<p>Try a recent Chrome, Safari or Firefox, and check hardware acceleration is on.</p>', 'Reload'],
      load: ["The game didn't load", 'A part of it got lost on the way. Is your connection all right?', '', 'Reload'],
    }[kind];
    $('error-title').textContent = title;
    $('error-text').textContent = text;
    $('error-help').innerHTML = `${help}${detail ? `<p class="small">(${esc(detail)})</p>` : ''}`;
    $('btn-error-retry').textContent = retryLabel;
    this.broken = ['webgl', 'load'].includes(kind); // only a reload helps
    $('btn-error-sim').hidden = this.broken;
    this.errorKind = kind;
    this.#show('screen-error');
  }
}

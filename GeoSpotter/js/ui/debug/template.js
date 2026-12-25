// The debug panel's markup. Every control names its handler (panel.js binds them all the same way):
//   data-act a button · data-check a checkbox · data-slider a slider · data-override a world override
//   data-f a read-out that panel.js fills

import { BUILD } from '../../version.js';
import { esc } from '../format.js';

const roundTo = (v, step) => Number((Math.round(v / step) * step).toFixed(2));
const linear = (min, max, step) => ({ to: (x) => roundTo(min + (x / 100) * (max - min), step), from: (v) => (100 * (v - min)) / (max - min) });
const nice = (v) => roundTo(v, v < 100 ? 5 : v < 1000 ? 10 : 50);
const logarithmic = (min, max) => ({ to: (x) => nice(min * (max / min) ** (x / 100)), from: (v) => (100 * Math.log(v / min)) / Math.log(max / min) });

/** Sliders run 0–100: `to` a value and back `from` it; text = how it reads; late = applies on release (it's heavy). */
export const SLIDERS = {
  maxDrawn: { ...logarithmic(10, 4000), text: String, late: true },
  drawRadiusM: { ...logarithmic(100, 2400), text: (v) => `${v} m`, late: true },
  decoys: { to: (x) => nice(3000 * (x / 100) ** 2), from: (v) => 100 * Math.sqrt(v / 3000), text: String, late: true }, // fine steps near zero
  radiusM: { ...linear(5, 150, 1), text: (v) => `${v} m` },
  knowM: { ...linear(100, 1100, 25), text: (v) => `${v} m`, late: true },
  dragSensitivity: { ...linear(0.2, 1.5, 0.05), text: (v) => v.toFixed(2) },
  zoomSensitivity: { ...linear(0.2, 1.5, 0.05), text: (v) => v.toFixed(2) },
};

const button = (name, label) => `<button type="button" class="btn-small" data-act="${name}">${label}</button>`;
const readouts = (rows) => `<dl>${Object.entries(rows).map(([f, label]) => `<dt>${label}</dt><dd data-f="${f}">—</dd>`).join('')}</dl>`;
const override = (name, label, options) => `
  <div class="row"><label for="dbg-${name}">${label}</label>
    <select id="dbg-${name}" data-override="${name}"><option value="">Real</option>${options.map((o) => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select></div>`;
const same = (list) => list.map((v) => [v, v]);

/** @param {object} o  the settings, plus radiusM, knowM, decoys and presets */
export function debugTemplate(o) {
  const slider = (name, label) => `
    <div class="row">
      <label for="dbg-${name}">${label}</label>
      <input id="dbg-${name}" data-slider="${name}" type="range" min="0" max="100" step="0.5" value="${SLIDERS[name].from(o[name]).toFixed(1)}" />
      <span class="val" data-f="${name}">${SLIDERS[name].text(o[name])}</span>
    </div>`;
  const check = (name, label) => `<label class="row"><input data-check="${name}" type="checkbox" ${o[name] ? 'checked' : ''} /> ${label}</label>`;
  return `
    <div class="row head">
      <span class="title">Debug <span class="build" title="Build ${BUILD.number}, ${BUILD.date}">build ${BUILD.number}</span></span>
      <span class="seg" role="group" aria-label="Location source">
        <button type="button" data-mode="gps" aria-pressed="false">GPS</button>
        <button type="button" data-mode="sim" aria-pressed="false">Simulated</button>
      </span>
    </div>

    <details open>
      <summary>Go to</summary>
      <div class="row">
        <select id="dbg-preset" aria-label="Jump to a test location">
          <option value="">Cities and regions…</option>${o.presets.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('')}
        </select>
      </div>
      <form class="row" id="dbg-search">
        <input id="dbg-search-q" type="search" placeholder="Place name or lat, lng" aria-label="Search a place" autocomplete="off" />
        <button type="submit" class="btn-small">Go</button>
      </form>
      <div class="row">${button('fromGps', 'Walk virtually from my real position')}</div>
    </details>

    <details open>
      <summary>Status</summary>
      ${readouts({ pos: 'lat, lng', acc: 'accuracy', heading: 'heading', speed: 'speed', nearest: 'nearest', inrange: 'in range', pois: 'places', rescues: 'rescues', areas: 'areas', source: 'source', points: 'points', fps: 'FPS' })}
    </details>

    <details>
      <summary>World</summary>
      ${readouts({ biome: 'biome', world: 'context', weather: 'weather', spawns: 'spawns', guide: 'guide' })}
      <p class="note">Spawns are the same on every phone: they come from the world seed, the map data and the clock. Overrides below are for testing on this device only.</p>
      ${override('season', 'Season', same(['spring', 'summer', 'autumn', 'winter']))}
      ${override('daylight', 'Time of day', same(['day', 'twilight', 'night']))}
      ${override('weather', 'Weather', same(['clear', 'cloudy', 'rain', 'storm', 'snow', 'fog']))}
      ${override('tempC', 'Temperature', [[-5, '−5 °C (snow)'], [3, '3 °C (frost)'], [12, '12 °C'], [25, '25 °C']])}
    </details>

    <details>
      <summary>Walks, buddy &amp; care</summary>
      ${readouts({ band: 'moving', walked: 'distance', buddy: 'buddy', care: 'care' })}
      <p class="note">Distance counts while the game is open, demo walking included (Shift = run speed, which counts as biking). Teleports never count.</p>
      <div class="row wrap">
        ${button('walk1k', '+1 km walked')}
        ${button('walkFavourite', "+1 km in buddy's biome")}
        ${button('rescue', 'Rescue a test patient')}
        ${button('resetWalks', 'Reset walks &amp; care')}
      </div>
    </details>

    <details>
      <summary>Objects &amp; performance</summary>
      ${slider('maxDrawn', 'Max drawn')}
      ${slider('drawRadiusM', 'Draw radius')}
      ${slider('decoys', 'Decoys')}
      ${readouts({ drawn: 'drawn', gpu: 'GPU', data: 'data' })}
      ${check('saveBattery', 'Save battery (30 frames a second while calm)')}
      <p class="note">Decoys are random objects around you (not real places, no points) to find the limit where FPS drops. They're gone after a reload.</p>
      <div class="row">${button('objectsDefault', 'Back to defaults')}</div>
    </details>

    <details>
      <summary>Map &amp; game</summary>
      ${slider('radiusM', 'Reach')}
      ${slider('knowM', 'Know animals')}
      ${slider('dragSensitivity', 'Drag sens.')}
      ${slider('zoomSensitivity', 'Zoom sens.')}
      ${check('followHeading', 'Camera turns with phone heading')}
      ${check('reverseDrag', 'Reverse drag direction')}
      ${check('terrain', '3D terrain relief')}
      ${check('transit', 'Train, metro &amp; tram lines')}
      ${check('tilePois', 'Places from map tiles (instant)')}
    </details>

    <details id="dbg-log">
      <summary>Log <span class="val" data-f="logcount"></span></summary>
      <p class="note">Everything the game writes to the console, with errors, from this session and the last one. Copy it and paste it into the chat.</p>
      <div class="row wrap">${button('copyLog', 'Copy log')}${button('clearLog', 'Clear log')}</div>
      <pre class="log-tail" id="dbg-log-tail"></pre>
    </details>

    <details>
      <summary>Tools</summary>
      <div class="row wrap">
        ${button('reload', 'Reload places')}
        ${button('clearCache', 'Clear cache')}
        ${button('reset', 'Reset points')}
        ${button('fillBag', 'Fill the bag')}
        ${button('bloom', 'Flowers bloom here')}
        ${button('fillCollection', 'Add 60 test photos')}
        ${button('addRolls', 'Open 3 lost rolls')}
        ${button('resetCollection', 'Reset collection')}
        ${button('resetStamps', 'Reset stamps')}
        ${button('exportGps', 'Export GPS log')}
      </div>
      <div class="keys">Demo: tap/click the map to walk · WASD/arrows · Shift = run · Q/E rotate · +/− zoom · \` toggles this panel · URL: ?sim=1&amp;lat=…&amp;lng=…&amp;debug=1</div>
    </details>`;
}

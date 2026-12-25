// The debug panel's markup. Every control names its handler (panel.js binds them all the same way):
//   data-act a button · data-check a checkbox · data-slider a slider · data-override a world override
//   data-f a read-out that panel.js fills

import { BUILD } from '../../version.js';
import { esc } from '../format.js';
import { foldOf } from '../pieces.js';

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

const readouts = (rows) => `<dl>${Object.entries(rows).map(([f, label]) => `<dt>${label}</dt><dd data-f="${f}">—</dd>`).join('')}</dl>`;
const override = (name, label, options) => `
  <div class="knob"><label for="dbg-${name}">${label}</label>
    <select class="field" id="dbg-${name}" data-override="${name}"><option value="">Real</option>${options.map((o) => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select></div>`;
const same = (list) => list.map((v) => [v, v]);

/** A part that folds. attrs: open, or an id */
const part = (title, html, attrs = '') => foldOf(attrs, `<span>${title}</span>`, html);
const note = (text) => `<p class="quiet">${text}</p>`;
const buttons = (all) => `<div class="knobs">${Object.entries(all).map(([name, label]) => `<button type="button" class="toy chip" data-act="${name}">${label}</button>`).join('')}</div>`;

/** @param {object} o  the settings, plus radiusM, knowM, decoys and presets */
export function debugTemplate(o) {
  const slider = (name, label) => `
    <div class="knob">
      <label for="dbg-${name}">${label}</label>
      <input id="dbg-${name}" data-slider="${name}" type="range" min="0" max="100" step="0.5" value="${SLIDERS[name].from(o[name]).toFixed(1)}" />
      <span class="val" data-f="${name}">${SLIDERS[name].text(o[name])}</span>
    </div>`;
  const check = (name, label) => `<label class="knob"><input data-check="${name}" type="checkbox" ${o[name] ? 'checked' : ''} /> ${label}</label>`;
  return `
    <div class="debug-head">
      <b title="${BUILD.date}">Build ${BUILD.number}</b>
      <button type="button" class="toy chip" data-mode="gps" aria-pressed="false">GPS</button>
      <button type="button" class="toy chip" data-mode="sim" aria-pressed="false">Demo</button>
    </div>
    ${part('Go to', `
      <div class="knob">
        <select class="field" id="dbg-preset" aria-label="Jump to a test location">
          <option value="">Cities and regions…</option>${o.presets.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('')}
        </select>
      </div>
      <form class="knob" id="dbg-search">
        <input class="field" id="dbg-search-q" type="search" placeholder="Place or lat, lng" aria-label="Search a place" autocomplete="off" />
        <button type="submit" class="toy btn low">Go</button>
      </form>
      ${buttons({ fromGps: 'Walk virtually from my real position' })}`, 'open')}
    ${part('Status', readouts({ pos: 'lat, lng', acc: 'accuracy', heading: 'heading', speed: 'speed', nearest: 'nearest', inrange: 'in range', pois: 'places', rescues: 'rescues', areas: 'areas', source: 'source', points: 'points', fps: 'FPS' }), 'open')}
    ${part('World', `
      ${readouts({ biome: 'biome', world: 'context', weather: 'weather', spawns: 'spawns', guide: 'guide' })}
      ${note('Spawns are the same on every phone: they come from the world seed, the map data and the clock. What you change here is for testing on this device only.')}
      ${override('season', 'Season', same(['spring', 'summer', 'autumn', 'winter']))}
      ${override('daylight', 'Time of day', same(['day', 'twilight', 'night']))}
      ${override('weather', 'Weather', same(['clear', 'cloudy', 'rain', 'storm', 'snow', 'fog']))}
      ${override('tempC', 'Temperature', [[-5, '−5 °C (snow)'], [3, '3 °C (frost)'], [12, '12 °C'], [25, '25 °C']])}`)}
    ${part('Walks, buddy &amp; care', `
      ${readouts({ band: 'moving', walked: 'distance', buddy: 'buddy', care: 'care' })}
      ${note('Distance counts while the game is open, demo walking included (Shift = run speed, which counts as biking). Teleports never count.')}
      ${buttons({ walk1k: '+1 km walked', walkFavourite: "+1 km in buddy's biome", rescue: 'Rescue a test patient', resetWalks: 'Reset walks &amp; care' })}`)}
    ${part('Objects &amp; performance', `
      ${slider('maxDrawn', 'Max drawn')}
      ${slider('drawRadiusM', 'Draw radius')}
      ${slider('decoys', 'Decoys')}
      ${readouts({ drawn: 'drawn', gpu: 'GPU', data: 'data' })}
      ${check('saveBattery', 'Save battery (30 frames a second while calm)')}
      ${note("Decoys are random objects around you (not real places, no points) to find the limit where FPS drops. They're gone after a reload.")}
      ${buttons({ objectsDefault: 'Back to defaults' })}`)}
    ${part('Map &amp; game', `
      ${slider('radiusM', 'Reach')}
      ${slider('knowM', 'Know animals')}
      ${slider('dragSensitivity', 'Drag sens.')}
      ${slider('zoomSensitivity', 'Zoom sens.')}
      ${check('followHeading', 'Camera turns with phone heading')}
      ${check('reverseDrag', 'Reverse drag direction')}
      ${check('terrain', '3D terrain relief')}
      ${check('transit', 'Train, metro &amp; tram lines')}
      ${check('tilePois', 'Places from map tiles (instant)')}`)}
    ${part('Log <span class="val" data-f="logcount"></span>', `
      ${note('Everything the game writes to the console, with errors, from this session and the last one. Copy it and paste it into the chat.')}
      ${buttons({ copyLog: 'Copy log', clearLog: 'Clear log' })}
      <pre id="dbg-log-tail"></pre>`, 'id="dbg-log"')}
    ${part('Tools', `
      ${buttons({
        reload: 'Reload places',
        clearCache: 'Clear cache',
        reset: 'Reset points',
        fillBag: 'Fill the bag',
        bloom: 'Flowers bloom here',
        fillCollection: 'Add 60 test photos',
        addRolls: 'Open 3 lost rolls',
        resetCollection: 'Reset collection',
        resetStamps: 'Reset stamps',
        exportGps: 'Export GPS log',
      })}
      ${note('Demo: tap the map to walk · WASD or arrows · Shift = run · Q/E turn · +/− zoom · &#96; toggles this panel · URL: ?sim=1&amp;lat=…&amp;lng=…&amp;debug=1')}`)}`;
}

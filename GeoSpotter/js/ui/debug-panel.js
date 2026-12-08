// Toggleable debug panel: live readouts plus knobs for testing at a desk or in the field.
// Sections fold (<details>) so the panel stays short on a phone.

import { esc } from './format.js';
import { BUILD } from '../version.js';
import { CREDITS_HTML } from '../data/credits.js';

// Sliders run 0–100; these map that onto useful, roughly logarithmic ranges.
const nice = (v) => (v < 100 ? Math.round(v / 5) * 5 : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 50) * 50);
const SCALES = {
  // 10 … 3000 objects
  maxDrawn: { to: (x) => nice(10 * 300 ** (x / 100)), from: (v) => (100 * Math.log(v / 10)) / Math.log(300), unit: '' },
  // 100 m … 3 km
  drawRadius: { to: (x) => nice(100 * 30 ** (x / 100)), from: (v) => (100 * Math.log(v / 100)) / Math.log(30), unit: ' m' },
  // 0 … 3000 decoys (quadratic: fine steps near zero)
  testObjects: { to: (x) => nice(3000 * (x / 100) ** 2), from: (v) => 100 * Math.sqrt(v / 3000), unit: '' },
};

/** What the page looks like to the phone, for a copied log: screen, home-screen app, safe areas, page colour. */
export function pageInfo() {
  // env() can't be read directly: measure a probe element padded by the insets.
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);';
  document.body.append(probe);
  const cs = getComputedStyle(probe);
  const insets = `top ${cs.paddingTop} · right ${cs.paddingRight} · bottom ${cs.paddingBottom} · left ${cs.paddingLeft}`;
  probe.remove();
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  return {
    Screen: `${screen.width}×${screen.height} @${devicePixelRatio}x · window ${innerWidth}×${innerHeight} · visual ${Math.round(visualViewport?.width || 0)}×${Math.round(visualViewport?.height || 0)}`,
    'Home-screen app': `${standalone ? 'yes' : 'no'} · status bar style ${document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.content}`,
    'Safe areas': insets,
    'Page colour': `body ${getComputedStyle(document.body).backgroundColor} · theme-color ${document.querySelector('meta[name="theme-color"]')?.content}`,
  };
}

/** Save data as a JSON file (the browser's download). */
export function downloadJson(name, data) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/** Copy text to the clipboard: the async API, else the old textarea trick. Resolves true when copied. */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.append(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

export class DebugPanel {
  /**
   * @param {HTMLElement} el
   * @param {{radiusM:number, followHeading:boolean, reverseDrag:boolean, terrain:boolean, tilePois:boolean, transit:boolean,
   *          maxDrawn:number, drawRadiusM:number, presets:{name:string, lat:number, lng:number}[]}} opts
   */
  constructor(el, opts) {
    this.el = el;
    this.handlers = {};
    const presetOptions = opts.presets.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('');
    const slider = (id, name, label, value) => `
      <div class="row">
        <label for="${id}">${label}</label>
        <input id="${id}" data-scale="${name}" type="range" min="0" max="100" step="0.5" value="${SCALES[name].from(value).toFixed(1)}" />
        <span class="val" data-f="${name}">${value}${SCALES[name].unit}</span>
      </div>`;
    const check = (id, on, label) => `<label class="row"><input id="${id}" type="checkbox" ${on ? 'checked' : ''} /> ${label}</label>`;

    this.el.innerHTML = `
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
            <option value="">Popular test spots…</option>${presetOptions}
          </select>
        </div>
        <form class="row" id="dbg-search">
          <input id="dbg-search-q" type="search" placeholder="Place name or lat, lng" aria-label="Search a place" autocomplete="off" />
          <button type="submit" class="btn-small">Go</button>
        </form>
        <div class="row">
          <button type="button" class="btn-small" data-act="from-gps">Walk virtually from my real position</button>
        </div>
      </details>

      <details open>
        <summary>Status</summary>
        <dl>
          <dt>lat, lng</dt><dd data-f="pos">—</dd>
          <dt>accuracy</dt><dd data-f="acc">—</dd>
          <dt>heading</dt><dd data-f="heading">—</dd>
          <dt>speed</dt><dd data-f="speed">—</dd>
          <dt>nearest</dt><dd data-f="nearest">—</dd>
          <dt>in range</dt><dd data-f="inrange">—</dd>
          <dt>places</dt><dd data-f="pois">—</dd>
          <dt>areas</dt><dd data-f="areas">—</dd>
          <dt>source</dt><dd data-f="source">—</dd>
          <dt>points</dt><dd data-f="points">—</dd>
          <dt>FPS</dt><dd data-f="fps">—</dd>
        </dl>
      </details>

      <details>
        <summary>World</summary>
        <dl>
          <dt>biome</dt><dd data-f="biome">—</dd>
          <dt>context</dt><dd data-f="world">—</dd>
          <dt>weather</dt><dd data-f="weather">—</dd>
          <dt>spawns</dt><dd data-f="spawns">—</dd>
          <dt>guide</dt><dd data-f="guide">—</dd>
        </dl>
        <p class="note">Spawns are the same on every phone: they come from the world seed, the map data and the clock. Overrides below are for testing on this device only.</p>
        <div class="row"><label for="dbg-season">Season</label>
          <select id="dbg-season" data-override="season"><option value="">Real</option><option>spring</option><option>summer</option><option>autumn</option><option>winter</option></select></div>
        <div class="row"><label for="dbg-daylight">Time of day</label>
          <select id="dbg-daylight" data-override="daylight"><option value="">Real</option><option>day</option><option>twilight</option><option>night</option></select></div>
        <div class="row"><label for="dbg-weather">Weather</label>
          <select id="dbg-weather" data-override="weather"><option value="">Real</option><option>clear</option><option>cloudy</option><option>rain</option><option>snow</option><option>fog</option></select></div>
        <div class="row"><label for="dbg-temp">Temperature</label>
          <select id="dbg-temp" data-override="tempC"><option value="">Real</option><option value="-5">−5 °C (snow)</option><option value="3">3 °C (frost)</option><option value="12">12 °C</option><option value="25">25 °C</option></select></div>
      </details>

      <details>
        <summary>Walks, buddy &amp; care</summary>
        <dl>
          <dt>moving</dt><dd data-f="band">—</dd>
          <dt>distance</dt><dd data-f="walked">—</dd>
          <dt>buddy</dt><dd data-f="buddy">—</dd>
          <dt>care</dt><dd data-f="care">—</dd>
        </dl>
        <p class="note">Distance counts while the game is open, demo walking included (Shift = run speed, which counts as biking). Teleports never count.</p>
        <div class="row wrap">
          <button type="button" class="btn-small" data-act="walk-1k">+1 km walked</button>
          <button type="button" class="btn-small" data-act="walk-fav">+1 km in buddy's biome</button>
          <button type="button" class="btn-small" data-act="rescue">Rescue a test patient</button>
          <button type="button" class="btn-small" data-act="reset-walks">Reset walks &amp; care</button>
        </div>
      </details>

      <details>
        <summary>Objects &amp; performance</summary>
        ${slider('dbg-max', 'maxDrawn', 'Max drawn', opts.maxDrawn)}
        ${slider('dbg-draw', 'drawRadius', 'Draw radius', opts.drawRadiusM)}
        ${slider('dbg-test', 'testObjects', 'Test objects', 0)}
        <dl>
          <dt>drawn</dt><dd data-f="drawn">—</dd>
          <dt>GPU</dt><dd data-f="gpu">—</dd>
          <dt>data</dt><dd data-f="data">—</dd>
        </dl>
        <p class="note">Test objects are random decoys around you (not real places, no points) to find the limit where FPS drops. They reset on reload.</p>
        <div class="row"><button type="button" class="btn-small" data-act="objects-default">Back to defaults</button></div>
      </details>

      <details>
        <summary>Map &amp; game</summary>
        <div class="row">
          <label for="dbg-radius">Reach</label>
          <input id="dbg-radius" type="range" min="5" max="150" step="1" value="${opts.radiusM}" />
          <span class="val" data-f="radius">${opts.radiusM} m</span>
        </div>
        <div class="row">
          <label for="dbg-dragsens">Drag sens.</label>
          <input id="dbg-dragsens" type="range" min="0.2" max="1.5" step="0.05" value="${opts.dragSensitivity}" />
          <span class="val" data-f="dragsens">${Number(opts.dragSensitivity).toFixed(2)}</span>
        </div>
        <div class="row">
          <label for="dbg-zoomsens">Zoom sens.</label>
          <input id="dbg-zoomsens" type="range" min="0.2" max="1.5" step="0.05" value="${opts.zoomSensitivity}" />
          <span class="val" data-f="zoomsens">${Number(opts.zoomSensitivity).toFixed(2)}</span>
        </div>
        ${check('dbg-follow', opts.followHeading, 'Camera turns with phone heading')}
        ${check('dbg-reverse', opts.reverseDrag, 'Reverse drag direction')}
        ${check('dbg-terrain', opts.terrain, '3D terrain relief')}
        ${check('dbg-transit', opts.transit, 'Train, metro &amp; tram lines')}
        ${check('dbg-tiles', opts.tilePois, 'Places from map tiles (instant)')}
      </details>

      <details id="dbg-log">
        <summary>Log <span class="val" data-f="logcount"></span></summary>
        <p class="note">Everything the game writes to the console, with errors, from this session and the last one. Copy it and paste it into the chat.</p>
        <div class="row wrap">
          <button type="button" class="btn-small" data-act="copy-log">Copy log</button>
          <button type="button" class="btn-small" data-act="clear-log">Clear log</button>
        </div>
        <pre class="log-tail" id="dbg-log-tail"></pre>
      </details>

      <details>
        <summary>Tools</summary>
        <div class="row wrap">
          <button type="button" class="btn-small" data-act="reload">Reload places</button>
          <button type="button" class="btn-small" data-act="clear">Clear cache</button>
          <button type="button" class="btn-small" data-act="reset">Reset points</button>
          <button type="button" class="btn-small" data-act="reset-guide">Reset field guide</button>
          <button type="button" class="btn-small" data-act="reset-stamps">Reset stamps</button>
          <button type="button" class="btn-small" data-act="export">Export GPS log</button>
        </div>
        <p class="note credits">${CREDITS_HTML}</p>
        <div class="keys">Demo: tap/click the map to walk · WASD/arrows · Shift = run · Q/E rotate · +/− zoom · \` toggles this panel · URL: ?sim=1&amp;lat=…&amp;lng=…&amp;debug=1</div>
      </details>
    `;
    this.fields = Object.fromEntries([...el.querySelectorAll('[data-f]')].map((n) => [n.dataset.f, n]));

    el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => this.handlers.mode?.(b.dataset.mode)));

    const preset = el.querySelector('#dbg-preset');
    preset.addEventListener('change', () => {
      if (preset.value === '') return;
      this.handlers.goto?.(opts.presets[Number(preset.value)]);
      preset.value = '';
    });

    const form = el.querySelector('#dbg-search');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = el.querySelector('#dbg-search-q');
      const q = input.value.trim();
      if (!q) return;
      const btn = form.querySelector('button');
      btn.disabled = true; // Nominatim allows 1 request/s: one search at a time
      try {
        await this.handlers.search?.(q);
        input.blur(); // closes the phone keyboard
      } finally {
        setTimeout(() => (btn.disabled = false), 1100);
      }
    });

    el.querySelector('#dbg-radius').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      this.fields.radius.textContent = `${v} m`;
      this.handlers.radius?.(v);
    });

    for (const [id, name, field] of [['#dbg-dragsens', 'dragSensitivity', 'dragsens'], ['#dbg-zoomsens', 'zoomSensitivity', 'zoomsens']]) {
      el.querySelector(id).addEventListener('input', (e) => {
        const v = Number(e.target.value);
        this.fields[field].textContent = v.toFixed(2);
        this.handlers[name]?.(v);
      });
    }

    // Object sliders: the label follows the thumb; the (possibly heavy) change applies on release.
    el.querySelectorAll('[data-scale]').forEach((input) => {
      const name = input.dataset.scale;
      const value = () => SCALES[name].to(Number(input.value));
      input.addEventListener('input', () => (this.fields[name].textContent = `${value()}${SCALES[name].unit}`));
      input.addEventListener('change', () => this.handlers[name]?.(value()));
    });

    const bindCheck = (id, name) => el.querySelector(id).addEventListener('change', (e) => this.handlers[name]?.(e.target.checked));
    bindCheck('#dbg-follow', 'follow');
    bindCheck('#dbg-terrain', 'terrain');
    bindCheck('#dbg-transit', 'transit');
    bindCheck('#dbg-tiles', 'tilePois');
    bindCheck('#dbg-reverse', 'reverseDrag');
    el.querySelectorAll('[data-override]').forEach((sel) =>
      sel.addEventListener('change', () => this.handlers.override?.(sel.dataset.override, sel.value === '' ? null : sel.dataset.override === 'tempC' ? Number(sel.value) : sel.value))
    );

    const acts = {
      'from-gps': 'fromGps', reload: 'reload', clear: 'clear', reset: 'reset', 'reset-guide': 'resetGuide', export: 'export', 'objects-default': 'objectsDefault',
      'walk-1k': 'walk1k', 'walk-fav': 'walkFavourite', rescue: 'rescue', 'reset-walks': 'resetWalks', 'reset-stamps': 'resetStamps',
    };
    for (const [act, name] of Object.entries(acts)) {
      el.querySelector(`[data-act="${act}"]`).addEventListener('click', () => this.handlers[name]?.());
    }

    // The log: copy straight from the tap (iOS only allows the clipboard inside a user gesture).
    el.querySelector('[data-act="copy-log"]').addEventListener('click', () => {
      const text = this.handlers.logText?.() || '';
      copyText(text).then((ok) => this.handlers.logCopied?.(ok, text.split('\n').length));
      if (!navigator.clipboard) this.#selectTail(text);
    });
    el.querySelector('[data-act="clear-log"]').addEventListener('click', () => {
      this.handlers.clearLog?.();
      this.#refreshLog(true);
    });
    el.querySelector('#dbg-log').addEventListener('toggle', () => this.#refreshLog(true));

    // Keys typed into the search box must not walk the simulated player.
    el.addEventListener('keydown', (e) => e.stopPropagation());
  }

  /** Register callbacks: mode, goto, search, fromGps, radius, follow, reverseDrag, dragSensitivity, zoomSensitivity,
   *  terrain, transit, tilePois, override(name, value), maxDrawn, drawRadius, testObjects, objectsDefault, reload,
   *  clear, reset, resetGuide, resetStamps, export, walk1k, walkFavourite, rescue, resetWalks,
   *  logText() → string, logCounts() → {lines, warnings, errors}, logTail() → string, clearLog, logCopied(ok, lines). */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  get open() {
    return !this.el.hidden;
  }

  set open(v) {
    this.el.hidden = !v;
  }

  setMode(mode) {
    this.el.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  }

  /** Move an object slider (e.g. after "Back to defaults"). */
  setObjectSlider(name, value) {
    const input = this.el.querySelector(`[data-scale="${name}"]`);
    input.value = SCALES[name].from(Math.max(value, name === 'testObjects' ? 0 : 1)).toFixed(1);
    this.fields[name].textContent = `${value}${SCALES[name].unit}`;
  }

  /** The log section: counts in its title, the last lines when it's open (at most once a second). */
  #refreshLog(force = false) {
    const now = performance.now();
    if (!force && now - (this.logAt || 0) < 1000) return;
    this.logAt = now;
    const c = this.handlers.logCounts?.();
    if (c) this.fields.logcount.textContent = `${c.lines} lines${c.warnings ? ` · ${c.warnings} warnings` : ''}${c.errors ? ` · ${c.errors} errors` : ''}`;
    const details = this.el.querySelector('#dbg-log');
    if (details.open) this.el.querySelector('#dbg-log-tail').textContent = this.handlers.logTail?.() || '';
  }

  /** No clipboard API: show the whole log selected, so it can be copied by hand. */
  #selectTail(text) {
    const pre = this.el.querySelector('#dbg-log-tail');
    pre.textContent = text;
    const range = document.createRange();
    range.selectNodeContents(pre);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  }

  /** Called a few times per second with a plain snapshot object. */
  update(s) {
    if (!this.open) return;
    this.#refreshLog();
    const f = this.fields;
    f.pos.textContent = s.hasFix ? `${s.lat.toFixed(6)}, ${s.lng.toFixed(6)}` : 'no fix';
    f.acc.textContent =
      s.mode === 'sim'
        ? 'simulated'
        : Number.isFinite(s.rawAccuracyM)
          ? `±${s.rawAccuracyM.toFixed(0)} m raw · ±${s.filteredAccuracyM.toFixed(1)} m filtered`
          : '—';
    f.heading.textContent = s.headingDeg === null ? '—' : `${s.headingDeg.toFixed(0)}° (${s.headingSource})`;
    f.speed.textContent = `${s.speedMps.toFixed(1)} m/s`;
    f.nearest.textContent = s.nearestName ? `${s.nearestName} — ${s.nearestDistanceM.toFixed(1)} m` : '—';
    f.inrange.textContent = String(s.inRange);
    f.pois.textContent = `${s.poisLoaded} loaded (${s.poisOverpass} OSM · ${s.poisWiki} wiki · ${s.poisTiles} tiles)`;
    f.areas.textContent = `${s.coverage.overpass}/${s.coverage.needed} OSM · ${s.coverage.wikipedia} wiki-only · ${s.cells} cached`;
    f.source.textContent = `${s.lastSource} · ${s.poiState}${s.lastDurationMs ? ` · ${(s.lastDurationMs / 1000).toFixed(1)} s` : ''}${s.lastError ? ` · ⚠ ${s.lastError}` : ''}`;
    f.points.textContent = `${s.points} (${s.visited} visits · ${s.acted} liberated/witnessed)`;
    f.fps.textContent = String(Math.round(s.fps));
    const r = s.poisRendered || { full: 0, pins: 0 };
    f.drawn.textContent = `${r.full + r.pins} of ${s.drawCandidates} within ${s.drawRadiusM} m (${r.full} models · ${r.pins} pins · max ${s.maxDrawn}${s.testObjects ? ` · ${s.testObjects} test` : ''})`;
    f.gpu.textContent = s.gpu ? `${s.gpu.calls} draw calls · ${(s.gpu.triangles / 1000).toFixed(0)}k triangles (3D layer)` : '—';
    f.data.textContent = `loaded within ${s.loadRadiusM} m · kept within ${s.keepRadiusM} m`;
    const w = s.world || {};
    f.biome.textContent = w.biome === undefined ? 'loading map data…' : w.biome === null ? 'none (building / zoo)' : w.biome;
    f.world.textContent = w.ctx ? `${w.ctx.season} · ${w.ctx.daylight} · ${w.ctx.zone} · ${w.ctx.realm}` : '—';
    f.weather.textContent = w.ctx?.weather ? `${w.ctx.weather}${w.ctx.tempC !== null ? ` · ${w.ctx.tempC} °C` : ''}` : 'unknown';
    f.spawns.textContent = `${w.spawns ?? 0} around you${w.pending ? ` · ${w.pending} waiting for map data` : ''} · seed "${w.seed}"`;
    f.guide.textContent = `${w.found ?? 0} species found · catalogue v${w.catalogVersion ?? '?'} (${w.catalogSize ?? 0} species)`;
    const m = s.walks;
    if (m) {
      f.band.textContent = `${m.band} at ${s.speedMps.toFixed(1)} m/s${m.fast ? ` · pill: ${m.fast}` : ''}`;
      f.walked.textContent = `${(m.todayM / 1000).toFixed(2)} km today · ${(m.weekM / 1000).toFixed(2)} km this week · ${(m.totalM / 1000).toFixed(2)} km total`;
      f.buddy.textContent = m.buddy ? `${m.buddy} · ${m.hearts} ♥ · level ${m.level} · ${m.mood}` : 'none (Profile › Buddy)';
      f.care.textContent = `${m.patients} patients (${m.ready} ready) · ${m.slots} slots · ${m.released} released`;
    }
  }
}

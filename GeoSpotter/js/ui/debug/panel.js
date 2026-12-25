// The debug panel: live read-outs plus knobs for testing at a desk or in the field. Its sections fold, so it
// stays short on a phone. The markup is template.js; what the knobs do is app/debug-hooks.js.

import { copyText } from '../device.js';
import { debugTemplate, SLIDERS } from './template.js';

const km = (m) => (m / 1000).toFixed(2);

export class DebugPanel {
  /**
   * @param {HTMLElement} el
   * @param {object} opts  the settings (app/saves.js), plus radiusM, knowM, decoys and presets [{name, lat, lng}]
   */
  constructor(el, opts) {
    this.el = el;
    this.handlers = {};
    this.logAt = 0; // when the log section was last refreshed
    el.innerHTML = debugTemplate(opts);
    this.fields = Object.fromEntries([...el.querySelectorAll('[data-f]')].map((n) => [n.dataset.f, n]));

    const each = (attr, type, fn) => el.querySelectorAll(`[data-${attr}]`).forEach((n) => n.addEventListener(type, () => fn(n.dataset[attr], n)));
    each('mode', 'click', (mode) => this.handlers.mode(mode));
    each('check', 'change', (name, n) => this.handlers[name](n.checked));
    each('override', 'change', (name, n) => this.handlers.override(name, n.value === '' ? null : name === 'tempC' ? Number(n.value) : n.value));
    each('act', 'click', (name) => (name === 'copyLog' ? this.#copyLog() : this.handlers[name]()));
    el.querySelector('[data-act="clearLog"]').addEventListener('click', () => this.#refreshLog(true));
    for (const n of el.querySelectorAll('[data-slider]')) {
      const name = n.dataset.slider;
      const { to, text, late } = SLIDERS[name];
      const value = () => to(Number(n.value));
      n.addEventListener('input', () => (this.fields[name].textContent = text(value())));
      n.addEventListener(late ? 'change' : 'input', () => this.handlers[name](value()));
    }

    const preset = el.querySelector('#dbg-preset');
    preset.addEventListener('change', () => {
      if (preset.value !== '') this.handlers.goto(opts.presets[Number(preset.value)]);
      preset.value = '';
    });
    el.querySelector('#dbg-search').addEventListener('submit', (e) => {
      e.preventDefault();
      this.#search(e.target);
    });
    el.querySelector('#dbg-log').addEventListener('toggle', () => this.#refreshLog(true));
    el.addEventListener('keydown', (e) => e.stopPropagation()); // keys typed here must not walk the demo player
  }

  /**
   * Register what the controls do: one handler per data-act, data-check and data-slider name in template.js, plus
   * mode('gps'|'sim'), goto(preset), search(text), override(name, value), and for the log: logText() → string,
   * logCounts() → {lines, warnings, errors}, logTail() → string, logCopied(ok, lines).
   */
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

  /** Move a slider (e.g. after "Back to defaults"). */
  setSlider(name, value) {
    this.el.querySelector(`[data-slider="${name}"]`).value = SLIDERS[name].from(value).toFixed(1);
    this.fields[name].textContent = SLIDERS[name].text(value);
  }

  async #search(form) {
    const input = form.querySelector('input');
    const go = form.querySelector('button');
    const q = input.value.trim();
    if (!q) return;
    go.disabled = true; // Nominatim allows 1 request a second: one search at a time
    try {
      await this.handlers.search(q);
      input.blur(); // closes the phone keyboard
    } finally {
      setTimeout(() => (go.disabled = false), 1100);
    }
  }

  // --- the log ------------------------------------------------------------------------------------------

  /** Straight from the tap: iOS only allows the clipboard inside one. Not allowed: show the log selected. */
  async #copyLog() {
    const text = this.handlers.logText();
    const ok = await copyText(text);
    if (!ok) this.#selectLog(text);
    this.handlers.logCopied(ok, text.split('\n').length);
  }

  #selectLog(text) {
    const pre = this.el.querySelector('#dbg-log-tail');
    pre.textContent = text;
    this.logAt = Infinity; // leave it alone until the section is opened again
    const range = document.createRange();
    range.selectNodeContents(pre);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  }

  /** Counts in the section's title, the last lines when it's open. At most once a second. */
  #refreshLog(force = false) {
    const now = performance.now();
    if (!force && now - this.logAt < 1000) return;
    this.logAt = now;
    const { lines, warnings, errors } = this.handlers.logCounts();
    this.fields.logcount.textContent = `${lines} lines${warnings ? ` · ${warnings} warnings` : ''}${errors ? ` · ${errors} errors` : ''}`;
    if (this.el.querySelector('#dbg-log').open) this.el.querySelector('#dbg-log-tail').textContent = this.handlers.logTail();
  }

  // --- the read-outs --------------------------------------------------------------------------------------

  /** Called a few times a second with app/debug-hooks.js snapshot(). */
  update(s) {
    if (!this.open) return;
    this.#refreshLog();
    const { full, model, low } = s.drawn;
    const n = (source) => s.around[source] || 0;
    const { ctx, ...w } = s.world;
    const m = s.walks;
    const values = {
      pos: s.hasFix ? `${s.lat.toFixed(6)}, ${s.lng.toFixed(6)}` : 'no fix',
      acc: s.mode === 'sim' ? 'simulated' : Number.isFinite(s.rawAccuracyM) ? `±${s.rawAccuracyM.toFixed(0)} m raw · ±${s.filteredAccuracyM.toFixed(1)} m filtered` : '—',
      heading: s.headingDeg === null ? '—' : `${s.headingDeg.toFixed(0)}° (${s.headingSource})`,
      speed: `${s.speedMps.toFixed(1)} m/s`,
      nearest: s.nearestName ? `${s.nearestName} — ${s.nearestDistanceM.toFixed(1)} m` : '—',
      inrange: s.inRange,
      pois: `${n('overpass')} OSM · ${n('wikipedia')} wiki · ${n('tiles')} tiles`,
      rescues: `${n('scene')} symbolic · ${n('atlas')} farms (of ${s.farmsKnown || 'none loaded'})`,
      areas: `${s.coverage.overpass}/${s.coverage.needed} OSM · ${s.coverage.wikipedia} wiki-only · ${s.cells} cached`,
      source: `${s.lastSource} · ${s.poiState}${s.lastDurationMs ? ` · ${(s.lastDurationMs / 1000).toFixed(1)} s` : ''}${s.lastError ? ` · ⚠ ${s.lastError}` : ''}`,
      points: `${s.points} (${s.visited} visits · ${s.acted} liberated/witnessed)`,
      fps: Math.round(s.fps),
      drawn: `${full + model + low} within ${s.drawRadiusM} m (${full} full · ${model} simple models · ${low} low-res · max ${s.maxDrawn}${s.decoys ? ` · ${s.decoys} decoys` : ''})`,
      gpu: s.gpu ? `${s.gpu.calls} draw calls · ${(s.gpu.triangles / 1000).toFixed(0)}k triangles (3D layer)` : '—',
      data: `loaded within ${s.loadRadiusM} m · kept within ${s.keepRadiusM} m`,
      biome: w.biome === undefined ? 'loading map data…' : w.biome === null ? 'none (building / zoo)' : w.biome,
      world: ctx ? `${ctx.season} · ${ctx.daylight} · ${ctx.zone} · ${ctx.regions.map((r) => r.id).join(', ')}` : '—',
      weather: ctx?.weather ? `${ctx.weather}${ctx.tempC !== null ? ` · ${ctx.tempC} °C` : ''}` : 'unknown',
      spawns: `${w.spawns} around you${w.pending ? ` · ${w.pending} waiting for map data` : ''} · seed "${w.seed}"`,
      guide: `${w.found} species found · catalogue v${w.catalogVersion ?? '?'} (${w.catalogSize} species)`,
      band: `${m.band} at ${s.speedMps.toFixed(1)} m/s${m.fast ? ` · pill: ${m.fast}` : ''}`,
      walked: `${km(m.todayM)} km today · ${km(m.weekM)} km this week · ${km(m.totalM)} km total`,
      buddy: m.buddy ? `${m.buddy} · ${m.hearts} ♥ · level ${m.level} · ${m.mood}` : 'none (Profile › Buddy)',
      care: `${m.patients} patients (${m.ready} ready) · ${m.slots} slots · ${m.released} released`,
    };
    for (const [f, text] of Object.entries(values)) this.fields[f].textContent = text;
  }
}

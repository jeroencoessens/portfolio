// Toggleable debug panel: live readouts plus knobs for testing at a desk or in the field.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export class DebugPanel {
  /**
   * @param {HTMLElement} el
   * @param {{radiusM:number, followHeading:boolean, terrain:boolean, tilePois:boolean, densePois:boolean,
   *          presets:{name:string, lat:number, lng:number}[]}} opts
   */
  constructor(el, opts) {
    this.el = el;
    this.handlers = {};
    const presetOptions = opts.presets.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('');
    this.el.innerHTML = `
      <h3>Debug</h3>
      <div class="row">
        <span>Location</span>
        <span class="seg" role="group" aria-label="Location source">
          <button type="button" data-mode="gps" aria-pressed="false">GPS</button>
          <button type="button" data-mode="sim" aria-pressed="false">Simulated</button>
        </span>
      </div>

      <h3>Go to</h3>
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

      <h3>Status</h3>
      <dl>
        <dt>lat, lng</dt><dd data-f="pos">—</dd>
        <dt>accuracy</dt><dd data-f="acc">—</dd>
        <dt>heading</dt><dd data-f="heading">—</dd>
        <dt>speed</dt><dd data-f="speed">—</dd>
        <dt>nearest</dt><dd data-f="nearest">—</dd>
        <dt>in range</dt><dd data-f="inrange">—</dd>
        <dt>POIs</dt><dd data-f="pois">—</dd>
        <dt>areas</dt><dd data-f="areas">—</dd>
        <dt>source</dt><dd data-f="source">—</dd>
        <dt>points</dt><dd data-f="points">—</dd>
        <dt>FPS</dt><dd data-f="fps">—</dd>
      </dl>

      <h3>Settings</h3>
      <div class="row">
        <label for="dbg-radius">Radius</label>
        <input id="dbg-radius" type="range" min="5" max="150" step="1" value="${opts.radiusM}" />
        <span data-f="radius">${opts.radiusM} m</span>
      </div>
      <label class="row"><input id="dbg-follow" type="checkbox" ${opts.followHeading ? 'checked' : ''} /> Camera turns with heading</label>
      <label class="row"><input id="dbg-terrain" type="checkbox" ${opts.terrain ? 'checked' : ''} /> 3D terrain relief</label>
      <label class="row"><input id="dbg-tiles" type="checkbox" ${opts.tilePois ? 'checked' : ''} /> POIs from map tiles (instant)</label>
      <label class="row"><input id="dbg-dense" type="checkbox" ${opts.densePois ? 'checked' : ''} /> Dense: every shop &amp; café as a place</label>

      <div class="row wrap">
        <button type="button" class="btn-small" data-act="reload">Reload places</button>
        <button type="button" class="btn-small" data-act="clear">Clear cache</button>
        <button type="button" class="btn-small" data-act="reset">Reset points</button>
        <button type="button" class="btn-small" data-act="export">Export GPS log</button>
      </div>
      <div class="keys">Demo: tap/click map to walk · WASD/arrows · Shift = run · \` toggles this panel · URL: ?sim=1&amp;lat=…&amp;lng=…&amp;debug=1</div>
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
    const bindCheck = (id, name) => el.querySelector(id).addEventListener('change', (e) => this.handlers[name]?.(e.target.checked));
    bindCheck('#dbg-follow', 'follow');
    bindCheck('#dbg-terrain', 'terrain');
    bindCheck('#dbg-tiles', 'tilePois');
    bindCheck('#dbg-dense', 'densePois');

    const acts = { 'from-gps': 'fromGps', reload: 'reload', clear: 'clear', reset: 'reset', export: 'export' };
    for (const [act, name] of Object.entries(acts)) {
      el.querySelector(`[data-act="${act}"]`).addEventListener('click', () => this.handlers[name]?.());
    }

    // Keys typed into the search box must not walk the simulated player.
    el.addEventListener('keydown', (e) => e.stopPropagation());
  }

  /** Register callbacks: mode, goto, search, fromGps, radius, follow, terrain, tilePois, densePois, reload, clear, reset, export. */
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

  /** Called a few times per second with a plain snapshot object. */
  update(s) {
    if (!this.open) return;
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
    f.pois.textContent = `${s.poisLoaded} loaded (${s.poisOverpass} OSM · ${s.poisWiki} wiki · ${s.poisTiles} tiles) · ${s.poisRendered} drawn`;
    f.areas.textContent = `${s.coverage.overpass}/${s.coverage.needed} OSM · ${s.coverage.wikipedia} wiki-only · ${s.cells} cached`;
    f.source.textContent = `${s.lastSource} · ${s.poiState}${s.lastDurationMs ? ` · ${(s.lastDurationMs / 1000).toFixed(1)} s` : ''}${s.lastError ? ` · ⚠ ${s.lastError}` : ''}`;
    f.points.textContent = `${s.points} (${s.visited} visits · ${s.acted} liberated/witnessed)`;
    f.fps.textContent = String(Math.round(s.fps));
  }
}

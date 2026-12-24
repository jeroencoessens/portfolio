// Loads POIs around the player using a fixed grid of cells.
//
// Why cells? A grid gives deterministic cache keys: the same street corner always
// maps to the same cell, so a cell fetched yesterday (or by walking past it a
// minute ago) is served from localStorage instead of hitting Overpass again.
//
// Flow on every (throttled) player update:
//   1. List the cells within the load radius (LOAD_RADIUS_M, or setLoadRadius()) of the player.
//   2. Load any of them that are cached from localStorage. Old ones too: they're shown until there's something newer.
//   3. Fetch what's missing or old from Overpass, nearest first, at most a 2 × 2 block of cells per request
//      (smaller queries fail less on busy public servers); the next block follows.
//      If Overpass is slow (> INTERIM_AFTER_MS), show Wikipedia landmarks meanwhile.
//      If Overpass fails on every endpoint, keep Wikipedia data and retry later
//      with exponential back-off.
//   4. Publish every POI within KEEP_RADIUS_M as a 'pois' event.
//
// Events: 'pois' {pois}, 'status' {state: 'loading' | 'ready' | 'fallback' | 'error', message}

import { Emitter } from '../core/events.js';
import { haversineM } from '../core/geo.js';
import { hashString } from '../core/hash.js';
import { blockOf, cellAt, cellDistanceM, cellsAround, nextCells } from '../core/place-cells.js';
import { storage } from './storage.js';
import { fetchOverpass, fetchWikipedia } from './poi-sources.js';

/** What a kept cell looks like. Count it on when that changes, or phones keep week-old cells of the old kind (they go when space is needed). */
const FORMAT = 7;

export class PoiService extends Emitter {
  /** @param {object} cfg  CONFIG.POI @param {object} classes  CONFIG.MAP_CLASSES */
  constructor(cfg, classes) {
    super();
    this.cfg = cfg;
    this.classes = classes;
    this.prefix = `cell:v${FORMAT}-${hashString(JSON.stringify(classes)).toString(36)}:`; // with other classes, every cell is asked again
    /** @type {Map<string, {pois: object[], source: string, savedAt: number}>} */
    this.cells = new Map();
    this.player = null;
    this.lastCheck = null;
    this.inflight = false;
    this.failures = 0;
    this.retryAt = 0;
    this.retryTimer = null;
    this.abort = null;
    this.wikiBusyUntil = 0;
    this.stats = { lastSource: '—', lastError: '', lastDurationMs: 0 };
    this.status = { state: 'idle', message: '' };
    /** Live info about the Overpass request in flight (null when idle), for the loading UI. */
    this.loading = null;
    this.wikiLoading = false;
    this.complained = false; // that there's nothing to show: once, until something comes in
    /** How many of the cells around the player have full OSM data / only Wikipedia / nothing. */
    this.coverage = { needed: 0, overpass: 0, wikipedia: 0 };
    this.loadRadiusM = cfg.LOAD_RADIUS_M;
  }

  // --- public API -----------------------------------------------------------

  /** Call on every position update; cheap, internally throttled. */
  update(lat, lng) {
    this.player = { lat, lng };
    const moved = this.lastCheck ? haversineM(lat, lng, this.lastCheck.lat, this.lastCheck.lng) : Infinity;
    if (moved < 25 && performance.now() - this.lastCheck.t < 2000) return;
    this.lastCheck = { lat, lng, t: performance.now() };
    this.#tick();
  }

  /** Check now what's missing around the player (debug "Reload places"). */
  reload() {
    this.lastCheck = null;
    if (this.player) this.#tick();
  }

  /** Load places further out (or less far). Takes effect immediately. */
  setLoadRadius(m) {
    if (m === this.loadRadiusM) return;
    this.loadRadiusM = m;
    this.lastCheck = null;
    if (this.player) this.#tick();
  }

  /** Forget everything (memory + localStorage) and fetch again. */
  clearCache() {
    this.abort?.abort();
    storage.clear('cell:');
    this.cells.clear();
    this.failures = 0;
    this.retryAt = 0;
    this.#publish();
    this.#tick();
  }

  get cellCount() {
    return this.cells.size;
  }

  /** Snapshot for the loading indicator. */
  get loadInfo() {
    return {
      overpass: this.loading,
      wikipedia: this.wikiLoading,
      coverage: this.coverage,
      retryInMs: Math.max(0, this.retryAt - Date.now()),
    };
  }

  // --- internals ------------------------------------------------------------

  #setStatus(state, message = '') {
    this.status = { state, message };
    this.emit('status', this.status);
  }

  /** Is there something newer (or better than Wikipedia) to get for this cell? */
  #old = (cell) => cell.source !== 'overpass' || Date.now() - cell.savedAt > this.cfg.CACHE_TTL_MS;

  #tick() {
    if (!this.player) return;
    const { lat, lng } = this.player;
    const needed = this.#needed();

    // 1) Pull cached cells into memory.
    let changed = false;
    for (const key of needed) {
      if (this.cells.has(key)) continue;
      const kept = storage.get(this.prefix + key);
      if (!kept || (kept.data.source !== 'overpass' && Date.now() - kept.savedAt > this.cfg.FALLBACK_TTL_MS)) continue;
      this.cells.set(key, { ...kept.data, savedAt: kept.savedAt });
      changed = true;
    }
    // Republish after cache loads, or after a big move (e.g. a teleport) so POIs far
    // away are dropped even before the new area's data arrives.
    const sincePublish = this.lastPublishPos ? haversineM(lat, lng, this.lastPublishPos.lat, this.lastPublishPos.lng) : Infinity;
    if (changed || sincePublish > 300) this.#publish();
    this.#updateCoverage(needed);

    // 2) What still needs Overpass? Missing cells, and the old ones once the back-off allows.
    const now = Date.now();
    const missing = needed.filter((k) => !this.cells.has(k) || (now >= this.retryAt && this.#old(this.cells.get(k))));

    if (!missing.length) {
      if (this.status.state === 'loading') this.#setStatus('ready');
      return;
    }
    if (this.inflight) return; // the current request finishes first; we re-tick after it

    if (now < this.retryAt) {
      // Backing off; make sure we come back.
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => this.#tick(), this.retryAt - now + 50);
      this.#fetchWikipediaInto(missing); // (only cells with nothing in them now)
      return;
    }

    this.#fetch(blockOf(nextCells(missing, lat, lng, this.cfg.CELL_SIZE_DEG), this.cfg.CELL_SIZE_DEG));
  }

  /** The cells around the player. */
  #needed = () => cellsAround(this.player.lat, this.player.lng, this.loadRadiusM, this.cfg.CELL_SIZE_DEG);

  #updateCoverage(needed = this.#needed()) {
    const c = { needed: needed.length, overpass: 0, wikipedia: 0 };
    for (const k of needed) {
      const src = this.cells.get(k)?.source;
      if (src === 'overpass') c.overpass++;
      else if (src === 'wikipedia') c.wikipedia++;
    }
    this.coverage = c;
  }

  /** @param {object} area  blockOf() some cells (core/place-cells.js) */
  async #fetch(area) {
    this.inflight = true;
    this.abort = new AbortController();
    const signal = this.abort.signal;
    const started = performance.now();
    this.loading = { startedAt: Date.now(), phase: 'waiting', attempt: 1, attempts: this.cfg.OVERPASS_ENDPOINTS.length, bytes: 0, cells: area.keys.length };
    this.#setStatus('loading', 'Finding places nearby…');

    let settled = false;
    // Public Overpass servers are often busy. Show Wikipedia landmarks meanwhile.
    const interimTimer = setTimeout(() => {
      if (settled) return;
      const empty = area.keys.filter((k) => !this.cells.has(k));
      if (empty.length) this.#fetchWikipediaInto(empty, area, true);
      this.#setStatus('loading', 'OpenStreetMap is slow — showing Wikipedia landmarks meanwhile…');
    }, this.cfg.INTERIM_AFTER_MS);

    try {
      const pois = await fetchOverpass(area.box, {
        classes: this.classes,
        endpoints: this.#endpoints(),
        onSuccess: (url) => storage.set('overpass:good', url),
        serverTimeoutS: this.cfg.OVERPASS_SERVER_TIMEOUT_S,
        clientTimeoutMs: this.cfg.OVERPASS_CLIENT_TIMEOUT_MS,
        // The cap guards against huge answers; scale it with the area so a big
        // rectangle isn't cut off arbitrarily (which would cache half-empty cells).
        maxResults: Math.max(this.cfg.OVERPASS_MAX_RESULTS, this.cfg.OVERPASS_MAX_RESULTS_PER_CELL * area.keys.length),
        signal,
        onProgress: (p) => Object.assign(this.loading || {}, p),
      });
      settled = true;
      this.failures = 0;
      this.retryAt = 0;
      this.stats.lastSource = 'overpass';
      this.stats.lastError = '';
      this.stats.lastDurationMs = Math.round(performance.now() - started);
      this.#storeCells(area.keys, pois, 'overpass');
      this.#setStatus('ready');
    } catch (err) {
      settled = true;
      if (signal.aborted) return;
      this.failures++;
      const backoff = Math.min(this.cfg.RETRY_BASE_MS * 2 ** (this.failures - 1), this.cfg.RETRY_MAX_MS);
      this.retryAt = Date.now() + Math.max(backoff, err.retryAfterMs || 0);
      this.stats.lastError = err.message;
      this.stats.lastDurationMs = Math.round(performance.now() - started);
      console.warn('[poi] Overpass failed:', err.message);

      const empty = area.keys.filter((k) => !this.cells.has(k));
      if (empty.length) await this.#fetchWikipediaInto(empty, area);
      const secs = Math.round((this.retryAt - Date.now()) / 1000);
      this.#setStatus('fallback', `OpenStreetMap busy (${err.message}). Retrying in ${secs} s.`);
    } finally {
      clearTimeout(interimTimer);
      this.inflight = false;
      this.abort = null;
      this.loading = null;
      // The player may have moved while we were waiting.
      setTimeout(() => this.#tick(), 0);
    }
  }

  /** The endpoint that answered last time first (it's probably still the healthy one), then the rest. */
  #endpoints() {
    const all = this.cfg.OVERPASS_ENDPOINTS;
    const good = storage.get('overpass:good')?.data;
    return all.includes(good) ? [good, ...all.filter((u) => u !== good)] : all;
  }

  async #fetchWikipediaInto(keys, area = blockOf(keys, this.cfg.CELL_SIZE_DEG), interim = false) {
    if (performance.now() < this.wikiBusyUntil) return; // in flight, or recently failed
    this.wikiBusyUntil = performance.now() + 15000;
    this.wikiLoading = true;
    try {
      const pois = await fetchWikipedia(area.lat, area.lng, area.radiusM, {
        classes: this.classes,
        lang: this.cfg.WIKIPEDIA_LANG,
        userAgent: this.cfg.WIKIPEDIA_API_USER_AGENT,
      });
      // Overpass may have answered while we waited — never overwrite better data.
      const stillEmpty = keys.filter((k) => this.cells.get(k)?.source !== 'overpass');
      if (stillEmpty.length) this.stats.lastSource = interim ? 'wikipedia (interim)' : 'wikipedia';
      this.#storeCells(stillEmpty, pois, 'wikipedia');
      this.wikiBusyUntil = 0;
    } catch (err) {
      this.wikiBusyUntil = performance.now() + 30000;
      console.warn('[poi] Wikipedia failed:', err.message);
      this.stats.lastError = `${this.stats.lastError} | ${err.message}`.replace(/^ \| /, '');
      if (this.cells.size || this.complained) return;
      this.complained = true;
      this.#setStatus('error', "Couldn't load places. Check your connection.");
    } finally {
      this.wikiLoading = false;
    }
  }

  /** Bucket POIs into the given cells (by their own coordinates) and persist them. */
  #storeCells(keys, pois, source) {
    if (!keys.length) return;
    const wanted = new Set(keys);
    const buckets = new Map(keys.map((k) => [k, []]));
    for (const p of pois) {
      const k = cellAt(p.lat, p.lng, this.cfg.CELL_SIZE_DEG);
      if (wanted.has(k)) buckets.get(k).push(p); // POIs outside the requested cells belong to other cells
    }
    this.complained = false;
    const savedAt = Date.now();
    for (const [key, list] of buckets) {
      this.cells.set(key, { pois: list, source, savedAt });
      storage.set(this.prefix + key, { pois: list, source });
    }
    storage.enforceLimit('cell:', this.cfg.MAX_CACHED_CELLS);
    if (this.player) this.#updateCoverage();
    this.#publish();
  }

  #publish() {
    if (!this.player) return;
    const { lat, lng } = this.player;
    this.lastPublishPos = { lat, lng };
    const keepM = this.cfg.KEEP_RADIUS_M;
    const out = new Map();
    for (const [key, cell] of this.cells) {
      if (cellDistanceM(key, lat, lng, this.cfg.CELL_SIZE_DEG) > keepM + 1500) {
        this.cells.delete(key); // far away: free memory (it stays in localStorage)
        continue;
      }
      for (const p of cell.pois) {
        if (haversineM(lat, lng, p.lat, p.lng) <= keepM) out.set(p.id, p);
      }
    }
    this.emit('pois', { pois: [...out.values()] });
  }
}

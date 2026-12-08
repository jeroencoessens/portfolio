// Loads POIs around the player using a fixed grid of cells.
//
// Why cells? A grid gives deterministic cache keys: the same street corner always
// maps to the same cell, so a cell fetched yesterday (or by walking past it a
// minute ago) is served from localStorage instead of hitting Overpass again.
//
// Flow on every (throttled) player update:
//   1. List the cells within the load radius (LOAD_RADIUS_M, or setLoadRadius()) of the player.
//   2. Load any of them that are cached (and still fresh) from localStorage.
//   3. Fetch the rest from Overpass, nearest first, at most a 2 × 2 block of cells per request
//      (smaller queries fail less on busy public servers); the next block follows.
//      If Overpass is slow (> INTERIM_AFTER_MS), show Wikipedia landmarks meanwhile.
//      If Overpass fails on every endpoint, keep Wikipedia data and retry later
//      with exponential back-off.
//   4. Publish every POI within KEEP_RADIUS_M as a 'pois' event.
//
// Events: 'pois' {pois}, 'status' {state, message}

import { Emitter } from '../core/events.js';
import { bboxAround, haversineM } from '../core/geo.js';
import { storage } from './storage.js';
import { fetchOverpass, fetchWikipedia } from './poi-sources.js';

// Bump the version whenever the query or classification changes, so phones don't
// keep week-old cells with the old kinds. Old versions are evicted as space is needed.
const CELL_PREFIX = 'cell:v4:'; // v4: nature and animal places only (forest, green, water, fountain, wild)

export class PoiService extends Emitter {
  constructor(cfg) {
    super();
    this.cfg = cfg;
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
    this.stats = { requests: 0, lastSource: '—', lastError: '', lastDurationMs: 0 };
    this.status = { state: 'idle', message: '' };
    /** Live info about the Overpass request in flight (null when idle), for the loading UI. */
    this.loading = null;
    this.wikiLoading = false;
    /** How many of the cells around the player have full OSM data / only Wikipedia / nothing. */
    this.coverage = { needed: 0, overpass: 0, wikipedia: 0 };
    this.loadRadiusM = cfg.LOAD_RADIUS_M;
  }

  // --- grid helpers ---------------------------------------------------------
  #idx(deg) {
    return Math.floor(deg / this.cfg.CELL_SIZE_DEG);
  }
  #key(iy, ix) {
    return `${iy}_${ix}`;
  }
  #keyFor(lat, lng) {
    return this.#key(this.#idx(lat), this.#idx(lng));
  }
  #parse(key) {
    const [iy, ix] = key.split('_').map(Number);
    return { iy, ix };
  }
  #cellCenter(key) {
    const { iy, ix } = this.#parse(key);
    const c = this.cfg.CELL_SIZE_DEG;
    return { lat: (iy + 0.5) * c, lng: (ix + 0.5) * c };
  }
  #cellsAround(lat, lng, radiusM) {
    const b = bboxAround(lat, lng, radiusM);
    const keys = [];
    for (let iy = this.#idx(b.south); iy <= this.#idx(b.north); iy++)
      for (let ix = this.#idx(b.west); ix <= this.#idx(b.east); ix++) keys.push(this.#key(iy, ix));
    return keys;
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
      failures: this.failures,
    };
  }

  // --- internals ------------------------------------------------------------

  #setStatus(state, message = '') {
    this.status = { state, message };
    this.emit('status', this.status);
  }

  #ttlFor(source) {
    return source === 'overpass' ? this.cfg.CACHE_TTL_MS : this.cfg.FALLBACK_TTL_MS;
  }

  #tick() {
    if (!this.player) return;
    const { lat, lng } = this.player;
    const needed = this.#cellsAround(lat, lng, this.loadRadiusM);

    // 1) Pull cached cells into memory.
    let changed = false;
    for (const key of needed) {
      if (this.cells.has(key)) continue;
      const entry = storage.get(`${CELL_PREFIX}${key}`);
      if (entry && Date.now() - entry.savedAt < this.#ttlFor(entry.data.source)) {
        this.cells.set(key, { pois: entry.data.pois, source: entry.data.source, savedAt: entry.savedAt });
        changed = true;
      }
    }
    // Republish after cache loads, or after a big move (e.g. a teleport) so POIs far
    // away are dropped even before the new area's data arrives.
    const sincePublish = this.lastPublishPos ? haversineM(lat, lng, this.lastPublishPos.lat, this.lastPublishPos.lng) : Infinity;
    if (changed || sincePublish > 300) this.#publish();
    this.#updateCoverage(needed);

    // 2) What still needs Overpass? Missing cells, and Wikipedia-only cells once the back-off allows.
    const now = Date.now();
    const missing = needed.filter((k) => {
      const cell = this.cells.get(k);
      if (!cell) return true;
      return cell.source !== 'overpass' && now >= this.retryAt;
    });

    if (!missing.length) {
      if (this.status.state === 'loading') this.#setStatus('ready');
      return;
    }
    if (this.inflight) return; // the current request finishes first; we re-tick after it

    if (now < this.retryAt) {
      // Backing off; make sure we come back.
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => this.#tick(), this.retryAt - now + 50);
      // Cells with no data at all still deserve a Wikipedia fill-in.
      const empty = missing.filter((k) => !this.cells.has(k));
      if (empty.length) this.#fetchWikipediaInto(empty);
      return;
    }

    this.#fetch(this.#nearestBlock(missing));
  }

  /**
   * The next Overpass request: the missing cell nearest the player plus its missing neighbours
   * in the best 2 × 2 block. Smaller queries fail less on busy public servers, and the area you
   * stand in arrives first; the rest follows request by request.
   */
  #nearestBlock(missing) {
    const { lat, lng } = this.player;
    const c = this.cfg.CELL_SIZE_DEG;
    const cells = missing.map((k) => ({ k, ...this.#parse(k) }));
    for (const m of cells) m.d = haversineM(lat, lng, (m.iy + 0.5) * c, (m.ix + 0.5) * c);
    const first = cells.reduce((a, b) => (b.d < a.d ? b : a));
    let best = [first.k];
    for (const [dy, dx] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
      const block = cells.filter((m) => m.iy - first.iy - dy >= 0 && m.iy - first.iy - dy <= 1 && m.ix - first.ix - dx >= 0 && m.ix - first.ix - dx <= 1);
      if (block.length > best.length) best = block.map((m) => m.k);
    }
    return best;
  }

  #updateCoverage(needed = this.#cellsAround(this.player.lat, this.player.lng, this.loadRadiusM)) {
    const c = { needed: needed.length, overpass: 0, wikipedia: 0 };
    for (const k of needed) {
      const src = this.cells.get(k)?.source;
      if (src === 'overpass') c.overpass++;
      else if (src === 'wikipedia') c.wikipedia++;
    }
    this.coverage = c;
  }

  /** Expand a set of cells to the full rectangle that contains them. */
  #rectangle(keys) {
    const parsed = keys.map((k) => this.#parse(k));
    const iy0 = Math.min(...parsed.map((p) => p.iy));
    const iy1 = Math.max(...parsed.map((p) => p.iy));
    const ix0 = Math.min(...parsed.map((p) => p.ix));
    const ix1 = Math.max(...parsed.map((p) => p.ix));
    const rectKeys = [];
    for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) rectKeys.push(this.#key(iy, ix));
    const c = this.cfg.CELL_SIZE_DEG;
    const bbox = { south: iy0 * c, west: ix0 * c, north: (iy1 + 1) * c, east: (ix1 + 1) * c };
    const center = { lat: (bbox.south + bbox.north) / 2, lng: (bbox.west + bbox.east) / 2 };
    const radiusM = haversineM(center.lat, center.lng, bbox.north, bbox.east); // half-diagonal
    return { rectKeys, bbox, center, radiusM };
  }

  async #fetch(keys) {
    const { rectKeys, bbox, center, radiusM } = this.#rectangle(keys);
    this.inflight = true;
    this.abort = new AbortController();
    const signal = this.abort.signal;
    const started = performance.now();
    this.loading = { startedAt: Date.now(), phase: 'waiting', host: '', attempt: 1, attempts: this.cfg.OVERPASS_ENDPOINTS.length, bytes: 0, cells: rectKeys.length };
    this.#setStatus('loading', 'Finding places nearby…');

    let settled = false;
    // Public Overpass servers are often busy. Show Wikipedia landmarks meanwhile.
    const interimTimer = setTimeout(() => {
      if (settled) return;
      const empty = rectKeys.filter((k) => !this.cells.has(k));
      if (empty.length) this.#fetchWikipediaInto(empty, { center, radiusM, interim: true });
      this.#setStatus('loading', 'OpenStreetMap is slow — showing Wikipedia landmarks meanwhile…');
    }, this.cfg.INTERIM_AFTER_MS);

    try {
      this.stats.requests++;
      const pois = await fetchOverpass(bbox, {
        endpoints: this.#endpoints(),
        onSuccess: (url) => storage.set('overpass:good', url),
        serverTimeoutS: this.cfg.OVERPASS_SERVER_TIMEOUT_S,
        clientTimeoutMs: this.cfg.OVERPASS_CLIENT_TIMEOUT_MS,
        // The cap guards against huge answers; scale it with the area so a big
        // rectangle isn't cut off arbitrarily (which would cache half-empty cells).
        maxResults: Math.max(this.cfg.OVERPASS_MAX_RESULTS, this.cfg.OVERPASS_MAX_RESULTS_PER_CELL * rectKeys.length),
        signal,
        onProgress: (p) => {
          if (this.loading) Object.assign(this.loading, p);
        },
      });
      settled = true;
      this.failures = 0;
      this.retryAt = 0;
      this.stats.lastSource = 'overpass';
      this.stats.lastError = '';
      this.stats.lastDurationMs = Math.round(performance.now() - started);
      this.#storeCells(rectKeys, pois, 'overpass');
      this.#setStatus('ready', pois.length ? '' : 'No places found around here.');
    } catch (err) {
      settled = true;
      if (signal.aborted) return;
      this.failures++;
      const backoff = Math.min(this.cfg.RETRY_BASE_MS * 2 ** (this.failures - 1), this.cfg.RETRY_MAX_MS);
      this.retryAt = Date.now() + Math.max(backoff, err.retryAfterMs || 0);
      this.stats.lastError = err.message;
      this.stats.lastDurationMs = Math.round(performance.now() - started);
      console.warn('[poi] Overpass failed:', err.message);

      const empty = rectKeys.filter((k) => !this.cells.has(k));
      if (empty.length) await this.#fetchWikipediaInto(empty, { center, radiusM });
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

  async #fetchWikipediaInto(keys, rect = this.#rectangle(keys)) {
    if (performance.now() < this.wikiBusyUntil) return; // in flight, or recently failed
    this.wikiBusyUntil = performance.now() + 15000;
    this.wikiLoading = true;
    try {
      const pois = await fetchWikipedia(rect.center.lat, rect.center.lng, rect.radiusM, {
        lang: this.cfg.WIKIPEDIA_LANG,
        userAgent: this.cfg.WIKIPEDIA_API_USER_AGENT,
      });
      // Overpass may have answered while we waited — never overwrite better data.
      const stillEmpty = keys.filter((k) => this.cells.get(k)?.source !== 'overpass');
      if (stillEmpty.length) this.stats.lastSource = rect.interim ? 'wikipedia (interim)' : 'wikipedia';
      this.#storeCells(stillEmpty, pois, 'wikipedia');
      this.wikiBusyUntil = 0;
    } catch (err) {
      this.wikiBusyUntil = performance.now() + 30000;
      console.warn('[poi] Wikipedia failed:', err.message);
      this.stats.lastError = `${this.stats.lastError} | ${err.message}`.replace(/^ \| /, '');
      if (!this.cells.size) this.#setStatus('error', "Couldn't load places. Check your connection.");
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
      const k = this.#keyFor(p.lat, p.lng);
      if (wanted.has(k)) buckets.get(k).push(p); // POIs outside the requested cells belong to other cells
    }
    const savedAt = Date.now();
    for (const [key, list] of buckets) {
      this.cells.set(key, { pois: list, source, savedAt });
      // Drop bulky tags before caching; keep the few we might display.
      const slim = list.map(({ tags, ...rest }) => ({ ...rest, tags: pickTags(tags) }));
      storage.set(`${CELL_PREFIX}${key}`, { pois: slim, source });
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
      const c = this.#cellCenter(key);
      if (haversineM(lat, lng, c.lat, c.lng) > keepM + 1500) {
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

function pickTags(tags = {}) {
  const keep = [
    'tourism', 'amenity', 'leisure', 'natural', 'shop', 'industrial', 'building',
    'landuse', 'boundary', 'attraction', 'animal', 'diet:vegan', 'wikipedia', 'wikidata',
  ];
  const out = {};
  for (const k of keep) if (tags[k]) out[k] = tags[k];
  return out;
}

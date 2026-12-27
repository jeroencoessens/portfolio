// The places around you from Overpass, by cells of a fixed grid (core/places/place-cells.js), each kept in localStorage. While Overpass is slow or
// fails, Wikipedia's fill the empty ones. Events: 'pois' {pois}, and 'failed' when there's nothing to show and nobody answers.

import { Emitter } from '../../core/base/events.js';
import { haversineM } from '../../core/base/geo.js';
import { hashString } from '../../core/base/hash.js';
import { blockOf, cellAt, cellDistanceM, cellsAround, nextCells } from '../../core/places/place-cells.js';
import { storage } from '../base/storage.js';
import { fetchOverpass, fetchWikipedia } from './poi-sources.js';

/** Count on when what's kept of a cell looks different, or phones go on with the old ones. */
const FORMAT = 7;

const LOOK = { everyM: 25, everyMs: 2000 }; // what's missing is looked up again after this far, or this long
const TELL_EVERY_M = 300; // after this far 'pois' is told again: what you left behind is gone
const FORGET_M = 1500; // cells this far past what's kept only stay in localStorage
const WIKIPEDIA_REST_MS = 30000; // after it failed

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
    this.toldAt = null; // {lat, lng}: where 'pois' was told last
    this.wikiInflight = false;
    this.wikiRetryAt = 0;
    this.lastError = '';
    this.complained = false; // that there's nothing to show: once, until something comes in
    this.loadRadiusM = cfg.LOAD_RADIUS_M;
  }

  /** For every new position. */
  update(lat, lng) {
    this.player = { lat, lng };
    const moved = this.lastCheck ? haversineM(lat, lng, this.lastCheck.lat, this.lastCheck.lng) : Infinity;
    if (moved < LOOK.everyM && performance.now() - this.lastCheck.t < LOOK.everyMs) return;
    this.lastCheck = { lat, lng, t: performance.now() };
    this.#tick();
  }

  /** Look now what's missing. */
  reload() {
    this.lastCheck = null;
    if (this.player) this.#tick();
  }

  setLoadRadius(m) {
    if (m === this.loadRadiusM) return;
    this.loadRadiusM = m;
    this.lastCheck = null;
    if (this.player) this.#tick();
  }

  /** Forget all places, and ask again. */
  clearCache() {
    this.abort?.abort();
    storage.clear('cell:');
    this.cells.clear();
    this.failures = 0;
    this.retryAt = 0;
    this.#publish();
    this.#tick();
  }

  /** 'loading', or 'busy': the servers are, while there's something here that they still have to tell. null: nothing to wait for. */
  get state() {
    if (this.inflight) return 'loading';
    return Date.now() < this.retryAt && this.#needed().some((key) => this.cells.get(key)?.source !== 'overpass') ? 'busy' : null;
  }

  /** Is there something newer (or better than Wikipedia) to get for this cell? */
  #old = (cell) => cell.source !== 'overpass' || Date.now() - cell.savedAt > this.cfg.CACHE_TTL_MS;

  #tick() {
    if (!this.player) return;
    const { lat, lng } = this.player;
    const needed = this.#needed();

    // What was kept, old ones too: they're shown until there's something newer.
    let changed = false;
    for (const key of needed) {
      if (this.cells.has(key)) continue;
      const kept = storage.get(this.prefix + key);
      if (!kept || (kept.data.source !== 'overpass' && Date.now() - kept.savedAt > this.cfg.FALLBACK_TTL_MS)) continue;
      this.cells.set(key, { ...kept.data, savedAt: kept.savedAt });
      changed = true;
    }
    if (changed || !this.toldAt || haversineM(lat, lng, this.toldAt.lat, this.toldAt.lng) > TELL_EVERY_M) this.#publish();

    // What's missing, and what's old once we may ask again.
    const now = Date.now();
    const missing = needed.filter((k) => !this.cells.has(k) || (now >= this.retryAt && this.#old(this.cells.get(k))));

    if (!missing.length || this.inflight) return; // #fetch looks again when it's done

    if (now < this.retryAt) {
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => this.#tick(), this.retryAt - now);
      this.#fetchWikipediaInto(missing); // here only cells with nothing in them
      return;
    }

    this.#fetch(blockOf(nextCells(missing, lat, lng, this.cfg.CELL_SIZE_DEG), this.cfg.CELL_SIZE_DEG));
  }

  #needed = () => cellsAround(this.player.lat, this.player.lng, this.loadRadiusM, this.cfg.CELL_SIZE_DEG);

  /** @param {object} area  from blockOf() */
  async #fetch(area) {
    this.inflight = true;
    this.abort = new AbortController();
    const signal = this.abort.signal;
    // Wikipedia's, while Overpass is slow or when it fails.
    const landmarks = async () => {
      const empty = area.keys.filter((k) => !this.cells.has(k));
      if (empty.length) await this.#fetchWikipediaInto(empty, area);
    };
    const slow = setTimeout(landmarks, this.cfg.INTERIM_AFTER_MS);

    try {
      const pois = await fetchOverpass(area.box, {
        classes: this.classes,
        endpoints: this.#endpoints(),
        onSuccess: (url) => storage.set('overpass:good', url),
        serverTimeoutS: this.cfg.OVERPASS_SERVER_TIMEOUT_S,
        clientTimeoutMs: this.cfg.OVERPASS_CLIENT_TIMEOUT_MS,
        // Against huge answers. It grows with the area: one that's cut off would be kept as half-empty cells.
        maxResults: Math.max(this.cfg.OVERPASS_MAX_RESULTS, this.cfg.OVERPASS_MAX_RESULTS_PER_CELL * area.keys.length),
        signal,
      });
      this.failures = 0;
      this.retryAt = 0;
      this.lastError = '';
      this.#storeCells(area.keys, pois, 'overpass');
    } catch (err) {
      if (signal.aborted) return;
      this.failures++;
      const waitMs = Math.max(err.retryAfterMs || 0, Math.min(this.cfg.RETRY_BASE_MS * 2 ** (this.failures - 1), this.cfg.RETRY_MAX_MS));
      this.retryAt = Date.now() + waitMs;
      this.lastError = err.message;
      console.warn(`[poi] Overpass failed, again in ${Math.round(waitMs / 1000)} s:`, err.message);
      await landmarks();
    } finally {
      clearTimeout(slow);
      this.inflight = false;
      this.abort = null;
      this.#tick(); // you may have moved meanwhile
    }
  }

  /** The one that answered last goes first. */
  #endpoints() {
    const all = this.cfg.OVERPASS_ENDPOINTS;
    const good = storage.get('overpass:good')?.data;
    return all.includes(good) ? [good, ...all.filter((u) => u !== good)] : all;
  }

  async #fetchWikipediaInto(keys, area = blockOf(keys, this.cfg.CELL_SIZE_DEG)) {
    if (this.wikiInflight || performance.now() < this.wikiRetryAt) return;
    this.wikiInflight = true;
    try {
      const pois = await fetchWikipedia(area.lat, area.lng, area.radiusM, {
        classes: this.classes,
        lang: this.cfg.WIKIPEDIA_LANG,
        userAgent: this.cfg.WIKIPEDIA_API_USER_AGENT,
      });
      // Overpass may have answered meanwhile: never overwrite better data.
      this.#storeCells(keys.filter((k) => this.cells.get(k)?.source !== 'overpass'), pois, 'wikipedia');
    } catch (err) {
      this.wikiRetryAt = performance.now() + WIKIPEDIA_REST_MS;
      console.warn('[poi] Wikipedia failed:', err.message);
      if (this.cells.size || this.complained) return;
      this.complained = true;
      this.emit('failed');
    } finally {
      this.wikiInflight = false;
    }
  }

  /** Put places in the cells they're in, and keep those. */
  #storeCells(keys, pois, source) {
    if (!keys.length) return;
    const wanted = new Set(keys);
    const buckets = new Map(keys.map((k) => [k, []]));
    for (const p of pois) {
      const k = cellAt(p.lat, p.lng, this.cfg.CELL_SIZE_DEG);
      if (wanted.has(k)) buckets.get(k).push(p); // an answer can cover more than these cells
    }
    this.complained = false;
    const savedAt = Date.now();
    for (const [key, list] of buckets) {
      this.cells.set(key, { pois: list, source, savedAt });
      storage.set(this.prefix + key, { pois: list, source });
    }
    storage.enforceLimit('cell:', this.cfg.MAX_CACHED_CELLS);
    this.#publish();
  }

  #publish() {
    if (!this.player) return;
    const { lat, lng } = this.player;
    this.toldAt = { lat, lng };
    const keepM = this.cfg.KEEP_RADIUS_M;
    const out = new Map();
    for (const [key, cell] of this.cells) {
      if (cellDistanceM(key, lat, lng, this.cfg.CELL_SIZE_DEG) > keepM + FORGET_M) {
        this.cells.delete(key);
        continue;
      }
      for (const p of cell.pois) {
        if (haversineM(lat, lng, p.lat, p.lng) <= keepM) out.set(p.id, p);
      }
    }
    this.emit('pois', { pois: [...out.values()] });
  }
}

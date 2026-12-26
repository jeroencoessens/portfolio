// Where places come from when the map's own tiles aren't enough, as {id, lat, lng, name, kind, source} (and from Overpass
// `shed`: a farm building that may belong to a known farm, core/places/places.js):
//
//  • Overpass (OpenStreetMap), the primary source: it knows what the tiles leave out (vegan places, enclosures, farm
//    buildings). No key. The public servers are shared, and can be slow or overloaded: a time limit, then the next one.
//  • Wikipedia's articles about places nearby, meanwhile or instead: fast and reliable, but only what's notable.

import { clamp } from '../../core/base/maths.js';
import { overpassFilters, placeOfElement, placeOfTitle } from '../../core/world/map-classes.js';
import { fetchOk, timeLimit } from '../base/http.js';

// --- Overpass ----------------------------------------------------------------

function overpassQuery(box, classes, serverTimeoutS, maxResults) {
  const bbox = [box.south, box.west, box.north, box.east].map((n) => n.toFixed(6)).join(',');
  // [bbox:…] applies the bounding box to every statement in the union.
  return `[out:json][timeout:${serverTimeoutS}][bbox:${bbox}];(${overpassFilters(classes).join(';')};);out tags center ${maxResults};`;
}

/** A place source failed; retryAfterMs = how long it asked us to stay away. */
class SourceError extends Error {
  constructor(message, retryAfterMs = 0) {
    super(message);
    this.retryAfterMs = retryAfterMs;
  }
}

/** One server's answer to a query, as Overpass elements. The error says what it did instead ("answered HTTP 504"). */
async function askOverpass(url, body, signal) {
  // A form-encoded POST is a CORS "simple request": no preflight round-trip.
  const res = await fetch(url, { method: 'POST', body, signal });
  // 429 = too many requests from this IP, 504 = server busy or timed out, 502/503 = at capacity.
  if (!res.ok) throw new SourceError(`answered HTTP ${res.status}`, (Number(res.headers.get('Retry-After')) || 0) * 1000);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    // A busy or broken server sometimes answers 200 with an HTML error page instead of JSON.
    throw new SourceError(`sent ${/^\s*</.test(text) ? 'a web page' : 'something unreadable'} instead of data`);
  }
  // It may also answer 200 with a "remark" when the query ran out of time or memory.
  if (/error|timed out|out of memory/i.test(json.remark || '')) throw new SourceError(`said: ${json.remark}`);
  return json.elements || [];
}

/**
 * Fetch POIs inside a bounding box from Overpass, trying each endpoint in turn.
 * Throws a SourceError if every endpoint fails.
 */
export async function fetchOverpass(box, { classes, endpoints, serverTimeoutS, clientTimeoutMs, maxResults, signal, onSuccess }) {
  const body = new URLSearchParams({ data: overpassQuery(box, classes, serverTimeoutS, maxResults) });
  const failures = []; // one per endpoint, so the log shows why each one failed
  for (const url of endpoints) {
    try {
      const elements = await askOverpass(url, body, timeLimit(clientTimeoutMs, signal));
      onSuccess(url);
      return placed(elements.map((el) => placeOfElement(el, classes)), 'overpass');
    } catch (err) {
      if (signal.aborted) throw err;
      failures.push({ text: `${new URL(url).host}: ${err.message}`, retryAfterMs: err.retryAfterMs || 0 });
    }
  }
  throw new SourceError(failures.map((f) => f.text).join(' · '), Math.max(...failures.map((f) => f.retryAfterMs)));
}

// --- Wikipedia ---------------------------------------------------------------

const WIKIPEDIA_TIMEOUT_MS = 10000;

/**
 * Geotagged Wikipedia articles around a point (max radius 10 km, max 500 results).
 * `origin=*` enables anonymous CORS. Browsers can't set User-Agent, so Wikimedia
 * asks for an Api-User-Agent header instead.
 */
export async function fetchWikipedia(lat, lng, radiusM, { classes, lang, userAgent }) {
  const params = new URLSearchParams({
    action: 'query',
    list: 'geosearch',
    gscoord: `${lat.toFixed(6)}|${lng.toFixed(6)}`,
    gsradius: String(Math.round(clamp(radiusM, 10, 10000))),
    gslimit: '500',
    format: 'json',
    formatversion: '2',
    origin: '*',
  });
  const url = `https://${lang}.wikipedia.org/w/api.php?${params}`;
  const res = await fetchOk(url, { timeoutMs: WIKIPEDIA_TIMEOUT_MS, headers: { 'Api-User-Agent': userAgent } });
  const json = await res.json();
  if (json.error) throw new SourceError(json.error.info || json.error.code);
  const found = json.query?.geosearch || [];
  return placed(found.map(({ pageid, title, lat, lon: lng }) => ({ id: `wiki:${lang}/${pageid}`, lat, lng, ...placeOfTitle(title, classes) })), 'wikipedia');
}

/** Only what turned out to be a place of ours, with where it was read. */
const placed = (places, source) => places.filter((p) => p?.kind).map((p) => ({ ...p, source }));

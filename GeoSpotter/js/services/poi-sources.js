// POI data sources. Each returns normalised POIs: {id, lat, lng, name, kind, source, tags} (Overpass: and `shed`,
// a shed that may belong to a known farm, core/places.js).
//
//  • Overpass (OpenStreetMap) — primary. Rich, game-friendly tags (zoos, animal
//    shelters, parks, vegan cafés…), no key, CORS-enabled. Public
//    servers are shared and can be slow or overloaded, so we time out, try the next
//    endpoint, and back off.
//  • Wikipedia GeoSearch — fallback / interim. Fast and reliable, but only notable,
//    geotagged articles (fewer, bigger landmarks).

import { fetchOk, timeLimit } from './http.js';

// --- Overpass ----------------------------------------------------------------

// Which OSM features count as POIs. Edit freely; keep each line a cheap tag filter.
// Animal-related tags were checked on taginfo (Nov 2026) to be in common use.
const OVERPASS_FILTERS = [
  // Nature and animals only: businesses, buildings and monuments are left out on purpose.
  // --- bad for animals ---
  'nwr[tourism~"^(zoo|aquarium)$"]',
  'nwr[attraction=animal]', // individual enclosures inside zoos
  'nwr[industrial=slaughterhouse]',
  'nwr[amenity=hunting_stand]',
  'nwr[building~"^(cowshed|sty)$"]',
  'nwr[landuse=aquaculture]',
  // --- good for animals ---
  'nwr[amenity=animal_shelter]',
  'nwr[leisure~"^(nature_reserve|bird_hide)$"]',
  'nwr[boundary=national_park]',
  'nwr["diet:vegan"~"^(only|yes)$"]',
  'nwr[shop=organic]',
  'nwr[shop][organic~"^(only|yes)$"]',
  // --- green space ---
  'nwr[leisure~"^(park|garden)$"][name]',
  'nwr[landuse=allotments][name]',
  'nwr[leisure=dog_park]',
  'nwr[tourism=picnic_site]',
  // --- forests ---
  'nwr[landuse=forest][name]',
  'nwr[natural=wood][name]',
  // --- water ---
  'nwr[natural~"^(spring|waterfall)$"]',
  'nwr[natural=water][water~"^(pond|lake|reflecting_pool|oxbow)$"][name]',
  'nwr[amenity~"^(fountain|drinking_water)$"]',
  // --- wild places ---
  'nwr[natural~"^(peak|cave_entrance|beach|cliff|dune|rock|stone)$"][name]',
  'nwr[natural=tree][name]',
  'nwr[natural=tree][denotation=natural_monument]',
  'nwr[tourism=viewpoint]',
];

/** OSM tags → game kind (or null: not a nature/animal place). First match wins. */
export function classifyOsm(t) {
  // Bad for animals
  if (t.tourism === 'zoo' || t.tourism === 'aquarium' || t.attraction === 'animal') return 'captivity';
  if (
    t.industrial === 'slaughterhouse' ||
    t.amenity === 'hunting_stand' ||
    t.building === 'cowshed' ||
    t.building === 'sty' ||
    t.landuse === 'aquaculture'
  )
    return 'exploitation';
  // Good for animals
  if (t.amenity === 'animal_shelter' || t.leisure === 'nature_reserve' || t.boundary === 'national_park' || t.leisure === 'bird_hide')
    return 'sanctuary';
  if (t['diet:vegan'] === 'only' || t['diet:vegan'] === 'yes' || t.shop === 'organic' || (t.shop && /^(only|yes)$/.test(t.organic || '')))
    return 'vegan';
  // Nature
  if (t.landuse === 'forest' || t.natural === 'wood') return 'forest';
  if (t.leisure === 'park' || t.leisure === 'garden' || t.landuse === 'allotments' || t.leisure === 'dog_park' || t.tourism === 'picnic_site')
    return 'green';
  if (t.natural === 'spring' || t.natural === 'waterfall' || t.natural === 'water') return 'water';
  if (t.amenity === 'fountain' || t.amenity === 'drinking_water') return 'fountain';
  if (/^(peak|cave_entrance|beach|cliff|dune|rock|stone|tree)$/.test(t.natural || '') || t.tourism === 'viewpoint') return 'wild';
  return null;
}

export const pretty = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ') : 'Place');

// Friendlier names for unnamed features.
const NICE_NAMES = {
  sty: 'Pig shed',
  cowshed: 'Cow shed',
  aquaculture: 'Fish farm',
  slaughterhouse: 'Slaughterhouse',
  hunting_stand: 'Hunting stand',
  animal: 'Animal enclosure',
  animal_shelter: 'Animal shelter',
  bird_hide: 'Bird hide',
  national_park: 'National park',
  forest: 'Forest',
  wood: 'Woods',
  drinking_water: 'Drinking water',
  dog_park: 'Dog park',
  fountain: 'Fountain',
  spring: 'Spring',
  waterfall: 'Waterfall',
  viewpoint: 'Viewpoint',
  picnic_site: 'Picnic spot',
  cave_entrance: 'Cave',
  organic: 'Organic shop',
};

/**
 * What the game calls a place: its own name, else what it is. Where animals are used or killed it's always what it is,
 * never a company's name (owner: no real businesses).
 */
export const placeName = (kind, name, what) => (kind !== 'exploitation' && name) || what;

function whatItIs(t) {
  if (t.attraction === 'animal') return t.animal ? `${pretty(t.animal)} enclosure` : NICE_NAMES.animal;
  if (t.landuse === 'aquaculture') return NICE_NAMES.aquaculture; // its pond is often natural=water too
  const v = t.tourism || t.amenity || t.shop || t.industrial || t.leisure || t.boundary || t.natural || t.landuse || t.building;
  return NICE_NAMES[v] || pretty(v);
}

/** Wikipedia only gives a title, so guess the kind from it (used when Overpass is down). */
function classifyWikiTitle(title) {
  if (/\b(zoo|zoological|tierpark|dierentuin|dierenpark|aquarium|dolphinarium|safari park|bioparc|ménagerie|menagerie)\b/i.test(title))
    return 'captivity';
  if (/\b(national park|nature reserve|wildlife (refuge|sanctuary|reserve)|animal sanctuary|bird sanctuary)\b/i.test(title))
    return 'sanctuary';
  if (/\b(forest|woods?|bos|wald|forêt)\b/i.test(title)) return 'forest';
  if (/\b(park|gardens?|heath|common|arboretum|botanic)\b/i.test(title)) return 'green';
  if (/\b(lake|pond|lagoon|waterfall|spring|river|brook|meer|vijver|lac|étang)\b/i.test(title)) return 'water';
  if (/\b(mountain|hill|peak|cave|beach|dunes?|cliffs?|gorge|valley)\b/i.test(title)) return 'wild';
  return null; // not a nature or animal place: skipped
}

function overpassQuery(b, serverTimeoutS, maxResults) {
  const bbox = [b.south, b.west, b.north, b.east].map((n) => n.toFixed(6)).join(',');
  // [bbox:…] applies the bounding box to every statement in the union.
  return `[out:json][timeout:${serverTimeoutS}][bbox:${bbox}];(${OVERPASS_FILTERS.join(';')};);out tags center ${maxResults};`;
}

function overpassElementToPoi(el) {
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const tags = el.tags || {};
  const kind = classifyOsm(tags);
  return {
    id: `osm:${el.type}/${el.id}`,
    lat,
    lng,
    name: placeName(kind, tags.name, whatItIs(tags)),
    kind,
    shed: kind === 'exploitation' && /^(cowshed|sty)$/.test(tags.building || ''),
    source: 'overpass',
    tags,
  };
}

/** A place source failed; retryAfterMs = how long it asked us to stay away. */
class SourceError extends Error {
  constructor(message, retryAfterMs = 0) {
    super(message);
    this.retryAfterMs = retryAfterMs;
  }
}

/** Read a response body while reporting how many bytes have arrived. */
async function readText(res, onBytes) {
  if (!res.body?.getReader) return res.text();
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    text += decoder.decode(value, { stream: true });
    onBytes(bytes);
  }
  return text + decoder.decode();
}

/** One server's answer to a query, as Overpass elements. The error says what it did instead ("answered HTTP 504"). */
async function askOverpass(url, body, { signal, onProgress }) {
  onProgress({ phase: 'waiting', bytes: 0 });
  // A form-encoded POST is a CORS "simple request": no preflight round-trip.
  const res = await fetch(url, { method: 'POST', body, signal });
  // 429 = too many requests from this IP, 504 = server busy or timed out, 502/503 = at capacity.
  if (!res.ok) throw new SourceError(`answered HTTP ${res.status}`, (Number(res.headers.get('Retry-After')) || 0) * 1000);
  const text = await readText(res, (bytes) => onProgress({ phase: 'downloading', bytes }));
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
 *
 * Overpass can't report how far along a query is, so onProgress gets phases:
 *   {host, attempt, attempts, phase: 'waiting' | 'downloading', bytes}
 */
export async function fetchOverpass(bbox, { endpoints, serverTimeoutS, clientTimeoutMs, maxResults, signal, onProgress, onSuccess }) {
  const body = new URLSearchParams({ data: overpassQuery(bbox, serverTimeoutS, maxResults) });
  const failures = []; // one per endpoint, so the log shows why each one failed
  for (const [i, url] of endpoints.entries()) {
    const asked = { host: new URL(url).host, attempt: i + 1, attempts: endpoints.length };
    try {
      const elements = await askOverpass(url, body, { signal: timeLimit(clientTimeoutMs, signal), onProgress: (p) => onProgress?.({ ...asked, ...p }) });
      onSuccess?.(url);
      return elements.map(overpassElementToPoi).filter((p) => p?.kind);
    } catch (err) {
      if (signal?.aborted) throw err;
      failures.push({ text: `${asked.host}: ${err.message}`, retryAfterMs: err.retryAfterMs || 0 });
    }
  }
  throw new SourceError(failures.map((f) => f.text).join(' · ') || 'no Overpass endpoints configured', Math.max(0, ...failures.map((f) => f.retryAfterMs)));
}

// --- Wikipedia ---------------------------------------------------------------

/**
 * Geotagged Wikipedia articles around a point (max radius 10 km, max 500 results).
 * `origin=*` enables anonymous CORS. Browsers can't set User-Agent, so Wikimedia
 * asks for an Api-User-Agent header instead.
 */
export async function fetchWikipedia(lat, lng, radiusM, { lang = 'en', userAgent, timeoutMs = 10000, signal } = {}) {
  const params = new URLSearchParams({
    action: 'query',
    list: 'geosearch',
    gscoord: `${lat.toFixed(6)}|${lng.toFixed(6)}`,
    gsradius: String(Math.round(Math.min(10000, Math.max(10, radiusM)))),
    gslimit: '500',
    format: 'json',
    formatversion: '2',
    origin: '*',
  });
  const url = `https://${lang}.wikipedia.org/w/api.php?${params}`;
  const res = await fetchOk(url, { timeoutMs, signal, headers: userAgent ? { 'Api-User-Agent': userAgent } : {} });
  const json = await res.json();
  if (json.error) throw new SourceError(json.error.info || json.error.code);
  return (json.query?.geosearch || []).map((g) => ({
    id: `wiki:${lang}/${g.pageid}`,
    lat: g.lat,
    lng: g.lon,
    name: g.title,
    kind: classifyWikiTitle(g.title),
    source: 'wikipedia',
    tags: { wikipedia: `${lang}:${g.title}` },
  })).filter((p) => p.kind); // only nature and animal places
}

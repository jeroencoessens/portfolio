// POI data sources. Each returns normalised POIs: {id, lat, lng, name, kind, source, tags}.
//
//  • Overpass (OpenStreetMap) — primary. Rich, game-friendly tags (zoos, butchers,
//    animal shelters, parks, vegan cafés, artwork…), no key, CORS-enabled. Public
//    servers are shared and can be slow or overloaded, so we time out, try the next
//    endpoint, and back off.
//  • Wikipedia GeoSearch — fallback / interim. Fast and reliable, but only notable,
//    geotagged articles (fewer, bigger landmarks).

// --- Overpass ----------------------------------------------------------------

// Which OSM features count as POIs. Edit freely; keep each line a cheap tag filter.
// Animal-related tags were checked on taginfo (Nov 2026) to be in common use.
const OVERPASS_FILTERS = [
  // Nature and animals only: businesses, buildings and monuments are left out on purpose.
  // --- bad for animals ---
  'nwr[tourism~"^(zoo|aquarium)$"]',
  'nwr[attraction=animal]', // individual enclosures inside zoos
  'nwr[shop=butcher]',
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
    t.shop === 'butcher' ||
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

const pretty = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ') : 'Place');

// Friendlier names for unnamed features.
const NICE_NAMES = {
  sty: 'Pig shed',
  cowshed: 'Cow shed',
  aquaculture: 'Fish farm',
  slaughterhouse: 'Slaughterhouse',
  butcher: 'Butcher',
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

function fallbackName(t) {
  if (t.attraction === 'animal') return t.animal ? `${pretty(t.animal)} enclosure` : NICE_NAMES.animal;
  const v =
    t.tourism || t.historic || t.amenity || t.shop || t.industrial || t.leisure || t.boundary ||
    t.man_made || t.natural || t.landuse || t.building;
  if (t.tourism === 'artwork' && t.artwork_type) return pretty(t.artwork_type);
  return NICE_NAMES[v] || pretty(v);
}

/** Wikipedia only gives a title, so guess the kind from it (used when Overpass is down). */
export function classifyWikiTitle(title) {
  if (/\b(zoo|zoological|tierpark|dierentuin|dierenpark|aquarium|dolphinarium|safari park|bioparc|ménagerie|menagerie)\b/i.test(title))
    return 'captivity';
  if (/\b(slaughterhouse|abattoir|stockyards?|fur farm)\b/i.test(title)) return 'exploitation';
  if (/\b(national park|nature reserve|wildlife (refuge|sanctuary|reserve)|animal sanctuary|bird sanctuary)\b/i.test(title))
    return 'sanctuary';
  if (/\b(forest|woods?|bos|wald|forêt)\b/i.test(title)) return 'forest';
  if (/\b(park|gardens?|heath|common|arboretum|botanic)\b/i.test(title)) return 'green';
  if (/\b(lake|pond|lagoon|waterfall|spring|river|brook|meer|vijver|lac|étang)\b/i.test(title)) return 'water';
  if (/\b(mountain|hill|peak|cave|beach|dunes?|cliffs?|gorge|valley)\b/i.test(title)) return 'wild';
  return null; // not a nature or animal place: skipped
}

export function buildOverpassQuery(b, serverTimeoutS, maxResults) {
  const bbox = [b.south, b.west, b.north, b.east].map((n) => n.toFixed(6)).join(',');
  // [bbox:…] applies the bounding box to every statement in the union.
  return `[out:json][timeout:${serverTimeoutS}][bbox:${bbox}];(${OVERPASS_FILTERS.join(';')};);out tags center ${maxResults};`;
}

function overpassElementToPoi(el) {
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const tags = el.tags || {};
  return {
    id: `osm:${el.type}/${el.id}`,
    lat,
    lng,
    name: tags.name || fallbackName(tags),
    kind: classifyOsm(tags),
    source: 'overpass',
    tags,
  };
}

export class SourceError extends Error {
  constructor(message, { status = 0, retryAfterMs = 0 } = {}) {
    super(message);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

async function fetchWithTimeout(url, options, timeoutMs, outerSignal) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new DOMException('Timed out', 'TimeoutError')), timeoutMs);
  const onOuterAbort = () => ctrl.abort(outerSignal.reason);
  outerSignal?.addEventListener('abort', onOuterAbort, { once: true });
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
    outerSignal?.removeEventListener('abort', onOuterAbort);
  }
}

/** Read a response body while reporting how many bytes have arrived. */
async function readTextWithProgress(res, onBytes) {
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

/**
 * Fetch POIs inside a bounding box from Overpass, trying each endpoint in turn.
 * Throws SourceError if every endpoint fails.
 *
 * Overpass can't report how far along a query is, so progress is reported in phases:
 *   {phase:'waiting', host, attempt, attempts}   request sent; server is queueing/running it
 *   {phase:'downloading', host, bytes}           the answer is streaming in
 */
export async function fetchOverpass(bbox, { endpoints, serverTimeoutS, clientTimeoutMs, maxResults, signal, onProgress, onSuccess }) {
  const body = new URLSearchParams({ data: buildOverpassQuery(bbox, serverTimeoutS, maxResults) });
  const failures = []; // one line per endpoint, so the log shows why each one failed
  const fail = (err) => {
    failures.push(err.message);
    const all = new SourceError(failures.join(' · '), { status: err.status, retryAfterMs: err.retryAfterMs });
    return all;
  };
  let lastError = new SourceError('No Overpass endpoints configured');

  for (const [i, url] of endpoints.entries()) {
    const host = new URL(url).host;
    // One timeout covers waiting AND downloading, unlike fetchWithTimeout().
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(new DOMException('Timed out', 'TimeoutError')), clientTimeoutMs);
    const onOuterAbort = () => ctrl.abort(signal.reason);
    signal?.addEventListener('abort', onOuterAbort, { once: true });
    try {
      onProgress?.({ phase: 'waiting', host, attempt: i + 1, attempts: endpoints.length });
      // A form-encoded POST is a CORS "simple request": no preflight round-trip.
      const res = await fetch(url, { method: 'POST', body, signal: ctrl.signal });
      if (!res.ok) {
        // 429 = too many requests from this IP, 504 = server busy/timeout, 502/503 = at capacity.
        const retryAfterMs = (Number(res.headers.get('Retry-After')) || 0) * 1000;
        lastError = fail(new SourceError(`${host} answered HTTP ${res.status}`, { status: res.status, retryAfterMs }));
        continue;
      }
      onProgress?.({ phase: 'downloading', host, bytes: 0, attempt: i + 1, attempts: endpoints.length });
      const text = await readTextWithProgress(res, (bytes) =>
        onProgress?.({ phase: 'downloading', host, bytes, attempt: i + 1, attempts: endpoints.length })
      );
      // A busy or broken server sometimes answers 200 with an HTML error page instead of JSON.
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        const page = /^\s*</.test(text) ? 'a web page' : 'something unreadable';
        lastError = fail(new SourceError(`${host} sent ${page} instead of data`));
        continue;
      }
      // Overpass may answer 200 with a "remark" when the query ran out of time/memory.
      if (json.remark && /error|timed out|out of memory/i.test(json.remark)) {
        lastError = fail(new SourceError(`${host}: ${json.remark}`));
        continue;
      }
      onSuccess?.(url);
      return (json.elements || []).map(overpassElementToPoi).filter((p) => p && p.kind);
    } catch (err) {
      if (signal?.aborted) throw err;
      const timedOut = err.name === 'TimeoutError' || ctrl.signal.reason?.name === 'TimeoutError';
      lastError = fail(new SourceError(`${host}: ${timedOut ? 'timed out' : err.message}`));
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onOuterAbort);
    }
  }
  throw lastError;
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
  const res = await fetchWithTimeout(url, { headers: userAgent ? { 'Api-User-Agent': userAgent } : {} }, timeoutMs, signal);
  if (!res.ok) {
    const retryAfterMs = (Number(res.headers.get('Retry-After')) || 0) * 1000;
    throw new SourceError(`Wikipedia answered HTTP ${res.status}`, { status: res.status, retryAfterMs });
  }
  const json = await res.json();
  if (json.error) throw new SourceError(`Wikipedia: ${json.error.info || json.error.code}`);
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

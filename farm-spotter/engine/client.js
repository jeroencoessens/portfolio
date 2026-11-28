// The static copy's stand-in for the game's shared/api.js: same exports, no server.
//
//   api(path, body)   goes to worker.js, where the game's own Python routes answer it
//   tileUrl …         satellite tiles straight from the tile server (the real server proxies them)
//   patchUrl          the model's view, a file in data/farm-spotter/patches/
//
// shared/api.js re-exports this file. Hand-written; tools/build_farm_spotter.py never touches it.

const SITE = new URL("../", import.meta.url); // farm-spotter/
const PATCHES = new URL("../data/farm-spotter/patches/", SITE);
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const ZMAX = 18; // server/missions.py
const MARGIN = 0.3;

const worker = new Worker(new URL("./worker.js", import.meta.url));
const waiting = new Map();
let seq = 0;
worker.onmessage = ({ data }) => {
  const p = waiting.get(data.id);
  waiting.delete(data.id);
  if (data.ok) p.resolve(data);
  else p.reject(new Error(data.error));
};
worker.onerror = (e) => {
  for (const p of waiting.values()) p.reject(new Error(e.message || "the game engine failed to start"));
  waiting.clear();
};
const call = (msg) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    waiting.set(id, { resolve, reject });
    worker.postMessage({ id, ...msg });
  });

// ?reset=1 on any page starts over: a new player, empty boards (the server's "delete games.sqlite").
const reset = new URLSearchParams(location.search).has("reset");
if (reset) {
  try {
    for (const store of [localStorage, sessionStorage]) {
      for (const k of Object.keys(store)) if (k.startsWith("farmspotter.")) store.removeItem(k);
    }
  } catch {
    /* storage blocked */
  }
}
let GEO = { cards: {}, areas: {}, tile_url: "" };
const ready = call({ type: "init", reset }).then(({ data }) => {
  GEO = data;
});
loadingNotice(ready);

export async function api(path, body) {
  await ready;
  const res = await call(
    body === undefined
      ? { type: "api", method: "GET", path }
      : { type: "api", method: "POST", path, body: JSON.stringify(body) },
  );
  if (res.status >= 400) {
    const err = new Error(res.data?.error || `error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.data;
}

// --- imagery ------------------------------------------------------------------------------------

function merc(lat, lng, z) {
  const n = 2 ** z;
  const r = (Math.max(Math.min(lat, 85.05112878), -85.05112878) * Math.PI) / 180;
  return [((lng + 180) / 360) * n, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n];
}

const tile = (z, x, y) => GEO.tile_url.replace("{z}", z).replace("{x}", x).replace("{y}", y);

/** Imagery around a card: the tile dx, dy away from the one holding the site. */
export function tileUrl(cid, z, dx, dy) {
  const at = GEO.cards[cid];
  if (!at) return BLANK;
  const [x, y] = merc(at[0], at[1], z).map(Math.floor);
  const n = 2 ** z;
  const ty = y + dy;
  return ty < 0 || ty >= n ? BLANK : tile(z, (((x + dx) % n) + n) % n, ty);
}

/** Imagery for a Mission Map, by the tile's place in the area's frame (server/missions.py, Area.tile). */
export function missionTileUrl(mission, z, x, y) {
  if (z === "{z}") {
    patchLeaflet();
    return `farmspotter-mission:${mission}`;
  }
  const a = GEO.areas[mission];
  if (!a || z < a.zmin || z > ZMAX) return BLANK;
  const k = 2 ** (ZMAX - z) * 256;
  const [[x0, y0], [x1, y1]] = a.bounds;
  const mx = (x1 - x0) * MARGIN;
  const my = (y1 - y0) * MARGIN;
  if (!(Math.floor((x0 - mx) / k) <= x && x <= Math.floor((x1 + mx) / k) && Math.floor((y0 - my) / k) <= y && y <= Math.floor((y1 + my) / k))) {
    return BLANK;
  }
  const m = 2 ** (z - a.zmin);
  return tile(z, a.tile0[0] * m + x, a.tile0[1] * m + y);
}

/** The Mission Map hands Leaflet a {z}/{x}/{y} template; frame tiles need the area's offset added. */
function patchLeaflet() {
  const L = globalThis.L;
  if (!L?.TileLayer || L.TileLayer.prototype.__farmspotter) return;
  const original = L.TileLayer.prototype.getTileUrl;
  L.TileLayer.prototype.getTileUrl = function (coords) {
    if (typeof this._url === "string" && this._url.startsWith("farmspotter-mission:")) {
      return missionTileUrl(this._url.slice("farmspotter-mission:".length), this._getZoomForUrl(), coords.x, coords.y);
    }
    return original.call(this, coords);
  };
  L.TileLayer.prototype.__farmspotter = true;
}

/** The model's own 10 m Sentinel-2 patch of a card. */
export const patchUrl = (cid) => new URL(`${cid}.jpg`, PATCHES).href;

let configPromise;
export const getConfig = () => (configPromise ??= api("/api/config"));

let guidePromise;
export const getGuide = () => (guidePromise ??= api("/api/guide"));

// --- start-up notice ----------------------------------------------------------------------------

function loadingNotice(promise) {
  let el = null;
  const show = (text, error = false) => {
    if (!document.body) return;
    el ??= document.body.appendChild(document.createElement("div"));
    el.setAttribute("role", "status");
    Object.assign(el.style, {
      position: "fixed", left: "50%", bottom: "24px", transform: "translateX(-50%)", zIndex: 99999,
      maxWidth: "min(420px, calc(100vw - 32px))", padding: "12px 16px", borderRadius: "14px",
      font: "600 14px/1.4 Nunito, system-ui, sans-serif", textAlign: "center",
      background: error ? "#7a1f2b" : "#16122f", color: "#fff", boxShadow: "0 8px 30px rgba(0,0,0,.35)",
    });
    el.textContent = text;
  };
  const timer = setTimeout(
    () => show("Starting the game engine… The first visit downloads about 10 MB; later visits are quicker."),
    500,
  );
  promise.then(
    () => {
      clearTimeout(timer);
      el?.remove();
    },
    (err) => {
      clearTimeout(timer);
      show(`The game engine could not start: ${err.message}`, true);
    },
  );
}

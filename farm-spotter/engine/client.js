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

// The build's version (shared/api.js imports this file as client.js?v=…): every file the engine loads
// carries it, so a browser never mixes two builds. See stamp_version in tools/build_farm_spotter.py.
const VERSION = new URL(import.meta.url).searchParams.get("v") || "dev";
const worker = new Worker(new URL(`./worker.js?v=${VERSION}`, import.meta.url));
const waiting = new Map();
let seq = 0;
worker.onmessage = ({ data }) => {
  if (data.type === "progress") return loader.step(data.text);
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
export const patchUrl = (cid) => new URL(`${cid}.jpg?v=${VERSION}`, PATCHES).href;

let configPromise;
export const getConfig = () => (configPromise ??= api("/api/config"));

let guidePromise;
export const getGuide = () => (guidePromise ??= api("/api/guide"));

// --- loading screen ----------------------------------------------------------------------------
// Until the engine is up, a screen over the page says what is happening. It appears after a short
// delay (a quick start never flashes it), names each step the worker reports, and fades out once
// the games can answer. The look follows the game's own theme (shared/theme.css), light or dark.

const loader = (() => {
  const DELAY_MS = 150;
  const STYLE = `
.fs-loader { position: fixed; inset: 0; z-index: 99999; display: grid; place-items: center; padding: 16px;
  background: color-mix(in srgb, var(--bg, #16122f) 88%, transparent); backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px); opacity: 0; transition: opacity .25s ease; }
.fs-loader.on { opacity: 1; }
.fs-loader-card { width: min(360px, 100%); padding: 28px 24px 24px; border-radius: var(--radius, 22px);
  background: var(--surface, #231d4d); color: var(--ink, #fbfaff); box-shadow: var(--shadow, 0 18px 44px rgba(5,2,28,.5));
  border: 1px solid var(--line, rgba(255,255,255,.1)); text-align: center; font-family: var(--font-body, system-ui, sans-serif); }
.fs-loader-ring { width: 54px; height: 54px; margin: 0 auto 18px; border-radius: 50%;
  border: 5px solid var(--line, rgba(255,255,255,.12)); border-top-color: var(--accent, #ffcf3f);
  animation: fs-spin .9s linear infinite; }
.fs-loader h2 { margin: 0 0 6px; font: 600 1.25rem/1.2 var(--font-display, system-ui, sans-serif); }
.fs-loader-step { margin: 0; min-height: 1.4em; font-weight: 700; color: var(--accent, #ffcf3f); }
.fs-loader-note { margin: 12px 0 0; font-size: .85rem; line-height: 1.4; opacity: .72; }
.fs-loader.error .fs-loader-ring { animation: none; border-color: var(--bad, #ff6680); }
.fs-loader.error .fs-loader-step { color: var(--bad, #ff6680); }
.fs-loader button { margin-top: 16px; padding: 10px 20px; border: 0; border-radius: 999px; cursor: pointer;
  background: var(--accent, #ffcf3f); color: var(--accent-ink, #2a1d00); font: 700 .95rem var(--font-body, system-ui, sans-serif); }
@keyframes fs-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .fs-loader-ring { animation-duration: 2.4s; } .fs-loader { transition: none; } }`;

  let el = null;
  let stepEl = null;
  let last = "Starting up";
  let done = false;

  // Visitors who loaded the engine before (Pyodide in the browser cache) get the short note.
  let seen = false;
  try {
    seen = localStorage.getItem("farmspotter.engine-seen") === "1";
  } catch {
    /* storage blocked */
  }

  function build() {
    if (el || done || !document.body) return;
    const style = document.createElement("style");
    style.textContent = STYLE;
    document.head.append(style);
    el = document.createElement("div");
    el.className = "fs-loader";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.innerHTML = `<div class="fs-loader-card"><div class="fs-loader-ring" aria-hidden="true"></div>
      <h2>Getting the games ready</h2><p class="fs-loader-step"></p><p class="fs-loader-note"></p></div>`;
    stepEl = el.querySelector(".fs-loader-step");
    stepEl.textContent = `${last}…`;
    el.querySelector(".fs-loader-note").textContent = seen
      ? "Just a moment."
      : "The first visit downloads the game engine (about 10 MB). After that, games start in a second or two.";
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add("on"));
  }

  return {
    step(text) {
      last = text;
      if (stepEl && !done) stepEl.textContent = `${text}…`;
    },
    watch(promise) {
      const timer = setTimeout(build, DELAY_MS);
      promise.then(
        () => {
          done = true;
          clearTimeout(timer);
          try {
            localStorage.setItem("farmspotter.engine-seen", "1");
          } catch {
            /* storage blocked */
          }
          if (!el) return;
          el.classList.remove("on");
          setTimeout(() => el.remove(), 300);
        },
        (err) => {
          clearTimeout(timer);
          build();
          done = true;
          el.classList.add("error", "on");
          el.querySelector("h2").textContent = "The games could not start";
          stepEl.textContent = err.message;
          el.querySelector(".fs-loader-note").textContent =
            "Try reloading the page. If the site was just updated, give it a minute.";
          const again = document.createElement("button");
          again.textContent = "Reload";
          again.onclick = () => location.reload();
          el.querySelector(".fs-loader-card").append(again);
        },
      );
    },
  };
})();

loader.watch(ready); // after the definition above: a const is not usable before it

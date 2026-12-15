// Mission Map: clear an area of satellite imagery cluster by cluster, and find the farms our model missed.
//
// Two editions: this month's area, the same for everyone, or an area the player picks from the
// researchers' list (?edition=explore). The map opens on the area's clusters of sites, numbered rings;
// one pulses: "Start here". A round clears one cluster. The map flies to it and shows its sites one by
// one (farm, not a farm, not sure: the same answers and feedback as Farm or Not?), then asks "Anything
// we missed here?": the player looks around the cluster's box and pins farms with no dot, or says it
// looks clear. Some clusters hide a farm from our records from the player's map, to find in that sweep;
// missed, it is shown after. A cleared cluster turns green and opens the clusters next to it.
//
// Where the player looked closely (zoom 16 or closer, for a moment) goes back to the server too: the
// team learns where players searched and found nothing.
//
// The map lives in the area's own frame (server/missions.py): Leaflet's "simple" coordinates are
// frame pixels at zoom 18, and tiles come by their place in that frame. The browser never holds a
// real position. Rules and scoring: server/games/mission.py. The game shell: ../../shared/.

import { FeedbackSheet, answerLabel, answerMark, describe, isShort, kindForKey, kindGrid, openWhy } from "../../shared/answers.js";
import { api, getConfig, missionTileUrl } from "../../shared/api.js";
import { openGuide } from "../../shared/guide.js";
import { icon } from "../../shared/icons.js";
import {
  animalsBlock, buzz, confirmLeave, devBar, endFooter, endHero, fill, meChip, peekAt, screen, startDev, startNotices,
  stat, wireShell,
} from "../../shared/game.js";
import { applyHost, ensurePlayer, notifyHost, player } from "../../shared/player.js";
import { tileThumb } from "../../shared/satview.js";
import { $, bump, confetti, countUp, h, isDialogOpen, modal, toast } from "../../shared/ui.js";

const GAME = "mission";
const SITE_ZOOM = 17; // a site opens at this zoom (or closer)
const PIN_ZOOM = 16; // a farm can be pinned from this zoom on; a tap further out zooms in
const NEAR_SITE_M = 60; // as on the server: a pin this close to a site is that site
const MY_PIN_M = 150; // … and this close to one of the player's own pins is that pin
const RETICLE_M = 300; // the "this site" box, as on the swipe cards
const MARGIN = 0.3; // the map shows (and the server serves) this much around the area, as a share of its size
const LOOK_MS = 1200; // a view held this long at zoom 16+ counts as "looked at closely"
const FARM_OF = { poultry: "a poultry farm", pigs: "a pig farm", cattle: "a cattle farm", fish: "a fish or shrimp farm", other: "a farm" };
const CANT_TELL = { fish: "fish or shrimp farms", other: "farms with other animals" }; // the model knows poultry, pigs, cattle

const S = {
  config: null,
  me: null,
  edition: new URLSearchParams(location.search).get("edition") === "explore" ? "explore" : "month",
  state: null, // the start screen's state for the current edition
  region: null, // the explore list's region filter
  mine: new Set(), // look tiles this player reported in this round
  lookTimer: null,
  round: null,
  map: null,
  frame: null, // {zmin, zmax, bounds, mpp, K}
  sites: new Map(), // cid → {site, marker}
  pins: new Map(), // pin id → {pin, marker}
  rings: new Map(), // cluster number → {cluster, marker}
  ringLayer: null,
  dotLayer: null,
  cluster: null, // the cluster this round clears
  box: null, // … its box on the map
  reticle: null,
  sel: null, // the open site's entry
  draft: null, // a spot about to be pinned: {at, marker}
  // overview: the clusters · fly: on the way to a cluster · site: a site's question · kinds: the kind
  // sheet · wait: on its way to the server · feedback · sweep: looking for missed farms · draft: about to
  // pin · spot: a pin's or found farm's sheet · reveal: the hidden farm the player missed · cleared · done
  phase: "idle",
  base: "overview", // where closing a pin's sheet goes back to: overview or sweep
  kindFor: null, // "site" | "pin"
  after: null, // what closing the feedback leads to
  pinned: 0, // pins (and the hidden farm) this round
  swept: null, // the sweep's answer: {hidden, opened, progress}
  points: 0,
  shownAt: 0,
  level: 1,
  history: [], // developer undo: [{cid, before} | {pin_id}]
  dev: null,
  peek: false,
  fbMode: null,
};

const sheet = new FeedbackSheet($("#fb"), { onClose: afterFeedback });
const dev = devBar({
  onUndo: () => undo(),
  onPeek: () => togglePeek(),
  onFeedback: () => {
    S.fbMode = isShort(S.level, S.fbMode) ? "full" : "short";
    paintDevBar();
  },
});

// ------------------------------------------------------------------------------------------------
// The mission's frame: frame pixels at zoom 18 <-> Leaflet's simple coordinates

const toLL = ([x, y]) => L.latLng(-y / S.frame.K, x / S.frame.K);
const toAt = (ll) => [ll.lng * S.frame.K, -ll.lat * S.frame.K];
const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * S.frame.mpp;
const mpp = (z) => S.frame.mpp * 2 ** (S.frame.zmax - z);
const boxLL = (c) => L.latLngBounds(toLL(c.box[0]), toLL(c.box[1]));
const inBox = ([[x0, y0], [x1, y1]], [x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const inside = (at) => inBox(S.frame.bounds, at);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** A small still of any spot on the map, from the mission's own tiles (already cached by the map). */
function spotThumb(at, z = SITE_ZOOM, size = 60) {
  const k = 2 ** (S.frame.zmax - z);
  const px = at[0] / k, py = at[1] / k;
  const tx = Math.floor(px / 256), ty = Math.floor(py / 256);
  return tileThumb((dx, dy) => missionTileUrl(S.round.area.id, z, tx + dx, ty + dy), px - tx * 256, py - ty * 256, size);
}

const zoomNow = () => Math.max(15, Math.min(18, Math.round(S.map.getZoom())));

// ------------------------------------------------------------------------------------------------
// Start screen: the mission, why, how much of it the crew cleared, Start (explore: the list of areas)

async function boot() {
  applyHost();
  wireShell();
  S.config = await getConfig();
  const { player: me, confirmations } = await ensurePlayer();
  S.level = me.level.level;
  S.dev = await startDev(me);
  if (S.dev) $("#dev-slot").replaceChildren(dev.el);
  await renderStart(me, confirmations);
}

const params = new URLSearchParams(location.search);
const REGION_ALL = "All regions";

/** ?area=<id> on the monthly edition previews another month, for developers. */
function previewArea() {
  return S.dev && S.edition === "month" ? params.get("area") : null;
}

async function renderStart(me, confirmations) {
  S.me = me;
  meChip($("#me"), me, (out) => renderStart(out.player, out.confirmations));
  $("#notices").replaceChildren(...startNotices(me, confirmations, S.dev));
  await loadEdition();
  screen("start");
}

async function loadEdition() {
  const q = new URLSearchParams({ player: S.me.id, edition: S.edition });
  if (previewArea()) q.set("area", previewArea()), q.set("dev", S.dev);
  const st = (S.state = await api(`/api/games/${GAME}/state?${q}`));
  const month = S.edition === "month";
  $("#month-panel").hidden = !month;
  $("#explore-panel").hidden = month;
  const btn = $("#btn-start");
  btn.hidden = !month;
  btn.disabled = !st.area || st.yours.cleared >= st.progress.clusters;
  $("#other-edition").textContent = month ? "Or pick an area to explore" : "Or play this month's mission";
  if (month) fill($("#month-panel"), monthCard(st));
  else renderExplore();
  const deep = !month && params.get("area");
  if (deep && st.areas.some((a) => a.area.id === deep)) startRound(deep);
}

async function pickEdition(edition) {
  S.edition = edition;
  if (edition === "explore") params.set("edition", "explore");
  else params.delete("edition");
  params.delete("area");
  history.replaceState(null, "", `${location.pathname}${params.toString() ? `?${params}` : ""}`);
  await loadEdition();
}

async function backToStart() {
  const out = await ensurePlayer();
  renderStart(out.player, out.confirmations);
}

const dayMonth = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const percent = (k) => `${Math.round(k * 100)}%`;
const share = (p) => (p.clusters ? p.cleared / p.clusters : 0);
const crewLine = (p) => `${percent(share(p))} cleared by your crew`;
const list = (ns) => (ns.length > 1 ? `${ns.slice(0, -1).join(", ")} and ${ns[ns.length - 1]}` : String(ns[0]));

function crewBar(p) {
  return h("div", { class: "mission-bar", role: "progressbar", "aria-valuenow": p.cleared, "aria-valuemax": p.clusters,
    "aria-label": "Clusters your crew cleared" }, h("i", { style: { width: `${Math.max(2, share(p) * 100)}%` } }));
}

function monthCard(st) {
  if (!st.area) {
    return h("section", { class: "mission" },
      h("small", { class: "mission-kicker" }, "No mission right now"),
      h("p", { class: "mission-why" }, st.next ? `The next one, ${st.next.name} (${st.next.area}), starts on ${dayMonth(st.next.start)}.` : "The team is picking the next area."));
  }
  const m = st.area;
  const p = st.progress;
  return h("section", { class: "mission" },
    h("small", { class: "mission-kicker" }, `This month's mission · ${m.days_left <= 1 ? "last day" : `${m.days_left} days left`}`),
    h("h2", { class: "mission-name" }, `${m.flag} ${m.name}`),
    h("p", { class: "mission-area" }, m.area),
    h("p", { class: "mission-why" }, m.why[0]),
    crewBar(p),
    h("p", { class: "mission-stats" }, `${m.name}: ${crewLine(p)}`),
    st.yours.cleared >= p.clusters ? h("p", { class: "mission-you" }, "You cleared every cluster here. Thank you!") : null);
}

// The explore edition: areas the researchers' rule picked, to choose from

function renderExplore() {
  const areas = S.state.areas;
  const regions = [REGION_ALL, ...new Set(areas.map((a) => a.area.region))];
  S.region = regions.includes(S.region) ? S.region : REGION_ALL;
  const shown = areas
    .filter((a) => S.region === REGION_ALL || a.area.region === S.region)
    // Least cleared first: the areas nobody has searched yet are the ones the team needs.
    .sort((a, b) => share(a.progress) - share(b.progress) || a.progress.looked - b.progress.looked);
  fill($("#explore-panel"),
    h("div", { class: "tabs", role: "tablist" }, regions.map((r) =>
      h("button", { class: "tab", role: "tab", "aria-selected": String(r === S.region), onclick: () => {
        S.region = r;
        renderExplore();
      } }, r))),
    h("div", { class: "area-list" }, shown.map(areaCard)));
}

function areaThumb(a, size = 72) {
  const F = a.frame;
  const z = Math.min(F.zmax, F.zmin + 2);
  const [[x0, y0], [x1, y1]] = F.bounds;
  const k = 2 ** (F.zmax - z);
  const px = (x0 + x1) / 2 / k, py = (y0 + y1) / 2 / k;
  const tx = Math.floor(px / 256), ty = Math.floor(py / 256);
  return tileThumb((dx, dy) => missionTileUrl(a.id, z, tx + dx, ty + dy), px - tx * 256, py - ty * 256, size, 0.42);
}

function areaCard({ area: a, progress: p }) {
  return h("button", { class: "area-card", onclick: () => startRound(a.id), "aria-label": `Explore ${a.name}` },
    h("span", { class: "area-thumb" }, areaThumb(a)),
    h("span", { class: "area-text" },
      h("b", { class: "area-name" }, `${a.flag} ${a.name}`),
      h("small", { class: "area-why" }, a.why.join(" · ")),
      h("small", { class: `area-stats${p.cleared ? "" : " fresh"}` }, p.cleared ? crewLine(p) : "Nobody in your crew here yet")),
    h("span", { class: "area-go" }, icon("right")));
}

// ------------------------------------------------------------------------------------------------
// The round and its map

async function startRound(areaId = S.round?.area.kind === "explore" ? S.round.area.id : null) {
  const btn = $("#btn-start");
  btn.disabled = true;
  const body = { player_id: player().id, edition: S.edition, dev_key: S.dev || undefined };
  if (S.edition === "explore") body.area = areaId;
  else if (previewArea()) body.area = previewArea();
  try {
    S.round = await api(`/api/games/${GAME}/rounds`, body);
  } catch (e) {
    toast(e.message, "bad");
    return;
  } finally {
    btn.disabled = false;
  }
  Object.assign(S, { points: 0, history: [], sel: null, draft: null, cluster: null, swept: null, after: null, pinned: 0 });
  S.mine = new Set();
  sheet.hide();
  hideSheet();
  closeKinds();
  $("#score-n").textContent = "0";
  setStreak(0);
  screen("play");
  buildMap();
  showOverview();
  paintDevBar();
  if (S.round.newcomer) openHelp();
}

function buildMap() {
  const F = S.round.area.frame;
  S.frame = { ...F, K: 2 ** F.zmax };
  S.map?.remove();
  S.sites.clear();
  S.pins.clear();
  S.rings.clear();
  S.reticle = null;
  S.box = null;
  const [nw, se] = F.bounds;
  const area = L.latLngBounds(toLL(nw), toLL(se));
  const map = L.map("map", {
    crs: L.CRS.Simple,
    minZoom: F.zmin,
    maxZoom: F.zmax,
    zoomSnap: 0.5,
    zoomControl: false,
    keyboard: false, // the game has its own keys (arrows answer a site)
    attributionControl: false,
    maxBounds: area.pad(MARGIN),
    maxBoundsViscosity: 0.8,
    bounceAtZoomLimits: false,
  });
  S.map = map;
  L.tileLayer(missionTileUrl(S.round.area.id, "{z}", "{x}", "{y}"), {
    minNativeZoom: F.zmin, maxNativeZoom: F.zmax, bounds: area.pad(MARGIN), noWrap: true, keepBuffer: 3,
  }).addTo(map);
  L.control.attribution({ prefix: false, position: "bottomright" }).addAttribution(S.config.attribution).addTo(map);
  // Outside the mission's area the imagery dims, inside it a dashed edge.
  const far = area.pad(4);
  L.polygon([[far.getNorthWest(), far.getNorthEast(), far.getSouthEast(), far.getSouthWest()],
    [area.getNorthWest(), area.getNorthEast(), area.getSouthEast(), area.getSouthWest()]],
  { stroke: false, fillColor: "#0b0820", fillOpacity: 0.55, interactive: false }).addTo(map);
  L.rectangle(area, { className: "area-edge", fill: false, weight: 3, dashArray: "10 8", interactive: false }).addTo(map);

  // Sites show only once a cluster is open (its own sites, and the others faintly); until then, rings.
  S.dotLayer = L.layerGroup();
  for (const site of S.round.sites) {
    const marker = L.marker(toLL(site.at), { icon: siteIcon(site), interactive: false, keyboard: false });
    S.dotLayer.addLayer(marker);
    S.sites.set(site.cid, { site, marker });
  }
  S.ringLayer = L.layerGroup().addTo(map);
  for (const c of S.round.clusters) {
    const marker = L.marker(toLL(c.at), { icon: ringIcon(c), keyboard: false, riseOnHover: true }).on("click", () => onRing(c));
    S.ringLayer.addLayer(marker);
    S.rings.set(c.n, { cluster: c, marker });
  }
  for (const f of S.round.found) {
    L.marker(toLL(f.at), { icon: L.divIcon({ className: "pt", html: `<span class="found">${icon("star").outerHTML}</span>`, iconSize: [34, 34] }), keyboard: false })
      .on("click", () => openFound(f))
      .addTo(map);
  }
  for (const pin of S.round.pins) addPin(pin);
  map.on("click", onMapTap);
  map.on("zoomend", onZoom);
  map.on("movestart", () => clearTimeout(S.lookTimer));
  map.on("moveend", () => {
    if (S.map.getZoom() >= S.frame.look_z) S.lookTimer = setTimeout(reportLooks, LOOK_MS);
  });
  // The whole area on a first visit; after that the player's territory: what they cleared and what is open.
  const mine = S.round.clusters.filter((c) => c.state !== "locked");
  const view = mine.some((c) => c.state === "cleared") ? mine.reduce((b, c) => b.extend(boxLL(c)), boxLL(mine[0])) : area;
  map.fitBounds(view, { animate: false, padding: [20, 20] });
  onZoom();
}

/** Run a Leaflet fly or pan and wait for it to end (or for `ms`, should the map not move at all). */
function fly(start, ms = 1800) {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      S.map?.off("moveend", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    S.map.once("moveend", done);
    start();
  });
}

/** How much of the map's bottom the open sheet covers, in pixels. */
function covered() {
  const box = S.map.getContainer().getBoundingClientRect();
  const tops = ["#sheet", "#kinds", "#fb"].map((s) => $(s)).filter((el) => !el.hidden).map((el) => el.getBoundingClientRect().top);
  return Math.max(0, box.bottom - Math.min(box.bottom, ...tops));
}

/** Fly to a cluster's box (or any bounds), in the part of the map the sheet leaves free. */
function flyToBox(bounds, duration = 0.8) {
  return fly(() => S.map.flyToBounds(bounds, { paddingTopLeft: [24, 24], paddingBottomRight: [24, covered() + 24], duration }));
}

/** Centre a spot in the part of the map the sheet leaves free. */
function focusOn(at, zoom = Math.max(S.map.getZoom(), SITE_ZOOM), duration = 0.6) {
  const target = S.map.unproject(S.map.project(toLL(at), zoom).add([0, covered() / 2]), zoom);
  S.map.flyTo(target, zoom, { duration });
}

// ------------------------------------------------------------------------------------------------
// Where players looked closely

const LOOK_PX = () => 256 * 2 ** (S.frame.zmax - S.frame.look_z); // a look tile in frame pixels

/** The tiles in view, inside the area, become "looked at" for this player (reported once each). */
function reportLooks() {
  if (!S.map || S.map.getZoom() < S.frame.look_z || S.phase === "done") return;
  const view = S.map.getBounds();
  const [x0, y0] = toAt(view.getNorthWest());
  const [x1, y1] = toAt(view.getSouthEast());
  const [[ax0, ay0], [ax1, ay1]] = S.frame.bounds;
  const t = LOOK_PX();
  const fresh = [];
  for (let tx = Math.floor(Math.max(x0, ax0) / t); tx <= Math.floor(Math.min(x1, ax1) / t); tx++) {
    for (let ty = Math.floor(Math.max(y0, ay0) / t); ty <= Math.floor(Math.min(y1, ay1) / t); ty++) {
      const key = `${tx},${ty}`;
      if (S.mine.has(key)) continue;
      S.mine.add(key);
      fresh.push([tx, ty]);
    }
  }
  if (fresh.length) api(`/api/games/${GAME}/rounds/${S.round.round_id}/looks`, { player_id: player().id, tiles: fresh }).catch(() => {});
}

// ------------------------------------------------------------------------------------------------
// Markers: cluster rings, site dots, pins, the hidden farm

function ringIcon(c, { start = false, fresh = false } = {}) {
  const cls = ["ring", `r-${c.state}`, c.crew && c.state !== "cleared" && "crew", start && "start", fresh && "fresh"].filter(Boolean).join(" ");
  const mark = c.state === "cleared" ? icon("check").outerHTML : `<b>${c.n}</b>`;
  return L.divIcon({ className: "pt", html: `<span class="${cls}">${mark}${start ? "<em>Start here</em>" : ""}</span>`, iconSize: [44, 44] });
}

const RING_Z = { locked: 0, cleared: 200, open: 400 }; // open rings above the rest, "Start here" above all

function paintRings(opts = () => ({})) {
  for (const { cluster, marker } of S.rings.values()) {
    const o = opts(cluster);
    marker.setIcon(ringIcon(cluster, o));
    marker.setZIndexOffset(o.start ? 1000 : RING_Z[cluster.state]);
  }
}

function siteIcon(site) {
  const mark = site.state === "yours" ? { farm: "check", not_farm: "x", unsure: "question" }[site.answer] : null;
  const tone = site.answer === "not_farm" ? "not" : site.answer;
  const other = S.cluster && site.cluster !== S.cluster.n ? " s-other" : "";
  return L.divIcon({
    className: "pt",
    html: `<span class="site s-${site.state}${site.answer ? ` a-${tone}` : ""}${other}">${mark ? icon(mark).outerHTML : ""}</span>`,
    iconSize: [34, 34],
  });
}

function refreshSite(site) {
  S.sites.get(site.cid)?.marker.setIcon(siteIcon(site));
}

function pinIcon(pin, draft = false) {
  const cls = draft ? "pin draft" : `pin${pin.found ? " found-pin" : ""}`;
  return L.divIcon({ className: "pt pt-pin", html: `<span class="${cls}">${icon("pin").outerHTML}</span>`, iconSize: [40, 40], iconAnchor: [20, 36] });
}

function addPin(pin) {
  const marker = L.marker(toLL(pin.at), { icon: pinIcon(pin), keyboard: false })
    .on("click", () => openPin(pin))
    .addTo(S.map);
  S.pins.set(pin.id, { pin, marker });
}

/** The farm from our records that was left off the player's map, now shown. */
function addKnown(hd) {
  L.marker(toLL(hd.at), {
    icon: L.divIcon({ className: "pt", html: `<span class="known">${icon("target").outerHTML}</span>`, iconSize: [34, 34] }),
    interactive: false, keyboard: false,
  }).addTo(S.map);
}

function onZoom() {
  const z = S.map.getZoom();
  const el = S.map.getContainer();
  el.dataset.z = z < 13 ? "far" : z < PIN_ZOOM ? "mid" : "near";
  el.style.setProperty("--reticle", `${RETICLE_M / mpp(z)}px`);
  $("#zoom-in").disabled = z >= S.frame.zmax;
  $("#zoom-out").disabled = z <= S.frame.zmin;
}

function select(entry) {
  deselect();
  S.sel = entry;
  entry.marker.getElement()?.classList.add("selected");
  S.reticle = L.marker(toLL(entry.site.at), {
    icon: L.divIcon({ className: "pt", html: '<span class="reticle"><i></i><i></i><i></i><i></i></span>', iconSize: [0, 0] }),
    interactive: false, keyboard: false,
  }).addTo(S.map);
}

function deselect() {
  S.sel?.marker.getElement()?.classList.remove("selected");
  S.sel = null;
  S.reticle?.remove();
  S.reticle = null;
}

// ------------------------------------------------------------------------------------------------
// The overview: the area's clusters

function showOverview() {
  S.phase = "overview";
  S.base = "overview";
  $("#where").textContent = `${S.round.area.flag} ${S.round.area.name}`;
  paintProgress();
  paintRings((c) => ({ start: c.n === S.round.start }));
  paintBar();
}

/** The line along the bottom of the map, on the overview: where to start. */
function paintBar() {
  const bar = $("#map-bar");
  bar.hidden = S.phase !== "overview";
  if (bar.hidden) return;
  bar.replaceChildren(...(S.round.start
    ? [h("b", {}, `Start here: cluster ${S.round.start}.`), " Tap its ring, check its sites, then look around them for farms we missed."]
    : [h("b", {}, "You cleared every cluster here."), " Thank you! Try another area."]));
}

function onRing(c) {
  if (S.phase !== "overview") return;
  if (c.state === "locked") return toast("Clear a cluster next to this one first");
  if (c.state === "cleared") return toast(`You cleared cluster ${c.n}`);
  pickCluster(c);
}

function paintProgress() {
  const c = S.cluster;
  const el = $("#progress");
  if (!c) return el.replaceChildren();
  const done = c.sites.map((cid) => S.sites.get(cid).site.state === "yours");
  const now = done.indexOf(false);
  el.replaceChildren(...done.map((d, k) => h("i", { class: d ? "done" : k === now ? "now" : "" })),
    h("i", { class: `sweep${S.swept ? " done" : now < 0 ? " now" : ""}` }));
  el.setAttribute("aria-valuenow", String(done.filter(Boolean).length + (S.swept ? 1 : 0)));
  el.setAttribute("aria-valuemax", String(done.length + 1));
}

function setStreak(n) {
  const el = $("#streak");
  el.hidden = n < 2;
  el.querySelector("b").textContent = n;
  if (n >= 2) bump(el);
}

function addScore(res) {
  countUp($("#score-n"), S.points, res.round_points, 500);
  S.points = res.round_points;
  if (res.points) bump($("#score"));
  setStreak(res.streak);
}

// ------------------------------------------------------------------------------------------------
// A cluster: fly to it, then its sites one by one

async function pickCluster(c) {
  const rid = S.round.round_id;
  S.phase = "wait";
  try {
    await api(`/api/games/${GAME}/rounds/${rid}/cluster`, { player_id: player().id, cluster: c.n });
  } catch (e) {
    toast(e.message, "bad");
    S.phase = "overview";
    return;
  }
  S.cluster = c;
  S.base = "cluster";
  S.phase = "fly";
  paintBar();
  S.ringLayer.remove();
  for (const { site, marker } of S.sites.values()) marker.setIcon(siteIcon(site));
  S.dotLayer.addTo(S.map);
  S.box = L.rectangle(boxLL(c), { className: "cluster-box", interactive: false }).addTo(S.map);
  $("#where").textContent = `Cluster ${c.n}`;
  paintProgress();
  await flyToBox(boxLL(c), 1);
  await wait(400);
  if (S.round?.round_id === rid && S.phase === "fly") next();
}

/** On to the cluster's next unchecked site, or to the sweep once every site is checked. */
function next() {
  const todo = S.cluster.sites.map((cid) => S.sites.get(cid)).find((e) => e.site.state !== "yours");
  paintProgress();
  if (todo) openSite(todo);
  else startSweep();
}

function showSheet(...content) {
  const el = $("#sheet");
  el.replaceChildren(h("div", { class: "sheet-panel" }, content));
  el.hidden = false;
}

function hideSheet() {
  $("#sheet").hidden = true;
  $("#sheet").replaceChildren();
}

function sheetHead(title, sub, onClose) {
  return h("div", { class: "sheet-head" },
    h("div", {}, h("h2", {}, title), sub ? h("p", { class: "muted small" }, sub) : null),
    onClose ? h("button", { class: "icon-btn small", "aria-label": "Close (Esc)", onclick: onClose }, icon("x")) : null);
}

function openSite(entry) {
  const { site } = entry;
  const c = S.cluster;
  select(entry);
  S.phase = "site";
  S.shownAt = performance.now();
  $("#where").textContent = `Cluster ${c.n} · site ${c.sites.indexOf(site.cid) + 1} of ${c.sites.length}`;
  showSheet(
    sheetHead("Is this an animal farm?", "Drag the map to look around it."),
    h("div", { class: "actions" },
      h("button", { class: "act act-not", "aria-label": "Not a farm (left arrow)", onclick: () => chooseSite("not_farm") }, icon("x"), h("small", {}, "Not a farm")),
      h("button", { class: "act act-unsure", "aria-label": "Not sure (up arrow)", onclick: () => chooseSite("unsure") }, icon("question"), h("small", {}, "Not sure")),
      h("button", { class: "act act-farm", "aria-label": "Farm (right arrow)", onclick: () => chooseSite("farm") }, icon("check"), h("small", {}, "Farm"))));
  if (S.peek) showPeek();
  focusOn(site.at, Math.max(S.map.getZoom(), SITE_ZOOM), 0.8);
}

function chooseSite(answer) {
  if (S.phase !== "site") return;
  if (answer === "farm") return openKinds("site");
  commitVote(answer, null);
}

function openKinds(target) {
  S.kindFor = target;
  S.phase = "kinds";
  $("#kind-note").textContent = target === "pin" ? "Not sure is fine: other players decide." : "Bonus points for a kind. Not sure is fine.";
  hideSheet();
  $("#kinds").hidden = false;
  buzz(8);
}

function closeKinds() {
  $("#kinds").hidden = true;
}

function pickKind(kind) {
  if (S.phase !== "kinds") return;
  if (S.kindFor === "pin") commitPin(kind);
  else commitVote("farm", kind);
}

function kindBack() {
  closeKinds();
  if (S.kindFor === "pin" && S.draft) return openDraft(S.draft.at);
  if (S.sel) openSite(S.sel);
}

/** The shared feedback, plus the kind: when the model agrees on a farm, does it agree on the kind? */
function describeSite(res, kind) {
  const d = describe(res);
  const k = res.model?.kind_check;
  if (res.result !== "agree" || !k) return d;
  if (k === "same") return { ...d, line: `It predicted ${FARM_OF[kind]} here too.` };
  if (k === "different") return { ...d, title: "The model agrees it's a farm", line: `But not that it's ${FARM_OF[kind]}. Other players' answers settle the kind.` };
  return { ...d, line: `It predicted a farm here too, but it can't tell ${CANT_TELL[kind]} yet.` };
}

async function commitVote(answer, kind) {
  const entry = S.sel;
  const site = entry.site;
  closeKinds();
  hideSheet();
  S.phase = "wait";
  buzz(12);
  let res;
  try {
    res = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/votes`, {
      player_id: player().id, cid: site.cid, answer, kind, ms: Math.round(performance.now() - S.shownAt),
    });
  } catch (e) {
    toast(e.message, "bad");
    return openSite(entry);
  }
  S.history.push({ cid: site.cid, before: site.state });
  Object.assign(site, { state: "yours", answer });
  refreshSite(site);
  entry.marker.getElement()?.classList.add("selected");
  addScore(res);
  paintProgress();
  const d = describeSite(res, kind);
  if (d.tone.startsWith("flag")) buzz([10, 50, 10]);
  S.after = next;
  sheet.show(d, {
    thumb: spotThumb(site.at, zoomNow()),
    mark: answerMark(answer),
    you: `You: ${answerLabel(answer, kind)}`,
    points: res.points,
    short: isShort(S.level, S.fbMode),
    next: res.left ? "Next site" : "On to the sweep",
    onWhy: () => openWhy(site, res, { game: GAME, attribution: S.config.attribution }),
  });
  S.phase = "feedback";
  paintDevBar();
}

/** The feedback is closed: on to what comes next (the next site, or back to the sweep). */
function afterFeedback() {
  deselect();
  const go = S.after;
  S.after = null;
  if (S.phase === "feedback" && go) go();
}

// ------------------------------------------------------------------------------------------------
// The sweep: anything we missed around the cluster's sites?

function startSweep() {
  deselect();
  S.base = "sweep";
  S.box?.getElement()?.classList.add("sweeping");
  $("#where").textContent = `Cluster ${S.cluster.n} · sweep`;
  sweepSheet();
  flyToBox(boxLL(S.cluster));
}

function sweepSheet() {
  S.phase = "sweep";
  showSheet(
    sheetHead("Anything we missed here?", "Look inside the box for farm buildings with no dot. Zoom in and tap one to pin it."),
    h("button", { class: "btn btn-primary btn-block", onclick: finishSweep }, S.pinned ? "Done here" : "Looks clear"));
  paintProgress();
}

/** Close a pin's sheet or a draft: back to the sweep, or to the overview. */
function backToBase() {
  closeKinds();
  hideSheet();
  clearDraft();
  if (S.base === "sweep") return sweepSheet();
  S.phase = "overview";
  paintBar();
}

function onMapTap(e) {
  if (S.phase === "feedback") return sheet.close();
  if (S.phase === "draft" || S.phase === "spot") return backToBase();
  if (S.phase !== "sweep") return;
  const at = toAt(e.latlng);
  if (S.map.getZoom() < PIN_ZOOM) {
    S.map.setZoomAround(e.latlng, Math.min(S.map.getZoom() + 2, PIN_ZOOM));
    return;
  }
  if (!inside(at) || !inBox(S.cluster.box, at)) return toast("Pin farms inside the box");
  if ([...S.sites.values()].some((s) => metres(s.site.at, at) < NEAR_SITE_M)) return toast("That's a site on the map already");
  const mine = [...S.pins.values()].find((p) => metres(p.pin.at, at) < MY_PIN_M);
  if (mine) return openPin(mine.pin);
  openDraft(at);
}

function openDraft(at) {
  clearDraft();
  S.draft = { at, marker: L.marker(toLL(at), { icon: pinIcon(null, true), interactive: false, keyboard: false }).addTo(S.map) };
  S.phase = "draft";
  showSheet(
    sheetHead("A farm the map missed?", "Pin it if you can see farm buildings here with no dot on them."),
    h("div", { class: "sheet-actions" },
      h("button", { class: "btn btn-ghost", onclick: backToBase }, "Cancel"),
      h("button", { class: "btn btn-primary", onclick: () => openKinds("pin") }, icon("pin"), "Pin a farm here")));
  focusOn(at, S.map.getZoom());
}

function clearDraft() {
  S.draft?.marker.remove();
  S.draft = null;
}

async function commitPin(kind) {
  const at = S.draft.at;
  closeKinds();
  hideSheet();
  S.phase = "wait";
  buzz(12);
  let res;
  try {
    res = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/pins`, { player_id: player().id, at, kind });
  } catch (e) {
    toast(e.message, "bad");
    clearDraft();
    return sweepSheet();
  }
  clearDraft();
  S.pinned += 1;
  addScore(res);
  S.after = sweepSheet;
  const shared = { thumb: spotThumb(at, zoomNow()), mark: answerMark("pin"), you: `You: ${answerLabel("farm", kind)}`, points: res.points, next: "Back to the sweep" };
  if (res.hidden) {
    addKnown(res.hidden);
    sheet.show({ tone: "good", icon: "target", title: "You found a farm we already know about",
      line: `${cap(res.hidden.what)}, from our records. We left it off your map to see if you'd spot it.` }, shared);
    confetti(60);
  } else {
    addPin(res.pin);
    S.history.push({ pin_id: res.pin.id });
    const g = res.group;
    const more = g.needed - g.players;
    sheet.show({
      tone: g.confirmed ? "good" : "pin",
      icon: "pin",
      title: g.confirmed ? "Missed farm confirmed" : "Farm pinned",
      line: g.confirmed
        ? `${g.players} players found this farm on their own. It goes on the map, and to our team.`
        : g.players > 1
          ? `Another player pinned a farm here too. ${more === 1 ? "One more" : `${more} more`}, and it goes on the map.`
          : `When ${more === 1 ? "one more player finds" : `${more} more players find`} it on their own, it goes on the map and you get 150 points.`,
    }, { ...shared, extra: askBlock(res.pin, () => sheet.pause()) });
    if (g.confirmed) confetti(60);
  }
  S.phase = "feedback";
  paintDevBar();
}

/** What the model said about a pin, in words: farm or not and, both saying farm, the kind. */
function modelWords(m, kind) {
  if (!m.is_farm) return ["The model thinks: not a farm", "Your pin still counts: other players decide."];
  if (m.kind_check === "same") return [`The model agrees: ${FARM_OF[kind]}`, "Your eyes and the model agree, kind and all."];
  if (m.kind_check === "different") return ["The model agrees it's a farm", `But not that it's ${FARM_OF[kind]}. Other players decide the kind.`];
  if (m.kind_check === "unknown") return ["The model agrees it's a farm", `It can't tell ${CANT_TELL[kind]} yet: it only knows poultry, pigs and cattle.`];
  return ["The model thinks: a farm", "Your eyes and the model agree."];
}

/** "Ask the model": the pin goes to the model, which reads fresh Sentinel-2 images of the spot. */
function askBlock(pin, onStart) {
  const box = h("div", { class: "ask" });
  const result = (m) => {
    const [title, line] = modelWords(m, pin.kind);
    box.replaceChildren(h("div", { class: `ask-result ${m.is_farm ? "yes" : "no"}` },
      h("span", { class: "ask-icon" }, icon(m.is_farm ? "check" : "x")),
      h("div", {},
        h("b", {}, title),
        h("p", {}, line),
        m.source === "test" ? h("small", {}, "Test answer: the live model isn't connected yet.") : null)));
  };
  if (pin.model) {
    result(pin.model);
    return box;
  }
  const ask = async () => {
    onStart?.();
    const step = h("span", {}, "Fetching the latest Sentinel-2 images…");
    box.replaceChildren(h("div", { class: "ask-wait" }, h("span", { class: "spinner small" }), step));
    const later = setTimeout(() => (step.textContent = "Running the model…"), 900);
    try {
      const r = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/checks`, { player_id: player().id, pin_id: pin.id });
      pin.model = r.model;
      result(r.model);
    } catch (e) {
      box.replaceChildren(h("p", { class: "muted small" }, `The model didn't answer (${e.message}). Try again later from your pin.`));
    } finally {
      clearTimeout(later);
    }
  };
  box.append(
    h("button", { class: "btn ask-btn", onclick: ask }, icon("model"), "Ask the model about it"),
    h("small", { class: "muted" }, "It reads the latest Sentinel-2 images of this spot."));
  return box;
}

function openPin(pin) {
  if (!["overview", "sweep"].includes(S.phase)) return;
  clearDraft();
  S.phase = "spot";
  paintBar();
  showSheet(
    sheetHead("Your pin", `${pin.kind && pin.kind !== "unsure" ? `${cap(FARM_OF[pin.kind])}. ` : ""}${pin.found
      ? "Other players found it too: it is a confirmed missed farm."
      : "It goes on the map once other players find it on their own."}`, backToBase),
    askBlock(pin));
  focusOn(pin.at, Math.max(S.map.getZoom(), PIN_ZOOM));
}

function openFound(f) {
  if (!["overview", "sweep"].includes(S.phase)) return;
  clearDraft();
  S.phase = "spot";
  paintBar();
  showSheet(sheetHead("A farm the map missed",
    `${f.players} players found it on their own${f.kind ? `: ${FARM_OF[f.kind]}` : ""}. It goes to our team.`, backToBase));
}

/** "Looks clear" (or "Done here"): the cluster is cleared, and the hidden farm shown if it got away. */
async function finishSweep() {
  if (S.phase !== "sweep") return;
  S.phase = "wait";
  let res;
  try {
    res = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/sweep`, { player_id: player().id });
  } catch (e) {
    toast(e.message, "bad");
    return sweepSheet();
  }
  S.swept = res;
  hideSheet();
  paintProgress();
  paintDevBar();
  if (res.hidden && !res.hidden.found) revealHidden(res.hidden);
  else showCleared();
}

function revealHidden(hd) {
  S.phase = "reveal";
  addKnown(hd);
  showSheet(
    sheetHead("You missed one", `${cap(hd.what)} from our records is here. We left it off your map to see if you'd spot it.`),
    h("button", { class: "btn btn-primary btn-block", onclick: showCleared }, "Next"));
  focusOn(hd.at, SITE_ZOOM, 0.8);
}

/** The cluster turns green and the clusters next to it open: the map zooms out to show them. */
function showCleared() {
  if (!S.swept || S.phase === "cleared") return;
  S.phase = "cleared";
  const c = S.cluster;
  const { opened, progress: p } = S.swept;
  c.state = "cleared";
  for (const n of opened) S.rings.get(n).cluster.state = "open";
  deselect();
  S.dotLayer.remove();
  S.box?.remove();
  paintRings((x) => ({ fresh: x === c || opened.includes(x.n) }));
  S.ringLayer.addTo(S.map);
  $("#where").textContent = `${S.round.area.flag} ${S.round.area.name}`;
  showSheet(
    sheetHead(`Cluster ${c.n} cleared`, opened.length ? `${opened.length === 1 ? "Cluster" : "Clusters"} ${list(opened)} ${opened.length === 1 ? "is" : "are"} open now.` : null),
    h("p", { class: "cleared-crew" }, `${S.round.area.name}: ${crewLine(p)}`),
    h("button", { class: "btn btn-primary btn-block", onclick: finish }, "See results"));
  const view = boxLL(c);
  for (const n of opened) view.extend(boxLL(S.rings.get(n).cluster));
  flyToBox(view, 1);
  confetti(40);
}

// ------------------------------------------------------------------------------------------------
// Developer access

function paintDevBar() {
  dev.paint({ canUndo: S.history.length > 0 && !S.swept, peek: S.peek, short: isShort(S.level, S.fbMode) });
}

function togglePeek() {
  if (!S.dev) return;
  S.peek = !S.peek;
  paintDevBar();
  if (S.peek && S.phase === "site") showPeek();
  if (!S.peek) document.querySelectorAll(".sheet .dev-peek").forEach((el) => el.remove());
}

async function showPeek() {
  const entry = S.sel;
  if (!entry || $("#sheet .dev-peek")) return;
  try {
    const el = await peekAt(entry.site.cid, S.dev);
    if (S.sel === entry && S.phase === "site") $("#sheet .sheet-head").after(el);
  } catch (e) {
    toast(e.message, "bad");
  }
}

/** Take back the last check or pin, points included, and go back to it. (A found hidden farm stays.) */
async function undo() {
  if (!S.dev || !S.cluster || S.swept || !["site", "kinds", "feedback", "sweep", "draft", "spot"].includes(S.phase)) return;
  const last = S.history[S.history.length - 1];
  if (!last) return toast("Nothing to take back");
  let out;
  try {
    out = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/undo`, { player_id: player().id, dev_key: S.dev, ...last });
  } catch (e) {
    return toast(e.message, "bad");
  }
  S.history.pop();
  if (last.cid) {
    const site = S.sites.get(last.cid).site;
    Object.assign(site, { state: last.before, answer: null });
    refreshSite(site);
  } else {
    S.pins.get(last.pin_id)?.marker.remove();
    S.pins.delete(last.pin_id);
    S.pinned -= 1;
  }
  S.after = null;
  sheet.hide();
  closeKinds();
  hideSheet();
  clearDraft();
  deselect();
  S.box?.getElement()?.classList.remove("sweeping");
  addScore({ ...out, points: 0 });
  paintDevBar();
  next();
}

// ------------------------------------------------------------------------------------------------
// Help and the end of a round

function legendRow(sample, text) {
  return h("li", {}, h("span", { class: "legend-sample" }, sample), h("span", {}, text));
}

function openHelp() {
  const ring = (cls, mark) => h("span", { class: `ring ${cls}`, html: mark });
  const m = modal({
    title: "How it works",
    className: "mission-help",
    content: [
      h("ul", { class: "legend" },
        legendRow(ring("r-open", "<b>1</b>"), "A cluster of sites the model found. Tap it to clear it."),
        legendRow(ring("r-cleared", icon("check").outerHTML), "Cleared: the clusters next to it open."),
        legendRow(ring("r-locked", "<b>7</b>"), "Not open yet."),
        legendRow(h("span", { class: "pin" }, icon("pin")), "Your pins: farms you found with no dot"),
        legendRow(h("span", { class: "found" }, icon("star")), "Missed farms several players found")),
      h("p", {}, "A round clears one cluster: say whether each site is an animal farm, then look around them for farms the map missed."),
      h("p", { class: "muted" },
        `Some clusters hide a farm from our records: find it for bonus points. Nobody sees your pins; when ${S.round?.confirm_players || S.state?.confirm_players} players pin the same farm on their own, it goes on the map for everyone.`),
    ],
    actions: [h("button", { class: "btn btn-primary", onclick: () => m.close() }, "Got it")],
  });
}

async function finish() {
  if (S.phase === "done") return;
  S.phase = "done";
  let s;
  try {
    s = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/finish`, { player_id: player().id });
  } catch (e) {
    toast(e.message, "bad");
    S.phase = "cleared";
    return;
  }
  S.level = s.profile.level.level;
  notifyHost("round_complete", {
    game: GAME,
    edition: S.edition,
    area: s.area.id,
    cluster: s.cluster,
    region: s.area.iso3,
    points: s.points,
    sites: s.sites,
    pins: s.pins,
    flagged: s.flagged,
    accuracy: s.records_seen ? s.records_matched / s.records_seen : null,
    streak: s.streak,
    badges: s.badges.map((b) => b.id),
  });
  hideSheet();
  renderEnd(s);
  screen("end");
  S.map?.remove();
  S.map = null;
  confetti(s.badges.length ? 120 : 70);
  countUp($("#end .end-points-n"), 0, s.points, 1100);
  if (s.animals.farms) countUp($("#end .end-animals"), 0, s.animals.animals, 1400);
}

function renderEnd(s) {
  const m = s.area;
  const p = s.progress;
  fill($("#end-body"),
    endHero(`${m.flag} ${m.name}`),
    h("section", { class: "mission compact" },
      h("small", { class: "mission-kicker" }, `Cluster ${s.cluster} cleared`),
      crewBar(p),
      h("p", { class: "mission-stats" }, `${m.name}: ${crewLine(p)}`),
      s.opened.length ? h("p", { class: "mission-you" }, `${s.opened.length === 1 ? "Cluster" : "Clusters"} ${list(s.opened)} ${s.opened.length === 1 ? "is" : "are"} open now.`) : null,
      s.hidden ? h("p", { class: "mission-you" }, s.hidden.found ? "You found the farm we hid from your map." : "The farm we hid from your map got away this time.") : null),
    animalsBlock(s.animals),
    h("div", { class: "stat-grid" },
      stat(s.sites, s.sites === 1 ? "site checked" : "sites checked"),
      stat(s.pins, s.pins === 1 ? "farm pinned" : "farms pinned"),
      stat(s.flagged, s.flagged === 1 ? "site flagged for review" : "sites flagged for review"),
      stat(s.records_seen ? `${s.records_matched}/${s.records_seen}` : "–", "match our records")),
    endFooter(s, {
      note: s.pins
        ? `When ${S.round.confirm_players - 1} other players find a farm you pinned, you get 150 points.`
        : s.new_sites ? "When other players confirm your calls, you get 60 points each." : null,
      again: () => startRound(),
      done: backToStart,
    }));
}

/** The map button: back to the open site, the cluster being swept, or the whole area. */
function recentre() {
  if (!S.map) return;
  if (S.phase === "site" && S.sel) return focusOn(S.sel.site.at);
  if (S.cluster && !S.swept && ["sweep", "draft", "spot"].includes(S.phase)) return flyToBox(boxLL(S.cluster));
  S.map.flyToBounds(L.latLngBounds(S.frame.bounds.map(toLL)), { duration: 0.5 });
}

// ------------------------------------------------------------------------------------------------
// Wiring

$("#kinds").append(kindGrid(pickKind));
$("#btn-kind-back").onclick = kindBack;
$("#btn-start").onclick = () => startRound();
$("#other-edition").onclick = () => pickEdition(S.edition === "month" ? "explore" : "month");
$("#btn-help").onclick = openHelp;
$("#zoom-in").onclick = () => S.map?.zoomIn(1);
$("#zoom-out").onclick = () => S.map?.zoomOut(1);
$("#zoom-all").onclick = recentre;
$("#btn-quit").onclick = () => confirmLeave(() => {
  sheet.hide();
  S.phase = "idle";
  backToStart();
});

document.addEventListener("keydown", (e) => {
  if (document.body.dataset.screen !== "play" || isDialogOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
  if (S.dev && (e.key === "z" || e.key === "p")) {
    e.preventDefault();
    return e.key === "z" ? undo() : togglePeek();
  }
  const zoom = { "+": () => S.map.zoomIn(), "=": () => S.map.zoomIn(), "-": () => S.map.zoomOut() };
  const keys = {
    feedback: { Enter: () => sheet.close(), " ": () => sheet.close(), Escape: () => sheet.close() },
    kinds: { Escape: kindBack, ArrowLeft: kindBack },
    site: { ArrowRight: () => chooseSite("farm"), ArrowLeft: () => chooseSite("not_farm"), ArrowUp: () => chooseSite("unsure"), ...zoom },
    sweep: { ...zoom },
    draft: { Enter: () => openKinds("pin"), Escape: backToBase },
    spot: { Escape: backToBase },
    overview: { Enter: () => S.round.start && onRing(S.rings.get(S.round.start).cluster), g: () => openGuide(), ...zoom },
    reveal: { Enter: showCleared },
    cleared: { Enter: finish },
  }[S.phase] || {};
  const kind = S.phase === "kinds" ? kindForKey(e.key) : null;
  const fn = kind ? () => pickKind(kind) : keys[e.key];
  if (fn) {
    e.preventDefault();
    fn();
  }
});

boot().catch((e) => {
  console.error(e);
  document.body.dataset.screen = "start";
  toast(`Could not start: ${e.message}`, "bad");
});

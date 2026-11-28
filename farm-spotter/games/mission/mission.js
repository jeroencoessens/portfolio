// Mission Map: an area of satellite imagery, every site our model looked at in it, and the farms it missed.
//
// Two editions: this month's area, the same for everyone, or an area the player picks from the
// researchers' list (?edition=explore). The map shows every site in the area, all alike until a player
// checks one (farm, not a farm, not sure: the same answers and feedback as Farm or Not?). Players also
// hunt for farms the map has no dot for, pin them, and can ask the model about a pin right away. A
// round is a number of moves; checking a site or pinning a farm is one, asking the model is free.
//
// Where the player looked closely (zoom 16 or closer, for a moment) goes back to the server too, and
// the map shades what the community has searched: the team learns where nothing was found, and players
// see where nobody has looked yet.
//
// The map lives in the area's own frame (server/missions.py): Leaflet's "simple" coordinates are
// frame pixels at zoom 18, and tiles come by their place in that frame. The browser never holds a
// real position. Rules and scoring: server/games/mission.py. The game shell: ../../shared/.

import { FeedbackSheet, answerLabel, answerMark, describe, isShort, kindForKey, kindGrid, openWhy } from "../../shared/answers.js";
import { api, getConfig, missionTileUrl } from "../../shared/api.js";
import { openGuide } from "../../shared/guide.js";
import { icon } from "../../shared/icons.js";
import {
  animalsBlock, buzz, confirmLeave, devBar, endFooter, endHero, fill, meChip, miniBoard, peekAt, screen, startDev,
  startNotices, stat, wireShell,
} from "../../shared/game.js";
import { applyHost, ensurePlayer, notifyHost, player } from "../../shared/player.js";
import { tileThumb } from "../../shared/satview.js";
import { $, bump, confetti, countUp, fmt, h, isDialogOpen, modal, toast } from "../../shared/ui.js";

const GAME = "mission";
const SITE_ZOOM = 17; // a site opens at this zoom (or closer)
const PIN_ZOOM = 16; // a farm can be pinned from this zoom on; a tap further out zooms in
const NEAR_SITE_M = 60; // as on the server: a pin this close to a site is that site
const MY_PIN_M = 150; // … and this close to one of the player's own pins is that pin
const RETICLE_M = 300; // the "this site" box, as on the swipe cards
const MARGIN = 0.3; // the map shows (and the server serves) this much around the area, as a share of its size
const LOOK_MS = 1200; // a view held this long at zoom 16+ counts as "looked at closely"
const FARM_OF = { poultry: "a poultry farm", pigs: "a pig farm", cattle: "a cattle farm", fish: "a fish or shrimp farm", other: "a farm" };

const S = {
  config: null,
  me: null,
  edition: new URLSearchParams(location.search).get("edition") === "explore" ? "explore" : "month",
  state: null, // the start screen's state for the current edition
  month: null, // … for the monthly edition (the tabs show its name)
  region: null, // the explore list's region filter
  looked: new Map(), // "tx,ty" → players who looked at that zoom-16 tile closely
  mine: new Set(), // tiles this player looked at in this round
  lookTimer: null,
  round: null,
  map: null,
  frame: null, // {zmin, zmax, bounds, mpp, K}
  sites: new Map(), // cid → {site, marker}
  pins: new Map(), // pin id → {pin, marker}
  reticle: null,
  sel: null, // the open site's entry
  draft: null, // a spot about to be pinned: {at, marker}
  // map: looking around · site: a site's sheet is open · spot: a pin or found farm's sheet · draft: about
  // to pin · kinds: the kind sheet · wait: on its way to the server · feedback · done
  phase: "idle",
  kindFor: null, // "site" | "pin"
  movesLeft: 0,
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

function inside([x, y]) {
  const [[x0, y0], [x1, y1]] = S.frame.bounds;
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

/** A small still of any spot on the map, from the mission's own tiles (already cached by the map). */
function spotThumb(at, z = SITE_ZOOM, size = 60) {
  const k = 2 ** (S.frame.zmax - z);
  const px = at[0] / k, py = at[1] / k;
  const tx = Math.floor(px / 256), ty = Math.floor(py / 256);
  return tileThumb((dx, dy) => missionTileUrl(S.round.area.id, z, tx + dx, ty + dy), px - tx * 256, py - ty * 256, size);
}

// ------------------------------------------------------------------------------------------------
// Start screen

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

// ------------------------------------------------------------------------------------------------
// Editions: this month's area for everyone, or an area the player picks (?edition=explore, &area=<id>)

const params = new URLSearchParams(location.search);
const REGION_ALL = "All regions";

/** ?area=<id> on the monthly edition previews another month, for developers. */
function previewArea() {
  return S.dev && S.edition === "month" ? params.get("area") : null;
}

async function renderStart(me, confirmations) {
  S.me = me;
  meChip($("#me"), me, (out) => renderStart(out.player, out.confirmations));
  $("#crew-name").textContent = me.community;
  $("#notices").replaceChildren(...startNotices(me, confirmations, S.dev));
  await loadEdition();
  screen("start");
  miniBoard($("#mini-board"), me);
}

async function loadEdition() {
  const q = new URLSearchParams({ player: S.me.id, edition: S.edition });
  if (previewArea()) q.set("area", previewArea()), q.set("dev", S.dev);
  const monthQ = new URLSearchParams({ player: S.me.id, edition: "month" });
  let monthState;
  [S.state, monthState] = await Promise.all([
    api(`/api/games/${GAME}/state?${q}`),
    S.edition === "month" || S.month ? null : api(`/api/games/${GAME}/state?${monthQ}`), // the tab shows its name
  ]);
  S.month = S.edition === "month" ? S.state : monthState || S.month;
  renderEditions();
  const month = S.edition === "month";
  $("#month-panel").hidden = !month;
  $("#explore-panel").hidden = month;
  const btn = $("#btn-start");
  btn.hidden = !month;
  btn.disabled = !S.state.area;
  btn.textContent = S.me.played_today ? "Play another round" : "Start today's round";
  $("#round-note").textContent = `${S.state.moves} moves: check a site, or pin a farm the map missed.${month ? "" : " Pick an area to start."}`;
  if (month) fill($("#month-panel"), monthCard(S.state));
  else renderExplore();
  const deep = !month && params.get("area");
  if (deep && S.state.areas.some((a) => a.area.id === deep)) startRound(deep);
}

function renderEditions() {
  const m = S.month?.area;
  const tab = (edition, mark, name, sub) =>
    h("button", {
      class: `edition${S.edition === edition ? " on" : ""}`, role: "tab", "aria-selected": String(S.edition === edition),
      onclick: () => pickEdition(edition),
    }, h("span", { class: "ed-mark" }, mark), h("span", { class: "ed-text" }, h("b", {}, name), h("small", {}, sub)));
  $("#editions").replaceChildren(
    tab("month", m ? m.flag : icon("clock"), m ? m.name : "This month", "This month"),
    tab("explore", icon("map"), "Explore", `${S.month?.explore_areas ?? S.state.areas?.length ?? ""} areas to pick`));
}

async function pickEdition(edition) {
  if (edition === S.edition) return;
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
const plural = (n, one, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`;
const percent = (k) => `${Math.round(k * 100)}%`;

function progressBar(p) {
  const k = p.sites ? p.cleared / p.sites : 0;
  return h("div", { class: "mission-bar", role: "progressbar", "aria-valuenow": p.cleared, "aria-valuemax": p.sites,
    "aria-label": "Sites checked by three players" }, h("i", { style: { width: `${Math.max(2, k * 100)}%` } }));
}

/** The community's numbers: answers and pins so far, how much was looked at, missed farms found. */
function tallies(p) {
  const cell = (value, label) => h("div", { class: "tally" }, h("b", {}, value), h("small", {}, label));
  return h("div", { class: "tallies" },
    cell(fmt(p.votes), p.votes === 1 ? "vote" : "votes"),
    cell(percent(p.looked), "looked at closely"),
    cell(fmt(p.found), p.found === 1 ? "missed farm found" : "missed farms found"));
}

function progressLine(p) {
  return `${fmt(p.cleared)} of ${plural(p.sites, "site")} checked by 3 players · ${plural(p.players, "player")}`;
}

function youLine(y) {
  const parts = [y.checked && `${plural(y.checked, "site")} checked`, y.pins && `${plural(y.pins, "farm")} pinned`].filter(Boolean);
  return parts.length ? h("p", { class: "mission-you" }, `You so far: ${parts.join(", ")}`) : null;
}

function monthCard(st) {
  if (!st.area) {
    return h("section", { class: "mission" },
      h("small", { class: "mission-kicker" }, "No mission right now"),
      h("p", { class: "mission-why" }, st.next ? `The next one, ${st.next.name} (${st.next.area}), starts on ${dayMonth(st.next.start)}.` : "The team is picking the next area."));
  }
  const m = st.area;
  return h("section", { class: "mission" },
    h("div", { class: "mission-top" },
      h("small", { class: "mission-kicker" }, "This month's mission"),
      h("span", { class: "mission-days" }, icon("clock"), m.days_left <= 1 ? "Last day" : `${m.days_left} days left`)),
    h("h2", { class: "mission-name" }, `${m.flag} ${m.name}`),
    h("p", { class: "mission-area" }, `${m.area} · until ${dayMonth(m.end)}`),
    m.why.map((w) => h("p", { class: "mission-why" }, w)),
    tallies(st.progress),
    progressBar(st.progress),
    h("p", { class: "mission-stats" }, progressLine(st.progress)),
    youLine(st.yours),
    h("p", { class: "mission-next" },
      st.next
        ? `On ${dayMonth(st.next.start)} the mission moves to ${st.next.name} (${st.next.area}). Until then, all eyes here.`
        : "A new area every month: for a few weeks, all eyes on one place."));
}

// The explore edition: areas the researchers' rule picked, to choose from

function renderExplore() {
  const areas = S.state.areas;
  const regions = [REGION_ALL, ...new Set(areas.map((a) => a.area.region))];
  S.region = regions.includes(S.region) ? S.region : REGION_ALL;
  const shown = areas
    .filter((a) => S.region === REGION_ALL || a.area.region === S.region)
    // Fewest eyes first: the areas nobody has searched yet are the ones the team needs.
    .sort((a, b) => a.progress.looked - b.progress.looked || a.progress.players - b.progress.players);
  fill($("#explore-panel"),
    h("p", { class: "muted small explore-lead" },
      "Places where our model found a few farms, in regions where the building data it starts from is thinnest. Where there are some, there are probably more it missed."),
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

function areaCard({ area: a, progress: p, yours: y }) {
  return h("button", { class: "area-card", onclick: () => startRound(a.id), "aria-label": `Explore ${a.name}` },
    h("span", { class: "area-thumb" }, areaThumb(a)),
    h("span", { class: "area-text" },
      h("b", { class: "area-name" }, `${a.flag} ${a.name}`),
      a.why.map((w) => h("small", { class: "area-why" }, w)),
      h("small", { class: `area-stats${p.players ? "" : " fresh"}` },
        [`${plural(p.sites, "site")} on the map`,
          p.players ? `${percent(p.looked)} looked at` : "nobody has looked yet",
          p.found ? plural(p.found, "missed farm") : null,
          y.checked || y.pins ? "you've been here" : null].filter(Boolean).join(" · "))),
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
  Object.assign(S, { phase: "map", movesLeft: S.round.moves, points: 0, history: [], sel: null, draft: null });
  S.looked = new Map(S.round.looked.map(([x, y, n]) => [`${x},${y}`, n]));
  S.mine = new Set();
  sheet.hide();
  hideSheet();
  closeKinds();
  $("#score-n").textContent = "0";
  setStreak(0);
  $("#where").textContent = `${S.round.area.flag} ${S.round.area.name}`;
  $("#progress").replaceChildren(...Array.from({ length: S.round.moves }, () => h("i")));
  updateMoves();
  screen("play");
  buildMap();
  paintDevBar();
  if (S.round.newcomer) openHelp();
}

function buildMap() {
  const F = S.round.area.frame;
  S.frame = { ...F, K: 2 ** F.zmax };
  S.map?.remove();
  S.sites.clear();
  S.pins.clear();
  S.reticle = null;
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

  for (const site of S.round.sites) {
    const marker = L.marker(toLL(site.at), { icon: siteIcon(site), keyboard: false, riseOnHover: true })
      .on("click", () => openSite(site))
      .addTo(map);
    S.sites.set(site.cid, { site, marker });
  }
  for (const f of S.round.found) {
    L.marker(toLL(f.at), { icon: L.divIcon({ className: "pt", html: `<span class="found">${icon("star").outerHTML}</span>`, iconSize: [34, 34] }), keyboard: false })
      .on("click", () => openFound(f))
      .addTo(map);
  }
  for (const pin of S.round.pins) addPin(pin);
  S.coverage = L.layerGroup().addTo(map);
  drawCoverage();
  map.on("click", onMapTap);
  map.on("zoomend", onZoom);
  map.on("movestart", () => {
    $("#map-bar").classList.add("quiet");
    clearTimeout(S.lookTimer);
  });
  map.on("moveend", () => {
    $("#map-bar").classList.remove("quiet");
    if (S.map.getZoom() >= S.frame.look_z) S.lookTimer = setTimeout(reportLooks, LOOK_MS);
  });
  map.fitBounds(area, { animate: false });
  onZoom();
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
      S.looked.set(key, (S.looked.get(key) || 0) + 1);
      fresh.push([tx, ty]);
    }
  }
  if (!fresh.length) return;
  drawCoverage();
  api(`/api/games/${GAME}/rounds/${S.round.round_id}/looks`, { player_id: player().id, tiles: fresh }).catch(() => {});
}

/** Shade the tiles someone looked at closely (shown when zoomed out: the searched part of the area). */
function drawCoverage() {
  S.coverage.clearLayers();
  const t = LOOK_PX();
  const rings = [...S.looked.keys()].map((key) => {
    const [tx, ty] = key.split(",").map(Number);
    return [toLL([tx * t, ty * t]), toLL([(tx + 1) * t, ty * t]), toLL([(tx + 1) * t, (ty + 1) * t]), toLL([tx * t, (ty + 1) * t])];
  });
  if (rings.length) L.polygon(rings, { className: "looked", stroke: false, interactive: false }).addTo(S.coverage);
}

function lookedShare() {
  const [[x0, y0], [x1, y1]] = S.frame.bounds;
  const t = LOOK_PX();
  const total = (Math.floor(x1 / t) - Math.floor(x0 / t) + 1) * (Math.floor(y1 / t) - Math.floor(y0 / t) + 1);
  return S.looked.size / total;
}

function siteIcon(site) {
  const mark = site.state === "yours" ? { farm: "check", not_farm: "x", unsure: "question" }[site.answer] : null;
  const tone = site.answer === "not_farm" ? "not" : site.answer;
  return L.divIcon({
    className: "pt",
    html: `<span class="site s-${site.state}${site.answer ? ` a-${tone}` : ""}">${mark ? icon(mark).outerHTML : ""}</span>`,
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

function onZoom() {
  const z = S.map.getZoom();
  const el = S.map.getContainer();
  el.dataset.z = z < 13 ? "far" : z < PIN_ZOOM ? "mid" : "near";
  el.classList.toggle("show-looked", z < S.frame.look_z);
  el.style.setProperty("--reticle", `${RETICLE_M / mpp(z)}px`);
  $("#zoom-in").disabled = z >= S.frame.zmax;
  $("#zoom-out").disabled = z <= S.frame.zmin;
  paintBar();
}

/** The line along the bottom of the map: what to do now. */
function paintBar() {
  const bar = $("#map-bar");
  bar.hidden = S.phase !== "map";
  if (bar.hidden) return;
  const moves = plural(S.movesLeft, "move");
  bar.replaceChildren(h("b", {}, `${moves} left`), " · ",
    S.map.getZoom() < PIN_ZOOM
      ? `Tap a dot to check it, or zoom in where nobody looked yet (${percent(lookedShare())} of the area is shaded: searched).`
      : "Tap a dot to check it. A farm with no dot? Tap it to pin it.");
}

function updateMoves() {
  const used = S.round.moves - S.movesLeft;
  const segs = $("#progress").children;
  for (let k = 0; k < segs.length; k++) segs[k].className = k < used ? "done" : k === used ? "now" : "";
  $("#progress").setAttribute("aria-valuenow", String(used));
  $("#progress").setAttribute("aria-valuemax", String(S.round.moves));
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
  S.movesLeft = res.moves_left;
  updateMoves();
}

/** Centre a spot in the part of the map the sheet leaves free. */
function focusOn(at, zoom = Math.max(S.map.getZoom(), SITE_ZOOM)) {
  const box = S.map.getContainer().getBoundingClientRect();
  const sheetTop = Math.min(...["#sheet", "#kinds"].map((s) => $(s)).filter((el) => !el.hidden).map((el) => el.getBoundingClientRect().top), box.bottom);
  const hidden = Math.max(0, box.bottom - sheetTop);
  const target = S.map.unproject(S.map.project(toLL(at), zoom).add([0, hidden / 2]), zoom);
  S.map.flyTo(target, zoom, { duration: 0.45 });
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
// The sheet: a site to check, a spot to pin, a pin or a found farm

function showSheet(...content) {
  const el = $("#sheet");
  el.replaceChildren(h("div", { class: "sheet-panel" }, content));
  el.hidden = false;
  paintBar();
}

function hideSheet() {
  $("#sheet").hidden = true;
  $("#sheet").replaceChildren();
}

function sheetHead(title, sub) {
  return h("div", { class: "sheet-head" },
    h("div", {}, h("h2", {}, title), sub ? h("p", { class: "muted small" }, sub) : null),
    h("button", { class: "icon-btn small", "aria-label": "Close (Esc)", onclick: backToMap }, icon("x")));
}

/** Close whatever is open and go back to looking around the map. */
function backToMap() {
  if (["site", "spot", "draft", "kinds"].includes(S.phase)) resetToMap();
}

function resetToMap() {
  closeKinds();
  hideSheet();
  clearDraft();
  deselect();
  S.phase = "map";
  paintBar();
}

function openSite(site) {
  if (!["map", "site", "spot", "draft"].includes(S.phase)) return;
  if (S.movesLeft <= 0) return;
  clearDraft();
  select(S.sites.get(site.cid));
  S.phase = "site";
  S.shownAt = performance.now();
  if (site.state === "yours") {
    showSheet(sheetHead("You checked this site", `Your answer: ${answerLabel(site.answer, null)}.`),
      h("button", { class: "btn btn-ghost btn-block", onclick: backToMap }, "Back to the map"));
  } else {
    showSheet(
      sheetHead("Is this an animal farm?",
        site.state === "cleared" ? "3 players checked this one already. The white dots need you more." : null),
      h("div", { class: "actions" },
        h("button", { class: "act act-not", "aria-label": "Not a farm (left arrow)", onclick: () => chooseSite("not_farm") }, icon("x"), h("small", {}, "Not a farm")),
        h("button", { class: "act act-unsure", "aria-label": "Not sure (up arrow)", onclick: () => chooseSite("unsure") }, icon("question"), h("small", {}, "Not sure")),
        h("button", { class: "act act-farm", "aria-label": "Farm (right arrow)", onclick: () => chooseSite("farm") }, icon("check"), h("small", {}, "Farm"))));
    if (S.peek) showPeek();
  }
  focusOn(site.at);
}

function openFound(f) {
  if (!["map", "site", "spot", "draft"].includes(S.phase)) return;
  backToMap();
  S.phase = "spot";
  showSheet(sheetHead("A farm the map missed", `${f.players} players found it on their own${f.kind ? `: ${FARM_OF[f.kind]}` : ""}. It goes to our team.`),
    h("button", { class: "btn btn-ghost btn-block", onclick: backToMap }, "Back to the map"));
}

function openPin(pin) {
  if (!["map", "site", "spot", "draft"].includes(S.phase)) return;
  backToMap();
  S.phase = "spot";
  showSheet(
    sheetHead("Your pin", `${pin.kind && pin.kind !== "unsure" ? `${FARM_OF[pin.kind][0].toUpperCase()}${FARM_OF[pin.kind].slice(1)}. ` : ""}${pin.found
      ? "Other players found it too: it is a confirmed missed farm."
      : "It goes on the map once other players find it on their own."}`),
    askBlock(pin),
    h("button", { class: "btn btn-ghost btn-block", onclick: backToMap }, "Back to the map"));
  focusOn(pin.at, Math.max(S.map.getZoom(), PIN_ZOOM));
}

function onMapTap(e) {
  if (S.phase === "feedback") return sheet.close();
  if (["site", "spot", "draft", "kinds"].includes(S.phase)) return backToMap();
  if (S.phase !== "map" || S.movesLeft <= 0) return;
  const at = toAt(e.latlng);
  if (S.map.getZoom() < PIN_ZOOM) {
    S.map.setZoomAround(e.latlng, Math.min(S.map.getZoom() + 2, PIN_ZOOM));
    return;
  }
  if (!inside(at)) return toast("That is outside this area");
  const near = [...S.sites.values()].find((s) => metres(s.site.at, at) < NEAR_SITE_M);
  if (near) return openSite(near.site);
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
      h("button", { class: "btn btn-ghost", onclick: backToMap }, "Cancel"),
      h("button", { class: "btn btn-primary", onclick: () => openKinds("pin") }, icon("pin"), "Pin a farm here")));
  focusOn(at, S.map.getZoom());
}

function clearDraft() {
  S.draft?.marker.remove();
  S.draft = null;
}

// ------------------------------------------------------------------------------------------------
// Answers: checking a site, pinning a farm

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
  const site = S.sel?.site;
  resetToMap();
  if (site) openSite(site);
}

async function commitVote(answer, kind) {
  const entry = S.sel;
  const site = entry.site;
  closeKinds();
  hideSheet();
  S.phase = "wait";
  buzz(12);
  const zoom = Math.max(15, Math.min(18, Math.round(S.map.getZoom())));
  let res;
  try {
    res = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/votes`, {
      player_id: player().id, cid: site.cid, answer, kind, ms: Math.round(performance.now() - S.shownAt),
    });
  } catch (e) {
    toast(e.message, "bad");
    return resetToMap();
  }
  S.history.push({ cid: site.cid, before: site.state });
  Object.assign(site, { state: "yours", answer });
  refreshSite(site);
  entry.marker.getElement()?.classList.add("selected");
  addScore(res);
  const d = describe(res);
  if (d.tone.startsWith("flag")) buzz([10, 50, 10]);
  sheet.show(d, {
    thumb: spotThumb(site.at, zoom),
    mark: answerMark(answer),
    you: `You: ${answerLabel(answer, kind)}`,
    points: res.points,
    short: isShort(S.level, S.fbMode),
    next: S.movesLeft ? "Back to the map" : "See results",
    onWhy: () => openWhy(site, res, { game: GAME, attribution: S.config.attribution }),
  });
  S.phase = "feedback";
  paintDevBar();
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
    return resetToMap();
  }
  clearDraft();
  addPin(res.pin);
  S.history.push({ pin_id: res.pin.id });
  addScore(res);
  const c = res.cluster;
  const more = c.needed - c.players;
  sheet.show({
    tone: c.confirmed ? "good" : "pin",
    icon: "pin",
    title: c.confirmed ? "Missed farm confirmed" : "Farm pinned",
    line: c.confirmed
      ? `${c.players} players found this farm on their own. It goes on the map, and to our team.`
      : c.players > 1
        ? `Another player pinned a farm here too. ${more === 1 ? "One more" : `${more} more`}, and it goes on the map.`
        : `When ${more === 1 ? "one more player finds" : `${more} more players find`} it on their own, it goes on the map and you get 150 points.`,
  }, {
    thumb: spotThumb(at, Math.max(15, Math.min(18, Math.round(S.map.getZoom())))),
    mark: answerMark("pin"),
    you: `You: ${kind && kind !== "unsure" ? `Farm · ${kind === "cattle" ? "cows" : kind}` : "Farm"}`,
    points: res.points,
    next: S.movesLeft ? "Back to the map" : "See results",
    extra: askBlock(res.pin, () => sheet.pause()),
  });
  if (c.confirmed) confetti(60);
  S.phase = "feedback";
  paintDevBar();
}

/** "Ask the model": the pin goes to the model, which reads fresh Sentinel-2 images of the spot. */
function askBlock(pin, onStart) {
  const box = h("div", { class: "ask" });
  const result = (r) => {
    const yes = r.model.is_farm;
    box.replaceChildren(h("div", { class: `ask-result ${yes ? "yes" : "no"}` },
      h("span", { class: "ask-icon" }, icon(yes ? "check" : "x")),
      h("div", {},
        h("b", {}, `The model thinks: ${yes ? "a farm" : "not a farm"}`),
        h("p", {}, yes ? "Your eyes and the model agree." : "Your pin still counts: other players decide."),
        r.model.source === "test" ? h("small", {}, "Test answer: the live model isn't connected yet.") : null)));
  };
  if (pin.model) {
    result({ model: pin.model });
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
      result(r);
    } catch (e) {
      box.replaceChildren(h("p", { class: "muted small" }, `The model didn't answer (${e.message}). Try again later from your pin.`));
    } finally {
      clearTimeout(later);
    }
  };
  box.append(
    h("button", { class: "btn ask-btn", onclick: ask }, icon("model"), "Ask the model about it"),
    h("small", { class: "muted" }, "It reads the latest Sentinel-2 images of this spot. Free, no move used."));
  return box;
}

/** The feedback is closed: back to the map, or the results when the moves are used up. */
function afterFeedback() {
  deselect();
  if (S.movesLeft <= 0) {
    S.phase = "done";
    setTimeout(finish, 250);
  } else {
    S.phase = "map";
    paintBar();
  }
}

// ------------------------------------------------------------------------------------------------
// Developer access

function paintDevBar() {
  dev.paint({ canUndo: S.history.length > 0, peek: S.peek, short: isShort(S.level, S.fbMode) });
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

/** Take back the last check or pin, points and move included. */
async function undo() {
  if (!S.dev || !S.round || S.phase === "done" || S.phase === "wait") return;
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
  }
  sheet.hide();
  resetToMap();
  addScore({ ...out, points: 0 });
  paintDevBar();
}

// ------------------------------------------------------------------------------------------------
// Help and the end of a round

function legendRow(sample, text) {
  return h("li", {}, h("span", { class: "legend-sample" }, sample), h("span", {}, text));
}

function openHelp() {
  const dot = (cls, mark) => h("span", { class: `site ${cls}`, html: mark ? icon(mark).outerHTML : "" });
  const m = modal({
    title: "How it works",
    className: "mission-help",
    content: [
      h("ul", { class: "legend" },
        legendRow(dot("s-open"), "A site the model looked at. Tap it: farm or not?"),
        legendRow(dot("s-cleared"), "3 players checked it already: the white dots need you more"),
        legendRow(dot("s-yours a-farm", "check"), "Your answers"),
        legendRow(h("span", { class: "pin" }, icon("pin")), "Your pins: farms you found with no dot"),
        legendRow(h("span", { class: "found" }, icon("star")), "Missed farms several players found"),
        legendRow(h("span", { class: "looked-sample" }), "Shaded when zoomed out: looked at closely by players. Search where it isn't")),
      h("p", {}, `A round has ${S.round?.moves || S.state?.moves} moves: checking a site or pinning a farm is one. Asking the model about a pin is free.`),
      h("p", { class: "muted" },
        `Nobody sees your pins. When ${S.round?.confirm_players || S.state?.confirm_players} players pin the same farm on their own, it goes on the map for everyone and to our team.`),
    ],
    actions: [h("button", { class: "btn btn-primary", onclick: () => m.close() }, "Got it")],
  });
}

async function finish() {
  let s;
  try {
    s = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/finish`, { player_id: player().id });
  } catch (e) {
    toast(e.message, "bad");
    return;
  }
  S.level = s.profile.level.level;
  notifyHost("round_complete", {
    game: GAME,
    edition: S.edition,
    area: s.area.id,
    region: s.area.iso3,
    points: s.points,
    sites: s.sites,
    pins: s.pins,
    flagged: s.flagged,
    accuracy: s.records_seen ? s.records_matched / s.records_seen : null,
    streak: s.streak,
    badges: s.badges.map((b) => b.id),
  });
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
      h("small", { class: "mission-kicker" }, m.kind === "month" ? `This month: ${m.name}` : `Explore: ${m.name}`),
      tallies(p),
      progressBar(p),
      h("p", { class: "mission-stats" }, progressLine(p)),
      h("p", { class: "mission-you" }, `This round: ${[
        s.sites && `${plural(s.sites, "site")} checked`,
        s.pins && `${plural(s.pins, "farm")} pinned`,
        s.looked && `${plural(s.looked, "square")} of the map looked at closely`,
      ].filter(Boolean).join(", ")}.`)),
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

// ------------------------------------------------------------------------------------------------
// Wiring

$("#kinds").append(kindGrid(pickKind));
$("#btn-kind-back").onclick = kindBack;
$("#btn-start").onclick = () => startRound();
$("#btn-help").onclick = openHelp;
$("#zoom-in").onclick = () => S.map?.zoomIn(1);
$("#zoom-out").onclick = () => S.map?.zoomOut(1);
$("#zoom-all").onclick = () => S.map?.flyToBounds(L.latLngBounds(S.frame.bounds.map(toLL)), { duration: 0.5 });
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
  const keys = {
    feedback: { Enter: () => sheet.close(), " ": () => sheet.close(), Escape: () => sheet.close() },
    kinds: { Escape: kindBack, ArrowLeft: kindBack },
    site: { ArrowRight: () => chooseSite("farm"), ArrowLeft: () => chooseSite("not_farm"), ArrowUp: () => chooseSite("unsure"), Escape: backToMap },
    draft: { Enter: () => openKinds("pin"), Escape: backToMap },
    spot: { Escape: backToMap },
    map: { "+": () => S.map.zoomIn(), "=": () => S.map.zoomIn(), "-": () => S.map.zoomOut(), g: () => openGuide() },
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

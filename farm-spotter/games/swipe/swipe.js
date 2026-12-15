// Farm or Not? Swipe right for an animal farm, left for not one, up for not sure.
//
// Rules and scoring live on the server (server/games/swipe.py); this file is the deck, its gestures
// and the editions. The game shell (start and end screens, feedback sheet, kind picker, developer
// access) is shared with every game: ../../shared/game.js and ../../shared/answers.js.
//
// Two editions, one game: "local" keeps every round in the community's own country (the platform
// passes ?region=BR, or the player picks it), "focus" plays the project's focus region (?edition=focus).
//
// The next site stays blurred until it is its turn: behind the card being swiped, and on top while
// the feedback about the last answer is open. Closing the feedback (Next, a swipe or a tap on the
// blurred site, a key) shows it; it never answers it.
//
// A card is a frame around the photo: dragging the frame answers, dragging inside the photo looks
// around (pinch or wheel to zoom, "Back to the site" or a double tap to centre). With a mouse, the
// buttons and the arrow keys are the way to answer.

import { FeedbackSheet, answerLabel, answerMark, describe, isShort, kindForKey, kindGrid, openWhy } from "../../shared/answers.js";
import { api, getConfig } from "../../shared/api.js";
import { openGuide } from "../../shared/guide.js";
import { icon } from "../../shared/icons.js";
import {
  animalsBlock, buzz, confirmLeave, devBar, endFooter, endHero, fill, goalRing, meChip, miniBoard, modelCard,
  peekAt, screen, startDev, startNotices, stat, wireShell,
} from "../../shared/game.js";
import { applyHost, ensurePlayer, hostParams, notifyHost, player } from "../../shared/player.js";
import { SatView } from "../../shared/satview.js";
import { $, bump, confetti, countUp, fmt, h, isDialogOpen, modal, recall, remember, toast } from "../../shared/ui.js";

const GAME = "swipe";
const REGION_KEY = "farmspotter.region";

const S = {
  config: null,
  regions: null, // {focus, regions}
  edition: "local",
  local: null, // the local edition's region: a region, "world", or null (not chosen yet)
  localFixed: false, // the platform set it
  round: null,
  i: 0,
  top: null,
  next: null,
  // card: the top site takes answers · kinds: the kind sheet is open · wait: the answer is on its way
  // feedback: the feedback sheet is open · done: the round is over
  phase: "idle",
  shownAt: 0,
  points: 0,
  pending: Promise.resolve(),
  history: [], // answered sites, for developer undo: [{i, cid}]
  hintShown: false,
  level: 1,
  dev: null, // the developer key, once the server accepted it
  peek: false,
  fbMode: null, // developer override: "full" | "short"; null = by level
};

const deck = $("#deck");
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
// Start screen

async function boot() {
  applyHost();
  wireShell();
  S.edition = new URLSearchParams(location.search).get("edition") === "focus" ? "focus" : "local";
  [S.config, S.regions] = await Promise.all([getConfig(), api("/api/regions")]);
  resolveLocal();
  const { player: me, confirmations } = await ensurePlayer();
  S.level = me.level.level;
  S.dev = await startDev(me);
  if (S.dev) $("#dev-slot").replaceChildren(dev.el);
  renderStart(me, confirmations);
}

function renderStart(me, confirmations) {
  meChip($("#me"), me, (out) => renderStart(out.player, out.confirmations));
  $("#crew-name").textContent = me.community;
  renderEditions();
  api("/api/model")
    .then((m) => {
      $("#model-card").replaceChildren(...modelCard(m, me));
      $("#model-card").hidden = false;
    })
    .catch(() => {});
  $("#notices").replaceChildren(...startNotices(me, confirmations, S.dev));
  $("#goal").replaceChildren(goalRing(me.today_sites || 0, S.config.round_size));
  $("#btn-start").textContent = me.played_today ? "Play another round" : "Start today's round";
  screen("start");
  miniBoard($("#mini-board"), me);
}

async function backToStart() {
  const out = await ensurePlayer();
  renderStart(out.player, out.confirmations);
}

// ------------------------------------------------------------------------------------------------
// Editions and regions

function findRegion(code) {
  const c = String(code || "").toUpperCase();
  return S.regions.regions.find((r) => r.iso3 === c || r.iso2 === c) || null;
}

/** The local edition's region: the platform's, else the player's earlier pick. */
function resolveLocal() {
  const fixed = findRegion(hostParams().region);
  if (fixed) {
    S.local = fixed;
    S.localFixed = true;
    return;
  }
  const saved = recall(REGION_KEY);
  S.local = saved === "world" ? "world" : findRegion(saved);
}

/** The region the current edition plays: a region, "world", or null when the player must pick one. */
function playRegion() {
  return S.edition === "focus" ? S.regions.focus : S.local;
}

function regionName(r) {
  return r && r !== "world" ? r.name : null;
}

function renderEditions() {
  const focus = S.regions.focus;
  const loc = S.local;
  // Tapping the chosen local tab again opens the region picker; the chevron says so.
  const changeable = S.edition === "local" && !S.localFixed && !!loc;
  const tab = (edition, mark, name, sub, more) =>
    h("button", {
      class: `edition${S.edition === edition ? " on" : ""}`,
      role: "tab",
      "aria-selected": String(S.edition === edition),
      "aria-label": more ? `${name}, ${sub}: change region` : null,
      onclick: () => pickEdition(edition),
    },
    h("span", { class: "ed-mark" }, mark),
    h("span", { class: "ed-text" }, h("b", {}, name), h("small", {}, sub)),
    more ? icon("down", "ed-change") : null);
  const tabs = [tab("local", loc && loc !== "world" ? loc.flag : icon("globe"),
    loc === "world" ? "Whole world" : loc ? loc.name : "Pick a region", "Your region", changeable)];
  if (focus) tabs.push(tab("focus", focus.flag, focus.name, "Project focus"));
  $("#editions").replaceChildren(...tabs);

  const where = regionName(playRegion());
  $("#lead").textContent = S.edition === "focus"
    ? `Our focus region. Help our machine learning model find animal farms in ${where}.`
    : where
      ? `Help our machine learning model find animal farms in ${where}.`
      : "Help our machine learning model find animal farms on satellite images.";
  $("#round-note").textContent =
    `${S.config.round_size} sites${where ? ` in ${where}` : ""}. A few are from our records, the rest are new to us.`;
}

function pickEdition(edition) {
  if (edition === S.edition && edition === "local" && !S.localFixed) return openRegionPicker();
  S.edition = edition;
  const q = new URLSearchParams(location.search);
  if (edition === "focus") q.set("edition", "focus");
  else q.delete("edition");
  history.replaceState(null, "", `${location.pathname}${q.toString() ? `?${q}` : ""}`);
  renderEditions();
  if (edition === "local" && !S.local) openRegionPicker();
}

function openRegionPicker(then) {
  const choose = (r) => {
    S.local = r;
    remember(REGION_KEY, r === "world" ? "world" : r.iso3);
    m.close();
    renderEditions();
    then?.();
  };
  const row = (mark, name, sub, r) =>
    h("button", { class: `region-row${S.local === r ? " on" : ""}`, onclick: () => choose(r) },
      h("span", { class: "ed-mark" }, mark), h("b", {}, name), h("small", {}, sub));
  const m = modal({
    title: "Your region",
    content: [
      h("p", { class: "muted" }, "Every site in a round comes from here. Your community's platform can set it for you."),
      h("div", { class: "region-list" },
        S.regions.regions.map((r) => row(r.flag, r.name, `${fmt(r.sites)} sites`, r)),
        row(icon("globe"), "Whole world", "a mix of countries", "world")),
    ],
  });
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
  if (S.peek && S.phase === "card") showPeek(S.top);
  if (!S.peek) deck.querySelectorAll(".dev-peek").forEach((el) => el.remove());
}

async function showPeek(top) {
  if (!top || top.el.querySelector(".dev-peek")) return;
  try {
    const el = await peekAt(top.card.cid, S.dev);
    if (S.top === top && S.peek) top.el.append(el);
  } catch (e) {
    toast(e.message, "bad");
  }
}

/** Take back the last answer and show its site again; repeat to walk back to the first one. */
async function undo() {
  if (!S.dev || !S.round || S.phase === "done") return;
  if (S.phase === "wait") await S.pending;
  const last = S.history[S.history.length - 1];
  if (!last) return toast("This is the first site");
  let out;
  try {
    out = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/undo`, { player_id: player().id, dev_key: S.dev, cid: last.cid });
  } catch (e) {
    return toast(e.message, "bad");
  }
  S.history.pop();
  sheet.hide();
  closeKinds();
  for (const c of [S.top, S.next]) {
    if (c) {
      c.sv.destroy();
      c.el.remove();
    }
  }
  S.top = S.next = null;
  S.i = last.i;
  countUp($("#score-n"), S.points, out.round_points, 300);
  S.points = out.round_points;
  setStreak(out.streak);
  promote();
  $("#actions").classList.remove("hidden-under");
  paintDevBar();
}

// ------------------------------------------------------------------------------------------------
// The round

async function startRound() {
  if (S.edition === "local" && !S.local) return openRegionPicker(startRound);
  const btn = $("#btn-start");
  btn.disabled = true;
  const region = playRegion();
  try {
    S.round = await api(`/api/games/${GAME}/rounds`, {
      player_id: player().id,
      edition: S.edition,
      region: S.edition === "local" ? (region === "world" ? "world" : region.iso3) : undefined,
    });
  } catch (e) {
    toast(e.message, "bad");
    return;
  } finally {
    btn.disabled = false;
  }
  Object.assign(S, { i: 0, points: 0, phase: "idle", pending: Promise.resolve(), top: null, next: null, history: [] });
  deck.querySelectorAll(".card").forEach((c) => c.remove());
  sheet.hide();
  $("#actions").classList.remove("hidden-under");
  $("#score-n").textContent = "0";
  setStreak(0);
  $("#progress").replaceChildren(...S.round.cards.map(() => h("i")));
  screen("play");
  S.hintShown = !S.round.newcomer;
  promote();
  paintDevBar();
}

function updateProgress() {
  const segs = $("#progress").children;
  for (let k = 0; k < segs.length; k++) segs[k].className = k < S.i ? "done" : k === S.i ? "now" : "";
  $("#progress").setAttribute("aria-valuenow", String(S.i));
  $("#progress").setAttribute("aria-valuemax", String(S.round.cards.length));
}

function makeCard(card) {
  const sv = new SatView(card, { attribution: S.config.attribution, pan: true });
  const el = h("div", { class: "card", "aria-label": `Satellite image of a site in ${card.country}` },
    sv.el,
    h("div", { class: "card-top" },
      h("span", { class: "chip glass" }, `${card.flag} ${card.country}`),
      card.tutorial ? h("span", { class: "chip glass practice" }, "Practice") : null),
    h("div", { class: "card-grip", "aria-hidden": "true" },
      h("span", {}, icon("left"), "Not a farm"), h("i"), h("span", {}, "Farm", icon("right"))),
    h("div", { class: "stamp stamp-farm" }, "Farm"),
    h("div", { class: "stamp stamp-not" }, "Not a farm"),
    h("div", { class: "stamp stamp-unsure" }, "Not sure"));
  return { el, sv, card };
}

/** Put the next site on top. A veiled site waits, blurred, behind the feedback sheet. */
function promote({ veiled = false } = {}) {
  S.top = S.next || makeCard(S.round.cards[S.i]);
  S.top.el.classList.remove("next");
  S.top.el.classList.add("top");
  S.top.el.classList.toggle("veiled", veiled);
  deck.classList.toggle("waiting", veiled);
  if (!S.top.el.isConnected) deck.append(S.top.el);
  bindDrag(S.top);
  const nxt = S.round.cards[S.i + 1];
  S.next = nxt ? makeCard(nxt) : null;
  if (S.next) {
    S.next.el.classList.add("next");
    deck.insertBefore(S.next.el, S.top.el);
  }
  const later = S.round.cards[S.i + 2];
  if (later) SatView.preload(later, deck.clientWidth, deck.clientHeight);
  if (!S.hintShown) {
    S.top.el.classList.add("hinting");
    S.hintShown = true;
  }
  updateProgress();
  if (!veiled) reveal();
}

function reveal() {
  S.top.el.classList.remove("veiled");
  deck.classList.remove("waiting");
  S.phase = "card";
  S.shownAt = performance.now();
  if (S.peek) showPeek(S.top);
}

function bindDrag(top) {
  const el = top.el;
  let start = null;
  el.addEventListener("pointerdown", (e) => {
    if (S.phase !== "card" || S.top !== top || e.button > 0 || e.target.closest(".sat-controls")) return;
    start = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    el.setPointerCapture(e.pointerId);
    el.classList.add("dragging");
    el.classList.remove("hinting");
  });
  el.addEventListener("pointermove", (e) => {
    if (start && e.pointerId === start.id) tilt(el, e.clientX - start.x, e.clientY - start.y);
  });
  el.addEventListener("pointerup", (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dt = Math.max(1, performance.now() - start.t);
    start = null;
    el.classList.remove("dragging");
    const th = Math.min(110, el.clientWidth * 0.26);
    const vx = dx / dt, vy = dy / dt;
    if (dx > th || (vx > 0.5 && dx > 36)) return choose("farm");
    if (dx < -th || (vx < -0.5 && dx < -36)) return choose("not_farm");
    if ((-dy > th || (vy < -0.5 && dy < -36)) && Math.abs(dy) > Math.abs(dx)) return choose("unsure");
    tilt(el, 0, 0);
  });
  el.addEventListener("pointercancel", () => {
    if (!start) return;
    start = null;
    el.classList.remove("dragging");
    tilt(el, 0, 0);
  });
}

function tilt(el, dx, dy) {
  el.style.transform = dx || dy ? `translate(${dx}px, ${dy}px) rotate(${dx * 0.06}deg)` : "";
  const k = (v) => Math.max(0, Math.min(1, v / 110)).toFixed(3);
  const vertical = Math.abs(dy) > Math.abs(dx);
  el.style.setProperty("--farm-o", vertical ? 0 : k(dx));
  el.style.setProperty("--not-o", vertical ? 0 : k(-dx));
  el.style.setProperty("--unsure-o", vertical ? k(-dy) : 0);
}

function choose(answer) {
  if (S.phase !== "card") return;
  if (answer === "farm") return openKinds();
  commit(answer, null);
}

function openKinds() {
  S.phase = "kinds";
  tilt(S.top.el, 0, 0);
  S.top.el.classList.add("pick-farm");
  $("#kinds").hidden = false;
  $("#actions").classList.add("hidden-under");
  buzz(8);
}

function closeKinds() {
  if (S.phase === "kinds") S.phase = "card";
  $("#kinds").hidden = true;
  $("#actions").classList.remove("hidden-under");
  S.top?.el.classList.remove("pick-farm");
}

function commit(answer, kind) {
  if (S.phase !== "card" && S.phase !== "kinds") return;
  closeKinds();
  S.phase = "wait";
  buzz(12);
  const top = S.top;
  const card = top.card;
  const zoom = top.sv.z;
  const ms = Math.round(performance.now() - S.shownAt);
  const dir = { farm: "right", not_farm: "left", unsure: "up" }[answer];
  top.el.querySelector(".dev-peek")?.remove();
  top.el.style.setProperty(`--${answer === "not_farm" ? "not" : answer}-o`, 1);
  top.el.style.transform = "";
  top.el.classList.add(`fly-${dir}`);
  setTimeout(() => {
    top.sv.destroy();
    top.el.remove();
  }, 420);

  S.history.push({ i: S.i, cid: card.cid });
  const req = api(`/api/games/${GAME}/rounds/${S.round.round_id}/votes`, {
    player_id: player().id, cid: card.cid, answer, kind, ms,
  });
  S.i += 1;
  if (S.i < S.round.cards.length) promote({ veiled: true });
  else {
    S.top = null;
    updateProgress();
  }
  $("#actions").classList.add("hidden-under");
  S.pending = req
    .then((res) => showFeedback(res, { card, answer, kind, zoom }))
    .catch((e) => {
      S.history.pop();
      toast(e.message || "Could not save that answer", "bad");
      afterFeedback();
    });
}

function setStreak(n) {
  const el = $("#streak");
  el.hidden = n < 2;
  el.querySelector("b").textContent = n;
  if (n >= 2) bump(el);
}

function showFeedback(res, { card, answer, kind, zoom }) {
  countUp($("#score-n"), S.points, res.round_points, 500);
  S.points = res.round_points;
  if (res.points) bump($("#score"));
  setStreak(res.streak);
  const d = describe(res);
  if (d.tone.startsWith("flag")) buzz([10, 50, 10]);
  const map = res.record?.map_url; // known sites only, when the server allows it (MAP_LINKS)
  sheet.show(d, {
    thumb: SatView.thumb(card, zoom, 60),
    mark: answerMark(answer),
    you: `You: ${answerLabel(answer, kind)}`,
    points: res.points,
    short: isShort(S.level, S.fbMode),
    next: S.top ? "Next site" : "See results",
    extra: map ? h("a", { class: "fb-link", href: map, target: "_blank", rel: "noopener noreferrer" }, icon("map"), "See it on Google Maps") : [],
    onWhy: () => openWhy(card, res, { game: GAME, attribution: S.config.attribution }),
  });
  S.phase = "feedback";
  paintDevBar();
}

/** The feedback is closed: show the next site (or the results). */
function afterFeedback() {
  if (S.top) {
    reveal();
    $("#actions").classList.remove("hidden-under");
  } else {
    S.phase = "done";
    setTimeout(finish, 250);
  }
}

// A swipe or tap on the blurred next site also closes the feedback (it never answers that site).
let deckPress = null;
deck.addEventListener("pointerdown", (e) => {
  if (S.phase === "feedback") deckPress = { id: e.pointerId };
});
deck.addEventListener("pointerup", (e) => {
  if (!deckPress || e.pointerId !== deckPress.id) return;
  deckPress = null;
  sheet.close();
});

// ------------------------------------------------------------------------------------------------
// The end of a round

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
    region: s.region?.iso3 || null,
    points: s.points,
    sites: s.sites,
    flagged: s.flagged,
    accuracy: s.records_seen ? s.records_matched / s.records_seen : null,
    streak: s.streak,
    badges: s.badges.map((b) => b.id),
  });
  renderEnd(s);
  screen("end");
  confetti(s.badges.length ? 120 : 70);
  countUp($("#end .end-points-n"), 0, s.points, 1100);
  if (s.animals.farms) countUp($("#end .end-animals"), 0, s.animals.animals, 1400);
}

/** "2 sites came back from earlier rounds. Both answers were the same." */
function repeatLine({ checked, same }) {
  const head = checked === 1 ? "1 site came back from an earlier round." : `${checked} sites came back from earlier rounds.`;
  if (checked === 1) return `${head} ${same ? "You gave the same answer." : "Your answer changed."}`;
  if (same === checked) return `${head} All answers were the same.`;
  return `${head} ${same ? `${same} of ${checked} answers were the same.` : "All answers changed."}`;
}

function renderEnd(s) {
  const m = s.model;
  fill($("#end-body"),
    endHero(s.region ? `${s.region.flag} ${s.region.name}` : null),
    animalsBlock(s.animals),
    h("div", { class: "stat-grid" },
      stat(s.sites, "sites checked"),
      stat(s.flagged, s.flagged === 1 ? "site flagged for review" : "sites flagged for review"),
      stat(s.records_seen ? `${s.records_matched}/${s.records_seen}` : "–", "match our records"),
      stat(s.best_run, "best run")),
    s.repeats.checked ? h("p", { class: "muted small center" }, repeatLine(s.repeats)) : null,
    h("div", { class: "model-card compact" },
      h("p", { class: "model-line" },
        h("b", {}, s.new_sites
          ? `Your ${s.new_sites} new vote${s.new_sites === 1 ? "" : "s"} go${s.new_sites === 1 ? "es" : ""} into model ${m.next_name}`
          : `Your answers help model ${m.next_name}`),
        `, expected ${m.next_update}.`,
        s.flagged ? ` Our team will check the ${s.flagged === 1 ? "site" : "sites"} you flagged.` : "")),
    endFooter(s, {
      note: s.new_sites ? "When other players confirm your calls, you get 60 points each." : null,
      again: () => startRound(),
      done: backToStart,
    }));
}

// ------------------------------------------------------------------------------------------------
// Wiring

$("#kinds").append(kindGrid((kind) => commit("farm", kind)));
$("#btn-kind-back").onclick = closeKinds;
$("#btn-start").onclick = startRound;
document.querySelectorAll("[data-answer]").forEach((b) => (b.onclick = () => choose(b.dataset.answer)));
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
  if (S.phase === "feedback") {
    if (["Enter", " ", "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Escape"].includes(e.key)) {
      e.preventDefault();
      sheet.close();
    }
    return;
  }
  if (S.phase === "kinds") {
    const kind = kindForKey(e.key);
    if (kind) commit("farm", kind);
    else if (e.key === "Escape" || e.key === "ArrowLeft") closeKinds();
    else return;
    e.preventDefault();
    return;
  }
  const keys = {
    ArrowRight: () => choose("farm"),
    ArrowLeft: () => choose("not_farm"),
    ArrowUp: () => choose("unsure"),
    "+": () => S.top?.sv.zoomIn(),
    "=": () => S.top?.sv.zoomIn(),
    "-": () => S.top?.sv.zoomOut(),
    s: () => S.top?.sv.toggleSurroundings(),
    c: () => S.top?.sv.centre(),
    m: () => S.top?.sv.toggleAi(),
    g: () => openGuide(),
  };
  const fn = keys[e.key];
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

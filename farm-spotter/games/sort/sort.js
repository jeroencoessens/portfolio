// Sort the Barns: four farms the model found, each into its bin (poultry, pigs, cows, not a farm, not
// sure), then check the board. The kind of farm is where the model is weakest, and the crowd's kinds
// on unknown sites are what this game collects. Rules and scoring: server/games/sort.py.
//
// Sorting works two ways, both on a phone: drag a farm onto a bin, or tap the farm, then the bin. The
// magnifier opens a farm large, with zoom and the bins under it. Nothing is final until "Check": the
// player can move farms between bins. After the check every farm shows what we know about it; tap one
// for the details (and "See why" where it differs from our records).

import { FeedbackSheet, describe, plain, openWhy } from "../../shared/answers.js";
import { api, getConfig } from "../../shared/api.js";
import { icon } from "../../shared/icons.js";
import {
  animalsBlock, buzz, confirmLeave, devBar, endFooter, endHero, fill, meChip, miniBoard, modelCard, peekAt, screen,
  startDev, startNotices, stat, wireShell,
} from "../../shared/game.js";
import { applyHost, ensurePlayer, notifyHost, player } from "../../shared/player.js";
import { SatView } from "../../shared/satview.js";
import { $, bump, confetti, countUp, h, isDialogOpen, modal, toast } from "../../shared/ui.js";

const GAME = "sort";
const BINS = [
  { id: "poultry", emoji: "🐔", label: "Poultry" },
  { id: "pigs", emoji: "🐖", label: "Pigs" },
  { id: "cattle", emoji: "🐄", label: "Cows" },
  { id: "not_farm", icon: "x", label: "Not a farm" },
  { id: "unsure", icon: "question", label: "Not sure" },
];
const BIN = Object.fromEntries(BINS.map((b) => [b.id, b]));

const S = {
  config: null,
  round: null,
  board: 0,
  tiles: [], // the board's farms: {card, el, sv, bin, result}
  selected: null,
  phase: "idle", // sort · wait · checked · done
  points: 0,
  level: 1,
  dev: null,
  peek: false,
};

const sheet = new FeedbackSheet($("#fb"), { onClose: nextBoard });
const dev = devBar({ onPeek: () => togglePeek() }); // no undo yet, and one feedback style (the board summary)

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
  renderStart(me, confirmations);
}

function renderStart(me, confirmations) {
  meChip($("#me"), me, (out) => renderStart(out.player, out.confirmations));
  $("#crew-name").textContent = me.community;
  $("#notices").replaceChildren(...startNotices(me, confirmations, S.dev));
  $("#btn-start").textContent = me.played_today ? "Play another round" : "Start today's round";
  api("/api/model")
    .then((m) => {
      $("#model-card").replaceChildren(...modelCard(m, me));
      $("#model-card").hidden = false;
    })
    .catch(() => {});
  screen("start");
  miniBoard($("#mini-board"), me);
}

async function backToStart() {
  const out = await ensurePlayer();
  renderStart(out.player, out.confirmations);
}

// ------------------------------------------------------------------------------------------------
// The round

async function startRound() {
  const btn = $("#btn-start");
  btn.disabled = true;
  try {
    S.round = await api(`/api/games/${GAME}/rounds`, { player_id: player().id });
  } catch (e) {
    toast(e.message, "bad");
    return;
  } finally {
    btn.disabled = false;
  }
  Object.assign(S, { board: 0, points: 0 });
  $("#score-n").textContent = "0";
  setStreak(0);
  $("#progress").replaceChildren(...S.round.boards.map(() => h("i")));
  screen("play");
  showBoard();
}

function showBoard() {
  S.tiles.forEach((t) => t.sv.destroy());
  S.selected = null;
  S.phase = "sort";
  const cards = S.round.boards[S.board];
  $("#prompt").textContent = S.round.newcomer && S.board === 0
    ? "Practice: all four are from our records"
    : `Board ${S.board + 1} of ${S.round.boards.length}: what kind of farm?`;
  S.tiles = cards.map((card) => {
    const sv = new SatView(card, { zoom: 17, controls: false, reticle: false });
    const t = { card, sv, bin: null, result: null };
    t.el = h("div", { class: "tile", tabindex: "0", "aria-label": `A farm in ${card.country}` },
      sv.el,
      h("span", { class: "tile-flag" }, card.flag),
      h("button", { class: "tile-look", "aria-label": "Look closer", onclick: (e) => {
        e.stopPropagation();
        openLook(t);
      } }, icon("search")),
      h("span", { class: "tile-bin" }));
    bindTile(t);
    return t;
  });
  $("#sort-board").replaceChildren(...S.tiles.map((t) => t.el));
  const segs = $("#progress").children;
  for (let k = 0; k < segs.length; k++) segs[k].className = k < S.board ? "done" : k === S.board ? "now" : "";
  $("#bins").hidden = false;
  paint();
  if (S.peek) S.tiles.forEach(showPeek);
}

/** Bins, tiles and the check button, from the state. */
function paint() {
  for (const t of S.tiles) {
    t.el.classList.toggle("selected", S.selected === t);
    t.el.classList.toggle("sorted", !!t.bin);
    const badge = t.el.querySelector(".tile-bin");
    const b = BIN[t.bin];
    badge.replaceChildren(...(b ? [b.emoji ? h("span", {}, b.emoji) : icon(b.icon), h("small", {}, b.label)] : []));
    badge.className = `tile-bin${b ? ` b-${b.id}` : ""}`;
  }
  $("#bins").querySelectorAll(".bin").forEach((el) => {
    const n = S.tiles.filter((t) => t.bin === el.dataset.bin).length;
    el.querySelector(".bin-n").textContent = n ? n : "";
    el.classList.toggle("ready", !!S.selected);
  });
  const left = S.tiles.filter((t) => !t.bin).length;
  const btn = $("#btn-check");
  btn.disabled = S.phase !== "sort" || left > 0;
  btn.textContent = S.phase !== "sort" ? "Checking…" : left ? `Sort ${left === S.tiles.length ? "all four farms" : `${left} more`}` : "Check the board";
  btn.hidden = S.phase === "checked";
}

function select(t) {
  if (S.phase !== "sort") return;
  S.selected = S.selected === t ? null : t;
  buzz(6);
  paint();
}

function sortInto(t, bin) {
  if (S.phase !== "sort" || !t) return;
  t.bin = bin;
  buzz(10);
  // Next unsorted farm is selected, so tap-tap-tap sorting flows.
  S.selected = S.tiles.find((x) => !x.bin) || null;
  paint();
}

/** Drag a farm onto a bin; a press without moving selects it. */
function bindTile(t) {
  let start = null;
  let ghost = null;
  t.el.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || e.target.closest(".tile-look")) return;
    if (S.phase === "checked") return openResult(t);
    if (S.phase !== "sort") return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    t.el.setPointerCapture?.(e.pointerId);
  });
  t.el.addEventListener("pointermove", (e) => {
    if (!start || e.pointerId !== start.id) return;
    if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
      ghost = h("div", { class: "ghost" }, SatView.thumb(t.card, 17, 76));
      document.body.append(ghost);
      t.el.classList.add("lifted");
    }
    if (ghost) {
      ghost.style.transform = `translate(${e.clientX - 38}px, ${e.clientY - 38}px)`;
      hoverBin(binAt(e.clientX, e.clientY));
    }
  });
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    start = null;
    if (ghost) {
      const bin = e.type === "pointerup" ? binAt(e.clientX, e.clientY) : null;
      ghost.remove();
      ghost = null;
      t.el.classList.remove("lifted");
      hoverBin(null);
      if (bin) sortInto(t, bin);
    } else if (e.type === "pointerup") {
      select(t);
    }
  };
  t.el.addEventListener("pointerup", end);
  t.el.addEventListener("pointercancel", end);
}

function binAt(x, y) {
  return document.elementFromPoint(x, y)?.closest(".bin")?.dataset.bin || null;
}

function hoverBin(id) {
  $("#bins").querySelectorAll(".bin").forEach((el) => el.classList.toggle("over", el.dataset.bin === id));
}

/** A farm large, with zoom and the model's 10 m view, and the bins under it. */
function openLook(t) {
  const sv = new SatView(t.card, { zoom: 17, attribution: S.config.attribution });
  const m = modal({
    title: S.phase === "checked" ? "This farm" : "Which bin?",
    className: "look",
    content: [
      h("div", { class: "look-view" }, sv.el),
      S.phase === "sort"
        ? h("div", { class: "bins in-modal" }, BINS.map((b) => binButton(b, () => {
          sortInto(t, b.id);
          m.close();
        }, t.bin === b.id)))
        : null,
    ],
    onClose: () => sv.destroy(),
  });
}

function binButton(b, onclick, on = false) {
  return h("button", { class: `bin b-${b.id}${on ? " on" : ""}`, dataset: { bin: b.id }, "aria-label": b.label, onclick },
    h("span", { class: "bin-mark" }, b.emoji || icon(b.icon)),
    h("small", {}, b.label),
    h("span", { class: "bin-n" }));
}

// ------------------------------------------------------------------------------------------------
// Checking a board

async function checkBoard() {
  if (S.phase !== "sort" || S.tiles.some((t) => !t.bin)) return;
  S.phase = "wait";
  S.selected = null;
  paint();
  let res;
  try {
    res = await api(`/api/games/${GAME}/rounds/${S.round.round_id}/boards`, {
      player_id: player().id, board: S.board, answers: S.tiles.map((t) => ({ cid: t.card.cid, bin: t.bin })),
    });
  } catch (e) {
    toast(e.message, "bad");
    S.phase = "sort";
    return paint();
  }
  S.phase = "checked";
  for (const r of res.results) {
    const t = S.tiles.find((x) => x.card.cid === r.cid);
    t.result = r;
    t.el.querySelector(".dev-peek")?.remove();
    t.el.append(resultBadge(r));
  }
  paint();
  countUp($("#score-n"), S.points, res.round_points, 600);
  S.points = res.round_points;
  bump($("#score"));
  setStreak(res.streak);
  if (res.clean) confetti(50);
  $("#bins").hidden = true;
  const known = res.results.filter((r) => r.record);
  const matched = known.filter((r) => r.result === "match" && (!r.record.is_farm || r.kind_match)).length;
  const fresh = res.results.filter((r) => !r.record && r.result === "agree").length;
  const flagged = res.results.filter((r) => r.result === "flagged").length;
  const last = res.boards_left <= 0;
  sheet.show({
    tone: res.clean ? "good" : "neutral",
    icon: res.clean ? "star" : "check",
    title: res.clean ? "Clean board!" : "Board checked",
    line: [known.length ? `${matched} of ${known.length} from our records sorted right.` : null,
      fresh ? `${fresh} new farm${fresh === 1 ? "" : "s"} sorted for the model.` : null].filter(Boolean).join(" "),
    meta: [flagged ? `${flagged} sent to our team: you said not a farm, the model said farm.` : null, "Tap a farm for the details."]
      .filter(Boolean).join(" "),
  }, { points: res.points, next: last ? "See results" : "Next board" });
}

/** What we know about a farm after the check, on its tile. */
function resultBadge(r) {
  let tone, mark, text;
  if (r.record) {
    const what = r.record.is_farm ? plain(r.record.what) : "Not a farm";
    const right = r.result === "match" && (!r.record.is_farm || r.kind_match);
    [tone, mark, text] = right ? ["good", "check", what]
      : r.result === "match" ? ["half", "check", `Farm, yes: ${what.toLowerCase()}`]
        : r.result === "unsure" ? ["neutral", "question", what] : ["bad", "x", what];
  } else if (r.result === "flagged") {
    [tone, mark, text] = ["flag", "flag", "Flagged for review"];
  } else if (r.result === "noted") {
    [tone, mark, text] = ["neutral", "question", "Noted"];
  } else {
    const c = r.kind_crowd;
    [tone, mark, text] = ["new", "check", !c || !c.total ? "First to sort it" : `${c.same} of ${c.total} sorted it the same`];
  }
  return h("span", { class: `tile-result r-${tone}` }, icon(mark), h("span", {}, text));
}

function openResult(t) {
  const r = t.result;
  if (!r) return;
  const d = describe(r);
  const sv = new SatView(t.card, { zoom: 17, attribution: S.config.attribution });
  const wrongKind = r.record?.is_farm && r.kind_match === false;
  const kindLine = wrongKind ? ` You sorted it into ${BIN[t.bin].label.toLowerCase()}.` : "";
  modal({
    title: wrongKind ? `A farm, but not ${BIN[t.bin].label.toLowerCase()}` : d.title,
    className: "look",
    content: [
      h("div", { class: "look-view" }, sv.el),
      h("p", {}, d.line + kindLine),
      d.meta ? h("p", { class: "muted small" }, d.meta) : null,
    ],
    actions: r.record && (r.result !== "match" || r.kind_match === false)
      ? [h("button", { class: "btn btn-primary", onclick: () => openWhy(t.card, r, { game: GAME, attribution: S.config.attribution }) }, "See why")]
      : null,
    onClose: () => sv.destroy(),
  });
}

function nextBoard() {
  if (S.board + 1 < S.round.boards.length) {
    S.board += 1;
    showBoard();
  } else {
    S.phase = "done";
    finish();
  }
}

function setStreak(n) {
  const el = $("#streak");
  el.hidden = n < 2;
  el.querySelector("b").textContent = n;
  if (n >= 2) bump(el);
}

// ------------------------------------------------------------------------------------------------
// Developer access: the model's guess on each farm

function togglePeek() {
  if (!S.dev) return;
  S.peek = !S.peek;
  dev.paint({ canUndo: false, peek: S.peek, short: false });
  if (S.peek && S.phase === "sort") S.tiles.forEach(showPeek);
  if (!S.peek) document.querySelectorAll(".tile .dev-peek").forEach((el) => el.remove());
}

async function showPeek(t) {
  try {
    const el = await peekAt(t.card.cid, S.dev);
    if (S.peek && S.tiles.includes(t) && S.phase === "sort") t.el.append(el);
  } catch (e) {
    toast(e.message, "bad");
  }
}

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
    game: GAME, points: s.points, sites: s.sites, flagged: s.flagged,
    accuracy: s.records_seen ? s.records_matched / s.records_seen : null, streak: s.streak, badges: s.badges.map((b) => b.id),
  });
  fill($("#end-body"),
    endHero(null),
    animalsBlock(s.animals),
    h("div", { class: "stat-grid" },
      stat(s.sites, "farms sorted"),
      stat(s.kinds_checked ? `${s.kinds_matched}/${s.kinds_checked}` : "–", "kinds that match our records"),
      stat(s.clean_boards, s.clean_boards === 1 ? "clean board" : "clean boards"),
      stat(s.flagged, s.flagged === 1 ? "site flagged for review" : "sites flagged for review")),
    h("div", { class: "model-card compact" },
      h("p", { class: "model-line" },
        h("b", {}, `Your kinds go into model ${s.model.next_name}`), `, expected ${s.model.next_update}. Pigs and cows are where it needs them most.`)),
    endFooter(s, {
      note: s.new_sites ? "When other players confirm your calls, you get 60 points each." : null,
      again: () => startRound(),
      done: backToStart,
    }));
  screen("end");
  confetti(s.badges.length ? 120 : 70);
  countUp($("#end .end-points-n"), 0, s.points, 1100);
  if (s.animals.farms) countUp($("#end .end-animals"), 0, s.animals.animals, 1400);
}

// ------------------------------------------------------------------------------------------------
// Wiring

$("#bins").replaceChildren(...BINS.map((b) => binButton(b, () => {
  if (S.selected) sortInto(S.selected, b.id);
  else toast("Tap a farm first, or drag it here");
})));
$("#btn-check").onclick = checkBoard;
$("#btn-start").onclick = () => startRound();
$("#btn-quit").onclick = () => confirmLeave(() => {
  sheet.hide();
  S.phase = "idle";
  backToStart();
});

document.addEventListener("keydown", (e) => {
  if (document.body.dataset.screen !== "play" || isDialogOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
  if (S.dev && e.key === "p") return togglePeek();
  if (sheet.isOpen) {
    if (["Enter", " ", "Escape", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      sheet.close();
    }
    return;
  }
  if (S.phase !== "sort") return;
  const n = Number(e.key);
  if (n >= 1 && n <= BINS.length) {
    e.preventDefault();
    if (!S.selected) S.selected = S.tiles.find((t) => !t.bin) || S.tiles[0];
    return sortInto(S.selected, BINS[n - 1].id);
  }
  const i = S.tiles.indexOf(S.selected);
  const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[e.key];
  if (move) {
    e.preventDefault();
    S.selected = S.tiles[(Math.max(i, 0) + move + S.tiles.length) % S.tiles.length];
    return paint();
  }
  if (e.key === "Enter") {
    e.preventDefault();
    checkBoard();
  }
});

boot().catch((e) => {
  console.error(e);
  document.body.dataset.screen = "start";
  toast(`Could not start: ${e.message}`, "bad");
});

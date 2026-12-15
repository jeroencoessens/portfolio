// The game shell every game shares: screens, the player chip and profile, the start screen's notices
// and mini leaderboard, the model card, developer access, leaving a round, and the end-of-round
// blocks. A game page brings its own play screen and imports the rest from here (styles: game.css).

import { api } from "./api.js";
import { openGuide } from "./guide.js";
import { icon } from "./icons.js";
import { boardList, openLeaderboard } from "./leaderboard.js";
import { ensurePlayer, hostParams, player } from "./player.js";
import { avatar, fmt, h, modal, pct, toast } from "./ui.js";

/** Show one screen (start, play, end, loading). While playing, the page itself never scrolls. */
export function screen(name) {
  document.body.dataset.screen = name;
  document.documentElement.classList.toggle("lock", name === "play");
  window.scrollTo(0, 0);
}

/** Static markup names its icons with data-icon; data-open="guide" / "board" buttons open those. */
export function wireShell(root = document) {
  const opens = { guide: ["book", () => openGuide()], board: ["trophy", () => openLeaderboard()] };
  root.querySelectorAll("[data-open]").forEach((el) => {
    const [name, open] = opens[el.dataset.open];
    el.dataset.icon ||= name;
    el.onclick = open;
  });
  root.querySelectorAll("[data-icon]").forEach((el) => {
    if (!el.querySelector(":scope > .icon")) el.prepend(icon(el.dataset.icon));
  });
}

/** A short vibration on phones that allow it (never before the player's first tap). */
export function buzz(pattern) {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
}

/** The player's level, points and (on tap) profile, in the top bar. */
export function meChip(el, me, onChange) {
  el.replaceChildren(
    avatar(me.name),
    h("span", { class: "me-text" },
      h("b", {}, me.name),
      h("small", {}, `Level ${me.level.level} · ${fmt(me.points)} points`)));
  el.onclick = () => openProfile(me, onChange);
}

function openProfile(me, onChange) {
  const s = me.stats;
  const m = modal({
    title: me.name,
    content: [
      h("p", { class: "muted" }, me.community),
      levelBar(me),
      h("div", { class: "stat-grid" },
        stat(fmt(s.sites), "sites checked"),
        stat(s.accuracy == null ? "–" : pct(s.accuracy), "match our records"),
        stat(me.streak, `day streak (best ${me.best_streak})`),
        stat(s.countries, "countries"),
        stat(s.first_finds, "first to check"),
        stat(s.missed_found, "missed farms you helped find")),
      h("h3", { class: "section-h" }, "Badges"),
      badgeGrid(me.badges),
      h("button", { class: "btn btn-ghost btn-block", onclick: async () => {
        m.close();
        onChange(await ensurePlayer({ forceForm: true }));
      } }, "Change name or crew"),
    ],
  });
}

export function badgeGrid(badges, pop = false) {
  return h("div", { class: "badges" }, badges.map((b) =>
    h("div", { class: `badge${b.earned !== false ? " earned" : ""}${pop ? " pop" : ""}`, title: b.desc },
      h("span", { class: "medal" }, icon(b.icon)), h("b", {}, b.name), h("small", {}, b.desc))));
}

export function levelBar(me) {
  const next = me.level.next;
  const k = next ? (me.points - me.level.floor) / (next - me.level.floor) : 1;
  return h("div", { class: "level" },
    h("div", { class: "level-row" },
      h("b", {}, `Level ${me.level.level} · ${me.level.title}`),
      h("small", {}, next ? `${fmt(next - me.points)} to level ${me.level.level + 1}` : "Top level")),
    h("div", { class: "bar" }, h("i", { style: { width: `${Math.max(4, k * 100)}%` } })));
}

export function stat(value, label) {
  return h("div", { class: "stat" }, h("b", {}, value), h("small", {}, label));
}

export function notice(tone, iconName, title, text) {
  return h("div", { class: `notice ${tone}` }, h("span", { class: "notice-icon" }, icon(iconName)),
    h("div", {}, h("b", {}, title), text ? h("p", {}, text) : null));
}

/** The start screen's notices: developer access, delayed rewards, today's round or the streak. */
export function startNotices(me, confirmations, dev) {
  const out = [];
  if (dev) out.push(notice("dev", "model", "Developer access", "Undo, the model's prediction and both feedback styles are on. Your votes stay out of the data."));
  if (confirmations?.count) {
    out.push(notice("good", "users",
      `Other players confirmed ${confirmations.count} of your call${confirmations.count === 1 ? "" : "s"}`,
      `+${fmt(confirmations.points)} points`));
  }
  const found = confirmations?.missed;
  if (found?.count) {
    out.push(notice("good", "pin",
      `${found.count === 1 ? "A farm you pinned was" : `${found.count} farms you pinned were`} found by other players too`,
      `+${fmt(found.points)} points`));
  }
  if (me.played_today) out.push(notice("", "check", "Today's round is done", "Extra rounds still count."));
  else if (me.streak) out.push(notice("hot", "flame", `${me.streak}-day streak`, "Play today to keep it."));
  return out;
}

/** The daily goal: sites answered today (in any game) against one round's worth, as a ring. */
export function goalRing(done, goal) {
  const reached = done >= goal;
  const C = 2 * Math.PI * 20;
  const ring = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="goal-track" cx="24" cy="24" r="20"/>`
    + `<circle class="goal-fill" cx="24" cy="24" r="20" stroke-dasharray="${C.toFixed(1)}" `
    + `stroke-dashoffset="${(C * (1 - Math.min(1, done / goal))).toFixed(1)}" transform="rotate(-90 24 24)"/></svg>`;
  return h("div", { class: `goal${reached ? " reached" : ""}` },
    h("span", { class: "goal-ring", html: ring }, reached ? icon("check") : h("b", {}, String(done))),
    h("span", { class: "goal-text" },
      h("b", {}, reached ? "Daily goal reached" : "Daily goal"),
      h("small", {}, reached ? `${fmt(done)} sites today` : `${fmt(done)} of ${goal} sites today`)));
}

/** When the next day starts, midnight UTC as the server counts days: "at 01:00 your time (midnight UTC), in 7 h". */
function nextDay(now = new Date()) {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  const mins = Math.max(1, Math.round((next - now) / 60000));
  const left = mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ""}`;
  if (!now.getTimezoneOffset()) return `at midnight UTC, in ${left}`;
  const at = next.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return `at ${at} your time (midnight UTC), in ${left}`;
}

/** Today's top five in the player's crew. */
export function miniBoard(el, me) {
  const q = new URLSearchParams({ period: "day", community: me.community, player: me.id, limit: "5" });
  api(`/api/leaderboard?${q}`)
    .then((b) => el.replaceChildren(boardList(b.entries, b.you)))
    .catch(() => el.replaceChildren(h("p", { class: "muted center" }, "Leaderboard unavailable")));
}

/** The model players are helping: this version, the next one and when, and the votes so far. */
export function modelCard(m, me) {
  const mine = me?.stats?.sites || 0;
  return [
    h("div", { class: "model-row" },
      h("div", { class: "model-col" }, h("small", {}, "Current model"), h("b", {}, m.name), m.trained ? h("span", {}, `trained ${m.trained}`) : null),
      h("span", { class: "model-arrow" }, icon("right")),
      h("div", { class: "model-col next" }, h("small", {}, "Next version"), h("b", {}, m.next_name), h("span", {}, `expected ${m.next_update}`))),
    h("p", { class: "model-line" },
      `${fmt(m.votes)} vote${m.votes === 1 ? "" : "s"} so far`,
      mine ? ` (${fmt(mine)} yours)` : "",
      m.flagged ? `, ${fmt(m.flagged)} site${m.flagged === 1 ? "" : "s"} flagged for review` : "",
      `. They all go into ${m.next_name}.`),
  ];
}

// ------------------------------------------------------------------------------------------------
// Developer access: ?dev=<key>, where the server allows it

/** Ask the server for developer access; resolves the key, or null (with a toast) when it is off. */
export async function startDev(me) {
  const key = hostParams().dev;
  if (!key) return null;
  try {
    await api("/api/dev/session", { player_id: me.id, dev_key: key });
    return key;
  } catch {
    toast("Developer access is off on this server", "bad");
    return null;
  }
}

/**
 * The developer bar in a round: Undo (Z), Model (P), and full / short feedback; a game leaves out the
 * ones it has no handler for. Returns {el, paint({canUndo, peek, short})}.
 */
export function devBar({ onUndo, onPeek, onFeedback }) {
  const undo = onUndo && h("button", { class: "dev-btn", title: "Take back the last answer (Z)", onclick: onUndo }, icon("undo"), "Undo");
  const peek = onPeek && h("button", { class: "dev-btn", "aria-pressed": "false", title: "Show the model's prediction (P)", onclick: onPeek }, icon("model"), "Model");
  const fb = onFeedback && h("button", { class: "dev-btn", "aria-pressed": "false", title: "Switch between full and short feedback", onclick: onFeedback }, "Short feedback");
  return {
    el: h("div", { class: "dev-bar" }, h("span", { class: "dev-tag" }, "Dev"), undo, peek, fb),
    paint({ canUndo, peek: on, short }) {
      if (undo) undo.disabled = !canUndo;
      peek?.setAttribute("aria-pressed", String(on));
      fb?.setAttribute("aria-pressed", String(short));
    },
  };
}

/** What the model and our records say about a site, for the developer (never for players). */
export async function peekAt(cid, devKey) {
  const p = await api("/api/dev/peek", { player_id: player().id, dev_key: devKey, cid });
  const m = p.model;
  return h("div", { class: "dev-peek" },
    h("b", {}, `Model: ${m.is_farm ? `farm (${m.kind})` : "not a farm"} · ${Math.round(m.conf * 100)}%${m.priority === "high" ? " · priority" : ""}`),
    h("span", {}, p.record ? `Record: ${p.record.what}` : `Unknown site · ${p.focus.replace(/_/g, " ")}`));
}

// ------------------------------------------------------------------------------------------------
// Leaving a round, and the end of one

export function confirmLeave(onLeave) {
  const m = modal({
    title: "Leave this round?",
    content: h("p", {}, "Your answers so far are saved. Only finished rounds earn the round bonus."),
    actions: [
      h("button", { class: "btn btn-primary", onclick: () => m.close() }, "Keep playing"),
      h("button", { class: "btn btn-ghost", onclick: () => {
        m.close();
        onLeave();
      } }, "Leave"),
    ],
  });
}

const ANIMALS = { poultry: ["🐔", "birds"], pigs: ["🐖", "pigs"], cattle: ["🐄", "cows"] };

/** "You came across about 130,000 animals in the 7 farms you and the model both spotted." */
export function animalsBlock(a) {
  if (!a.farms) return null;
  const kinds = Object.entries(a.by_kind)
    .filter(([k, n]) => n && ANIMALS[k])
    .sort((x, y) => y[1] - x[1])
    .map(([k, n]) => h("span", {}, `${ANIMALS[k][0]} ${fmt(n)} ${ANIMALS[k][1]}`));
  return h("section", { class: "animals" },
    h("small", { class: "animals-kicker" }, "You came across about"),
    h("div", { class: "animals-n" }, h("b", { class: "end-animals" }, "0"), " animals"),
    h("p", { class: "animals-line" },
      `in the ${a.farms} farm${a.farms === 1 ? "" : "s"} you and the model both spotted this round.`),
    kinds.length > 1 ? h("p", { class: "animals-kinds" }, kinds) : null,
    a.placeholder ? h("p", { class: "animals-note" }, "Placeholder numbers until the model estimates each farm.") : null);
}

/** The top of the end screen: the title, a chip (region or mission) and the points. */
export function endHero(chip) {
  return h("div", { class: "end-hero" },
    h("h1", { class: "title", id: "end-title" }, "Round complete"),
    chip ? h("span", { class: "chip end-chip" }, chip) : null,
    h("div", { class: "end-points" }, "+", h("b", { class: "end-points-n" }, "0"), h("small", {}, " points")));
}

/** The day streak, large, and when to come back. */
function streakBlock(s) {
  return h("section", { class: "streak-end" },
    h("span", { class: "streak-flame" }, icon("flame")),
    h("div", { class: "streak-text" },
      h("b", {}, h("span", { class: "streak-n" }, String(s.streak)), s.streak === 1 ? " day streak" : "-day streak"),
      h("p", {}, `${s.streak_extended ? "Today counts. " : ""}Come back tomorrow to make it\u00a0${s.streak + 1}.`),
      h("small", {}, `A new day starts ${nextDay()}.`)));
}

/** The bottom of every end screen: streak, new badges, level and rank, and the way on. */
export function endFooter(s, { note, again, done }) {
  const me = s.profile;
  return [
    streakBlock(s),
    s.badges.length ? h("section", { class: "panel" },
      h("h2", { class: "panel-title" }, s.badges.length > 1 ? "New badges" : "New badge"),
      badgeGrid(s.badges, true)) : null,
    h("section", { class: "panel" },
      levelBar(me),
      s.rank ? h("p", { class: "rank-line" }, `#${s.rank.rank} today in ${me.community}`) : null),
    note ? h("p", { class: "muted small center" }, note) : null,
    h("div", { class: "end-actions" },
      h("button", { class: "btn btn-primary btn-big btn-block", onclick: again }, "Play another round"),
      h("div", { class: "row" },
        h("button", { class: "btn btn-ghost", onclick: () => openLeaderboard() }, "Leaderboard"),
        h("button", { class: "btn btn-ghost", onclick: done }, "Done"))),
  ];
}

/** Fill an element with blocks, skipping the empty ones (replaceChildren would print "null"). */
export function fill(el, ...blocks) {
  el.replaceChildren(...h("div", {}, blocks).childNodes);
}

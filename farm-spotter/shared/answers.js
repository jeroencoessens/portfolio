// Answering a site, the same in every game: the kinds of farm and their picker, what the player
// learns after an answer, and the feedback sheet that says it.
//
// Feedback is honest about what we know. Nobody, not the team and not the model, is sure about an
// unknown site: the player hears whether the model agrees, and a disagreement is flagged for the team
// to check. Known sites are "our records", not "the right answer". The model's confidence never
// reaches the browser (except through developer access); its guess at the kind of farm is left out.
//
// The sheet: the site's image with the player's own answer on its corner, the game's reaction and the
// points at the far right, one line, and the way on. From level 5 on, players know the drill: the
// sheet is a short bar that closes itself, and a tap opens the full version.

import { api } from "./api.js";
import { openGuide, tipsFor } from "./guide.js";
import { icon } from "./icons.js";
import { player } from "./player.js";
import { SatView } from "./satview.js";
import { h, modal, toast } from "./ui.js";

export const KINDS = [
  ["poultry", "🐔", "Poultry"],
  ["pigs", "🐖", "Pigs"],
  ["cattle", "🐄", "Cows"],
  ["fish", "🐟", "Fish & shrimp"],
  ["other", "🐐", "Other animals"],
  ["unsure", null, "Not sure"],
];
const KIND_LABEL = Object.fromEntries(KINDS.map(([id, , label]) => [id, label.toLowerCase()]));

export const SHORT_FROM_LEVEL = 5; // from this level on, feedback is a short bar that closes itself
const SHORT_MS = 1800;
const SHORT_LONG_MS = 2800; // flags and "our records say otherwise" stay a little longer

/** The six kind buttons (number keys 1–6); "Not sure" is highlighted, as it is a real answer. */
export function kindGrid(onPick) {
  return h("div", { class: "kind-grid" },
    KINDS.map(([id, emoji, label], i) =>
      h("button", {
        class: `kind${id === "unsure" ? " kind-unsure" : ""}`,
        dataset: { kind: id },
        "aria-label": `${label} (${i + 1})`,
        onclick: () => onPick(id),
      },
      h("span", { class: "kind-emoji" }, emoji || icon("question")),
      h("b", {}, label),
      h("small", {}, i + 1))));
}

/** The kind a number key picks, or null. */
export function kindForKey(key) {
  const n = Number(key);
  return n >= 1 && n <= KINDS.length ? KINDS[n - 1][0] : null;
}

export function answerLabel(answer, kind) {
  if (answer === "farm") return kind && kind !== "unsure" ? `Farm · ${KIND_LABEL[kind]}` : "Farm";
  return answer === "not_farm" ? "Not a farm" : "Not sure";
}

/** The player's own answer, as a small round mark for the corner of the site's image. */
export function answerMark(answer) {
  const [tone, name] = { farm: ["farm", "check"], not_farm: ["not", "x"], unsure: ["unsure", "question"], pin: ["pin", "pin"] }[answer];
  return h("span", { class: `fb-you-mark m-${tone}` }, icon(name));
}

/** "a pig farm" → "Pig farm"; "greenhouses" → "Greenhouses". */
export function plain(what) {
  const s = what.replace(/^(a|an) /, "");
  return s[0].toUpperCase() + s.slice(1);
}

function recordLine(r) {
  if (r.is_farm) return `${plain(r.what)}, from ${r.source}.`;
  if (r.what === "not an animal farm") return `Not a farm, from ${r.source}.`;
  return `Not a farm (${r.what.replace(/^(a|an) /, "")}), from ${r.source}.`;
}

const FARM_NOUN = { poultry: "a poultry farm", pigs: "a pig farm", cattle: "a cattle farm", fish: "a fish or shrimp farm" };

/** What the player answered the first time a repeated site came up. */
function earlier({ answer, kind }) {
  if (answer === "unsure") return "Earlier you weren't sure.";
  if (answer === "not_farm") return "Earlier you said it was not a farm.";
  return `Earlier you said it was ${FARM_NOUN[kind] || "a farm"}.`;
}

function crowdLine(res) {
  if (res.first) return "You're the first player to check this site.";
  const { agree, total } = res.crowd;
  return total ? `${agree} of ${total} other player${total === 1 ? "" : "s"} answered the same.` : null;
}

/** An answer's outcome (the server's vote response) in words: {tone, icon, title, line, …}. */
export function describe(res) {
  const m = res.model;
  switch (res.result) {
    case "agree":
      return {
        tone: "agree", icon: "check", title: "The model agrees",
        line: m.is_farm ? "It predicted a farm here too." : "It didn't predict a farm here either.",
        meta: crowdLine(res),
      };
    case "flagged":
      return {
        tone: res.flag.priority === "high" ? "flag strong" : "flag", icon: "flag", title: "Flagged for review",
        line: m.is_farm ? "The model predicted a farm here. Our team will check it." : "The model didn't predict a farm here. Our team will check it.",
        tag: res.flag.priority === "high" ? "Priority" : null,
        meta: crowdLine(res),
        long: true,
      };
    case "noted":
      return { tone: "neutral", icon: "question", title: "Noted", line: "Knowing which sites are hard helps too." };
    case "same":
      return { tone: "agree", icon: "repeat", title: "Same answer as last time", line: "You checked this site in an earlier round. Thanks for checking again." };
    case "changed":
      return {
        tone: "neutral", icon: "repeat", title: "Different from last time",
        line: `${earlier(res.repeat.before)} We keep both answers.`,
      };
    case "match":
      return {
        tone: "good", icon: "check", title: "Matches our records",
        line: recordLine(res.record),
        meta: res.model_missed ? "The model got this one wrong." : res.record.fact,
      };
    case "mismatch":
      return { tone: "bad", icon: "x", title: "Our records say otherwise", line: recordLine(res.record), why: true, long: true };
    default: // "not sure" on a known site
      return {
        tone: "neutral", icon: "question", title: "Our records say", line: recordLine(res.record), why: true,
        shortTitle: `Our records: ${plain(res.record.what).toLowerCase()}`,
      };
  }
}

/** Short feedback from SHORT_FROM_LEVEL on, unless developer access forces a style ("full" / "short"). */
export const isShort = (level, override) => (override ? override === "short" : level >= SHORT_FROM_LEVEL);

/**
 * The feedback sheet over a game's controls. One at a time; `onClose` runs when the player closes it
 * (the button, a swipe on the sheet, the short bar running out, or the game calling close()).
 */
export class FeedbackSheet {
  constructor(el, { onClose } = {}) {
    this.el = el;
    this.onClose = onClose;
    this.timer = null;
    this.isOpen = false;
  }

  /**
   * @param d       describe() output, or the same shape for a game's own outcome
   * @param opts    {thumb, mark, you, points, short, next: label, actions: [buttons], extra: [nodes], onWhy}
   */
  show(d, { thumb, mark, you, points, short = false, next = "Next", actions = [], extra = [], onWhy } = {}) {
    clearTimeout(this.timer);
    const panel = h("div", { class: `fb-panel fb-${d.tone.replace(" ", " fb-")}${short ? " short" : ""}` },
      h("div", { class: "fb-row" },
        thumb ? h("span", { class: "fb-thumb" }, thumb, mark) : null,
        h("div", { class: "fb-head" },
          you ? h("small", { class: "fb-you" }, you) : null,
          h("div", { class: "fb-title-row" },
            h("b", { class: "fb-title" }, short ? d.shortTitle || d.title : d.title),
            d.tag ? h("span", { class: "fb-tag" }, d.tag) : null)),
        h("div", { class: "fb-verdict" },
          h("span", { class: "fb-icon" }, icon(d.icon)),
          points ? h("span", { class: "fb-pts" }, `+${points}`) : null)),
      h("div", { class: "fb-more" },
        d.line ? h("p", { class: "fb-line" }, d.line) : null,
        d.meta ? h("p", { class: "fb-meta" }, d.meta) : null,
        extra,
        h("div", { class: "fb-actions" },
          d.why && onWhy ? h("button", { class: "btn btn-ghost", onclick: () => {
            this.pause();
            onWhy();
          } }, "See why") : null,
          actions,
          h("button", { class: "btn btn-primary fb-next", onclick: () => this.close() }, next, icon("right")))),
      short ? h("div", { class: "fb-timer" }, h("i", { style: { animationDuration: `${d.long ? SHORT_LONG_MS : SHORT_MS}ms` } })) : null);
    if (short) {
      // The short bar: a tap opens the full feedback and stops the timer.
      panel.addEventListener("click", () => {
        this.pause();
        panel.classList.remove("short");
        panel.querySelector(".fb-timer")?.remove();
        panel.querySelector(".fb-title").textContent = d.title;
      }, { once: true });
      this.timer = setTimeout(() => this.close(), d.long ? SHORT_LONG_MS : SHORT_MS);
    }
    swipeAway(panel, () => this.close());
    this.el.replaceChildren(panel);
    this.el.hidden = false;
    this.el.classList.remove("closing");
    this.isOpen = true;
    this.panel = panel;
    return panel;
  }

  /** Stop the short bar's timer (the player is reading). */
  pause() {
    clearTimeout(this.timer);
  }

  /** Close the sheet as the player would, and tell the game. */
  close() {
    if (!this.isOpen) return;
    this.hide();
    this.onClose?.();
  }

  /** Take the sheet away without telling the game (a new round, developer undo). */
  hide() {
    clearTimeout(this.timer);
    this.isOpen = false;
    if (this.el.hidden) return;
    this.el.classList.add("closing");
    setTimeout(() => {
      if (this.el.classList.contains("closing")) {
        this.el.hidden = true;
        this.el.classList.remove("closing");
        this.el.replaceChildren();
      }
    }, 160);
  }
}

/** Dragging a sheet down or sideways closes it. */
function swipeAway(panel, close) {
  let start = null;
  panel.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  panel.addEventListener("pointerup", (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    if (dy > 40 || Math.abs(dx) > 60) {
      e.stopPropagation();
      close();
    }
  });
}

/** "See why": the site large, our record and its source, how to spot that kind, and "the record is wrong". */
export async function openWhy(card, res, { game, attribution }) {
  const sv = new SatView(card, { attribution });
  const r = res.record;
  const tips = await tipsFor(r.kind);
  let flagged = false;
  const flagBtn = h("button", { class: "btn btn-ghost", onclick: async () => {
    if (flagged) return;
    flagged = true;
    try {
      await api("/api/flags", { player_id: player().id, cid: card.cid, note: `${game}: player doubts the record (${r.kind})` });
      flagBtn.textContent = "Thanks, our team will look";
    } catch (e) {
      toast(e.message, "bad");
    }
  } }, "I think the record is wrong");
  modal({
    title: "Our records",
    className: "why",
    content: [
      h("div", { class: "why-view" }, sv.el),
      h("p", { class: "why-truth" }, plain(r.what)),
      h("p", { class: "muted small" }, `Source: ${r.source}.${r.fact ? ` ${r.fact}` : ""}`),
      tips
        ? [h("h3", { class: "section-h" }, `How to spot ${tips.title.toLowerCase()}`), h("ul", { class: "tips" }, tips.tips.map((x) => h("li", {}, x)))]
        : h("p", {}, "Rows of long buildings can also be warehouses, greenhouses or housing. The field guide shows the usual look-alikes."),
    ],
    actions: [
      h("button", { class: "btn btn-primary", onclick: () => openGuide({ focus: r.is_farm ? r.kind : "lookalikes" }) }, "Field guide"),
      flagBtn,
    ],
    onClose: () => sv.destroy(),
  });
}

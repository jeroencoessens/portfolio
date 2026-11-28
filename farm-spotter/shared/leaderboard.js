// Leaderboards: today / this week / all time; my crew, everyone, or crew against crew.

import { api } from "./api.js";
import { player } from "./player.js";
import { avatar, fmt, h, modal } from "./ui.js";

const PERIODS = [
  ["day", "Today"],
  ["week", "This week"],
  ["all", "All time"],
];

const rank = (n) => h("span", { class: `board-rank${n <= 3 ? " top" : ""}` }, n);

export function boardList(entries, you) {
  const rows = entries.map((e) => row(e));
  if (you && !entries.some((e) => e.you)) rows.push(h("li", { class: "board-gap" }, "⋯"), row(you));
  return h("ol", { class: "board" }, rows.length ? rows : h("li", { class: "board-empty" }, "Nobody yet. Be the first!"));
}

function row(e) {
  return h(
    "li",
    { class: `board-row${e.you ? " you" : ""}` },
    rank(e.rank),
    avatar(e.name),
    h("span", { class: "board-name" }, e.name, e.you ? h("small", {}, " (you)") : null, e.demo ? h("small", { class: "demo-tag" }, "demo") : null, e.tester ? h("small", { class: "demo-tag" }, "tester") : null),
    h("span", { class: "board-pts" }, fmt(e.points)),
  );
}

export function openLeaderboard({ period = "day", scope = "crew" } = {}) {
  const me = player();
  const state = { period, scope };
  const body = h("div", { class: "board-wrap" });
  const periodTabs = h("div", { class: "tabs small", role: "tablist" });
  const scopeTabs = h("div", { class: "seg" });

  function tabs() {
    periodTabs.replaceChildren(
      ...PERIODS.map(([id, label]) =>
        h("button", { class: "tab", "aria-selected": String(state.period === id), onclick: () => ((state.period = id), load()) }, label),
      ),
    );
    const scopes = [
      ["crew", me ? me.community : "My crew"],
      ["all", "Everyone"],
      ["crews", "Crew vs crew"],
    ];
    scopeTabs.replaceChildren(
      ...scopes.map(([id, label]) =>
        h("button", { class: "seg-btn", "aria-pressed": String(state.scope === id), onclick: () => ((state.scope = id), load()) }, label),
      ),
    );
  }

  async function load() {
    tabs();
    body.replaceChildren(h("p", { class: "muted center" }, "Loading…"));
    const q = new URLSearchParams({ period: state.period, player: me?.id || "" });
    if (state.scope === "crew" && me) q.set("community", me.community);
    const data = await api(`/api/leaderboard?${q}`);
    if (state.scope === "crews") {
      body.replaceChildren(
        h(
          "ol",
          { class: "board" },
          data.communities.map((c) =>
            h(
              "li",
              { class: `board-row${me && c.community === me.community ? " you" : ""}` },
              rank(c.rank),
              h("span", { class: "board-name" }, c.community, h("small", {}, ` · ${c.players} player${c.players === 1 ? "" : "s"}`)),
              h("span", { class: "board-pts" }, fmt(c.points)),
            ),
          ),
        ),
      );
    } else {
      body.replaceChildren(boardList(data.entries, data.you));
    }
  }

  modal({ title: "Leaderboard", content: [periodTabs, scopeTabs, body], className: "board-modal" });
  load();
}

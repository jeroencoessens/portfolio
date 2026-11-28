// Who is playing, and how the host platform wants the games to look.
//
// A platform embeds a game with  ?player=<its member id>&name=<display name>&community=<group>
// (signed, in a later version) and optionally  &region=BR (its community's country),
// &embed=1&theme=light&accent=%23ff5a1f. ?dev=<key> turns on developer access where the server allows it.
// Without them, the player picks a name and a crew once; both are kept in localStorage.

import { api } from "./api.js";
import { h, modal, recall, remember } from "./ui.js";

const KEY = "farmspotter.player";
const HOST_KEY = "farmspotter.host";

/** Host parameters from the URL, kept for the session so they survive moving between games. */
export function hostParams() {
  const q = new URLSearchParams(location.search);
  const saved = recall(HOST_KEY, true) || {};
  const fresh = {};
  for (const k of ["player", "name", "community", "region", "embed", "theme", "accent", "dev"]) {
    if (q.has(k)) fresh[k] = q.get(k);
  }
  const merged = { ...saved, ...fresh };
  if (Object.keys(fresh).length) remember(HOST_KEY, merged, true);
  return merged;
}

function inkFor(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#1d1300" : "#ffffff";
}

/** Apply the host's theme (light / dark), accent colour and embed mode. */
export function applyHost() {
  const p = hostParams();
  const root = document.documentElement;
  if (p.theme === "light" || p.theme === "dark") root.dataset.theme = p.theme;
  const ink = inkFor(p.accent);
  if (ink) {
    root.style.setProperty("--accent", p.accent.startsWith("#") ? p.accent : `#${p.accent}`);
    root.style.setProperty("--accent-ink", ink);
  }
  if (p.embed === "1") root.dataset.embed = "1";
  return p;
}

function newId() {
  const b = new Uint8Array(8);
  crypto.getRandomValues(b);
  return "p-" + Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

let current = null;
export const player = () => current;

/** Tell the host platform what happened (when embedded), so it can hand out its own rewards. */
export function notifyHost(type, payload = {}) {
  if (window.parent === window) return;
  window.parent.postMessage({ type: `farmspotter:${type}`, player: current?.id, ...payload }, "*");
}

/** Make sure we have a player on the server. Resolves {player, confirmations}. */
export async function ensurePlayer({ forceForm = false } = {}) {
  const host = hostParams();
  const local = recall(KEY) || {};
  const me = {
    player_id: host.player || local.player_id || newId(),
    name: host.name || local.name || "",
    community: host.community || local.community || "",
  };
  if (forceForm || !me.name || !me.community) {
    Object.assign(me, await askIdentity(me, host));
  }
  const out = await api("/api/players", me);
  remember(KEY, me);
  current = out.player;
  return out;
}

async function askIdentity(me, host) {
  const communities = await api("/api/communities").catch(() => []);
  return new Promise((resolve) => {
    const name = h("input", {
      class: "field",
      id: "fs-name",
      maxlength: 24,
      autocomplete: "nickname",
      placeholder: "e.g. Night Hawk",
      value: me.name,
    });
    const known = communities.map((c) => c.name);
    const select = h(
      "select",
      { class: "field", id: "fs-community" },
      known.map((c) =>
        h("option", { value: c, selected: c === me.community }, `${c}${communitiesCount(communities, c)}`),
      ),
      h("option", { value: "__other", selected: !!me.community && !known.includes(me.community) }, "Another crew…"),
    );
    const other = h("input", {
      class: "field",
      maxlength: 40,
      placeholder: "Your crew's name",
      value: me.community && !known.includes(me.community) ? me.community : "",
    });
    const otherWrap = h("div", { class: "field-wrap", hidden: select.value !== "__other" }, other);
    select.addEventListener("change", () => {
      otherWrap.hidden = select.value !== "__other";
      if (!otherWrap.hidden) other.focus();
    });
    const err = h("p", { class: "form-error", role: "alert" });
    const go = h("button", { class: "btn btn-primary btn-block", type: "submit" }, "Let's go");
    const form = h(
      "form",
      {
        class: "identity-form",
        onsubmit: (e) => {
          e.preventDefault();
          const n = name.value.trim();
          const c = select.value === "__other" ? other.value.trim() : select.value;
          if (!n) return (err.textContent = "Pick a name for the leaderboard.");
          if (!c) return (err.textContent = "Pick your crew, or type its name.");
          m.close();
          resolve({ name: n, community: c });
        },
      },
      h("p", { class: "lead" }, "Help our machine learning model find animal farms on satellite images. Your answers go into its next version."),
      h("label", { for: "fs-name" }, "Your name on the leaderboard"),
      name,
      h("label", { for: "fs-community" }, "Your crew"),
      host.community ? h("p", { class: "muted" }, host.community) : select,
      otherWrap,
      err,
      go,
    );
    const m = modal({ title: "Welcome, spotter!", content: form, className: "identity", dismissable: false });
    setTimeout(() => name.focus(), 50);
  });
}

function communitiesCount(list, name) {
  const n = list.find((c) => c.name === name)?.players || 0;
  return n ? ` · ${n} spotter${n === 1 ? "" : "s"}` : "";
}

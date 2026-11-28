// The field guide: what each kind of farm looks like from above, with verified examples, and the
// look-alikes that are not farms. Open from any game; `focus` opens a given tab.

import { getConfig, getGuide } from "./api.js";
import { SatView } from "./satview.js";
import { h, modal } from "./ui.js";

export async function openGuide({ focus = "general" } = {}) {
  const [guide, config] = await Promise.all([getGuide(), getConfig()]);
  const tabs = [
    { id: "general", label: "Is it a farm?" },
    ...guide.kinds.map((k) => ({ id: k.kind, label: k.title })),
    { id: "lookalikes", label: "Look-alikes" },
  ];
  const body = h("div", { class: "guide-body" });
  const views = [];
  const bar = h(
    "div",
    { class: "tabs", role: "tablist" },
    tabs.map((t) =>
      h("button", { class: "tab", role: "tab", dataset: { tab: t.id }, onclick: () => show(t.id) }, t.label),
    ),
  );

  function examples(list, attribution) {
    return h(
      "div",
      { class: "guide-examples" },
      list.map((c) => {
        const sv = new SatView(c, { zoom: 17, controls: true, attribution: "" });
        views.push(sv);
        return h("figure", { class: "guide-ex" }, sv.el, h("figcaption", {}, `${c.flag} ${c.caption}`));
      }),
      list.length ? h("p", { class: "guide-attr" }, attribution) : null,
    );
  }

  function show(id) {
    views.splice(0).forEach((v) => v.destroy());
    for (const b of bar.children) b.setAttribute("aria-selected", String(b.dataset.tab === id));
    body.replaceChildren();
    if (id === "general") {
      body.append(
        h("p", { class: "lead" }, "Most large animal farms look alike all over the world: long, narrow sheds in neat parallel rows, out in the countryside."),
        h("ul", { class: "tips" }, guide.general.map((t) => h("li", {}, t))),
        h("p", { class: "muted" }, "Every example here comes from our records: official farm registers, OpenStreetMap or the Atlas's expert reviewers."),
        h("h3", {}, "A typical example"),
        examples(guide.kinds[0].examples.slice(0, 2), config.attribution),
      );
    } else if (id === "lookalikes") {
      body.append(h("p", { class: "lead" }, "These fool people, and the model, most often. None of them is an animal farm."));
      for (const l of guide.lookalikes) {
        body.append(h("h3", {}, l.title), h("p", {}, l.tip), examples(l.examples.slice(0, 2), config.attribution));
      }
    } else {
      const k = guide.kinds.find((x) => x.kind === id);
      body.append(
        h("ul", { class: "tips" }, k.tips.map((t) => h("li", {}, t))),
        h("h3", {}, "Examples from our records"),
        examples(k.examples, config.attribution),
      );
    }
    body.scrollTop = 0;
  }

  const known = tabs.some((t) => t.id === focus) ? focus : "general";
  modal({ title: "Field guide", content: [bar, body], className: "wide guide", onClose: () => views.forEach((v) => v.destroy()) });
  show(known);
}

/** The tips for one kind, for the "why?" panel after a miss. */
export async function tipsFor(kind) {
  const guide = await getGuide();
  if (kind === "not_farm") return null;
  return guide.kinds.find((k) => k.kind === kind) || null;
}

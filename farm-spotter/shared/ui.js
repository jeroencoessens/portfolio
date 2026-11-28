// Small UI kit shared by every game: element builder, modal / sheet, toast, count-up, confetti.

import { icon } from "./icons.js";

/** h("div", {class: "x", onclick: fn}, child, [children], "text") */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style" && typeof v === "object") {
      // setProperty, so custom properties (--name) work too
      for (const [p, val] of Object.entries(v)) el.style.setProperty(p.startsWith("--") ? p : p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), val);
    }
    else if (k === "dataset") Object.assign(el.dataset, v);
    else if (k === "html") el.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export const $ = (sel, root = document) => root.querySelector(sel);

/** A value kept in the browser (localStorage, or sessionStorage with session = true), as JSON. */
export function recall(key, session = false) {
  try {
    const raw = (session ? sessionStorage : localStorage).getItem(key);
    if (raw == null) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return raw; // a plain string from an older version
    }
  } catch {
    return null; // storage blocked (private mode)
  }
}

export function remember(key, value, session = false) {
  try {
    (session ? sessionStorage : localStorage).setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: fine, we just forget */
  }
}
export const fmt = (n) => Number(n || 0).toLocaleString();
export const pct = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A dialog: a centred panel on wide screens, a bottom sheet on phones. Returns {el, close}. */
export function modal({ title, content, className = "", onClose, actions, dismissable = true } = {}) {
  const prev = document.activeElement;
  const close = () => {
    root.classList.add("closing");
    document.removeEventListener("keydown", onKey, true);
    setTimeout(() => root.remove(), reduced() ? 0 : 180);
    prev?.focus?.();
    onClose?.();
  };
  // Games ignore keys while a dialog is open (see isDialogOpen); Escape is the dialog's own.
  const onKey = (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    if (dismissable) close();
  };
  const panel = h(
    "div",
    { class: `modal-panel ${className}`, role: "dialog", "aria-modal": "true", "aria-label": title || "Dialog" },
    h("div", { class: "modal-head" },
      title ? h("h2", { class: "modal-title" }, title) : null,
      dismissable ? h("button", { class: "icon-btn modal-x", "aria-label": "Close", onclick: () => close() }, icon("x")) : null,
    ),
    h("div", { class: "modal-body" }, content),
    actions ? h("div", { class: "modal-actions" }, actions) : null,
  );
  const root = h("div", { class: "modal", onclick: (e) => dismissable && e.target === root && close() }, panel);
  document.body.append(root);
  document.addEventListener("keydown", onKey, true);
  requestAnimationFrame(() => (panel.querySelector("input, .modal-x, button") || panel).focus?.());
  return { el: root, panel, close };
}

export const isDialogOpen = () => !!document.querySelector(".modal:not(.closing)");

let toastTimer;
export function toast(text, kind = "") {
  let el = $(".toast");
  if (!el) {
    el = h("div", { class: "toast", role: "status" });
    document.body.append(el);
  }
  el.className = `toast show ${kind}`;
  el.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

export function countUp(el, from, to, ms = 700) {
  if (reduced() || from === to) {
    el.textContent = fmt(to);
    return;
  }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(from + (to - from) * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function bump(el) {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}

/** A burst of confetti from the top of the screen. */
export function confetti(n = 90) {
  if (reduced()) return;
  const colors = ["var(--accent)", "var(--farm)", "var(--not)", "var(--unsure)", "var(--good)"];
  const layer = h("div", { class: "confetti", "aria-hidden": "true" });
  for (let i = 0; i < n; i++) {
    const s = h("i", {
      style: {
        left: `${Math.random() * 100}%`,
        background: colors[i % colors.length],
        animationDelay: `${Math.random() * 0.35}s`,
        animationDuration: `${1.6 + Math.random() * 1.4}s`,
        transform: `rotate(${Math.random() * 360}deg)`,
        "--drift": `${(Math.random() - 0.5) * 220}px`,
      },
    });
    layer.append(s);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3400);
}

export function initials(name) {
  return (name || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

const AVATAR_COLORS = ["var(--farm)", "var(--not)", "var(--unsure)", "var(--good)", "var(--accent)"];

/** A round avatar with the name's initials, in a colour that stays the same for the same name. */
export function avatar(name) {
  let n = 0;
  for (const ch of name || "") n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return h("span", { class: "avatar", style: { "--av": AVATAR_COLORS[n % AVATAR_COLORS.length] } }, initials(name));
}

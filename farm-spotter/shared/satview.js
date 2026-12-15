// The satellite view of one card: proxied imagery tiles laid out around the site, with an optional
// overlay of the model's own 10 m Sentinel-2 patch ("model view", key M as in the Atlas).
//
// The server tells us, per zoom, where the site sits inside its tile (frac, in px of 256) and how
// many metres a pixel covers at zoom 17 (mpp17). Tiles are asked for by offset from the site's tile,
// so the browser never holds a coordinate.
//
// A view made with {pan: true} can be looked around: drag (one finger) to move it, pinch or the wheel
// to zoom, a double tap or "Back to the site" to centre the site again, "surroundings" to jump to the
// widest zoom and back. It stops where the server's tiles end (MAX_OFFSET), so it never shows a gap.

import { patchUrl, tileUrl } from "./api.js";
import { icon } from "./icons.js";
import { h } from "./ui.js";

const TILE = 256;
const MAX_OFFSET = 3; // the server serves offsets -3 … 3
const RETICLE_M = 300; // side of the "the site is here" box
const PATCH_M = 1280; // 128 px × 10 m
const MODEL_M = 640; // the centre the model reads

export class SatView {
  /**
   * @param {object} card  a public card: {cid, view: {frac, mpp17, z, zmin, zmax}, patch}
   * @param {object} opts  {zoom, reticle, controls, pan, attribution, onZoom}
   */
  constructor(card, opts = {}) {
    this.card = card;
    this.v = card.view;
    this.z = opts.zoom ?? this.v.z;
    this.opts = { reticle: true, controls: true, pan: false, attribution: "", ...opts };
    this.ai = false;
    this.px = 0; // where the site sits, in px from the middle of the view (panning moves it)
    this.py = 0;
    this.closeZ = null; // the zoom to go back to from the surroundings
    this.tiles = new Map();
    this.layer = h("div", { class: "sat-tiles" });
    this.reticle = h("div", { class: "sat-reticle", "aria-hidden": "true" }, h("i"), h("i"), h("i"), h("i"));
    this.patch = card.patch
      ? h("div", { class: "sat-patch", "aria-hidden": "true" },
          h("img", { alt: "", src: patchUrl(card.cid), draggable: "false" }),
          h("div", { class: "sat-patch-crop" }))
      : null;
    // Every card has the button, so it always behaves the same; a site without a patch says so.
    this.aiTag = h("div", { class: "sat-ai-tag" },
      card.patch ? "Model view: the 10 m pixels it learns from" : "No model view for this site yet");
    const stop = (e) => e.stopPropagation();
    const pan = this.opts.pan;
    this.wideBtn = pan
      ? h("button", { class: "sat-btn", "aria-label": "Show surroundings", "aria-pressed": "false",
          title: "Show surroundings (S)", onclick: () => this.toggleSurroundings() }, icon("map"))
      : null;
    this.controls = this.opts.controls
      ? h("div", { class: "sat-controls", onpointerdown: stop },
          h("button", { class: "sat-btn", "aria-label": "Zoom in", title: "Zoom in (+)", onclick: () => this.zoomIn() }, icon("plus")),
          h("button", { class: "sat-btn", "aria-label": "Zoom out", title: "Zoom out (−)", onclick: () => this.zoomOut() }, icon("minus")),
          this.wideBtn,
          h("button", { class: "sat-btn sat-ai", "aria-label": "Model view: what the model sees", "aria-pressed": "false",
            title: "Model view (M)", onclick: () => this.toggleAi() }, icon("pixels")))
      : null;
    this.home = pan
      ? h("button", { class: "sat-home", title: "Back to the site (C, or double-click)", onpointerdown: stop,
          onclick: () => this.centre() }, icon("target"), "Back to the site")
      : null;
    this.el = h(
      "div",
      { class: `sat${pan ? " pan" : ""}` },
      this.layer,
      this.patch,
      this.opts.reticle ? this.reticle : null,
      this.aiTag,
      this.home,
      this.controls,
      this.opts.attribution ? h("div", { class: "sat-attr" }, this.opts.attribution) : null,
    );
    if (pan) this.bindGestures();
    this.ro = new ResizeObserver(() => this.render());
    this.ro.observe(this.el);
  }

  mpp(z = this.z) {
    return this.v.mpp17 * Math.pow(2, 17 - z);
  }

  render() {
    const W = this.el.clientWidth;
    const H = this.el.clientHeight;
    if (!W || !H) return;
    const [fx, fy] = this.v.frac[String(this.z)];
    this.keepInside(W, H, fx, fy);
    const sx = W / 2 + this.px; // the site, in the view
    const sy = H / 2 + this.py;
    const ox = sx - fx;
    const oy = sy - fy;
    const clamp = (n) => Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, n));
    const x0 = clamp(Math.floor(-ox / TILE)), x1 = clamp(Math.floor((W - ox) / TILE));
    const y0 = clamp(Math.floor(-oy / TILE)), y1 = clamp(Math.floor((H - oy) / TILE));
    const want = new Set();
    for (let dy = y0; dy <= y1; dy++) {
      for (let dx = x0; dx <= x1; dx++) {
        const key = `${this.z}/${dx}/${dy}`;
        want.add(key);
        let img = this.tiles.get(key);
        if (!img) {
          img = h("img", { class: "sat-tile", alt: "", draggable: "false", src: tileUrl(this.card.cid, this.z, dx, dy) });
          img.addEventListener("load", () => img.classList.add("ready"));
          this.tiles.set(key, img);
          this.layer.append(img);
        }
        img.style.transform = `translate(${Math.round(ox + dx * TILE)}px, ${Math.round(oy + dy * TILE)}px)`; // whole pixels: no seams
      }
    }
    for (const [key, img] of this.tiles) {
      if (!want.has(key)) {
        img.remove();
        this.tiles.delete(key);
      }
    }
    const r = RETICLE_M / this.mpp();
    const showR = r > 26 && r < Math.min(W, H) * 0.92;
    const modelView = this.ai && this.patch;
    Object.assign(this.reticle.style, { left: `${sx}px`, top: `${sy}px`, width: `${r}px`, height: `${r}px`, opacity: showR && !modelView ? 1 : 0 });
    if (this.patch) {
      const p = PATCH_M / this.mpp();
      Object.assign(this.patch.style, { left: `${sx}px`, top: `${sy}px`, width: `${p}px`, height: `${p}px` });
      const c = this.patch.querySelector(".sat-patch-crop");
      c.style.width = c.style.height = `${(MODEL_M / PATCH_M) * 100}%`;
    }
    this.el.classList.toggle("off-site", Math.hypot(this.px, this.py) > 24);
    this.wideBtn?.setAttribute("aria-pressed", String(this.z === this.v.zmin));
    this.wideBtn?.setAttribute("aria-label", this.z === this.v.zmin ? "Back to the close-up" : "Show surroundings");
    this.el.dataset.zoom = this.z;
  }

  /** Keep the view inside the tiles the server serves (MAX_OFFSET tiles around the site's tile). */
  keepInside(W, H, fx, fy) {
    const fit = (p, half, f) => {
      const lo = half + f - (MAX_OFFSET + 1) * TILE;
      const hi = MAX_OFFSET * TILE + f - half;
      return lo > hi ? 0 : Math.max(lo, Math.min(hi, p));
    };
    this.px = fit(this.px, W / 2, fx);
    this.py = fit(this.py, H / 2, fy);
  }

  /** Zoom to z, keeping the point `at` ({x, y} in px from the middle of the view) in place; the middle by default. */
  setZoom(z, at = null) {
    z = Math.max(this.v.zmin, Math.min(this.v.zmax, z));
    if (z === this.z) return;
    const k = Math.pow(2, z - this.z);
    const ax = at?.x ?? 0;
    const ay = at?.y ?? 0;
    this.px = k * this.px + (1 - k) * ax;
    this.py = k * this.py + (1 - k) * ay;
    this.layer.style.transformOrigin = `${this.el.clientWidth / 2 + ax}px ${this.el.clientHeight / 2 + ay}px`;
    this.el.classList.remove("zoom-in", "zoom-out");
    void this.el.offsetWidth;
    this.el.classList.add(z > this.z ? "zoom-in" : "zoom-out");
    this.z = z;
    this.render();
    this.opts.onZoom?.(z);
  }
  zoomIn() {
    this.setZoom(this.z + 1);
  }
  zoomOut() {
    this.setZoom(this.z - 1);
  }

  /** The widest zoom, to see what is around the site; again to go back to where the player was. */
  toggleSurroundings() {
    if (this.z > this.v.zmin) {
      this.closeZ = this.z;
      this.setZoom(this.v.zmin);
    } else {
      this.setZoom(this.closeZ ?? this.v.z);
    }
  }

  /** Back to the site: the site in the middle again. */
  centre() {
    if (!this.px && !this.py) return;
    this.px = this.py = 0;
    this.el.classList.add("gliding");
    clearTimeout(this.glide);
    this.glide = setTimeout(() => this.el.classList.remove("gliding"), 300);
    this.render();
  }

  /** {pan: true}: drag to move, pinch or wheel to zoom, double tap to centre. The holder (a card) never sees these. */
  bindGestures() {
    const el = this.el;
    const pts = new Map(); // pointer id → {x, y}
    let pinch = null; // the fingers' distance at the last zoom step
    let moved = 0;
    let lastTap = 0;
    const fromMiddle = (x, y) => {
      const r = el.getBoundingClientRect();
      return { x: x - r.left - r.width / 2, y: y - r.top - r.height / 2 };
    };
    const two = () => [...pts.values()].slice(0, 2);
    el.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = pts.size > 1 ? Infinity : 0;
      if (pts.size === 2) {
        const [a, b] = two();
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
      el.classList.add("panning");
    });
    el.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        this.px += dx;
        this.py += dy;
        this.render();
      } else if (pinch) {
        const [a, b] = two();
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > pinch * 1.5 || d < pinch / 1.5) {
          this.setZoom(this.z + (d > pinch ? 1 : -1), fromMiddle((a.x + b.x) / 2, (a.y + b.y) / 2));
          pinch = d;
        }
      }
    });
    const up = (e) => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size < 2) pinch = null;
      if (pts.size) return;
      el.classList.remove("panning");
      if (e.type !== "pointerup" || moved > 8) return;
      if (e.timeStamp - lastTap < 350) {
        lastTap = 0;
        this.centre();
      } else {
        lastTap = e.timeStamp;
      }
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    // One wheel notch (or a trackpad pinch) is one zoom level, towards the pointer.
    let sum = 0;
    let quietUntil = 0;
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      if (e.timeStamp < quietUntil) return;
      sum += e.deltaMode ? e.deltaY * 40 : e.deltaY;
      if (Math.abs(sum) < 50) return;
      this.setZoom(this.z + (sum < 0 ? 1 : -1), fromMiddle(e.clientX, e.clientY));
      sum = 0;
      quietUntil = e.timeStamp + 250;
    }, { passive: false });
  }

  toggleAi(on = !this.ai) {
    this.ai = on;
    this.el.classList.toggle("ai-on", on);
    this.controls?.querySelector(".sat-ai")?.setAttribute("aria-pressed", String(on));
    this.render();
  }

  destroy() {
    this.ro.disconnect();
    clearTimeout(this.glide);
  }

  /** A small still of a card (the tiles around the site, already cached by the big view). */
  static thumb(card, z = card.view.z, size = 64) {
    const [fx, fy] = card.view.frac[String(z)];
    return tileThumb((dx, dy) => tileUrl(card.cid, z, dx, dy), fx, fy, size);
  }

  /** Warm the browser cache with a card's central tiles at its default zoom. */
  static preload(card, w = 420, hgt = 560) {
    const v = card.view;
    const [fx, fy] = v.frac[String(v.z)];
    const ox = w / 2 - fx, oy = hgt / 2 - fy;
    for (let dy = Math.floor(-oy / TILE); dy <= Math.floor((hgt - oy) / TILE); dy++) {
      for (let dx = Math.floor(-ox / TILE); dx <= Math.floor((w - ox) / TILE); dx++) {
        if (Math.abs(dx) <= MAX_OFFSET && Math.abs(dy) <= MAX_OFFSET) new Image().src = tileUrl(card.cid, v.z, dx, dy);
      }
    }
    if (card.patch) new Image().src = patchUrl(card.cid);
  }
}

/**
 * A small still around a point: the 3 × 3 tiles around it as background images, shrunk by `scale`.
 * `urlFor(dx, dy)` gives the tile at that offset from the one holding the point; (fx, fy) is where the
 * point sits inside its tile, in px of 256; `size` is the still's CSS size in px.
 */
export function tileThumb(urlFor, fx, fy, size = 64, scale = 0.3) {
  const images = [];
  const positions = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      images.push(`url("${urlFor(dx, dy)}")`);
      positions.push(`${size / 2 + (dx * TILE - fx) * scale}px ${size / 2 + (dy * TILE - fy) * scale}px`);
    }
  }
  return h("span", {
    class: "sat-thumb",
    "aria-hidden": "true",
    style: {
      width: `${size}px`,
      height: `${size}px`,
      backgroundImage: images.join(", "),
      backgroundPosition: positions.join(", "),
      backgroundSize: `${TILE * scale}px ${TILE * scale}px`,
      backgroundRepeat: "no-repeat",
    },
  });
}

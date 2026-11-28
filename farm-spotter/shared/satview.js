// The satellite view of one card: proxied imagery tiles laid out around the site, with an optional
// overlay of the model's own 10 m Sentinel-2 patch ("model view", key M as in the Atlas).
//
// The server tells us, per zoom, where the site sits inside its tile (frac, in px of 256) and how
// many metres a pixel covers at zoom 17 (mpp17). Tiles are asked for by offset from the site's tile,
// so the browser never holds a coordinate.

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
   * @param {object} opts  {zoom, reticle, controls, attribution, onZoom}
   */
  constructor(card, opts = {}) {
    this.card = card;
    this.v = card.view;
    this.z = opts.zoom ?? this.v.z;
    this.opts = { reticle: true, controls: true, attribution: "", ...opts };
    this.ai = false;
    this.tiles = new Map();
    this.layer = h("div", { class: "sat-tiles" });
    this.reticle = h("div", { class: "sat-reticle", "aria-hidden": "true" }, h("i"), h("i"), h("i"), h("i"));
    this.patch = card.patch
      ? h("div", { class: "sat-patch", "aria-hidden": "true" },
          h("img", { alt: "", src: patchUrl(card.cid), draggable: "false" }),
          h("div", { class: "sat-patch-crop" }))
      : null;
    this.aiTag = h("div", { class: "sat-ai-tag" }, "Model view: the 10 m pixels it learns from");
    const stop = (e) => e.stopPropagation();
    this.controls = this.opts.controls
      ? h("div", { class: "sat-controls", onpointerdown: stop },
          h("button", { class: "sat-btn", "aria-label": "Zoom in", title: "Zoom in (+)", onclick: () => this.zoomIn() }, icon("plus")),
          h("button", { class: "sat-btn", "aria-label": "Zoom out", title: "Zoom out (−)", onclick: () => this.zoomOut() }, icon("minus")),
          card.patch
            ? h("button", { class: "sat-btn sat-ai", "aria-label": "Model view: what the model sees", "aria-pressed": "false",
                title: "Model view (M)", onclick: () => this.toggleAi() }, icon("pixels"))
            : null)
      : null;
    this.el = h(
      "div",
      { class: "sat" },
      this.layer,
      this.patch,
      this.opts.reticle ? this.reticle : null,
      this.aiTag,
      this.controls,
      this.opts.attribution ? h("div", { class: "sat-attr" }, this.opts.attribution) : null,
    );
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
    const ox = W / 2 - fx;
    const oy = H / 2 - fy;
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
    Object.assign(this.reticle.style, { width: `${r}px`, height: `${r}px`, opacity: showR && !this.ai ? 1 : 0 });
    if (this.patch) {
      const p = PATCH_M / this.mpp();
      Object.assign(this.patch.style, { width: `${p}px`, height: `${p}px` });
      const c = this.patch.querySelector(".sat-patch-crop");
      c.style.width = c.style.height = `${(MODEL_M / PATCH_M) * 100}%`;
    }
    this.el.dataset.zoom = this.z;
  }

  setZoom(z) {
    z = Math.max(this.v.zmin, Math.min(this.v.zmax, z));
    if (z === this.z) return;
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

  toggleAi(on = !this.ai) {
    if (!this.patch) return;
    this.ai = on;
    this.el.classList.toggle("ai-on", on);
    this.controls?.querySelector(".sat-ai")?.setAttribute("aria-pressed", String(on));
    this.render();
  }

  destroy() {
    this.ro.disconnect();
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

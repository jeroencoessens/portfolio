// The debug panel: live read-outs plus knobs for testing at a desk or in the field. Its sections fold, so it
// stays short on a phone. The markup is template.js; what the knobs do is app/debug/debug-hooks.js.

import { copyText } from './device.js';
import { debugTemplate, SLIDERS } from './template.js';

export class DebugPanel {
  /**
   * @param {HTMLElement} el
   * @param {object} opts  the settings (app/base/settings.js), plus radiusM, knowM, decoys and presets [{name, lat, lng}]
   */
  constructor(el, opts) {
    this.el = el;
    this.handlers = {};
    this.logAt = 0; // when the log section was last refreshed
    el.innerHTML = debugTemplate(opts);
    this.fields = Object.fromEntries([...el.querySelectorAll('[data-f]')].map((n) => [n.dataset.f, n]));

    const each = (attr, type, fn) => el.querySelectorAll(`[data-${attr}]`).forEach((n) => n.addEventListener(type, () => fn(n.dataset[attr], n)));
    each('mode', 'click', (mode) => this.handlers.mode(mode));
    each('check', 'change', (name, n) => this.handlers[name](n.checked));
    each('override', 'change', (name, n) => this.handlers.override(name, n.value === '' ? null : name === 'tempC' ? Number(n.value) : n.value));
    each('act', 'click', (name) => (name === 'copyLog' ? this.#copyLog() : this.handlers[name]()));
    el.querySelector('[data-act="clearLog"]').addEventListener('click', () => this.#refreshLog(true));
    for (const n of el.querySelectorAll('[data-slider]')) {
      const name = n.dataset.slider;
      const { to, text, late } = SLIDERS[name];
      const value = () => to(Number(n.value));
      n.addEventListener('input', () => (this.fields[name].textContent = text(value())));
      n.addEventListener(late ? 'change' : 'input', () => this.handlers[name](value()));
    }

    const preset = el.querySelector('#dbg-preset');
    preset.addEventListener('change', () => {
      if (preset.value !== '') this.handlers.goto(opts.presets[Number(preset.value)]);
      preset.value = '';
    });
    el.querySelector('#dbg-search').addEventListener('submit', (e) => {
      e.preventDefault();
      this.#search(e.target);
    });
    el.querySelector('#dbg-log').addEventListener('toggle', () => this.#refreshLog(true));
    el.addEventListener('keydown', (e) => e.stopPropagation()); // keys typed here must not walk the demo player
  }

  /**
   * Register what the controls do: one handler per data-act, data-check and data-slider name in template.js, plus
   * mode('gps'|'sim'), goto(preset), search(text), override(name, value), and for the log: logText() → string,
   * logCounts() → {lines, warnings, errors}, logTail() → string, logCopied(ok, lines).
   */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  get open() {
    return !this.el.hidden;
  }

  set open(v) {
    this.el.hidden = !v;
  }

  setMode(mode) {
    this.el.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  }

  /** Move a slider (e.g. after "Back to defaults"). */
  setSlider(name, value) {
    this.el.querySelector(`[data-slider="${name}"]`).value = SLIDERS[name].from(value).toFixed(1);
    this.fields[name].textContent = SLIDERS[name].text(value);
  }

  async #search(form) {
    const input = form.querySelector('input');
    const go = form.querySelector('button');
    const q = input.value.trim();
    if (!q) return;
    go.disabled = true; // Nominatim allows 1 request a second: one search at a time
    try {
      await this.handlers.search(q);
      input.blur(); // closes the phone keyboard
    } finally {
      setTimeout(() => (go.disabled = false), 1100);
    }
  }

  // --- the log ------------------------------------------------------------------------------------------

  /** Straight from the tap: iOS only allows the clipboard inside one. Not allowed: show the log selected. */
  async #copyLog() {
    const text = this.handlers.logText();
    const ok = await copyText(text);
    if (!ok) this.#selectLog(text);
    this.handlers.logCopied(ok, text.split('\n').length);
  }

  #selectLog(text) {
    const pre = this.el.querySelector('#dbg-log-tail');
    pre.textContent = text;
    this.logAt = Infinity; // leave it alone until the section is opened again
    const range = document.createRange();
    range.selectNodeContents(pre);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  }

  /** Counts in the section's title, the last lines when it's open. At most once a second. */
  #refreshLog(force = false) {
    const now = performance.now();
    if (!force && now - this.logAt < 1000) return;
    this.logAt = now;
    const { lines, warnings, errors } = this.handlers.logCounts();
    this.fields.logcount.textContent = `${lines} lines${warnings ? ` · ${warnings} warnings` : ''}${errors ? ` · ${errors} errors` : ''}`;
    if (this.el.querySelector('#dbg-log').open) this.el.querySelector('#dbg-log-tail').textContent = this.handlers.logTail();
  }

  /** A text for each read-out (data-f in template.js), a few times a second: app/debug/debug-hooks.js readings(). */
  update(texts) {
    if (!this.open) return;
    this.#refreshLog();
    for (const [f, text] of Object.entries(texts)) this.fields[f].textContent = text;
  }
}

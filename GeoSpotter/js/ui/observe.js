// "Observe": the scan-and-collect moment, without AI or a camera.
//
// 1. Viewfinder: the creature (its archetype icon) drifts; a focus ring breathes in and
//    out. Tap Snap while the ring lines up with the frame (it turns green). Rarer species
//    breathe faster and the window is tighter. A miss just says "a bit blurry", no penalty.
// 2. Reveal card: name, scientific name, group, rarity, a true fact, and where/when you
//    found it (biome, season, time of day). This is the "card flip" from the Photo Garden brief.
//
// What you can find is decided by the seeded spawn and the catalogue, not by recognising
// a photo, so the art stays consistent and there's no per-scan cost.
//
// Resources (Pokéstop loop): every Snap uses one film; a berry makes the animal hold still
// (wider window, slower ring) for this encounter. Film and berries come from stops.

import { svgIcon } from '../data/icons.js';

const $ = (id) => document.getElementById(id);
const NOUN = { bird: 'bird', mammal: 'mammal', insect: 'insect', spider: 'spider', mollusc: 'snail', amphibian: 'amphibian', reptile: 'reptile', fish: 'fish', plant: 'plant', tree: 'tree', fungus: 'mushroom' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export class ObserveUI {
  /**
   * @param {object} cfg
   * @param {{count:(id:string)=>number, use:(id:string)=>boolean}} bag  the inventory
   */
  constructor(cfg, bag) {
    this.cfg = cfg;
    this.bag = bag;
    this.el = $('observe');
    this.el.innerHTML = `
      <div class="observe-panel" id="observe-panel">
        <p class="observe-kicker" id="observe-kicker"></p>
        <div class="viewfinder" id="viewfinder" aria-hidden="true">
          <div class="vf-frame"></div>
          <div class="vf-ring" id="vf-ring"></div>
          <div class="vf-subject" id="vf-subject"></div>
        </div>
        <p class="observe-hint" id="observe-hint" aria-live="polite">Tap <b>Snap</b> when the ring turns green</p>
        <div class="observe-actions">
          <div class="observe-row">
            <span class="film-count" id="observe-film" title="Film left">${svgIcon('ui:film', { size: 18 })}<b></b></span>
            <button class="btn-game observe" id="observe-snap" type="button">${svgIcon('ui:camera', { size: 22 })}<span>Snap</span></button>
            <button class="btn-round btn-small-round berry-btn" id="observe-berry" type="button" aria-label="Offer a berry" title="Offer a berry">${svgIcon('art:berry', { size: 20, color: '#d94b6a' })}<span class="btn-badge" id="observe-berries"></span></button>
          </div>
          <button class="btn-quiet" id="observe-leave" type="button">Leave it be</button>
        </div>
      </div>
      <div class="reveal" id="reveal" hidden>
        <div class="reveal-art" id="reveal-art"></div>
        <div class="reveal-tags" id="reveal-tags"></div>
        <h2 id="reveal-name"></h2>
        <p class="reveal-sci" id="reveal-sci"></p>
        <p class="reveal-meta" id="reveal-meta"></p>
        <p class="reveal-fact" id="reveal-fact"></p>
        <div class="reveal-chips" id="reveal-chips"></div>
        <p class="reveal-points" id="reveal-points"></p>
        <button class="btn-game" id="reveal-done" type="button"><span>Add to field guide</span></button>
      </div>`;
    $('observe-snap').addEventListener('click', () => this.#snap());
    $('observe-berry').addEventListener('click', () => this.#berry());
    $('observe-leave').addEventListener('click', () => this.#finish('left'));
    $('reveal-done').addEventListener('click', () => this.#close());
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.#finish('left');
      e.stopPropagation(); // don't walk the demo player while this is open
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /**
   * Show the viewfinder. Resolves 'observed' or 'left'.
   * @param {{entry:object, known:boolean, biomeLabel:string}} o
   */
  open({ entry, known, biomeLabel }) {
    this.entry = entry;
    this.misses = 0;
    $('observe-panel').hidden = false;
    $('reveal').hidden = true;
    const where = biomeLabel.toLowerCase();
    const noun = NOUN[entry.group] || 'creature';
    $('observe-kicker').textContent = known
      ? `A ${entry.name.toLowerCase()} in the ${where}`
      : entry.group === 'plant' || entry.group === 'tree' || entry.group === 'fungus'
        ? `An unfamiliar ${noun} in the ${where}…`
        : `Something is moving in the ${where}… a ${noun}?`;
    $('observe-hint').innerHTML = 'Tap <b>Snap</b> when the ring turns green';
    $('vf-subject').innerHTML = svgIcon(`art:${entry.art}`, { size: 64, color: known ? entry.tint : '#5f6f68', stroke: 1.8 });
    $('vf-subject').style.setProperty('--tint', entry.tint);
    // Faster breathing and a tighter window for rarer finds.
    this.speed = 1.6 + entry.rarity * 0.45; // radians per second
    this.tolerance = [0, 0.16, 0.13, 0.1, 0.08][entry.rarity] || 0.12;
    this.berried = false;
    this.#counts();
    this.t0 = performance.now();
    this.el.hidden = false;
    $('observe-snap').focus({ preventScroll: true });
    this.#animate();
    return new Promise((resolve) => (this.resolve = resolve));
  }

  #ringScale(now = performance.now()) {
    const t = (now - this.t0) / 1000;
    return 1 + 0.55 * Math.sin(t * this.speed);
  }

  #animate() {
    cancelAnimationFrame(this.raf);
    const step = (now) => {
      if (this.el.hidden || !$('reveal').hidden) return;
      const s = this.#ringScale(now);
      const ring = $('vf-ring');
      ring.style.transform = `translate(-50%, -50%) scale(${s.toFixed(3)})`;
      ring.classList.toggle('sharp', Math.abs(s - 1) < this.tolerance);
      const t = (now - this.t0) / 1000;
      $('vf-subject').style.transform = `translate(calc(-50% + ${(Math.sin(t * 0.9) * 22).toFixed(1)}px), calc(-50% + ${(Math.cos(t * 1.3) * 12).toFixed(1)}px))`;
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  #counts() {
    const film = this.bag.count('film');
    const berries = this.bag.count('berry');
    $('observe-film').querySelector('b').textContent = String(film);
    $('observe-film').classList.toggle('out', film === 0);
    $('observe-snap').classList.toggle('dim', film === 0);
    $('observe-berries').textContent = String(berries);
    $('observe-berry').disabled = berries === 0 || this.berried;
    $('observe-berry').classList.toggle('used', this.berried);
  }

  #berry() {
    if (this.berried || !this.bag.use('berry')) return;
    const B = this.cfg.BERRY_EFFECT;
    // Keep the ring's phase continuous when slowing it down.
    const now = performance.now();
    const t = (now - this.t0) / 1000;
    this.speed *= B.SPEED;
    this.t0 = now - (t / B.SPEED) * 1000;
    this.tolerance *= B.WINDOW;
    this.berried = true;
    $('observe-hint').textContent = 'It takes the berry and holds still.';
    this.#counts();
  }

  #snap() {
    if (!this.bag.use('film')) {
      $('observe-hint').textContent = 'Out of film. Visit a stop to get more.';
      this.#counts();
      return;
    }
    this.#counts();
    if (Math.abs(this.#ringScale() - 1) < this.tolerance) return this.#finish('observed');
    this.misses++;
    const vf = $('viewfinder');
    vf.classList.remove('blur');
    void vf.offsetWidth;
    vf.classList.add('blur');
    $('observe-hint').textContent = this.misses > 2 ? 'Take your time: wait for the green ring.' : 'A bit blurry. Try again.';
    navigator.vibrate?.(20);
  }

  #finish(result) {
    cancelAnimationFrame(this.raf);
    if (result === 'left') this.#close();
    this.resolve?.(result);
    this.resolve = null;
  }

  /**
   * Flip to the reveal card.
   * @param {{entry, record, first:boolean, points:number, chips:{icon:string,label:string}[]}} o
   */
  reveal({ entry, record, first, points, chips }) {
    $('observe-panel').hidden = true;
    const r = $('reveal');
    r.hidden = false;
    r.style.setProperty('--tint', entry.tint);
    $('reveal-art').innerHTML = svgIcon(`art:${entry.art}`, { size: 72, color: '#ffffff', stroke: 1.8 });
    $('reveal-tags').innerHTML = first ? '<span class="tag tag-new">New to your guide</span>' : `<span class="tag tag-seen">Seen ${record.count}×</span>`;
    $('reveal-name').textContent = entry.name;
    $('reveal-sci').textContent = entry.sci || '';
    const stars = '★'.repeat(entry.rarity) + '☆'.repeat(4 - entry.rarity);
    $('reveal-meta').innerHTML = `${esc(this.cfg.GROUPS[entry.group] || entry.group)} · <span class="stars" aria-label="${esc(this.cfg.RARITY[entry.rarity])}">${stars}</span> ${esc(this.cfg.RARITY[entry.rarity] || '')}`;
    $('reveal-fact').textContent = entry.fact || '';
    $('reveal-chips').innerHTML = chips.map((c) => `<span class="chip">${svgIcon(c.icon, { size: 14 })}${esc(c.label)}</span>`).join('');
    $('reveal-points').textContent = `+${points} points${first ? ' (new species ×2)' : ''}`;
    $('reveal-done').focus({ preventScroll: true });
  }

  #close() {
    cancelAnimationFrame(this.raf);
    this.el.hidden = true;
    const cb = this.onClosed;
    this.onClosed = null;
    cb?.();
  }
}

// "Observe": the scan-and-collect moment, without AI or a camera.
//
// 1. Viewfinder: the creature (its archetype icon) drifts; a focus ring breathes in and
//    out. Tap Snap while the ring lines up with the frame (it turns green). Rarer species
//    breathe faster and the window is tighter.
// 2. The shot: how close the ring is to the frame decides it — Clear, Sharp or Perfect
//    (CONFIG.SNAP; our own words for Pokémon GO's Nice/Great/Excellent). Better shots earn
//    more XP and pollen, and make it less likely the animal darts out of frame at the last
//    second (the "escape", like a Pokémon breaking out of the ball). A miss is just blurry.
// 3. Reveal card: name, scientific name, group, rarity, a true fact, where/when you found it,
//    and the rewards (shot bonus, pollen).
//
// Every Snap uses one film of the selected kind (better film = wider window, fewer escapes).
// A berry calms the animal: slower ring, wider window, fewer escapes. All from stops.

import { svgIcon } from '../data/icons.js';

const $ = (id) => document.getElementById(id);
const NOUN = { bird: 'bird', mammal: 'mammal', insect: 'insect', spider: 'spider', mollusc: 'snail', amphibian: 'amphibian', reptile: 'reptile', fish: 'fish', plant: 'plant', tree: 'tree', fungus: 'mushroom' };
const PLANTS = new Set(['plant', 'tree', 'fungus']);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Browsers block vibrate() until the user has tapped the page.
const buzz = (p) => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(p);

export class ObserveUI {
  /**
   * @param {object} cfg
   * @param {{count:(id:string)=>number, use:(id:string)=>boolean}} bag  the inventory
   */
  constructor(cfg, bag) {
    this.cfg = cfg;
    this.bag = bag;
    this.films = Object.entries(cfg.ITEMS).filter(([, it]) => it.film).map(([id]) => id); // cheapest first
    this.filmId = this.films[0];
    this.el = $('observe');
    this.el.innerHTML = `
      <div class="observe-panel" id="observe-panel">
        <p class="observe-kicker" id="observe-kicker"></p>
        <div class="viewfinder" id="viewfinder" aria-hidden="true">
          <div class="vf-frame"></div>
          <div class="vf-ring" id="vf-ring"></div>
          <div class="vf-subject" id="vf-subject"></div>
          <div class="vf-pop" id="vf-pop" hidden></div>
        </div>
        <p class="observe-hint" id="observe-hint" aria-live="polite">Tap <b>Snap</b> when the ring turns green</p>
        <div class="observe-actions">
          <div class="observe-row">
            <button class="film-pick" id="observe-film" type="button" aria-label="Change film" title="Change film"></button>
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
        <ul class="reveal-rewards" id="reveal-rewards"></ul>
        <button class="btn-game" id="reveal-done" type="button"><span>Add to sticker book</span></button>
      </div>`;
    $('observe-snap').addEventListener('click', () => this.#snap());
    $('observe-berry').addEventListener('click', () => this.#berry());
    $('observe-film').addEventListener('click', () => this.#nextFilm());
    $('observe-leave').addEventListener('click', () => this.#finish({ result: 'left' }));
    $('reveal-done').addEventListener('click', () => this.#close());
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.#finish({ result: 'left' });
      e.stopPropagation(); // don't walk the demo player while this is open
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /** Total film of every kind. */
  filmLeft() {
    return this.films.reduce((n, id) => n + this.bag.count(id), 0);
  }

  /**
   * Show the viewfinder. Resolves {result: 'observed', tier, film} or {result: 'left'}.
   * @param {{entry:object, known:boolean, biomeLabel:string}} o
   */
  open({ entry, known, biomeLabel }) {
    this.entry = entry;
    this.misses = 0;
    this.busy = false;
    $('observe-panel').hidden = false;
    $('reveal').hidden = true;
    $('vf-pop').hidden = true;
    const where = biomeLabel.toLowerCase();
    const noun = NOUN[entry.group] || 'creature';
    $('observe-kicker').textContent = known
      ? `A ${entry.name.toLowerCase()} in the ${where}`
      : PLANTS.has(entry.group)
        ? `An unfamiliar ${noun} in the ${where}…`
        : `Something is moving in the ${where}… a ${noun}?`;
    $('observe-hint').innerHTML = 'Tap <b>Snap</b> when the ring turns green';
    $('vf-subject').innerHTML = svgIcon(`art:${entry.art}`, { size: 64, color: known ? entry.tint : '#5f6f68', stroke: 1.8 });
    $('vf-subject').style.setProperty('--tint', entry.tint);
    $('vf-subject').classList.remove('gone');
    // Faster breathing and a tighter window for rarer finds.
    this.speed = 1.6 + entry.rarity * 0.45; // radians per second
    this.tolerance = [0, 0.16, 0.13, 0.1, 0.08][entry.rarity] || 0.12;
    this.berried = false;
    if (!this.bag.count(this.filmId)) this.#nextFilm(true);
    this.#counts();
    this.t0 = performance.now();
    this.el.hidden = false;
    $('observe-snap').focus({ preventScroll: true });
    this.#animate();
    return new Promise((resolve) => (this.resolve = resolve));
  }

  /** The focus window right now: species × berry × film. */
  #window() {
    return this.tolerance * (this.cfg.ITEMS[this.filmId]?.film?.window || 1);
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
      const d = Math.abs(s - 1);
      const w = this.#window();
      ring.classList.toggle('sharp', d < w);
      ring.classList.toggle('perfect', d < w / 3);
      if (!this.busy) {
        const t = (now - this.t0) / 1000;
        $('vf-subject').style.transform = `translate(calc(-50% + ${(Math.sin(t * 0.9) * 22).toFixed(1)}px), calc(-50% + ${(Math.cos(t * 1.3) * 12).toFixed(1)}px))`;
      }
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  #counts() {
    const it = this.cfg.ITEMS[this.filmId];
    const n = this.bag.count(this.filmId);
    const pick = $('observe-film');
    pick.style.setProperty('--c', it.color);
    pick.innerHTML = `${svgIcon(it.icon, { size: 18, color: it.color })}<b>${n}</b><small>${esc(it.short || it.label)}</small>`;
    pick.classList.toggle('out', this.filmLeft() === 0);
    pick.disabled = this.films.filter((id) => this.bag.count(id) > 0).length < 2 && n > 0;
    $('observe-snap').classList.toggle('dim', n === 0);
    const berries = this.bag.count('berry');
    $('observe-berries').textContent = String(berries);
    $('observe-berry').disabled = berries === 0 || this.berried;
    $('observe-berry').classList.toggle('used', this.berried);
  }

  /** Switch to the next kind of film you have (better film = wider window, fewer escapes). */
  #nextFilm(silent = false) {
    const have = this.films.filter((id) => this.bag.count(id) > 0);
    if (!have.length) return;
    const i = have.indexOf(this.filmId);
    this.filmId = have[(i + 1) % have.length];
    if (!silent) {
      this.#counts();
      $('observe-hint').textContent = `${this.cfg.ITEMS[this.filmId].label} loaded.`;
    }
  }

  #berry() {
    if (this.berried || this.busy || !this.bag.use('berry')) return;
    const B = this.cfg.BERRY_EFFECT;
    // Keep the ring's phase continuous when slowing it down.
    const now = performance.now();
    const t = (now - this.t0) / 1000;
    this.speed *= B.SPEED;
    this.t0 = now - (t / B.SPEED) * 1000;
    this.tolerance *= B.WINDOW;
    this.berried = true;
    $('observe-hint').textContent = PLANTS.has(this.entry.group) ? 'The wind drops. Steady now.' : 'It takes the berry and calms down.';
    this.#counts();
  }

  /** Big word over the viewfinder: the shot tier, or "Blurry", or "Gone!". */
  #pop(text, color) {
    const el = $('vf-pop');
    el.textContent = text;
    el.style.setProperty('--c', color);
    el.hidden = false;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  async #snap() {
    if (this.busy) return;
    if (!this.bag.use(this.filmId)) {
      if (this.filmLeft()) this.#nextFilm(true);
      $('observe-hint').textContent = this.filmLeft() ? 'Out of that film: switched to another.' : 'Out of film. Visit a stop to get more.';
      this.#counts();
      return;
    }
    const film = this.filmId;
    if (!this.bag.count(film) && this.filmLeft()) this.#nextFilm(true);
    this.#counts();
    const d = Math.abs(this.#ringScale() - 1);
    const w = this.#window();
    const vf = $('viewfinder');
    if (d >= w) {
      this.misses++;
      vf.classList.remove('blur');
      void vf.offsetWidth;
      vf.classList.add('blur');
      this.#pop('Blurry', '#8a979e');
      $('observe-hint').textContent = this.misses > 2 ? 'Take your time: wait for the green ring.' : 'A bit blurry. Try again.';
      buzz(20);
      return;
    }
    const tier = d < w / 3 ? 'perfect' : d < (2 * w) / 3 ? 'sharp' : 'clear';
    const T = this.cfg.SNAP.TIERS[tier];
    const e = this.entry;
    // Does it dart out of frame at the last second? Better shot, better film, a berry: less likely.
    const escape =
      this.cfg.SNAP.ESCAPE_BASE[e.rarity] *
      (PLANTS.has(e.group) ? this.cfg.SNAP.PLANT_ESCAPE : 1) *
      T.escape *
      (this.cfg.ITEMS[film].film?.escape ?? 1) *
      (this.berried ? this.cfg.BERRY_EFFECT.ESCAPE : 1);
    this.busy = true;
    this.#pop(T.label, T.color);
    buzz(tier === 'perfect' ? [20, 30, 20] : 20);
    await wait(650);
    if (Math.random() < escape) {
      // The fail state: the subject leaves the frame just as the shutter clicks.
      const subject = $('vf-subject');
      subject.classList.add('gone');
      this.#pop(PLANTS.has(e.group) ? 'Wind!' : 'Gone!', '#c0392b');
      $('observe-hint').textContent = PLANTS.has(e.group)
        ? 'A gust of wind shook it right as you snapped.'
        : 'It darted out of frame at the last second! Try again.';
      await wait(1100);
      subject.classList.remove('gone');
      this.busy = false;
      this.#counts();
      return;
    }
    this.#finish({ result: 'observed', tier, film });
  }

  #finish(result) {
    cancelAnimationFrame(this.raf);
    if (result.result === 'left') this.#close();
    this.resolve?.(result);
    this.resolve = null;
  }

  /**
   * Flip to the reveal card.
   * @param {{entry, record, first:boolean, tier:string, rewards:{icon:string,label:string,value:string,color?:string}[],
   *          chips:{icon:string,label:string}[]}} o
   */
  reveal({ entry, record, first, tier, rewards, chips }) {
    $('observe-panel').hidden = true;
    const r = $('reveal');
    r.hidden = false;
    r.style.setProperty('--tint', entry.tint);
    const T = this.cfg.SNAP.TIERS[tier];
    $('reveal-art').innerHTML = svgIcon(`art:${entry.art}`, { size: 72, color: '#ffffff', stroke: 1.8 });
    $('reveal-tags').innerHTML =
      `<span class="tag tag-shot" style="--c:${T.color}">${esc(T.label)}</span>` +
      (first ? '<span class="tag tag-new">New</span>' : `<span class="tag tag-seen">Seen ${record.count}×</span>`);
    $('reveal-name').textContent = entry.name;
    $('reveal-sci').textContent = entry.sci || '';
    const stars = '★'.repeat(entry.rarity) + '☆'.repeat(4 - entry.rarity);
    $('reveal-meta').innerHTML = `${esc(this.cfg.GROUPS[entry.group] || entry.group)} · <span class="stars" aria-label="${esc(this.cfg.RARITY[entry.rarity])}">${stars}</span> ${esc(this.cfg.RARITY[entry.rarity] || '')}`;
    $('reveal-fact').textContent = entry.fact || '';
    $('reveal-chips').innerHTML = chips.map((c) => `<span class="chip">${svgIcon(c.icon, { size: 14 })}${esc(c.label)}</span>`).join('');
    $('reveal-rewards').innerHTML = rewards
      .map((w) => `<li>${svgIcon(w.icon, { size: 16, color: w.color })}<span>${esc(w.label)}</span><b>${esc(w.value)}</b></li>`)
      .join('');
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

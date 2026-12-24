// The photo game (the Observe action), full screen, with the animal's real 3D model (render/photo/viewfinder.js).
// The encounter itself (the ring, moments, nervousness, which shot a tap makes, startles) is
// core/photo-session.js; this screen shows it and passes on what the player does. What a photo pays and
// where it's kept is app/photo.js. No AI and no device camera: what you meet comes from the seeded spawn.
//
// Easy to start: a focus ring breathes around the animal and slows as it passes the dashed target ring. Tap ANYWHERE
// when they meet: Clear, Sharp or Perfect. A tap counts what you SAW as your finger came down, so it feels
// fair. More to discover, one hint at a time (tips.js): it strikes a pose (Moment), get closer (Close-up), walk
// around it until the real sun is behind you (Good light). Coming close, moving fast and missing make it nervous,
// and a nervous animal may startle: the shot is lost and you try again. It never runs off.
// Plants, trees and fungi are studied: focus brackets instead of a ring, nothing blurs and nothing startles.
//
// Built to be played thousands of times: every step that waits checks that it still belongs to this opening (leaving
// mid-shot can't settle the next one), and a double tap never burns two films.

import { groupNoun, isStill } from '../../core/groups.js';
import { goodLight } from '../../core/photo.js';
import { PhotoSession } from '../../core/photo-session.js';
import { svgIcon } from '../../data/icons.js';
import { buzz } from '../bubbles.js';
import { closeDock } from '../close-dock.js';
import { esc } from '../format.js';
import { replay, wait } from '../motion.js';
import { photoGestures } from './gestures.js';
import { PhotoOverlay } from './overlay.js';
import { RevealCard } from './reveal-card.js';
import { Tips } from './tips.js';

const ADMIRE_MS = 850; // the shot's word and bonuses, before the card (or the startle)
const KEY_DEG = 8; // an arrow key walks this far around it…
const KEY_ZOOM = 0.08; // …or zooms this much
// CSS animations of the same element: one at a time (photo-game.css).
const LENS_MOVES = ['opening', 'blurry', 'startled'];
const FILM_MOVES = ['bump', 'shake'];
const PARTS = ['canvas', 'ui', 'leave', 'kicker', 'light', 'nerves', 'nerves-icon', 'nerves-fill', 'focus', 'ring', 'spark', 'alert', 'zoom', 'zoom-fill', 'pop', 'bonuses', 'hint', 'film', 'berry', 'berries', 'shutter', 'flash'];

const HTML = `
  <canvas class="photo-canvas" id="photo-canvas" aria-hidden="true"></canvas>
  <div class="photo-shade" aria-hidden="true"></div>
  <div class="photo-ui" id="photo-ui">
    <div class="photo-frame" aria-hidden="true"></div>
    <div class="photo-top">
      <p class="photo-kicker" id="photo-kicker"></p>
      <span class="photo-light" id="photo-light" aria-hidden="true">${svgIcon('ui:sun', { size: 20 })}</span>
    </div>
    <div class="photo-nerves" id="photo-nerves" aria-hidden="true"><i id="photo-nerves-icon">${svgIcon('ui:heart', { size: 14 })}</i><b><i id="photo-nerves-fill"></i></b></div>
    <div class="photo-focus" id="photo-focus" aria-hidden="true">
      <div class="photo-target"></div>
      <div class="photo-ring" id="photo-ring"></div>
      <i class="photo-spark" id="photo-spark">${svgIcon('ui:sparkles', { size: 22, color: '#ffd84d' })}</i>
      <i class="photo-alert" id="photo-alert">!</i>
    </div>
    <div class="photo-zoom" id="photo-zoom" aria-hidden="true"><i id="photo-zoom-fill"></i>${svgIcon('ui:zoom-in', { size: 16 })}</div>
    <div class="photo-pop" id="photo-pop" hidden></div>
    <div class="photo-bonuses" id="photo-bonuses"></div>
    <p class="photo-hint" id="photo-hint" aria-live="polite"></p>
    <div class="photo-bottom">
      <button class="film-pick" id="photo-film" type="button" aria-label="Change film" title="Change film"></button>
      ${closeDock('photo-leave', 'Leave it be')}
      <button class="btn-round btn-small-round berry-btn" id="photo-berry" type="button" aria-label="Offer a berry" title="Offer a berry">${svgIcon('art:berry', { size: 20, color: '#d94b6a' })}<span class="btn-badge" id="photo-berries"></span></button>
    </div>
  </div>
  <div class="photo-shutter" id="photo-shutter" aria-hidden="true"><i></i><i></i></div>
  <div class="photo-flash" id="photo-flash"></div>
  <div class="reveal" id="reveal" hidden></div>`;

export class PhotoGame {
  /**
   * @param {object} cfg  CONFIG
   * @param {import('../../core/inventory.js').Inventory} bag
   */
  constructor(cfg, bag) {
    this.cfg = cfg;
    this.bag = bag;
    this.filmId = bag.films[0];
    this.opening = 0; // counts openings, so a step that waited knows whether it still matters
    this.phase = 'closed'; // aim → shutter → startled → aim, or → done (the card); closed
    this.el = document.getElementById('photo-game');
    this.el.classList.add('photo');
    this.el.innerHTML = HTML;
    this.dom = Object.fromEntries(PARTS.map((k) => [k, document.getElementById(`photo-${k}`)]));
    this.overlay = new PhotoOverlay(this.dom);
    this.tips = new Tips(this.dom.hint, cfg.SNAP);
    this.card = new RevealCard(document.getElementById('reveal'), cfg, () => this.close());

    const { ui, leave, film, berry } = this.dom;
    leave.addEventListener('click', () => this.#leave());
    film.addEventListener('click', () => this.#changeFilm());
    berry.addEventListener('click', () => this.#offerBerry());
    for (const button of [leave, film, berry]) button.addEventListener('pointerdown', (e) => e.stopPropagation()); // not a tap on the scene
    photoGestures(ui, {
      ready: () => this.phase === 'aim',
      press: () => this.session.aim(),
      tap: (seen) => this.#snap(seen),
      orbit: (deg) => {
        this.#orbit(deg);
        this.tips.once('light');
      },
      zoom: (d) => this.#zoom(d),
    });
    this.el.addEventListener('keydown', (e) => this.#key(e));
    window.addEventListener('resize', () => this.isOpen && this.vf.resize());
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /** The scene and its camera, made at the first use. The collection also takes its missing pictures with it (app/album.js). */
  async viewfinder() {
    const { Viewfinder } = await import('../../render/photo/viewfinder.js');
    this.vf ??= new Viewfinder(this.dom.canvas);
    return this.vf;
  }

  /**
   * Meet it. Resolves {result: 'observed', tier, bonuses, photo, film, yaw, zoom} (then call reveal()) or {result: 'left'}.
   *   photo: the picture in two sizes ({print, thumb}: data URLs, or null); film: the kind of film it's on; yaw, zoom: where you stood
   * @param {{entry:object, known:boolean, biomeLabel:string, calm:number, yawDeg:number, seed:number, photos:number,
   *          tint:string, shiny:boolean, env:object}} o
   *   calm: how much your buddy calms its own kind (core/buddy.js; 1 = not at all)
   *   yawDeg: the direction you face on the map (the photo starts looking the same way)
   *   photos: how many the player has taken (more hints as they learn)
   *   tint, shiny: its look (core/skins.js); env: the world around it (app/album.js sceneWorld)
   */
  async open({ entry, known, biomeLabel, calm, yawDeg, seed, photos, tint, shiny, env }) {
    const opening = ++this.opening;
    await this.viewfinder();
    if (opening !== this.opening) return { result: 'left' };
    const { SNAP, BERRY_EFFECT, GROUPS } = this.cfg;
    const plant = isStill(GROUPS, entry);
    this.session = new PhotoSession({ rarity: entry.rarity, plant, calm, rules: SNAP, berry: BERRY_EFFECT });
    this.phase = 'aim';
    this.yaw = yawDeg;
    this.sunAltitude = env.sun.altitude;

    this.el.classList.toggle('plant', plant);
    this.el.classList.remove('no-film');
    this.el.style.setProperty('--sky', env.sky);
    this.card.hide();
    this.dom.ui.hidden = false;
    this.dom.pop.hidden = true;
    this.dom.bonuses.innerHTML = '';
    const noun = groupNoun(GROUPS, entry);
    const name = known ? entry.name : plant ? `An unfamiliar ${noun}` : `A ${noun}?`;
    this.dom.kicker.innerHTML = `${plant ? svgIcon('ui:leaf', { size: 16 }) : ''}<span>${esc(`${name} · ${biomeLabel.toLowerCase()}`)}</span>`;
    this.overlay.open();
    this.tips.open({ plant, photos });
    if (!this.bag.count(this.filmId)) this.#nextFilm();
    this.#drawBag();

    this.el.hidden = false;
    this.#lens('opening');
    replay(this.dom.ui, 'opening');
    this.vf.open({ ...env, entry, yawDeg, zoom: this.session.zoom, seed, tint, shiny });
    this.el.focus({ preventScroll: true });
    this.#loop();
    return new Promise((resolve) => (this.answer = resolve));
  }

  /** Turn the scene into the reveal card (reveal-card.js). Resolves when the player closes it. */
  reveal(o) {
    this.dom.ui.hidden = true;
    this.card.show(o);
    return new Promise((resolve) => (this.answer = resolve));
  }

  /** The X, or Escape. While you admire a good shot it only ends that: the photo is yours. */
  #leave() {
    if (this.phase === 'shutter') this.admired();
    else this.close();
  }

  /** Close it, whatever it was doing: a waiting open() gets {result: 'left'}. */
  close() {
    if (!this.isOpen) return;
    this.opening++; // a shot still in flight belongs to nothing now
    this.phase = 'closed';
    cancelAnimationFrame(this.raf);
    this.tips.hide();
    this.el.hidden = true;
    this.vf.clear();
    this.#settle({ result: 'left' });
  }

  #settle(result) {
    const { answer } = this;
    this.answer = null;
    answer?.(result);
  }

  // --- every frame -------------------------------------------------------------------------------

  #loop() {
    cancelAnimationFrame(this.raf);
    let last = performance.now();
    const frame = (now) => {
      if (this.phase === 'done' || this.phase === 'closed') return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { session: s, vf } = this;
      if (s.update(dt)) this.tips.once('moment');
      vf.setView(this.yaw, s.zoom);
      vf.update(dt, s);
      this.overlay.draw(s, { window: s.focusWindow(this.#film), at: vf.subjectOnScreen(), live: this.phase === 'aim', light: this.#goodLight });
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  get #goodLight() {
    return goodLight({ sunAltitude: this.sunAltitude, sunBehindDeg: this.vf.sunBehindDeg() }, this.cfg.SNAP);
  }

  // --- what the player does ------------------------------------------------------------------------

  /** Walk around it: the camera orbits, so the animal seems to turn with your finger. */
  #orbit(deg) {
    this.yaw += deg;
    this.session.orbitBy(deg);
  }

  #zoom(d) {
    if (this.session.zoomBy(d)) this.tips.once('closeup');
  }

  #key(e) {
    e.stopPropagation(); // don't walk the demo player while this is open
    if (e.key === 'Escape') return this.#leave();
    if (this.phase !== 'aim') return;
    if (e.key === ' ' || e.key === 'Enter') {
      if (e.target !== this.el) return; // a button has the focus: that's its key press
      e.preventDefault();
      if (!e.repeat) this.#snap(this.session.aim());
    } else if (e.key === 'ArrowLeft') this.#orbit(-KEY_DEG);
    else if (e.key === 'ArrowRight') this.#orbit(KEY_DEG);
    else if (e.key === 'ArrowUp') this.#zoom(KEY_ZOOM);
    else if (e.key === 'ArrowDown') this.#zoom(-KEY_ZOOM);
  }

  #offerBerry() {
    if (this.phase !== 'aim' || !this.bag.count('berry') || !this.session.offerBerry()) return;
    this.bag.use('berry');
    this.tips.say('It takes the berry and calms down.');
    this.#drawBag();
  }

  // --- film -------------------------------------------------------------------------------------------

  /** What the film in the camera does: {window, escape}. */
  get #film() {
    return this.cfg.ITEMS[this.filmId].film;
  }

  get #filmsLeft() {
    return this.bag.films.filter((id) => this.bag.count(id) > 0);
  }

  /** Load the next kind of film you have. */
  #nextFilm() {
    const have = this.#filmsLeft;
    if (have.length) this.filmId = have[(have.indexOf(this.filmId) + 1) % have.length];
  }

  #changeFilm() {
    this.#nextFilm();
    this.#drawBag();
    replay(this.dom.film, 'bump', FILM_MOVES);
    this.tips.say(`${this.cfg.ITEMS[this.filmId].label} loaded.`);
  }

  #drawBag() {
    const { film, berry, berries } = this.dom;
    const { icon, color, short } = this.cfg.ITEMS[this.filmId];
    film.style.setProperty('--c', color);
    film.innerHTML = `${svgIcon(icon, { size: 18, color })}<b>${this.bag.count(this.filmId)}</b><small>${esc(short)}</small>`;
    film.classList.toggle('out', !this.bag.filmTotal);
    film.disabled = this.#filmsLeft.length < 2;
    berries.textContent = String(this.bag.count('berry'));
    berry.disabled = !this.bag.count('berry') || this.session.berried;
    berry.classList.toggle('used', this.session.berried);
  }

  // --- the shot -----------------------------------------------------------------------------------------

  /** @param {{d:number, moment:boolean}} seen  what the player saw as the finger came down (PhotoSession.aim) */
  async #snap(seen) {
    const { session: s, opening } = this;
    const { SNAP } = this.cfg;
    if (this.phase !== 'aim' || !s.ready) return;
    if (!this.bag.use(this.filmId)) {
      this.el.classList.add('no-film');
      this.tips.say('Out of film. Visit a stop to get more.', { stay: true });
      return replay(this.dom.film, 'shake', FILM_MOVES);
    }
    const film = this.#film;
    const taken = { film: this.filmId, yaw: this.yaw, zoom: s.zoom };
    if (!this.bag.count(this.filmId)) this.#nextFilm(); // the last of its kind
    this.#drawBag();
    replay(this.dom.film, 'bump', FILM_MOVES);
    replay(this.dom.shutter, 'on');
    replay(this.dom.flash, 'on');

    const { tier, bonuses } = s.snap(seen, { film, light: this.#goodLight });
    if (!tier) {
      this.#lens('blurry');
      this.#pop('Blurry', '#8a979e');
      this.tips.say(s.misses > 2 ? 'Take your time: wait until the rings meet.' : 'A bit blurry. Try again.');
      return buzz(20);
    }
    const photo = this.vf.capture();
    this.tips.hide();
    this.phase = 'shutter';
    this.#pop(SNAP.TIERS[tier].label, SNAP.TIERS[tier].color);
    this.dom.bonuses.innerHTML = bonuses.map((b, i) => `<span style="animation-delay:${0.15 + i * 0.12}s">${svgIcon(SNAP.BONUSES[b].icon, { size: 16 })}${esc(SNAP.BONUSES[b].label)}</span>`).join('');
    buzz(tier === 'perfect' || bonuses.length ? [20, 30, 20] : 20);
    await Promise.race([wait(ADMIRE_MS), new Promise((done) => (this.admired = done))]);
    if (opening !== this.opening) return; // closed meanwhile
    if (!s.startles(tier, film)) {
      this.phase = 'done';
      return this.#settle({ result: 'observed', tier, bonuses, photo, ...taken });
    }

    // It startled as the shutter clicked: the shot is blurred, as if it moved, and lost. Then you can try again.
    this.phase = 'startled';
    this.dom.bonuses.innerHTML = '';
    this.#lens('startled');
    this.#pop('Startled!', '#e2603a');
    this.tips.say(s.edgy ? 'It was nervous and startled. Give it space, and walk around it slowly.' : 'It flinched just as you took the shot. Try again.');
    buzz([30, 40, 30]);
    await wait(SNAP.STARTLE_S * 1000);
    if (opening !== this.opening) return;
    s.settle();
    this.phase = 'aim';
  }

  /** The scene goes out of focus for a moment: 'opening', 'blurry' (a miss) or 'startled' (a smear). */
  #lens(kind) {
    replay(this.dom.canvas, kind, LENS_MOVES);
  }

  /** A big word over the scene. */
  #pop(text, color) {
    const { pop } = this.dom;
    pop.textContent = text;
    pop.style.setProperty('--c', color);
    pop.hidden = false;
    replay(pop, 'show');
  }
}

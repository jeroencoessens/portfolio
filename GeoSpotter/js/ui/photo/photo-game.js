// The photo game (the Observe action), full screen, with the animal's real 3D model (render/photo/viewfinder.js).
// The encounter itself (the ring, moments, nervousness, which shot a tap makes, startles) is
// core/photo/photo-session.js; this screen shows it and passes on what the player does. What a photo pays and
// where it's kept is app/photo/photo.js. No AI and no device camera: what you meet comes from the seeded spawn.
//
// Easy to start: a focus ring breathes around the animal and slows as it passes the target. Tap ANYWHERE when it's on the gold in the
// middle: Perfect; on the green around that: Sharp; at the edges: Clear. The ring stops as your finger comes down, and that's what counts.
// Which film is in the camera you see at the bottom, by its canister; it closes round the animal as you take the photo (#wind), and the
// photo stays on it. More to discover, one hint at a time (tips.js): it strikes a pose (Moment), get closer (Close-up), walk
// around it until the real sun is behind you (Good light), and above all: don't disturb it (At ease). Coming close, moving
// fast and missing make it nervous, some more than others (its approach, data/wildlife/types.js), and a nervous animal may startle: the
// shot is lost and you try again. It never runs off, and there's nothing to lure it with: a wild animal isn't fed for a photo.
// Plants, trees and fungi are studied: focus brackets instead of a ring, nothing blurs and nothing startles.
//
// Built to be played thousands of times: every step that waits checks that it still belongs to this opening (leaving
// mid-shot can't settle the next one), and a double tap never burns two films.

import { CONFIG } from '../../config.js';
import { groupGuess, isStill } from '../../core/wildlife/groups.js';
import { goodLight } from '../../core/photo/photo.js';
import { PhotoSession } from '../../core/photo/photo-session.js';
import { svgIcon } from '../../data/screens/icons.js';
import { WORDS } from '../../data/screens/words.js';
import { esc, say } from '../base/format.js';
import { buzz, everyFrame, replay, wait } from '../base/motion.js';
import { Overlay } from '../base/overlay.js';
import { closeButton } from '../base/pieces.js';
import { canister, filmHue, sideFilm } from '../film/film.js';
import { photoGestures } from './gestures.js';
import { PhotoOverlay } from './overlay.js';
import { RevealCard } from './reveal-card.js';
import { Tips } from './tips.js';

const { GROUPS, ITEMS, SNAP } = CONFIG;
const W = WORDS.photo;
const ADMIRE_MS = 850; // the photo in its film, with its word and bonuses, before the card (or the startle)
const KEY_DEG = 8; // an arrow key walks this far around it…
const KEY_ZOOM = 0.08; // …or zooms this much
// CSS animations of the same element: one at a time (photo-game.css).
const LENS_MOVES = ['opening', 'blurry', 'startled'];
const FILM_MOVES = ['bump', 'shake', 'load'];
const UNEASY_SOON = 0.8; // of what it can take before its heart stops being green: time for a hint
const PARTS = ['canvas', 'ui', 'leave', 'name', 'light', 'nerves', 'nerves-icon', 'nerves-fill', 'focus', 'ring', 'spark', 'alert', 'zoom', 'zoom-fill', 'gate', 'pop', 'bonuses', 'hint', 'film', 'shutter'];

const HTML = `
  <canvas class="photo-canvas" id="photo-canvas" aria-hidden="true"></canvas>
  <div class="photo-ui hands-on" id="photo-ui">
    <div class="photo-frame" aria-hidden="true"></div>
    <div class="photo-top">
      <div>
        <p class="label title" id="photo-name"></p>
        <div class="label photo-nerves" id="photo-nerves" aria-hidden="true"><i id="photo-nerves-icon">${svgIcon('ui:heart', { size: 22 })}</i><b><i id="photo-nerves-fill"></i></b></div>
      </div>
      <span class="label photo-light" id="photo-light" aria-hidden="true">${svgIcon('ui:sun', { size: 26 })}</span>
    </div>
    <div class="photo-focus" id="photo-focus" aria-hidden="true">
      <canvas class="photo-ring" id="photo-ring"></canvas>
      <i class="photo-spark" id="photo-spark">${svgIcon('ui:sparkles', { size: 26 })}</i>
      <i class="photo-alert" id="photo-alert">!</i>
    </div>
    <div class="photo-zoom" id="photo-zoom" aria-hidden="true"><i id="photo-zoom-fill"></i></div>
    <figure class="side-film photo-gate" id="photo-gate" aria-hidden="true" hidden></figure>
    <div class="photo-pop" id="photo-pop" hidden></div>
    <div class="photo-bonuses" id="photo-bonuses"></div>
    <p class="label photo-hint" id="photo-hint" aria-live="polite"></p>
    <div class="photo-bottom">
      <button class="film-pick" id="photo-film" type="button"></button>
      ${closeButton('photo-leave', W.leave)}
    </div>
  </div>
  <div class="photo-shutter" id="photo-shutter" aria-hidden="true"><i></i><i></i></div>
  <div class="reveal" id="reveal" hidden></div>`;

export class PhotoGame extends Overlay {
  /** @param {import('../../core/progress/inventory.js').Inventory} bag */
  constructor(bag) {
    super('photo-game');
    this.bag = bag;
    this.filmId = bag.films[0];
    this.opening = 0; // counts openings, so a step that waited knows whether it still matters
    this.phase = 'closed'; // aim → shutter → startled → aim, or → done (the card); closed
    this.el.classList.add('photo');
    this.el.innerHTML = HTML;
    this.dom = Object.fromEntries(PARTS.map((k) => [k, document.getElementById(`photo-${k}`)]));
    this.overlay = new PhotoOverlay(this.dom);
    this.tips = new Tips(this.dom.hint);
    this.card = new RevealCard(document.getElementById('reveal'), () => this.close());

    const { ui, leave, film, nerves } = this.dom;
    nerves.style.setProperty('--ease', `${SNAP.NERVOUS.METER[0] * 100}%`);
    leave.addEventListener('click', () => this.back());
    film.addEventListener('click', () => this.#changeFilm());
    for (const button of [leave, film]) button.addEventListener('pointerdown', (e) => e.stopPropagation()); // not a tap on the scene
    photoGestures(ui, {
      ready: () => this.phase === 'aim',
      press: () => this.session.hold(),
      tap: (seen) => this.#snap(seen),
      release: () => this.session.release(),
      orbit: (deg) => {
        this.#orbit(deg);
        this.tips.once('light');
      },
      zoom: (d) => this.#zoom(d),
    });
    window.addEventListener('resize', () => {
      if (!this.isOpen) return;
      this.vf.resize();
      this.overlay.resize();
    });
  }

  /** The scene and its camera, made at the first use. The collection also takes its missing pictures with it (app/collection/album.js). */
  async viewfinder() {
    const { Viewfinder } = await import('../../render/photo/viewfinder.js');
    this.vf ??= new Viewfinder(this.dom.canvas);
    return this.vf;
  }

  /**
   * Meet it. Resolves {result: 'observed', tier, bonuses, photo, film, yaw, zoom} (then call reveal()) or {result: 'left'}.
   *   photo: the picture in two sizes ({print, thumb}: data URLs, or null); film: the kind of film it's on; yaw, zoom: where you stood
   * @param {{entry:object, known:boolean, calm:number, yawDeg:number, seed:number, photos:number, newApproach:boolean,
   *          tint:string, shiny:boolean, env:object}} o
   *   calm: how much your buddy calms its own kind (core/walking/buddy.js; 1 = not at all)
   *   yawDeg: the direction you face on the map (the photo starts looking the same way)
   *   photos: how many the player has taken; newApproach: none of a species that wants to be photographed this way (tips.js)
   *   tint, shiny: its look (core/wildlife/skins.js); env: the world around it (app/collection/album.js sceneWorld)
   */
  async open({ entry, known, calm, yawDeg, seed, photos, newApproach, tint, shiny, env }) {
    const opening = ++this.opening;
    await this.viewfinder();
    if (opening !== this.opening) return { result: 'left' };
    const plant = isStill(GROUPS, entry);
    const { rarity, approach } = entry;
    this.session = new PhotoSession({ rarity, approach, plant, calm, rules: SNAP });
    this.entry = entry;
    this.phase = 'aim';
    this.yaw = yawDeg;
    this.sunAltitude = env.sun.altitude;
    const sunny = goodLight({ sunAltitude: this.sunAltitude, sunBehindDeg: 0 }, SNAP); // the light can be good at all

    this.el.classList.toggle('plant', plant);
    this.el.classList.toggle('sunless', !sunny);
    this.el.classList.remove('no-film');
    this.el.style.setProperty('--sky', env.sky);
    this.card.hide();
    this.dom.ui.hidden = false;
    this.#unwind();
    this.dom.pop.hidden = true;
    this.dom.bonuses.innerHTML = '';
    this.dom.name.textContent = known ? entry.name : groupGuess(GROUPS, entry);
    this.overlay.open();
    this.tips.open({ plant, sunny, photos, approach, newApproach });
    this.#reload();

    this.el.hidden = false;
    this.#lens('opening');
    replay(this.dom.ui, 'opening');
    this.vf.open({ ...env, entry, yawDeg, zoom: this.session.zoom, seed, tint, shiny });
    this.el.focus({ preventScroll: true });
    this.#loop();
    return new Promise((resolve) => (this.answer = resolve));
  }

  /** Turn the scene into the reveal card (reveal-card.js). Resolves when the player closes it: {result, print}, the photo as it lay there. */
  reveal(o) {
    const { opening, dom: { ui, gate } } = this;
    this.card.show(o, gate).then(() => {
      if (opening === this.opening) ui.hidden = true; // until then the page comes in over it
    });
    return new Promise((resolve) => (this.answer = resolve));
  }

  /** The X, or Escape. While you admire a good shot it only ends that: the photo is yours. */
  back() {
    if (this.phase === 'shutter') this.admired();
    else this.close();
  }

  /** Close it, whatever it was doing: a waiting open() gets {result: 'left'}. */
  close() {
    if (!this.isOpen) return;
    this.opening++; // a shot still in flight belongs to nothing now
    this.phase = 'closed';
    this.stop();
    this.tips.hide();
    const { print } = this.card;
    this.el.hidden = true;
    this.vf.clear();
    this.#settle({ result: 'left', print });
  }

  #settle(result) {
    const { answer } = this;
    this.answer = null;
    answer?.(result);
  }

  // --- every frame -------------------------------------------------------------------------------

  #loop() {
    this.stop?.();
    this.stop = everyFrame((dt) => {
      if (this.phase === 'done') return false;
      const { session: s, vf } = this;
      if (s.update(dt) && this.phase === 'aim') this.tips.once('moment');
      if (s.ease && s.nervous > UNEASY_SOON * SNAP.NERVOUS.METER[0]) this.tips.once('ease');
      vf.setView(this.yaw, s.zoom);
      vf.update(dt, s);
      this.overlay.draw(s, { dt, window: s.focusWindow(this.#film), at: vf.subjectOnScreen(), live: this.phase === 'aim', light: this.#goodLight });
    });
  }

  get #goodLight() {
    return goodLight({ sunAltitude: this.sunAltitude, sunBehindDeg: this.vf.sunBehindDeg() }, SNAP);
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

  key(e) {
    if (this.phase !== 'aim') return;
    if (e.key === ' ' || e.key === 'Enter') {
      if (e.target !== this.el) return; // a button has the focus: that's its key press
      e.preventDefault();
      const seen = !e.repeat && this.session.hold();
      if (seen) this.#snap(seen);
    } else if (e.key === 'ArrowLeft') this.#orbit(-KEY_DEG);
    else if (e.key === 'ArrowRight') this.#orbit(KEY_DEG);
    else if (e.key === 'ArrowUp') this.#zoom(KEY_ZOOM);
    else if (e.key === 'ArrowDown') this.#zoom(-KEY_ZOOM);
  }

  // --- film -------------------------------------------------------------------------------------------

  /** What the film in the camera does: {window, escape}. */
  get #film() {
    return ITEMS[this.filmId].film;
  }

  get #filmsLeft() {
    return this.bag.films.filter((id) => this.bag.count(id) > 0);
  }

  /** Load the next kind of film you have. */
  #nextFilm() {
    const have = this.#filmsLeft;
    if (have.length) this.filmId = have[(have.indexOf(this.filmId) + 1) % have.length];
  }

  /** The last of its kind is used: the next one goes in. */
  #reload() {
    if (!this.bag.count(this.filmId)) this.#nextFilm();
    this.#drawBag();
  }

  #changeFilm() {
    this.#nextFilm();
    this.#drawBag();
    replay(this.dom.film, 'load', FILM_MOVES);
    const { label, about } = ITEMS[this.filmId];
    this.tips.say(`${label}. ${about}`);
  }

  /** The canister in the camera, with how much of that film you have on what sticks out of it. Behind it the next kind, if you have another. */
  #drawBag() {
    const { film } = this.dom;
    const have = this.#filmsLeft;
    const n = this.bag.count(this.filmId);
    const next = have.length > 1 && have[(have.indexOf(this.filmId) + 1) % have.length];
    film.className = `film-pick ${n ? filmHue(this.filmId) : 'out'}`;
    film.innerHTML = `${next ? `<i class="can ${filmHue(next)}"></i>` : ''}<span class="can"><b>${ITEMS[this.filmId].film.iso}</b></span><span class="leader">${n}</span>`;
    film.setAttribute('aria-label', `${W.film}: ${ITEMS[this.filmId].label}, ${n}`);
    film.disabled = !next;
  }

  // --- the shot -----------------------------------------------------------------------------------------

  /** @param {{d:number, moment:boolean}} seen  what the player saw as the finger came down (PhotoSession.hold) */
  async #snap(seen) {
    const { session: s, opening } = this;
    if (this.phase !== 'aim') return;
    if (!this.bag.use(this.filmId)) {
      s.release();
      this.el.classList.add('no-film');
      this.tips.say(W.out, { stay: true });
      return replay(this.dom.film, 'shake', FILM_MOVES);
    }
    const film = this.#film;
    const taken = { film: this.filmId, yaw: this.yaw, zoom: s.zoom };
    this.#drawBag();
    replay(this.dom.film, 'bump', FILM_MOVES);
    replay(this.dom.shutter, 'on');

    const { tier, bonuses } = s.snap(seen, { film, light: this.#goodLight });
    if (!tier) {
      this.#lens('blurry');
      this.#pop(W.blurry);
      if (s.misses > 2) this.tips.say(W.wait);
      buzz(20);
      await wait(SNAP.RING.MISS_COOLDOWN_MS);
      return opening === this.opening && this.#reload();
    }
    const photo = this.vf.capture();
    this.tips.hide();
    this.phase = 'shutter';
    this.#wind(photo);
    this.#pop(SNAP.TIERS[tier].label, SNAP.TIERS[tier].hue);
    this.dom.bonuses.innerHTML = bonuses.map((b, i) => `<span class="label" style="animation-delay:${0.15 + i * 0.12}s">${svgIcon(SNAP.BONUSES[b].icon, { size: 22 })}${esc(SNAP.BONUSES[b].label)}</span>`).join('');
    buzz(tier === 'perfect' || bonuses.length ? [20, 30, 20] : 20);
    await Promise.race([wait(ADMIRE_MS), new Promise((done) => (this.admired = done))]);
    if (opening !== this.opening) return; // closed meanwhile
    if (!s.startles(tier, film)) {
      this.phase = 'done';
      return this.#settle({ result: 'observed', tier, bonuses, photo, ...taken });
    }

    // It startled as the shutter clicked: the shot is blurred, as if it moved, and lost. Then you can try again.
    this.phase = 'startled';
    this.dom.gate.classList.add('lost');
    this.dom.bonuses.innerHTML = '';
    this.#lens('startled');
    this.#pop(W.startled, 'auburn');
    this.tips.say(s.edgy ? W.tooClose : W.flinched);
    buzz([30, 40, 30]);
    await wait(SNAP.STARTLE_S * 1000);
    if (opening !== this.opening) return;
    s.settle();
    this.#unwind();
    this.#reload();
    this.phase = 'aim';
  }

  /** The film in the camera winds on and closes round what you took: the photo in its frame, where it was on the screen. */
  #wind(photo) {
    const { ui, gate } = this.dom;
    const { x, y, w } = this.vf.square;
    for (const [name, px] of Object.entries({ '--x': x, '--y': y, '--photo': w })) ui.style.setProperty(name, `${px}px`);
    gate.innerHTML = sideFilm(this.entry, { film: this.filmId }, '', { img: photo && `<img class="still" src="${photo.print}" alt="${esc(say(WORDS.after.yours, this.entry.name))}" />`, short: true }) + canister(this.filmId);
    gate.className = 'side-film photo-gate';
    gate.hidden = false;
    ui.classList.add('taken');
  }

  #unwind() {
    const { ui, gate } = this.dom;
    ui.classList.remove('taken');
    gate.hidden = true;
    gate.innerHTML = '';
  }

  /** The scene goes out of focus for a moment: 'opening', 'blurry' (a miss) or 'startled' (a smear). */
  #lens(kind) {
    replay(this.dom.canvas, kind, LENS_MOVES);
  }

  /** A big word over the scene. hue: its crayon (data/screens/theme.js); without one it's white */
  #pop(text, hue) {
    const { pop } = this.dom;
    pop.textContent = text;
    pop.className = `photo-pop tag ${hue ? `hue-${hue}` : 'plain'}`;
    pop.hidden = false;
    replay(pop, 'show');
  }
}

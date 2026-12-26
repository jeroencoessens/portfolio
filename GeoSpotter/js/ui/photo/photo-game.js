// The photo game (the Observe action), full screen, with the animal's real 3D model (render/photo/viewfinder.js). What there is to read is at the top,
// what your hands need at the bottom, and the middle is for the animal.
// The encounter itself (the ring, moments, nervousness, which shot a tap makes, whether the animal holds still) is
// core/photo/photo-session.js; this screen shows it and passes on what the player does. What a photo pays and
// where it's kept is app/photo/photo.js. No AI and no device camera: what you meet comes from the seeded spawn.
//
// Easy to start: a ring closes in on the line around the animal, at a steady beat. Tap ANYWHERE when it lands on the line: Perfect; close to it: Great; in
// the rest of the band: Good. The ring stops as your finger comes down, and that's what counts. Its colour says how likely it is that the photo comes out
// sharp: green, gold, orange, red. A rare or a shy animal starts red, and all that's good photography makes it greener, at once: a calm heart,
// faster film, the sun behind you, a pose it strikes, a scent. One hint at a time says so (tips.js).
// Hard to master: draw a circle round it. The photo is taken as it closes, and gets a grade: how round it is (core/photo/circle.js). A hand shows how, once each
// time you play until you've done it (drawing.js).
// The film closes round the photo (#wind), which develops step by step (#develop): sharp, and it's yours; or a smear, because the animal moved, and you try
// again. It never runs off, and there's nothing to lure it with: a wild animal isn't fed for a photo.
// Plants, trees and fungi are studied: corners instead of a ring, and they always hold still. They leave their scent on you.
//
// Built to be played thousands of times: every step that waits checks that it still belongs to this opening (leaving
// mid-shot can't settle the next one), a tap goes on to what comes next, and a double tap never burns two films.

import { CONFIG } from '../../config.js';
import { along } from '../../core/base/maths.js';
import { groupGuess, isStill } from '../../core/wildlife/groups.js';
import { whatHelps } from '../../core/photo/hints.js';
import { goodLight } from '../../core/photo/photo.js';
import { PhotoSession } from '../../core/photo/photo-session.js';
import { svgIcon } from '../../data/screens/icons.js';
import { WORDS } from '../../data/screens/words.js';
import { esc, say } from '../base/format.js';
import { everyFrame, replay, wait } from '../base/motion.js';
import { Overlay } from '../base/overlay.js';
import { closeButton } from '../base/pieces.js';
import { bonusWords, canister, filmHue, rarityMark, sideFilm } from '../film/film.js';
import { Dial } from './dial.js';
import { photoGestures } from './gestures.js';
import { PhotoOverlay } from './overlay.js';
import { RevealCard } from './reveal-card.js';
import { Tips } from './tips.js';

const { GROUPS, ITEMS, RARE_FROM, RARITY, SNAP } = CONFIG;
const W = WORDS.photo;
const SHUTTER_MS = 40; // it's closing before the photo is made: one with a circle takes a moment (render/photo/viewfinder.js)
const GRADE_MS = 520; // you see how round your circle was, before the film comes…
const COUNT_MS = 260; // …and it counts up to that
const WIND_MS = 430; // the film winds on, round the photo…
const STEP_MS = 290; // …which develops, step by step…
const ADMIRE_MS = 800; // …and then you look at it, before its card
const MOVED_MS = 950; // or you see that it moved
const TOO_SOON_MS = 220; // a tap this soon after the shot was the same one
const SPARKS = 12; // that fly off a photo that came out sharp
const NOTES = 8; // one after the other, on your way round it
const HALFWAY = 0.4; // this far round a line was going to be a circle
const KEY_DEG = 8; // an arrow key walks this far around it…
const KEY_ZOOM = 0.08; // …or zooms this much
const ROUND_PER_DEG = 0.75; // the wheel you walk round it with turns this much slower than you: so you always see a bit of its gold
const NEAR_DEG = 180; // the other one goes half round, from wide to close
// CSS animations of the same element: one at a time (photo-game.css).
const LENS_MOVES = ['opening', 'blurry', 'moved'];
const FILM_MOVES = ['bump', 'shake', 'load'];
const UNEASY_SOON = 0.8; // of what it can take before its heart stops being green: time for a hint
const SHY = 3; // from here on how shy it is, is worth a word
const PARTS = ['canvas', 'ui', 'leave', 'name', 'rarity', 'shy', 'melt', 'mist', 'focus', 'ring', 'heart', 'beat', 'spark', 'round', 'round-lamp', 'near', 'gate', 'burst', 'pop', 'bonuses', 'hint', 'film', 'scent', 'shutter'];

const HTML = `
  <canvas class="photo-canvas" id="photo-canvas" aria-hidden="true"></canvas>
  <div class="photo-melt" id="photo-melt" aria-hidden="true"></div>
  <div class="photo-mist hue-moss" id="photo-mist" aria-hidden="true"></div>
  <div class="photo-ui hands-on" id="photo-ui">
    <p class="label photo-who"><b id="photo-name"></b><i id="photo-rarity"></i><span id="photo-shy"></span></p>
    <canvas class="photo-ring" id="photo-ring" aria-hidden="true"></canvas>
    <div class="photo-focus" id="photo-focus" aria-hidden="true">
      <i class="photo-heart" id="photo-heart"><i id="photo-beat">${svgIcon('ui:heart', { size: 24 })}</i><b>!</b></i>
      <i class="photo-spark" id="photo-spark">${svgIcon('ui:sparkles', { size: 26 })}</i>
    </div>
    <figure class="side-film photo-gate" id="photo-gate" aria-hidden="true" hidden></figure>
    <div class="photo-burst" id="photo-burst" aria-hidden="true" hidden>${Array.from({ length: SPARKS }, (_, i) => `<i style="--i:${i / SPARKS}"></i>`).join('')}</div>
    <div class="photo-pop" id="photo-pop" role="status" hidden></div>
    <div class="photo-bonuses" id="photo-bonuses"></div>
    <p class="label photo-hint" id="photo-hint" aria-live="polite"></p>
    <div class="photo-dials" aria-hidden="true">
      <div class="dial" id="photo-round"><i class="lamp" id="photo-round-lamp"></i><canvas></canvas></div>
      <div class="dial" id="photo-near"><canvas></canvas><i class="lamp">${svgIcon('ui:zoom-in', { size: 20 })}</i></div>
    </div>
    <div class="photo-bottom">
      <button class="film-pick" id="photo-film" type="button"></button>
      ${closeButton('photo-leave', W.leave)}
      <button class="toy round photo-scent" id="photo-scent" type="button" aria-label="${W.scent}"></button>
    </div>
  </div>
  <div class="photo-shutter" id="photo-shutter" aria-hidden="true"><i></i><i></i></div>
  <div class="reveal" id="reveal" hidden></div>`;

export class PhotoGame extends Overlay {
  /** @param {import('../../core/progress/inventory.js').Inventory} bag  @param {import('../base/sound.js').Sound} sound */
  constructor(bag, sound) {
    super('photo-game');
    this.bag = bag;
    this.sound = sound;
    this.filmId = bag.films[0];
    this.opening = 0; // counts openings, so a step that waited knows whether it still matters
    this.phase = 'closed'; // aim → shutter → moved → aim, or → done (the card); closed
    this.el.classList.add('photo');
    this.el.innerHTML = HTML;
    this.dom = Object.fromEntries(PARTS.map((k) => [k, document.getElementById(`photo-${k}`)]));
    this.overlay = new PhotoOverlay(this.dom);
    this.tips = new Tips(this.dom.hint);
    this.card = new RevealCard(document.getElementById('reveal'), (toPair) => this.close(toPair));
    const aiming = (turn) => (by) => this.phase === 'aim' && turn(by);
    this.round = new Dial(this.dom.round, { per: ROUND_PER_DEG, turned: aiming((deg) => this.#orbit(deg)) });
    this.near = new Dial(this.dom.near, { per: NEAR_DEG, turned: aiming((d) => this.#zoom(d)) });

    const { ui, leave, film, scent } = this.dom;
    leave.addEventListener('click', () => this.back());
    film.addEventListener('click', () => this.#changeFilm());
    scent.addEventListener('click', () => this.#scent());
    for (const button of [leave, film, scent]) button.addEventListener('pointerdown', (e) => e.stopPropagation()); // not a tap on the scene
    ui.addEventListener('pointerdown', () => this.tapped?.());
    photoGestures(ui, {
      ready: () => this.phase === 'aim',
      press: () => {
        this.sound.wake();
        return this.session.hold();
      },
      tap: (seen) => this.#snap(seen),
      release: () => this.session.release(),
      line: (stroke) => this.#line(stroke),
      circle: (stroke) => this.#snap(this.session.hold(true), stroke.grade),
      zoom: (d) => this.#zoom(d),
    });
    window.addEventListener('resize', () => {
      if (!this.isOpen) return;
      this.vf.resize();
      this.#resize();
    });
  }

  /** The scene and its camera, made at the first use. The collection also takes its missing pictures with it (app/collection/album.js). */
  async viewfinder() {
    const { Viewfinder } = await import('../../render/photo/viewfinder.js');
    this.vf ??= new Viewfinder(this.dom.canvas);
    return this.vf;
  }

  /**
   * Meet it. Resolves {result: 'observed', tier, bonuses, circle, photo, film, yaw, zoom} (then call reveal()) or {result: 'left'}.
   *   circle: how round it was, in percents (null: a tap); photo: the picture in two sizes ({print, thumb}: data URLs, or null); film: the kind of film
   *   it's on; yaw, zoom: where you stood
   * @param {{entry:object, known:boolean, shy:number, calm:number, yawDeg:number, seed:number, photos:number, drawn:number, best:number, scented:number,
   *          newApproach:boolean, tint:string, shiny:boolean, env:object, onScent:() => void}} o
   *   shy: 1–5 (core/wildlife/shyness.js); calm: how much your buddy calms its own kind (core/walking/buddy.js; 1 = not at all)
   *   yawDeg: the direction you face on the map (the photo starts looking the same way)
   *   photos: how many the player has taken, drawn: of them with a circle, best: their best one, in percents; scented: how many scents they used;
   *     newApproach: no photo yet of a species that wants to be photographed this way (tips.js); onScent: they use one
   *   tint, shiny: its look (core/wildlife/skins.js); env: the world around it (app/collection/album.js sceneWorld)
   */
  async open({ entry, known, shy, calm, yawDeg, seed, photos, drawn, best, scented, newApproach, tint, shiny, env, onScent }) {
    const opening = ++this.opening;
    this.sound.wake(); // you just tapped it on the map
    await this.viewfinder();
    if (opening !== this.opening) return { result: 'left' };
    const plant = isStill(GROUPS, entry);
    const { rarity, approach } = entry;
    const { daylight, biome } = env;
    this.session = new PhotoSession({ rarity, approach, plant, shy, calm, daylight, rules: SNAP });
    Object.assign(this, { entry, biome, best, onScent, sunny: env.sunUp, sunAltitude: env.sun.altitude }); // sunny: the light can be good at all
    this.stroke = null; // the line a finger draws (gestures.js)…
    this.still = false; // …and while it's graded, the world stands still
    this.phase = 'aim';
    this.yaw = yawDeg;

    this.el.classList.toggle('plant', plant);
    this.el.classList.remove('no-film');
    this.el.style.setProperty('--sky', env.sky);
    this.card.hide();
    this.dom.ui.hidden = false;
    this.#unwind();
    this.dom.pop.hidden = true;
    this.dom.name.textContent = known ? entry.name : groupGuess(GROUPS, entry);
    this.dom.rarity.innerHTML = rarityMark(rarity);
    this.dom.shy.textContent = plant || shy < SHY ? '' : W.shy[shy - 1];
    this.dom['round-lamp'].innerHTML = svgIcon(this.sunny ? 'ui:sun' : 'ui:moon', { size: 20 });
    this.overlay.open();
    this.#reload();

    this.el.hidden = false;
    this.#resize();
    this.#lens('opening');
    replay(this.dom.ui, 'opening');
    this.vf.open({ ...env, entry, yawDeg, zoom: this.session.zoom, seed, tint, shiny });
    const at = { plant, sunny: this.sunny, photos, drawn, shown: !!this.shown, scented, approach, newApproach, scents: this.bag.count('scent'), chance: this.session.chance(this.#aim) };
    this.teaches = this.tips.open(at) === 'circle'; // a hand shows how to draw one…
    this.shown ||= this.teaches; // …once each time you play
    if (shiny || rarity >= RARE_FROM) {
      this.#pop(shiny ? W.shiny : `${RARITY[rarity]}!`, 'gold'); // you're in luck, and nothing waits for it
      this.sound.found(shiny ? 5 : rarity);
    }
    this.el.focus({ preventScroll: true });
    this.#loop();
    return new Promise((resolve) => (this.answer = resolve));
  }

  /** Turn the scene into the reveal card (reveal-card.js). Resolves when the player closes it: {result, print: the photo as it lay there, toPair: to its pair}. */
  reveal(o) {
    const { opening, dom: { ui, gate } } = this;
    this.card.show(o, gate).then(() => {
      if (opening === this.opening) ui.hidden = true; // until then the page comes in over it
    });
    return new Promise((resolve) => (this.answer = resolve));
  }

  /** The X, or Escape. While a photo develops it only ends that: it may be yours. */
  back() {
    if (this.phase === 'shutter') this.tapped?.();
    else this.close();
  }

  /** Close it, whatever it was doing: a waiting open() gets {result: 'left'}. */
  close(toPair = false) {
    if (!this.isOpen) return;
    this.opening++; // a shot still in flight belongs to nothing now
    this.phase = 'closed';
    this.stop();
    this.sound.rest();
    this.tips.hide();
    const { print } = this.card;
    this.el.hidden = true;
    this.vf.clear();
    this.#settle({ result: 'left', print, toPair });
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
      const time = this.still ? 0 : dt;
      const poses = s.update(time);
      if (this.phase === 'aim') {
        if (poses) this.tips.once('moment');
        if (s.ease && s.nervous > UNEASY_SOON * SNAP.NERVOUS.METER[0]) this.tips.once('ease');
      }
      vf.setView(this.yaw, s.zoom);
      vf.update(time, s);
      const aim = this.#aim;
      const live = this.phase === 'aim';
      this.overlay.draw(s, { dt, chance: s.chance(aim), at: vf.subjectOnScreen(), live, teach: live && this.teaches && !this.stroke });
      this.#wheels();
      if (this.stroke) this.#hum();
    });
  }

  /** What the camera has to do with how a photo turns out: the film in it, and where the light comes from. */
  get #aim() {
    return { film: ITEMS[this.filmId].film, light: this.#goodLight };
  }

  get #goodLight() {
    return goodLight({ sunAltitude: this.sunAltitude, sunBehindDeg: Math.abs(this.vf.sunBehindDeg()) }, SNAP);
  }

  /** Where the wheels are, and where their gold is: the sun behind you, and a close-up. */
  #wheels() {
    const { yaw, session: s, sunny } = this;
    const sun = yaw + this.vf.sunBehindDeg();
    this.round.draw(yaw, { gold: sunny ? [sun - SNAP.LIGHT_ANGLE, sun + SNAP.LIGHT_ANGLE] : null });
    this.near.draw(s.zoom, { gold: s.plant ? null : [SNAP.CLOSEUP_ZOOM, 1], ends: [0, 1] });
  }

  #resize() {
    for (const part of [this.overlay, this.round, this.near]) part.resize();
  }

  // --- what the player does ------------------------------------------------------------------------

  /** Walk around it: the camera orbits, so the animal turns along with the wheel. */
  #orbit(deg) {
    this.yaw += deg;
    this.session.orbitBy(deg);
    this.tips.once('light');
  }

  #zoom(d) {
    this.session.zoomBy(d);
    this.tips.once('closeup');
  }

  /** A finger draws a line, or it's gone again (null): then it stopped halfway, or it was a drag. */
  #line(stroke) {
    if (stroke) this.overlay.drawing.begin(stroke);
    else this.overlay.drawing.end();
    if (!stroke && this.stroke && !this.teaches) this.tips.say(this.stroke.share > HALFWAY ? W.further : W.wheels);
    this.stroke = stroke;
    this.note = 0;
  }

  /** The further round, the higher. */
  #hum() {
    const note = Math.floor(this.stroke.share * NOTES);
    if (note > this.note) this.sound.round(note);
    this.note = note;
  }

  /** Smell of the place: what's nearest to you is what it smells of. */
  #scent() {
    const { session: s } = this;
    if (this.phase !== 'aim' || s.scented || !this.bag.use('scent')) return;
    s.scent();
    this.onScent();
    this.#drawBag();
    this.sound.wake();
    this.sound.rustle();
    replay(this.dom.mist, 'on');
    this.tips.say(say(W.smellOf, W.smells[this.biome]));
  }

  key(e) {
    const shot = e.key === ' ' || e.key === 'Enter';
    if (shot && e.target !== this.el) return; // a button has the focus: that's its key press
    if (this.phase === 'shutter' && shot) this.tapped?.();
    if (this.phase !== 'aim') return;
    if (shot) {
      e.preventDefault();
      const seen = !e.repeat && this.session.hold();
      if (seen) this.#snap(seen);
    } else if (e.key === 'ArrowLeft') this.#orbit(-KEY_DEG);
    else if (e.key === 'ArrowRight') this.#orbit(KEY_DEG);
    else if (e.key === 'ArrowUp') this.#zoom(KEY_ZOOM);
    else if (e.key === 'ArrowDown') this.#zoom(-KEY_ZOOM);
  }

  // --- film -------------------------------------------------------------------------------------------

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
    if (this.phase !== 'aim') return;
    this.#nextFilm();
    this.#drawBag();
    replay(this.dom.film, 'load', FILM_MOVES);
    const { label, about } = ITEMS[this.filmId];
    this.tips.say(`${label}. ${about}`);
  }

  /**
   * The canister in the camera, with how much of that film you have on what sticks out of it. Behind it the next kind, if you have another. And your
   * scents: only for an animal, and when you have one.
   */
  #drawBag() {
    const { film, scent } = this.dom;
    const { plant, scented } = this.session;
    const scents = this.bag.count('scent');
    scent.hidden = plant || !(scents || scented);
    scent.setAttribute('aria-pressed', scented);
    scent.innerHTML = `${svgIcon('ui:scent', { size: 30 })}<span class="count">${scents}</span>`;
    const have = this.#filmsLeft;
    const n = this.bag.count(this.filmId);
    const next = have.length > 1 && have[(have.indexOf(this.filmId) + 1) % have.length];
    film.className = `film-pick ${n ? filmHue(this.filmId) : 'out'}`;
    film.innerHTML = `${next ? `<i class="can ${filmHue(next)}"></i>` : ''}<span class="can"><b>${ITEMS[this.filmId].film.iso}</b></span><span class="leader">${n}</span>`;
    film.setAttribute('aria-label', `${W.film}: ${ITEMS[this.filmId].label}, ${n}`);
    film.disabled = !next;
  }

  // --- the shot -----------------------------------------------------------------------------------------

  /**
   * @param {{d:number, moment:boolean}} seen  what the player saw as the finger came down, or as the circle closed (PhotoSession.hold)
   * @param {number|null} [circle]  the grade of the circle, 0…1
   */
  async #snap(seen, circle = null) {
    const { session: s, sound, opening } = this;
    if (this.phase !== 'aim') return;
    if (!this.bag.use(this.filmId)) {
      this.#line(null);
      s.release();
      this.el.classList.add('no-film');
      this.tips.say(W.out, { stay: true });
      return replay(this.dom.film, 'shake', FILM_MOVES);
    }
    const taken = { film: this.filmId, yaw: this.yaw, zoom: s.zoom, circle: circle && Math.round(circle * 100) };
    const shot = s.snap(seen, this.#aim, circle);
    this.teaches = false;
    this.#drawBag();
    replay(this.dom.film, 'bump', FILM_MOVES);
    if (!shot.tier) {
      this.#click();
      this.#lens('blurry');
      this.#pop(shot.late ? W.late : W.early);
      if (s.misses > 2) this.tips.say(W.wait);
      await wait(SNAP.RING.MISS_COOLDOWN_MS);
      return opening === this.opening && this.#reload();
    }
    const { tier, bonuses, sharp } = shot;
    this.takenAt = performance.now();
    this.phase = 'shutter';
    this.tips.hide();
    if (circle !== null) await this.#grade(taken.circle);
    if (opening !== this.opening) return;
    this.#click();
    await wait(SHUTTER_MS);
    if (opening !== this.opening) return;
    const photo = this.vf.capture(bonuses.includes('hand'));
    this.#wind(photo);
    if (circle === null) this.#pop(SNAP.TIERS[tier].label, SNAP.TIERS[tier].hue);
    const hurried = await this.#develop(shot);
    if (opening !== this.opening) return; // closed meanwhile
    if (sharp) {
      this.dom.bonuses.innerHTML = bonuses.map((b, i) => `<span class="label" style="animation-delay:${i * 0.09}s">${svgIcon(SNAP.BONUSES[b].icon, { size: 22 })}${esc(bonusWords(b, taken))}</span>`).join('');
      this.#sparks(SNAP.TIERS[tier].hue);
      sound.sharp({ clear: 1, sharp: 2, perfect: 3 }[tier] + bonuses.length);
      if (!hurried) await this.#look(ADMIRE_MS);
      if (opening !== this.opening) return;
      this.phase = 'done';
      return this.#settle({ result: 'observed', tier, bonuses, photo, ...taken });
    }

    // It moved while the shutter was open: a smear, and that photo is lost. Then you can try again.
    this.phase = 'moved';
    this.dom.gate.classList.add('lost');
    this.#lens('moved');
    this.#pop(W.moved, 'auburn');
    sound.moved();
    await wait(MOVED_MS);
    if (opening !== this.opening) return;
    const { sure } = ITEMS[taken.film].film;
    const faster = this.#filmsLeft.some((id) => ITEMS[id].film.sure > sure);
    this.tips.say(W.helps[whatHelps({ edgy: s.edgy, faster, scents: this.bag.count('scent'), scented: s.scented, circle }, SNAP)]);
    s.settle();
    this.#unwind();
    this.#reload();
    this.phase = 'aim';
  }

  /** So long, or until you tap. Resolves whether you did. */
  #look(ms) {
    return Promise.race([
      wait(ms).then(() => false),
      new Promise((done) => (this.tapped = () => performance.now() - this.takenAt > TOO_SOON_MS && done(true))),
    ]);
  }

  /**
   * The photo in its film gets clearer, step by step, until it's sharp or turns out to have moved (core/photo/photo.js develop: it's certain already). A photo that
   * couldn't fail is sharp at once. Resolves whether you tapped on.
   */
  async #develop({ sharp, steps }) {
    const { gate } = this.dom;
    const { opening } = this;
    for (let step = 1; step <= steps + !sharp; step++) {
      if (await this.#look(step === 1 ? WIND_MS : STEP_MS)) {
        gate.style.setProperty('--soft', 0);
        return true;
      }
      if (opening !== this.opening) return false;
      if (step > steps) break;
      gate.style.setProperty('--soft', sharp && step === steps ? 0 : 1 - step / (SNAP.CHANCE.STEPS + 1));
      if (steps > 1 || !sharp) this.sound.clearer(step);
      replay(gate, 'step');
    }
    return false;
  }

  /** The circle closed, and the world stands still: the line takes its shape, and it counts up to how round it was, in percents. */
  async #grade(round) {
    const { opening, overlay: { drawing }, dom: { pop }, best } = this;
    const from = performance.now();
    this.still = true;
    this.stroke = null;
    drawing.close();
    this.sound.closed(round / 100);
    this.#pop('', along(SNAP.CIRCLE.HUES, round / 100).from);
    const stop = everyFrame((dt, now) => {
      const share = Math.min(1, (now - from) / COUNT_MS);
      pop.textContent = `${Math.round(round * (1 - (1 - share) ** 3))}%`;
      if (share === 1 && best && round > best) pop.insertAdjacentHTML('beforeend', `<small>${W.best}</small>`);
      return share < 1;
    });
    await this.#look(GRADE_MS);
    stop();
    if (opening !== this.opening) return;
    drawing.end();
    this.still = false;
  }

  /** The shutter closes, and opens. */
  #click() {
    replay(this.dom.shutter, 'on');
    this.sound.shutter();
  }

  /** They fly off the photo. */
  #sparks(hue) {
    const { burst } = this.dom;
    burst.className = `photo-burst ${hue ? `hue-${hue}` : ''}`;
    burst.hidden = false;
  }

  /** The film in the camera winds on and closes round what you took: the photo in its frame, where it was on the screen. */
  #wind(photo) {
    const { ui, gate } = this.dom;
    const { x, y, w } = this.vf.square;
    for (const [name, px] of Object.entries({ '--x': x, '--y': y, '--photo': w })) ui.style.setProperty(name, `${px}px`);
    gate.innerHTML = sideFilm(this.entry, { film: this.filmId }, '', { img: photo && `<img class="still" src="${photo.print}" alt="${esc(say(WORDS.after.yours, this.entry.name))}" />`, short: true }) + canister(this.filmId);
    gate.className = 'side-film photo-gate';
    gate.style.setProperty('--soft', 1);
    gate.hidden = false;
    ui.classList.add('taken');
  }

  #unwind() {
    const { ui, gate, burst, bonuses } = this.dom;
    ui.classList.remove('taken');
    gate.hidden = burst.hidden = true;
    gate.innerHTML = bonuses.innerHTML = '';
  }

  /** The scene goes out of focus for a moment: 'opening', 'blurry' (you missed the ring) or 'moved' (a smear). */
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

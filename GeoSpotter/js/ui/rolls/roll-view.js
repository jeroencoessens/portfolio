// Opening a lost roll of film: choose a pouch, tear it open, pull the strip out of its canister frame by frame, and look at
// your frames on the light table. The same view holds the frames you have of one species to the light.
//
// This file has the flow, the words and the light in the room. What moves is in render/film/, loaded the first time. What's on
// a roll, and what it costs and gives, is decided (and saved) in app/rolls.js the moment the pouch is torn: closing this view
// halfway loses nothing.

import { mixHex } from '../../core/colour.js';
import { clueOf } from '../../core/rolls.js';
import { svgIcon } from '../../data/icons.js';
import { ROOMS } from '../../data/theme.js';
import { WORDS } from '../../data/words.js';
import { esc, km, say, sayMany } from '../format.js';
import { replay } from '../motion.js';
import { closeButton, tag } from '../pieces.js';
import { Sound } from '../sound.js';
import { Gestures } from './gestures.js';
import { oddsHtml, summary } from './texts.js';

const $ = (id) => document.getElementById(id);
const W = WORDS.rolls;
const FALL_MS = 620; // the pouch falls away before the canister drops
const GATE = { pull: 0.15, hold: -0.05 }; // where the frame you look at is: this far above the middle, in frames

export class RollView {
  /** @param {object} cfg  CONFIG  @param {{sound:boolean}} o */
  constructor(cfg, { sound }) {
    this.cfg = cfg;
    this.handlers = {};
    this.sound = new Sound(sound);
    this.el = $('rolls');
    this.el.innerHTML = `
      <div class="rolls-glow" id="rolls-glow"></div>
      <div class="rolls-lamp"></div>
      <div class="rolls-stage" id="rolls-stage"></div>
      <div class="rolls-say" id="rolls-say" aria-live="polite"><p class="rolls-tags"></p><p class="rolls-text"></p></div>
      <div class="rolls-foot" id="rolls-foot">
        <p class="rolls-hint" id="rolls-hint"></p>
        <button type="button" class="toy btn go" data-do="again">${svgIcon('ui:canister')}${W.again}</button>
        <button type="button" class="toy btn low" data-do="odds">${W.odds}</button>
      </div>
      <button type="button" class="toy round low rolls-sound" data-do="sound"></button>
      <button type="button" class="toy btn low rolls-all" data-do="all">${W.all}</button>
      <span class="count rolls-left" id="rolls-left"></span>
      ${closeButton('rolls-close')}
      <dialog class="card rolls-odds" id="rolls-odds" aria-label="${W.odds}"></dialog>`;

    const act = {
      again: () => this.#choose(),
      all: () => this.strip.showAll(),
      odds: () => this.#odds(),
      sound: () => {
        this.sound.muted = this.sound.on;
        this.#dock();
        this.handlers.sound?.(this.sound.on);
      },
    };
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]');
      if (!b || !this.stage) return;
      this.sound.wake();
      act[b.dataset.do]();
      this.#keepFocus();
    });
    $('rolls-odds').addEventListener('click', (e) => e.target === e.currentTarget && e.currentTarget.close()); // beside it
    $('rolls-close').addEventListener('click', () => this.#back());
    this.el.addEventListener('keydown', (e) => {
      e.stopPropagation(); // not for the menu below, or the player on the map
      if (!$('rolls-odds').open) this.#key(e);
    });
    this.gestures = new Gestures($('rolls-stage'), {
      active: () => (this.step === 'choose' ? this.pouches : this.strip),
      touched: () => this.sound.wake(),
      wheel: (way) => this.step !== 'choose' && this.strip?.next(way),
      lean: (at) => this.strip && Object.assign(this.strip.lean, at),
    });
  }

  /**
   * Register callbacks: offer() → {rolls, nextM, places}, odds(place) → shares, open(place) → {frames, pollen}|null,
   * photo(entry, look) → Promise<url|null>, light(colour), sound(on), opened(), closed({found, halfway}), failed(error).
   *   places: CONFIG.ROLLS.PLACES, each with its `entry` (the animal on the pouch), `species` and `strangers` (how many)
   *   found: you opened a roll; halfway: and didn't see all of it
   */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /** Load what it draws with, so it opens at once. */
  prepare() {
    this.loading ??= Promise.all([import('../../data/species-info.js'), ...['stage', 'strip', 'pouches', 'canister', 'backdrop', 'darkroom'].map((part) => import(`../../render/film/${part}.js`))])
      .then((parts) => Object.assign({}, ...parts))
      .catch((err) => {
        this.loading = null; // try again next time
        throw err;
      });
    return this.loading;
  }

  /** Choose a roll and open it. */
  async openRolls() {
    if (await this.#enter()) this.#choose();
  }

  /**
   * Hold frames to the light.
   * @param {object[]} prints  render/film/darkroom.js, each with a `note`: where it comes from
   * @param {number} [start]  which one you see first
   */
  async hold(prints, start = 0) {
    if (!(await this.#enter())) return;
    this.#go('hold');
    this.strip.load(prints, { gate: GATE.hold, start });
    this.#lamp();
  }

  async #enter() {
    if (this.isOpen) return false;
    const visit = (this.visit = {}); // another one when it's closed and opened again while this one is loading
    this.el.hidden = false;
    this.#go('wait');
    this.#light(ROOMS.dark);
    this.#say('');
    this.#hint('');
    this.el.focus({ preventScroll: true });
    this.handlers.opened?.();
    try {
      this.film = await this.prepare();
      if (visit !== this.visit) return false;
      const { Stage, Strip, darkroom } = this.film;
      const foot = innerHeight - $('rolls-close').getBoundingClientRect().top;
      this.stage = new Stage($('rolls-stage'), { foot, onFit: () => this.#fit() });
      this.strip = new Strip({ stage: this.stage, darkroom: darkroom(), sound: this.sound, on: { arrive: (i) => this.#arrive(i), seen: (i) => this.#seen(i), end: () => this.#end(), pick: (i) => this.#pick(i) } });
      this.gestures.listen();
      return true;
    } catch (err) {
      if (visit !== this.visit) return false;
      this.close();
      this.handlers.failed?.(err);
      return false;
    }
  }

  close() {
    if (!this.isOpen) return;
    const seen = { found: !!this.roll, halfway: this.step === 'pull' };
    clearTimeout(this.coming);
    this.gestures.deafen();
    this.strip?.clear();
    this.stage?.close();
    this.sound.rest();
    this.stage = this.strip = this.pouches = this.roll = this.visit = null;
    this.el.hidden = true;
    this.handlers.closed?.(seen);
  }

  /** One step back: a frame you picked up goes back on the table; then it closes. */
  #back() {
    if (!this.strip?.putBack()) this.close();
  }

  // --- the words, the light and the buttons ------------------------------------------------------------------------------

  #go(step) {
    this.step = step;
    this.el.dataset.step = step;
    this.el.classList.remove('lit');
    this.el.classList.toggle('dark', step !== 'table');
    this.#dock();
  }

  /** One line at the top, and over it the words that say how it is. */
  #say(text, tags = []) {
    const el = $('rolls-say');
    el.firstElementChild.innerHTML = tags.map((t) => tag(esc(t), 'sun')).join('');
    el.lastElementChild.textContent = text;
    replay(el, 'new');
  }

  #hint(text) {
    $('rolls-hint').textContent = text;
  }

  #light([a, b, c]) {
    for (const [name, colour] of Object.entries({ a, b, c })) $('rolls-glow').style.setProperty(`--room-${name}`, colour);
    this.handlers.light?.(c);
  }

  /** The room takes the colours of the frame you're looking at. */
  #lightOf({ biome, daylight }) {
    const c = this.film.palette(biome, daylight);
    this.#light([mixHex(c.top, '#000000', 0.38), mixHex(c.near, '#000000', 0.4), '#0b0908']);
  }

  /** The lamp shines behind the frame you look at. */
  #lamp() {
    const { px } = this.stage;
    const { style } = this.el;
    style.setProperty('--lamp-w', `${px}px`);
    style.setProperty('--lamp-y', `${this.stage.screenY(this.strip.gate)}px`);
  }

  /** The buttons that make sense now. */
  #dock() {
    const { step, offer = {} } = this;
    const picked = this.strip?.picked >= 0;
    const shown = {
      again: step === 'table' && !picked && offer.rolls > 0,
      odds: step === 'choose',
      all: step === 'pull' && this.strip.slots.length > 0, // the film is there
      sound: true,
    };
    for (const b of this.el.querySelectorAll('[data-do]')) b.hidden = !shown[b.dataset.do];
    const sound = this.el.querySelector('.rolls-sound');
    sound.innerHTML = svgIcon(this.sound.on ? 'ui:sound' : 'ui:sound-off');
    sound.setAttribute('aria-label', this.sound.on ? W.soundOff : W.soundOn);
    $('rolls-left').hidden = step !== 'choose' || !offer.rolls;
    $('rolls-left').innerHTML = `${svgIcon('ui:canister')}${offer.rolls}`;
    $('rolls-left').title = sayMany(W.left, offer.rolls || 0);
    $('rolls-close').setAttribute('aria-label', picked ? W.putBack : WORDS.menus.close);
  }

  /** A button that's gone takes the focus with it, and then the keys would go to the map. */
  #keepFocus() {
    if (!this.el.contains(document.activeElement) || document.activeElement.hidden) this.el.focus({ preventScroll: true });
  }

  /** The screen got another size. */
  #fit() {
    if (this.step === 'choose') this.pouches.fit(this.#room());
    else if (this.step === 'table') this.strip.arrange(this.#room());
    else if (this.step !== 'wait') this.#lamp();
  }

  /** What's free between the words and the buttons, in frames. */
  #room() {
    const height = (y) => (this.stage.screenY(0) - y) / this.stage.px;
    return { top: height($('rolls-say').getBoundingClientRect().bottom + 14), bottom: height($('rolls-foot').getBoundingClientRect().top - 14) };
  }

  // --- choose a pouch ------------------------------------------------------------------------------------------------------

  #choose() {
    this.strip.can?.leave();
    this.strip.clear();
    this.offer = this.handlers.offer();
    if (this.pouches) this.pouches.show();
    else {
      const { stage, sound } = this;
      this.pouches = new this.film.Pouches({
        stage, sound, darkroom: this.film.darkroom(), places: this.offer.places,
        on: { look: () => this.#tellPlace(), open: (place) => this.#open(place), refuse: () => this.#refuse() },
      });
    }
    this.pouches.locked = !this.offer.rolls;
    this.#go('choose');
    this.#light(ROOMS.dark);
    this.#say(this.offer.rolls ? W.where : say(W.next, km(this.offer.nextM)));
    this.#tellPlace();
    this.#fit();
  }

  get #place() {
    return this.offer.places[this.pouches.row.to];
  }

  #tellPlace() {
    const { species, strangers } = this.#place;
    this.#hint(say(W.onIt, species, strangers));
  }

  #refuse() {
    replay($('rolls-say'), 'no');
    this.sound.slide();
  }

  #odds() {
    const box = $('rolls-odds');
    box.innerHTML = oddsHtml(this.#place, this.handlers.odds(this.#place), this.cfg);
    box.showModal();
  }

  // --- tear it, pull it out -------------------------------------------------------------------------------------------------

  #open(place) {
    const roll = this.handlers.open(place);
    if (!roll) return this.#choose();
    this.roll = roll;
    this.offer = this.handlers.offer();
    this.#go('pull');
    this.#say(place.name);
    this.#hint('');
    const canister = new this.film.Canister(this.stage, place);
    this.coming = setTimeout(() => {
      canister.drop();
      this.strip.load(roll.frames.map((f) => ({ ...f, keep: f.news !== 'spare' })), { canister, gate: GATE.pull });
      this.#lamp();
      this.#dock();
      this.#hint(W.pull);
    }, FALL_MS);
  }

  /** A frame is in the gate. */
  #arrive(i) {
    const { print, state } = this.strip.slots[i];
    this.#fetchPhoto(print);
    if (this.step === 'hold') {
      this.#lightOf(print);
      this.el.classList.add('lit');
      this.#say(print.note, this.#kindOf(print));
      return this.#hint(this.strip.slots.length > 1 ? W.lightMore : W.light);
    }
    this.#hint('');
    this.el.classList.add('lit');
    if (state !== 'negative') return this.#show(i);
    this.#light(ROOMS.dark);
    this.#say(this.#clue(print), [say(W.guess, i + 1, this.strip.slots.length)]);
  }

  /** …and you can see what it is. */
  #seen(i) {
    if (this.step !== 'pull' || i !== this.strip.current) return;
    this.#show(i);
    this.#hint(i === this.strip.slots.length - 1 ? W.last : i ? '' : W.more);
  }

  #show(i) {
    const { print } = this.strip.slots[i];
    const { POLLEN } = this.cfg.SNAP;
    this.#lightOf(print);
    this.#say(this.#clue(print), [say(W.count, i + 1, this.strip.slots.length), W[print.news], ...(print.news === 'spare' ? [say(W.pollen, POLLEN[print.entry.rarity])] : [])]);
  }

  #clue({ entry }) {
    return clueOf(entry, this.film.SPECIES_INFO[entry.id]);
  }

  // --- the light table --------------------------------------------------------------------------------------------------------

  #end() {
    if (this.step !== 'pull') return;
    this.strip.can?.leave();
    this.#go('table');
    this.#light(ROOMS.table);
    this.#tellTable();
    this.strip.lay(this.#room());
  }

  #tellTable() {
    const { frames, pollen } = this.roll;
    this.#say(summary(frames), pollen ? [say(W.pollen, pollen)] : []);
    this.#hint(W.tap);
  }

  /** Picked up from the table, or put back (−1). */
  #pick(i) {
    this.#dock();
    if (i < 0) return this.#tellTable();
    const { print } = this.strip.slots[i];
    this.#fetchPhoto(print);
    this.#say('', [W[print.news], ...this.#kindOf(print)]);
    this.#hint(W.light);
  }

  /** How rare it is, and the film that says so. */
  #kindOf({ entry, finish }) {
    return [this.cfg.RARITY[entry.rarity], this.cfg.ROLLS.FINISHES[finish].name];
  }

  /** The photo you took of this look yourself, for its back. */
  async #fetchPhoto(print) {
    if (print.asked) return;
    print.asked = true;
    const url = await this.handlers.photo?.(print.entry, print.look);
    if (!url) return;
    const photo = new Image();
    photo.src = url;
    await photo.decode().then(() => this.strip?.addPhoto(print, photo), () => {}); // without it there's a place for one
  }

  // --- the keyboard -------------------------------------------------------------------------------------------------------------

  #key(e) {
    if (e.key === 'Escape') return this.#back();
    if (!this.stage || this.step === 'wait') return;
    const { pouches, strip } = this;
    const choosing = this.step === 'choose';
    const onButton = !!e.target.closest?.('button');
    const act = {
      ArrowRight: () => (choosing ? pouches.choose(pouches.row.to + 1) : strip.sideways(1)),
      ArrowLeft: () => (choosing ? pouches.choose(pouches.row.to - 1) : strip.sideways(-1)),
      ArrowUp: () => choosing || strip.next(1),
      ArrowDown: () => choosing || strip.next(-1),
      ' ': () => onButton || (choosing ? pouches.tear() : strip.next(1)),
      Enter: () => onButton || (choosing ? pouches.tear() : strip.turnOver(this.step === 'table' ? strip.picked : strip.current)),
    }[e.key];
    if (!act) return;
    if (!onButton) e.preventDefault();
    this.sound.wake();
    act();
  }
}

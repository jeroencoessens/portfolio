// Opening a lost roll of film: choose a pouch, tear it open, pull the strip out of its canister frame by frame, and look at
// your frames on the light table. The same view holds the frames you have of one species to the light.
//
// This file has the flow, the words and the light in the room. What moves is in render/film/, loaded the first time. What's on
// a roll, and what it costs and gives, is decided (and saved) in app/rolls.js the moment the pouch is torn: closing this view
// halfway loses nothing.

import { clueOf } from '../../core/rolls.js';
import { svgIcon } from '../../data/icons.js';
import { mixHex } from '../../core/colour.js';
import { closeDock } from '../close-dock.js';
import { km } from '../format.js';
import { replay } from '../motion.js';
import { Sound } from '../sound.js';
import { Gestures } from './gestures.js';
import { NEWS, aboutPlace, oddsHtml, summary } from './texts.js';

const $ = (id) => document.getElementById(id);
const DARK = ['#4a100c', '#210908', '#0b0706']; // a darkroom's red lamp (css/rolls.css starts with it)
const TABLE = ['#ffffff', '#f7f3e8', '#e4dccb'];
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
      <div class="rolls-say" id="rolls-say" aria-live="polite"><small></small><p></p></div>
      <div class="rolls-foot" id="rolls-foot">
        <p class="rolls-hint" id="rolls-hint"></p>
        <div class="rolls-pills">
          <button type="button" class="btn-game" data-do="trade">${svgIcon('ui:flower-2', { size: 20 })}Trade ${cfg.ROLLS.PRICE} pollen</button>
          <button type="button" class="btn-game" data-do="again">${svgIcon('ui:canister', { size: 20 })}Another roll</button>
          <button type="button" class="chip-btn" data-do="odds">What can be on it?</button>
        </div>
      </div>
      <button type="button" class="btn-round btn-sm rolls-sound" data-do="sound"></button>
      <button type="button" class="chip-btn rolls-all" data-do="all">Show all</button>
      <span class="rolls-left" id="rolls-left"></span>
      ${closeDock('rolls-close')}
      <dialog class="rolls-odds" id="rolls-odds" aria-label="What can be on it?"></dialog>`;

    const act = {
      trade: () => this.#trade(),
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
   * Register callbacks: offer() → {rolls, pollen, nextM, places}, odds(place) → shares, open(place) → {frames, pollen}|null,
   * trade() → boolean, photo(entry, look) → Promise<url|null>, light(colour), sound(on), opened(),
   * closed({found, halfway}), failed(error).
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
    this.#light(DARK);
    this.#say('', '');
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
    this.#dock();
  }

  #say(small, big, gold = false) {
    const say = $('rolls-say');
    say.querySelector('small').textContent = small;
    say.querySelector('small').classList.toggle('gold', gold);
    say.querySelector('p').textContent = big;
    replay(say, 'new');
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
      trade: step === 'choose' && !offer.rolls && offer.pollen >= this.cfg.ROLLS.PRICE,
      again: step === 'table' && !picked && offer.rolls > 0,
      odds: step === 'choose',
      all: step === 'pull' && this.strip.slots.length > 0, // the film is there
      sound: true,
    };
    for (const b of this.el.querySelectorAll('[data-do]')) b.hidden = !shown[b.dataset.do];
    this.el.querySelector('.rolls-sound').innerHTML = svgIcon(this.sound.on ? 'ui:sound' : 'ui:sound-off', { size: 20 });
    this.el.querySelector('.rolls-sound').setAttribute('aria-label', this.sound.on ? 'Sound off' : 'Sound on');
    $('rolls-left').hidden = step !== 'choose' || !offer.rolls;
    $('rolls-left').innerHTML = `${svgIcon('ui:canister', { size: 20 })}<b>${offer.rolls}</b>`;
    $('rolls-left').title = `${offer.rolls} to open`;
    $('rolls-close').setAttribute('aria-label', picked ? 'Put it back' : 'Close');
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
    this.#light(DARK);
    if (this.offer.rolls) this.#say('Lost and found', 'Somebody lost this roll of film. What’s on it?');
    else this.#say('Lost and found', 'You have no rolls to open.');
    this.#tellPlace();
    this.#fit();
  }

  get #place() {
    return this.offer.places[this.pouches.row.to];
  }

  #tellPlace() {
    const { rolls, pollen, nextM } = this.offer;
    const { PRICE } = this.cfg.ROLLS;
    const how = rolls ? 'Tear along the line.' : `You’ll find the next one in ${km(nextM)} of walking${pollen >= PRICE ? '.' : `, or for ${PRICE} pollen (you have ${pollen}).`}`;
    this.#hint(`${aboutPlace(this.#place)} ${how}`);
  }

  #refuse() {
    replay($('rolls-hint'), 'no');
    this.sound.slide();
  }

  #trade() {
    if (!this.handlers.trade()) return;
    this.sound.gate();
    this.#choose();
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
    this.#say(place.name, 'Nobody has ever seen these photos.');
    this.#hint('');
    const canister = new this.film.Canister(this.stage, place);
    this.coming = setTimeout(() => {
      canister.drop();
      this.strip.load(roll.frames.map((f) => ({ ...f, keep: f.news !== 'spare' })), { canister, gate: GATE.pull });
      this.#lamp();
      this.#dock();
      this.#hint('Pull the film up');
    }, FALL_MS);
  }

  /** A frame is in the gate. */
  #arrive(i) {
    const { print, state } = this.strip.slots[i];
    this.#fetchPhoto(print);
    if (this.step === 'hold') {
      this.#lightOf(print);
      this.el.classList.add('lit');
      this.#say(this.#kindOf(print), print.note);
      return this.#hint(`Drag to move the light, tap to turn it over${this.strip.slots.length > 1 ? ', swipe up or down for its other looks' : ''}`);
    }
    this.#hint('');
    this.el.classList.add('lit');
    if (state !== 'negative') return this.#show(i);
    this.#light(DARK);
    this.#say(`${i + 1} of ${this.strip.slots.length} · guess who`, this.#clue(print));
  }

  /** …and you can see what it is. */
  #seen(i) {
    if (this.step !== 'pull' || i !== this.strip.current) return;
    this.#show(i);
    this.#hint(i === this.strip.slots.length - 1 ? 'That’s the last one. Pull once more' : i ? '' : 'Drag sideways to move the light, up for the next one');
  }

  #show(i) {
    const { print } = this.strip.slots[i];
    const spare = print.news === 'spare';
    this.#lightOf(print);
    this.#say([`${i + 1} of ${this.strip.slots.length}`, NEWS[print.news], spare && `+${this.cfg.SNAP.POLLEN[print.entry.rarity]} pollen`].filter(Boolean).join(' · '), this.#clue(print), !spare);
  }

  #clue({ entry }) {
    return clueOf(entry, this.film.SPECIES_INFO[entry.id]);
  }

  // --- the light table --------------------------------------------------------------------------------------------------------

  #end() {
    if (this.step !== 'pull') return;
    this.strip.can?.leave();
    this.#go('table');
    this.#light(TABLE);
    this.#say('On the light table', summary(this.roll.frames));
    this.#tellTable();
    this.strip.lay(this.#room());
  }

  #tellTable() {
    const { pollen } = this.roll;
    this.#hint(`${pollen ? `${pollen} pollen for what you had already. ` : ''}Tap a frame to look closer`);
  }

  /** Picked up from the table, or put back (−1). */
  #pick(i) {
    this.#dock();
    if (i < 0) {
      this.#say('On the light table', summary(this.roll.frames));
      return this.#tellTable();
    }
    const { print } = this.strip.slots[i];
    this.#fetchPhoto(print);
    this.#say(NEWS[print.news], this.#kindOf(print));
    this.#hint('Tap it to turn it over, next to it to put it back');
  }

  #kindOf({ entry, finish }) {
    return `${this.cfg.RARITY[entry.rarity]} · ${this.cfg.ROLLS.FINISHES[finish].name}`;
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

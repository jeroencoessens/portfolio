// The sounds of a camera and of film, made on the spot: the shutter, a circle that goes round, foil, the clicks of the holes in film, the fizz of developer, and
// a chord that's fuller for a better photo or a rarer finish. Quiet by nature: paper and metal, not a slot machine. Each comes with a tick you can feel
// (Android only). None of them tells you when to do something: on some phones sound comes a moment late.

import { buzz } from './motion.js';

const SCALE = [0, 7, 12, 16, 19, 24, 28]; // semitones above BASE
const BASE = 330;
const RISE = [0, 2, 4, 7, 9]; // …and up an octave each time: on your way round a circle

export class Sound {
  #ctx = null;
  #noise = null;

  /** @param {boolean} on  @param {(on:boolean) => void} changed  remember it */
  constructor(on, changed) {
    Object.assign(this, { on, changed });
  }

  /** On or off, for everything here. */
  toggle() {
    this.on = !this.on;
    if (this.on) this.wake();
    else this.rest();
    this.changed(this.on);
  }

  /** Browsers only make sound after a touch, so call this from one. */
  wake() {
    if (!this.on) return;
    if (!this.#ctx) {
      this.#ctx = new AudioContext();
      this.#noise = this.#ctx.createBuffer(1, this.#ctx.sampleRate, this.#ctx.sampleRate);
      const data = this.#noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.#ctx.state !== 'running') this.#ctx.resume().catch(() => {}); // suspended, or taken by a phone call
  }

  /** Nothing to hear for now: let the phone switch its speaker off. */
  rest() {
    this.#ctx?.suspend();
  }

  /** A burst of filtered noise. */
  #burst({ at = 0, length, hz, q = 1, gain, type = 'bandpass', slide = 1 }) {
    if (!this.on || !this.#ctx) return;
    const { currentTime, destination } = this.#ctx;
    const t = currentTime + at;
    const source = this.#ctx.createBufferSource();
    const filter = this.#ctx.createBiquadFilter();
    const level = this.#ctx.createGain();
    source.buffer = this.#noise;
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(hz, t);
    filter.frequency.exponentialRampToValueAtTime(hz * slide, t + length);
    level.gain.setValueAtTime(0.0001, t);
    level.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.004, length / 4));
    level.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter).connect(level).connect(destination);
    source.start(t, Math.random() * 0.5, length + 0.05);
  }

  /** A note like a thumb piano's. */
  #note({ at = 0, hz, length = 1.4, gain = 0.09 }) {
    if (!this.on || !this.#ctx) return;
    const { currentTime, destination } = this.#ctx;
    const t = currentTime + at;
    for (const [times, share, short] of [[1, 1, 1], [2.99, 0.22, 0.35], [5.8, 0.08, 0.15]]) {
      const tone = this.#ctx.createOscillator();
      const level = this.#ctx.createGain();
      tone.frequency.value = hz * times;
      level.gain.setValueAtTime(0.0001, t);
      level.gain.exponentialRampToValueAtTime(gain * share, t + 0.006);
      level.gain.exponentialRampToValueAtTime(0.0001, t + length * short);
      tone.connect(level).connect(destination);
      tone.start(t);
      tone.stop(t + length);
    }
  }

  // --- the camera ---

  /** The shutter opens, and closes. */
  shutter() {
    this.#burst({ length: 0.03, hz: 2100, q: 1.4, gain: 0.3 });
    this.#burst({ at: 0.004, length: 0.04, hz: 260, q: 1.2, gain: 0.3 });
    this.#burst({ at: 0.075, length: 0.028, hz: 1500, q: 1.6, gain: 0.2 });
    buzz(20);
  }

  /** Look who's here: so many soft notes going up. Not if the phone only wants to make sound at your next touch: that's another moment. */
  found(notes) {
    if (this.#ctx?.state !== 'running') return;
    for (let i = 0; i < notes; i++) this.#note({ at: 0.1 + i * 0.09, hz: BASE * 2 ** (SCALE[i + 1] / 12), gain: 0.05, length: 0.9 });
    buzz([10, 80, 10]);
  }

  /** A finger draws a circle: the note-th step on its way round. */
  round(note) {
    this.#note({ hz: BASE * 2 ** (Math.floor(note / RISE.length) + RISE[note % RISE.length] / 12), gain: 0.035, length: 0.5 });
    buzz(3);
  }

  /** It closes, and that's where the notes were going: fuller the rounder it is (0–1), and a rough one is a bit off. */
  closed(grade) {
    this.gate();
    for (const [at, times] of [[0, 2], [0.09, grade < 0.7 ? 2.4 : 3]]) this.#note({ at, hz: BASE * times, gain: 0.03 + 0.06 * grade, length: 0.4 + grade });
  }

  /** The photo gets clearer: one step up. */
  clearer(step) {
    this.gate();
    this.#note({ hz: BASE * 2 ** (SCALE[step] / 12), gain: 0.045, length: 0.5 });
  }

  /** It's sharp: a chord, of so many notes. */
  sharp(notes) {
    for (let i = 0; i < Math.min(notes, SCALE.length); i++) this.#note({ at: i * 0.07, hz: BASE * 2 ** (SCALE[i] / 12), gain: 0.09 - i * 0.006, length: 1.3 });
    buzz([20, 40, 30]);
  }

  /** It moved: a sigh, going down. */
  moved() {
    this.#burst({ length: 0.4, hz: 1100, q: 0.8, gain: 0.12, slide: 0.3 });
    this.#note({ hz: BASE * 0.75, gain: 0.05, length: 0.5 });
    buzz([30, 40, 30]);
  }

  /** Rubbing a leaf between your fingers. */
  rustle() {
    for (let i = 0; i < 7; i++) this.#burst({ at: i * 0.055 + Math.random() * 0.03, length: 0.05, hz: 3600 + Math.random() * 3000, q: 0.6, gain: 0.07 });
    this.#note({ at: 0.3, hz: BASE * 1.5, gain: 0.05, length: 1.2 });
    buzz([6, 30, 6, 30, 10]);
  }

  // --- film ---

  /** One sprocket hole. */
  tick() {
    this.#burst({ length: 0.018, hz: 2900, q: 3, gain: 0.16 });
    this.#burst({ at: 0.012, length: 0.012, hz: 1500, q: 4, gain: 0.08 });
    buzz(4);
  }

  /** A frame falls into place. */
  gate() {
    this.#burst({ length: 0.05, hz: 420, q: 2, gain: 0.34 });
    this.#burst({ at: 0.03, length: 0.03, hz: 1900, q: 3, gain: 0.16 });
    buzz(14);
  }

  /** Foil tearing, as fast as the finger goes (0–1). */
  tear(speed) {
    if (!this.on || !this.#ctx || speed < 0.02) return;
    for (let i = 0; i < 1 + speed * 4; i++) {
      this.#burst({ at: Math.random() * 0.03, length: 0.02 + Math.random() * 0.04, hz: 3200 + Math.random() * 5200, q: 0.8, gain: 0.05 + speed * 0.12 });
    }
    buzz(3);
  }

  /** The pouch is open. */
  open() {
    this.#burst({ length: 0.22, hz: 5200, q: 0.5, gain: 0.2, slide: 0.35 });
    this.#burst({ at: 0.16, length: 0.09, hz: 240, q: 1.5, gain: 0.4 });
    buzz([12, 40, 18]);
  }

  /** The negative turns into the photo: fizz, then a chord. */
  develop(finish, seconds) {
    this.#burst({ length: seconds * 0.9, hz: 6800, q: 0.7, gain: 0.035, slide: 1.35 });
    const notes = [1, 2, 3, 4, 7][finish];
    for (let i = 0; i < notes; i++) this.#note({ at: seconds * 0.55 + i * (0.075 - finish * 0.006), hz: BASE * 2 ** (SCALE[i] / 12), gain: 0.1 - i * 0.006, length: 1.1 + finish * 0.35 });
    if (finish > 2) for (let i = 0; i < 9; i++) this.#note({ at: seconds * 0.8 + i * 0.055, hz: BASE * 4 * 2 ** (SCALE[(i * 3) % 7] / 12), gain: 0.018, length: 0.5 });
    if (finish > 1) setTimeout(() => buzz([8, 60, 8, 60, 24]), seconds * 550);
  }

  /** Film slides onto the light table. */
  slide(at = 0) {
    this.#burst({ at, length: 0.09, hz: 1300, q: 0.7, gain: 0.12, slide: 0.6 });
  }

  /** A sticker on it. */
  stick() {
    this.#burst({ length: 0.05, hz: 560, q: 2.2, gain: 0.26, slide: 2 });
    buzz(8);
  }

  turn() {
    this.#burst({ length: 0.12, hz: 900, q: 0.8, gain: 0.14, slide: 2.2 });
  }
}

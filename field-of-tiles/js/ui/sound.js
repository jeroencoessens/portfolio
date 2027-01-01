/** Small synthesised sounds, so there are no audio files. They start after the first tap, as browsers require. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // pentatonic, always sounds friendly
const LOW = 392, HIGH = 523; // hertz of the first note
const TOGETHER = 60; // milliseconds. What comes sooner after the same sound is part of it
const CRICKETS = { pitch: 4100, chirps: 3, gap: 0.07, pause: [1.6, 5] }; // hertz and seconds

const note = (step, base = HIGH) => base * 2 ** (SCALE[Math.max(0, Math.min(SCALE.length - 1, step))] / 12);

export class Sound {
  constructor() {
    this.on = true;
    this.last = new Map(); // kind -> when it sounded, in milliseconds
    this.untilCrickets = 0;
    const unlock = () => {
      this.context ??= new AudioContext();
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    };
    for (const type of ['pointerup', 'keydown']) window.addEventListener(type, unlock, { passive: true });
  }

  attach(game) {
    let gathered = 0, handed = 0, freed = 0;
    game.on('worked', ({ tile, from, left }) => {
      if (tile !== from) return;
      const step = (gathered++ % 6) + (left < 2 ? 2 : 0);
      this.#tone(note(step, LOW), { time: 0.11, type: 'triangle', gain: 0.16 });
    });
    game.on('blocked', () => this.#tone(196, { to: 175, time: 0.12, gain: 0.07 }));
    game.on('ready', () => {
      gathered = 0;
      if (this.#isNew('ready')) this.#chord([0, 2, 4], 0.07);
    });
    /** Every tile of a wave adds a higher note. */
    game.on('freed', ({ tile, from }) => {
      if (tile === from) {
        freed = 0;
        this.#chord([0, 3, 5, 7], 0.08, { gain: 0.2 });
        this.#noise(0.5, 2400, 0.05);
      } else if (++freed < SCALE.length) {
        this.#tone(note(freed), { time: 0.14, type: 'triangle', gain: 0.12, delay: 0.25 + freed * 0.07 });
      }
    });
    game.on('built', () => {
      this.#noise(0.18, 420, 0.3);
      this.#tone(150, { to: 90, time: 0.16, gain: 0.3 });
      this.#chord([2, 5], 0.09, { delay: 0.55 });
    });
    game.on('improved', () => this.#chord([0, 2, 4, 7], 0.08, { gain: 0.18 }));
    game.on('unlocked', () => this.#chord([4, 7, 9, 10], 0.08, { gain: 0.16 }));
    game.on('invest', () => this.#coin(handed++ % 9));
    game.on('levelup', ({ quiet }) => {
      handed = 0;
      if (!quiet) this.#chord([0, 2, 4, 5, 7], 0.09, { gain: 0.2 });
    });
    game.on('level', () => this.#isNew('level') && this.#chord([0, 2, 4, 5, 7, 9, 10], 0.09, { gain: 0.2 }));
    game.on('lesson', ({ done }) => this.#chord(done ? [4, 7, 9] : [4, 7], 0.08, { gain: 0.14 }));
    game.on('income', () => this.#chord([4, 5], 0.06, { gain: 0.07 }));
    game.on('photo', ({ flash }) => {
      if (flash) for (const delay of [0, 0.09]) this.#noise(0.04, 3800, 0.3, delay);
    });
    game.on('roll', () => this.#chord([2, 5, 7], 0.09, { gain: 0.14, delay: 0.5 }));
    game.on('rollfull', () => this.#chord([2, 4, 7, 9], 0.08, { gain: 0.16, delay: 0.15 }));
    game.on('subject', () => this.#chord([5, 7, 5], 0.09, { gain: 0.12 }));
    game.on('mission', ({ change }) => {
      if (change === 'start') this.#chord([4, 2], 0.12, { gain: 0.12 });
      else if (change === 'rewarded') this.#chord([0, 2, 4, 5, 7, 9], 0.08, { gain: 0.18 });
    });
    game.on('grown', () => this.#chord([4, 6, 8], 0.14, { gain: 0.12 }));
    game.on('goal', () => this.#chord([2, 4, 7], 0.08, { gain: 0.16, delay: 0.2 }));
    game.on('guardian', () => this.#chord([0, 4, 5, 9], 0.12, { gain: 0.2 }));
    game.on('visitor', () => this.#chord([4, 2, 4], 0.13, { gain: 0.1 }));
    game.on('talked', () => this.#chord([2, 4, 5, 7, 9], 0.11, { gain: 0.16 }));
    game.on('request', () => this.#chord([4, 5, 7, 9], 0.09, { gain: 0.16, delay: 0.5 }));
    game.on('law', () => this.#chord([0, 2, 4, 5, 7, 9, 10], 0.1, { gain: 0.18 }));
    game.on('answered', ({ right }) => this.#chord(right ? [4, 7, 9] : [2, 1], 0.09, { gain: 0.14 }));
    game.on('daydone', () => this.#chord([0, 4, 2, 5, 4, 7, 9], 0.11, { gain: 0.16, delay: 1 }));
  }

  tap() {
    this.#tone(660, { time: 0.05, gain: 0.08 });
  }
  flight() {
    this.#noise(1.6, 900, 0.08);
    this.#tone(196, { to: 392, time: 1.4, gain: 0.05 });
  }
  /** A bit further through the foil, and then it is open. */
  tear() {
    this.#noise(0.07, 2600 + Math.random() * 1600, 0.22);
  }
  torn() {
    this.#noise(0.22, 1900, 0.3);
    this.#chord([2, 4, 7], 0.07, { gain: 0.16, delay: 0.1 });
  }
  /** The film turns in its can. */
  wind() {
    for (let i = 0; i < 4; i++) this.#noise(0.02, 1500 + i * 250, 0.22, i * 0.045);
  }
  /** A photo appears. */
  develop() {
    this.#tone(262, { to: 523, time: 0.7, gain: 0.05 });
    this.#chord([5, 7, 9], 0.1, { gain: 0.08, delay: 0.55 });
  }
  slide() {
    this.#noise(0.12, 900, 0.14);
  }
  /** Every sticker is a note higher. @param {number} n */
  stick(n) {
    this.#noise(0.04, 1200, 0.16);
    this.#tone(note(n + 3), { time: 0.16, type: 'triangle', gain: 0.16 });
  }
  /** Crickets, now and then. @param {number} dark 0 to 1 */
  night(dt, dark) {
    this.untilCrickets -= dt;
    if (dark < 0.9 || this.untilCrickets > 0) return;
    const { pitch, chirps, gap, pause: [short, long] } = CRICKETS;
    this.untilCrickets = short + Math.random() * (long - short);
    const own = pitch * (0.94 + Math.random() * 0.12); // everyone has a slightly different voice
    for (let i = 0; i < chirps; i++) this.#tone(own, { time: 0.03, gain: 0.006, delay: i * gap });
  }
  /** Many things of a kind at once are one sound. */
  #isNew(kind) {
    const now = performance.now(), last = this.last.get(kind) ?? 0;
    if (now - last < TOGETHER) return false;
    this.last.set(kind, now);
    return true;
  }
  #coin(step) {
    if (this.#isNew('coin')) this.#tone(note(step), { time: 0.05, type: 'square', gain: 0.035 });
  }

  // ── What a sound is made of ───────────────────────────────────────────

  get #ready() {
    return this.on && this.context?.state === 'running';
  }

  /**
   * @param {number} from hertz
   * @param {{to?:number, time?:number, type?:string, gain?:number, delay?:number}} o times in seconds
   */
  #tone(from, { to = from, time = 0.15, type = 'sine', gain = 0.15, delay = 0 } = {}) {
    if (!this.#ready) return;
    const { context } = this;
    const start = context.currentTime + delay, end = start + time;
    const source = context.createOscillator(), volume = context.createGain();
    source.type = type;
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, end);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(gain, start + 0.008);
    volume.gain.exponentialRampToValueAtTime(0.0001, end + 0.12);
    source.connect(volume).connect(context.destination);
    source.start(start);
    source.stop(end + 0.15);
  }

  /** @param {number[]} steps of the scale @param {number} gap seconds between them */
  #chord(steps, gap, { gain = 0.14, delay = 0 } = {}) {
    steps.forEach((step, i) => this.#tone(note(step), { time: 0.16, type: 'triangle', gain, delay: delay + i * gap }));
  }

  /** @param {number} frequency the middle, in hertz */
  #noise(time, frequency, gain, delay = 0) {
    if (!this.#ready) return;
    const { context } = this;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * time), context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), volume = context.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    volume.gain.value = gain;
    source.connect(filter).connect(volume).connect(context.destination);
    source.start(context.currentTime + delay);
  }
}

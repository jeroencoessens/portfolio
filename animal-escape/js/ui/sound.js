/** Small synthesised sounds, as in Field of Tiles: no audio files. They start after the first tap, as browsers require. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28]; // pentatonic, always sounds friendly
const LOW = 392, HIGH = 523; // hertz of the first note
const LOUD = 0.9;

const note = (step, base = HIGH) => base * 2 ** (SCALE[Math.max(0, Math.min(SCALE.length - 1, step))] / 12);

export class Sound {
  constructor() {
    this.on = true;
    this.untilNature = 2;
    const unlock = () => {
      if (!this.context) {
        this.context = new (window.AudioContext ?? window.webkitAudioContext)();
        this.out = this.context.createGain();
        this.out.gain.value = LOUD;
        // Many sounds at once do not get too loud.
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      }
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    };
    for (const type of ['pointerup', 'keydown']) window.addEventListener(type, unlock, { passive: true });
  }

  // ── The route ─────────────────────────────────────────────────────────

  /** Every hop is a wooden note, higher and higher. @param {number} n */
  hop(n) {
    this.#tone(note(n % 11, LOW), { time: 0.09, type: 'triangle', gain: 0.15 });
    this.#noise(0.05, 700, 0.1);
  }
  land() {
    this.#tone(160, { to: 95, time: 0.14, gain: 0.26 });
    this.#noise(0.1, 500, 0.16);
  }
  throw() {
    this.#noise(0.16, 1400, 0.07);
  }
  /** A die touches the ground. @param {number} hard 0 to 1 */
  clack(hard) {
    this.#noise(0.035, 2300 + Math.random() * 500, 0.34 * hard);
    this.#tone(330 + Math.random() * 60, { to: 240, time: 0.05, type: 'triangle', gain: 0.18 * hard });
  }
  double() {
    this.#chord([2, 5, 2, 5, 7], 0.07, { gain: 0.15 });
  }
  leap() {
    this.#tone(262, { to: 784, time: 0.34, type: 'triangle', gain: 0.1 });
  }

  // ── What you get ──────────────────────────────────────────────────────

  heart(n = 0) {
    this.#tone(note(4 + (n % 6)), { time: 0.07, type: 'triangle', gain: 0.09 });
  }
  hearts() {
    this.#chord([4, 5, 7], 0.07, { gain: 0.12 });
  }
  dice() {
    this.#chord([2, 4, 5, 7], 0.06, { gain: 0.12 });
  }
  grow() {
    this.#chord([4, 6, 8], 0.1, { gain: 0.09, delay: 0.1 });
  }
  home() {
    this.#chord([0, 2, 4, 5, 7], 0.09, { gain: 0.16 });
  }
  watch() {
    this.#chord([2, 4, 7], 0.11, { gain: 0.13 });
  }
  mud() {
    for (let i = 0; i < 3; i++) this.#noise(0.16, 320 + i * 90, 0.26, i * 0.13);
    this.#chord([2, 5], 0.1, { gain: 0.1, delay: 0.35 });
  }
  surprise() {
    this.#chord([5, 7, 9, 10], 0.07, { gain: 0.12 });
  }
  gift() {
    this.#chord([0, 2, 4, 5, 7, 9], 0.07, { gain: 0.16 });
  }

  // ── Sheds and people ──────────────────────────────────────────────────

  creak() {
    this.#tone(170, { to: 260, time: 0.22, type: 'sawtooth', gain: 0.02 });
    this.#noise(0.08, 900, 0.16);
  }
  /** Somebody is out. @param {number} n how many already */
  free(n) {
    this.#chord([n, n + 2, n + 4], 0.07, { gain: 0.17 });
  }
  lamp() {
    this.#tone(196, { to: 185, time: 0.5, type: 'square', gain: 0.035 });
    this.#tone(207, { to: 196, time: 0.5, type: 'square', gain: 0.03 });
    this.#noise(0.05, 3000, 0.2);
  }
  run() {
    for (let i = 0; i < 8; i++) this.#noise(0.05, 480 + (i % 2) * 160, 0.2, i * 0.075);
  }
  friend() {
    this.#chord([0, 4, 5, 9], 0.12, { gain: 0.17 });
  }
  together() {
    this.#chord([0, 2, 4, 5, 7, 9, 10], 0.1, { gain: 0.18 });
  }
  caught() {
    this.#tone(220, { to: 165, time: 0.3, type: 'triangle', gain: 0.13 });
    this.#noise(0.2, 300, 0.3);
  }
  truck() {
    this.#tone(98, { to: 116, time: 0.7, type: 'sawtooth', gain: 0.045 });
    for (const delay of [0.15, 0.42]) this.#tone(311, { time: 0.16, type: 'square', gain: 0.03, delay });
  }
  brake() {
    this.#noise(0.35, 1700, 0.12);
    this.#tone(140, { to: 70, time: 0.3, gain: 0.18 });
  }
  broken() {
    this.#noise(0.3, 380, 0.4);
    this.#chord([2, 1, 0], 0.16, { gain: 0.1, delay: 0.2 });
  }

  // ── Building and menus ────────────────────────────────────────────────

  /** Two knocks, and it stands. @param {number} step of the place, 1 to 5 */
  build(step) {
    for (const delay of [0, 0.11]) {
      this.#noise(0.05, 1100, 0.26, delay);
      this.#tone(190, { to: 130, time: 0.07, gain: 0.2, delay });
    }
    this.#chord([step - 1, step + 1, step + 3], 0.07, { gain: 0.15, delay: 0.24 });
  }
  finished() {
    this.#chord([0, 2, 4, 5, 7, 9, 10, 12], 0.11, { gain: 0.19 });
    this.#chord([5, 7, 9, 10, 12], 0.2, { gain: 0.1, delay: 1.1 });
  }
  fly() {
    this.#noise(1.5, 800, 0.07);
    this.#tone(196, { to: 392, time: 1.3, gain: 0.05 });
  }
  /** Another planet comes by. */
  pass() {
    this.#noise(0.5, 620, 0.09);
  }
  /** Somebody eats. */
  munch() {
    for (const delay of [0, 0.09]) this.#noise(0.055, 950 + Math.random() * 500, 0.24, delay);
  }
  tap() {
    this.#tone(660, { time: 0.05, gain: 0.07 });
  }
  no() {
    this.#tone(196, { to: 175, time: 0.12, gain: 0.08 });
  }

  /** Birds by day, crickets at night, now and then. @param {number} dark 0 to 1 */
  nature(dt, dark) {
    this.untilNature -= dt;
    if (this.untilNature > 0) return;
    this.untilNature = 2.2 + Math.random() * 5;
    if (dark > 0.8) {
      const own = 4100 * (0.94 + Math.random() * 0.12);
      for (let i = 0; i < 3; i++) this.#tone(own, { time: 0.03, gain: 0.006, delay: i * 0.07 });
    } else if (dark < 0.3) {
      const own = 2100 * (0.85 + Math.random() * 0.5), n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) this.#tone(own * (1 + (i % 2) * 0.12), { to: own * 1.25, time: 0.06, gain: 0.012, delay: i * 0.11 });
    }
  }

  // ── What a sound is made of ───────────────────────────────────────────

  get #ready() {
    return this.on && this.context?.state === 'running';
  }

  /**
   * @param {number} from hertz
   * @param {{to?:number, time:number, type?:string, gain:number, delay?:number}} o times in seconds
   */
  #tone(from, { to = from, time, type = 'sine', gain, delay = 0 }) {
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
    source.connect(volume).connect(this.out);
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
    source.connect(filter).connect(volume).connect(this.out);
    source.start(context.currentTime + delay);
  }
}

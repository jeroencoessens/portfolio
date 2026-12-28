/** Small synthesised sounds, so there are no audio files. Starts after the first tap, as browsers require. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // pentatonic, always sounds friendly
const note = (step, base = 392) => base * 2 ** (SCALE[Math.max(0, Math.min(SCALE.length - 1, step))] / 12);

export class Sound {
  constructor() {
    this.on = true;
    this.last = {};
    const unlock = () => {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return;
      this.context ??= new Context();
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    };
    for (const type of ['pointerup', 'keydown']) window.addEventListener(type, unlock, { passive: true });
  }

  attach(game) {
    this.game = game;
    let gathered = 0, handed = 0;
    const on = (type, fn) => game.on(type, (e) => this.game === game && fn(e));
    on('worked', ({ left }) => this.tone(note(gathered++ % 6 + (left < 2 ? 2 : 0)), { time: 0.11, type: 'triangle', gain: 0.16 }));
    on('blocked', () => this.tone(196, { to: 175, time: 0.12, gain: 0.07 }));
    on('ready', () => { gathered = 0; this.chord([0, 2, 4], 0.07); });
    on('freed', () => { this.chord([0, 3, 5, 7], 0.08, 0.2); this.noise(0.5, 2400, 0.05); });
    on('built', () => { this.noise(0.18, 420, 0.3); this.tone(150, { to: 90, time: 0.16, gain: 0.3 }); this.chord([2, 5], 0.09, 0.14, 0.55); });
    on('invest', () => this.once('invest', 0.06, () => this.tone(note(handed++ % 9, 523), { time: 0.05, type: 'square', gain: 0.035 })));
    on('levelup', ({ quiet }) => { handed = 0; if (!quiet) this.chord([0, 2, 4, 5, 7], 0.09, 0.2); });
    on('income', () => this.chord([4, 5], 0.06, 0.07));
    on('photo', ({ flash }) => flash && [0, 0.09].forEach((t) => this.noise(0.04, 3800, 0.3, t)));
    on('subject', () => this.chord([5, 7, 5], 0.09, 0.12));
    on('mission', ({ change }) => change === 'rewarded' ? this.chord([0, 2, 4, 5, 7, 9], 0.08, 0.18) : change === 'start' && this.chord([4, 2], 0.12, 0.12));
    on('grown', () => this.chord([4, 6, 8], 0.14, 0.12));
    on('goal', () => this.chord([2, 4, 7], 0.08, 0.16, 0.2));
    on('guardian', () => this.chord([0, 4, 5, 9], 0.12, 0.2));
    on('visitor', () => this.chord([4, 2, 4], 0.13, 0.1));
    on('talked', () => this.chord([2, 4, 5, 7, 9], 0.11, 0.16));
  }

  once(key, gap, play) {
    const now = this.context?.currentTime ?? 0;
    if (now - (this.last[key] ?? -1) < gap) return;
    this.last[key] = now;
    play();
  }
  tap() {
    this.tone(660, { time: 0.05, gain: 0.08 });
  }
  flight() {
    this.noise(1.6, 900, 0.08);
    this.tone(196, { to: 392, time: 1.4, gain: 0.05 });
  }

  tone(from, { to = from, time = 0.15, type = 'sine', gain = 0.15, delay = 0 } = {}) {
    const c = this.context;
    if (!this.on || c?.state !== 'running') return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + time);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + time + 0.12);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + time + 0.15);
  }
  chord(steps, gap, gain = 0.14, delay = 0) {
    steps.forEach((s, i) => this.tone(note(s, 523), { time: 0.16, type: 'triangle', gain, delay: delay + i * gap }));
  }
  noise(time, frequency, gain, delay = 0) {
    const c = this.context;
    if (!this.on || c?.state !== 'running') return;
    const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * time), c.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buffer;
    f.type = 'bandpass';
    f.frequency.value = frequency;
    g.gain.value = gain;
    s.connect(f).connect(g).connect(c.destination);
    s.start(c.currentTime + delay);
  }
}

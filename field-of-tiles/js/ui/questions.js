/** A question for the curious, at the bottom left: "Why is so much of this planet red?" */
import { h, show } from './dom.js';
import { tool } from './parts.js';
import { FACTS } from '../config/facts.js';

const STAY = 30; // seconds

export class Questions {
  constructor(app) {
    this.app = app;
    this.text = h('span'); // only where there is room for it
    this.button = tool('info', '', { onclick: () => this.#read() });
    this.button.append(this.text);
    this.box = h('div.tools', { hidden: true }, this.button);
    this.el = h('div.question', {}, this.box);
  }

  attach(game) {
    this.game = game;
    this.offered = new Set();
    this.next = null; // { fact, delay }
    this.#close();
    const offer = (type, delay) => game.on(type, () => this.offer(type, delay));
    offer('talked', 5);
    game.on('tutorial', ({ skipped }) => skipped && this.offer('start', 3));
    game.on('blocked', ({ hub }) => hub && this.offer('hub', 4));
    game.on('ready', () => this.offer('gather', 2));
    game.on('freed', () => {
      this.offer('freed', 3);
      if (game.animalsFreed >= 12) this.offer('animals', 5);
    });
    game.on('built', ({ type }) => this.offer(type, 3));
    game.on('species', () => this.offer('species', 6));
    game.on('photo', ({ isNew, wild }) => {
      if (wild) this.offer('grown', 5);
      else if (isNew) this.offer('photo', 5);
    });
  }

  /** Ask what belongs to a moment, `delay` seconds from now. @param {string} when see facts.js */
  offer(when, delay = 0) {
    const fact = FACTS.find((f) => f.when === when);
    if (!fact || !this.game.levels.has('questions')) return;
    if (this.offered.has(fact.id) || this.app.settings.facts.includes(fact.id)) return;
    if (!this.next || delay <= this.next.delay) this.next = { fact, delay };
  }

  #open({ fact }) {
    this.fact = fact;
    this.offered.add(fact.id);
    this.text.textContent = this.button.title = this.button.ariaLabel = fact.title;
    this.left = STAY;
  }
  #close() {
    this.fact = null;
  }
  #read() {
    const { app: { panels }, fact } = this;
    this.#close();
    this.read(fact.id);
    panels.open('info', { ...fact, fact: fact.id });
  }
  /** You read this answer, here or in the Planet menu. */
  read(id) {
    const { app, game } = this, { facts } = app.settings;
    if (facts.includes(id)) return;
    facts.push(id);
    app.saveSettings();
    game.emit('learned');
  }

  /** The lesson about questions brings one that you did not read yet. */
  #teach() {
    const { facts } = this.app.settings;
    this.#open({ fact: FACTS.find((f) => f.when && !facts.includes(f.id)) ?? FACTS[0] });
  }

  update(dt) {
    const { app: { globe, panels }, game: { guide } } = this;
    const quiet = !globe.open && !panels.name, called = guide.goal?.tool === 'question';
    if (called && quiet) this.#teach();
    this.button.classList.toggle('calls', called);
    if (this.next && quiet && (this.next.delay -= dt) <= 0 && !this.fact) {
      this.#open(this.next);
      this.next = null;
    }
    if (this.fact && (!quiet || (this.left -= dt) <= 0)) this.#close();
    show(this.box, Boolean(this.fact));
  }
}

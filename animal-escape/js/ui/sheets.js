/** What lies over the world: pages from below, panels at the bottom, and cards in the middle. One at a time; each says what you chose when it closes. */
import { CARDS, LABELS, LESSONS, SHEETS } from '../config/words.js';
import { button, el, icon, short } from './dom.js';
import { gainsOf, linesOf } from './parts.js';

/** A card comes by itself, maybe just when you tap. So many milliseconds it does not listen, and you see that. */
const WAITS = 1500;

export class Sheets {
  /**
   * @param {HTMLElement} root @param {{portraits:import('../view/portraits.js').Portraits, tap:() => void, makeRoom:(beside:number, below:number) => void}} o
   *   makeRoom: a panel takes such parts of the screen
   */
  constructor(root, { portraits, tap, makeRoom }) {
    Object.assign(this, { root, portraits, tap, makeRoom });
    this.quick = false; // while rolling on: cards close by themselves
    root.style.setProperty('--waits', `${WAITS}ms`);
    window.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !this.open) return;
      event.preventDefault();
      if (!this.open.waits) this.open.close(null);
    });
  }
  get busy() {
    return Boolean(this.open);
  }

  // ── Pictures ──────────────────────────────────────────────────────────

  picture(who, className = '') {
    return el(`img${className ? `.${className}` : ''}`, { src: this.portraits.of(who), alt: '', draggable: 'false' });
  }
  /** An icon as the picture of a card. */
  symbol(name) {
    return el('span.symbol', {}, icon(name));
  }
  /** All four of them. */
  family(friends) {
    return el('div.all', {}, friends.map((one) => this.picture(one)));
  }
  /** Many pictures are taken one by one, so the page itself is there at once. @param {[HTMLImageElement, object][]} waiting */
  async take(waiting) {
    for (const [img, who] of waiting) {
      await new Promise((done) => setTimeout(done, 0));
      if (!img.isConnected) return;
      img.src = this.portraits.of(who);
    }
  }

  // ── Opening and closing ───────────────────────────────────────────────

  /**
   * @param {HTMLElement} node
   * @param {{scrim?:boolean, label:string, closes?:boolean, kind?:string, over?:boolean, waits?:boolean}} o closes: a tap beside it is enough;
   *   over: what was open stays below it; waits: it does not listen at once
   * @returns {Promise<any>} what `close` got
   */
  show(node, { scrim = true, label, closes = true, kind, over = false, waits = false }) {
    const below = over ? this.open : null, before = document.activeElement;
    if (!over) this.open?.close(null);
    if (below) below.layer.inert = true;
    return new Promise((done) => {
      const layer = el(`div.layer${kind ? `.${kind}` : ''}${scrim ? '' : '.clear'}${waits ? '.waits' : ''}`, {}, node);
      node.setAttribute('role', 'dialog');
      node.setAttribute('aria-modal', String(scrim));
      node.setAttribute('aria-label', label);
      const close = (value) => {
        if (this.open !== own) return;
        this.open = below;
        if (below) below.layer.inert = false;
        if (!scrim) this.#panel(null);
        layer.classList.add('leaves');
        layer.inert = true;
        setTimeout(() => layer.remove(), 260);
        if (before?.isConnected) before.focus?.({ preventScroll: true });
        done(value);
      };
      const own = { close, layer, node, waits };
      this.open = own;
      // Only what is on top can be used, also where `inert` is not known yet. And only when it listens.
      layer.addEventListener('click', (event) => (this.open !== own || own.waits) && event.stopImmediatePropagation(), true);
      if (closes && scrim) {
        layer.addEventListener('click', (event) => {
          if (event.target === layer) close(null);
        });
      }
      this.root.append(layer);
      if (!scrim) this.#panel(node);
      const listen = () => {
        own.waits = false;
        layer.classList.replace('waits', 'listens');
        if (this.open === own) (node.querySelector('[data-first]') ?? node.querySelector('button'))?.focus({ preventScroll: true });
      };
      if (!waits) return listen();
      node.tabIndex = -1;
      node.focus({ preventScroll: true });
      setTimeout(listen, WAITS);
    });
  }
  #panel(node) {
    this.panel = node;
    this.place();
  }
  /** Where the panel is now: below, or at the side of a phone on its side. */
  place() {
    const { panel } = this, { innerWidth: wide, innerHeight: high } = window;
    if (!panel) return this.makeRoom(0, 0);
    const beside = panel.offsetLeft > wide * 0.4;
    this.makeRoom(beside ? 1 - panel.offsetLeft / wide : 0, beside ? 0 : 1 - panel.offsetTop / high);
  }
  /** The top of a page. */
  head(title, extra = null) {
    return el('header', {}, el('h2', {}, title), extra, this.closer());
  }
  closer() {
    return button('round.small.close', { label: LABELS.close, on: { click: () => this.close(null) } }, icon('close'));
  }
  /** You chose something. */
  close(value) {
    this.tap();
    this.open?.close(value);
  }

  // ── Cards ─────────────────────────────────────────────────────────────

  /**
   * @typedef {{text?:string, icon?:string, tone?:string, gold?:boolean, value:any}} Choice
   * @param {{picture?:Node, title:string, text?:string, gains?:object, buttons?:Choice[], kind?:string, more?:Node | Node[],
   *   seconds?:number, over?:boolean, closes?:boolean}} o
   *   gains: as in gainsOf; seconds: so long you see it while rolling on, or 0: until you close it; closes: a tap beside it is enough
   */
  card({
    picture = null, title, text = '', gains = {}, buttons = [{ icon: 'check', gold: true, value: true }], kind = '', more = null,
    seconds = 2, over = false, closes = buttons.length < 2,
  }) {
    const all = gainsOf(gains);
    const choice = ({ text: says, icon: sign, tone = '', gold, value }) => {
      const props = { label: says ? null : LABELS.ok, 'data-first': gold, on: { click: () => this.close(value) } };
      return button(`button${gold ? '.gold' : ''}`, props, sign && icon(sign, tone), says);
    };
    const node = el(`section.card${kind ? `.${kind}` : ''}`, {},
      picture && el('div.medal', {}, picture), el('h2', {}, title), text && el('p', {}, text), more, all.length > 0 && el('div.gains', {}, all),
      el('div.choices', {}, buttons.map(choice)));
    const shown = this.show(node, { label: title, closes, over, waits: true });
    if (this.quick && seconds && buttons.length < 2) {
      const own = this.open;
      setTimeout(() => this.open === own && own.close(true), seconds * 1000);
    }
    return shown;
  }

  /** How it begins. */
  pip() {
    const { name, number, text, go } = CARDS.pip;
    return this.card({ picture: this.#meet({ kind: 'pig' }, number), title: name, text, kind: 'friend', buttons: [{ text: go, gold: true, value: true }] });
  }
  /**
   * Somebody new: the number falls off, and there is a name.
   * @param {object} who a friend @param {object[]} family all four @param {number[]} home who is free already @param {number} dice for all of them
   */
  friend(who, family, home, dice) {
    const { hello, family: whole } = CARDS.friend, free = (one) => one.n === who.n || home.includes(one.n), all = family.every(free);
    const faces = family.map((one) => el(`span${free(one) ? '' : '.hidden'}${one.n === who.n ? '.new' : ''}`, {}, this.picture(one)));
    const more = el('div.kin', {}, el('div.family', {}, faces), el(`p.whole${all ? '.done' : ''}`, {}, whole, all ? icon('check') : gainsOf({ dice })));
    const buttons = [{ text: hello, gold: true, value: true }];
    return this.card({ picture: this.#meet(who, who.number), title: who.name, text: who.about, more, kind: 'friend', seconds: 2.8, buttons });
  }
  #meet(who, number) {
    return el('div.meet', {}, this.picture(who), el('span.tag', { 'aria-hidden': 'true' }, String(number)));
  }
  together(family, dice) {
    const text = family.map(({ name }) => name).join(', ');
    return this.card({ picture: this.family(family), title: CARDS.together.title, text, gains: { dice }, kind: 'together', seconds: 2.4 });
  }
  /** Something new, and what you need to know about it. @param {keyof LESSONS} id @param {{n?:number, more?:Node, gains?:object}} [o] n: the number in its lines */
  lesson(id, { n = 0, more = null, gains = {} } = {}) {
    const { title, lines, go } = LESSONS[id], text = el(`div.lesson${more ? '.split' : ''}`, {}, linesOf(lines(n)), more);
    return this.card({ title, more: text, gains, kind: 'explains', seconds: 0, buttons: [{ ...(go ? { text: go } : { icon: 'check' }), gold: true, value: true }] });
  }
  sure() {
    const { sure, yes, no } = SHEETS.settings;
    return this.card({ picture: this.symbol('again'), title: sure, buttons: [{ text: yes, value: true }, { text: no, gold: true, value: false }] });
  }

  // ── A planet is free ──────────────────────────────────────────────────

  /** @param {{freed:number, came:object[], dice:number, ended:boolean}} o */
  free({ freed, came, dice, ended }) {
    const words = ended ? CARDS.ended : CARDS.free;
    const node = el('section.finale', {},
      el('h1', {}, words.title), el('p', {}, words.text),
      came.length > 0 && el('div.came', {}, came.map((one, i) => el('span', { style: { '--i': i } }, this.picture(one)))),
      el('div.gains', {}, el('span.gain', {}, icon('paw'), el('b', {}, short(freed))), gainsOf({ dice })),
      button('button.gold.large', { 'data-first': true, on: { click: () => this.close(true) } }, words.next, icon('next')));
    return this.show(node, { label: words.title, kind: 'sky', closes: false, waits: true });
  }
  /** More friends live in the sanctuary now. @returns {Promise<boolean>} whether you want to see them first */
  moved() {
    const { title, visit, next } = CARDS.moved;
    const node = el('section.moved', {}, button('button', { on: { click: () => this.close(true) } }, icon('heart', 'red'), visit),
      button('button.gold.large', { 'data-first': true, on: { click: () => this.close(false) } }, next, icon('next')));
    return this.show(node, { label: title, kind: 'sky', closes: false, waits: true });
  }
}

/**
 * The buttons and counters around the world. What they show runs behind the rules: a heart only counts when it has
 * flown to the counter. `sync` sets everything right at the end of a turn.
 */
import { LEAPS } from '../config/economy.js';
import { LABELS } from '../config/words.js';
import { again, button, clock, el, icon, press, short } from './dom.js';

/** What flies to a counter: how it looks, and how many at most. */
const KINDS = {
  hearts: { picture: () => 'heart', many: (n) => 3 + Math.floor(Math.log10(n)) },
  dice: { picture: () => 1 + Math.floor(Math.random() * 6), many: (n) => n },
  treats: { picture: () => 'apple', many: (n) => n },
};
const FLYERS = 7;

/** Where a button is once it has stopped moving. */
function atRest(node) {
  let left = 0, top = 0;
  for (let at = node; at; at = at.offsetParent) [left, top] = [left + at.offsetLeft, top + at.offsetTop];
  return { left, top, width: node.offsetWidth, bottom: top + node.offsetHeight };
}

export class Hud {
  /** @param {HTMLElement} root @param {Record<string, Function>} on roll, hold, times, leap, friends, build, today, menu, truck, sanctuary, planets, about, arrive */
  constructor(root, on) {
    this.on = on;
    this.shown = { hearts: 0, dice: 0, treats: 0 };
    this.numbers = {};
    this.counting = new Map();
    this.flying = { hearts: 0, dice: 0, treats: 0 }; // groups that are on their way to a counter
    this.calm = false;

    for (const name of Object.keys(KINDS)) this.numbers[name] = el('b', {}, '0');
    this.hearts = button('purse', { title: LABELS.hearts, on: { click: () => on.about('hearts', this.hearts) } }, icon('heart', 'red'), this.numbers.hearts);
    this.watch = button('watch', { on: { click: () => on.about('watch', this.watch) } });
    this.treats = button('purse', { title: LABELS.treats, on: { click: on.sanctuary } }, icon('apple', 'red'), this.numbers.treats, (this.treatsBadge = el('i.badge.dot')));
    this.truck = button('chip.truck', { label: LABELS.truck, on: { click: on.truck } }, icon('truck'), (this.far = el('b')));
    this.today = button('round.small', { label: LABELS.today, on: { click: on.today } }, icon('sun'), (this.todayBadge = el('i.badge')));
    this.menu = button('round.small', { label: LABELS.menu, on: { click: on.menu } }, icon('menu'));
    this.planets = button('round.small', { label: LABELS.planets, on: { click: on.planets } }, icon('planet'));

    this.friends = button('round.ring', { label: LABELS.friends, on: { click: on.friends } }, icon('paw'), (this.friendsBadge = el('i.badge')));
    this.build = button('round.ring', { label: LABELS.build, on: { click: on.build } }, icon('build'), (this.buildBadge = el('i.badge')));
    this.picture = el('span.face');
    this.roll = button('roll', { label: LABELS.roll }, this.picture, this.numbers.dice, (this.timer = el('small')));
    this.times = button('chip.times', { label: LABELS.times, on: { click: on.times } }, icon('paw'), (this.timesText = el('b')));
    this.leap = button('round.leap', { label: LABELS.leap, on: { click: on.leap } }, icon('leap'), (this.leapText = el('i.badge')));
    press(this.roll, { tap: on.roll, hold: on.hold }); // holding it keeps rolling, until the next tap

    this.node = el('div.hud', {},
      el('div.top', {}, el('div.left', {}, this.hearts, this.treats, this.watch), this.truck, el('div.right', {}, this.menu, this.today, this.planets)),
      el('div.bottom', {}, this.friends, el('div.middle', {}, this.leap, this.roll, this.times), this.build));
    this.air = el('div.air', { 'aria-hidden': 'true' });
    this.tip = el('div.tip', { role: 'status' });
    root.append(this.node, this.air, this.tip);
    this.face('die');
  }

  // ── What it shows ─────────────────────────────────────────────────────

  show(there) {
    this.node.classList.toggle('there', there);
    this.node.inert = !there;
  }
  /** While something happens these buttons wait. A page you ask for then opens right after it. */
  busy(busy) {
    this.node.classList.toggle('busy', busy);
    this.times.disabled = this.leap.disabled = busy;
    if (!busy && this.game) this.#leap(this.game);
  }
  rolling(on) {
    this.keeps = on;
    this.roll.classList.toggle('keeps', on);
    this.roll.setAttribute('aria-label', on ? LABELS.stop : LABELS.roll);
    if (this.game) this.tick(this.game);
  }
  /** You asked for a page during a turn: its button waits with you. @param {HTMLElement | null} node */
  ask(node) {
    this.asked?.classList.remove('asked');
    this.asked = node;
    node?.classList.add('asked');
  }

  /** What is on the roll button: 'die', 'again' after a double, or the two dice for the pen. */
  face(what) {
    if (this.faced === what) return;
    this.faced = what;
    this.picture.replaceChildren(...(what === 'pen' ? [icon(6), icon(6)] : what === 'again' ? [icon('again')] : [icon(5)]));
    this.roll.classList.toggle('free', what !== 'die');
    this.node.classList.toggle('penned', what === 'pen');
  }

  /** Everything as it is in the game. */
  sync(game) {
    this.game = game;
    const { state } = game;
    // What still flies arrives by itself.
    for (const name of Object.keys(KINDS)) if (!this.flying[name]) this.set(name, state[name]);
    this.treats.hidden = this.planets.hidden = !game.sanctuary;
    this.treatsBadge.classList.toggle('there', game.calls);
    this.#watch(state.watch, game.mostWatch);
    const { have, size } = game.gift;
    this.friends.style.setProperty('--part', have / size);
    this.build.style.setProperty('--part', game.progress);
    const can = state.places.filter((_, i) => game.canBuild(i)).length;
    this.#badge(this.buildBadge, can);
    this.build.classList.toggle('calls', can > 0);
    this.#badge(this.todayBadge, game.ready);
    this.timesText.textContent = `×${game.times}`;
    this.times.hidden = game.steps.length < 2;
    this.#leap(game);
    this.face(state.waiting?.kind === 'pen' ? 'pen' : state.again ? 'again' : 'die');
    this.roll.classList.toggle('empty', !game.canRoll && !state.waiting);
    this.tick(game);
  }
  #leap(game) {
    this.leap.hidden = game.state.rolls < LEAPS.from;
    this.leap.disabled = !game.canLeap;
    this.leapText.textContent = game.runner.leaps;
    this.leap.classList.toggle('twice', game.state.leap > 1);
  }
  #badge(node, n) {
    node.textContent = n || '';
    node.classList.toggle('there', n > 0);
  }
  /** Who came along from the planet before stays, also when there are fewer places here. */
  #watch(n, most) {
    const places = Math.max(n, most);
    this.watch.setAttribute('aria-label', `${LABELS.watch}: ${n} / ${places}`);
    this.watch.replaceChildren(...Array.from({ length: places }, (_, i) => icon('lantern', i < n ? 'on' : 'off')));
  }
  watching(n, most) {
    this.#watch(n, most);
    again(this.watch, 'pops');
  }
  friendsNew() {
    this.#badge(this.friendsBadge, (Number(this.friendsBadge.textContent) || 0) + 1);
  }
  friendsSeen() {
    this.#badge(this.friendsBadge, 0);
  }

  /** Below the dice: how many tries are left in the pen, how to stop, or the time until the next die. */
  tick(game) {
    const left = game.nextDie, text = this.tries ?? (this.keeps ? LABELS.stop : left ? `+1  ${clock(left / 1000)}` : '');
    if (this.timer.textContent !== text) this.timer.textContent = text;
  }
  /** @param {number | null} left @param {number} [all] */
  setTries(left, all = 3) {
    this.tries = left === null ? null : '●'.repeat(left) + '○'.repeat(all - left);
    this.tick(this.game);
  }
  /** Only the counters stay while you build. */
  quiet(quiet) {
    this.node.classList.toggle('quiet', quiet);
  }
  /** @param {number | null} far tiles between the truck and your home */
  setTruck(far) {
    this.truck.classList.toggle('there', far !== null);
    if (far !== null) this.far.textContent = far;
    this.truck.disabled = far === null;
  }

  // ── Numbers that run, and things that fly to them ─────────────────────

  set(name, value) {
    this.counting.delete(name);
    this.shown[name] = value;
    this.numbers[name].textContent = short(value);
  }
  #count(name, to) {
    this.counting.set(name, { from: this.shown[name], to, t: 0 });
    this.shown[name] = to;
  }
  /** These are gone at once. */
  pay(name, amount) {
    this.set(name, Math.max(0, this.shown[name] - amount));
  }
  /** And these fly to what you give them to. @param {{x:number, y:number}} to in pixels */
  spend(name, amount, to) {
    this.#count(name, Math.max(0, this.shown[name] - amount));
    this.#fly(name, this.#counter(name), to, 5, { wide: 0.35 });
  }
  /** There are not enough of them. */
  lack(name) {
    again(this[name], 'shakes');
  }
  update(dt) {
    for (const [name, one] of this.counting) {
      one.t = Math.min(1, one.t + dt * 2.4);
      this.numbers[name].textContent = short(one.from + (one.to - one.from) * one.t);
      if (one.t === 1) this.counting.delete(name);
    }
  }

  /**
   * Hearts, dice or treats fly from a place on the screen to where they are counted.
   * @param {'hearts' | 'dice' | 'treats'} name @param {number} amount @param {{x:number, y:number} | null} from in pixels
   */
  gain(name, amount, from) {
    if (!amount) return;
    const counter = name === 'dice' ? this.roll : this[name];
    const arrive = (i) => {
      if (!i) {
        // Never more than there is: the counter may have been set right while this was on its way.
        this.#count(name, Math.max(this.shown[name], Math.min(this.game.state[name], this.shown[name] + amount)));
        this.flying[name]--;
      }
      again(counter, 'pops');
      this.on.arrive?.(name, i);
    };
    this.flying[name]++;
    if (!from) return arrive(0);
    this.#fly(name, from, this.#counter(name), Math.min(FLYERS, KINDS[name].many(amount)), { arrive });
  }
  /** The middle of the picture of a counter, in pixels. */
  #counter(name) {
    const { left, top, width, height } = (name === 'dice' ? this.picture : this[name].firstChild).getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  }
  /**
   * Some of them fly from one point on the screen to another.
   * @param {{wide?:number, arrive?:(i:number) => void}} [o] wide: how far they go apart first; arrive: for every one, or without flying only the first
   */
  #fly(name, from, end, many, { wide = 1, arrive = () => {} } = {}) {
    if (this.calm || document.hidden) return arrive(0);
    for (let i = 0; i < many; i++) {
      const flyer = icon(KINDS[name].picture(), `flyer ${name}`);
      this.air.append(flyer);
      const a = (i / many) * 6.28 + Math.random(), r = (26 + Math.random() * 34) * wide;
      const out = { x: from.x + Math.cos(a) * r, y: from.y + Math.sin(a) * r * 0.8 };
      const place = ({ x, y }, size) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${size})`;
      const flight = flyer.animate([
        { transform: place(from, 0.2), opacity: 0.2 },
        { transform: place(out, 1.15), opacity: 1, offset: 0.3, easing: 'cubic-bezier(.5,0,.8,.4)' },
        { transform: place(end, 0.7), opacity: 1 },
      ], { duration: 620 + i * 55, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'both' });
      flight.finished.catch(() => {}).then(() => {
        flyer.remove();
        arrive(i);
      });
    }
  }

  /**
   * A short text that floats up. @param {{x:number, y:number}} at in pixels
   * @param {{sign?:string | number, large?:boolean, alone?:boolean}} [o] sign: an icon before it; alone: the texts that are still there go
   */
  float(text, { x, y }, { sign = null, large = false, alone = false } = {}) {
    const note = el(`div.note${large ? '.large' : ''}`, {}, sign && icon(sign), text);
    if (alone) for (const one of this.air.querySelectorAll('.note')) one.remove();
    this.air.append(note);
    const half = Math.min(window.innerWidth / 2, note.offsetWidth / 2 + 8);
    note.style.left = `${Math.max(half, Math.min(window.innerWidth - half, x))}px`;
    note.style.top = `${Math.max(70, y)}px`;
    note.addEventListener('animationend', () => note.remove());
    setTimeout(() => note.remove(), 2600);
  }

  // ── Hints ─────────────────────────────────────────────────────────────

  /**
   * A balloon that points at something. @param {string | Node[] | null} text
   * @param {HTMLElement | {x:number, y:number}} [target] a button, or a point on the screen @param {boolean} [points] or else it only is above it
   */
  hint(text, target = null, points = true) {
    this.tip.classList.toggle('there', Boolean(text));
    this.pointed?.classList?.remove('pointed');
    this.pointed = text ? target : null;
    this.points = points && Boolean(target);
    if (!text) return;
    this.tip.replaceChildren(...[text].flat());
    if (points) target?.classList?.add('pointed');
    this.place();
  }
  /** Where the balloon is: above its button, or below it when the button is at the top. */
  place() {
    const { tip, pointed } = this;
    if (!tip.classList.contains('there')) return;
    const { innerWidth: wide, innerHeight: high } = window, { offsetWidth: width, offsetHeight: height } = tip;
    // A point has no size. And without one it lies low, out of the way.
    const { x, y } = pointed ?? { x: wide / 2, y: high * 0.95 }, box = pointed instanceof HTMLElement ? atRest(pointed) : { left: x, width: 0, top: y, bottom: y };
    tip.classList.toggle('points', this.points);
    const middle = box.left + box.width / 2, left = Math.max(10, Math.min(wide - width - 10, middle - width / 2));
    const below = box.top < high * 0.35;
    tip.style.left = `${left}px`;
    tip.style.top = `${below ? box.bottom + 16 : box.top - height - 18}px`;
    tip.style.setProperty('--point', `${Math.max(22, Math.min(width - 22, middle - left))}px`);
    tip.classList.toggle('below', below);
  }
}

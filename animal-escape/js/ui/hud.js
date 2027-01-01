/**
 * The buttons and counters around the world. What they show runs behind the rules: a heart only counts when it has
 * flown to the counter. `sync` sets everything right at the end of a turn.
 */
import { LABELS } from '../config/words.js';
import { again, button, clock, el, icon, short } from './dom.js';

/** What flies to a counter: how it looks, and how many at most. */
const KINDS = {
  hearts: { picture: () => 'heart', many: (n) => 3 + Math.floor(Math.log10(n)) },
  dice: { picture: () => 1 + Math.floor(Math.random() * 6), many: (n) => n },
  treats: { picture: () => 'apple', many: (n) => n },
};
const HOLD = 420; // milliseconds until a press means: keep rolling
const FLYERS = 7;

/** Where a button is once it has stopped moving. */
function atRest(node) {
  let left = 0, top = 0;
  for (let at = node; at; at = at.offsetParent) [left, top] = [left + at.offsetLeft, top + at.offsetTop];
  return { left, top, width: node.offsetWidth, bottom: top + node.offsetHeight };
}

export class Hud {
  /** @param {HTMLElement} root @param {Record<string, Function>} on roll, hold, stop, times, leap, friends, build, today, settings, truck, sanctuary, planets */
  constructor(root, on) {
    this.on = on;
    this.shown = { hearts: 0, dice: 0, treats: 0 };
    this.numbers = {};
    this.counting = new Map();
    this.flying = { hearts: 0, dice: 0, treats: 0 }; // groups that are on their way to a counter
    this.calm = false;

    this.hearts = el('output.purse', { title: LABELS.hearts, 'aria-label': LABELS.hearts }, icon('heart', 'red'), (this.numbers.hearts = el('b', {}, '0')));
    this.watch = el('div.watch', { role: 'img' });
    this.treats = button('purse.treats', { label: LABELS.treats, on: { click: on.sanctuary } }, icon('apple', 'red'), (this.numbers.treats = el('b', {}, '0')), (this.treatsBadge = el('i.badge.dot')));
    this.truck = button('chip.truck', { label: LABELS.truck, on: { click: on.truck } }, icon('truck'), (this.far = el('b')));
    this.today = button('round.small', { label: LABELS.today, on: { click: on.today } }, icon('sun'), (this.todayBadge = el('i.badge')));
    this.settings = button('round.small', { label: LABELS.settings, on: { click: on.settings } }, icon('menu'));
    this.planets = button('round.small', { label: LABELS.planets, on: { click: on.planets } }, icon('planet'));

    this.friends = button('round.ring', { label: LABELS.friends, on: { click: on.friends } }, icon('paw'), (this.friendsBadge = el('i.badge')));
    this.build = button('round.ring', { label: LABELS.build, on: { click: on.build } }, icon('build'), (this.buildBadge = el('i.badge')));
    this.picture = el('span.face');
    this.roll = button('roll', { label: LABELS.roll }, this.picture, (this.numbers.dice = el('b', {}, '0')), (this.timer = el('small')));
    this.times = button('chip.times', { label: LABELS.times, on: { click: on.times } }, icon('paw'), (this.timesText = el('b')));
    this.leap = button('round.leap', { label: LABELS.leap, on: { click: on.leap } }, icon('leap'), (this.leapText = el('i.badge')));
    this.#press();

    this.node = el('div.hud', {},
      el('div.top', {}, el('div.left', {}, this.hearts, this.treats, this.watch), this.truck, el('div.right', {}, this.settings, this.today, this.planets)),
      el('div.bottom', {}, this.friends, el('div.middle', {}, this.leap, this.roll, this.times), this.build));
    this.air = el('div.air', { 'aria-hidden': 'true' });
    this.tip = el('div.tip', { role: 'status' });
    root.append(this.node, this.air, this.tip);
    this.face('die');
  }

  /** A tap rolls. Holding it keeps rolling, until the next tap. */
  #press() {
    let timer = 0, held = false;
    const end = () => {
      clearTimeout(timer);
      this.roll.classList.remove('down');
    };
    this.roll.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      held = false;
      this.roll.classList.add('down');
      timer = setTimeout(() => {
        held = true;
        this.on.hold();
      }, HOLD);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) this.roll.addEventListener(type, end);
    this.roll.addEventListener('contextmenu', (event) => event.preventDefault());
    this.roll.addEventListener('click', () => {
      if (!held) this.on.roll();
      held = false;
    });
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
    this.roll.classList.toggle('keeps', on);
    this.roll.setAttribute('aria-label', on ? LABELS.stop : LABELS.roll);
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
    this.leap.hidden = game.state.rolls < 3;
    this.leap.disabled = !game.canLeap;
    this.leapText.textContent = game.runner.leaps;
    this.leap.classList.toggle('twice', game.state.leap > 1);
  }
  #badge(node, n) {
    node.textContent = n || '';
    node.classList.toggle('there', n > 0);
  }
  #watch(n, most) {
    this.watch.setAttribute('aria-label', `${LABELS.watch}: ${n} / ${most}`);
    this.watch.replaceChildren(...Array.from({ length: most }, (_, i) => icon('lantern', i < n ? 'on' : 'off')));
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

  /** The time until the next die, or how many tries are left in the pen. */
  tick(game) {
    const left = game.nextDie, text = this.tries ?? (left ? `+1  ${clock(left / 1000)}` : '');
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
    if (this.numbers[name]) this.numbers[name].textContent = short(value);
  }
  #count(name, to) {
    this.counting.set(name, { from: this.shown[name], to, t: 0 });
    this.shown[name] = to;
  }
  /** These are gone at once. */
  pay(name, amount) {
    this.set(name, Math.max(0, this.shown[name] - amount));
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
    const counter = { hearts: this.hearts, dice: this.roll, treats: this.treats }[name], { picture, many: most } = KINDS[name];
    const to = (name === 'dice' ? this.picture : counter.firstChild).getBoundingClientRect();
    const end = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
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
    if (!from || this.calm || document.hidden) return arrive(0);
    const many = Math.min(FLYERS, most(amount));
    for (let i = 0; i < many; i++) {
      const flyer = icon(picture(), `flyer ${name}`);
      this.air.append(flyer);
      const a = (i / many) * 6.28 + Math.random(), r = 26 + Math.random() * 34;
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

  /** A short text that floats up, with a picture if you want. @param {{x:number, y:number}} at in pixels */
  float(text, { x, y }, { sign = null, large = false } = {}) {
    const note = el(`div.note${large ? '.large' : ''}`, {}, sign && icon(sign), text);
    this.air.append(note);
    const half = Math.min(window.innerWidth / 2, note.offsetWidth / 2 + 8);
    note.style.left = `${Math.max(half, Math.min(window.innerWidth - half, x))}px`;
    note.style.top = `${Math.max(70, y)}px`;
    note.addEventListener('animationend', () => note.remove());
    setTimeout(() => note.remove(), 2600);
  }

  // ── Hints ─────────────────────────────────────────────────────────────

  /** A balloon that points at a button. @param {string | null} text @param {HTMLElement} [target] @param {boolean} [points] */
  hint(text, target = null, points = true) {
    this.tip.classList.toggle('there', Boolean(text));
    this.pointed?.classList.remove('pointed');
    this.pointed = text ? target : null;
    this.points = points && Boolean(target);
    if (!text) return;
    this.tip.textContent = text;
    if (points) target?.classList.add('pointed');
    this.place();
  }
  /** Where the balloon is: above its button, or below it when the button is at the top. */
  place() {
    const { tip, pointed } = this;
    if (!tip.classList.contains('there')) return;
    const wide = window.innerWidth, { offsetWidth: width, offsetHeight: height } = tip;
    // Without a button it lies low, out of the way.
    const box = pointed ? atRest(pointed) : { left: wide / 2, width: 0, top: window.innerHeight * 0.95 };
    tip.classList.toggle('points', this.points);
    const middle = box.left + box.width / 2, left = Math.max(10, Math.min(wide - width - 10, middle - width / 2));
    const below = box.top < window.innerHeight * 0.35;
    tip.style.left = `${left}px`;
    tip.style.top = `${below ? box.bottom + 16 : box.top - height - 18}px`;
    tip.style.setProperty('--point', `${Math.max(22, Math.min(width - 22, middle - left))}px`);
    tip.classList.toggle('below', below);
  }
}

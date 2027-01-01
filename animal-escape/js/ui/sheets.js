/** Pages that come up from below, and cards in the middle. One at a time; each says what you chose when it closes. */
import { DAY, FLOWERS, PLACES as RULES, STEPS } from '../config/economy.js';
import { HERO } from '../config/friends.js';
import { look } from '../config/planets.js';
import { CARDS, LABELS, LOOKOUT, PLACES, SHEETS, TASKS } from '../config/words.js';
import { HOMES } from '../sim/game.js';
import { button, el, icon, short } from './dom.js';

const SIGNS = { hearts: ['heart', 'red'], dice: ['die'], treats: ['apple', 'red'] };
const gainOf = (name, amount) => el('span.gain', {}, icon(...SIGNS[name]), el('b', {}, `+${short(amount)}`));

export class Sheets {
  /** @param {HTMLElement} root @param {{portraits:import('../view/portraits.js').Portraits, tap:() => void}} o */
  constructor(root, { portraits, tap }) {
    this.root = root;
    this.portraits = portraits;
    this.tap = tap;
    this.quick = false; // while rolling on: cards close by themselves
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.open?.close) {
        event.preventDefault();
        this.open.close(null);
      }
    });
  }
  get busy() {
    return Boolean(this.open);
  }

  picture(who, className = '') {
    return el(`img${className ? `.${className}` : ''}`, { src: this.portraits.of(who), alt: '', draggable: 'false' });
  }

  /** Many pictures are taken one by one, so the page itself is there at once. @param {[HTMLImageElement, object][]} waiting */
  async #take(waiting) {
    for (const [img, who] of waiting) {
      await new Promise((done) => setTimeout(done, 0));
      if (!img.isConnected) return;
      img.src = this.portraits.of(who);
    }
  }

  /**
   * @param {HTMLElement} node
   * @param {{scrim?:boolean, label:string, closes?:boolean, kind?:string, over?:boolean}} o closes: a tap beside it is enough; over: what was open stays below it
   * @returns {Promise<any>} what `close` got
   */
  #show(node, { scrim = true, label, closes = true, kind, over = false }) {
    const below = over ? this.open : null, before = document.activeElement;
    if (!over) this.open?.close(null);
    if (below) below.layer.inert = true;
    return new Promise((done) => {
      const layer = el(`div.layer${kind ? `.${kind}` : ''}`, {}, node);
      if (!scrim) layer.classList.add('clear');
      node.setAttribute('role', 'dialog');
      node.setAttribute('aria-modal', String(scrim));
      node.setAttribute('aria-label', label);
      const close = (value) => {
        if (this.open !== own) return;
        this.open = below;
        if (below) below.layer.inert = false;
        layer.classList.add('leaves');
        layer.inert = true;
        setTimeout(() => layer.remove(), 260);
        if (before?.isConnected) before.focus?.({ preventScroll: true });
        done(value);
      };
      const own = { close, layer, node };
      this.open = own;
      // Only what is on top can be used, also where `inert` is not known yet.
      layer.addEventListener('click', (event) => this.open !== own && event.stopImmediatePropagation(), true);
      if (closes && scrim) {
        layer.addEventListener('click', (event) => {
          if (event.target === layer) close(null);
        });
      }
      this.root.append(layer);
      (node.querySelector('[data-first]') ?? node.querySelector('button'))?.focus({ preventScroll: true });
    });
  }
  #head(title, extra = null) {
    return el('header', {}, el('h2', {}, title), extra, button('round.small.close', { label: LABELS.close, on: { click: () => this.#close(null) } }, icon('close')));
  }
  #close(value) {
    this.tap();
    this.open?.close(value);
  }

  // ── Cards ─────────────────────────────────────────────────────────────

  /**
   * @param {{picture?:Node, title:string, text?:string, gains?:{hearts?:number, dice?:number, treats?:number}, buttons?:{text?:string, icon?:string, gold?:boolean, value:any}[],
   *   kind?:string, more?:Node, seconds?:number, over?:boolean}} o
   */
  card({ picture = null, title, text = '', gains = {}, buttons = [{ icon: 'check', gold: true, value: true }], kind = '', more = null, seconds = 1.7, over = false, closes = buttons.length < 2 }) {
    const row = Object.entries(gains).filter(([, n]) => n > 0).map(([name, n]) => gainOf(name, n));
    const node = el(`section.card${kind ? `.${kind}` : ''}`, {},
      picture && el('div.medal', {}, picture), el('h2', {}, title), text && el('p', {}, text), more, row.length ? el('div.gains', {}, row) : null,
      el('div.choices', {}, buttons.map((one) =>
        button(`button${one.gold ? '.gold' : ''}`, { label: one.text ? undefined : LABELS.ok, 'data-first': one.gold, on: { click: () => this.#close(one.value) } },
          one.icon && icon(one.icon, one.tone ?? ''), one.text ?? null))));
    const shown = this.#show(node, { label: title, closes, over });
    if (this.quick && buttons.length < 2) {
      const own = this.open;
      setTimeout(() => this.open === own && own.close(true), seconds * 1000);
    }
    return shown;
  }
  /** An icon as the picture of a card. */
  symbol(name) {
    return el('span.symbol', {}, icon(name));
  }

  /** Somebody new: the number falls off, and there is a name. @param {object} who a friend @param {object[]} family all four @param {number[]} home who is free already */
  friend(who, family, home) {
    const more = el('div.family', {}, family.map((one) => {
      const there = one.n === who.n || home.includes(one.n);
      return el(`span${there ? '' : '.hidden'}${one.n === who.n ? '.new' : ''}`, {}, this.picture(one));
    }));
    const picture = el('div.meet', {}, this.picture(who), el('span.tag', { 'aria-hidden': 'true' }, String(who.number)));
    return this.card({ picture, title: who.name, text: who.about, more, kind: 'friend', seconds: 2.4, buttons: [{ text: CARDS.friend.hello, gold: true, value: true }] });
  }
  /** How it begins. */
  pip() {
    const { name, number, text, go } = CARDS.pip;
    const picture = el('div.meet', {}, this.picture({ kind: 'pig' }), el('span.tag', { 'aria-hidden': 'true' }, String(number)));
    return this.card({ picture, title: name, text, kind: 'friend', buttons: [{ text: go, gold: true, value: true }] });
  }
  /** All four of them. */
  family(friends) {
    return el('div.all', {}, friends.map((one) => this.picture(one)));
  }
  together(family, dice) {
    return this.card({ picture: this.family(family), title: CARDS.together.title, text: family.map(({ name }) => name).join(', '), gains: { dice }, kind: 'together', seconds: 2.4 });
  }

  // ── Who is free ───────────────────────────────────────────────────────

  /** @param {import('../sim/game.js').Game} game @returns {Promise<[number, number] | 'pip' | null>} who runs in front from now on */
  friends(game) {
    const { state } = game, words = SHEETS.friends, { have, size, dice } = game.gift;
    const detail = el('div.detail'), isLead = (one) => (state.runner ? state.runner[0] === one.planet && state.runner[1] === one.n : one.pip);
    const pip = { pip: true, ...HERO }, all = [], waiting = [];
    const portrait = (who) => {
      if (this.portraits.has(who)) return this.picture(who);
      const img = el('img', { alt: '', draggable: 'false' });
      waiting.push([img, who]);
      return img;
    };
    const show = (one, node) => {
      this.tap();
      for (const other of all) other.classList.toggle('chosen', other === node);
      detail.replaceChildren(
        el('div', {}, el('h3', {}, one.name), el('p', {}, one.about || ''), el('small', {}, one.number ? `${CARDS.friend.was} ${one.number}` : '')),
        isLead(one) ? el('span.lead', {}, icon('check'), words.leads)
          : button('button', { on: { click: () => this.#close(one.pip ? 'pip' : [one.planet, one.n]) } }, icon('leap'), words.lead));
      detail.classList.add('there');
    };
    const face = (one, free) => {
      const node = button(`face${free ? '' : '.hidden'}${isLead(one) ? '.leads' : ''}`, { label: free ? one.name : words.hidden, disabled: !free }, portrait(free ? one : { kind: one.kind, young: one.young }), el('span', {}, free ? one.name : String(one.number)));
      if (free) {
        node.addEventListener('click', () => show(one, node));
        all.push(node);
      }
      return node;
    };
    const planets = [];
    for (let planet = state.planet; planet >= Math.max(0, state.planet - 11); planet--) {
      const free = (n) => planet < state.planet || state.home.includes(n);
      const list = Array.from({ length: 12 }, (_, n) => game.friend(planet, n));
      planets.push(el('section', {}, el('h3', {}, look(planet).name, el('small', {}, `${list.filter(({ n }) => free(n)).length} / 12`)), el('div.faces', {}, list.map((one) => face(one, free(one.n))))));
    }
    const node = el('section.sheet.friends', {},
      this.#head(words.title, el('span.count', {}, icon('paw'), el('b', {}, short(state.freed)))),
      el('div.gift', {}, el('span.bar', { style: { '--part': have / size } }, el('b', {}, `${have} / ${size}`)), icon('gift'), el('b', {}, `+${dice}`), icon('die')),
      detail, el('div.scroll', {}, el('section', {}, el('div.faces', {}, face(pip, true))), planets));
    const shown = this.#show(node, { label: words.title });
    this.#take(waiting);
    return shown;
  }

  // ── Today ─────────────────────────────────────────────────────────────

  /** @param {import('../sim/game.js').Game} game @param {(what:'gift' | number, node:HTMLElement) => void} take */
  today(game, take) {
    const words = SHEETS.today, node = el('section.sheet.today'), { day } = game.state;
    const draw = () => {
      const { breakfast } = game, paid = day.tasks.filter((one) => one.paid).length;
      const row = (name, text, part, gains, state, what) => {
        const own = el(`button.task.${state}`, { type: 'button', disabled: state !== 'ready' },
          el('span.sign', {}, icon(state === 'done' ? 'check' : name)),
          el('span.what', {}, el('b', {}, text), part && el('span.bar', { style: { '--part': part[0] / part[1] } }, el('small', {}, `${part[0]} / ${part[1]}`))),
          el('span.gains', {}, gains));
        own.addEventListener('click', () => {
          take(what, own);
          draw();
          node.querySelector('button.ready')?.focus({ preventScroll: true });
        });
        return own;
      };
      const signs = { roll: 'die', plant: 'flower', lap: 'home', free: 'paw', build: 'build', shed: 'shed', surprise: 'butterfly', truck: 'truck', feed: 'apple', parade: 'star' };
      node.replaceChildren(this.#head(words.title),
        row('sun', words.gift, null, [gainOf('dice', breakfast.dice), gainOf('hearts', breakfast.hearts)], day.gift ? 'done' : 'ready', 'gift'),
        ...day.tasks.map(({ id, n, have, paid: done }, i) => row(signs[id], TASKS[id], [have, n], [gainOf('dice', DAY.task)], done ? 'done' : have >= n ? 'ready' : 'waits', i)),
        el(`div.task.all${paid === 3 ? '.done' : ''}`, {}, el('span.sign', {}, icon(paid === 3 ? 'check' : 'gift')), el('span.what', {}, el('b', {}, words.all), el('span.bar', { style: { '--part': paid / 3 } }, el('small', {}, `${paid} / 3`))), el('span.gains', {}, gainOf('dice', DAY.all))));
    };
    draw();
    return this.#show(node, { label: words.title });
  }

  // ── Settings ──────────────────────────────────────────────────────────

  /** @returns {Promise<'dice' | 'finish' | 'again' | null>} */
  settings(settings, change) {
    const words = SHEETS.settings;
    const toggle = (name, sign) => {
      const own = button('row.toggle', { role: 'switch', 'aria-checked': String(Boolean(settings[name])) }, icon(sign), el('span', {}, words[name]), el('i'));
      own.addEventListener('click', () => {
        settings[name] = !settings[name];
        own.setAttribute('aria-checked', String(settings[name]));
        change(name);
        this.tap();
      });
      return own;
    };
    const act = (name, sign) => button('row', { on: { click: () => this.#close(name) } }, icon(sign), el('span', {}, words[name]), icon('next', 'quiet'));
    const node = el('section.sheet.settings', {}, this.#head(words.title),
      toggle('sound', 'sound'), 'vibrate' in navigator ? toggle('buzz', 'buzz') : null, toggle('calm', 'leaf'),
      el('hr'), act('dice', 'die'), act('finish', 'planet'), act('again', 'again'),
      el('hr'), el('a.row', { href: '../index.html' }, icon('home'), el('span', {}, words.back), icon('next', 'quiet')));
    return this.#show(node, { label: words.title });
  }
  sure() {
    const { sure, yes, no } = SHEETS.settings;
    return this.card({ picture: this.symbol('again'), title: sure, buttons: [{ text: yes, value: true }, { text: no, gold: true, value: false }] });
  }

  // ── Building ──────────────────────────────────────────────────────────

  /**
   * The world stays in sight above it.
   * @param {import('../sim/game.js').Game} game
   * @param {{choose:(i:number) => void, build:(i:number) => Promise<boolean>}} on build says whether to go on
   */
  build(game, { choose, build, first = null }) {
    const words = PLACES, node = el('section.panel'), { state } = game;
    const name = (i) => (RULES[i].id === 'lookout' ? LOOKOUT[look(state.planet).lookout] : words[RULES[i].id].name);
    const cheapest = () => {
      const open = RULES.map((_, i) => i).filter((i) => game.cost(i) !== null);
      return open.sort((a, b) => Number(state.broken[b]) - Number(state.broken[a]) || game.cost(a) - game.cost(b))[0] ?? 0;
    };
    let chosen = first ?? cheapest(), busy = false;
    const draw = () => {
      const cost = game.cost(chosen), { id } = RULES[chosen], broken = state.broken[chosen];
      const can = game.canBuild(chosen);
      const go = cost === null ? el('span.ready', {}, icon('check'))
        : button(`button.gold.go${can ? '' : '.short'}`, { 'data-first': true, disabled: busy || !can, 'aria-label': `${broken ? 'Repair' : LABELS.build}: ${short(cost)}` }, icon('build'), icon('heart', 'red'), el('b', {}, short(cost)));
      go.addEventListener('click', async () => {
        if (busy || !game.canBuild(chosen)) return;
        busy = true;
        draw();
        const on = await build(chosen);
        busy = false;
        if (!on) return;
        if (game.cost(chosen) === null) {
          chosen = cheapest();
          choose(chosen);
        }
        draw();
      });
      const places = RULES.map(({ id: own }, i) => {
        const steps = state.places[i], one = button(`place${i === chosen ? '.chosen' : ''}${game.canBuild(i) ? '.can' : ''}${state.broken[i] ? '.broken' : ''}${steps === STEPS.length ? '.full' : ''}`, { label: name(i), 'aria-pressed': String(i === chosen), disabled: busy },
          el('span.sign', {}, icon(own)), el('span.steps', {}, STEPS.map((_, k) => el(`i${k < steps - (state.broken[i] ? 1 : 0) ? '.on' : ''}`))));
        one.addEventListener('click', () => {
          if (busy || i === chosen) return;
          this.tap();
          chosen = i;
          choose(i);
          draw();
          node.querySelectorAll('.place')[i].focus({ preventScroll: true });
        });
        return one;
      });
      node.replaceChildren(el('div.places', {}, places),
        el('div.about', {}, el('div', {}, el('h3', {}, name(chosen)), el('p', {}, words[id].text)), go),
        button('round.small.close', { label: LABELS.close, disabled: busy, on: { click: () => this.#close(null) } }, icon('close')));
    };
    draw();
    choose(chosen);
    return this.#show(node, { label: LABELS.build, scrim: false, closes: false, kind: 'building' });
  }

  // ── The sanctuary ─────────────────────────────────────────────────────

  /**
   * A home, and who lives there. The world stays in sight above it.
   * @param {import('../sim/game.js').Game} game
   * @param {{home:number, family:(home:number) => object, look:(who:object) => void, feed:(who:object) => Promise, go:(home:number) => Promise,
   *   bind:(pick:(who:object) => void) => void, hint:() => string | null}} on
   *   bind gets what you can call when somebody in the world is touched; hint: a text for the first time
   */
  yard(game, { home, family, look: show, feed, go, bind, hint }) {
    const words = SHEETS.yard, node = el('section.panel.yard'), flowers = ({ planet, n }) => game.flowers(planet, n);
    let at = home, busy = false, chosen = null;
    const members = () => family(at).members.map((n) => game.friend(family(at).planet, n)), enough = (who) => Boolean(who) && game.canFeed(who.planet, who.n);
    /** Whoever still wants something, and the least. */
    const next = () => members().filter((who) => flowers(who) < FLOWERS).sort((a, b) => game.treat(a.planet, a.n) - game.treat(b.planet, b.n))[0] ?? null;
    const step = (way) => {
      let to = at;
      do to = (to + way + HOMES) % HOMES; while (!family(to));
      return to;
    };
    const during = async (what) => {
      busy = true;
      draw();
      await what();
      busy = false;
      if (this.open?.node === node) draw();
    };
    const move = (to) => during(async () => {
      this.tap();
      at = to;
      await go(to);
      chosen = next();
    });
    const pick = (who) => {
      if (busy || !members().some(({ n, planet }) => n === who.n && planet === who.planet)) return;
      chosen = members().find(({ n }) => n === who.n);
      show(chosen);
      draw();
    };
    const draw = () => {
      const can = enough(chosen), [first] = game.hungry, elsewhere = !can && game.meal && (first.home !== at || !chosen);
      const gold = (className, label, ...children) => button(`button.gold.go${className}`, { 'data-first': true, disabled: busy || className === '.short', 'aria-label': label }, children);
      let act = el('span.ready', {}, icon('check'));
      if (elsewhere) {
        act = gold('', LABELS.next, icon('apple', 'red'), icon('next'));
        act.addEventListener('click', () => move(first.home));
      } else if (chosen) {
        const cost = game.treat(chosen.planet, chosen.n);
        act = gold(can ? '' : '.short', `${words.give}: ${cost}`, icon('apple', 'red'), el('b', {}, String(cost)));
        act.addEventListener('click', () => during(async () => {
          await feed(chosen);
          // Go on with the same one, unless what is left is only enough for somebody else.
          const same = flowers(chosen) < FLOWERS ? members().find(({ n }) => n === chosen.n) : null, other = next();
          chosen = same && (enough(same) || !enough(other)) ? same : other;
        }));
      }
      const faces = members().map((who) => {
        const one = button(`face${chosen?.n === who.n ? '.chosen' : ''}`, { label: who.name, 'aria-pressed': String(chosen?.n === who.n), disabled: busy }, this.picture(who), el('span', {}, who.name),
          el('span.blooms', {}, Array.from({ length: FLOWERS }, (_, i) => icon('flower', i < flowers(who) ? 'on' : ''))));
        one.addEventListener('click', () => {
          this.tap();
          pick(who);
        });
        return one;
      });
      const way = (name, sign, by) => button('round.small', { label: LABELS[name], disabled: busy || step(by) === at, on: { click: () => move(step(by)) } }, icon(sign));
      node.replaceChildren(el('div.tools', {}, way('previous', 'previous', -1), way('next', 'next', 1), button('round.small', { label: LABELS.close, disabled: busy, on: { click: () => this.#close(null) } }, icon('close'))),
        el('div.faces', {}, faces), el('div.about', {}, el('p', {}, chosen ? hint() ?? (chosen.about || CARDS.friend.once(chosen.number)) : words.full), act));
      if (hint()) act.classList.add('pointed');
      if (!this.root.contains(document.activeElement) || document.activeElement === document.body) node.querySelector('[data-first]')?.focus({ preventScroll: true });
    };
    chosen = next();
    draw();
    bind(pick);
    return this.#show(node, { label: words.title, scrim: false, closes: false, kind: 'building' });
  }
  /** More friends live there now. @returns {Promise<boolean>} whether you want to see them first */
  moved(meal) {
    const { visit, next } = CARDS.moved;
    const node = el('section.moved', {}, button(`button${meal ? '.badged' : ''}`, { on: { click: () => this.#close(true) } }, icon('heart', 'red'), visit),
      button('button.gold.large', { 'data-first': true, on: { click: () => this.#close(false) } }, next, icon('next')));
    return this.#show(node, { label: CARDS.moved.title, kind: 'sky', closes: false });
  }

  // ── A planet is free ──────────────────────────────────────────────────

  /** @param {{freed:number, came:object[], dice:number, ended:boolean}} o */
  free({ freed, came, dice, ended }) {
    const words = ended ? CARDS.ended : CARDS.free;
    const node = el('section.finale', {},
      el('h1', {}, words.title), el('p', {}, words.text),
      came.length ? el('div.came', {}, came.slice(0, 12).map((one, i) => el('span', { style: { '--i': i } }, this.picture(one)))) : null,
      el('div.gains', {}, el('span.gain', {}, icon('paw'), el('b', {}, short(freed))), gainOf('dice', dice)),
      button('button.gold.large', { 'data-first': true, on: { click: () => this.#close(true) } }, words.next, icon('next')));
    return this.#show(node, { label: words.title, kind: 'sky', closes: false });
  }
}

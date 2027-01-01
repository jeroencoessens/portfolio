/** Menus at the top right, what you use while walking at the bottom right. A button is not there until it opens. */
import { h, bounce, enable, setPressed, setText, show } from '../kit/dom.js';
import { tool } from '../kit/parts.js';

const NEAR = 12; // steps
/** Button -> what opens it, see config/levels.js. */
const OPENS = { planet: 'planet', animals: 'photos', travel: 'travel', walk: 'walk' };

function counted(name, label, title, onclick) {
  const el = tool(name, label, { title, onclick });
  const count = h('span.count', { hidden: true });
  el.append(count);
  return { el, label, count };
}

export class Tools {
  constructor(app) {
    this.app = app;
    const open = (name) => () => app.panels.toggle(name);
    this.planet = counted('globe', 'Planet', 'The planet and your impact (M)', () => app.globe.toggle());
    this.travel = counted('travel', 'Travel', 'People and places (V)', open('travel'));
    this.animals = counted('animals', 'Animals', 'Animals you freed and photographed (R)', () =>
      app.panels.toggle('animals', { tab: this.#photosFirst ? 'photos' : 'rescued' }));
    this.menu = counted('menu', 'Menu', 'Pause, shop, help and settings (Esc)', open('menu'));
    this.plane = counted('plane', 'Fly', 'Take off or land (F)', () => app.fly());
    this.walk = counted('walk', 'Auto-walk', 'Walk to the next red tile for insight (Q)', () => app.autoWalk());
    this.today = counted('today', 'Today', 'What today brings (N)', open('today'));
    const { planet, travel, animals, menu, plane, walk, today } = this;
    this.rail = h('nav.tools.rail', { 'aria-label': 'Menus' }, [planet, travel, animals, menu].map((t) => t.el));
    this.dock = h('div.tools.dock', {}, [plane, walk, today].map((t) => t.el));
  }

  attach(game) {
    this.game = game;
  }

  /** There is something new for your photobook. */
  get #photosFirst() {
    const { guide, rolls } = this.game;
    return rolls.bag.length > 0 || guide.active === 'photos';
  }

  /** Draw attention to a button. */
  bounce(name) {
    bounce(this[name].el);
  }

  #count(name, n) {
    const { count, el, label } = this[name];
    const more = n > (Number(count.textContent) || 0);
    setText(count, String(n));
    el.setAttribute('aria-label', n > 0 ? `${label}, ${n} new` : label);
    show(count, n > 0);
    if (more) bounce(count, 1.5);
  }

  refresh() {
    const { dock, game, plane, today, walk, app: { walker } } = this;
    const { days, guide, laws, levels, rolls, talks: { visitor } } = game;
    for (const [name, id] of Object.entries(OPENS)) show(this[name].el, levels.has(id));
    show(plane.el, game.vehicles.has('plane'));
    show(today.el, days.count > 0);
    show(dock, [plane, walk, today].some(({ el }) => !el.hidden));
    for (const name of ['menu', 'today', ...Object.keys(OPENS)]) {
      this[name].el.classList.toggle('calls', guide.goal?.tool === name);
    }
    this.#count('travel', (visitor && !visitor.done ? 1 : 0) + (laws.waiting(walker.tile) ? 1 : 0));
    this.#count('animals', rolls.bag.length);
    this.#count('today', days.waiting);
    this.canWalk = game.resources.PITY >= 1 && !walker.flying &&
      game.nearest(walker.tile, (t) => game.farms.canChange(t), NEAR) !== undefined;
  }

  update() {
    const { walk, plane, app: { walker } } = this;
    setPressed(walk.el, walker.auto);
    enable(walk.el, walker.auto || this.canWalk);
    setPressed(plane.el, walker.flying);
  }
}

/** The buttons that are always there: menus at the top right, what you use while walking at the bottom right. */
import { h, bounce, enable, setText, show } from './dom.js';
import { tool } from './parts.js';

const NEAR = 12; // steps

function counted(name, label, title, onclick) {
  const el = tool(name, label, { title, onclick });
  const count = h('span.count', { hidden: true });
  el.append(count);
  return { el, text: el.children[1], count };
}

export class Tools {
  constructor(app) {
    this.app = app;
    const open = (name) => () => app.panels.toggle(name);
    this.planet = counted('globe', 'Planet', 'The planet and your impact (M)', () => app.globe.toggle());
    this.travel = counted('travel', 'Travel', 'People and places (V)', open('travel'));
    this.animals = counted('animals', 'Animals', 'Animals you freed and photographed (R)', open('animals'));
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

  /** Draw attention to a button. */
  bounce(name) {
    bounce(this[name].el);
  }

  #count(name, n) {
    const { count } = this[name];
    const more = n > (Number(count.textContent) || 0);
    setText(count, String(n));
    show(count, n > 0);
    if (more) bounce(count, 1.5);
  }

  refresh() {
    const { game, app: { settings, walker } } = this;
    const learning = !game.tutorial.done;
    const { visitor } = game.talks;
    show(this.travel.el, !learning);
    show(this.walk.el, !learning);
    show(this.plane.el, game.vehicles.has('plane'));
    show(this.today.el, game.days.count > 0);
    this.#count('planet', !learning && game.laws.waiting(walker.tile) ? 1 : 0);
    this.#count('travel', visitor && !visitor.done ? 1 : 0);
    this.#count('menu', settings.unread.length);
    this.#count('today', game.days.waiting);
    this.canWalk = game.resources.PITY >= 1 && !walker.flying &&
      game.nearest(walker.tile, (t) => game.canChange(t), NEAR) !== undefined;
  }

  update() {
    const { walk, plane, app: { walker } } = this;
    setText(walk.text, walker.auto ? 'Stop' : 'Auto-walk');
    walk.el.classList.toggle('on', walker.auto);
    enable(walk.el, walker.auto || this.canWalk);
    setText(plane.text, walker.flying ? 'Land' : 'Fly');
    plane.el.classList.toggle('on', walker.flying);
  }
}

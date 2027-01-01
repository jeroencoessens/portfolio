/** The screen while you play. Every part has its own file, here they get their place. */
import { h, animate } from '../kit/dom.js';
import { Actions } from './actions.js';
import { caption, photo } from '../film/pieces.js';
import { Level } from './level.js';
import { Notes } from './notes.js';
import { Quest } from './quest.js';
import { Questions } from './questions.js';
import { Resources } from './resources.js';
import { Tools } from './tools.js';

const FLASH = [{ opacity: 0 }, { opacity: 0.95, offset: 0.25 }, { opacity: 0 }];
const SHOWN = 1700; // milliseconds that you see your photo
const REFRESH = 0.25; // seconds, for what does not need to be right in every frame

export class Hud {
  constructor(app) {
    this.level = new Level(app);
    this.resources = new Resources(app);
    this.quest = new Quest(app);
    this.notes = new Notes(app);
    this.tools = new Tools(app);
    this.questions = new Questions(app);
    this.actions = new Actions(app);
    this.parts = [this.level, this.resources, this.quest, this.notes, this.tools, this.questions, this.actions];
    this.top = h(
      'div.top',
      {},
      this.level.el,
      this.resources.el,
      this.quest.missions,
      h('div.middle', {}, this.quest.goal, this.notes.el),
    );
    const left = h('div.left', {}, this.questions.el, this.actions.other);
    this.bottom = h('div.bottom', {}, left, this.actions.el, this.tools.dock);
    this.flash = h('div.flash');
    this.el = h('div.hud', {}, this.top, this.tools.rail, this.bottom, this.flash);
  }

  attach(game) {
    this.wait = 0;
    for (const part of this.parts) part.attach(game);
    game.on('photo', (e) => e.flash && this.#shoot(e));
  }

  /** A flash, and a new photo goes to the button where your photobook is. */
  #shoot({ isNew, moment, region, species: { id, name } }) {
    animate(this.flash, FLASH, 450);
    if (!isNew) return;
    const print = h('figure.print.snap', { role: 'status' }, photo({ region, id, moment }), caption(name, moment));
    const middle = (el) => {
      const { bottom, left, right, top } = el.getBoundingClientRect();
      return [(left + right) / 2, (top + bottom) / 2];
    };
    this.el.append(print);
    const [x, y] = middle(print), [toX, toY] = middle(this.tools.animals.el), here = { translate: '-50% -50%' };
    animate(print, [
      { ...here, opacity: 0, rotate: '5deg', scale: 1.3 },
      { ...here, opacity: 1, rotate: '-3deg', scale: 1, offset: 0.12 },
      { ...here, opacity: 1, rotate: '-3deg', scale: 1, offset: 0.7, easing: 'ease-in' },
      { opacity: 0.6, rotate: '9deg', scale: 0.12, translate: `calc(${toX - x}px - 50%) calc(${toY - y}px - 50%)` },
    ], SHOWN, () => {
      print.remove();
      this.tools.bounce('animals');
    });
  }

  update(dt) {
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = REFRESH;
      for (const part of this.parts) part.refresh?.();
    }
    for (const part of this.parts) part.update?.(dt);
  }
}

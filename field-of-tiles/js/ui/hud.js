/** The screen while you play. Every part has its own file, here they get their place. */
import { h, animate } from './dom.js';
import { Actions } from './actions.js';
import { Level } from './level.js';
import { Notes } from './notes.js';
import { Quest } from './quest.js';
import { Questions } from './questions.js';
import { Resources } from './resources.js';
import { Tools } from './tools.js';

const FLASH = [{ opacity: 0 }, { opacity: 0.95, offset: 0.25 }, { opacity: 0 }];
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
      this.quest.mission,
      h('div.middle', {}, this.quest.goal, this.notes.el),
    );
    this.bottom = h('div.bottom', {}, this.questions.el, this.actions.el, this.tools.dock);
    this.flash = h('div.flash');
    this.el = h('div.hud', {}, this.top, this.tools.rail, this.bottom, this.flash);
  }

  attach(game) {
    this.wait = 0;
    for (const part of this.parts) part.attach(game);
    game.on('photo', ({ flash }) => flash && animate(this.flash, FLASH, 450));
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

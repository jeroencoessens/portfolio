/** What to do next: the steps of the tutorial, later the missions of your Partners. */
import { h, button, rich, setText, show } from './dom.js';
import { icon } from './icons.js';
import { marks, setMarks } from './parts.js';

export class Quest {
  constructor(app) {
    this.goalText = h('p', { role: 'status' });
    this.steps = marks();
    this.goal = h(
      'div.bar.goal',
      {},
      this.goalText,
      button('Skip', { tone: 'quiet', title: 'Skip the tutorial', onclick: () => app.game.tutorial.skip() }),
      this.steps,
    );
    this.text = h('span');
    this.count = h('span.soft');
    this.line = h('i.line');
    this.mission = h('div.bar.mission', { title: 'Mission' }, icon('partner'), this.text, this.count, this.line);
  }

  attach(game) {
    this.game = game;
    this.shown = '';
  }

  update() {
    this.#showGoal(this.game.tutorial.goal());
    this.#showMission(this.game.missions.active);
  }

  #showGoal(goal) {
    show(this.goal, Boolean(goal));
    if (!goal || this.shown === goal.text) return;
    this.shown = goal.text;
    this.goalText.replaceChildren(...rich(goal.text));
    setMarks(this.steps, goal.total, goal.step);
  }

  #showMission(mission) {
    show(this.mission, Boolean(mission));
    if (!mission) return;
    const { kind, progress, target, doneIn } = mission;
    const done = doneIn !== undefined;
    this.mission.classList.toggle('done', done);
    setText(this.text, done ? 'Mission done' : kind === 'BUILD' ? `Build ${target} times` : `Free ${target} tiles`);
    setText(this.count, done ? `+${this.game.missions.reward(mission)} votes` : `${progress} / ${target}`);
    this.line.style.transform = `scaleX(${progress / target})`;
  }
}

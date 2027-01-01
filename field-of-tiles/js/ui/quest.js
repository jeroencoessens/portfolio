/** What to do next: the steps of the tutorial and of the lessons after it, and the missions of your Partners. */
import { h, button, setText, show } from './dom.js';
import { icon } from './icons.js';
import { amounts, marks, rich, setMarks } from './parts.js';
import { GOALS, goalText } from '../config/daily.js';

const WORDS = 6; // seconds that a mission says in words what to do
const KINDS = { LIBERATE: 'FREE', BUILD: 'BUILD' }; // a mission is like a goal of the day

export class Quest {
  constructor(app) {
    this.goalText = h('p', { role: 'status' });
    this.steps = marks();
    this.goal = h(
      'div.bar.goal',
      {},
      this.goalText,
      button('Skip', { tone: 'quiet', onclick() {
        const { guide, tutorial } = app.game;
        if (tutorial.done) guide.skip();
        else tutorial.skip();
      } }),
      this.steps,
    );
    this.sign = h('span.sign');
    this.words = h('span.words');
    this.count = h('span');
    this.prize = h('span.prize');
    this.line = h('i.line');
    this.mission = h(
      'button.bar.mission',
      { type: 'button', onclick: () => { this.wordsFor = this.wordsFor > 0 ? 0 : WORDS; } },
      this.sign, this.words, this.count, this.prize, this.line,
    );
  }

  attach(game) {
    this.game = game;
    this.shown = '';
    this.active = null;
    this.wordsFor = 0; // seconds
  }

  update(dt) {
    this.#showGoal(this.game.tutorial.goal() ?? this.game.guide.goal);
    this.wordsFor -= dt;
    this.#showMission(this.game.missions.active);
  }

  #showGoal(goal) {
    show(this.goal, Boolean(goal));
    if (!goal || this.shown === goal.text) return;
    this.shown = goal.text;
    this.goalText.replaceChildren(...rich(goal.text));
    show(this.steps, goal.total > 1);
    setMarks(this.steps, goal.total, goal.step);
  }

  #showMission(mission) {
    show(this.mission, Boolean(mission));
    if (!mission) return;
    const { kind, progress, target, doneIn } = mission, done = doneIn !== undefined;
    if (mission !== this.active) this.#start(mission);
    this.mission.classList.toggle('brief', this.wordsFor <= 0);
    if (done !== this.mission.classList.contains('done')) {
      this.mission.classList.toggle('done', done);
      this.sign.replaceChildren(icon(done ? 'check' : GOALS[KINDS[kind]].icon));
      this.#showPrize(mission, done);
    }
    show(this.count, !done);
    setText(this.count, `${progress} / ${target}`);
    this.line.style.transform = `scaleX(${progress / target})`;
  }

  #start(mission) {
    this.active = mission;
    this.wordsFor = WORDS;
    const kind = KINDS[mission.kind], text = goalText({ kind, target: mission.target });
    this.sign.replaceChildren(icon(GOALS[kind].icon));
    this.mission.classList.remove('done');
    this.mission.title = `Mission: ${text}`;
    setText(this.words, text);
    this.#showPrize(mission);
  }
  /** What it brings: the rarest while you are at it, everything at the end. */
  #showPrize(mission, all = false) {
    const { levels, missions } = this.game;
    const prizes = Object.entries(missions.reward(mission)).filter(([type, n]) => n > 0 && levels.has(type));
    this.prize.replaceChildren(...amounts(Object.fromEntries(all ? prizes : prizes.slice(0, 1)), { sign: true }));
  }
}

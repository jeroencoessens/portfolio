/** What to do next: the steps of the tutorial and of the lessons after it, and the missions of your Partners. */
import { h, button, put, setText, show } from '../kit/dom.js';
import { icon } from '../kit/icons.js';
import { marks, rich, setAmounts, setMarks } from '../kit/parts.js';
import { GOALS, goalText } from '../../config/daily.js';

const WORDS = 6; // seconds that a mission says in words what to do
const KINDS = { LIBERATE: 'FREE', BUILD: 'BUILD' }; // a mission is like a goal of the day

/** One mission: what to do, how far you are, and what it brings. */
class Mission {
  constructor(mission, game, onclick) {
    Object.assign(this, { mission, game });
    const kind = KINDS[mission.kind], text = goalText({ kind, target: mission.target });
    this.count = h('span');
    this.prize = h('span.prize');
    this.line = h('i.line');
    this.el = h(
      'button.bar.mission',
      { title: `Mission: ${text}`, onclick },
      h('span.sign', {}, icon(GOALS[kind].icon), icon('check')),
      h('span.words', {}, text),
      this.count,
      this.prize,
      this.line,
    );
  }

  update() {
    const { game: { levels, missions }, mission } = this, { doneIn, progress, target } = mission;
    this.el.classList.toggle('done', doneIn !== undefined);
    setText(this.count, `${progress} / ${target}`);
    this.line.style.transform = `scaleX(${progress / target})`;
    setAmounts(this.prize, levels.known(missions.reward(mission)), { sign: true });
  }
}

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
    this.missions = h('div.missions', { hidden: true });
    this.total = h('span.count');
  }

  attach(game) {
    this.game = game;
    this.shown = '';
    this.list = []; // the missions, the one you see first
    this.wordsFor = 0; // seconds
    this.open = false; // you see all of them
  }

  update(dt) {
    this.#showGoal(this.game.tutorial.goal() ?? this.game.guide.goal);
    this.wordsFor -= dt;
    this.#showMissions();
  }

  #showGoal(goal) {
    show(this.goal, Boolean(goal));
    if (!goal || this.shown === goal.text) return;
    this.shown = goal.text;
    put(this.goalText, rich(goal.text));
    show(this.steps, goal.total > 1);
    setMarks(this.steps, goal.total, goal.step);
  }

  // ── Missions ──────────────────────────────────────────────────────────

  #toggle = () => {
    this.open = !this.open;
    this.wordsFor = this.open ? WORDS : 0;
  };

  #showMissions() {
    const { active, all } = this.game.missions;
    show(this.missions, Boolean(active));
    if (!active) return;
    if (all.length !== this.list.length || all.some((m, i) => m !== this.list[i].mission)) this.#line(all);
    for (const mission of this.list) mission.update();
    this.open &&= this.wordsFor > 0;
    this.missions.classList.toggle('brief', this.wordsFor <= 0);
    this.missions.classList.toggle('open', this.open);
  }
  #line(all) {
    const known = new Map(this.list.map((one) => [one.mission, one])), first = this.list[0];
    this.list = all.map((m) => known.get(m) ?? new Mission(m, this.game, this.#toggle));
    if (this.list[0] !== first) this.wordsFor = Math.max(this.wordsFor, WORDS);
    setText(this.total, String(all.length));
    this.missions.classList.toggle('many', all.length > 1);
    put(this.missions, this.list.map(({ el }) => el), all.length > 1 && this.total);
  }
}

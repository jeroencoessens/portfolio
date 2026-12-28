/**
 * What makes today different from yesterday: what came in while you were away,
 * three small goals, a question, your friends from the farms, and a plant-based
 * meal in real life. You never lose anything by skipping a day.
 */
import { FRIENDS, GOALS, QUESTIONS } from '../config/daily.js';

const BREAK = 300; // seconds. A shorter break does not count as being away
/** The first goal is always there, these two take turns. */
const TURNS = [['BUILD', 'PHOTO'], ['GROW', 'BUILD'], ['PHOTO', 'GROW']];

export class Days {
  constructor(game) {
    this.game = game;
    this.count = 0; // on how many days you came by. It never goes back
    this.day = ''; // the last of them
    this.seen = 0; // when the game last ran, in milliseconds
    this.away = null; // { seconds, gain } from the last time you came back
    this.goals = []; // { kind, progress, target }
    this.question = null; // { id, choice }, choice is null until you answer
    this.asked = []; // answered before, the oldest first
    this.friends = []; // ids, in the order in which they arrived
    this.trust = {}; // id -> how many days you visited, up to the end of the story
    this.visited = new Set(); // friends you saw today
    this.meals = 0;
    this.ate = false; // today
    this.timer = 0;
    game.on('freed', () => this.#step('FREE'));
    game.on('built', () => this.#step('BUILD'));
    game.on('levelup', ({ quiet }) => quiet || this.#step('GROW'));
    game.on('photo', () => this.#step('PHOTO'));
  }

  update(dt) {
    const { game } = this;
    this.timer -= dt;
    if (this.timer > 0 || !game.clock) return;
    this.timer = 1;
    const now = game.clock.now();
    const seconds = this.seen ? (now - this.seen) / 1000 : 0;
    this.seen = now;
    if (!game.tutorial.done) return;
    const { today } = game;
    const isNew = today !== this.day;
    const wasAway = seconds > BREAK;
    if (wasAway) this.away = { seconds, gain: this.#earnAway(seconds) };
    if (isNew) this.#begin(today);
    if (wasAway) game.wild.update(Infinity); // first see who moved in, then say hello
    if (isNew || wasAway) game.emit('today', { isNew, seconds: wasAway ? seconds : 0, gain: wasAway ? this.away.gain : {} });
  }

  /** For how many hours at most your land earns while the game is closed. */
  get hours() {
    return this.game.econ.away.hours + this.game.lessons.value('southasia');
  }

  /** Buildings earn a part of their income while the game is closed. */
  #earnAway(seconds) {
    const { game } = this;
    const { away, income } = game.econ;
    const payouts = (Math.min(seconds, this.hours * 3600) * away.share) / Math.max(1, income.interval);
    const gain = {};
    for (const [type, n] of Object.entries(game.payout())) {
      const amount = Math.floor(n * payouts);
      if (amount > 0) gain[type] = amount;
    }
    for (const [type, amount] of Object.entries(gain)) game.give(type, amount, -1, 'away');
    return gain;
  }

  #begin(day) {
    const { daily } = this.game.econ;
    this.day = day;
    this.count++;
    this.visited.clear();
    this.ate = false;
    this.goals = ['FREE', ...TURNS[(this.count - 1) % TURNS.length]].map((kind) => ({ kind, progress: 0, target: daily[GOALS[kind].number] }));
    if (!this.question || this.question.choice !== null) this.question = { id: this.#nextQuestion(), choice: null };
    while (this.friends.length < this.#friendsBy(this.count)) this.#arrive();
  }

  // ── Goals ─────────────────────────────────────────────────────────────

  #step(kind) {
    const goal = this.goals.find((g) => g.kind === kind && g.progress < g.target);
    if (!goal || ++goal.progress < goal.target) return;
    const { game } = this;
    const { goalPity, goalSteps } = game.econ.daily;
    game.give('SIGNUPS', game.worth(goalSteps), -1, 'goal');
    game.give('PITY', goalPity, -1, 'goal');
    game.emit('goal', { goal });
  }

  // ── Question of the day ───────────────────────────────────────────────

  #nextQuestion() {
    return (QUESTIONS.find((q) => !this.asked.includes(q.id)) ?? QUESTIONS.find((q) => q.id === this.asked[0]) ?? QUESTIONS[0]).id;
  }

  /** You learn the answer either way, so every guess earns the same. */
  answer(choice) {
    if (!this.question || this.question.choice !== null) return;
    this.question.choice = choice;
    this.asked = [...this.asked.filter((id) => id !== this.question.id), this.question.id];
    this.game.give('PITY', this.game.econ.daily.questionPity, -1, 'answer');
  }

  // ── Friends ───────────────────────────────────────────────────────────

  #friendsBy(day) {
    const { secondFriendDay, thirdFriendDay } = this.game.econ.daily;
    return Math.min(FRIENDS.length, 1 + (day >= secondFriendDay ? 1 : 0) + (day >= thirdFriendDay ? 1 : 0));
  }
  /** The next friend is of the kind you freed most, so it comes from a farm you remember. */
  #arrive() {
    const { rescued } = this.game;
    const [next] = FRIENDS.filter((f) => !this.friends.includes(f.id)).sort((a, b) => rescued[b.animal] - rescued[a.animal]);
    this.friends.push(next.id);
    this.trust[next.id] = 0;
  }
  /** Days until someone new arrives, or 0 when everyone is here. */
  get nextFriend() {
    if (this.friends.length >= FRIENDS.length) return 0;
    let days = 1;
    while (days < 100 && this.#friendsBy(this.count + days) <= this.friends.length) days++;
    return days;
  }
  canVisit(id) {
    return this.friends.includes(id) && !this.visited.has(id);
  }
  visit(id) {
    if (!this.canVisit(id)) return false;
    this.visited.add(id);
    this.trust[id] = Math.min(FRIENDS.find((f) => f.id === id).story.length, this.trust[id] + 1);
    this.game.give('PITY', this.game.econ.daily.visitPity, -1, 'visit');
    return true;
  }

  // ── Real life ─────────────────────────────────────────────────────────

  /** A plant-based meal. Nobody checks this. */
  eat() {
    if (this.ate) return;
    this.ate = true;
    this.meals++;
    this.game.give('CREDITS', this.game.econ.daily.mealCredits, -1, 'meal');
  }

  /** How much waits for you: animals, friends and the question. */
  get waiting() {
    const guests = [...this.game.wild.places.values()].filter((p) => p.guest).length;
    return guests + this.friends.filter((id) => this.canVisit(id)).length + (this.question?.choice === null ? 1 : 0);
  }

  toSave() {
    const { count, day, seen, away, goals, question, asked, friends, trust, visited, meals, ate } = this;
    return { count, day, seen, away, goals, question, asked, friends, trust, visited: [...visited], meals, ate };
  }

  load(data) {
    if (!Number.isInteger(data?.count)) return;
    const list = (v) => (Array.isArray(v) ? v : []);
    const known = (id) => FRIENDS.some((f) => f.id === id);
    this.count = data.count;
    this.day = String(data.day ?? '');
    this.seen = Number(data.seen) || 0;
    this.away = data.away?.gain && data.away.seconds > 0 ? data.away : null;
    this.goals = list(data.goals).filter((g) => g?.kind in GOALS && g.progress >= 0 && g.target > 0);
    this.asked = list(data.asked);
    this.question = QUESTIONS.some((q) => q.id === data.question?.id) ? data.question : null;
    this.friends = list(data.friends).filter(known);
    this.trust = Object.fromEntries(this.friends.map((id) => [id, Number(data.trust?.[id]) || 0]));
    this.visited = new Set(list(data.visited).filter(known));
    this.meals = Number(data.meals) || 0;
    this.ate = Boolean(data.ate);
  }
}

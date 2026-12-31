/** What today brings: what came in while you were away, goals, a question, friends, and a meal. */
import { FRIENDS, GOALS, QUESTIONS } from '../config/daily.js';
import { list } from './save.js';

const BREAK = 300; // seconds, a shorter break does not count as being away
const DAILY = 'FREE'; // the first goal, two others take turns
const TURNS = [['BUILD', 'PHOTO'], ['GROW', 'BUILD'], ['PHOTO', 'GROW']];

export class Days {
  constructor(game) {
    this.game = game;
    this.count = 0; // days you came by
    this.day = ''; // the last of them
    this.seen = 0; // when the game last ran, in milliseconds
    this.away = null; // { seconds, gain }
    this.goals = []; // { kind, progress, target }
    this.tally = {}; // what you did today: kind of goal, or ANIMALS -> how many
    this.question = null; // { id, choice }, choice is null until you answer
    this.asked = []; // oldest first
    this.guessed = new Set(); // ids of WHAT_IFS
    this.friends = []; // ids, in order of arrival
    this.trust = {}; // id -> days visited, up to the end of the story
    this.visited = new Set(); // ids, today
    this.meals = 0;
    this.ate = false; // today
    this.acted = new Set(); // ids of ACTIONS, today
    this.timer = 0;
    game.on('freed', ({ amount }) => {
      this.#count('ANIMALS', amount);
      this.#step('FREE');
    });
    game.on('built', () => this.#step('BUILD'));
    game.on('levelup', ({ quiet }) => quiet || this.#step('GROW'));
    game.on('photo', () => this.#step('PHOTO'));
    game.levels.onOpen('questions', () => this.#ask());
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
    const isNew = game.levels.has('today') && today !== this.day;
    const wasAway = seconds > BREAK;
    if (wasAway) this.away = { seconds, gain: this.#earnAway(seconds) };
    if (isNew) this.#begin(today);
    if (wasAway) game.wild.grow();
    if (isNew || wasAway) {
      game.emit('today', { isNew, seconds: wasAway ? seconds : 0, gain: wasAway ? this.away.gain : {} });
    }
  }

  /** Hours that count at most while the game is closed. */
  get hours() {
    return this.game.econ.away.hours + this.game.lessons.value('southasia');
  }

  /** What the buildings earned while the game was closed. */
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
    const { econ: { daily }, levels, requests } = this.game;
    this.day = day;
    this.count++;
    this.tally = {};
    this.visited.clear();
    this.ate = false;
    this.acted.clear();
    requests.ask();
    const turns = TURNS.filter((kinds) => levels.has('photos') || !kinds.includes('PHOTO'));
    const kinds = [DAILY, ...turns[(this.count - 1) % turns.length]];
    this.goals = kinds.map((kind) => ({ kind, progress: 0, target: daily[GOALS[kind].number] }));
    this.#ask();
    while (this.friends.length < this.#friendsBy(this.count)) this.#arrive();
  }

  // ── Goals ─────────────────────────────────────────────────────────────

  #count(kind, n = 1) {
    this.tally[kind] = (this.tally[kind] ?? 0) + n;
  }
  #step(kind) {
    this.#count(kind);
    const goal = this.goals.find((g) => g.kind === kind && g.progress < g.target);
    if (!goal || ++goal.progress < goal.target) return;
    const { game } = this;
    const { goalCredits, goalPity, goalSteps } = game.econ.daily;
    game.give('SIGNUPS', game.worth(goalSteps), -1, 'goal');
    game.give('PITY', goalPity, -1, 'goal');
    game.emit('goal', { goal });
    if (this.goals.some((g) => g.progress < g.target)) return;
    game.give('CREDITS', goalCredits, -1, 'goal');
    game.emit('daydone');
  }

  // ── Question of the day ───────────────────────────────────────────────

  /** A new one, unless the last one still waits for an answer. */
  #ask() {
    if (!this.game.levels.has('questions') || this.question?.choice === null) return;
    const fresh = QUESTIONS.find((q) => !this.asked.includes(q.id));
    const oldest = QUESTIONS.find((q) => q.id === this.asked[0]);
    this.question = { id: (fresh ?? oldest ?? QUESTIONS[0]).id, choice: null };
  }

  /** Every answer earns the same. */
  answer(choice) {
    if (!this.question || this.question.choice !== null) return;
    this.question.choice = choice;
    this.asked = [...this.asked.filter((id) => id !== this.question.id), this.question.id];
    this.game.give('PITY', this.game.econ.daily.questionPity, -1, 'answer');
    this.game.emit('answered', { right: choice === QUESTIONS.find((q) => q.id === this.question.id).answer });
    this.game.emit('learned');
  }

  /** You guessed a "What if", see config/whatif.js. @returns {boolean} true the first time */
  guess(id) {
    if (this.guessed.has(id)) return false;
    this.guessed.add(id);
    this.game.give('PITY', this.game.econ.daily.questionPity, -1, 'answer');
    this.game.emit('learned');
    return true;
  }

  // ── Friends ───────────────────────────────────────────────────────────

  #friendsBy(day) {
    const { secondFriendDay, thirdFriendDay } = this.game.econ.daily;
    return Math.min(FRIENDS.length, 1 + [secondFriendDay, thirdFriendDay].filter((d) => day >= d).length);
  }
  /** The next friend is of the kind you freed most. */
  #arrive() {
    const { rescued } = this.game;
    const strangers = FRIENDS.filter((f) => !this.friends.includes(f.id));
    const next = strangers.reduce((a, b) => (rescued[b.animal] > rescued[a.animal] ? b : a));
    this.friends.push(next.id);
    this.trust[next.id] = 0;
  }
  /** Days until someone new arrives, 0 when everyone is here. */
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
    this.game.emit('learned');
    return true;
  }

  // ── Real life ─────────────────────────────────────────────────────────

  /** A plant-based meal in real life. */
  eat() {
    if (this.ate || !this.game.levels.has('real')) return;
    this.ate = true;
    this.meals++;
    this.game.give('CREDITS', this.game.econ.daily.mealCredits, -1, 'meal');
    this.game.emit('acted');
  }

  /** Can this action still count today? */
  canAct(id) {
    const { econ: { liberation }, levels } = this.game;
    return levels.has('real') && (liberation.activismPerTile ? this.game.readyNear().length > 0 : !this.acted.has(id));
  }
  /** Something else you did, see ACTIONS. It also frees the purple tiles here. */
  act(id) {
    const { game } = this;
    const { activismPerTile, activismSteps, activismVotes, activismCredits } = game.econ.liberation;
    if (!this.canAct(id)) return false;
    game.emit('acted');
    if (activismPerTile) return game.liberate(game.readyNear(), 'action') > 0;
    this.acted.add(id);
    game.give('VOTES', Math.max(activismVotes, game.worth(activismSteps)), -1, 'action');
    game.give('CREDITS', activismCredits, -1, 'action');
    game.liberate(game.readyNear(), 'gift');
    return true;
  }

  /** How many things wait for you: animals, friends and the question. */
  get waiting() {
    const visits = this.friends.filter((id) => this.canVisit(id)).length;
    return this.game.wild.guests.length + visits + (this.question?.choice === null ? 1 : 0);
  }

  toSave() {
    const { count, day, seen, away, goals, tally, question, asked, friends, trust, meals, ate } = this;
    return {
      count, day, seen, away, goals, tally, question, asked, friends, trust, meals, ate,
      visited: [...this.visited], acted: [...this.acted], guessed: [...this.guessed],
    };
  }

  load(data) {
    this.guessed = new Set(list(data?.guessed));
    if (!Number.isInteger(data?.count)) return;
    const known = (id) => FRIENDS.some((f) => f.id === id);
    this.count = data.count;
    this.day = String(data.day ?? '');
    this.seen = Number(data.seen) || 0;
    this.away = data.away?.gain && data.away.seconds > 0 ? data.away : null;
    this.goals = list(data.goals).filter((g) => g?.kind in GOALS && g.progress >= 0 && g.target > 0);
    this.tally = Object.fromEntries(Object.entries(data.tally ?? {}).filter(([, n]) => n > 0));
    this.asked = list(data.asked);
    this.question = QUESTIONS.some((q) => q.id === data.question?.id) ? data.question : null;
    this.friends = list(data.friends).filter(known);
    this.trust = Object.fromEntries(this.friends.map((id) => [id, Number(data.trust?.[id]) || 0]));
    this.visited = new Set(list(data.visited).filter(known));
    this.meals = Number(data.meals) || 0;
    this.ate = Boolean(data.ate);
    this.acted = new Set(list(data.acted));
  }
}

/** What your Partners ask for. What you do counts for all of them. */
export class Missions {
  constructor(game) {
    this.game = game;
    this.active = null; // { kind, target, progress, votes, partner, doneIn? }
    this.queue = [];
    this.wait = 0; // seconds until the next one may start
  }

  /** The one you see comes first. */
  get all() {
    return [this.active, ...this.queue].filter(Boolean);
  }
  /** Those that go on with what you do now. */
  get counting() {
    return this.all.filter((m) => m.progress < m.target && (m === this.active || this.game.econ.missions.together));
  }

  /** @param {'BUILD'|'LIBERATE'} kind */
  add(kind, target, votes, partner = -1) {
    if (!this.all.length) this.wait = Math.max(this.wait, this.game.econ.missions.startDelay);
    this.queue.push({ kind, target, progress: 0, votes, partner });
    this.#next();
  }

  progress(kind) {
    for (const m of this.counting) if (m.kind === kind) m.progress++;
    this.#finish();
  }

  /** What is done goes first. Its Partner knows at once, the reward comes a moment later. */
  #finish() {
    const { active, game, queue } = this, done = this.all.find((m) => m.progress >= m.target);
    if (!done || !active || active.doneIn !== undefined) return;
    if (done !== active) this.queue = [active, ...queue.filter((m) => m !== done)];
    this.active = done;
    done.doneIn = game.econ.missions.rewardDelay;
    game.partners.promote(done.partner);
  }

  /** What finishing it brings. */
  reward({ votes }) {
    const { econ: { missions: { credits, pityBonus, steps } }, lessons } = this.game;
    const most = Math.max(votes, this.game.income.worth(steps, 'VOTES'));
    return { CREDITS: credits, VOTES: Math.round(most * (1 + lessons.value('europe'))), PITY: pityBonus };
  }

  update(dt) {
    const m = this.active;
    if (m?.doneIn !== undefined) {
      m.doneIn -= dt;
      if (m.doneIn > 0) return;
      const { rewardDelay, nextDelay } = this.game.econ.missions;
      this.active = null;
      this.wait = Math.max(0, nextDelay - rewardDelay);
      for (const [type, amount] of Object.entries(this.reward(m))) this.game.give(type, amount, -1, 'mission');
      this.game.emit('mission', { change: 'rewarded' });
    } else {
      this.wait = Math.max(0, this.wait - dt);
      this.#next();
    }
  }

  #next() {
    if (this.active || this.wait > 0 || !this.queue.length) return;
    this.active = this.queue.shift();
    this.game.emit('mission', { change: 'start' });
    this.#finish();
  }

  toSave() {
    return { active: this.active, queue: this.queue };
  }

  load(data) {
    this.active = data?.active ?? null;
    this.queue = data?.queue ?? [];
  }
}

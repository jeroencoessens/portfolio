/** One mission at a time, the rest waits in line. Timings and rewards come from the economy file. */
export class Missions {
  constructor(game) {
    this.game = game;
    this.active = null; // { kind, target, progress, votes, partner, doneIn? }
    this.queue = [];
    this.wait = 0; // seconds until the next one may start
  }

  /** @param {'BUILD'|'LIBERATE'} kind */
  add(kind, target, votes, partner = -1) {
    if (!this.active && !this.queue.length) this.wait = Math.max(this.wait, this.game.econ.missions.startDelay);
    this.queue.push({ kind, target, progress: 0, votes, partner });
    this.#next();
  }

  progress(kind, amount = 1) {
    const m = this.active;
    if (!m || m.kind !== kind || m.doneIn !== undefined) return;
    m.progress = Math.min(m.target, m.progress + amount);
    this.game.emit('mission', { mission: m, change: 'progress' });
    if (m.progress >= m.target) {
      m.doneIn = this.game.econ.missions.rewardDelay;
      this.game.emit('mission', { mission: m, change: 'complete' });
      if (m.partner >= 0) this.game.promote(m.partner);
    }
  }

  /** The votes you get for this one. */
  reward({ votes }) {
    return Math.round(votes * (1 + this.game.lessons.value('europe')));
  }

  update(dt) {
    const m = this.active;
    if (m?.doneIn !== undefined) {
      m.doneIn -= dt;
      if (m.doneIn > 0) return;
      const { rewardDelay, nextDelay, pityBonus } = this.game.econ.missions;
      this.active = null;
      this.wait = Math.max(0, nextDelay - rewardDelay);
      this.game.give('VOTES', this.reward(m), -1, 'mission');
      this.game.give('PITY', pityBonus, -1, 'mission');
      this.game.emit('mission', { mission: m, change: 'rewarded' });
    } else {
      this.wait = Math.max(0, this.wait - dt);
      this.#next();
    }
  }

  #next() {
    if (this.active || this.wait > 0 || !this.queue.length) return;
    this.active = this.queue.shift();
    this.game.emit('mission', { mission: this.active, change: 'start' });
  }

  toSave() {
    return { active: this.active, queue: this.queue };
  }

  load(data) {
    this.active = data?.active ?? null;
    this.queue = data?.queue ?? [];
  }
}

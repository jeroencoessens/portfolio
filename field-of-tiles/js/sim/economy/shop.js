/** Trades. Some you can make once a day. */
const amounts = (list, change) => Object.fromEntries(Object.entries(list).map(([type, n]) => [type, change(type, n)]));

export class Shop {
  constructor(game) {
    this.game = game;
    this.traded = {}; // trade -> the last day, for those you can make once a day
  }

  /** How much more than at the start you can trade at once. */
  get bonus() {
    const { econ, partners } = this.game, { SIGNUPS, VOTES } = partners.power(partners.top);
    return 1 + econ.rewards.perPower * (SIGNUPS + VOTES);
  }
  /** What a trade costs and brings right now. Everything but credits grows. */
  offer(id) {
    const { econ, income } = this.game, { give, get, steps = 0 } = econ.trades[id];
    const now = (type, n) =>
      (type === 'CREDITS' ? n : Math.max(Math.round(n * this.bonus), income.worth(steps, type)));
    return { give: amounts(give, now), get: amounts(get, now) };
  }

  /** Only once a day, and you had it. */
  isTaken(id) {
    return this.game.econ.trades[id].daily && this.traded[id] === this.game.today;
  }
  canTrade(id) {
    const { econ, levels, resources } = this.game;
    if (!econ.trades[id].on || !levels.has('shop') || this.isTaken(id)) return false;
    return Object.entries(this.offer(id).give).every(([type, n]) => resources[type] >= n);
  }

  trade(id) {
    if (!this.canTrade(id)) return false;
    const { give, get } = this.offer(id);
    if (this.game.econ.trades[id].daily) this.traded[id] = this.game.today;
    for (const [type, n] of Object.entries(give)) this.game.give(type, -n, -1, 'trade');
    for (const [type, n] of Object.entries(get)) this.game.give(type, n, -1, 'trade');
    return true;
  }
}

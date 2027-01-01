/** What your buildings earn. It is paid out together, every few seconds. */
export class Income {
  constructor(game) {
    this.game = game;
    this.timer = 0;
  }

  update(dt) {
    this.timer += dt;
    if (this.timer < this.game.econ.income.interval) return;
    this.timer = 0;
    const payout = Object.entries(this.payout());
    for (const [type, amount] of payout) this.game.give(type, amount, -1, 'income');
    if (payout.length) this.game.emit('income');
  }

  /** Resource -> amount per payout. */
  payout() {
    const { econ: { income: { interval, perPartner, perPartnerInsight } }, partners } = this.game;
    const extra = (type) => (type === 'PITY' ? perPartnerInsight : perPartner) * partners.size;
    const rates = Object.entries(this.rates());
    return Object.fromEntries(rates.map(([type, rate]) => [type, Math.floor(rate * interval + 1e-9) + extra(type)]));
  }
  /** Resource -> amount per second. */
  rates() {
    const rates = {};
    for (const [type, perSecond] of Object.entries(this.byType())) {
      const { resource } = this.game.econ.income[type];
      rates[resource] = (rates[resource] ?? 0) + perSecond;
    }
    return rates;
  }
  /** Kind of building -> what all of them earn per second. */
  byType() {
    const types = {};
    for (const [tile, type] of this.game.buildings) {
      if (this.game.econ.income[type]) (types[type] ??= []).push(this.of(type, tile).perSecond);
    }
    return Object.fromEntries(Object.entries(types).map(([type, all]) => {
      const best = all.sort((a, b) => b - a).slice(0, this.care(type));
      return [type, best.reduce((sum, perSecond) => sum + perSecond, 0)];
    }));
  }
  /** What a building of this type earns on this tile. @returns {{resource:string, perSecond:number}} */
  of(type, tile, level = this.game.workshop.level(type)) {
    const { econ, laws, lessons, workshop } = this.game;
    const { resource, perSecond } = econ.income[type] ?? { perSecond: 0 };
    return { resource, perSecond: perSecond * lessons.income(type) * laws.income(type, tile) * workshop.factor(level) };
  }
  /** How many of these your Partners look after. The others are only nice to look at. */
  care(type) {
    return this.game.partners.size * (this.game.econ.income[type]?.care ?? 0) || Infinity;
  }

  /** A reward of this many steps on a farm at your strongest Partner, or what you earn meanwhile if that is more. */
  worth(steps, type = 'SIGNUPS') {
    const { econ: { rewards }, farms, partners } = this.game;
    const meanwhile = rewards.seconds * (this.rates()[type] ?? 0);
    return Math.round(steps * Math.max(farms.perStep(partners.top), meanwhile));
  }
}

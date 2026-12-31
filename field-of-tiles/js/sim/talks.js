/**
 * Talking with farmers. Some have a story and a fixed place, others come up to you now and then.
 *
 * A talk never fails: an answer that does not help shows what matters, and you try again.
 * Everything that was said is kept.
 */
import { FARMERS, LOCALS, WARDROBE, WORRIES } from '../config/farmers.js';
import { KIND } from './worldgen.js';
import { STATE } from './states.js';
import { hash01 } from './rng.js';
import { list } from './save.js';

const SEARCH = 20; // steps around their place on the map in which a farm is found
const FROM_START = 3; // steps from the start
const DETOUR = 6; // steps they may live further away because of that
const NEAR = 2, FAR = 6; // steps from you at which someone comes up to you
const GONE = 14; // steps after which they go back to work
const KEEP = 40; // how many finished talks are kept
const PLURAL = { chicken: 'chickens', pig: 'pigs', cow: 'cows' };
const SAVED = ['tile', 'name', 'look', 'animal', 'worry', 'said', 'done']; // of a visitor

/** Mix the answers, in the same way for the same tile. In the lists the one that helps comes first. */
const mixed = (answers, tile, fill = String) => answers
  .map(([say, reply], i) => ({ say: fill(say), reply: fill(reply), helps: i === 0, at: hash01(tile, 21 + i) }))
  .sort((a, b) => a.at - b.at);

export class Talks {
  constructor(game) {
    this.game = game;
    const taken = new Set();
    /** Everyone with a story. `said` holds the chosen answers in order. */
    this.farmers = FARMERS.map((f) => {
      const tile = this.#home(f, taken);
      taken.add(tile);
      return { ...f, tile, answers: mixed(f.answers, tile), said: [], done: false };
    });
    this.animals = new Map(this.farmers.map((f) => [f.tile, f.animal]));
    this.visitor = null; // someone at a farm near you
    this.past = []; // finished talks, newest first
    this.freed = 0; // farms freed since the last visitor
    this.count = 0; // talks so far
    this.heard = []; // worries you heard, oldest first
    this.timer = 0;
    game.on('freed', () => { this.freed++; });
    game.levels.onOpen('people', () => { this.freed = 0; });
  }

  /** A farm close to their place on the map, in the right region. */
  #home({ lat, lon, region }, taken) {
    const { sphere, world, wildlife, tutorial } = this.game;
    const at = sphere.tileAtLatLon(lat, lon);
    const farms = [at, ...sphere.within(at, SEARCH)].filter((t) => world.kind[t] === KIND.FARM && !taken.has(t));
    const quiet = farms.filter((t) => sphere.steps(t, tutorial.home) > FROM_START);
    const inside = (t) => wildlife.regionOf(t).region.id === region;
    const away = quiet.find(inside), close = farms.find(inside);
    if (away !== undefined && sphere.steps(at, away) <= sphere.steps(at, close) + DETOUR) return away;
    return close ?? quiet[0] ?? farms[0] ?? at;
  }

  // ── Who is where ──────────────────────────────────────────────────────

  /** Everyone you can see. */
  get people() {
    if (!this.game.levels.has('people')) return [];
    return this.visitor ? [...this.farmers, this.visitor] : this.farmers;
  }
  who(id) {
    return [this.visitor, ...this.farmers, ...this.past].find((p) => p?.id === id);
  }
  /** Everyone you talked with. */
  get known() {
    return [...this.farmers.filter((f) => f.done), ...(this.visitor?.done ? [this.visitor] : []), ...this.past];
  }
  at(tile) {
    return this.people.find((p) => p.tile === tile);
  }
  /** Is there something new to hear? */
  waits(who) {
    return !who.done || this.game.requests.asks(who.id) !== undefined;
  }
  /** Whoever you can talk with from here. Someone new goes first. */
  near(tile) {
    const close = [tile, ...this.game.sphere.neighboursOf(tile)].map((t) => this.at(t)).filter(Boolean);
    return close.find((p) => this.waits(p)) ?? close[0];
  }
  /** Whoever has something new to say, at most this many steps from you. The closest first. */
  closest(steps) {
    const { here, sphere } = this.game, away = (p) => sphere.steps(here, p.tile);
    return this.people.filter((p) => this.waits(p) && away(p) <= steps).sort((a, b) => away(a) - away(b))[0];
  }
  /** Whoever lives closest to the start, if possible in the same region. */
  get neighbour() {
    const { sphere, wildlife, tutorial: { home } } = this.game;
    const region = wildlife.regionOf(home).region.id;
    const far = (f) => sphere.angleBetween(home, f.tile) + (f.region === region ? 0 : Math.PI);
    return this.farmers.reduce((a, b) => (far(b) < far(a) ? b : a));
  }
  /** Who to visit next: your neighbour, and then in the order of the list. */
  next() {
    return [this.neighbour, ...this.farmers].find((f) => !f.done);
  }
  get met() {
    return this.farmers.filter((f) => f.done).length;
  }

  // ── The talk itself ───────────────────────────────────────────────────

  /**
   * Give one of the answers.
   * @returns {{reply:string, helps:boolean, pity?:number, tiles?:number, partner?:boolean, lesson?:string|null}|null}
   */
  say(who, i) {
    const answer = who.answers[i];
    if (!answer || who.done || who.said.includes(i)) return null;
    who.said.push(i);
    if (!answer.helps) return answer;
    return { ...answer, ...this.#agree(who) };
  }

  #agree(who) {
    const { game } = this;
    const { talks } = game.econ;
    who.done = true;
    this.count++;
    const pity = who.said.length === 1 ? talks.pity : talks.pityLater;
    game.give('PITY', pity, who.tile, 'talk');
    const result = {
      pity,
      lesson: game.lessons.learn(who.region),
      ...(who.worry ? this.#listen(who) : this.#join(who)),
    };
    game.emit('talked', { who, ...result });
    return result;
  }

  /** Someone with a story frees the farm and becomes a Partner on the spot. */
  #join({ tile }) {
    const { game } = this;
    if (game.state[tile] === STATE.FARMED || game.state[tile] === STATE.READY) {
      game.hits.delete(tile);
      game.state[tile] = STATE.READY;
      game.liberate([tile], 'gift');
    }
    if (!game.isOpen(tile)) return { tiles: this.#convince(tile), partner: false }; // something else was built here
    game.foundPartner(tile, 'SIGNUPS', false);
    game.emit('built', { tile, type: 'PARTNER' });
    game.missions.progress('BUILD');
    return { tiles: 1, partner: true };
  }

  /** The others talk with their neighbours. */
  #listen({ tile, worry }) {
    this.heard = [...this.heard.filter((id) => id !== worry), worry];
    this.freed = 0;
    return { tiles: this.#convince(tile), partner: false };
  }
  #convince(tile) {
    const { game } = this;
    return game.convince([tile, ...game.sphere.within(tile, game.econ.talks.around)]);
  }

  // ── Someone comes up to you ───────────────────────────────────────────

  /** As soon as there is a farm close by. */
  invite() {
    this.freed = this.game.econ.talks.every;
  }

  update(dt, flying = false) {
    this.timer -= dt;
    if (this.timer > 0 || !this.game.clock) return;
    this.timer = 1;
    const { game, visitor } = this;
    const { sphere, here } = game;
    const next = this.freed >= Math.max(1, game.econ.talks.every - game.lessons.value('seasia'));
    if (visitor && ((visitor.done && next) || sphere.steps(here, visitor.tile) > GONE)) {
      if (visitor.done) this.past = [visitor, ...this.past].slice(0, KEEP);
      this.visitor = null;
      game.emit('gone', { who: visitor });
    }
    if (this.visitor || !next || flying || !game.levels.has('people')) return;
    const close = new Set(sphere.within(here, NEAR - 1));
    const free = (t) => !close.has(t) && game.canChange(t) && !game.isHub(t) && !this.animals.has(t);
    const tile = sphere.within(here, FAR).find(free);
    if (tile === undefined) return;
    this.visitor = this.#someone(tile);
    game.emit('visitor', { who: this.visitor });
  }

  #someone(tile) {
    const { game } = this;
    const pick = (list) => list[Math.floor(game.random() * list.length)];
    const animal = game.farmAnimal(tile);
    const { region } = game.wildlife.regionOf(tile);
    const locals = LOCALS[region.id] ?? LOCALS.europe;
    const kind = pick(['women', 'men']);
    const worry = this.#worry(animal, pick).id;
    const look = {
      skin: pick(locals.skin),
      hair: pick(locals.hair),
      style: pick(WARDROBE[kind]),
      top: pick(WARDROBE.tops),
      legs: pick(WARDROBE.legs),
      boots: pick(WARDROBE.boots),
    };
    if (game.random() < 0.4) look.over = pick(WARDROBE.overalls);
    if (game.random() < 0.5) look.hat = pick(WARDROBE.hats);
    if (kind === 'men' && game.random() < 0.4) look.beard = true;
    if (game.random() < 0.2) look.glasses = true;
    return this.#person({ tile, name: pick(locals[kind]), look, animal, worry });
  }

  /** Everything about a visitor follows from their farm and their worry. */
  #person({ tile, name, look, animal, worry }) {
    const { open, answers } = WORRIES.find((w) => w.id === worry);
    const fill = (text) => text.replaceAll('{animals}', PLURAL[animal]);
    return {
      id: `visitor-${tile}`,
      name,
      place: this.game.atlas.where(tile),
      tile, animal, look, worry,
      open: fill(open),
      answers: mixed(answers, tile, fill),
      said: [],
      done: false,
    };
  }

  /** A new one if possible, otherwise the one you heard longest ago. */
  #worry(animal, pick) {
    const fitting = WORRIES.filter((w) => !w.animals || w.animals.includes(animal));
    const fresh = fitting.filter((w) => !this.heard.includes(w.id));
    if (fresh.length) return pick(fresh);
    return fitting.sort((a, b) => this.heard.indexOf(a.id) - this.heard.indexOf(b.id))[0];
  }

  // ── Saving ────────────────────────────────────────────────────────────

  toSave() {
    const { farmers, visitor, past, freed, count, heard } = this;
    const short = (who) => Object.fromEntries(SAVED.map((key) => [key, who[key]]));
    return {
      met: farmers.filter((f) => f.done).map((f) => f.id),
      said: Object.fromEntries(farmers.filter((f) => f.said.length).map((f) => [f.id, f.said])),
      visitor: visitor && short(visitor),
      past: past.map(short),
      freed, count, heard,
    };
  }

  load(data) {
    const met = list(data?.met);
    for (const f of this.farmers) {
      f.done = met.includes(f.id);
      f.said = this.#said(f, data?.said?.[f.id]);
      if (f.done) this.game.lessons.learn(f.region);
    }
    this.visitor = this.#recall(data?.visitor);
    this.past = list(data?.past).map((p) => this.#recall(p)).filter((p) => p?.done).slice(0, KEEP);
    this.freed = Math.max(0, Number(data?.freed) || 0);
    this.count = Math.max(0, Number(data?.count) || 0);
    this.heard = list(data?.heard).filter((id) => WORRIES.some((w) => w.id === id));
  }

  /** The answers that still exist. A finished talk ends with the one that helped. */
  #said({ answers, done }, said) {
    const others = [...new Set(list(said))].filter((i) => Number.isInteger(i) && answers[i] && !answers[i].helps);
    return done ? [...others, answers.findIndex((a) => a.helps)] : others;
  }

  /** A visitor from a save, or null when it is damaged. */
  #recall(saved) {
    const { tile, name, look, animal, worry, said, done } = saved ?? {};
    const real = Number.isInteger(tile) && tile >= 0 && tile < this.game.sphere.count && this.game.isLand(tile);
    if (!real || typeof name !== 'string' || !look?.skin || !PLURAL[animal] || !WORRIES.some((w) => w.id === worry)) {
      return null;
    }
    const who = Object.assign(this.#person({ tile, name, look, animal, worry }), { done: done === true });
    who.said = this.#said(who, said);
    return who;
  }
}

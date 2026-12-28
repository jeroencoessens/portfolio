/**
 * Talking with farmers. Sixteen of them have a story and always live at the same
 * place. Others come up to you now and then, at a farm nearby.
 *
 * The first talk in a region teaches you something, see lessons.js.
 *
 * Every talk ends well. An answer that does not help only shows what matters to
 * them, and then you try again. Talking is never needed: standing on a red tile
 * works everywhere, as before.
 */
import { FARMERS, LOCALS, WARDROBE, WORRIES } from '../config/farmers.js';
import { KIND } from './worldgen.js';
import { STATE } from './states.js';
import { hash01 } from './rng.js';

const SEARCH = 20; // steps around their place on the map in which a farm is found
const FROM_START = 3; // steps. Closer to the start is the land of the tutorial
const DETOUR = 6; // steps they live further away for that. On an island with a few farms they stay where they belong
const NEAR = 2, FAR = 6; // steps from you at which someone comes up to you
const GONE = 14, DONE = 6; // steps after which they go back to work: before and after the talk
const PLURAL = { chicken: 'chickens', pig: 'pigs', cow: 'cows' };

/** In the lists the answer that helps comes first. Mix them, in the same way for the same tile. */
const mixed = (answers, tile, fill = (text) => text) => answers
  .map(([say, reply], i) => ({ say: fill(say), reply: fill(reply), helps: i === 0, at: hash01(tile, 21 + i) }))
  .sort((a, b) => a.at - b.at);

export class Talks {
  constructor(game) {
    this.game = game;
    const taken = new Set();
    /** The sixteen. `said` holds your answers in this talk, `done` stays. */
    this.farmers = FARMERS.map((f) => {
      const tile = this.#home(f, taken);
      taken.add(tile);
      return { ...f, tile, answers: mixed(f.answers, tile), said: [], done: false };
    });
    /** They keep the animals of their story. */
    this.animals = new Map(this.farmers.map((f) => [f.tile, f.animal]));
    this.visitor = null; // someone at a farm near you. Not saved, the next one comes soon enough
    this.freed = 0; // farms since the last visitor
    this.count = 0; // talks so far
    this.heard = []; // worries you know already, the oldest first
    this.timer = 0;
    game.on('freed', () => { this.freed++; });
  }

  /** A farm close to their place on the map, in the right region. */
  #home({ lat, lon, region }, taken) {
    const { sphere, world, wildlife, tutorial } = this.game;
    const at = sphere.tileAtLatLon(lat, lon);
    const steps = (a, b) => sphere.angleBetween(a, b) / sphere.spacing;
    const farms = [at, ...sphere.within(at, SEARCH)].filter((t) => world.kind[t] === KIND.FARM && !taken.has(t));
    const quiet = farms.filter((t) => steps(t, tutorial.home) > FROM_START);
    const [away, close] = [quiet, farms].map((list) => list.find((t) => wildlife.regionOf(t).region.id === region));
    if (away !== undefined && steps(at, away) <= steps(at, close) + DETOUR) return away;
    return close ?? quiet[0] ?? farms[0] ?? at;
  }

  // ── Who is where ──────────────────────────────────────────────────────

  /** Everyone you can see. During the tutorial nobody interrupts. */
  get people() {
    if (!this.game.tutorial.done) return [];
    return this.visitor ? [...this.farmers, this.visitor] : this.farmers;
  }
  who(id) {
    return this.visitor?.id === id ? this.visitor : this.farmers.find((f) => f.id === id);
  }
  /** Whoever wants to talk on this tile. */
  at(tile) {
    return this.people.find((p) => p.tile === tile && !p.done);
  }
  /** Whoever wants to talk here or right next to you. */
  near(tile) {
    return this.at(tile) ?? this.game.sphere.neighboursOf(tile).map((t) => this.at(t)).find(Boolean);
  }
  /** Whoever lives closest to where you started. If possible that is somebody from the same region. */
  get neighbour() {
    const { sphere, wildlife, tutorial: { home } } = this.game;
    const region = wildlife.regionOf(home).region.id;
    const far = (f) => sphere.angleBetween(home, f.tile) + (f.region === region ? 0 : Math.PI);
    return this.farmers.reduce((a, b) => (far(b) < far(a) ? b : a));
  }
  /** The one to visit next: first your neighbour, and then they know each other, in the order of the list. */
  next(after) {
    const start = this.farmers.indexOf(after ?? this.neighbour) + (after ? 1 : 0);
    return [...this.farmers.slice(start), ...this.farmers.slice(0, start)].find((f) => !f.done);
  }
  get met() {
    return this.farmers.filter((f) => f.done).length;
  }

  // ── The talk itself ───────────────────────────────────────────────────

  /**
   * Give one of the answers.
   * @returns {{reply:string, helps:boolean, pity?:number, tiles?:number, partner?:boolean, lesson?:string|null}|null} what that did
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
    const result = { pity, lesson: game.lessons.learn(who.region), ...(who.worry ? this.#listen(who) : this.#join(who)) };
    game.emit('talked', { who, ...result });
    return result;
  }

  /** Someone with a story frees the farm and becomes a Partner on the spot, also far outside your reach. */
  #join({ tile }) {
    const { game } = this;
    if (game.state[tile] === STATE.FARMED || game.state[tile] === STATE.READY) {
      game.hits.delete(tile);
      game.state[tile] = STATE.READY;
      game.liberate([tile], 'talk');
    }
    if (!game.isOpen(tile)) return { tiles: this.#convince(tile), partner: false }; // you have built here already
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

  update(dt, flying = false) {
    this.timer -= dt;
    if (this.timer > 0 || !this.game.clock) return; // the forecast plays without
    this.timer = 1;
    const { game, visitor } = this;
    const { sphere, here } = game;
    const next = this.freed >= Math.max(1, game.econ.talks.every - game.lessons.value('seasia'));
    if (visitor && ((visitor.done && next) || sphere.angleBetween(here, visitor.tile) > sphere.spacing * (visitor.done ? DONE : GONE))) {
      this.visitor = null;
      game.emit('gone', { who: visitor });
    }
    if (this.visitor || !next || flying || !game.tutorial.done) return;
    const close = new Set(sphere.within(here, NEAR - 1));
    const tile = sphere.within(here, FAR).find((t) => !close.has(t) && game.canChange(t) && !game.isHub(t) && !this.animals.has(t));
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
    const { id: worry, open, answers } = this.#worry(animal, pick);
    const fill = (text) => text.replaceAll('{animals}', PLURAL[animal]);
    const look = { skin: pick(locals.skin), hair: pick(locals.hair), style: pick(WARDROBE[kind]), top: pick(WARDROBE.tops), legs: pick(WARDROBE.legs), boots: pick(WARDROBE.boots) };
    if (game.random() < 0.4) look.over = pick(WARDROBE.overalls);
    if (game.random() < 0.5) look.hat = pick(WARDROBE.hats);
    if (kind === 'men' && game.random() < 0.4) look.beard = true;
    if (game.random() < 0.2) look.glasses = true;
    return { id: `visitor-${tile}`, name: pick(locals[kind]), place: 'A farm nearby', tile, animal, look, worry, open: fill(open), answers: mixed(answers, tile, fill), said: [], done: false };
  }

  /** A new one when possible, otherwise the one you heard longest ago. */
  #worry(animal, pick) {
    const fitting = WORRIES.filter((w) => !w.animals || w.animals.includes(animal));
    const fresh = fitting.filter((w) => !this.heard.includes(w.id));
    if (fresh.length) return pick(fresh);
    return fitting.sort((a, b) => this.heard.indexOf(a.id) - this.heard.indexOf(b.id))[0];
  }

  // ── Saving ────────────────────────────────────────────────────────────

  toSave() {
    const { freed, count, heard } = this;
    return { met: this.farmers.filter((f) => f.done).map((f) => f.id), freed, count, heard };
  }

  load(data) {
    const list = (v) => (Array.isArray(v) ? v : []);
    const met = list(data?.met);
    for (const f of this.farmers) {
      f.done = met.includes(f.id);
      if (f.done) this.game.lessons.learn(f.region);
    }
    this.freed = Math.max(0, Number(data?.freed) || 0);
    this.count = Math.max(0, Number(data?.count) || 0);
    this.heard = list(data?.heard).filter((id) => WORRIES.some((w) => w.id === id));
  }
}

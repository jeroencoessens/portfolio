/** Messages about what just happened, who wants to talk with you, and when a new level comes. */
import { placeOf, pouch } from '../film/pieces.js';
import { asker } from '../menus/cards.js';
import { amounts, rich } from '../kit/parts.js';
import { BUILDINGS } from '../../config/buildings.js';
import { VEHICLES } from '../../config/guardians.js';
import { goalText } from '../../config/daily.js';

const LONG = 30 * 60; // seconds away after which you first see what happened
const CLOSE = 18; // steps. From here the arrow shows the way to somebody
const ENJOY = 2.5; // seconds until a small menu opens by itself
const SECOND = 2.3; // seconds from the end of the tutorial to the second level
const SETTLE = 1.2; // seconds for what you just did, before any other level

export class News {
  constructor(app) {
    this.app = app;
  }

  attach(game) {
    this.game = game;
    /** Seconds until somebody wants to talk, 0 = nobody. */
    this.inviteIn = this.#greets && !game.talks.count ? 4 : 0;
    this.due = 0; // seconds that a new level waits
    /** Small menus that open by themselves, one after the other: [name, options]. */
    this.next = [];
    this.wait = 0; // seconds until the first one
    const say = (text, options) => this.app.hud.notes.say(rich(text), options);

    game.on('tutorial', ({ text, done, skipped }) => {
      if (text) say(text, { seconds: 6, now: true });
      if (done && this.#greets) this.inviteIn = skipped ? 7 : 3;
      if (!skipped) return;
      say('The rules are under :help:Help', { seconds: 6 });
      this.app.hud.tools.bounce('menu');
    });
    game.on('species', ({ species }) => say(`<b>${species.name}</b>`, { icon: 'eye', minor: true }));
    game.on('roll', ({ quiet, roll }) => quiet || say(`Who came by in <b>${placeOf(roll)}</b>?`, {
      icon: pouch(roll), seconds: 8, action: { label: 'Look', go: () => this.app.film.tear(roll) },
    }));
    game.on('guardian', ({ guardian, change }) => {
      const { kind, name } = VEHICLES[guardian.vehicle], ready = change === 'ready';
      say(`<b>${ready ? guardian.name : name}</b>`, { icon: ready ? 'gift' : kind, seconds: 8 });
    });
    game.on('grown', ({ type }) => this.app.panels.name !== 'today' &&
      say(`An animal moved into your <b>${BUILDINGS[type].name.toLowerCase()}</b>`, { icon: 'leaf', seconds: 7 }));
    game.on('visitor', ({ who }) => this.#greets && this.#invite(who));
    game.on('gone', ({ who }) => this.app.compass.stop(who.tile));
    game.on('goal', ({ goal }) => say(`<b>${goalText(goal)}</b>`, { minor: true }));
    game.on('daydone', () => this.#later('done'));
    game.on('star', (star) => star.quiet || this.#later('star', star));
    const alone = (test) => [...game.partners.values()].filter(test).length === 1; // so it is news
    game.on('levelup', ({ partner: { reach }, quiet }) => {
      if (quiet || !game.partners.isStage(reach) || !alone((p) => p.reach >= reach)) return;
      const further = game.partners.power(reach).tiles > game.partners.power(reach - 1).tiles;
      const more = further ? ', and farms further away listen too' : '';
      say(`Each step here brings <b>+${game.farms.perStep(reach)}</b>${more}`, { icon: 'partner', seconds: 7 });
    });
    game.on('request', ({ request: { who, thanks } }) => thanks &&
      say(thanks, { icon: asker(game, who).image, seconds: 8 }));
    game.on('promoted', () => alone((p) => p.advisor) &&
      say('Your Partner is now an <b>Advisor</b>', { seconds: 8 }));
    game.on('today', (e) => this.#greet(e));
  }

  #later(name, options) {
    if (!this.next.length) this.wait = ENJOY;
    this.next.push([name, options]);
  }

  /** You know that people talk with you: the first one comes with a lesson. */
  get #greets() {
    const { guide, levels } = this.game;
    return levels.has('people') && !guide.waiting.includes('people');
  }

  /** Somebody wants to talk: show the way when it is close, otherwise you can fly there. */
  #invite(who) {
    const { compass, hud, trip, walker } = this.app;
    if (!who || walker.flying) return;
    const { name, place, tile } = who, close = trip.steps(tile) < CLOSE;
    if (!close && !this.game.levels.has('travel')) return;
    hud.notes.say(rich(close ? `Follow the arrow to <b>${name}</b>` : `<b>${name}</b>, ${place}`), {
      icon: 'talk',
      seconds: close ? 6 : 9,
      action: !close && { label: 'Visit', go: () => trip.goTo(tile) },
    });
    if (close && !walker.auto) compass.lead(tile);
  }

  /** Back after a while, or on a new day: see what happened. A short break only gets a message. */
  #greet({ isNew, seconds, gain }) {
    const { globe, hud, panels, settings } = this.app;
    const { days, levels } = this.game, long = seconds >= LONG || (isNew && days.count > 1);
    if (long && levels.has('today') && settings.greet && !panels.name && !globe.open) {
      hud.notes.clear(); // the menu tells it all
      panels.open('today');
    } else if (Object.keys(gain).length) {
      hud.notes.say(['While you were away ', amounts(gain, { sign: true })], { icon: 'today', seconds: 6 });
    }
  }

  update(dt) {
    const { globe, hud, panels, reveal, trip, view: { rig }, walker } = this.app;
    const { guide, levels, talks, wildlife: { subject } } = this.game;
    if (globe.open || panels.name || trip.open || reveal.wait > 0) return;
    if (this.inviteIn > 0 && (this.inviteIn -= dt) <= 0) this.#invite(talks.next());
    if (rig.showing) return; // what your Partner reached is worth a look
    this.due = levels.due ? this.due + dt : 0;
    if (this.due > (levels.level > 1 ? SETTLE : SECOND)) return this.levelUp();
    if (walker.flying || subject || guide.goal || hud.notes.hint) return; // an animal does not wait
    if (!this.next.length || (this.wait -= dt) > 0) return;
    this.wait = ENJOY;
    panels.open(...this.next.shift());
  }

  /** The next level, if there is enough for it. */
  levelUp() {
    const news = this.game.levels.up();
    if (news) this.app.panels.open('levelup', news);
  }
}

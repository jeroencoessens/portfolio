/** Messages about what just happened, and who wants to talk with you. */
import { asker } from './menus/cards.js';
import { amounts, rich } from './parts.js';
import { BUILDINGS, VEHICLES } from '../config/content.js';
import { goalText } from '../config/daily.js';

const LONG = 30 * 60; // seconds away after which you first see what happened
const CLOSE = 18; // steps. From here the arrow shows the way to somebody
const ENJOY = 2.5; // seconds until a small menu opens by itself

export class News {
  constructor(app) {
    this.app = app;
  }

  attach(game) {
    this.game = game;
    /** Seconds until somebody wants to talk, 0 = nobody. */
    this.inviteIn = game.tutorial.done && !game.talks.count ? 4 : 0;
    /** Small menus that open by themselves, one after the other: [name, options]. */
    this.next = [];
    this.wait = 0; // seconds until the first one
    const say = (text, options) => this.app.hud.notes.say(rich(text), options);

    game.on('tutorial', ({ text, done, skipped }) => {
      if (text) say(text, { seconds: 6, now: true });
      if (done) this.inviteIn = skipped ? 7 : 3;
      if (!skipped) return;
      say('The rules are under <b>Help</b>', { icon: 'help', seconds: 6 });
      this.app.hud.tools.bounce('menu');
    });
    game.on('species', ({ species }) => say(`<b>${species.name}</b>`, { icon: 'eye', minor: true }));
    game.on('photo', ({ species, isNew, flash }) => {
      const { photographed, species: all } = game.wildlife.totals();
      if (flash && isNew) say(`<b>${species.name}</b> ${photographed} / ${all}`, { icon: 'photo' });
    });
    game.on('guardian', ({ guardian, change }) => {
      const { kind, name } = VEHICLES[guardian.vehicle], ready = change === 'ready';
      say(`<b>${ready ? guardian.name : name}</b>`, { icon: ready ? 'gift' : kind, seconds: 8 });
    });
    game.on('grown', ({ type }) => this.app.panels.name !== 'today' &&
      say(`An animal moved into your <b>${BUILDINGS[type].name.toLowerCase()}</b>`, { icon: 'leaf', seconds: 7 }));
    game.on('visitor', ({ who }) => this.#invite(who));
    game.on('gone', ({ who }) => this.app.compass.stop(who.tile));
    game.on('goal', ({ goal }) => say(`<b>${goalText(goal)}</b>`, { minor: true }));
    game.on('daydone', () => this.#later('done'));
    game.on('star', (star) => this.#later('star', star));
    const alone = (test) => [...game.partners.values()].filter(test).length === 1; // so it is news
    game.on('levelup', ({ partner: { reach, tile }, quiet }) => {
      const steps = game.hearing(tile), grew = reach === steps * game.econ.farm.waveEvery;
      if (!quiet && steps && grew && alone((p) => p.reach >= reach)) {
        say(`They hear you <b>${steps > 1 ? `${steps} tiles` : 'a tile'}</b> further`, { icon: 'SIGNUPS', seconds: 7 });
      }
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

  /** Somebody wants to talk: show the way when it is close, otherwise you can fly there. */
  #invite(who) {
    const { compass, hints, hud, trip, walker } = this.app;
    if (!who || walker.flying) return;
    const { name, place, tile } = who, close = trip.steps(tile) < CLOSE;
    hud.notes.say(rich(close ? `Follow the arrow to <b>${name}</b>` : `<b>${name}</b>, ${place}`), {
      icon: 'talk',
      seconds: close ? 6 : 9,
      action: !close && { label: 'Visit', go: () => trip.goTo(tile) },
    });
    if (!close) return;
    hints.skip('talk'); // the arrow is enough
    if (!walker.auto) compass.lead(tile);
  }

  /** Back after a while, or on a new day: see what happened. A short break only gets a message. */
  #greet({ isNew, seconds, gain }) {
    const { globe, hud, panels, settings } = this.app;
    const long = seconds >= LONG || (isNew && this.game.days.count > 1);
    if (long && settings.greet && !panels.name && !globe.open) {
      hud.notes.clear(); // the menu tells it all
      panels.open('today');
    } else if (Object.keys(gain).length) {
      hud.notes.say(['While you were away ', amounts(gain, { sign: true })], { icon: 'today', seconds: 6 });
    }
  }

  update(dt) {
    const { globe, panels, reveal, walker } = this.app;
    if (globe.open || panels.name || reveal.wait > 0) return;
    if (this.inviteIn > 0 && (this.inviteIn -= dt) <= 0) this.#invite(this.game.talks.next());
    const busy = walker.flying || this.game.wildlife.subject; // an animal does not wait
    if (busy || !this.next.length || (this.wait -= dt) > 0) return;
    this.wait = ENJOY;
    panels.open(...this.next.shift());
  }
}

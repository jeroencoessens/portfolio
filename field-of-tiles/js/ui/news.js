/** Messages about what just happened, and who wants to talk with you. */
import { rich } from './dom.js';
import { amounts } from './parts.js';
import { BUILDINGS, VEHICLES } from '../config/content.js';
import { goalText } from '../config/daily.js';

const LONG = 30 * 60; // seconds away after which you first see what happened
const CLOSE = 18; // steps. From here the arrow shows the way to somebody

export class News {
  constructor(app) {
    this.app = app;
  }

  attach(game) {
    this.game = game;
    /** Seconds until somebody wants to talk, 0 = nobody. */
    this.inviteIn = game.tutorial.done && !game.talks.count ? 4 : 0;
    const say = (text, options) => this.app.hud.notes.say(rich(text), options);

    game.on('tutorial', ({ text, done, skipped }) => {
      if (text) say(text, { seconds: 6 });
      if (done) this.inviteIn = skipped ? 7 : 3;
      if (!skipped) return;
      say('The rules are in the menu, under <b>Help</b>', { icon: 'help', seconds: 6 });
      this.app.hud.tools.bounce('menu');
    });
    game.on('species', ({ species }) => say(`Spotted: <b>${species.name}</b>`, { icon: 'animals', seconds: 6 }));
    game.on('photo', ({ species, isNew, flash }) => flash &&
      say(`${isNew ? 'New in your codex' : 'Lovely picture'}: <b>${species.name}</b>`, { icon: 'photo' }));
    game.on('guardian', ({ guardian, change }) => say(
      change === 'ready'
        ? `<b>${guardian.name}</b> has a gift for you`
        : `New vehicle: <b>${VEHICLES[guardian.vehicle].name}</b>`,
      { icon: 'gift', seconds: 8 },
    ));
    game.on('grown', ({ type }) => this.app.panels.name !== 'today' &&
      say(`An animal moved into your <b>${BUILDINGS[type].name.toLowerCase()}</b>`, { icon: 'leaf', seconds: 7 }));
    game.on('visitor', ({ who }) => this.#invite(who));
    game.on('gone', ({ who }) => this.app.compass.stop(who.tile));
    game.on('goal', ({ goal }) => say(`Goal of today: <b>${goalText(goal)}</b>`));
    game.on('promoted', () => say('Your Partner is now an <b>Advisor</b>', { seconds: 8 }));
    game.on('today', (e) => this.#greet(e));
  }

  /** Somebody wants to talk: show the way when it is close, otherwise you can fly there. */
  #invite(who) {
    const { compass, hints, hud, trip, walker } = this.app;
    if (!who || walker.flying) return;
    const { name, place, tile } = who, close = trip.steps(tile) < CLOSE;
    hud.notes.say(rich(close ? `Follow the arrow to <b>${name}</b>` : `<b>${name}</b>, ${place}`), {
      icon: 'talk',
      seconds: 9,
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
    const { globe, panels, reveal } = this.app;
    if (this.inviteIn <= 0 || globe.open || panels.name || reveal.wait > 0) return;
    this.inviteIn -= dt;
    if (this.inviteIn <= 0) this.#invite(this.game.talks.next());
  }
}

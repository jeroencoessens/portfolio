/** One hint, the first time a new situation comes up. The help menu keeps them all. */
import { rich } from './dom.js';
import { HINTS } from '../config/content.js';

const PAUSE = 8; // seconds between two hints
const TODAY = 360; // seconds you played before the hint about the daily things
const TRAVEL = 240; // and about flying, which also comes when you met the first farmer
const CLOSE = 6; // steps
const FAR = 25; // tiles you walked before the hint about auto-walk

export class Hints {
  constructor(app) {
    this.app = app;
  }

  attach(game) {
    this.game = game;
    this.queue = [];
    this.wait = 0;
    this.walked = 0;
    this.still = 0; // seconds without moving
    game.on('blocked', ({ hub }) => this.hint(hub ? 'hub' : 'noReach'));
    game.on('worked', () => game.workingOn().length > 1 && this.hint('between'));
    game.on('mission', ({ change }) => change === 'start' && this.hint('mission'));
    game.on('subject', () => this.hint('subject', true));
    game.on('species', () => this.hint('species'));
    game.on('grown', () => this.hint('grown'));
    game.on('short', () => this.hint('short', true));
  }

  hint(id, urgent = false) {
    const { hud: { notes }, settings } = this.app;
    if (!this.game.tutorial.done || settings.hints.includes(id) || this.queue.includes(id)) return;
    if (!urgent) return this.queue.push(id);
    this.queue.unshift(id);
    this.wait = Math.min(this.wait, 0.5);
    if (!notes.hint) return;
    this.#missed(this.shown);
    notes.drop('hint');
  }
  /** Something else said this already. */
  skip(id) {
    this.queue = this.queue.filter((other) => other !== id);
    if (!this.app.settings.hints.includes(id)) this.app.settings.hints.push(id);
  }

  #show(id) {
    const { app } = this;
    const { title } = HINTS[id];
    this.shown = id;
    this.wait = PAUSE;
    app.settings.hints.push(id);
    app.saveSettings();
    app.hud.notes.tip(title, () => app.panels.open('info', HINTS[id]), () => this.#missed(id));
  }
  /** Nobody opened it, so the help menu shows it first and its button counts it. */
  #missed(id) {
    const { hud, settings } = this.app;
    settings.unread = [...settings.unread.filter((other) => other !== id), id];
    if (!settings.hints.includes('help')) {
      settings.hints.push('help'); // say it once
      hud.notes.say(rich('Your hints are in the menu, under <b>Help</b>'), { icon: 'help' });
    }
    this.app.saveSettings();
  }

  /** Someone waits for a build button on land that is still wild. */
  wildLand(urgent = false) {
    const { game } = this;
    const { tile } = this.app.walker;
    if (game.isOpen(tile) && !game.isSite(tile)) this.hint('wild', urgent);
  }

  update(dt) {
    const { globe, hud, panels } = this.app;
    this.#notice(dt);
    if (hud.notes.hint) return;
    this.wait -= dt;
    if (this.wait <= 0 && this.queue.length && !globe.open && !panels.name) this.#show(this.queue.shift());
  }

  /** Situations that are not events. */
  #notice(dt) {
    const { game, app: { news, trip, walker } } = this;
    this.still = walker.moving || walker.flying ? 0 : this.still + dt;
    if (this.still > 2.5) this.wildLand();
    if (this.still > 1 && game.readyNear().length && !game.canLiberate(game.payable())) this.hint('short', true);
    const here = walker.tile;
    if (!game.tutorial.done || here === this.lastTile) return;
    this.lastTile = here;
    this.walked++;
    const { days, guardians, playTime, talks, wild } = game;
    const near = ({ tile }) => trip.steps(tile) < CLOSE;
    if (walker.onWater && !walker.flying && !game.vehicles.has('boat')) this.hint('water');
    if (guardians.list.some((g) => !g.claimed && near(g))) this.hint('guardian');
    if (news.inviteIn <= 0 && talks.people.some((who) => !who.done && near(who))) this.hint('talk');
    if (game.freed > 2 && !wild.grown && !wild.places.size && game.reach[here] && game.isSite(here)) this.hint('leave');
    if (days.count && playTime > TODAY) this.hint('today');
    if (talks.met || playTime > TRAVEL) this.hint('travel');
    if (this.walked > FAR && game.resources.PITY >= 10 && !walker.auto) this.hint('autoWalk');
    if (game.isOpen(here) && !game.reach[here] && game.buildOptions(here).some((o) => o.affordable)) {
      this.hint('outside');
    }
  }
}

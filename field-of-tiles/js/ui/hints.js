/** One hint, the first time a new situation comes up. The help menu keeps them all. */
import { rich } from './parts.js';
import { HINTS } from '../config/content.js';

const PAUSE = 8; // seconds between two hints
const LATER = 15; // seconds after something new

export class Hints {
  constructor(app) {
    this.app = app;
  }

  attach(game) {
    this.game = game;
    this.queue = [];
    this.wait = 0;
    this.still = 0; // seconds without moving
    game.on('blocked', ({ hub }) => this.hint(hub ? 'hub' : 'noReach'));
    game.on('worked', () => game.workingOn().length > 1 && this.hint('between'));
    game.on('heard', () => this.hint('wave'));
    game.on('short', () => this.hint('short', true));
    for (const type of ['tutorial', 'level', 'lesson']) game.on(type, () => { this.wait = LATER; });
  }

  hint(id, urgent = false) {
    const { app: { hud: { notes }, settings }, game: { levels, tutorial } } = this;
    if (!tutorial.done || !levels.has(HINTS[id].needs)) return;
    if (settings.hints.includes(id) || this.queue.includes(id)) return;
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
  /** Nobody opened it, so the help menu shows it first. */
  #missed(id) {
    const { hud, settings } = this.app;
    settings.unread = [...settings.unread.filter((other) => other !== id), id];
    if (!settings.hints.includes('help')) {
      settings.hints.push('help'); // say it once
      hud.notes.say(rich('Your hints are under :help:Help'), { icon: 'help' });
    }
    this.app.saveSettings();
  }

  update(dt) {
    const { game, app: { globe, hud, panels } } = this;
    this.#notice(dt);
    if (hud.notes.hint || globe.open || panels.name || game.guide.goal) return;
    this.wait -= dt;
    if (this.wait <= 0 && this.queue.length) this.#show(this.queue.shift());
  }

  /** Situations that are not events. */
  #notice(dt) {
    const { game, app: { walker } } = this;
    this.still = walker.moving || walker.flying ? 0 : this.still + dt;
    if (this.still > 1 && game.readyNear().length && !game.canLiberate(game.payable())) this.hint('short', true);
    const here = walker.tile;
    if (!game.tutorial.done || here === this.lastTile) return;
    this.lastTile = here;
    if (walker.onWater && !walker.flying && !game.vehicles.has('boat')) this.hint('water');
    if (game.isOpen(here) && !game.reach[here] && game.buildOptions(here).some((o) => o.affordable)) {
      this.hint('outside');
    }
  }
}

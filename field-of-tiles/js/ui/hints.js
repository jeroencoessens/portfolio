/**
 * Teaching without stopping the game:
 * - what each tutorial step taught, as a short note
 * - one hint the first time a new situation comes up: a title, and a pop-up for who wants to read more. The help menu keeps them.
 * - a button with a question ("Why is so much of this planet red?") the player may open
 * - the reveal at the end of the tutorial
 */
import { h, rich, button } from './dom.js';
import { icon } from './icons.js';
import { BUILDINGS, HINTS, VEHICLES } from '../config/content.js';
import { goalText } from '../config/daily.js';
import { FACTS, SOURCES } from '../config/facts.js';

const PAUSE = 8; // seconds between two hints
const FACT_SECONDS = 30;
const TODAY = 360; // seconds you played before the hint about the daily things
const TRAVEL = 240; // and about flying, which also comes when you met the first farmer
const CLOSE = 6; // steps

export class Hints {
  constructor(app) {
    this.app = app;
    this.queue = [];
    this.offered = new Set();
    this.wait = 0;
    this.factLeft = 0;
    this.factText = h('span');
    this.factButton = h('button', { type: 'button', onclick: () => this.#openFact() }, icon('info'), this.factText);
    this.fact = h('div.fact', { hidden: true }, this.factButton);
    app.hud.side.append(this.fact);
    this.reveal = null;
  }

  attach(game) {
    this.game = game;
    this.queue = [];
    this.wait = 0;
    this.walked = 0;
    this.still = 0; // seconds without moving
    this.next = null;
    this.revealIn = 0;
    this.inviteIn = game.tutorial.done && !game.talks.count ? 4 : 0; // seconds until somebody wants to talk
    this.closeReveal();
    this.fact.hidden = true;
    const on = (type, fn) => game.on(type, (e) => this.game === game && fn(e));

    on('tutorial', ({ text, done, skipped }) => {
      if (text) this.app.hud.note(text, { seconds: 6 });
      if (!done) return;
      if (skipped) {
        this.app.hud.note('The rules are in Help', { icon: 'help', seconds: 6 });
        this.app.hud.pointToHelp();
        this.offer('start', 3);
        this.inviteIn = 7;
      } else {
        this.revealIn = 2.3; // first enjoy the moment
        this.inviteIn = 3;
      }
    });
    on('blocked', ({ hub }) => {
      this.hint(hub ? 'hub' : 'noReach');
      if (hub) this.offer('hub', 4);
    });
    on('worked', () => game.workingOn().length > 1 && this.hint('between'));
    on('ready', () => this.offer('gather', 2));
    on('freed', () => {
      this.offer('freed', 3);
      if (Object.values(game.rescued).reduce((a, b) => a + b, 0) >= 12) this.offer('animals', 5);
    });
    on('built', ({ type }) => this.offer(type, 3));
    on('mission', ({ change }) => change === 'start' && this.hint('mission'));
    on('subject', () => this.hint('subject', true));
    on('species', ({ species }) => {
      this.app.hud.note(rich(`Spotted: <b>${species.name}</b>`), { icon: 'animals', seconds: 6 });
      this.hint('species');
      this.offer('species', 6);
    });
    on('photo', ({ species, isNew, flash, wild }) => {
      if (flash) this.app.hud.note(rich(isNew ? `New in your codex: <b>${species.name}</b>` : `Lovely picture: <b>${species.name}</b>`), { icon: 'photo' });
      if (wild) this.offer('grown', 5);
      else if (isNew) this.offer('photo', 5);
    });
    on('guardian', ({ guardian, change }) => this.app.hud.note(rich(change === 'ready' ? `<b>${guardian.name}</b> has a gift for you` : `New vehicle: <b>${VEHICLES[guardian.vehicle].name}</b>`), { icon: 'gift', seconds: 8 }));
    on('grown', ({ type }) => {
      if (this.app.panels.name === 'today') return; // it shows there
      this.app.hud.note(rich(`An animal moved into your <b>${BUILDINGS[type].name.toLowerCase()}</b>`), { icon: 'leaf', seconds: 7 });
      this.hint('grown');
    });
    on('short', () => this.hint('short', true));
    on('visitor', ({ who }) => this.#invite(who));
    on('gone', ({ who }) => {
      if (this.app.guide === who.tile) this.app.guide = -1;
    });
    on('talked', () => this.offer('talked', 5));
    on('goal', ({ goal }) => this.app.hud.note(rich(`Goal of today: <b>${goalText(goal)}</b>`)));
    on('promoted', () => this.app.hud.note(rich('Your Partner is now an <b>Advisor</b>'), { seconds: 8 }));
  }

  // ── Hints: once each ──────────────────────────────────────────────────

  hint(id, urgent = false) {
    const { settings } = this.app;
    if (!this.game?.tutorial.done || settings.hints.includes(id) || this.queue.includes(id)) return;
    if (urgent) {
      this.queue.unshift(id);
      this.wait = Math.min(this.wait, 0.5);
      if (this.tip?.isConnected) this.#missed(this.tipId);
      this.tip?.remove();
    } else this.queue.push(id);
  }

  /** Nobody opened it, so the help menu shows it first and its button counts it. */
  #missed(id) {
    const { settings, hud } = this.app;
    settings.unread = [...settings.unread.filter((other) => other !== id), id];
    if (!settings.hints.includes('help')) {
      settings.hints.push('help'); // say it once
      hud.note('Find your hints again in Help', { icon: 'help' });
    }
    this.app.saveSettings();
  }

  /** Someone waits for a build button on land that is still wild. */
  wildLand(urgent = false) {
    const { game } = this;
    const { tile } = this.app.walker;
    if (game.isOpen(tile) && !game.isSite(tile)) this.hint('wild', urgent);
  }

  /** Somebody wants to talk: say who, and show the way when it is close. Otherwise you can fly there. */
  #invite(who) {
    const { app, game } = this;
    if (!who || app.walker.flying) return;
    const { sphere } = game;
    const close = sphere.angleBetween(app.walker.tile, who.tile) < sphere.spacing * CLOSE * 3;
    app.hud.note(rich(`<b>${who.name}</b> wants to talk${close ? '. Follow the arrow' : ''}`), { icon: 'talk', seconds: 9, action: !close && { label: 'Visit', go: () => app.goTo(who.tile) } });
    if (!close) return;
    this.queue = this.queue.filter((id) => id !== 'talk'); // that hint would say the same
    if (!app.settings.hints.includes('talk')) app.settings.hints.push('talk');
    if (!app.walker.auto) app.guide = who.tile;
  }

  // ── Facts: only when the player is curious ────────────────────────────

  /** Offer the fact that belongs to a moment, `delay` seconds from now. */
  offer(when, delay = 0) {
    const fact = FACTS.find((f) => f.when === when);
    if (!fact || !this.game?.tutorial.done || this.offered.has(fact.id) || this.app.settings.facts.includes(fact.id)) return;
    this.next = this.next && this.next.delay < delay ? this.next : { fact, delay };
  }

  #openFact() {
    const { app, current } = this;
    this.fact.hidden = true;
    app.settings.facts.push(current.id);
    app.saveSettings();
    app.panels.open('info', { ...current, fact: current.id });
  }

  // ── The reveal ────────────────────────────────────────────────────────

  #showReveal() {
    const { app } = this;
    app.panels.close();
    app.hud.notes.replaceChildren();
    app.globe(true, { quiet: true });
    let block = false;
    const compare = button('Show it as one block', { onclick: (e) => {
      block = !block;
      app.compare(block);
      e.currentTarget.lastChild.textContent = block ? 'Show where it is' : 'Show it as one block';
    } });
    this.reveal = h('div.card.reveal', { role: 'dialog', 'aria-label': 'The whole planet' },
      h('h2', {}, 'This is what is left'),
      h('p', {}, 'Red is land we use for farmed animals: 38 million km², about as large as North and South America together.'),
      h('p.soft.small', {}, 'Source: ', h('a', { href: SOURCES.land.url, target: '_blank', rel: 'noopener' }, 'Our World in Data')),
      h('div.row', {}, button('Keep playing', { tone: 'go', icon: 'play', onclick: () => app.globe(false) }), compare));
    app.root.append(this.reveal);
    app.layout();
    this.reveal.querySelector('.go').focus({ preventScroll: true });
  }

  closeReveal() {
    if (!this.reveal) return;
    this.reveal.remove();
    this.reveal = null;
    this.app.layout();
  }

  // ── Every frame ───────────────────────────────────────────────────────

  update(dt) {
    const { app, game } = this;
    if (!game) return;
    const hinting = this.tip?.isConnected;
    if (!hinting) this.wait -= dt;
    if (this.revealIn > 0 && (this.revealIn = Math.max(0, this.revealIn - dt)) === 0) this.#showReveal();
    this.#notice(dt);
    const quiet = !app.view.rig.globe && !app.panels.name;
    if (this.inviteIn > 0 && quiet && !this.revealIn && (this.inviteIn -= dt) <= 0) this.#invite(game.talks.next());
    if (this.wait <= 0 && this.queue.length && quiet && !hinting) {
      const id = this.tipId = this.queue.shift();
      app.settings.hints.push(id);
      app.saveSettings();
      this.tip = app.hud.tip(HINTS[id].title, () => app.panels.open('info', HINTS[id]), () => this.#missed(id));
      this.wait = PAUSE;
    }
    if (this.next && quiet) {
      this.next.delay -= dt;
      if (this.next.delay <= 0 && this.fact.hidden) {
        this.current = this.next.fact;
        this.next = null;
        this.offered.add(this.current.id);
        this.factText.textContent = this.factButton.title = this.current.title;
        this.fact.hidden = false;
        this.factLeft = FACT_SECONDS;
      }
    }
    if (!this.fact.hidden && (!quiet || (this.factLeft -= dt) <= 0)) this.fact.hidden = true;
  }

  /** Situations that are not events. */
  #notice(dt) {
    const { game } = this;
    const { walker } = this.app;
    this.still = walker.moving || walker.flying ? 0 : this.still + dt;
    if (this.still > 2.5) this.wildLand();
    if (this.still > 1 && game.readyNear().length && !game.canLiberate(game.payable())) this.hint('short', true);
    if (!game.tutorial.done || walker.tile === this.lastTile) return;
    this.lastTile = walker.tile;
    this.walked++;
    if (walker.onWater && !walker.flying && !game.vehicles.has('boat')) this.hint('water');
    const near = (tile) => game.sphere.angleBetween(tile, walker.tile) < game.sphere.spacing * CLOSE;
    if (game.guardians.list.some((g) => !g.claimed && near(g.tile))) this.hint('guardian');
    if (!(this.inviteIn > 0) && game.talks.people.some((who) => !who.done && near(who.tile))) this.hint('talk');
    const { wild, days, playTime } = game;
    if (game.freed > 2 && !wild.grown && !wild.places.size && game.reach[walker.tile] && game.isSite(walker.tile)) this.hint('leave');
    if (days.count && playTime > TODAY) this.hint('today');
    if (game.talks.met || playTime > TRAVEL) this.hint('travel');
    if (this.walked > 25 && game.resources.PITY >= 10 && !walker.auto) this.hint('autoWalk');
    if (game.isOpen(walker.tile) && !game.reach[walker.tile] && game.buildOptions(walker.tile).some((o) => o.affordable)) this.hint('outside');
  }
}

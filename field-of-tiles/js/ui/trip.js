/**
 * Going somewhere. What is close you can walk to, following the arrow. Every flight asks first: a card says
 * where you would go, and it stays until you stand on the ground again. Until you can fly there is always the arrow.
 */
import { h, button } from './dom.js';
import { full, plural } from './format.js';
import { meter, rich, setMeter, sign } from './parts.js';
import { picture } from './pictures.js';
import { REGIONS } from '../config/content.js';

const CLOSE = 12; // steps. Up to here you can also walk
const FAR = 30; // steps. Up to here an arrow can show the way
const THERE = 1.6; // steps, here or right next to it
const FLIGHT = 2.6; // seconds above the globe
const GROUND = 0.05; // the part of the globe view that is left when you arrive

/** 5234 → "5,200 km" */
const distance = (km) => {
  const step = km < 100 ? 10 : 100;
  return `${full(Math.round(km / step) * step)} km`;
};

export class Trip {
  constructor(app) {
    this.app = app;
    this.el = h('div.veil', { hidden: true, onclick: (e) => e.target === this.el && this.cancel() });
    this.close();
  }

  attach(game) {
    this.game = game;
    this.last = -1; // the tile you flew away from
    this.close();
  }

  /** True while the card is there. Nothing else reacts then. */
  get open() {
    return this.tile >= 0;
  }

  steps(tile) {
    const { sphere, walker } = this.app;
    return sphere.steps(walker.tile, tile);
  }
  isClose(tile) {
    return this.steps(tile) <= CLOSE;
  }

  // ── Where to ──────────────────────────────────────────────────────────

  get #canFly() {
    return this.game.levels.has('travel');
  }

  goTo(tile) {
    if (this.steps(tile) > THERE) return this.#canFly ? this.#ask(tile) : this.guideTo(tile);
    this.#prepare();
    const who = this.game.talks.at(tile);
    if (who) this.app.talk(who);
    else this.app.hud.notes.say('You are there already', { now: true });
  }

  /** The arrow leads the way. */
  guideTo(tile) {
    if (this.steps(tile) > FAR && this.#canFly) return this.goTo(tile);
    this.close();
    this.#prepare();
    this.app.compass.lead(tile);
    const { to } = this.about(tile), where = to === 'there' ? '' : ` ${to}`;
    this.app.hud.notes.say(rich(`Follow the <b>arrow</b>${where}`), { icon: 'walk', now: true });
  }

  /** You are about to go: nothing is in the way. */
  #prepare() {
    const { globe, panels, walker } = this.app;
    panels.close({ keepFocus: true });
    globe.leave();
    walker.flying = walker.auto = false;
  }

  /**
   * What a place is called in "Fly …?" and "You are …", where it is, and how it looks.
   * @returns {{to:string, at:string, where:string, who?:object, image?:[string, any], sign?:string}}
   */
  about(tile) {
    const { atlas, guardians, partners, talks, tutorial } = this.game;
    const where = atlas.where(tile);
    const who = talks.at(tile);
    if (who) {
      const { name, place, look } = who;
      return { to: `to ${name}`, at: `with ${name}`, where: place, image: ['person', look], who };
    }
    if (tile === tutorial.home) return { to: 'home', at: 'home', where, sign: 'home' };
    const guardian = guardians.at(tile);
    if (guardian) {
      const { name, vehicle } = guardian;
      return { to: `to the ${name}`, at: `with the ${name}`, where, image: ['vehicle', vehicle] };
    }
    const city = atlas.at(tile);
    if (city) {
      const { name } = REGIONS.find((r) => r.id === city.region);
      return { to: `to ${city.name}`, at: `in ${city.name}`, where: name, sign: 'travel' };
    }
    const partner = partners.get(tile);
    if (partner) {
      const image = ['building', partner.advisor ? 'ADVISOR' : 'PARTNER'];
      return { to: 'to your Partner', at: 'with your Partner', where, image };
    }
    const name = tile === this.last ? 'back' : 'there';
    return { to: name, at: name, where, sign: 'travel' };
  }

  // ── The card ──────────────────────────────────────────────────────────

  #ask(tile) {
    const { app } = this;
    const { globe, view, sphere, walker } = app;
    if (this.flying) return;
    this.before = document.activeElement;
    this.tile = tile;
    this.place = this.about(tile);
    const { to, where, image, sign: name } = this.place;
    const close = this.isClose(tile);
    const away = close
      ? plural(Math.max(1, Math.round(this.steps(tile))), 'step')
      : distance(this.game.atlas.distance(walker.tile, tile));
    const fly = button('Fly', { tone: close ? '' : 'go', icon: 'plane', onclick: () => this.#go() });
    const walk = button('Walk', { tone: 'go', icon: 'walk', onclick: () => this.guideTo(tile) });
    this.title = h('h2', { id: 'trip-title' }, `${close ? 'Go' : 'Fly'} ${to}?`);
    this.line = h('p.soft', {}, `${where}, ${away}`);
    this.done = meter(0, { role: 'progressbar', 'aria-label': 'Flying' });
    this.buttons = h('div.row', {}, close ? [fly, walk] : fly);
    this.shut = button('', { icon: 'close', tone: 'plain', 'aria-label': 'Close', onclick: () => this.cancel() });
    this.card = h(
      'div.trip',
      { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'trip-title' },
      image ? h('span.face', {}, picture(...image)) : sign(name),
      h('div', {}, this.title, this.line),
      this.shut,
      this.buttons,
    );
    this.el.replaceChildren(this.card);
    this.el.hidden = false;
    if (globe.open) app.hints.skip('globe'); // you know how it works now
    if (globe.open && !globe.comparing) view.rig.face(...sphere.latLon(tile)); // you see where it is
    (close ? walk : fly).focus({ preventScroll: true });
  }

  cancel() {
    if (this.flying) return;
    this.close();
    if (this.before?.isConnected) this.before.focus({ preventScroll: true });
  }
  close() {
    this.tile = -1;
    this.flying = false;
    this.el.hidden = true;
    this.el.replaceChildren();
  }

  // ── The flight ────────────────────────────────────────────────────────

  /** Up to the globe, which turns to where you go. */
  #go() {
    const { app, tile, place } = this;
    const { globe, sound, sphere, view, walker } = app;
    this.flying = true;
    this.left = FLIGHT;
    this.last = walker.tile;
    this.title.textContent = `Flying ${place.to}…`;
    this.line.replaceChildren(place.where);
    this.shut.remove();
    this.buttons.replaceWith(this.done);
    this.card.setAttribute('tabindex', '-1');
    this.card.focus({ preventScroll: true });
    this.#prepare();
    globe.look();
    view.rig.face(...sphere.latLon(tile));
    sound.flight();
  }

  update(dt) {
    if (!this.flying) return;
    const { rig } = this.app.view;
    if (this.left > 0) {
      this.left -= dt;
      if (this.left <= 0) this.#land();
    }
    setMeter(this.done, this.left > 0 ? 0.65 * (1 - this.left / FLIGHT) : 0.65 + 0.35 * (1 - rig.blend));
    if (this.left > 0 || rig.blend > GROUND) return;
    const { place } = this;
    this.close();
    this.#arrive(place);
  }

  /** Down again, right next to whoever or whatever you came for. */
  #land() {
    const { game, tile, app: { compass, globe, sphere, view, walker } } = this;
    const who = game.talks.at(tile);
    if (!who && game.isOpen(tile) && !game.guardians.at(tile)) walker.place(tile);
    else if (!who || !walker.meet(tile, view.characters.at(who).normalize().toArray())) {
      const south = (a, b) => sphere.latLon(a)[0] - sphere.latLon(b)[0]; // that is where fronts are
      const beside = sphere.neighboursOf(tile).filter((t) => game.isLand(t) && !game.solidAt(t)).sort(south);
      const spot = beside.find((t) => game.isOpen(t)) ?? beside[0];
      walker.place(spot ?? game.nearest(tile, (t) => t !== tile && game.isOpen(t), 4) ?? tile);
      walker.face(sphere.centerOf(tile));
    }
    if (this.steps(tile) > THERE) compass.lead(tile);
    else compass.stop();
    globe.leave();
  }

  /** Whoever you came for starts to talk, otherwise it says where you are. */
  #arrive({ at, who }) {
    const { app } = this;
    app.game.emit('landed');
    if (who && app.game.talks.waits(who)) return app.talk(who);
    const action = { label: 'Fly back', go: () => this.goTo(this.last) };
    app.hud.notes.say(['You are ', h('b', {}, at)], { icon: 'travel', seconds: 8, now: true, action });
  }
}

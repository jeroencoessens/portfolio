/**
 * Flying to another place. It works the same wherever you ask for it: a card says where you would go,
 * and nothing happens until you press "Fly there". Then the globe turns, and the card stays until you
 * stand on the ground again.
 */
import { h, button, full, plural } from './dom.js';
import { icon } from './icons.js';
import { picture } from './pictures.js';
import { REGIONS } from '../config/content.js';

const CLOSE = 12; // steps. Up to here you can also walk
const FLIGHT = 2.6; // seconds above the globe
const GROUND = 0.05; // the part of the globe view that is left when you arrive

/** 5234 → "5,200 km" */
const distance = (km) => `${full(km < 100 ? Math.round(km / 10) * 10 : Math.round(km / 100) * 100)} km`;

export class Trip {
  constructor(app) {
    this.app = app;
    this.el = h('div.veil', { hidden: true, onclick: (e) => e.target === this.el && this.cancel() });
    this.tile = -1;
    this.flying = false;
  }

  /** True while the card is there. Nothing else reacts then. */
  get open() {
    return this.tile >= 0;
  }

  steps(tile) {
    const { sphere, walker } = this.app;
    return sphere.angleBetween(walker.tile, tile) / sphere.spacing;
  }
  isClose(tile) {
    return this.steps(tile) <= CLOSE;
  }

  /**
   * What a place is called in "Fly …?" and "You are …", where it is, and how it looks.
   * @returns {{to:string, at:string, where:string, who?:object, image?:[string, any], sign?:string}}
   */
  about(tile) {
    const { app } = this;
    const { atlas, guardians, partners, talks, tutorial } = app.game;
    const where = atlas.where(tile);
    const who = talks.at(tile);
    if (who) return { to: `to ${who.name}`, at: `with ${who.name}`, where: who.place, image: ['person', who.look], who };
    if (tile === tutorial.home) return { to: 'home', at: 'home', where, sign: 'home' };
    const guardian = guardians.list.find((g) => g.tile === tile);
    if (guardian) return { to: `to the ${guardian.name}`, at: `with the ${guardian.name}`, where, image: ['vehicle', guardian.vehicle] };
    const city = atlas.at(tile);
    if (city) return { to: `to ${city.name}`, at: `in ${city.name}`, where: REGIONS.find((r) => r.id === city.region).name, sign: 'travel' };
    if (partners.has(tile)) return { to: 'to your Partner', at: 'with your Partner', where, image: ['building', partners.get(tile).advisor ? 'ADVISOR' : 'PARTNER'] };
    return tile === app.last ? { to: 'back', at: 'back', where, sign: 'travel' } : { to: 'there', at: 'there', where, sign: 'travel' };
  }

  /** The question that comes before every flight. What is close by you can also walk to. */
  ask(tile) {
    const { app } = this;
    const { rig } = app.view;
    if (this.flying) return;
    this.before = document.activeElement;
    this.tile = tile;
    const { to, where, image, sign } = this.place = this.about(tile);
    const close = this.isClose(tile);
    const away = close ? plural(Math.max(1, Math.round(this.steps(tile))), 'step') : distance(app.game.atlas.distance(app.walker.tile, tile));
    this.title = h('h2', { id: 'trip-title' }, `${close ? 'Go' : 'Fly'} ${to}?`);
    this.line = h('p.soft', {}, `${where}, ${away} away`, h('br'), 'Flying is free');
    this.done = h('i');
    const fly = button('Fly there', { tone: close ? '' : 'go', icon: 'plane', onclick: () => this.go() });
    const walk = close && button('Show me the way', { tone: 'go', icon: 'walk', onclick: () => app.guideTo(tile) });
    this.buttons = h('div.row', {}, close ? [fly, walk] : [button('Not now', { onclick: () => this.cancel() }), fly]);
    this.shut = button('', { icon: 'close', tone: 'quiet', 'aria-label': 'Close', onclick: () => this.cancel() });
    this.card = h('div.trip', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'trip-title' },
      image ? h(`span.face.${image[0]}`, {}, picture(...image)) : h('span.spot', {}, icon(sign)), h('div', {}, this.title, this.line), this.shut, this.buttons);
    this.el.replaceChildren(this.card);
    this.el.hidden = false;
    if (rig.globe && !app.view.compareWanted) rig.face(...app.sphere.latLon(tile)); // you see where it is
    (walk || fly).focus({ preventScroll: true });
  }

  /** Off you go. */
  go() {
    const { app, tile, place } = this;
    this.flying = true;
    this.left = FLIGHT;
    this.title.textContent = `Flying ${place.to}…`;
    this.line.replaceChildren(place.where);
    this.shut.remove();
    this.buttons.replaceWith(h('div.progress', { role: 'progressbar', 'aria-label': 'Flying' }, this.done));
    this.card.setAttribute('tabindex', '-1');
    this.card.focus({ preventScroll: true });
    app.takeOff(tile);
  }

  update(dt) {
    if (!this.flying) return;
    const { app, tile } = this;
    const { rig } = app.view;
    if (this.left > 0 && (this.left -= dt) <= 0) app.land(tile);
    const part = this.left > 0 ? 0.65 * (1 - this.left / FLIGHT) : 0.65 + 0.35 * (1 - rig.blend);
    this.done.style.width = `${Math.round(part * 100)}%`;
    if (this.left > 0 || rig.blend > GROUND) return;
    const { place } = this;
    this.close();
    app.arrived(place);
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
}

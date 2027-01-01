/** What you can build on the tile you stand on: a picture for every kind, how it can look, and one button. */
import { chosen } from './chosen.js';
import { less, offers } from './offers.js';
import { partner } from './partner.js';
import { Site } from './site.js';

/** @param {{look?:string}} o what to show first */
export const build = (app, o) => (app.game.reach[app.walker.tile] ? buildings(app, o) : partner(app));

function buildings(app, { look }) {
  const { game, panels, walker } = app, { tile } = walker;
  const site = new Site(game, tile, look ?? game.guide.goal?.what);
  const all = offers(app, site, () => part.draw());
  const part = chosen(app, site, all.draw);
  return {
    title: 'Build',
    place: less(site.discount),
    body: [all.el, part.el],
    foot: part.foot,
    update() {
      if (walker.tile !== tile || !game.buildings.isSite(tile)) return panels.close();
      site.refresh();
      all.refresh();
      part.refresh();
    },
  };
}

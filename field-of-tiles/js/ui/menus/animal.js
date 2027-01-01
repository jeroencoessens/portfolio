/** The page of an animal in your photobook: one photo large, and all there are to choose from. */
import { h } from '../kit/dom.js';
import { caption, gap, photo } from '../film/pieces.js';
import { icon } from '../kit/icons.js';
import { choice, rarity } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { BUILDINGS } from '../../config/buildings.js';
import { MOMENTS } from '../../config/photos.js';

/** @param {{region:string, id:string}} o */
export function animal({ game: { wildlife } }, { region, id }) {
  const area = wildlife.regions.get(region), [first] = area.photographed.get(id);
  const { name, likes, rarity: rare } = area.species.find((s) => s.id === id);
  const print = (moment) => (wildlife.isNew(area, id, moment)
    ? gap(moment)
    : photo({ region, id, moment }, MOMENTS[moment].name));
  const shown = h('figure.shown');
  const show = (moment) => shown.replaceChildren(print(moment), caption('', moment));
  show(first);
  return {
    title: name,
    place: rarity(rare),
    from: { menu: 'animals', tab: 'photos', at: id },
    body: [
      shown,
      choice('Photos', wildlife.moments.map((m) => ({ id: m, name: print(m) })), first, show, 'pictures.prints'),
      h('div.likes', { title: 'What it likes' }, icon('heart'), likes.map((place) =>
        picture('building', place, BUILDINGS[place].name)),
      !wildlife.met(area, id) && h('span.small', {}, 'Build this to meet one')),
    ],
  };
}

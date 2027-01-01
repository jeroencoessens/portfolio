/** All photos of one animal: one large, and the others to choose from. */
import { h } from '../dom.js';
import { caption, frame, photo } from '../film/pieces.js';
import { icon } from '../icons.js';
import { choice, rarity } from '../parts.js';
import { picture } from '../pictures.js';
import { BUILDINGS } from '../../config/content.js';
import { MOMENTS } from '../../config/photos.js';

/** @param {{region:string, id:string}} o */
export function animal({ game: { rolls, wildlife } }, { region, id }) {
  const area = wildlife.regions.get(region), have = area.photographed.get(id);
  const { name, likes, rarity: rare } = area.species.find((s) => s.id === id);
  const moments = wildlife.momentsIn(area), [first] = moments.filter((m) => have.has(m));
  /** Is it on the film in your camera, then it is not developed yet. */
  const print = (moment) => {
    const one = { region, id, moment }, taken = have.has(moment);
    return taken && !rolls.includes(region, id, moment) ? photo(one, MOMENTS[moment].name) : frame(one, taken);
  };
  const shown = h('figure.shown');
  const show = (moment) => shown.replaceChildren(print(moment), caption('', moment));
  show(first);
  return {
    title: name,
    place: rarity(rare),
    from: { menu: 'animals', tab: 'photos', at: id },
    body: [
      shown,
      choice('Photos', moments.map((m) => ({ id: m, name: print(m) })), first, show, 'pictures.prints'),
      h('div.likes', { title: 'What it likes' }, icon('heart'), likes.map((place) =>
        picture('building', place, BUILDINGS[place].name))),
    ],
  };
}

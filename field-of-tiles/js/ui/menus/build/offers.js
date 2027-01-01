/** Every kind of building with its price, and what comes next. */
import { h, put, show } from '../../kit/dom.js';
import { icon } from '../../kit/icons.js';
import { badge, choice, setAmounts } from '../../kit/parts.js';
import { picture } from '../../kit/pictures.js';
import { asker } from '../cards.js';
import { BUILDINGS, KINDS, PEOPLE, WILD } from '../../../config/buildings.js';
import { levelOf } from '../../../config/levels.js';

/** Nature and people are not like the other buildings, so they have a colour of their own. */
export const toneOf = (type) => (type in WILD ? 'nature' : PEOPLE.has(type) ? 'people' : '');

/** Cheaper here. @param {number} part 0 to 1 */
export function less(part) {
  const percent = Math.round(100 * part);
  return percent > 0 && h('span.tag', { title: 'Cheaper here' }, `−${percent}%`);
}

/** A picture, with the face of whoever asked for it. */
export function seen({ game, wishes }, id, ...more) {
  const who = wishes.has(id) && asker(game, wishes.get(id));
  return [picture('building', id, BUILDINGS[id].name), who && h('span.asker', { title: who.name }, who.image), more];
}

/** @param {import('./site.js').Site} site @param {() => void} picked you chose another kind */
export function offers({ game: { income, levels, workshop }, panels }, site, picked) {
  const { kinds } = site;
  const signs = new Map(kinds.map((kind) => [kind, {
    price: h('span'),
    better: h('span.better', { title: 'You can make these better' }, icon('up')),
    full: site.count(kind.id) >= income.care(kind.id) &&
      h('span.passed', { title: 'Your Partners look after no more of these' }, icon('check')),
  }]));
  const inside = (kind) => seen(site, kind.look, Object.values(signs.get(kind)));

  const options = kinds.map((kind) => ({ id: kind, name: inside(kind), tone: toneOf(kind.id) }));
  const el = choice('Kinds', options, site.kind, (kind) => {
    site.kind = kind;
    picked();
  }, 'pictures.offers');
  // a tap shows how far that is
  const soon = KINDS.map(([first]) => first).filter((type) => levels.soon(type));
  el.append(...soon.map((type) => h(['button.closed', toneOf(type)].filter(Boolean).join('.'), {
    title: `${BUILDINGS[type].name}, level ${levelOf(type)}`,
    onclick: () => panels.open('level', { from: { menu: 'build' } }),
  }, picture('building', type, BUILDINGS[type].name), badge(levelOf(type)))));

  function refresh() {
    for (const [kind, { better, price }] of signs) {
      const offer = site.offerOf(kind);
      setAmounts(price, { [offer.resource]: offer.price });
      price.classList.toggle('short', !offer.affordable);
      show(better, workshop.canSpare(offer.type) && site.count(offer.type) > 0);
    }
  }
  /** The chosen kind has another look. */
  function draw() {
    put(el.children[kinds.indexOf(site.kind)], inside(site.kind));
    refresh();
  }
  refresh();
  return { el: el.children.length > 1 && el, draw, refresh };
}

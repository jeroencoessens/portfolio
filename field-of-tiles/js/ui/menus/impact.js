/** What your freed tiles would mean on the real Earth, and your planet then and now: a part of the Planet menu. */
import { h } from '../dom.js';
import { sharePicture } from '../browser.js';
import { approx, full, plural } from '../format.js';
import { card, cards, fold, iconButton, link, meter, section, sign, soft } from '../parts.js';
import { fromSpace } from '../pictures.js';
import { postcard } from '../postcard.js';
import { impact as impactOf, largerThan } from '../../sim/impact.js';
import { CAR_CO2E, LIVESTOCK, SOURCES } from '../../config/facts.js';

const SPACE = 480; // pixels of a picture

function thenAndNow({ game, view }, { freed, km2 }) {
  const at = game.regions.middle;
  const [first, now] = [true, false].map((first) => fromSpace(view, { at, first }, SPACE));
  const share = iconButton('share', 'Share this picture', {
    tone: 'plain',
    onclick: () => sharePicture(postcard({
      first, now, text: `${plural(freed, 'tile')} freed, ${approx(km2)} km² on the real Earth`,
    }), 'field-of-tiles.png'),
  });
  const shot = (canvas, name) => h('figure', {}, canvas, h('figcaption', {}, name));
  return section('Then and now', share, h('div.pair', {}, shot(first, 'Day 1'), shot(now, 'Today')));
}

export function impact(app) {
  const { freed, totalFarms } = app.game;
  const one = impactOf(1, totalFarms), all = impactOf(freed || 1, totalFarms);
  const { km2, animals, co2e, cars } = all;
  const figure = (icon, value, what, like) =>
    card(sign(icon), value, [h('span', {}, what), like && h('span.soft', {}, like)], { kind: 'figure' });
  const size = largerThan(km2), sizeOfOne = largerThan(one.km2);
  return [
    h(
      'section',
      {},
      h('p.hero', {}, h('strong', {}, full(freed)), ` ${freed === 1 ? 'tile' : 'tiles'} freed`,
        h('span.soft', {}, `of ${full(totalFarms)}`)),
      meter(freed / totalFarms),
    ),
    freed > 0 && thenAndNow(app, { freed, km2 }),
    section(
      freed ? `Your ${plural(freed, 'tile')} on the real Earth` : 'One tile on the real Earth',
      '',
      cards(
        figure('leaf', approx(km2), 'km² of farmland given back', size && `more than ${size}`),
        figure('animals', approx(animals), 'animals a year not killed for meat'),
        figure('cloud', approx(co2e), 'tonnes of CO₂ less a year', `like ${approx(cars)} cars`),
      ),
    ),
    fold('How we worked this out', [
      h('p', {}, `All red tiles together stand for all livestock farming: ${approx(LIVESTOCK.km2)} km² of land, ` +
        `${approx(LIVESTOCK.animals)} land animals and ${approx(LIVESTOCK.co2e)} tonnes of CO₂e a year. ` +
        `Every tile gets an equal share: ${approx(one.km2)} km²${sizeOfOne ? `, more than ${sizeOfOne}` : ''}. ` +
        'Real farms differ a lot: cows need far more land than chickens.'),
      h('p', {}, 'Fish are not counted, and neither are the male chicks of the egg industry.'),
      h('p', {}, `The ${approx(LIVESTOCK.co2e)} tonnes are our own sum. Food causes 26% of all emissions, and ` +
        `livestock, its feed and its land about half of that. A car stands for ${CAR_CO2E} tonnes a year.`),
      soft('Sources: ', Object.entries({
        land: 'land', meat: 'animals', emissions: 'emissions', car: 'cars', countries: 'countries',
      }).map(([id, name], i) => [i > 0 && ', ', link(SOURCES[id].url, name)])),
    ]),
  ];
}

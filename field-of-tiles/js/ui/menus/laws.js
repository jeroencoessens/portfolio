/** Laws, region by region: a part of the Planet menu. */
import { h, setText } from '../dom.js';
import { icon } from '../icons.js';
import { fold, item, priceButton, rich, soft, sourceLine } from '../parts.js';
import { picture } from '../pictures.js';
import { REGIONS } from '../../config/content.js';
import { fill } from '../../config/economy.js';
import { LAWS } from '../../config/laws.js';

/** Where a law like this exists already, close by if possible. */
function example({ real }, region) {
  const { text, source } = real.find((r) => r.region === region) ?? real[0];
  return h('div.box.fact', { tabindex: '-1' }, h('b', {}, 'In real life'), h('p', {}, text), sourceLine(source));
}

/** @param {(() => void)[]} live what has to be called again and again */
export function laws(app, live) {
  const { game, view: { rig }, walker } = app;
  const here = game.atlas.region(walker.tile);
  const regions = game.laws.regions.sort((a, b) => (b === here) - (a === here));
  let shown = null;

  function region(id) {
    const { name, lat, lon } = REGIONS.find((r) => r.id === id);
    const count = h('span.small.soft');
    const el = fold([name, count], null, {
      name: 'laws', // unfolding one folds the others
      ontoggle() {
        if (!el.open || id === shown) return;
        draw();
        rig.face(lat, lon);
        el.firstChild.scrollIntoView({ block: 'nearest' }); // the one that folded may have been above it
      },
    });
    const tally = () => setText(count, `${game.laws.in(id).length} / ${LAWS.length}`);

    function pass(law) {
      if (!game.laws.pass(id, law)) return;
      draw(law);
      const fact = el.querySelector('.fact');
      fact.focus({ preventScroll: true }); // the button you pressed is gone
      fact.scrollIntoView({ block: 'nearest' });
    }
    /** @param {string} [now] the law that just passed */
    function draw(now) {
      shown = id;
      const passed = game.laws.in(id), price = game.laws.price(id), buttons = [];
      const row = (law) => {
        let action = h('span.passed', { role: 'img', 'aria-label': 'Passed' }, icon('check'));
        if (!passed.includes(law.id)) {
          const buy = priceButton(`Pass “${law.name}”`, () => pass(law.id));
          buttons.push(buy);
          action = buy.el;
        }
        return item(picture(...law.image), law.name, h('p', {}, rich(fill(law.text))), { action });
      };
      el.lastChild.replaceChildren(
        ...LAWS.flatMap((law) => (law.id === now ? [row(law), example(law, id)] : [row(law)])),
      );
      tally();
      live.splice(0, live.length, () => {
        const { resources } = game;
        for (const { set } of buttons) set({ VOTES: price }, resources, resources.VOTES >= price);
      });
      live[0]();
    }
    tally();
    return { el, draw };
  }

  const list = regions.map(region);
  if (list.length) {
    list[0].draw();
    list[0].el.open = true;
  }
  return [
    soft('A law works in its whole region, for good.'),
    ...list.map(({ el }) => el),
    fold('In real life', LAWS.map(({ name, real }) => h(
      'div',
      {},
      h('b', {}, name),
      real.map(({ text, source }) => [h('p.small', {}, text), sourceLine(source)]),
    ))),
  ];
}

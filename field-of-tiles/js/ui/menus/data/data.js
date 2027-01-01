/** The planet: what you gave back, what could be, and the questions people ask. */
import { h } from '../../kit/dom.js';
import { tabs } from '../../kit/parts.js';
import { facts } from './facts.js';
import { impact } from './impact.js';
import { whatIf } from './whatif.js';

/** @param {{fact?:string}} o the question to unfold */
export function data(app, { fact }) {
  const { game: { levels }, globe, view } = app;
  const foot = h('div');
  const tab = (id, name, make) => ({ id, name, make() {
    view.farmland = null;
    foot.replaceChildren();
    return make();
  } });
  return {
    title: 'Planet',
    body: tabs([
      tab('impact', 'Impact', () => impact(app)),
      ...(levels.has('questions') ? [
        tab('whatif', 'What if', () => whatIf(app, foot)),
        tab('questions', 'Questions', () => facts(app, fact)),
      ] : []),
    ], fact ? 'questions' : 'impact'),
    foot,
    opened(el) {
      if (fact) el.querySelector(`[data-fact="${fact}"]`)?.scrollIntoView({ block: 'center' });
      else globe.look();
    },
    closed() {
      view.farmland = null;
      if (globe.comparing) globe.compare(false);
    },
  };
}

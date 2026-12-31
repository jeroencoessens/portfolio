/** The planet: what you gave back, what could be, and the questions people ask. */
import { h } from '../dom.js';
import { tabs } from '../parts.js';
import { facts } from './facts.js';
import { impact } from './impact.js';
import { whatIf } from './whatif.js';

/** @param {{fact?:string, part?:'impact'|'whatif'}} o the question to unfold, or what to begin with */
export function data(app, { fact, part = 'impact' }) {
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
    ], fact ? 'questions' : part),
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

/** The sheet at the side (or at the bottom on phones) and everything that can be shown in it. */
import { h, button, amount, full, short, plural, clock, setText } from './dom.js';
import { icon } from './icons.js';
import { landBar } from './landbar.js';
import { lab } from './lab.js';
import { portrait, closeStudio } from '../view/portraits.js';
import { ACTIONS, BUILDINGS, BUILD_ORDER, DONATE_URL, LETTER, RESCUED, RESCUED_NAMES, RESOURCES, TRADES, VEHICLES } from '../config/content.js';
import { FACTS, SOURCES, TOTAL_FARM_CO2E, TOTAL_FARM_KM2 } from '../config/facts.js';

export class Panels {
  constructor(app) {
    this.app = app;
    this.el = null;
    this.name = null;
  }

  toggle(name) {
    if (this.name === name) this.close();
    else this.open(name);
  }

  open(name, arg) {
    const before = this.name;
    this.close({ keepFocus: true });
    if (!before) this.returnTo = document.activeElement;
    const { app } = this;
    const content = { build, board, data, shop, codex, rescued, settings, lab }[name](app, arg);
    this.name = name;
    this.content = content;
    const title = h('h2', { tabindex: '-1' }, content.title);
    this.el = h(`section.sheet${content.wide ? '.wide' : ''}`, { 'aria-label': content.title },
      h('header', {}, title, h('button.btn', { type: 'button', 'aria-label': 'Close', onclick: () => this.close() }, icon('close')), content.about && h('p', {}, content.about)),
      h('div.scroll', {}, content.body));
    app.root.append(this.el);
    title.focus({ preventScroll: true });
    app.layout();
    content.opened?.(this.el);
    if (name === 'data' && !app.view.rig.globe && arg === undefined) app.globe(true);
  }

  close({ keepFocus = false } = {}) {
    if (!this.el) return;
    const { name, content } = this;
    this.el.remove();
    this.el = this.name = this.content = null;
    this.app.layout();
    content.closed?.();
    if (!keepFocus && this.returnTo?.isConnected) this.returnTo.focus({ preventScroll: true });
    if (name === 'data' && !keepFocus) this.app.globe(false);
  }

  update(dt) {
    this.content?.update?.(dt);
  }
}

/** "+4 signups every 20 s" */
function effectOf(type, econ) {
  if (type === 'PARTNER') return ['Levels up with signups'];
  if (type === 'ADVISOR') return ['Levels up with votes'];
  const source = econ.income[type];
  if (!source) return ['No income, cheap for build missions'];
  const { interval } = econ.income;
  return [amount(source.resource, Math.floor(source.perSecond * interval + 1e-9), { sign: true }), `every ${interval} s`];
}

// ── Build menu ────────────────────────────────────────────────────────────

function build(app) {
  const { game, walker } = app;
  const { tile } = walker;
  const outside = !game.reach[tile] && !game.tutorial.current;
  let buttons = [];
  const choose = (o) => {
    if (!game.build(tile, o.type, o.resource)) return;
    app.panels.close();
  };
  const priceButton = (o) => {
    const b = h('button.btn', { type: 'button', 'aria-label': `Build ${BUILDINGS[o.type].name} for ${o.price} ${RESOURCES[o.resource].name}`, onclick: () => choose(o) }, amount(o.resource, o.price), h('small'));
    buttons.push({ b, o });
    return b;
  };
  const refresh = () => {
    const now = game.buildOptions(tile);
    for (const { b, o } of buttons) {
      const option = now.find((n) => n.type === o.type && n.resource === o.resource);
      if (!option) continue;
      b.disabled = !option.affordable;
      setText(b.lastChild, option.affordable ? 'Build' : `${short(option.price - game.resources[o.resource])} more`);
    }
  };
  const options = game.buildOptions(tile).sort((a, b) => BUILD_ORDER.indexOf(a.type) - BUILD_ORDER.indexOf(b.type));
  const card = (type, action, price = null) => {
    const { name, about, palette: [dark, light] } = BUILDINGS[type];
    const chance = Math.round(game.wildlife.chance(type) * 100);
    return h('article.build', { style: { '--dark': dark, '--light': light } },
      h('img', { src: portrait('building', type), alt: '' }),
      h('div', {}, h('h3', {}, name), h('p', {}, about),
        h('p.effect', {}, effectOf(type, game.econ), !['PARTNER', 'ADVISOR'].includes(type) && h('span.chance', { title: 'Chance that wildlife shows up' }, icon('photo'), `${chance}%`))),
      price, action);
  };
  const body = outside
    ? [card('PARTNER'), h('h3', {}, 'Found it with'), h('div.row', {}, options.map((o) => { const b = priceButton(o); b.style.cssText = 'flex:1 1 40%;flex-direction:column;gap:3px;min-height:60px'; return b; }))]
    : options.map((o) => card(o.type, priceButton(o)));
  const discount = options[0]?.discount;
  if (discount) body.unshift(h('p.note', {}, `Liberated discount: −${Math.round(discount * 100)}%`));
  refresh();
  return {
    title: 'Let’s build',
    about: outside ? 'This land is outside your influence. A new Partner changes that.' : 'Choose a structure for the tile you stand on.',
    body,
    closed: closeStudio,
    update() {
      if (walker.tile !== tile || !game.isSite(tile)) app.panels.close();
      else refresh();
    },
  };
}

// ── Activism board ────────────────────────────────────────────────────────

function board(app) {
  const { game } = app;
  const { activismVotes, activismCredits, pityCost } = game.econ.liberation;
  const done = [];
  const cards = ACTIONS.map((action) => {
    const b = button('I did this', { tone: 'gold', onclick: () => {
      app.liberate('action');
      app.panels.close();
    } });
    done.push(b);
    const letter = action.letter && h('textarea', { rows: 9, 'aria-label': 'Letter' });
    if (letter) letter.value = LETTER;
    return h('article.box', {}, h('h3', { style: { margin: '0' } }, action.title), h('p.small.soft', {}, action.how), letter,
      h('div.row', {}, letter && button('Copy letter', { icon: 'copy', onclick: (e) => app.copy(letter.value, e.currentTarget) }), b));
  });
  return {
    title: 'Take action',
    about: `Liberating costs ${pityCost} pity per tile. Do something in real life instead and earn a bigger reward per tile.`,
    body: [
      h('div.row', {}, amount('VOTES', activismVotes, { sign: true }), amount('CREDITS', activismCredits, { sign: true }), h('span.soft.small', {}, 'per tile')),
      ...cards,
      h('p.soft.small', {}, 'Nobody checks this. It is up to you.'),
    ],
    update() {
      const ready = game.readyNear().length > 0;
      for (const b of done) if (b.disabled === ready) b.disabled = !ready;
    },
  };
}

// ── Data and sources ──────────────────────────────────────────────────────

const link = (id, text) => h('a', { href: SOURCES[id].url, target: '_blank', rel: 'noopener' }, text ?? SOURCES[id].title);

function data(app, factId) {
  const { game, view } = app;
  const share = game.freed / Math.max(1, game.totalFarms);
  const perTile = TOTAL_FARM_KM2 / game.totalFarms;
  const compare = h('input', { type: 'checkbox', checked: view.compareWanted > 0.5, onchange: (e) => {
    app.globe(true, { quiet: true });
    app.compare(e.target.checked);
  } });
  const facts = FACTS.map((f) => h('details', { open: f.id === factId, 'data-fact': f.id, ontoggle: (e) => {
    if (!e.target.open || app.settings.facts.includes(f.id)) return;
    app.settings.facts.push(f.id);
    app.saveSettings();
  } }, h('summary', {}, f.title), h('div.inside', {}, h('p', {}, f.text), h('p.small.soft', {}, 'Source: ', link(f.source, SOURCES[f.source].by)))));
  return {
    title: 'Usage of habitable land',
    about: 'The planet shows it in true proportion: every red tile is land used for farmed animals.',
    body: [
      landBar(),
      h('label.check', {}, h('span', {}, 'Show all of it together'), compare),
      h('div.box', {},
        h('h3', { style: { margin: '0' } }, 'Your planet'),
        h('p', {}, `One tile is about ${full(Math.round(perTile / 100) * 100)} km². You freed ${plural(game.freed, 'tile')} of ${full(game.totalFarms)}.`),
        game.freed > 0 && h('p', {}, `That stands for ${full(Math.round((share * TOTAL_FARM_KM2) / 1000) * 1000)} km² and about ${full(Math.round((share * TOTAL_FARM_CO2E) / 1e5) / 10)} million tonnes of CO₂e a year.`),
        h('p.small.soft', {}, 'The emissions figure is our own estimate. It follows from the shares published by ', link('emissions', 'Our World in Data'), ': 7.2 billion tonnes CO₂e a year for all livestock.')),
      h('h3', {}, 'Questions people ask'),
      ...facts,
      h('h3', {}, 'Sources'),
      h('ul.sources', {}, Object.values(SOURCES).map((s) => h('li', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title), h('p.soft', {}, `${s.by}. ${s.note}`)))),
      h('p.small.soft', {}, 'Our World in Data publishes under the CC BY licence. Figures checked in December 2026.'),
    ],
    opened(el) {
      if (factId) el.querySelector(`[data-fact="${factId}"]`)?.scrollIntoView({ block: 'center' });
    },
    closed: () => app.compare(false),
  };
}

// ── Shop ──────────────────────────────────────────────────────────────────

function shop(app) {
  const { game } = app;
  const list = (o) => Object.entries(o).map(([type, n]) => amount(type, n));
  const trades = Object.entries(game.econ.trades).map(([id, t]) => {
    const b = button('Trade', { tone: 'go', onclick: () => game.trade(id) });
    return { id, b, el: h('div.box', {}, h('div.row.between', {}, h('div', {}, h('b', {}, TRADES[id].name), h('p.small.soft', {}, TRADES[id].note)), b),
      h('div.row', {}, Object.keys(t.give).length ? [...list(t.give), h('span.soft', {}, 'for')] : null, list(t.get))) };
  });
  const vehicles = game.guardians.list.map((g) => h('div.box', {}, h('div.row', {}, icon(g.reward), h('b', {}, VEHICLES[g.reward].name), h('span.soft.small', {}, game.vehicles.has(g.reward) ? 'Yours' : '')),
    h('p.small.soft', {}, game.vehicles.has(g.reward) ? VEHICLES[g.reward].about : `${g.name}: free ${plural(g.left, 'more farm')} around this guardian to receive it.`)));
  const update = () => {
    for (const { id, b } of trades) {
      const can = game.canTrade(id);
      b.disabled = !can;
      setText(b.lastChild, can ? 'Trade' : game.econ.trades[id].daily ? 'Tomorrow' : 'Not enough');
    }
  };
  update();
  return {
    title: 'Shop',
    about: 'Nothing here costs real money.',
    body: [
      ...trades.map((t) => t.el),
      h('h3', {}, 'Vehicles'), ...vehicles,
      h('h3', {}, 'Help for real'),
      h('div.box', {}, h('p', {}, 'FarmKind helps you give to charities that work for farmed animals.'), h('a.btn.gold', { href: DONATE_URL, target: '_blank', rel: 'noopener' }, 'Visit FarmKind')),
    ],
    update,
  };
}

// ── Animals ───────────────────────────────────────────────────────────────

function codex(app) {
  const { wildlife } = app.game;
  const totals = wildlife.totals();
  const here = wildlife.regionOf(app.walker.tile).region.id;
  const pending = [];
  const regions = [...wildlife.regions.values()].filter((a) => a.region.land).sort((a, b) => (b.region.id === here) - (a.region.id === here));
  const sections = regions.flatMap(({ region, species, spotted, photographed }) => [
    h('div', {}, h('h3', {}, region.name), h('p.small.soft', {}, `${photographed.size} of ${species.length} photographed. Your influence here: ${wildlife.strength(region.id)}`)),
    h('div.species', {}, species.map((s) => {
      const state = photographed.has(s.id) ? 'photographed' : spotted.has(s.id) ? 'spotted' : 'unknown';
      const img = h('img', { alt: '', width: 104, height: 104 });
      pending.push([img, s.id]);
      return h(`figure.${state}`, {}, img, state === 'photographed' && h('span.done', {}, icon('check')), h('figcaption', {}, state === 'unknown' ? '???' : s.name, h('span.rarity', {}, state === 'spotted' ? 'needs a photo' : s.rarity)));
    })),
  ]);
  return {
    title: 'Animal codex',
    about: 'Free tiles to spot animals, then build nearby to lure them out for a photo. More influence in a region brings rarer species.',
    body: [h('p', {}, `${totals.photographed} of ${totals.species} photographed, ${totals.spotted} spotted`), ...sections],
    closed: closeStudio,
    /** Pictures are made a few per frame, so opening stays instant. */
    update() {
      for (const [img, id] of pending.splice(0, 3)) img.src = portrait('animal', id);
    },
  };
}

function rescued(app) {
  const { game } = app;
  const { animals, hubAnimals } = game.econ.liberation;
  const fact = FACTS.find((f) => f.when === 'animals');
  return {
    title: 'Rescued animals',
    about: `Every freed farm releases ${plural(animals, 'animal')}, an industrial hub ${hubAnimals}.`,
    body: [
      ...RESCUED.map((id) => h('div.rescue', {}, h('img', { src: portrait('animal', id), alt: '' }), h('div', {}, h('strong', {}, full(game.rescued[id])), h('p.soft', {}, RESCUED_NAMES[id])))),
      h('div.box', {}, h('b', {}, fact.title), h('p', {}, fact.text), h('p.small.soft', {}, 'Source: ', link(fact.source, SOURCES[fact.source].by))),
    ],
    closed: closeStudio,
  };
}

// ── Pause and settings ────────────────────────────────────────────────────

const CONTROLS = [
  ['Move', 'Drag anywhere, or W A S D'], ['Sprint', 'Drag further, or hold Shift'], ['Main action', 'E or Space'], ['Build', 'B'], ['Photograph', 'P'],
  ['Zoom', 'Scroll or pinch'], ['Turn the camera', 'Right mouse button, or Z and X'], ['Auto-walk', 'Q'], ['Globe', 'M'], ['Economy lab', 'L'],
];

function settings(app) {
  const { settings: s } = app;
  const toggle = (key, label) => h('label.check', {}, h('span', {}, label), h('input', { type: 'checkbox', checked: s[key], onchange: (e) => {
    s[key] = e.target.checked;
    app.applySettings();
  } }));
  const quality = h('select', { 'aria-label': 'Graphics', onchange: (e) => {
    s.quality = e.target.value;
    app.applySettings();
  } }, [['auto', 'Automatic'], ['high', 'High'], ['low', 'Low']].map(([value, text]) => h('option', { value }, text)));
  quality.value = s.quality;
  const code = h('textarea', { rows: 3, placeholder: 'Paste a save here', 'aria-label': 'Save text' });
  const result = h('p.small.soft', { role: 'status' });
  app.save();
  return {
    title: 'Paused',
    about: `You played ${clock(app.game.playTime)} on this planet.`,
    body: [
      h('div.row', {}, button('Continue', { tone: 'go', icon: 'play', onclick: () => app.panels.close() }), button('Main menu', { onclick: () => app.toMenu() })),
      app.store.temporary && h('p.note.tip', {}, 'This browser does not keep saves. Copy your save below before you leave.'),
      h('div.box', {}, toggle('sound', 'Sound'), toggle('shadows', 'Shadows'), h('div.row.between', {}, 'Graphics', quality)),
      h('details', {}, h('summary', {}, 'Controls'), h('div.inside', {}, h('table', {}, CONTROLS.map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b)))))),
      h('details', {}, h('summary', {}, 'Move your save to another device'), h('div.inside', {},
        button('Copy this save', { icon: 'copy', onclick: (e) => app.copy(app.store.exportText(app.slot) ?? '', e.currentTarget) }), code,
        button('Load pasted save', { onclick: () => {
          if (app.store.importText(app.slot, code.value.trim())) app.resume(app.slot);
          else setText(result, 'That text is not a save of this game.');
        } }), result)),
      button('Show all hints again', { tone: 'quiet', onclick: (e) => {
        s.hints = [];
        app.saveSettings();
        e.currentTarget.disabled = true;
      } }),
    ],
  };
}

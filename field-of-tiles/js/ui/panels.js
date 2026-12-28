/** The sheet at the side (or at the bottom on phones) and everything that can be shown in it. */
import { h, rich, button, amount, full, short, plural, clock, duration, moment, setText, enable, forgets, tabs } from './dom.js';
import { icon } from './icons.js';
import { picture } from './pictures.js';
import { data } from './data.js';
import { lab } from './lab.js';
import { help } from './help.js';
import { today, friend, friendRows } from './today.js';
import { talk } from './talk.js';
import { guardianRow, travel } from './travel.js';
import { sourceLine } from './source.js';
import { fill } from '../config/economy.js';
import { ACTIONS, BUILDINGS, BUILD_ORDER, DONATE_URL, LETTER, RESCUED, RESCUED_NAMES, RESOURCES, TRADES, VEHICLES, VEHICLE_KINDS, WILD } from '../config/content.js';
import { FACTS } from '../config/facts.js';

export class Panels {
  constructor(app) {
    this.app = app;
    this.el = null;
    this.name = null;
  }

  toggle(name, arg) {
    if (this.name === name) this.close();
    else this.open(name, arg);
  }

  /** @param {string} name one of the functions below @param {any} [arg] what it should show */
  open(name, arg) {
    const before = this.name;
    this.close({ keepFocus: true });
    if (!before) this.returnTo = document.activeElement;
    const { app } = this;
    const content = { build, board, data, shop, today, friend, talk, travel, animals, settings, lab, help, info }[name](app, arg);
    this.name = name;
    this.content = content;
    const title = h('h2', { tabindex: '-1' }, content.title, content.place && h('small', {}, content.place));
    this.el = h(`section.sheet${content.wide ? '.wide' : content.brief ? '.brief' : ''}`, { 'aria-label': content.title },
      h('header', {}, content.back && h('button.btn.back', { type: 'button', 'aria-label': 'Back', onclick: content.back }, icon('back')), title,
        h('button.btn', { type: 'button', 'aria-label': 'Close', onclick: () => this.close() }, icon('close')), content.about && h('p', {}, content.about)),
      h('div.scroll', {}, content.body));
    app.root.append(this.el);
    title.focus({ preventScroll: true });
    app.layout();
    new ResizeObserver(() => app.layout()).observe(this.el); // on a phone it grows with what you unfold
    content.opened?.(this.el);
    if (name === 'data' && !app.view.rig.globe && arg === undefined) app.globe(true);
  }

  close({ keepFocus = false } = {}) {
    if (!this.el) return;
    const { content } = this;
    this.el.remove();
    this.el = this.name = this.content = null;
    this.app.layout();
    content.closed?.();
    if (!keepFocus && this.returnTo?.isConnected) this.returnTo.focus({ preventScroll: true });
  }

  update(dt) {
    this.content?.update?.(dt);
  }
}

/** "+4 signups per 20 s" */
function effectOf(type, game) {
  if (type === 'PARTNER') return ['Levels up with signups'];
  if (type === 'ADVISOR') return ['Levels up with votes'];
  const { interval, [type]: source } = game.econ.income;
  if (!source) return ['Cheap, no income'];
  return [amount(source.resource, Math.floor(game.perSecond(type) * interval + 1e-9), { sign: true }), `per ${interval} s`];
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
  const priceButton = (o, ...lines) => {
    const b = h('button.btn', { type: 'button', 'aria-label': `Build ${BUILDINGS[o.type].name} for ${o.price} ${RESOURCES[o.resource].name}`, onclick: () => choose(o) }, lines, amount(o.resource, o.price), h('small'));
    buttons.push({ b, o });
    return b;
  };
  const refresh = () => {
    const now = game.buildOptions(tile);
    for (const { b, o } of buttons) {
      const option = now.find((n) => n.type === o.type && n.resource === o.resource);
      if (!option) continue;
      enable(b, option.affordable);
      setText(b.lastChild, option.affordable ? 'Build' : option.room ? `${short(option.price - game.resources[o.resource])} more` : 'No room');
    }
    if (!wildState) return;
    const { places, limit, room } = game.wild;
    const next = Math.min(...[...places.values()].map((p) => game.wild.left(p)));
    setText(wildState, `${places.size} of ${limit} growing${room ? '' : next > 0 ? `. Room in ${duration(next)}` : '. Take a photo first'}`);
  };
  const options = game.buildOptions(tile).sort((a, b) => BUILD_ORDER.indexOf(a.type) - BUILD_ORDER.indexOf(b.type));
  const wilds = options.filter((o) => o.type in WILD);
  const wildState = wilds.length ? h('span') : null;
  /** The wild places share one card: you choose how much time nature gets. */
  const wildCard = () => {
    const [dark, light] = BUILDINGS.WOODLAND.palette;
    return h('article.build.wild', { style: { '--dark': dark, '--light': light } },
      picture('building', 'WOODLAND'),
      h('div', {}, h('h3', {}, 'Wild place'), h('p', {}, 'Nature takes over, also while you are away. Then an animal moves in.'), h('p.effect', {}, wildState)),
      h('div.choices', {}, wilds.map((o) => priceButton(o, h('b', {}, BUILDINGS[o.type].name), h('span', {}, icon('clock'), duration(game.wild.total({ type: o.type, quick: game.wild.isQuick(o.type) }))), h('em', {}, WILD[o.type])))));
  };
  const discount = Math.min(...options.map((o) => o.discount)); // on everything. A single one can have more
  const card = (type, action, own = 0) => {
    const off = Math.round((1 - (1 - own) / (1 - discount)) * 100);
    const { name, about, palette: [dark, light] } = BUILDINGS[type];
    const chance = Math.round(game.wildlife.chance(type) * 100);
    return h('article.build', { style: { '--dark': dark, '--light': light } },
      picture('building', type),
      h('div', {}, h('h3', {}, name), h('p', {}, about),
        h('p.effect', {}, effectOf(type, game), !['PARTNER', 'ADVISOR'].includes(type) && h('span.chance', { title: 'Chance that wildlife shows up' }, icon('photo'), `${chance}%`), off > 0 && h('span.off', {}, `${off}% off`))),
      action);
  };
  const body = outside
    ? [card('PARTNER'), h('h3', {}, 'Found it with'), h('div.row', {}, options.map((o) => { const b = priceButton(o); b.style.cssText = 'flex:1 1 40%;flex-direction:column;gap:3px;min-height:60px'; return b; }))]
    : [wilds.length > 0 && wildCard(), ...options.filter((o) => !(o.type in WILD)).map((o) => card(o.type, priceButton(o), o.discount))];
  refresh();
  return {
    title: 'Let’s build',
    about: outside ? 'Your influence does not reach this land yet.' : discount > 0 ? `${Math.round(discount * 100)}% off, because you freed this tile.` : 'For the tile you stand on.',
    body,
    update() {
      if (walker.tile !== tile || !game.isSite(tile)) app.panels.close();
      else refresh();
    },
  };
}

// ── Activism board ────────────────────────────────────────────────────────

function board(app) {
  const { game } = app;
  const { activismVotes, activismCredits } = game.econ.liberation;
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
    about: 'Do something in real life and earn more.',
    body: [
      h('div.row', {}, amount('VOTES', activismVotes, { sign: true }), amount('CREDITS', activismCredits, { sign: true }), h('span.soft.small', {}, 'per tile')),
      ...cards,
      h('p.soft.small', {}, 'Nobody checks this. It is up to you.'),
    ],
    update() {
      const ready = game.readyNear().length > 0;
      for (const b of done) enable(b, ready);
    },
  };
}

// ── A small pop-up: the rest of a hint, or the answer to a question ───────

function info(app, { title, text, source, fact }) {
  return {
    title,
    brief: true,
    body: [
      h('p', {}, rich(fill(text))),
      source && sourceLine(source),
      h('div.row', {}, fact ? button('More questions', { onclick: () => app.panels.open('data', fact) }) : button('All hints', { onclick: () => app.panels.open('help', 'hints') })),
    ],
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
  const { guardians, atlas } = game;
  const far = (g) => atlas.distance(app.walker.tile, g.tile);
  // One box per kind: the ones you have, and who has the next one for you.
  const vehicles = Object.entries(VEHICLE_KINDS).map(([kind, { name, about }]) => {
    const mine = guardians.mine.filter((id) => VEHICLES[id].kind === kind);
    const [next] = guardians.list.filter((g) => g.kind === kind && !g.claimed).sort((a, b) => far(a) - far(b));
    const choose = (id) => h('button', { type: 'button', 'aria-pressed': String(guardians.look(kind) === id), onclick: ({ currentTarget }) => {
      guardians.choose(id);
      for (const b of currentTarget.parentElement.children) b.setAttribute('aria-pressed', String(b === currentTarget));
    } }, picture('vehicle', id), VEHICLES[id].name);
    return h('div.box', {}, h('div.row', {}, icon(kind), h('b', {}, name)), h('p.small.soft', {}, about),
      mine.length > 0 && h('div.garage', { role: 'group', 'aria-label': name }, mine.map(choose)),
      next && guardianRow(app, next));
  });
  const update = () => {
    for (const { id, b } of trades) {
      const can = game.canTrade(id);
      enable(b, can);
      setText(b.lastChild, can ? 'Trade' : game.econ.trades[id].daily ? 'Tomorrow' : 'Not enough');
    }
  };
  update();
  return {
    title: 'Shop',
    about: 'Nothing here costs real money.',
    body: [
      ...trades.map((t) => t.el),
      h('h3', {}, 'Vehicles'), h('p.small.soft', {}, 'Every region has its own. They all go equally fast.'), ...vehicles,
      h('h3', {}, 'Help for real'),
      h('div.box', {}, h('p', {}, 'FarmKind helps you give to charities that work for farmed animals.'), h('a.btn.gold', { href: DONATE_URL, target: '_blank', rel: 'noopener' }, 'Visit FarmKind')),
    ],
    update,
  };
}

// ── Animals ───────────────────────────────────────────────────────────────

/** @param {{tab?:'rescued'|'codex'}} o */
function animals(app, { tab = 'rescued' } = {}) {
  return {
    title: 'Animals',
    body: tabs([{ id: 'rescued', name: 'Rescued', make: () => rescued(app) }, { id: 'codex', name: 'Codex', make: () => codex(app) }], tab),
  };
}

/** The farmed animals you freed, and your friends among them. */
function rescued(app) {
  const { game } = app;
  const { animals: perFarm, hubAnimals } = game.econ.liberation;
  const fact = FACTS.find((f) => f.when === 'animals');
  return [
    game.days.count > 0 && h('section', {}, h('h3', {}, 'Your friends'), friendRows(app, { menu: 'animals', tab: 'rescued' })),
    h('section', {}, h('h3', {}, 'Everyone you freed'), RESCUED.map((id) => h('div.rescue', {}, picture('animal', id), h('div', {}, h('strong', {}, full(game.rescued[id])), h('p.soft', {}, RESCUED_NAMES[id])))),
      h('p.small.soft', {}, `A farm frees ${plural(perFarm, 'animal')}, an industrial hub ${hubAnimals}.`)),
    h('div.box', {}, h('b', {}, fact.title), h('p', {}, fact.text), sourceLine(fact.source)),
  ];
}

/** The wildlife that comes back, by region. */
function codex(app) {
  const { wildlife } = app.game;
  const totals = wildlife.totals();
  const here = wildlife.regionOf(app.walker.tile).region.id;
  const regions = [...wildlife.regions.values()].filter((a) => a.region.land).sort((a, b) => (b.region.id === here) - (a.region.id === here));
  return [
    h('p', {}, h('b', {}, `${totals.photographed} of ${totals.species} photographed`), `, ${totals.spotted} spotted. Free tiles to spot animals. Build near them, or let a tile grow wild, to photograph them.`),
    ...regions.flatMap(({ region, species, spotted, photographed }) => [
      h('div', {}, h('h3', {}, region.name), h('p.small.soft', {}, `${photographed.size} of ${species.length} photographed. Your influence here: ${wildlife.strength(region.id)}`)),
      h('div.species', {}, species.map((s) => {
        const state = photographed.has(s.id) ? 'photographed' : spotted.has(s.id) ? 'spotted' : 'unknown';
        return h(`figure.${state}`, {}, picture('animal', s.id), state === 'photographed' && h('span.done', {}, icon('check')), h('figcaption', {}, state === 'unknown' ? '???' : s.name, h('span.rarity', {}, state === 'spotted' ? 'needs a photo' : s.rarity)));
      })),
    ]),
  ];
}

// ── Pause and settings ────────────────────────────────────────────────────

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
  const { wild, clock: time } = app.game;
  const next = [...wild.places.values()].filter((p) => !p.guest).sort((a, b) => wild.left(a) - wild.left(b))[0];
  const later = next ? `Your ${BUILDINGS[next.type].name.toLowerCase()} has grown ${moment(time.now() + wild.left(next) * 1000, time.now())}. An animal moves in and waits for you.`
    : wild.places.size ? 'An animal waits for its photo.' : 'Leave a tile to nature. It grows while you are away, and an animal will be waiting.';
  return {
    title: 'Settings',
    about: `Paused. You played ${clock(app.game.playTime)} on this planet.`,
    body: [
      h('div.row', {}, button('Continue', { tone: 'go', icon: 'play', onclick: () => app.panels.close() }), button('Help', { onclick: () => app.panels.open('help') }), button('Main menu', { onclick: () => app.toMenu() })),
      app.game.tutorial.done && h('div.box', {}, h('b', {}, 'Before you go'), h('p', {}, later)),
      app.store.temporary ? h('p.box.warn', {}, 'This browser does not keep saves. Copy your save below before you leave.')
        : forgets() && h('p.box', {}, 'After a week without a visit, this browser deletes your planet. Add the game to your home screen and move your save there.'),
      h('div.box', {}, toggle('sound', 'Sound'), toggle('greet', 'Show Today when I come back'), toggle('shadows', 'Shadows'), h('div.row.between', {}, 'Graphics', quality)),
      h('div.item', {}, h('span.spot.sign', {}, icon('lab')), h('div', {}, h('b', {}, 'Economy lab'), h('p.small.soft', {}, 'Change any number of the game and see what it does.')), button('Open', { 'aria-label': 'Open the Economy lab', onclick: () => app.panels.open('lab') })),
      h('details', {}, h('summary', {}, 'Move your save to another device'), h('div.inside', {},
        button('Copy this save', { icon: 'copy', onclick: (e) => app.copy(app.store.exportText(app.slot) ?? '', e.currentTarget) }), code,
        button('Load pasted save', { onclick: () => {
          if (app.store.importText(app.slot, code.value.trim())) app.resume(app.slot);
          else setText(result, 'That text is not a save of this game.');
        } }), result)),
    ],
  };
}

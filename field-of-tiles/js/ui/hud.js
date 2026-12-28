/** Everything that is always on screen: resources, menu, goal, mission, status, buttons. */
import { h, rich, amount, short, full, plural, setText, show, enable, animate, button } from './dom.js';
import { icon } from './icons.js';
import { situation } from './situation.js';
import { RESOURCES, GUARDIANS } from '../config/content.js';
import { TOTAL_FARM_KM2 } from '../config/facts.js';

const SHOWN_AT_START = ['SIGNUPS', 'PITY'];
/** Changes that show next to the amount. The others already fly in from the world. */
const COUNTED = ['income', 'mission', 'levelup', 'tutorial', 'trade', 'build', 'away', 'goal', 'visit', 'answer', 'meal'];
const NEAR = 12; // steps
const BOUNCE = [{ transform: 'none' }, { transform: 'scale(1.22)', offset: 0.4 }, { transform: 'none' }];
const FLASH = [{ opacity: 0 }, { opacity: 0.95, offset: 0.25 }, { opacity: 0 }];

export class Hud {
  constructor(app) {
    this.app = app;
    const open = (name) => () => app.panels.toggle(name);
    this.chips = {};
    const chips = Object.keys(RESOURCES).map((type) => {
      const value = h('b', {}, '0');
      const sign = h('i', {}, icon(type));
      const el = h(`div.chip.${type.toLowerCase()}`, { title: `${RESOURCES[type].name}: ${RESOURCES[type].about}` }, sign, value);
      this.chips[type] = { el, sign, value, shown: 0, pending: 0 };
      return el;
    });
    this.ringText = h('span');
    this.ring = h('div.ring', {}, this.ringText);
    this.ring.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13.500"/><circle cx="16" cy="16" r="13.500" pathLength="100" stroke-dasharray="0 100"/></svg>');
    this.freedTiles = h('b');
    this.freedArea = h('span');
    this.freed = h('button.freed', { type: 'button', onclick: () => app.globe(true) }, icon('leaf'), this.freedTiles, this.freedArea);
    this.todayCount = h('span.count');
    this.today = h('button.today', { type: 'button', title: 'Today (N)', 'aria-label': 'Today', onclick: open('today') }, icon('today'), h('span', {}, 'Today'), this.todayCount);
    this.rescuedCount = h('span.count');
    this.unread = h('span.count');
    const item = (name, label, key, extra) => h(`button.${name}`, { type: 'button', title: key ? `${label} (${key})` : label, 'aria-label': label, onclick: name === 'globe' ? () => app.globe() : open(name) }, icon(name), extra);
    this.menu = h('nav.menu', { 'aria-label': 'Menus' },
      item('globe', 'Globe and land use data', 'M'), item('codex', 'Animal codex', 'C'), item('rescued', 'Rescued animals', 'R', this.rescuedCount),
      item('shop', 'Shop and vehicles', 'H'), item('lab', 'Economy lab', 'L'), this.help = item('help', 'Help', '?', this.unread), item('settings', 'Pause and settings', 'Esc'));

    // Goal of the tutorial, or the running mission
    this.goalText = h('p', { role: 'status' });
    this.dots = h('div.dots', { 'aria-hidden': 'true' });
    this.goal = h('div.goal', {}, this.goalText, button('Skip', { tone: 'quiet', title: 'Skip the tutorial', onclick: () => app.game.tutorial.skip() }), this.dots);
    this.missionTag = h('span.tag');
    this.missionText = h('span');
    this.missionLeft = h('span.left');
    this.mission = h('div.mission', {}, this.missionTag, this.missionText, this.missionLeft);
    this.notes = h('div.notes', { 'aria-live': 'polite' });

    this.statusText = h('span');
    this.statusBar = h('div.bar');
    this.statusGain = h('span');
    this.status = h('div.status', {}, this.statusText, this.statusBar, this.statusGain);
    this.actions = h('div.actions');

    this.walkText = h('small');
    this.walk = h('button', { type: 'button', title: 'Walk to the next red tile (Q)', onclick: () => app.autoWalk() }, icon('walk'), h('span', {}, 'Auto-walk', this.walkText));
    this.plane = h('button', { type: 'button', title: 'Take off or land (F)', onclick: () => app.fly() }, icon('plane'), h('span', {}, 'Fly'));
    this.corner = h('div.corner', {}, this.walk, this.plane); // hints.js adds the question button
    this.flash = h('div.flash');

    const stats = this.stats = h('div.stats', {}, chips, this.ring, this.freed, this.today);
    const middle = this.middle = h('div.middle', {}, this.goal, this.mission, this.notes);
    // The goal and the messages start below these, however many lines they need.
    new ResizeObserver(() => middle.style.setProperty('--stats', `${stats.offsetHeight}px`)).observe(stats);
    this.el = h('div.hud', {},
      h('div.top', {}, stats, this.menu),
      middle,
      h('div.bottom', {}, this.corner, h('div.centre', {}, this.status, this.actions)), this.flash);
  }

  /** Where the resources, the goal or mission and a message end, in pixels from the top. */
  get edge() {
    return Math.max(this.stats.getBoundingClientRect().bottom, this.middle.getBoundingClientRect().bottom);
  }

  attach(game) {
    this.game = game;
    this.notes.replaceChildren();
    this.signature = '';
    this.goalKey = '';
    this.nearTimer = 0;
    for (const [type, c] of Object.entries(this.chips)) {
      c.shown = game.resources[type];
      c.pending = 0;
      c.seen = false;
      setText(c.value, short(c.shown));
    }
    game.on('resource', (e) => {
      // While a menu is open only the number changes, unless you just traded there.
      if (this.game !== game || (this.app.panels.name && e.reason !== 'trade')) return;
      const c = this.chips[e.type];
      if (e.amount > 0) animate(c.sign, BOUNCE, 220);
      if (COUNTED.includes(e.reason)) c.pending += e.amount;
    });
    game.on('photo', ({ flash }) => {
      if (flash && this.game === game) animate(this.flash, FLASH, 450);
    });
    this.refresh();
  }

  /** A short message under the goal. */
  note(content, { seconds = 5, icon: name = 'check' } = {}) {
    this.#say(h('div.note', {}, icon(name), h('span', {}, content)), seconds, 'append');
  }

  /** Only the title of a hint, so the world stays in view. `read` shows the rest, `missed` is called when nobody asked for it in time. */
  tip(title, read, missed, seconds = 6) {
    const el = h('div.note.tip', {},
      h('button', { type: 'button', onclick: () => { el.remove(); read(); } }, h('span', {}, title), h('em', {}, 'More')),
      h('button', { type: 'button', 'aria-label': 'Close this hint', onclick: () => this.#toHelp(el) }, icon('close')));
    el.over = () => {
      this.#toHelp(el);
      missed?.();
    };
    this.#say(el, seconds, 'prepend');
    return el;
  }

  /** The hint moves to the help button, so you see where to find it again. */
  #toHelp(el) {
    const from = el.getBoundingClientRect(), to = this.help.getBoundingClientRect();
    const copy = el.cloneNode(true);
    el.remove();
    copy.inert = true;
    copy.style.cssText = `position: absolute; left: ${from.left}px; top: ${from.top}px; width: ${from.width}px; max-width: none; animation: none`;
    this.el.append(copy);
    const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.top - from.height / 2;
    animate(copy, [{ transform: 'none', opacity: 1, easing: 'ease-in' }, { transform: `translate(${x}px, ${y}px) scale(.12)`, opacity: 0.6 }], 480, () => {
      copy.remove();
      this.pointToHelp();
    });
  }

  pointToHelp() {
    animate(this.help, BOUNCE, 320);
  }

  /** You see one of them at a time, the last in the list: first the message, then the hint underneath. A new one replaces its own kind. */
  #say(el, seconds, where) {
    [...this.notes.children].find((old) => old.className === el.className)?.remove();
    el.seconds = seconds;
    this.notes[where](el);
  }

  /** Things that only need to be right a few times per second. */
  refresh() {
    const { game } = this;
    const { walker } = this.app;
    const share = game.freed / Math.max(1, game.totalFarms);
    setText(this.freedTiles, plural(game.freed, 'tile') + ' freed');
    setText(this.freedArea, game.freed ? `= ${full(Math.round((share * TOTAL_FARM_KM2) / 1000) * 1000)} km²` : '');
    const total = Object.values(game.rescued).reduce((a, b) => a + b, 0);
    setText(this.rescuedCount, short(total));
    show(this.rescuedCount, total > 0);
    const { unread } = this.app.settings;
    setText(this.unread, String(unread.length));
    show(this.unread, unread.length > 0);
    const learning = !game.tutorial.done;
    for (const type of Object.keys(this.chips)) {
      const c = this.chips[type];
      if (!SHOWN_AT_START.includes(type)) c.seen = c.seen || game.resources[type] > 0 || (type === 'VOTES' && !learning);
      show(c.el, SHOWN_AT_START.includes(type) || Boolean(c.seen));
    }
    show(this.freed, game.freed > 0);
    show(this.today, game.days.count > 0);
    const { waiting } = game.days;
    setText(this.todayCount, String(waiting));
    show(this.todayCount, waiting > 0);
    show(this.walk, !learning);
    this.canAuto = game.resources.PITY >= 1 && !walker.flying && game.nearest(walker.tile, (t) => game.canChange(t), NEAR) !== undefined;
    show(this.plane, game.vehicles.has(GUARDIANS.find((g) => g.reward === 'plane')?.reward));
  }

  update(dt) {
    const { game, app } = this;
    if (!game) return;
    const message = this.notes.lastElementChild;
    // A menu and the globe hide them, so they wait.
    if (message && !app.panels.name && !app.view.rig.globe && (message.seconds -= dt) <= 0) message.over ? message.over() : message.remove();
    this.nearTimer -= dt;
    if (this.nearTimer <= 0) {
      this.nearTimer = 0.25;
      this.refresh();
    }
    for (const [type, c] of Object.entries(this.chips)) {
      const now = game.resources[type];
      if (now !== c.shown) {
        // Count towards the new value instead of jumping.
        const gap = now - c.shown;
        c.shown = Math.abs(gap) < 1 || app.panels.name ? now : c.shown + gap * Math.min(1, dt * 14) + Math.sign(gap) * Math.min(1, Math.abs(gap)) * 0.2;
        if (Math.abs(now - c.shown) < 0.6) c.shown = now;
        setText(c.value, short(Math.round(c.shown)));
      }
      if (c.pending) {
        const el = h(`span.delta${c.pending < 0 ? '.minus' : ''}`, { onanimationend: (e) => e.target.remove() }, `${c.pending > 0 ? '+' : '−'}${short(Math.abs(c.pending))}`);
        c.el.append(el);
        c.pending = 0;
      }
    }

    const earns = Object.keys(game.incomeRates()).length > 0;
    show(this.ring, earns);
    if (earns) {
      const { interval } = game.econ.income;
      const left = Math.max(0, interval - game.incomeTimer);
      setText(this.ringText, String(Math.ceil(left)));
      const done = Math.round((100 * game.incomeTimer) / interval);
      if (done !== this.ringDone) this.ring.querySelector('circle + circle').setAttribute('stroke-dasharray', `${this.ringDone = done} 100`);
      const title = `Income every ${interval} seconds: ${Object.entries(game.payout()).map(([type, n]) => `+${n} ${RESOURCES[type].name.toLowerCase()}`).join(', ')}`;
      if (this.ring.title !== title) this.ring.title = title;
    }

    this.#showGoal(game.tutorial.goal());
    this.#showMission(game.missions.active);
    const { buttons, status } = situation(game, app.walker);
    this.#showActions({ buttons: app.panels.name === 'talk' ? buttons.filter((b) => b.id !== 'talk') : buttons, status });
    setText(this.walkText, app.walker.auto ? 'Stop' : `${short(Math.max(0, game.resources.PITY))} s`);
    this.walk.classList.toggle('on', app.walker.auto);
    enable(this.walk, app.walker.auto || this.canAuto);
    this.plane.classList.toggle('on', app.walker.flying);
    setText(this.plane.lastChild, app.walker.flying ? 'Land' : 'Fly');
  }

  #showGoal(goal) {
    show(this.goal, Boolean(goal));
    const key = goal ? `${goal.step}${goal.text}` : '';
    if (key === this.goalKey) return;
    this.goalKey = key;
    if (!goal) return;
    this.goalText.replaceChildren(...rich(goal.text));
    this.dots.replaceChildren(...Array.from({ length: goal.total }, (_, i) => h(`i${i + 1 < goal.step ? '.on' : i + 1 === goal.step ? '.now' : ''}`)));
  }

  #showMission(m) {
    show(this.mission, Boolean(m));
    if (!m) return;
    const complete = m.doneIn !== undefined;
    this.mission.classList.toggle('complete', complete);
    setText(this.missionTag, complete ? 'DONE' : 'MISSION');
    setText(this.missionText, complete ? 'Completed!' : m.kind === 'BUILD' ? `Build ${m.target} times` : `Clear ${m.target} tiles`);
    setText(this.missionLeft, complete ? `+${m.votes}` : `${m.progress} / ${m.target}`);
  }

  #showActions({ buttons, status }) {
    const signature = buttons.map((b) => `${b.id}${b.label}${b.key}${b.cost?.n}${b.disabled}${b.pulse}`).join('|');
    if (signature !== this.signature) {
      this.signature = signature;
      this.buttons = buttons;
      this.actions.replaceChildren(...buttons.map((b) => h(`button.btn.${b.tone}${b.pulse ? '.pulse' : ''}`, { type: 'button', disabled: b.disabled, onclick: () => this.app.act(b.id) },
        icon(b.icon), h('div', {}, h('span', {}, b.label), b.cost && amount(b.cost.type, b.cost.n, { sign: true }), b.note && h('small', {}, b.note)), h('kbd', { 'aria-hidden': 'true' }, b.key))));
    } else {
      buttons.forEach((b, i) => {
        if (b.note) setText(this.actions.children[i].querySelector('small'), b.note);
      });
    }
    this.current = buttons;
    this.growing = status?.partner; // its label in the world would say the same

    show(this.status, Boolean(status));
    if (!status) {
      this.statusKey = '';
      return;
    }
    const parts = status.steps ? status.total : 1;
    const key = `${status.id}${parts}${status.gain?.type}`;
    if (key !== this.statusKey) {
      this.statusKey = key;
      this.status.classList.toggle('blocked', Boolean(status.blocked));
      this.statusBar.replaceChildren(...Array.from({ length: parts }, () => h('i')));
      this.gainKey = null;
    }
    setText(this.statusText, status.text);
    show(this.statusBar, status.total !== undefined);
    if (status.total !== undefined) {
      [...this.statusBar.children].forEach((el, i) => {
        const fill = status.steps ? (i < status.value ? 100 : 0) : Math.round((100 * status.value) / status.total);
        el.style.setProperty('--fill', `${fill}%`);
      });
    }
    const gain = status.gain ? `${status.gain.type}${status.gain.n}` : '';
    if (gain !== this.gainKey) {
      this.gainKey = gain;
      this.statusGain.replaceChildren(...(status.gain ? [amount(status.gain.type, status.gain.n, { sign: true })] : []));
    }
  }
}

/** Puts everything together, and draws. */
import { Director } from './director.js';
import { settle } from './play/planet.js';
import { Stage } from './play/stage.js';
import { Game } from './sim/game.js';
import { load, loadSettings, saveSettings } from './sim/save.js';
import { Hud } from './ui/hud.js';
import { Inside } from './ui/inside.js';
import { Sheets } from './ui/sheets.js';
import { Sound } from './ui/sound.js';
import { World } from './view/world.js';

const canvas = document.getElementById('world'), root = document.getElementById('ui'), boot = document.getElementById('boot');
const asked = new URLSearchParams(location.search);

const settings = loadSettings();
settings.calm ??= matchMedia('(prefers-reduced-motion: reduce)').matches;
const game = new Game({ saved: load() }), world = new World(canvas), sound = new Sound();

/** Buttons go to the director, which comes later. */
let director = null;
const to = (name) => (...args) => director[name](...args);
const hud = new Hud(root, {
  ...Object.fromEntries(['roll', 'hold', 'times', 'leap', 'friends', 'build', 'today', 'menu', 'truck', 'sanctuary', 'planets', 'about'].map((name) => [name, to(name)])),
  arrive: (name, i) => (name === 'hearts' ? sound.heart(i) : i === 0 && sound.dice()),
});
const inside = new Inside(root), sheets = new Sheets(root, { portraits: world.portraits, tap: () => sound.tap(), makeRoom: (...parts) => world.view.makeRoom(...parts) });
const stage = new Stage({ game, world, hud, sheets, inside, sound, settings, root });
director = new Director(stage);

/** A setting changed, or all of them are new. */
stage.change = () => {
  sound.on = settings.sound;
  stage.calm = hud.calm = settings.calm;
  document.body.classList.toggle('calm', settings.calm);
  saveSettings(settings);
};
stage.change();

// ── The picture ───────────────────────────────────────────────────────────

/**
 * Is this device fast enough? If not, the picture gets a bit less sharp, step by step. If that does not help at all, it
 * is the phone that goes slow to save its battery, and the picture gets sharp again.
 */
const pace = { slow: 1 / 42, frames: 45, count: -60, sum: 0, first: 0, done: false };
function measure(seconds) {
  if (pace.done || seconds > 0.25 || ++pace.count <= 0) return;
  pace.sum += seconds;
  if (pace.count < pace.frames) return;
  const average = pace.sum / pace.count;
  Object.assign(pace, { count: 0, sum: 0 });
  if (average < pace.slow) return;
  pace.first ||= average;
  if (world.slower()) pace.count = -30;
  else {
    pace.done = true;
    if (average > pace.first * 0.85) world.setPace(1);
  }
}

function tick(seconds) {
  const dt = Math.min(0.05, seconds) * director.speed;
  world.update(dt);
  director.update(dt);
  hud.update(seconds);
  world.render();
}
let last = 0, titled = true, byHand = false, stirred = 0, sized = false;
function frame(now) {
  requestAnimationFrame(frame);
  if (byHand) return;
  const seconds = (now - last) / 1000;
  if (titled || director.busy || pointer.id !== null || world.motions.list.size) stirred = now;
  // Sixty pictures a second are enough on a screen that can do 120. While nothing happens, half of that: it saves the battery.
  const calm = now - stirred > 4000;
  if (!sized && seconds < (calm ? 1 / 38 : 1 / 95)) return;
  last = now;
  sized = false;
  if (!calm) measure(seconds);
  tick(seconds);
}

// ── Fingers, mouse and keys ───────────────────────────────────────────────

const ROLLS = 120; // units, for a finger over the whole screen
const pointer = { id: null };
canvas.addEventListener('pointerdown', (event) => {
  if (pointer.id !== null) return;
  const { pointerId: id, clientX: x, clientY: y, timeStamp: at } = event, { yaw, pitch } = world.view.drag;
  Object.assign(pointer, { id, x, y, at, yaw, pitch, last: y, far: 0 });
  canvas.setPointerCapture(event.pointerId);
  director.held = true;
});
canvas.addEventListener('pointermove', (event) => {
  if (event.pointerId !== pointer.id) return;
  const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y, moved = event.clientY - pointer.last, { drag } = world.view;
  pointer.far = Math.max(pointer.far, Math.hypot(dx, dy));
  if (pointer.far < 8) return;
  pointer.last = event.clientY;
  drag.held = true;
  // A whole planet turns with your finger.
  if (world.view.far) {
    world.view.spin += (moved / window.innerHeight) * ROLLS;
    return;
  }
  drag.yaw = pointer.yaw - (dx / window.innerWidth) * 2.6;
  drag.pitch = Math.max(-0.35, Math.min(0.6, pointer.pitch + (dy / window.innerHeight) * 1.6));
});
for (const type of ['pointerup', 'pointercancel']) {
  canvas.addEventListener(type, (event) => {
    if (event.pointerId !== pointer.id) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    if (type === 'pointerup' && pointer.far < 8 && event.timeStamp - pointer.at < 400) director.touch(event.clientX, event.clientY);
    else if (type === 'pointerup' && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) director.swipe(-Math.sign(dx));
    pointer.id = null;
    world.view.drag.held = director.held = false;
  });
}
window.addEventListener('keydown', (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || titled || sheets.busy || world.inside) return;
  const move = { ' ': 'roll', Enter: 'roll', b: 'build', f: 'friends', t: 'today', l: 'leap' }[event.key];
  if (!move || (document.activeElement !== document.body && (event.key === ' ' || event.key === 'Enter'))) return;
  event.preventDefault();
  director[move]();
});

function resize() {
  sized = true; // the canvas is empty now, so the next picture cannot wait
  world.resize();
  inside.place(world.shed.places);
  hud.place();
  sheets.place();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

let left = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    left = Date.now();
    if (!titled) stage.save();
  } else if (!titled && Date.now() - left > 60e3) director.back();
  last = performance.now();
});

// ── The title ─────────────────────────────────────────────────────────────

settle(stage);
world.view.to({ kind: 'ball' }, 0);
director.trip.face();
world.update(0.001);
await world.prepare();
world.render();
requestAnimationFrame((now) => {
  last = now;
  frame(now);
});

boot.classList.add('leaves');
setTimeout(() => boot.remove(), 700);
director.open(() => (titled = false));

/** For testing: frames by hand, so it also runs where the browser draws nothing. */
if (asked.has('debug')) {
  const late = () => new Promise((done) => setTimeout(done, 0));
  window.debug = {
    game, world, hud, sheets, stage, director, inside, settings, tick, begin: () => stage.trip.space.go.click(),
    hand: (on) => (byHand = on),
    /** @param {number} seconds of the game */
    play: async (seconds, dt = 1 / 30) => {
      byHand = true;
      for (let t = 0; t < seconds; t += dt) {
        tick(dt);
        await late();
      }
      // What the style sheets move is there at once.
      for (const one of document.getAnimations()) if (one.effect.getComputedTiming().iterations !== Infinity) one.finish();
    },
  };
}

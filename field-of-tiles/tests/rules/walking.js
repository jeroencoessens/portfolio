/** How you move over the planet. */
import { SOLID } from '../../js/config/buildings.js';
import { UNITY_ECONOMY } from '../../js/config/economy.js';
import { STATE } from '../../js/sim/planet/states.js';
import { Walker } from '../../js/sim/player/walker.js';
import { equal, near, ok, sphere, newGame, saved, walk, gap } from '../kit.js';

export const tests = [
  ['Walking speeds, vehicles and paddling', () => {
    const g = newGame();
    const m = UNITY_ECONOMY.movement;
    const speed = (w, input, seconds = 3) => {
      walk(g, w, 1, input);
      const before = w.walked;
      walk(g, w, seconds, input);
      return (w.walked - before) / seconds;
    };
    const plain = g.nearest(g.tutorial.home, (t) => sphere.within(t, 7).every((n) => g.isLand(n) && !g.solidAt(n)), 90);
    const w = new Walker(g, plain);
    near(speed(w, { x: 0, y: 1, slow: true }), m.walk, 0.05, 'walk');
    w.place(plain);
    near(speed(w, { x: 0, y: 1 }), m.sprint, 0.05, 'normal pace');
    w.place(plain);
    near(speed(w, { x: 0, y: 1, boost: true }, 1), m.farSprint, 0.1, 'sprint');
    g.vehicles.add('bus');
    w.place(plain);
    near(speed(w, { x: 0, y: 1, boost: true }, 0.5), m.farSprint * m.bus, 0.2, 'bus');
    w.flying = true;
    near(speed(w, { x: 0, y: 1 }), m.farSprint * m.plane, 0.1, 'plane');
    w.flying = false;
    const ocean = sphere.tileAtLatLon(30, -40);
    w.place(ocean);
    near(speed(w, { x: 1, y: 0 }), m.walk, 0.05, 'raft');
    g.vehicles.add('boat');
    near(speed(w, { x: 1, y: 0 }), m.sprint * m.boat, 0.1, 'boat');
  }],

  ['You walk around solid buildings and never get stuck', () => {
    const g = newGame();
    const c = sphere.centers;
    let tried = 0;
    for (const hub of [...g.state.keys()].filter((t) => g.isHub(t)).slice(0, 80)) {
      const free = (t) => t === hub || !g.solidAt(t);
      const sides = sphere.neighboursOf(hub);
      if (!sides.every(free)) continue; // two solid tiles in a row may really block the way
      if (tried++ % 2) g.state[hub] = STATE.FREED; // the halls stay
      const w = new Walker(g, sides[0]);
      const from = w.up;
      const beyond = [0, 1, 2].map((k) => 2 * c[hub * 3 + k] - from[k]);
      let closest = Infinity, left = Infinity;
      for (let i = 0; i < 360 && left > 1; i++) {
        const to = beyond.map((v, k) => (v - w.up[k]) * sphere.radius);
        left = Math.hypot(...to);
        const d = (a) => a[0] * to[0] + a[1] * to[1] + a[2] * to[2];
        w.update(1 / 60, { x: d(w.right), y: d(w.forward) });
        closest = Math.min(closest, gap(w, hub));
      }
      ok(closest > SOLID.hub - 0.35, `walked into hub ${hub}: ${closest.toFixed(2)}`);
      ok(left <= 1, `stuck at hub ${hub}, ${left.toFixed(1)} to go`);
    }
    ok(tried > 20, `only ${tried} hubs tried`);
  }],

  ['Auto-walk wins farms on its own and stops without insight', () => {
    const g = newGame();
    const partner = [...g.partners.values()][0];
    for (let i = 0; i < 3; i++) g.partners.grow(partner);
    g.resources.PITY = 60;
    const w = new Walker(g, partner.tile); // starts inside a solid building
    ok(w.startAuto(), 'auto-walk starts');
    walk(g, w, 0.2);
    equal(g.resources.PITY, 59, 'the first second is paid up front');
    let ready = 0;
    g.on('ready', () => ready++);
    walk(g, w, 45);
    ok(ready >= 5, `won ${ready} farms in 45 seconds`);
    walk(g, w, 200);
    equal(w.auto, false, 'still walking');
    ok(g.resources.PITY >= 0 && g.resources.PITY < 60, `pity ${g.resources.PITY}`);
  }],

  ['North stays at the top of the screen, except when you turn the camera yourself', () => {
    const g = newGame();
    const w = new Walker(g, sphere.tileAtLatLon(62, 40));
    const north = () => [-w.up[0] * w.up[1], 1 - w.up[1] ** 2, -w.up[2] * w.up[1]];
    const off = () => {
      const way = north(), along = (v) => v[0] * way[0] + v[1] * way[1] + v[2] * way[2];
      return Math.abs(Math.atan2(along(w.right), along(w.forward)));
    };
    walk(g, w, 25, { x: 1, y: 0, boost: true });
    ok(off() < 0.03, `${off()} after a walk to the east`);
    w.face(sphere.centerOf(sphere.neighboursOf(w.tile)[2]));
    ok(off() < 0.03, 'you meet somebody');
    w.turn(2);
    walk(g, w, 0.5, { x: 0, y: 0, turning: true });
    near(off(), 2, 0.03, 'you hold the camera');
    walk(g, w, 3);
    near(off(), 0, 0.001, 'you let go');

    let turned = 0;
    w.place(sphere.tileAtLatLon(87, 10));
    for (let i = 0; i < 1500; i++) {
      const before = w.forward;
      walk(g, w, 1 / 60, { x: 0, y: 1 });
      turned += Math.acos(Math.min(1, before[0] * w.forward[0] + before[1] * w.forward[1] + before[2] * w.forward[2]));
    }
    ok(turned < 9, `turned ${turned} around the pole`);

    w.northUp = false;
    w.place(sphere.tileAtLatLon(48, 16));
    w.turn(1);
    walk(g, w, 3);
    near(off(), 1, 0.001, 'a camera that is free');
    w.face(sphere.centerOf(sphere.neighboursOf(w.tile)[1]));
    near(w.facing, 0.5, 0.001, 'and looks over your shoulder at who you meet');
  }],

  ['You land next to somebody, on free land', () => {
    const g = newGame();
    const w = new Walker(g, g.tutorial.home);
    let beside = 0;
    for (const { tile } of g.talks.farmers) {
      const at = sphere.centerOf(tile);
      if (!w.meet(tile, at)) continue; // an island: trip.js finds another place
      beside++;
      ok(g.isLand(w.tile) && !g.solidAt(w.tile), `${tile}: no room`);
      near(gap(w, tile), 2.35, 0.1, `${tile}: distance`);
    }
    ok(beside > g.talks.farmers.length / 2, `${beside} of ${g.talks.farmers.length}`);
  }],

  ['A walker returns to the exact spot', () => {
    const g = newGame();
    const w = new Walker(g, g.tutorial.home);
    walk(g, w, 2.3, { x: 0.6, y: 0.8 });
    const other = new Walker(g, 0);
    other.load(saved(w));
    equal(other.tile, w.tile, 'tile');
    near(Math.hypot(...other.up.map((v, i) => v - w.up[i])) * sphere.radius, 0, 0.01, 'distance');
    near(Math.hypot(...other.forward.map((v, i) => v - w.forward[i])), 0, 0.001, 'direction');
    other.load({ up: [null], forward: 3 });
    equal(other.tile, w.tile, 'broken data is ignored');
    other.load({ up: [0, 0, 1], north: [0, 1, 0] });
    equal(other.forward, [0, 1, 0], 'a save from before');
  }],
];

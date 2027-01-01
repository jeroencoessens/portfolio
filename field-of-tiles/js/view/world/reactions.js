/** What the world shows when something happens in the game. */
import * as THREE from 'three';
import { REGIONS } from '../../config/regions.js';
import { RESOURCES } from '../../config/resources.js';
import { TILES } from '../../config/look.js';
import { EFFECTS } from './effects.js';
import { SHAPE } from './particles.js';

/** Resources from these sources fly to the player. */
const GATHERED = new Set(['gather', 'learn', 'liberate', 'wild', 'talk']);
const RING = 12; // units that colours run when a tile is freed
const REGION = 60; // units that light runs over a region with a new law
const REACH_SPARKS = 140; // tiles that sparkle when a Partner reaches further
const SIGHT = 9; // steps in which you see that your buildings got better
/** Seconds per tile for what spreads over the land. */
const SPREAD = { word: 0.06, freedom: 0.13, green: 0.2, reach: 0.12, better: 0.1, open: 0.25 };

/** @param {import('../scene.js').WorldView} view @param {import('../../sim/game.js').Game} game */
export function react(view, game) {
  const { characters, creatures, ground, life, markers, particles, place, planet, player, props, rig, sphere } = view;
  const burst = (tile, height, effect) => particles.burst(place.position(tile, height), effect);
  const shake = (power) => { rig.shake = Math.max(rig.shake, power); };
  /** Seconds before something that spreads from one tile arrives at another. */
  const spreading = (from, to, perStep) => sphere.steps(from, to) * perStep;
  /** What happens on several tiles at once runs outwards from the first. */
  const arrive = (from, tile, perStep, run) =>
    (tile === from ? run() : view.after(spreading(from, tile, perStep), run));

  const reactions = {
    resource({ type, amount, tile, reason }) {
      if (tile < 0 || amount <= 0 || !GATHERED.has(reason) || !game.levels.has(type)) return;
      const insight = type === 'PITY';
      const n = Math.min(4, 1 + Math.floor(Math.log2(amount)));
      for (let i = 0; i < n; i++) {
        const from = place.position(tile, 0.3).addScaledVector(new THREE.Vector3().randomDirection(), 0.8);
        particles.fly(from, view.chest, {
          color: RESOURCES[type].color,
          shape: insight ? SHAPE.STAR : SHAPE.SQUARE,
          size: 0.36,
          life: 0.4 + i * 0.07,
          arc: 1.3,
        });
      }
    },
    /** The farms around you hear it too. */
    heard({ tile, steps }) {
      planet.ring(place.position(tile), RESOURCES.SIGNUPS.color, (steps + 0.5) * sphere.spacing * sphere.radius, 0.55);
    },
    worked({ tile, from }) {
      const first = tile === from;
      arrive(from, tile, SPREAD.word, () => {
        props.touch(tile);
        props.pop(tile);
        burst(tile, 0.2, first ? EFFECTS.worked : EFFECTS.heard);
      });
      if (first) shake(0.06);
    },
    ready({ tile, from }) {
      arrive(from, tile, SPREAD.word, () => {
        props.touch(tile);
        ground.repaint(tile);
        burst(tile, 0.6, EFFECTS.ready);
      });
      shake(0.14);
    },
    freed({ tile, from, animal, amount }) {
      const first = tile === from;
      arrive(from, tile, SPREAD.freedom, () => {
        const healed = ground.heal(tile);
        life.refresh();
        view.findChimneys();
        props.touch(tile);
        creatures.release(tile, animal, amount);
        burst(tile, 0.8, first ? EFFECTS.freed : EFFECTS.freedToo);
        burst(tile, 0.8, EFFECTS.love);
        for (const t of healed) {
          view.after(spreading(tile, t, SPREAD.green), () => {
            ground.repaint(t);
            props.touch(t);
            props.pop(t);
            burst(t, 0.1, EFFECTS.healed);
          });
        }
      });
      if (!first) return;
      planet.ring(place.position(tile), TILES.partner, RING);
      shake(0.2);
      player.celebrate();
    },
    built({ tile }) {
      ground.repaint(tile, 1);
      props.touch(tile);
      burst(tile, 0.1, EFFECTS.dust);
      view.after(0.7, () => burst(tile, 1.2, EFFECTS.built));
      shake(0.12);
      player.celebrate();
    },
    improved({ type }) {
      for (const t of sphere.within(game.here, SIGHT).filter((t) => game.buildings.typeAt(t) === type)) {
        view.after(spreading(game.here, t, SPREAD.better), () => {
          props.pop(t);
          burst(t, 1.2, EFFECTS.built);
        });
      }
    },
    grown({ tile }) {
      props.touch(tile);
      burst(tile, 0.6, EFFECTS.grown);
    },
    /** The camera steps back first, then the new land lights up. */
    reach({ partner, tiles }) {
      const grew = partner.reach > game.econ.partner.startReach;
      const wait = grew ? 0.5 : 0, factories = tiles.filter((t) => game.isHub(t) && game.farms.canChange(t));
      view.after(wait, () => {
        ground.repaintAll(tiles.filter((t) => !factories.includes(t)));
        markers.reachChanged();
        if (grew) markers.light(tiles, view.time);
      });
      for (const t of tiles.slice(0, REACH_SPARKS)) {
        view.after(wait + spreading(partner.tile, t, SPREAD.reach), () => burst(t, 0.1, EFFECTS.reached));
      }
      for (const t of factories) { // from dark to bright, one after another
        view.after(wait + spreading(partner.tile, t, SPREAD.open), () => {
          ground.repaint(t);
          props.pop(t);
          burst(t, 0.4, EFFECTS.opened);
        });
      }
    },
    invest({ partner }) {
      const to = place.position(partner.tile, 1.3);
      particles.fly(view.chest.clone(), to, {
        color: RESOURCES[partner.resource].color,
        shape: SHAPE.SQUARE,
        size: 0.34,
        life: 0.32,
        arc: 0.9,
        done: () => particles.burst(to, EFFECTS.invested),
      });
    },
    levelup({ partner }) {
      props.touch(partner.tile);
      props.pop(partner.tile);
      [EFFECTS.levelUp, EFFECTS.levelUpStars, EFFECTS.levelUp].forEach((effect, i) => {
        view.after(i * 0.22, () => burst(partner.tile, 2, effect));
      });
      shake(0.18);
      player.celebrate();
      creatures.refresh(); // a new resident
    },
    promoted({ partner }) {
      props.touch(partner.tile);
      burst(partner.tile, 2.4, EFFECTS.promoted);
    },
    law({ region, id }) {
      const { lat, lon } = REGIONS.find((r) => r.id === region);
      planet.ring(place.position(sphere.tileAtLatLon(lat, lon)), RESOURCES.VOTES.color, REGION);
      if (id === 'hubs') ground.repaintAll(game.regions.tiles[region]);
    },
    subject: ({ subject }) => creatures.setSubject(subject),
    photo({ tile, wild }) {
      const at = wild ? place.position(tile, 0.8) : creatures.subjectPosition(0.8);
      if (at) particles.burst(at, EFFECTS.photo);
      if (!wild) creatures.setSubject(null);
    },
    talked({ who }) {
      characters.cheer(who);
      burst(who.tile, 2.4, EFFECTS.talked);
    },
    guardian: ({ guardian }) => burst(guardian.tile, 2, EFFECTS.guardian),
    request: () => player.celebrate(),
    daydone() {
      for (const delay of [0, 0.3, 0.6]) view.after(delay, () => burst(game.here, 2.4, EFFECTS.guardian));
      player.celebrate();
    },
  };
  for (const [type, run] of Object.entries(reactions)) {
    game.on(type, (event) => { if (view.game === game) run(event); });
  }
}

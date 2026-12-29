/** What the world shows when something happens in the game. */
import * as THREE from 'three';
import { RESOURCES } from '../config/content.js';
import { TILES } from '../config/look.js';
import { EFFECTS } from './effects.js';
import { SHAPE } from './particles.js';

/** Resources from these sources fly to the player. */
const GATHERED = new Set(['gather', 'pity', 'peace', 'liberate', 'action', 'wild', 'talk']);
const RING = 12; // units that colours run when a tile is freed
const REACH_SPARKS = 140; // tiles that sparkle when a Partner reaches further

/** @param {import('./scene.js').WorldView} view @param {import('../sim/game.js').Game} game */
export function react(view, game) {
  const { characters, creatures, ground, life, markers, particles, place, planet, player, props, rig, sphere } = view;
  const burst = (tile, height, effect) => particles.burst(place.position(tile, height), effect);
  const shake = (power) => { rig.shake = Math.max(rig.shake, power); };
  /** Seconds before something that spreads from one tile arrives at another. */
  const spreading = (from, to, perStep) => sphere.steps(from, to) * perStep;

  const reactions = {
    resource({ type, amount, tile, reason }) {
      if (tile < 0 || amount <= 0 || !GATHERED.has(reason)) return;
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
    worked({ tile }) {
      props.touch(tile);
      burst(tile, 0.2, EFFECTS.worked);
      shake(0.06);
    },
    ready({ tile }) {
      props.touch(tile);
      ground.repaint(tile);
      burst(tile, 0.6, EFFECTS.ready);
      shake(0.14);
    },
    freed({ tile, animal, amount }) {
      const healed = ground.freed(tile);
      life.refresh();
      props.touch(tile);
      creatures.release(tile, animal, amount);
      burst(tile, 0.8, EFFECTS.freed);
      burst(tile, 0.8, EFFECTS.love);
      planet.ring(place.position(tile), TILES.partner, RING);
      shake(0.2);
      player.celebrate();
      for (const t of healed) {
        view.after(spreading(tile, t, 0.2), () => {
          ground.repaint(t);
          burst(t, 0.1, EFFECTS.healed);
        });
      }
    },
    built({ tile }) {
      ground.repaint(tile, 1);
      props.touch(tile);
      burst(tile, 0.1, EFFECTS.dust);
      view.after(0.7, () => burst(tile, 1.2, EFFECTS.built));
      shake(0.12);
      player.celebrate();
    },
    grown({ tile }) {
      props.touch(tile);
      burst(tile, 0.6, EFFECTS.grown);
    },
    /** The camera steps back first, then the new land lights up. */
    reach({ partner, tiles }) {
      const grew = partner.reach > game.econ.partner.startReach;
      const wait = grew ? 0.5 : 0;
      view.after(wait, () => {
        ground.repaintAll(tiles);
        markers.reachChanged();
        if (grew) markers.light(tiles, view.time);
      });
      for (const t of tiles.slice(0, REACH_SPARKS)) {
        view.after(wait + spreading(partner.tile, t, 0.12), () => burst(t, 0.1, EFFECTS.reached));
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
      [EFFECTS.levelUp, EFFECTS.levelUpStars, EFFECTS.levelUp].forEach((effect, i) => {
        view.after(i * 0.22, () => burst(partner.tile, 2, effect));
      });
      shake(0.18);
      player.celebrate();
      creatures.refresh(); // a new resident
    },
    promoted({ partner }) {
      props.touch(partner.tile);
      ground.repaint(partner.tile, partner.reach);
      burst(partner.tile, 2.4, EFFECTS.promoted);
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
  };
  for (const [type, run] of Object.entries(reactions)) {
    game.on(type, (event) => { if (view.game === game) run(event); });
  }
}

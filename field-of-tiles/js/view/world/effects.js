/** Particles for everything that happens. The values are explained at `burst` in particles.js. */
import { SHAPE } from './particles.js';

const { SQUARE, HEART, STAR, PUFF } = SHAPE;
const CONFETTI = ['#7dff4a', '#ffd23a', '#be7ad6', '#4fb3ff', '#ff6b7a', '#ffffff'];

export const EFFECTS = {
  // Winning over a farm
  worked: {
    count: 7, colors: ['#9c5a3a', '#c98a5a', '#ffd9a8'], size: 0.16, up: 2.6, out: 1.8, gravity: 7, spread: 1.2,
    life: 0.6, shape: SQUARE,
  },
  heard: { count: 3, colors: ['#7cc4ff', '#ffffff'], size: 0.2, up: 2.2, out: 0.8, gravity: 3, spread: 1, life: 0.6 },
  ready: {
    count: 26, colors: ['#be7ad6', '#f3c9ff', '#ffffff'], size: 0.34, up: 3.4, out: 3, gravity: 4, spread: 1,
    life: 0.95, shape: STAR,
  },
  freed: {
    count: 60, colors: CONFETTI, size: 0.24, up: 6.5, out: 3.6, gravity: 7, spread: 1.1, life: 1.5, drag: 0.8,
    shape: SQUARE,
  },
  love: {
    count: 10, colors: ['#ff6b8a', '#ff9db0'], size: 0.42, up: 2.4, out: 1.6, spread: 1, life: 1.5, shape: HEART,
  },
  healed: { count: 5, colors: ['#8fe35a', '#d6f58a'], size: 0.2, up: 1.6, out: 0.6, spread: 1.3, life: 0.8 },

  // Building and growing
  dust: {
    count: 26, colors: ['#e9e0cd', '#cdbf9f', '#ffffff'], size: 0.65, up: 0.9, out: 3.4, spread: 0.8, life: 0.8,
    grow: 1, alpha: 0.75, drag: 2.5, shape: PUFF,
  },
  built: {
    count: 18, colors: ['#ffd23a', '#fff3b0'], size: 0.28, up: 2.8, out: 2.6, gravity: 3, spread: 0.8, life: 0.9,
    shape: STAR,
  },
  grown: {
    count: 34, colors: ['#8fe35a', '#d6f58a', '#ffffff'], size: 0.32, up: 3, out: 2.6, gravity: 2, spread: 1.3,
    life: 1.3, shape: STAR,
  },

  // Partners
  reached: { count: 3, colors: ['#ffd23a', '#fff0a0'], size: 0.26, up: 2, out: 0.4, spread: 1.2, life: 0.8 },
  opened: { count: 16, colors: ['#ff5a5f', '#ffb3b0', '#ffffff'], size: 0.3, up: 3, out: 2.6, gravity: 4, life: 0.9 },
  invested: { count: 2, colors: ['#ffffff', '#ffe58a'], size: 0.16, up: 1.2, out: 1, life: 0.35 },
  levelUp: { count: 26, colors: CONFETTI, size: 0.26, up: 5, out: 4, gravity: 5, life: 1.2, shape: SQUARE },
  promoted: {
    count: 40, colors: ['#8f64d8', '#ffd23a', '#ffffff'], size: 0.34, up: 5, out: 3.6, gravity: 5, life: 1.3,
    shape: STAR,
  },

  // Meetings
  photo: {
    count: 20, colors: ['#ffffff', '#ffe58a', '#9fd8ff'], size: 0.32, up: 2.6, out: 2.4, gravity: 2, life: 0.9,
    shape: STAR,
  },
  talked: {
    count: 16, colors: ['#ff6b8a', '#ff9db0', '#ffd23a'], size: 0.42, up: 2.6, out: 1.8, spread: 0.9, life: 1.6,
    shape: HEART,
  },
  guardian: { count: 50, colors: CONFETTI, size: 0.3, up: 6, out: 4, gravity: 6, life: 1.6, shape: STAR },

  // Behind the player
  splash: {
    count: 5, colors: ['#ffffff', '#9fd8ff'], size: 0.3, up: 1.6, out: 1.1, gravity: 5, life: 0.6, shape: PUFF,
  },
  vapour: {
    count: 2, colors: ['#ffffff'], size: 0.6, up: 0, out: 0.3, life: 0.9, alpha: 0.5, grow: 1, shape: PUFF,
  },
  running: {
    count: 4, colors: ['#ffe7b0', '#efe6d0'], size: 0.5, up: 0.7, out: 0.8, life: 0.7, alpha: 0.6, grow: 1, shape: PUFF,
  },
  walking: {
    count: 2, colors: ['#e6e8df', '#f7f4e8'], size: 0.36, up: 0.5, out: 0.4, life: 0.6, alpha: 0.55, grow: 1,
    shape: PUFF,
  },

  smoke: {
    count: 1, colors: ['#8d8886', '#6f6b69'], size: 0.55, up: 0.9, out: 0.25, life: 2.6, alpha: 0.5, grow: 2.2,
    drag: 0.4, shape: PUFF,
  },
};
EFFECTS.levelUpStars = { ...EFFECTS.levelUp, shape: STAR };
EFFECTS.freedToo = { ...EFFECTS.freed, count: 18 };

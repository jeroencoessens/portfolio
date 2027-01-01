/** Colours and pieces that more than one model uses. */

export const WOOD = '#9c5a3a', WOOD_DARK = '#7a4530', WINDOW = '#bfe0f2';
// At night.
export const HOME = '#ffbd5c';

export function house(s, x, z, turn, wall, roof, size = 1) {
  const c = Math.cos(turn), n = Math.sin(turn);
  const at = (dx, y, dz) => ({
    at: [x + (dx * c + dz * n) * size, y * size, z + (-dx * n + dz * c) * size], turn: [0, turn, 0], size,
  });
  s.next([x, 0, z])
    .box(0.8, 0.52, 0.66, wall, at(0, 0, 0))
    .roof(0.98, 0.42, 0.8, roof, at(0, 0.52, 0))
    .box(0.16, 0.3, 0.03, WOOD_DARK, at(0, 0, 0.34))
    .box(0.13, 0.14, 0.03, WINDOW, { ...at(0.25, 0.24, 0.34), glow: HOME })
    .box(0.13, 0.14, 0.03, WINDOW, { ...at(-0.25, 0.24, 0.34), glow: HOME })
    .box(0.13, 0.14, 0.03, WINDOW, { ...at(0, 0.24, -0.34), glow: HOME })
    .box(0.12, 0.3, 0.12, roof, at(0.24, 0.66, -0.12))
    .lamp(at(0.13, 0.36, 0.38).at, { size: 0.045 * size, pool: 2.8 * size });
}

/** A street lamp. */
export const post = (s, x, z, { h = 0.8, pool = 4 } = {}) => s
  .tube(0.022, 0.032, h, '#5b5047', { at: [x, 0, z], sides: 5 })
  .lamp([x, h + 0.05, z], { size: 0.075, pool });

/** Little lamps on a line between two points. */
export function string(s, from, to, count, colors = [undefined]) {
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), sag = Math.sin(t * Math.PI) * 0.16;
    const [x, y, z] = from.map((v, k) => v + (to[k] - v) * t);
    s.lamp([x, y - sag, z], { size: 0.04, color: colors[i % colors.length] });
  }
}

/** Plants that duck for the player, from a list of [x, z, height]. */
export const trees = (s, places, color) => places.forEach(([x, z, h]) => s.next([x, 0, z], true).tree(x, z, h, color));
export const firs = (s, places) => places.forEach(([x, z, h]) => s.next([x, 0, z], true).fir(x, z, h));
/** Tall grass of one height, from a list of [x, z]. */
export const tufts = (s, places, h, color) =>
  places.forEach(([x, z]) => s.next([x, 0, z], true).spikes(x, z, h, color));

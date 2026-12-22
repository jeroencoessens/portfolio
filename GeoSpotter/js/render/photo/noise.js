// Seeded luck and smooth noise for the photo scene, so a spawn always gets the same picture.

export const TAU = Math.PI * 2;

/** Seeded random numbers 0…1 (the Unity app's PhotoRandom). */
export function seeded(seed) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** 0 at a, 1 at b, eased in between. */
export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** x modulo n, never negative. */
export const repeat = (x, n) => x - Math.floor(x / n) * n;

/** Smooth 2D gradient noise, about 0…1 (like Unity's Mathf.PerlinNoise). Used once, when meshes are built. */
export const perlin = (() => {
  const rnd = seeded(1234);
  const p = new Uint8Array(512);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const grad = (h, x, y) => ((h & 1 ? -x : x) + (h & 2 ? -y : y)) * (h & 4 ? 0.5 : 1);
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = fade(x);
    const v = fade(y);
    const a = p[X] + Y;
    const b = p[X + 1] + Y;
    const n = (1 - v) * ((1 - u) * grad(p[a], x, y) + u * grad(p[b], x - 1, y)) + v * ((1 - u) * grad(p[a + 1], x, y - 1) + u * grad(p[b + 1], x - 1, y - 1));
    return Math.min(1, Math.max(0, 0.5 + n * 0.75));
  };
})();

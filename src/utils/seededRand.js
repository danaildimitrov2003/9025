/**
 * Seeded pseudo-random number generator.
 * Returns a stable float in [0, 1) for a given seed.
 * Same seed always produces the same value — no re-randomization on re-render.
 */
export function seededRand(seed) {
  const x = Math.sin(seed + 1.618) * 10000;
  return x - Math.floor(x);
}

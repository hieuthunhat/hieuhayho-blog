/** Park–Miller minimal standard generator: the same seed always gives the same drawing. */
export function makeRng(seed: number) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  /** Uniform jitter in [-a, a]. */
  const jr = (a: number) => (rnd() * 2 - 1) * a;
  return { rnd, jr };
}

/** Seeds that people offer to one another. All of it is made up. */

/** The seeds that somebody can still ask for. */
export function free(seeds) {
  return seeds.filter((seed) => seed.askedBy === undefined);
}

/** "3 bags of basil", "1 bag of basil". */
export function describe(seed) {
  return `${seed.bags} ${seed.bags === 1 ? 'bag' : 'bags'} of ${seed.name}`;
}

/** Another list, in which the seed with that name is asked for by that person. */
export function ask(seeds, name, person) {
  return seeds.map((seed) => (seed.name === name ? { ...seed, askedBy: person } : seed));
}

/** The player asked their phone for less movement. */
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

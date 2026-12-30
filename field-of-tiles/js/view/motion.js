/** Less movement, for people who get sick from it: their device asks for it, or they do in the settings. */
const device = matchMedia('(prefers-reduced-motion: reduce)');
let chosen = false;

export const calm = () => chosen || device.matches;

const apply = () => document.documentElement.classList.toggle('calm', calm()); // for the style sheets
export function setCalm(on) {
  chosen = on;
  apply();
}
device.addEventListener('change', apply);
apply();

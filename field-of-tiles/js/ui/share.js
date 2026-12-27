/** Economy changes as text: JSON, a short code, or a link that carries them. */
function encode(data) {
  return btoa(JSON.stringify(data)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function decode(code) {
  try {
    const data = JSON.parse(atob(code.replaceAll('-', '+').replaceAll('_', '/')));
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

/** @param {{changes:object, seed?:number, divisions?:number}} setup */
export function makeLink(setup, base = location.href) {
  return `${base.split('#')[0]}#play=${encode(setup)}`;
}

/** @returns {{changes:object, seed?:number, divisions?:number}|null} */
export function readLink(text) {
  const code = /#play=([\w-]+)/.exec(text)?.[1];
  const setup = code && decode(code);
  if (!setup) return null;
  const whole = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : undefined);
  return {
    changes: setup.changes && typeof setup.changes === 'object' && !Array.isArray(setup.changes) ? setup.changes : {},
    seed: whole(setup.seed, -(2 ** 31), 2 ** 31 - 1), divisions: whole(setup.divisions, 10, 160),
  };
}

/** Accepts a link or JSON. @returns {object|null} changes */
export function readChanges(text) {
  const setup = readLink(text);
  if (setup) return setup.changes;
  try {
    const data = JSON.parse(text);
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

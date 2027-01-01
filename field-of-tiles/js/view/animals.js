/**
 * Every animal: a body plan plus the sizes and colours that make it special.
 * The keys of SPECIES are the ids in config/content.js.
 */
import { ape, bird, lizard, quad, tortoise, upright, walrus } from './bodies.js';
import { Shape } from './shapes.js';

// ── Families: shared proportions ────────────────────────────────────────

const plan = (draw, defaults) => (own) => ({ draw, ...defaults, ...own });
const bigCat = plan(quad, {
  len: 1.15, r: 0.25, leg: 0.42, legR: 0.08, head: 0.21, neck: 0.18, neckUp: 0.55, snout: [0.09, 0.1],
  ears: ['round', 0.075], tail: ['long', 0.7], nose: '#8f5a50',
});
const smallCat = plan(quad, {
  len: 0.75, r: 0.17, leg: 0.32, legR: 0.045, head: 0.17, neck: 0.12, neckUp: 0.7, snout: [0.04, 0.07],
  ears: ['point', 0.13], tail: ['long', 0.55], size: 0.8,
});
const dog = plan(quad, {
  len: 0.92, r: 0.2, leg: 0.42, legR: 0.055, head: 0.18, neck: 0.22, neckUp: 0.8, snout: [0.17, 0.075],
  ears: ['point', 0.16], tail: ['bushy', 0.5],
});
const fox = plan(quad, {
  len: 0.8, r: 0.165, leg: 0.32, legR: 0.04, head: 0.165, neck: 0.16, neckUp: 0.7, snout: [0.15, 0.055],
  ears: ['point', 0.19], tail: ['bushy', 0.62], size: 0.85,
});
const bear = plan(quad, {
  len: 1.12, r: 0.36, leg: 0.34, legR: 0.12, head: 0.25, neck: 0.14, neckUp: 0.35, neckR: 0.75, snout: [0.13, 0.105],
  ears: ['round', 0.085], tail: ['stub', 0.07], size: 1.05,
});
const deer = plan(quad, {
  len: 0.9, r: 0.2, leg: 0.58, legR: 0.038, head: 0.14, neck: 0.4, neckUp: 1.05, snout: [0.15, 0.065],
  ears: ['leaf', 0.15], tail: ['stub', 0.06], feet: '#4a3a30',
});
const cattle = plan(quad, {
  len: 1.2, r: 0.33, leg: 0.42, legR: 0.075, head: 0.2, neck: 0.2, neckUp: 0.6, snout: [0.16, 0.12],
  ears: ['leaf', 0.14], tail: ['thin', 0.45], feet: '#4a3f38',
});
const elephant = plan(quad, {
  len: 1.3, r: 0.46, leg: 0.52, legR: 0.14, wide: 0.88, head: 0.33, neck: 0.12, neckUp: 0.7, snout: [0.06, 0.12],
  noseSize: 0.01, trunk: true, tail: ['thin', 0.45], horns: ['tusk', 0.38], size: 1.3,
});
const rhino = plan(quad, {
  len: 1.35, r: 0.38, leg: 0.34, legR: 0.12, head: 0.24, neck: 0.18, neckUp: 0.15, neckR: 0.75, snout: [0.24, 0.13],
  snoutDrop: 0.4, ears: ['point', 0.13], tail: ['thin', 0.3], noseSize: 0.01, size: 1.15,
});
const tapir = plan(quad, {
  len: 1.05, r: 0.3, leg: 0.34, legR: 0.075, head: 0.19, neck: 0.18, neckUp: 0.5, snout: [0.2, 0.065], snoutDrop: 0.6,
  ears: ['round', 0.07], tail: ['stub', 0.05],
});
const rodent = plan(quad, {
  len: 0.72, r: 0.23, leg: 0.12, legR: 0.045, head: 0.17, neck: 0.08, neckUp: 0.6, snout: [0.08, 0.075],
  ears: ['round', 0.05], tail: ['stub', 0.05], size: 0.8,
});
const weasel = plan(quad, {
  len: 0.8, r: 0.135, leg: 0.17, legR: 0.04, head: 0.13, neck: 0.16, neckUp: 0.7, snout: [0.07, 0.05],
  ears: ['round', 0.055], tail: ['bushy', 0.42], size: 0.8,
});
const hare = plan(quad, {
  len: 0.58, r: 0.18, leg: 0.16, legR: 0.042, head: 0.14, neck: 0.1, neckUp: 0.95, snout: [0.04, 0.06],
  ears: ['long', 0.11], tail: ['stub', 0.07, '#ffffff'], size: 0.75,
});
const eagle = plan(bird, {
  r: 0.24, leg: 0.17, beak: ['hook', 0.12, '#f0b63c'], legs: '#e8b13c', eye: '#f3d36a', size: 0.95,
});
const owl = plan(bird, {
  r: 0.25, leg: 0.1, head: 0.2, neck: 0.0, beak: ['small', 0.07, '#4c4640'], bigEyes: true, eye: '#f0a02a',
  tail: ['short', 0.18], size: 0.9,
});
const duck = plan(bird, {
  r: 0.2, leg: 0.08, head: 0.115, neck: 0.12, beak: ['small', 0.1, '#f0a53a'], legs: '#f0a53a', tail: ['short', 0.17],
  size: 0.85,
});
const monkey = plan(ape, { r: 0.21, head: 0.17, arm: 0.36, face: '#e2a192', size: 0.8 });
const TIGER = { stripes: '#2b2523', belly: '#fbf1e2', cheeks: '#fbf1e2', tail: ['long', 0.7, '#e88a35', '#2b2523'] };

// ── Species ─────────────────────────────────────────────────────────────

export const SPECIES = {
  // Sub-Saharan Africa
  zebra: cattle({
    color: '#f5f1ea', stripes: '#2a2727', neckStripes: '#2a2727', mane: '#2a2727', len: 1.1, r: 0.27, leg: 0.52,
    neck: 0.36, neckUp: 0.9, head: 0.16, snout: [0.2, 0.08], snoutColor: '#3a3533', ears: ['point', 0.14],
    tail: ['thin', 0.42, '#f5f1ea', '#2a2727'],
  }),
  wildebeest: cattle({
    color: '#6d6460', mane: '#2f2b2a', horns: ['side', 0.24], leg: 0.5, r: 0.29, neckUp: 0.45, snoutColor: '#3a3432',
    face: '#4d4643', beard: '#3a3432', tail: ['thin', 0.5, '#4d4643', '#2f2b2a'], hump: 0.5,
  }),
  meerkat: {
    draw: upright, color: '#c9a878', belly: '#ecdcbc', tall: 0.72, r: 0.13, head: 0.115, snout: [0.08, 0.04],
    eyePatch: '#4a3a2e', ears: ['round', 0.035, '#4a3a2e'], tail: ['heavy', 0.42], size: 0.8,
  },
  elephant: elephant({ color: '#8f8b8c', ears: ['big', 0.36] }),
  giraffe: deer({
    color: '#e9bd72', spots: '#a2622e', spotSize: 0.07, neckSpots: '#a2622e', len: 0.95, r: 0.25, leg: 0.85, legR: 0.05,
    neck: 1.05, neckUp: 1.2, neckR: 0.5, horns: ['stub', 0.32, '#6b4a30'], tail: ['thin', 0.45, '#e9bd72', '#5a3c26'],
    snoutColor: '#d9aa62', size: 1.15,
  }),
  hippo: rhino({
    color: '#8d7580', belly: '#c39a9c', r: 0.42, leg: 0.24, snout: [0.2, 0.19], snoutDrop: 0.15, snoutColor: '#a78690',
    ears: ['round', 0.06], noseSize: 0.18, tail: ['stub', 0.05],
  }),
  lion: bigCat({
    color: '#d9a556', belly: '#ecd3a0', mane: '#8f5626', maneStyle: 'ruff', tail: ['thin', 0.5, '#d9a556', '#8f5626'],
    cheeks: '#f0dcb4',
  }),
  cheetah: bigCat({
    color: '#e8bc6a', belly: '#f7ead0', spots: '#2f2925', spotSize: 0.03, r: 0.2, leg: 0.5, legR: 0.055, head: 0.165,
    tail: ['long', 0.75, '#e8bc6a', '#2f2925'],
  }),
  rhino: rhino({ color: '#77716e', horns: ['nose', 0.4, null, true] }),
  // North Africa & Middle East
  fennec: fox({
    color: '#eed4a6', belly: '#fbf3e2', ears: ['point', 0.32, '#eed4a6', '#e8b09a'],
    tail: ['bushy', 0.5, '#eed4a6', '#5a4636'], len: 0.62, size: 0.72, feet: '#fbf3e2',
  }),
  camel: cattle({
    color: '#d3a868', r: 0.3, leg: 0.72, legR: 0.065, neck: 0.6, neckUp: 0.95, neckR: 0.5, head: 0.16,
    snout: [0.18, 0.09], hump: 0.75, humpAt: -0.03, ears: ['round', 0.05], feet: '#b58c54', tail: ['thin', 0.4],
    size: 1.15,
  }),
  oryx: deer({
    color: '#f6f1e6', legs: '#5b4334', thigh: true, face: '#f6f1e6', snoutColor: '#5b4334',
    horns: ['straight', 0.72, '#3b3431'], tail: ['thin', 0.4, '#f6f1e6', '#3b3431'], r: 0.24,
  }),
  ibex: deer({
    color: '#b98f63', belly: '#e6d3b4', horns: ['curved', 0.62, '#6b5a49'], beard: '#5d4735', leg: 0.44, legR: 0.045,
    r: 0.24, neck: 0.28,
  }),
  arabianleopard: bigCat({
    color: '#ecc27c', belly: '#faf0dc', spots: '#3a2f28', tail: ['long', 0.8, '#ecc27c', '#3a2f28'], len: 1.05,
  }),
  // Europe
  redfox: fox({
    color: '#d9702c', belly: '#fbf3e6', cheeks: '#fbf3e6', legs: '#4a332a', ears: ['point', 0.19, '#4a332a'],
    tail: ['bushy', 0.66, '#d9702c', '#ffffff'],
  }),
  hedgehog: rodent({
    color: '#b08d68', quills: '#6f553f', quillTip: '#e6d3b3', face: '#d9bb92', len: 0.62, r: 0.22, leg: 0.07,
    snout: [0.13, 0.04], size: 0.7,
  }),
  roedeer: deer({
    color: '#b5713a', belly: '#e5c79c', horns: ['stub', 0.42, '#6b5340'], tail: ['stub', 0.07, '#ffffff'],
  }),
  boar: cattle({
    color: '#5f4f45', mane: '#3b312b', r: 0.3, leg: 0.28, legR: 0.055, len: 1.05, neckUp: 0.1, neckR: 0.85, head: 0.2,
    snout: [0.24, 0.075], snoutColor: '#7a675b', nose: '#a5847a', noseSize: 0.8, horns: ['boar', 0.09],
    ears: ['point', 0.14], tail: ['thin', 0.22],
  }),
  eagleowl: owl({ color: '#a47a4c', belly: '#d3ac74', wing: '#7d5a38', disc: '#caa06a', tufts: '#5b4029' }),
  lynx: smallCat({
    color: '#c9a27a', belly: '#f3e6d2', spots: '#7a5a40', spotSize: 0.025, cheeks: '#f3e6d2',
    ears: ['point', 0.19, '#3a2f29'], tail: ['stub', 0.07, '#3a2f29'], len: 0.85, r: 0.2, leg: 0.42, legR: 0.065,
    size: 0.95,
  }),
  brownbear: bear({ color: '#7d5233', snoutColor: '#a97c55', legs: '#5f3d26' }),
  wolf: dog({
    color: '#8d9095', belly: '#dfdedb', cheeks: '#e9e7e2', legs: '#b9b7b2', tail: ['bushy', 0.55, '#8d9095', '#4d4f54'],
    size: 1.05,
  }),
  // Siberia & Northern Asia
  sable: weasel({ color: '#5b3f2d', belly: '#c08a4c', tail: ['bushy', 0.45, '#3d2a1f'] }),
  arctichare: hare({ color: '#fbfaf7', ears: ['long', 0.13, '#e9e7e2'] }),
  reindeer: deer({
    color: '#8a705b', belly: '#d9cdbf', mane: '#efe6d8', horns: ['antler', 0.62, '#7a624c'], r: 0.26, leg: 0.48,
    legR: 0.05, neck: 0.32, neckUp: 0.7,
  }),
  steppeeagle: eagle({ color: '#6b4a32', wing: '#4f3625', face: '#7d5a3e' }),
  siberiantiger: bigCat({ ...TIGER, color: '#eda04e', tail: ['long', 0.75, '#eda04e', '#2b2523'], r: 0.29, size: 1.1 }),
  snowleopard: bigCat({
    color: '#dcdad6', belly: '#fbfaf7', spots: '#5a5653', tail: ['bushy', 0.8, '#dcdad6', '#5a5653'],
  }),
  // East Asia
  macaque: monkey({ color: '#b8a48c', face: '#e58f84', belly: '#d8c9b4', tail: ['stub', 0.05] }),
  tanuki: fox({
    color: '#a0866a', belly: '#5b483b', legs: '#43352c', cheeks: '#e8dcc8', eyePatch: '#43352c', r: 0.22, leg: 0.24,
    ears: ['round', 0.07, '#43352c'], tail: ['bushy', 0.5, '#8a7058', '#43352c'],
  }),
  moonbear: bear({ color: '#38332f', snoutColor: '#a88a68', patches: [[0, -0.15, 0.86, 0.14, '#f3ead2']], r: 0.33 }),
  crane: {
    draw: bird, color: '#fbfaf7', r: 0.24, leg: 0.62, neck: 0.42, neckR: 0.05, neckColor: '#2e2b2b', head: 0.09,
    cap: '#d8322c', beak: ['long', 0.26, '#8a8a72'], legs: '#4a4644', tail: ['short', 0.26, '#2e2b2b'],
  },
  panda: bear({
    color: '#fbf8f2', legs: '#2d2a2a', thigh: false, eyePatch: '#2d2a2a', ears: ['round', 0.095, '#2d2a2a'],
    patches: [[0, 0.02, 0.52, 0.35, '#2d2a2a']],
    head: 0.28,
  }),
  redpanda: fox({
    color: '#c0562c', belly: '#3b2a24', legs: '#3b2a24', cheeks: '#fdf3e4', snoutColor: '#fdf3e4',
    ears: ['round', 0.085, '#fdf3e4'], r: 0.2, leg: 0.22, snout: [0.06, 0.06],
    tail: ['ring', 0.62, '#c0562c', '#e9a878'],
  }),
  // South Asia
  peacock: {
    draw: bird, color: '#1f55b8', belly: '#1c6fc4', wing: '#a88f62', r: 0.21, leg: 0.24, neck: 0.24, neckR: 0.07,
    head: 0.085, crest: '#2f9a8a', beak: ['small', 0.08, '#cfc3a2'], legs: '#8a7a62',
    tail: ['fan', 0.78, '#2f8f5e', '#e0b34a'],
  },
  rhesus: monkey({ color: '#b7986a', face: '#e8aa94', belly: '#e0cda8', tail: ['long', 0.3] }),
  slothbear: bear({
    color: '#2f2a27',
    snoutColor: '#c9bba4',
    snout: [0.22, 0.09],
    patches: [[0, -0.12, 0.88, 0.12, '#f0e2bf']],
    mane: '#24201e', maneStyle: 'ruff', head: 0.21, r: 0.32,
  }),
  asianelephant: elephant({ color: '#a0979a', ears: ['big', 0.23, '#b59d9e'], horns: ['tusk', 0.24], size: 1.2 }),
  bengaltiger: bigCat({ ...TIGER, color: '#e88a35' }),
  indianrhino: rhino({
    color: '#938b88',
    horns: ['nose', 0.24],
    hump: 0.4,
    patches: [[0, 0.06, 0.35, 0.37, '#857d7a'], [0, 0.04, -0.45, 0.36, '#857d7a']],
  }),
  // Southeast Asia
  pangolin: rodent({
    color: '#a98a63', scales: '#8a6a45', len: 0.85, r: 0.2, leg: 0.1, head: 0.11, snout: [0.14, 0.035],
    tail: ['heavy', 0.62, '#8a6a45'],
  }),
  gibbon: {
    draw: ape, color: '#c9a878', face: '#3b322c', muzzle: '#3b322c', cheeks: '#f6efe0', r: 0.19, head: 0.16, arm: 0.72,
    size: 0.85,
  },
  malayantapir: tapir({ color: '#2f2c2d', saddle: '#f4f1ea', ears: ['round', 0.07, '#2f2c2d'] }),
  hornbill: {
    draw: bird, color: '#2b2a2c', belly: '#f4efe2', wing: '#2b2a2c', wingTip: '#f0d67a', r: 0.23, face: '#f0d67a',
    neckColor: '#f0d67a', beak: ['huge', 0.3, '#f2c14e', '#e8862e'], casque: '#e8862e', tail: ['short', 0.4, '#f4efe2'],
    legs: '#5a5652',
  },
  orangutan: {
    draw: ape, color: '#c4622a', face: '#5b443a', muzzle: '#8a6a58', cheeks: '#4a3730', r: 0.29, head: 0.2, arm: 0.68,
    hands: '#4a3730', size: 1.0,
  },
  sumatrantiger: bigCat({
    ...TIGER,
    color: '#dd7728', tail: ['long', 0.7, '#dd7728', '#2b2523'], len: 1.05, head: 0.2,
  }),
  // Australia & Oceania
  kangaroo: {
    draw: upright, color: '#bf7a48', belly: '#ecd2ae', tall: 1.2, r: 0.23, head: 0.145, snout: [0.14, 0.06],
    ears: ['long', 0.09], tail: ['heavy', 0.95], hands: '#5a3c2a', feet: '#5a3c2a',
  },
  wombat: rodent({
    color: '#8d7560', r: 0.28, leg: 0.13, legR: 0.07, len: 0.85, head: 0.21, snout: [0.08, 0.11],
    ears: ['round', 0.055], size: 0.9,
  }),
  cockatoo: {
    draw: bird, color: '#fdfcf8', r: 0.2, leg: 0.12, crest: '#f5d54a', beak: ['hook', 0.11, '#3b3836'], legs: '#5c5856',
    size: 0.85,
  },
  koala: {
    draw: ape, color: '#a3a2a5', belly: '#eceae6', face: '#b3b1b3', muzzle: '#b3b1b3', nose: '#2f2b2c', noseSize: 0.26,
    ear: 0.115, earColor: '#d8d5d2', earUp: 0.6, r: 0.22, head: 0.2, arm: 0.3, hands: '#5d5a5b', size: 0.85,
  },
  echidna: rodent({
    color: '#5b463a', quills: '#d9b979', quillTip: '#3b2f28', quillLength: 0.2, face: '#5b463a', len: 0.7, r: 0.23,
    leg: 0.08, head: 0.1, snout: [0.24, 0.025], ears: null, size: 0.78,
  }),
  platypus: rodent({
    color: '#6b4c38', belly: '#b18f6c', len: 0.8, r: 0.17, leg: 0.07, head: 0.13, snout: [0.2, 0.085],
    snoutColor: '#4a4542', noseSize: 0.01, ears: null, tail: ['flat', 0.3, '#5a3f2e'], feet: '#4a4542', legR: 0.05,
  }),
  cassowary: {
    draw: bird, color: '#26242a', wing: '#1c1b1f', r: 0.34, leg: 0.56, neck: 0.42, neckR: 0.075, neckColor: '#2f7fd0',
    face: '#3a9ad8', head: 0.105, casque: '#a88a5c', beak: ['small', 0.13, '#4b4642'], collar: '#d8322c',
    legs: '#8a8576', tail: ['short', 0.2], size: 1.0,
  },
  // North America
  raccoon: fox({
    color: '#8c8a88', belly: '#cfcac2', eyePatch: '#2c2a2a', cheeks: '#f2eee6', ears: ['round', 0.06], r: 0.21,
    leg: 0.24, tail: ['ring', 0.6, '#8c8a88', '#2c2a2a'],
  }),
  beaver: rodent({
    color: '#74492c', belly: '#94673f', len: 0.78, r: 0.25, leg: 0.1, tail: ['flat', 0.36, '#3f3633'], feet: '#3f3633',
  }),
  whitetail: deer({
    color: '#c08950', belly: '#fbf3e4', horns: ['antler', 0.46, '#a58a66'], tail: ['stub', 0.09, '#ffffff'],
  }),
  coyote: dog({
    color: '#b79d79', belly: '#efe4d0', legs: '#c79a66', ears: ['point', 0.2],
    tail: ['bushy', 0.5, '#a88d6a', '#3b332d'], r: 0.18, size: 0.95,
  }),
  baldeagle: eagle({
    color: '#4a3527', wing: '#3b2a1f', face: '#ffffff', neckColor: '#ffffff', tail: ['short', 0.3, '#ffffff'],
  }),
  grizzly: bear({ color: '#94683f', hump: 0.5, legs: '#5d3f28', snoutColor: '#c09a6c', size: 1.12 }),
  bison: cattle({
    color: '#6b4a34', frontLegs: '#3b2a20', mane: '#3b2a20', maneStyle: 'ruff', hump: 0.95, humpColor: '#4a3426',
    head: 0.24, neckUp: 0.05, face: '#3b2a20', snoutColor: '#2f2320', beard: '#2f2320',
    horns: ['side', 0.16, '#d9cfba'], r: 0.36, leg: 0.36, size: 1.2,
  }),
  // Central America & Caribbean
  iguana: { draw: lizard, color: '#76b043', stripes: '#4a6e30', spikes: '#a9cf5a', throat: '#c5da6c' },
  toucan: {
    draw: bird, color: '#26252a', belly: '#f5dc4a', neckColor: '#f5dc4a', face: '#26252a', r: 0.2, leg: 0.14,
    beak: ['huge', 0.32, '#8ed04a', '#d8432c'], eye: '#7fd0e8', legs: '#6f9ac0', tail: ['short', 0.3], size: 0.85,
  },
  bairdtapir: tapir({ color: '#6b5245', cheeks: '#e6d9c6', ears: ['round', 0.075, '#f4ede0'] }),
  jaguarundi: smallCat({
    color: '#6f5f55', len: 0.95, r: 0.155, ears: ['round', 0.055], tail: ['long', 0.75], size: 0.9,
  }),
  jaguar: bigCat({
    color: '#e0a044', belly: '#fbf0d8', spots: '#2f2621', spotSize: 0.055, r: 0.28, head: 0.23,
    tail: ['long', 0.6, '#e0a044', '#2f2621'],
  }),
  quetzal: {
    draw: bird, color: '#16a06a', belly: '#d8302f', wing: '#0f8a5c', r: 0.18, leg: 0.12, head: 0.12,
    beak: ['small', 0.08, '#f2cf4a'], crest: '#3fc48a', tail: ['long', 1.05, '#16a06a', '#3fd0a0'], legs: '#8a7f6c',
    size: 0.9,
  },
  // South America
  capybara: rodent({
    color: '#a8784a', len: 0.95, r: 0.27, leg: 0.24, legR: 0.055, head: 0.19, snout: [0.13, 0.12], noseSize: 0.35,
    neck: 0.14, neckUp: 0.8, tail: null, size: 1.0,
  }),
  macaw: {
    draw: bird, color: '#dc2f2b', wing: '#f2c230', wingTip: '#2f6fd0', r: 0.19, leg: 0.12, head: 0.13, disc: '#fbf1e6',
    beak: ['hook', 0.13, '#efe6d2'], tail: ['long', 0.75, '#dc2f2b', '#2f6fd0'], legs: '#5a5450', size: 0.92,
  },
  sloth: {
    draw: ape, color: '#9a8a70', belly: '#b9aa8c', face: '#efe3c6', muzzle: '#efe3c6', eyePatch: '#4f4032', r: 0.24,
    head: 0.17, arm: 0.62, ear: 0.01, hands: '#e4d6b4', size: 0.88,
  },
  anteater: dog({
    color: '#6d635b', len: 1.1, r: 0.24, leg: 0.32, legR: 0.075, head: 0.11, neck: 0.22, neckUp: 0.1,
    snout: [0.42, 0.04], snoutDrop: 0.2, frontLegs: '#e9e2d4', ears: ['round', 0.04],
    patches: [[0, -0.1, 0.72, 0.17, '#2c2826']],
    tail: ['bushy', 0.95, '#4f4740'],
    mane: '#4f4740',
  }),
  amazonjaguar: bigCat({
    color: '#d58f33', belly: '#f7e6c4', spots: '#2a211c', spotSize: 0.058, r: 0.29, head: 0.24,
    tail: ['long', 0.6, '#d58f33', '#2a211c'],
  }),
  condor: eagle({
    color: '#29272a', wing: '#1f1d20', wingTip: '#f3f0ea', collar: '#fbfaf6', face: '#b5605a', neckColor: '#b5605a',
    head: 0.115, beak: ['hook', 0.12, '#efe6d2'], comb: '#8f3f3c', r: 0.28, legs: '#8f8a84', size: 1.05,
  }),
  // Polar Regions
  arcticfox: fox({ color: '#fdfcfa', ears: ['point', 0.13], tail: ['bushy', 0.66], snout: [0.09, 0.055], r: 0.19 }),
  walrus: {
    draw: walrus, color: '#a8765a', fins: '#7d5442', head: 0.22, snout: [0.07, 0.17], snoutColor: '#d2a98a',
    noseSize: 0.3, horns: ['walrus', 0.42], size: 1.1,
  },
  caribou: deer({
    color: '#75604f', belly: '#cbbdae', mane: '#f6f0e6', horns: ['antler', 0.7, '#8a7058'], r: 0.27, leg: 0.5,
    legR: 0.05, neck: 0.32, neckUp: 0.7,
  }),
  polarbear: bear({ color: '#fbf8ef', snoutColor: '#f1ebdc', neck: 0.24, len: 1.25, head: 0.23, size: 1.15 }),
  snowyowl: owl({ color: '#fdfcf9', belly: '#ffffff', wing: '#efece6', disc: '#ffffff', eye: '#f5cf3a' }),
  // Everywhere
  cat: smallCat({
    color: '#e0954a', belly: '#fdf3e2', stripes: '#c0702c', ears: ['point', 0.15, '#e0954a', '#f0b8a8'],
  }),
  dog: dog({
    color: '#d2a066',
    belly: '#fbf3e4',
    patches: [[0.35, 0.5, -0.2, 0.17, '#8a5a34']],
    ears: ['flop', 0.12, '#8a5a34'],
    tail: ['thin', -0.3, '#d2a066', '#fbf3e4'],
    size: 0.92,
  }),
  rabbit: hare({ color: '#b39372', belly: '#efe3d0', ears: ['long', 0.115, '#b39372'] }),
  sparrow: {
    draw: bird, color: '#b08a62', belly: '#ece2d0', wing: '#7f5a3a', face: '#94673f', r: 0.15, leg: 0.1, head: 0.11,
    beak: ['small', 0.07, '#5b5148'], size: 0.75,
  },
  mouse: rodent({
    color: '#a59c96', belly: '#ede7e0', len: 0.5, r: 0.16, leg: 0.06, legR: 0.028, head: 0.13, snout: [0.08, 0.04],
    nose: '#e0918a', ears: ['round', 0.095, '#e2b8ae'], tail: ['long', 0.55, '#d8a79e'], size: 0.65,
  }),
  pigeon: {
    draw: bird, color: '#8f98a6', wing: '#a9b1bd', wingTip: '#4d5462', neckColor: '#4f8a78', face: '#6f7a8c', r: 0.18,
    leg: 0.12, head: 0.1, beak: ['small', 0.08, '#4b4844'], legs: '#d8665c', size: 0.78,
  },
  mallard: duck({
    color: '#a58a6c', belly: '#d8cbb8', wing: '#8a7258', wingTip: '#4a5f9a', neckColor: '#2f7a55', face: '#2f7a55',
    collar: '#fbf8f2',
  }),
  tortoise: { draw: tortoise, color: '#93a05c', shell: '#8a6b3a', rim: '#c2a35e', size: 0.95 },
  // Farmed animals
  chicken: {
    draw: bird, color: '#fdfaf3', wing: '#efe8da', r: 0.21, leg: 0.15, head: 0.115, neck: 0.1, comb: '#e0352f',
    beak: ['small', 0.09, '#f0b03a'], legs: '#f0b03a', tail: ['short', 0.2], size: 0.85,
  },
  duck: duck({ color: '#fdfaf3', wing: '#efe8da' }),
  pig: rodent({
    color: '#f2b3ae', len: 0.95, r: 0.29, leg: 0.2, legR: 0.065, head: 0.21, neck: 0.1, neckUp: 0.4,
    snout: [0.12, 0.09], snoutColor: '#e8958f', nose: '#d97a76', noseSize: 0.8, ears: ['point', 0.14, '#e8958f'],
    tail: ['curl', 0.05, '#e8958f'], feet: '#b5746e', size: 1.0,
  }),
  cow: cattle({
    color: '#fbf8f2',
    patches: [
      [0.55, 0.35, 0.3, 0.2, '#37302d'],
      [-0.6, 0.2, -0.35, 0.23, '#37302d'],
      [0.3, 0.55, -0.55, 0.17, '#37302d'],
      [-0.5, 0.4, 0.45, 0.14, '#37302d'],
    ],
    snoutColor: '#eab6ac', nose: '#d59288', horns: ['side', 0.12, '#e6dcc4'], ears: ['leaf', 0.14, '#37302d'],
    tail: ['thin', 0.45, '#fbf8f2', '#37302d'],
  }),
};

// ── What they do ────────────────────────────────────────────────────────

/** Young ones have a big head, and no horns or mane yet. */
const young = (p) => ({
  ...p, horns: null, mane: null, beard: null, casque: null, comb: null, crest: null, hump: null,
  head: 1.35 * (p.head ?? p.r * 0.6), tail: p.tail?.[0] === 'fan' ? ['short', 0.2] : p.tail,
});
const WATER = '#62b8cf', SHORE = '#d9c48d', ZZZ = '#ffffff';

/** What a moment changes, see MOMENTS in config/photos.js: for the body, and what is around it. */
const DOES = {
  DRINK: {
    body: { down: true },
    around(s, { front }) {
      const r = 0.17 + front * 0.25, flat = { at: [0, 0, front + r * 0.35], size: [1.15, 1, 0.8], sides: 14 };
      s.tube(r * 1.2, r * 1.2, 0.012, SHORE, flat).tube(r, r, 0.02, WATER, { ...flat, vary: 0 });
    },
  },
  /** Up on its hind legs, after a butterfly. */
  PLAY: {
    turn: [-0.34, 0, 0],
    around(s, { front, top }) {
      const at = [0.1, top + 0.04, front + 0.12];
      s.limb([at[0], at[1] - 0.05, at[2]], [at[0], at[1] + 0.06, at[2]], 0.012, 0.012, '#4a3a2e', { sides: 4 });
      for (const k of [-1, 1]) {
        const wing = { size: [1, 1, 0.12], turn: [0, k * -0.5, 0] };
        s.ball(0.075, '#ff9a5c', { ...wing, at: [at[0] + k * 0.07, at[1] + 0.04, at[2]] })
          .ball(0.05, '#ffd23a', { ...wing, at: [at[0] + k * 0.055, at[1] - 0.04, at[2]] });
      }
    },
  },
  SLEEP: {
    body: { lies: true, shut: true },
    around(s, { front, top }) {
      for (const [x, y, size] of [[0.1, 0.08, 0.13], [0.26, 0.28, 0.19]]) { // the letter z, twice
        s.group({ at: [x, top + y, front * 0.5], turn: [0, 0.75, 0], size }, () => {
          s.box(1, 0.2, 0.16, ZZZ, { at: [0, 0.8, 0] }).box(1, 0.2, 0.16, ZZZ)
            .box(0.2, 1, 0.16, ZZZ, { at: [-0.3, 0.06, 0], turn: [0, 0, -0.62] });
        });
      }
    },
  },
  YAWN: { body: { shut: true, yawns: true } },
  YOUNG: {
    around(s, { front }, p) {
      for (const [x, z, spin] of [[0.62, 0.1, 0.3], [-0.5, 0.42, -0.45]]) {
        s.group({ at: [x * (0.5 + front * 0.7), 0, z + front * 0.25], turn: [0, spin, 0], size: 0.46 }, () =>
          p.draw(s, young(p)));
      }
    },
  },
};

/** How high it is, and how far it reaches to the front. */
function edges({ data: { position } }) {
  let top = 0, front = 0;
  for (let i = 0; i < position.length; i += 3) {
    top = Math.max(top, position[i + 1]);
    front = Math.max(front, position[i + 2]);
  }
  return { top, front };
}

/** Adds an animal to a shape. */
export function addAnimal(shape, id, { x = 0, y = 0, z = 0, spin = 0, size = 1 } = {}) {
  const p = SPECIES[id];
  if (!p) throw new Error(`No model for animal "${id}"`);
  return shape.group({ at: [x, y, z], turn: [0, spin, 0], size: size * (p.size ?? 1) }, () => p.draw(shape, p));
}

/** One animal that does something, facing +z. @param {string} [moment] see config/photos.js */
export function animalShape(id, moment) {
  const p = SPECIES[id], { body, around, turn } = DOES[moment] ?? {};
  const s = new Shape();
  return s.group({ size: p.size ?? 1 }, () => {
    s.group({ turn, around: [0, 0, -0.35 * (p.len ?? 0.3)] }, () => p.draw(s, { ...p, ...body }));
    const { top, front } = edges(s), scale = p.size ?? 1;
    around?.(s, { top: top / scale, front: front / scale }, p);
  });
}

const cache = new Map();
/** Geometry of one animal. */
export function animalGeometry(id, moment) {
  const key = moment in DOES ? `${id} ${moment}` : id; // the others only differ in their light
  if (!cache.has(key)) cache.set(key, animalShape(id, moment).build());
  return cache.get(key);
}

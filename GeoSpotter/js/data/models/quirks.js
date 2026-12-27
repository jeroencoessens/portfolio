// What an animal does now and then, also as its Moment in the photo game: one quirk for each shape (core/wildlife/quirks.js).
//
//   of     the shapes that do this (keys of CREATURES in models.js); every animal's shape is in exactly one
//   keys   [when, what's different then], from 0 to 1 and smooth in between; it begins and ends as always: {}
//            up         off the ground, as a share of its height
//            nod tilt   forward, and to its side (radians); a shape with a moving head tilts only that
//            turn       about itself (radians)
//            wide tall  × its size
//          The best of it has to be at PEAK: a photo that's made again shows that moment.

export const PEAK = 0.35;

export const QUIRKS = {
  // its head to one side, and to the other
  tilt: {
    of: ['owl', 'raptor', 'parrot', 'cockatoo', 'toucan', 'koala', 'sloth', 'monkey', 'ape', 'crow', 'kiwi', 'wolf', 'horse', 'zebra', 'llama', 'cow', 'seal', 'raccoon'],
    keys: [[0, {}], [0.16, { tilt: 0.2 }], [0.46, { tilt: 0.2 }], [0.62, { tilt: -0.2 }], [0.86, { tilt: -0.2 }], [1, {}]],
  },
  hop: {
    of: ['songbird', 'cardinal', 'kingfisher', 'puffin', 'rabbit', 'kangaroo', 'squirrel', 'mouse', 'rodent', 'goat', 'sheep', 'antelope', 'frog', 'cricket'],
    keys: [[0, {}], [0.12, { tall: 0.8, wide: 1.1 }], [0.34, { up: 0.32, tall: 1.06, wide: 0.97 }], [0.54, { tall: 0.8, wide: 1.1 }], [0.74, { up: 0.26, tall: 1.06, wide: 0.97 }], [0.92, { tall: 0.86, wide: 1.07 }], [1, {}]],
  },
  shake: {
    of: ['duck', 'waterbird', 'cormorant', 'platypus', 'otter', 'beaver', 'bear', 'boar', 'bison', 'hippo', 'rhino', 'elephant'],
    keys: [
      [0, {}], [0.14, { tall: 0.92, wide: 1.05 }], [0.22, { turn: 0.26, tilt: -0.09 }], [0.29, { turn: -0.26, tilt: 0.09 }], [0.36, { turn: 0.26, tilt: -0.09 }], [0.43, { turn: -0.26, tilt: 0.09 }],
      [0.5, { turn: 0.2, tilt: -0.06 }], [0.58, { turn: -0.12 }], [0.68, {}], [0.82, { tall: 1.07, wide: 0.97 }], [1, {}],
    ],
  },
  // its behind, as before a pounce
  wiggle: {
    of: ['cat', 'lynx', 'leopard', 'tiger', 'lion', 'fox', 'badger', 'skunk', 'pig', 'crocodile', 'chameleon', 'ladybird', 'beetle', 'ant', 'glowworm', 'starfish'],
    keys: [
      [0, {}], [0.16, { nod: 0.13, tall: 0.92 }], [0.26, { nod: 0.13, tall: 0.92, turn: 0.17 }], [0.35, { nod: 0.13, tall: 0.92, turn: -0.17 }], [0.44, { nod: 0.13, tall: 0.92, turn: 0.17 }],
      [0.53, { nod: 0.13, tall: 0.92, turn: -0.17 }], [0.64, { nod: 0.1, tall: 0.94 }], [0.8, { tall: 1.08, wide: 0.97 }], [1, {}],
    ],
  },
  // up on its toes
  tall: {
    of: ['meerkat', 'deer', 'stag', 'moose', 'giraffe', 'anteater', 'heron', 'ostrich', 'rail', 'snake', 'mantis'],
    keys: [[0, {}], [0.12, { tall: 0.9, wide: 1.05 }], [0.3, { tall: 1.17, wide: 0.95 }], [0.5, { tall: 1.17, wide: 0.95, turn: 0.2 }], [0.72, { tall: 1.17, wide: 0.95, turn: -0.2 }], [0.88, { tall: 0.96, wide: 1.02 }], [1, {}]],
  },
  puff: {
    of: ['hen', 'turkey', 'gull', 'pelican', 'hedgehog'],
    keys: [[0, {}], [0.26, { wide: 1.24, tall: 1.03 }], [0.34, { wide: 1.2, tall: 1.03, turn: 0.08 }], [0.42, { wide: 1.24, tall: 1.03, turn: -0.08 }], [0.62, { wide: 1.22, tall: 1.03 }], [0.8, { wide: 0.96, tall: 1.05 }], [1, {}]],
  },
  bow: {
    of: ['flamingo', 'peafowl', 'penguin', 'wader'],
    keys: [[0, {}], [0.12, { nod: -0.06, tall: 1.05 }], [0.32, { nod: 0.3 }], [0.42, { nod: 0.3 }], [0.56, { nod: -0.04, tall: 1.04 }], [0.76, { nod: 0.24 }], [1, {}]],
  },
  // press-ups
  press: {
    of: ['reptile', 'spider', 'cicada'],
    keys: [[0, {}], [0.09, { tall: 0.8 }], [0.2, { tall: 1.16, nod: -0.08 }], [0.28, { tall: 0.8 }], [0.37, { tall: 1.16, nod: -0.08 }], [0.5, { tall: 0.8 }], [0.62, { tall: 1.16, nod: -0.08 }], [0.8, { tall: 0.9 }], [1, {}]],
  },
  // down into its shell, and out again
  peek: {
    of: ['turtle', 'snail', 'shell', 'crab', 'armadillo'],
    keys: [[0, {}], [0.08, { tall: 0.68, wide: 1.05 }], [0.18, { tall: 0.68, wide: 1.05 }], [0.32, { tall: 1.15, wide: 0.96 }], [0.56, { tall: 1.12, wide: 0.97, turn: 0.14 }], [0.78, { tall: 1.08, turn: -0.14 }], [1, {}]],
  },
  dance: {
    of: ['butterfly', 'dragonfly', 'bee', 'hummingbird', 'swallow', 'bat'],
    keys: [[0, {}], [0.18, { up: 0.7, tilt: 0.32 }], [0.36, { up: 0.15, tilt: -0.32, turn: 0.25 }], [0.56, { up: 0.75, tilt: 0.32, turn: -0.25 }], [0.78, { up: 0.1, tilt: -0.18 }], [1, {}]],
  },
  leap: {
    of: ['fish', 'dolphin'],
    keys: [[0, {}], [0.12, { up: -0.08, nod: -0.5 }], [0.36, { up: 0.5, nod: -0.25 }], [0.6, { up: -0.06, nod: 0.6 }], [0.8, { nod: 0.1 }], [1, {}]],
  },
};

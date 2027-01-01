/**
 * The planets, in the order you free them. After the last one they come back with other friends.
 *
 * name     what is on the sign
 * land     where it is cared for: three greens from low to high, and the edge of the water
 * crops    the fields of the farm before that
 * path     the route
 * rock, leaf, flower, trunk    what grows there
 * hills    how high, how wide one is, and how pointed: 0 is round and 1 is a peak
 * peaks    the mountains at the horizon: their colour, how high, and how pointed
 * water    shallow and deep
 * plants   which ones, and how many: see view/plants.js
 * roof, wall    of the places you build
 * lookout  the one place that is different on every planet
 * air      what floats in it
 * orb      its light and dark colour in the row of planets
 * tint     what the light here adds: a colour, and how much of it
 */
export const LOOKS = [
  {
    id: 'clover', name: 'Clover',
    land: ['#79b44c', '#92c256', '#b0cf68'], shore: '#d9cf8f',
    crops: ['#dcc069', '#c9a95c', '#b6b85c', '#e5cf7c'], path: '#ecd3a0',
    rock: '#a9a698', trunk: '#8a6447', leaf: ['#5f9e3e', '#78b346', '#94c455'], flower: ['#fffaf0', '#f5c842', '#ef8fae', '#d9534a'],
    hills: { high: 9, wide: 32, peaked: 0 }, peaks: { color: '#7fa68f', high: 0.1, peaked: 0.25 },
    water: ['#7cc9cf', '#3f93b8'],
    plants: { oak: 120, birch: 46, bush: 90, tuft: 380, flower: 300, rock: 36, hedge: 30 },
    roof: '#d4634a', wall: '#f7ead0', lookout: 'treehouse', air: 'pollen', tint: ['#ffffff', 0], orb: ['#a8d65a', '#4f9a3c'],
  },
  {
    id: 'reed', name: 'Reed',
    land: ['#6fb07a', '#86be78', '#a5cd80'], shore: '#cfc795',
    crops: ['#c8c17c', '#aab479', '#d6c88a', '#b9a870'], path: '#e6d3a9',
    rock: '#99a3a1', trunk: '#7d6650', leaf: ['#5c9b72', '#77b07a', '#9cc486'], flower: ['#fffaf0', '#f2a9c4', '#9fb6ef', '#f5d36a'],
    hills: { high: 5, wide: 40, peaked: 0 }, peaks: { color: '#7fa4ae', high: 0.07, peaked: 0.1 },
    water: ['#86d0d2', '#3c8ba6'],
    plants: { willow: 84, birch: 40, bush: 70, reed: 190, tuft: 320, flower: 240, rock: 24 },
    roof: '#4b8fa6', wall: '#f5efe0', lookout: 'windmill', air: 'pollen', tint: ['#bfe3ee', 0.16], orb: ['#8fdcd8', '#2f8a9c'],
  },
  {
    id: 'poppy', name: 'Poppy',
    land: ['#a9b94c', '#c3c456', '#dccb66'], shore: '#e2cf93',
    crops: ['#e9c35a', '#dba850', '#c79a4c', '#f0d478'], path: '#f2dcae',
    rock: '#c2ac8c', trunk: '#8c684a', leaf: ['#6f9440', '#8aa646', '#adb84f'], flower: ['#e0472f', '#ee6a3c', '#fff3d8', '#8f7fd0'],
    hills: { high: 8, wide: 32, peaked: 0 }, peaks: { color: '#c09a86', high: 0.09, peaked: 0.4 },
    water: ['#86cfc8', '#3f95a8'],
    plants: { cypress: 90, olive: 80, bush: 60, wheat: 300, tuft: 200, flower: 340, rock: 40, hay: 16 },
    roof: '#c8643c', wall: '#fbe6c0', lookout: 'mill', air: 'pollen', tint: ['#ffdca0', 0.18], orb: ['#ffb05c', '#dc4630'],
  },
  {
    id: 'amber', name: 'Amber',
    land: ['#98a04c', '#b3a852', '#c9ad58'], shore: '#cbb483',
    crops: ['#c99a54', '#b58448', '#a5914f', '#d9b366'], path: '#e5cba0',
    rock: '#a19a92', trunk: '#6f4f3c', leaf: ['#d9692e', '#e8943a', '#c9432f', '#f0bb47'], flower: ['#f0a03c', '#e0623c', '#b56bb0', '#fff0d0'],
    hills: { high: 11, wide: 26.667, peaked: 0.2 }, peaks: { color: '#a58698', high: 0.13, peaked: 0.55 },
    water: ['#7fbcc0', '#3e7f9c'],
    plants: { oak: 190, fir: 60, birch: 50, bush: 70, tuft: 300, flower: 120, mushroom: 90, rock: 50 },
    roof: '#7b4a8a', wall: '#f3e2c6', lookout: 'belltower', air: 'leaves', tint: ['#ffcf9a', 0.16], orb: ['#f4c04a', '#c0622a'],
  },
  {
    id: 'frost', name: 'Frost',
    land: ['#dfe9f2', '#eef4f8', '#ffffff'], shore: '#c9dbe6',
    crops: ['#cfd3d2', '#d9d9cf', '#bfcad2', '#e0dfd6'], path: '#d8cdbd',
    rock: '#8d9db2', trunk: '#6b5548', leaf: ['#4f8a78', '#5f9c84', '#3f7a70'], flower: ['#ffffff', '#a9c8f5', '#e7a9d0', '#f6e6a6'],
    hills: { high: 13, wide: 26.667, peaked: 0.45 }, peaks: { color: '#9db4d6', high: 0.2, peaked: 0.9 },
    water: ['#b7e3ee', '#6aa9cf'],
    plants: { snowfir: 230, birch: 30, bush: 40, tuft: 120, flower: 120, rock: 70 },
    roof: '#b5483f', wall: '#d8a878', lookout: 'observatory', air: 'snow', tint: ['#cfe2ff', 0.22], orb: ['#ffffff', '#8fb4dc'],
  },
  {
    id: 'coral', name: 'Coral',
    land: ['#8cc069', '#a9cc6c', '#c8d67a'], shore: '#f3dfae',
    crops: ['#e5cc8c', '#d8b578', '#cfc487', '#efdba0'], path: '#f8e6bd',
    rock: '#c49a86', trunk: '#a07a58', leaf: ['#4fa56a', '#6dba6a', '#93c864'], flower: ['#f0628a', '#ff9a5c', '#fff2dc', '#b884e0'],
    hills: { high: 7, wide: 32, peaked: 0.1 }, peaks: { color: '#9a8fc0', high: 0.1, peaked: 0.35 },
    water: ['#7fdccf', '#2f9fc0'],
    plants: { palm: 130, olive: 50, bush: 110, tuft: 260, flower: 300, rock: 40, reed: 50 },
    roof: '#f08a5c', wall: '#fff3e0', lookout: 'lighthouse', air: 'petals', tint: ['#ffc8c0', 0.16], orb: ['#ffc2b0', '#e2608c'],
  },
];
export const look = (planet) => LOOKS[planet % LOOKS.length];

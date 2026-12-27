/** Colours and light. Tile colours were measured in the running Unity game. */
export const TILES = {
  farm: '#ff2a34', // in reach
  farmOutside: '#a35a49',
  hub: '#c2121f', // an Advisor reaches it
  hubLocked: '#8c1a22', // in reach of a Partner only
  hubOutside: '#6b3530',
  ready: '#be7ad6',
  partner: '#6fdd28',
  reachTint: '#d4b31b', // gold wash over land inside your reach
  overviewFarm: '#ff2531', // on the globe every farm is this red
  overviewFreed: '#7dff4a',
  crops: '#8f8a4e',
  grown: '#4f7a35',
};

export const LIGHT = {
  sun: '#fffcf0',
  sunPower: 0.92,
  shade: '#8e8277', // colour of the light in the shadows
  shadePower: 0.86,
  shadow: 0.4, // 0 = no shadows, 1 = black
};

export const SKY = {
  horizon: '#a9c6e4',
  top: '#4f7fb8',
  space: '#0b1a36',
  haze: '#8fb0d6',
  hazeAmount: 0.0085,
};

// The stand on which you turn a species you met (render/models/turntable.js). How it holds itself there is its pose on film, and the light is the studio's
// (POSES and STUDIO in data/film/film.js). The stand looks like a button of its page: paper, with the page's edge.

export const STAND = {
  FOV: 24, // degrees from top to bottom
  CAMERA_UP: 13, // degrees: it looks down a little…
  TILT: 0.5, // …and further on what lies flat: this share of the tilt of its pose
  FILL: 0.97, // of the picture
  // the disc
  ROOM: 0.94, // × what the animal needs to turn: its nose may stick out…
  LEAST: 0.38, // …but at least so many times its height
  THICK: 0.1, // × how wide it is from the middle
  SHADOW: 0.2, // how dark, under the animal
  // the animal
  HOVER: 0.3, // × its height: so high above it hangs what flies
  MOVES: ['bob', 'sway'], // it may do this all the time (`motion` in models.js); with the others it would leave its stand
  // turning, in radians
  ALONG: 3.6, // when your finger goes from one side to the other
  FIRST: 5, // a second: how fast it turns as you open it…
  SLOWS: 1.9, // …and how soon that's over, by itself (a second)
  PUSH: 4, // a second: a tap on what has no quirk
  GREETS_S: 1.3, // then it does its quirk for you, and after that as often as on the map
};

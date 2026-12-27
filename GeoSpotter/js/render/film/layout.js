// The measures of a frame of film, in frame units: it's 100 wide. css/film.css has them too.

export const FRAME = {
  W: 100,
  H: 126, // to the next frame
  PX: 7, // pixels per unit, in the layers that have to be sharp
  WINDOW: { x: 11, y: 3, w: 78, h: 120, r: 2.4 }, // the picture
  HOLE: { x: 5.4, w: 5.2, h: 7.4, r: 1.1, next: 18 }, // x: its middle from the edge; next: from one to the next
};

/** From one frame to the next, when a frame is 1 wide. */
export const PITCH = FRAME.H / FRAME.W;
export const HOLES = FRAME.H / FRAME.HOLE.next; // per frame, on each side

/** The narrow font of the words on film. css/base.css has the same list (--display). */
export const DISPLAY = '"Avenir Next Condensed", "Roboto Condensed", sans-serif-condensed, "Arial Narrow", sans-serif';

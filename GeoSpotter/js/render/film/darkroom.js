// Makes frames of film from a print: the few words of data (frameOf in core/film/finish.js) that everything on a frame follows from.

import { CONFIG } from '../../config.js';
import { printColours } from '../../core/film/finish.js';
import { wordsOn } from '../../core/film/frame-words.js';
import { coatOf, lookTint } from '../../core/wildlife/skins.js';
import * as FILM from '../../data/film/film.js';
import { SPECIES_INFO } from '../../data/wildlife/species-info.js';
import { CRAYONS, HUE_OF } from '../../data/screens/theme.js';
import { APPROACHES, ROLES } from '../../data/wildlife/types.js';
import { WORDS } from '../../data/screens/words.js';
import { DAYLIGHT_ICON, WHEN_TAKEN } from '../../data/world/world-labels.js';
import { paper } from '../base/paper.js';
import { backdrop } from './backdrop.js';
import { Frame, copyOf } from './frame.js';
import { FRAME } from './layout.js';
import { Studio } from './studio.js';
import { back, front } from './words.js';

const { FINISHES } = CONFIG.ROLLS;
const SAY = { print: WORDS.print, roles: ROLES, approaches: APPROACHES, daylightIcon: DAYLIGHT_ICON, whenTaken: WHEN_TAKEN };

class Darkroom {
  #studio = new Studio();

  /** false: no frames for now, try again later. */
  get ready() {
    return this.#studio.ready;
  }

  /** The layers of a frame: {sky, land, animal, near}, and `ink`, its darkest colour. */
  layers({ entry, look, biome, daylight, finish, seed }) {
    const c = printColours(biome, daylight, FILM);
    const pose = this.#studio.picture({
      entry, tint: lookTint(coatOf(entry), look, CONFIG.SKINS), left: seed % 2 === 0, mirror: finish >= FILM.MIRROR, night: daylight === 'night', sun: c.sun, ground: c.ground,
    });
    return { ...backdrop({ biome, daylight, seed, ...pose }), animal: copyOf(pose.canvas), ink: c.near };
  }

  #develop(print, words = {}) {
    return new Frame({ ...this.layers(print), ...words, finish: print.finish, texture: FILM.TEXTURE_OF[print.entry.group] });
  }

  /**
   * @param {{entry:object, look:string, finish:number, biome:string, daylight:string, seed:number, number:number,
   *          size?:number, build?:number, photo?:CanvasImageSource}} print
   *   number: on the edge of the film; size, build: of this very animal, 0…1 (core/wildlife/size.js); photo: for the back
   */
  frame(print) {
    const { entry, look, finish } = print;
    const role = { icon: ROLES[entry.role].icon, crayon: CRAYONS[HUE_OF.role[entry.role]] };
    const words = {
      ...wordsOn(print, SPECIES_INFO[entry.id], CONFIG, SAY),
      name: entry.name, sci: entry.sci, rarity: entry.rarity, role, number: String(print.number), finish: FINISHES[finish], plain: !finish,
      tint: lookTint(entry.tint, look, CONFIG.SKINS),
    };
    return this.#develop(print, { words: front(words), back: () => back({ ...words, photo: print.photo }) });
  }

  /** A flat picture of a frame. wide: in pixels; page: the colour behind its holes; words: false when a page writes them over it */
  still(print, { wide, page, words = false }) {
    const frame = words ? this.frame(print) : this.#develop(print);
    const high = Math.round((wide * FRAME.H) / FRAME.W);
    const picture = paper(wide, high, (g) => {
      g.fillStyle = page;
      g.fillRect(0, 0, wide, high);
      g.imageSmoothingQuality = 'high';
      g.drawImage(this.#studio.still(frame), 0, 0, wide, high);
    });
    frame.dispose();
    return picture;
  }
}

let room = null;
/** The only one: it has a WebGL context of its own. */
export const darkroom = () => (room ??= new Darkroom());

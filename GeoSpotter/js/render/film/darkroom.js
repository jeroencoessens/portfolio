// Makes frames of film. A print is a few words of data (core/rolls.js): which animal, in which look, where and when, on which
// finish. Everything you see follows from it, so a frame can be made again at any time, on any device.
//
//   frame(print)  the real thing: a mesh you can tilt, develop and turn over (frame.js)
//   still(print)  a small flat picture of it, for the pages of the collection

import { CONFIG } from '../../config.js';
import { foodLabel, groupHas } from '../../core/groups.js';
import { lengthText, measure, weightText } from '../../core/size.js';
import { coatOf, lookName, lookTint, usualLook } from '../../core/skins.js';
import { MIRROR, TEXTURE_OF } from '../../data/film.js';
import { SPECIES_INFO } from '../../data/species-info.js';
import { CRAYONS, HUE_OF } from '../../data/theme.js';
import { APPROACHES, ROLES } from '../../data/types.js';
import { WORDS } from '../../data/words.js';
import { DAYLIGHT_ICON, WHEN_TAKEN } from '../../data/world-labels.js';
import { backdrop, palette } from './backdrop.js';
import { Frame, copyOf } from './frame.js';
import { FRAME } from './layout.js';
import { Studio } from './studio.js';
import { back, front } from './words.js';

const { FINISHES } = CONFIG.ROLLS;
const USUAL = usualLook(CONFIG.SKINS);

class Darkroom {
  #studio = new Studio();

  /** The animal of a print and what's around it, in layers, far to near. */
  layers({ entry, look, biome, daylight, finish, seed }) {
    const c = palette(biome, daylight);
    const pose = this.#studio.picture({
      entry, tint: lookTint(coatOf(entry), look, CONFIG.SKINS), left: seed % 2 === 0, mirror: finish >= MIRROR, night: daylight === 'night', sun: c.sun, ground: c.ground,
    });
    return { ...backdrop({ biome, daylight, seed, ...pose }), animal: copyOf(pose.canvas), ink: c.near };
  }

  #develop(print, words = {}) {
    return new Frame({ ...this.layers(print), ...words, finish: print.finish, texture: TEXTURE_OF[print.entry.group] });
  }

  /**
   * @param {{entry:object, look:string, finish:number, biome:string, daylight:string, seed:number, number:number, size?:number, build?:number, photo?:CanvasImageSource}} print
   *   number: written on the edge of the film; size, build: of this very animal (core/size.js); photo: the one you took, for the back
   */
  frame(print) {
    const { entry, look, finish, daylight } = print;
    const info = SPECIES_INFO[entry.id];
    const { cm, g } = print.size === undefined ? {} : measure(info, print, CONFIG.SIZES);
    const facts = [
      cm && { icon: 'ui:ruler', text: lengthText(cm) },
      g && { icon: 'ui:weight', text: weightText(g) },
      entry.time.length < 3 && { icon: DAYLIGHT_ICON[daylight], text: WHEN_TAKEN[daylight] },
    ].filter(Boolean);
    const role = ROLES[entry.role];
    const crayon = CRAYONS[HUE_OF.role[entry.role]];
    const approach = APPROACHES[entry.approach];
    const notes = [
      { title: WORDS.print.did, text: info.facts[0] },
      { title: role.label, text: role.does, color: crayon.deep },
      { title: approach.mode, text: approach.tip },
      { title: groupHas(CONFIG.GROUPS, entry, 'farmed') ? WORDS.print.farmed : WORDS.print.where, text: info.spot },
      { title: foodLabel(CONFIG.GROUPS, entry), text: info.food },
    ];
    const words = { name: entry.name, sci: entry.sci, number: String(print.number), finish: FINISHES[finish] };
    return this.#develop(print, {
      words: front({ ...words, rarity: entry.rarity, role: { icon: role.icon, color: crayon.bright }, plain: !finish, facts, look: look === USUAL ? '' : lookName(look, CONFIG.SKINS) }),
      back: () => back({ ...words, tint: lookTint(entry.tint, look, CONFIG.SKINS), notes, photo: print.photo }),
    });
  }

  /**
   * A print as a flat picture. Without its words, because a page writes those over it (ui/film.js): sharper, and readable aloud.
   * @param {{wide:number, page:string, words?:boolean}} o  wide: in pixels; page: the colour you see through its holes
   */
  still(print, { wide, page, words = false }) {
    const frame = words ? this.frame(print) : this.#develop(print);
    const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: Math.round((wide * FRAME.H) / FRAME.W) });
    const g = canvas.getContext('2d');
    g.fillStyle = page;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(this.#studio.still(frame), 0, 0, canvas.width, canvas.height);
    frame.dispose();
    return canvas;
  }
}

let room = null;
/** The one darkroom of the page, made when it's first needed: it has a WebGL context of its own. */
export const darkroom = () => (room ??= new Darkroom());

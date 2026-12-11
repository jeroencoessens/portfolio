// The bottom-centre close button (Pokémon GO style): one round white X for every close or leave
// (the menu sheet, the place card, the photo game, the context popover). The Unity app uses the
// same spec (UI rule shared by both prototypes, AGENTS.md "HUD"). Cards with their own Continue
// button (the photo reveal, moment cards) don't get one. Escape and tap-outside still close too.
// Style: .btn-close-dock in css/controls.css.

import { svgIcon } from '../data/icons.js';
import { esc } from './format.js';

/** Markup for the close dock button. @param {string} id @param {string} [label] its aria-label */
export const closeDock = (id, label = 'Close') =>
  `<button class="btn-round btn-close-dock" id="${esc(id)}" type="button" aria-label="${esc(label)}">${svgIcon('ui:x', { size: 26 })}</button>`;

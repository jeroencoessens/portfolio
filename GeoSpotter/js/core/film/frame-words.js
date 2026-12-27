// What a frame of film says: the facts under the picture and the field notes on its back.

import { foodLabel, groupHas } from '../wildlife/groups.js';
import { lengthText, measure, weightText } from '../wildlife/size.js';
import { lookName, usualLook } from '../wildlife/skins.js';

/**
 * @param {{entry:object, look:string, size?:number, build?:number, daylight:string}} print  size, build: of this very animal (core/wildlife/size.js)
 * @param {object} info  what SPECIES_INFO has of its species
 * @param {{GROUPS:object, SIZES:object, SKINS:object}} rules  CONFIG
 * @param {{print:object, roles:object, approaches:object, daylightIcon:object, whenTaken:object}} say
 *   WORDS.print; ROLES and APPROACHES; DAYLIGHT_ICON and WHEN_TAKEN of data/world/world-labels.js
 * @returns {{look:string, facts:{icon:string, text:string}[], notes:{title:string, text:string|null}[]}}
 *   look: '' for the usual one; notes: the most important first (the last ones go when they don't all fit); the second is about its role
 */
export function wordsOn({ entry, look, size, build, daylight }, info, { GROUPS, SIZES, SKINS }, say) {
  const { cm, g } = size === undefined ? {} : measure(info, { size, build }, SIZES);
  const role = say.roles[entry.role];
  const approach = say.approaches[entry.approach];
  return {
    look: look === usualLook(SKINS) ? '' : lookName(look, SKINS),
    facts: [
      cm && { icon: 'ui:ruler', text: lengthText(cm) },
      g && { icon: 'ui:weight', text: weightText(g) },
      entry.time.length < 3 && { icon: say.daylightIcon[daylight], text: say.whenTaken[daylight] },
    ].filter(Boolean),
    notes: [
      { title: say.print.did, text: info.facts[0] },
      { title: role.label, text: role.does },
      { title: approach.mode, text: approach.tip },
      { title: groupHas(GROUPS, entry, 'farmed') ? say.print.farmed : say.print.where, text: info.spot ?? null },
      { title: foodLabel(GROUPS, entry), text: info.food ?? null },
    ].filter(({ text }) => text),
  };
}

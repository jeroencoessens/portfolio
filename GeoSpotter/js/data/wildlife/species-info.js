// More about each species. This file joins the entries in species/*-info.js. Their fields; weight, status and life may be missing:
//   size     [measure, smallest, largest] in CENTIMETRES, for a grown one; measure: a key of MEASURES
//   weight   [lightest, heaviest] in GRAMS
//   family   its Latin name, a key of FAMILIES in species/families.js. The game gets "True owls (Strigidae)".
//   status   how the species is doing in the wild: a key of STATUS, after the IUCN Red List. Left out where it isn't assessed or sources disagree.
//   threats  added here: the ids of its THREATS (threats.js)
//   life     how long it lives. Farm animals: how long they could live, and how long they get on a farm.
//   food     animals: what they eat. Plants and trees: whom they feed. Fungi and lichens: what they grow on.
//   spot     a tip for finding it outside, and for keeping your distance where that matters. Farm animals: what to look for at a sanctuary.
//   facts    one or two more, besides the catalogue's `fact`
// spot and facts are true, friendly sentences in our own words, at most 170 characters: no gore, nothing about eating the species, no shaky numbers.

import { THREATS, threatsOf } from './threats.js';
import { FAMILIES } from './species/families.js';
import { EVERYWHERE_INFO } from './species/everywhere-info.js';
import { EUROPE_INFO } from './species/europe-info.js';
import { ASIA_INFO } from './species/asia-info.js';
import { AFRICA_INFO } from './species/africa-info.js';
import { AMERICAS_INFO } from './species/americas-info.js';
import { OCEANIA_INFO } from './species/oceania-info.js';
import { FARM_INFO } from './species/farm-info.js';

export const MEASURES = {
  length: 'Length',
  height: 'Height',
  shoulder: 'Height at the shoulder',
  body: 'Body length',
  wingspan: 'Wingspan',
  shell: 'Shell',
  cap: 'Width of the cap',
  flower: 'Width of the flower',
  patch: 'Width of the patch',
};

export const STATUS = { LC: 'Doing well', NT: 'Nearly threatened', VU: 'Vulnerable', EN: 'Endangered', CR: 'Critically endangered', DO: 'Kept by people' };

export { THREATS };

export const SPECIES_INFO = Object.fromEntries(
  [EVERYWHERE_INFO, EUROPE_INFO, ASIA_INFO, AFRICA_INFO, AMERICAS_INFO, OCEANIA_INFO, FARM_INFO].flatMap(Object.entries).map(([id, info]) => [
    id,
    { ...info, family: `${FAMILIES[info.family]} (${info.family})`, threats: threatsOf(id) },
  ])
);

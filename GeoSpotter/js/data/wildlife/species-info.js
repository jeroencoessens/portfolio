// What the collection tells you about each species, next to the catalogue's own `fact`: how big it gets, how long it lives, what it eats,
// how it's doing and how to find it. The entries are in species/*-info.js, beside the catalogue's; this file says what the fields
// mean and joins them. Loaded when the game first needs it (app/, ui/), exported to the Unity app by its Tools/sync-web.sh.
//
// Fields (all but `size`, `family`, `spot` and `facts` may be missing: leave out what isn't well known)
//   size     [measure, smallest, largest] in CENTIMETRES, for a grown one. `measure` is a key of MEASURES. The size of one you photograph
//            lies between the two (core/wildlife/size.js).
//   weight   [lightest, heaviest] in GRAMS. Left out for plants, trees, fungi and most small creatures.
//   family   Its Latin name; data/wildlife/species/families.js has what people call it. The game gets both: "True owls (Strigidae)".
//   status   How the species is doing in the wild: a key of STATUS, after the IUCN Red List. Left out where it hasn't been assessed or the
//            sources disagree.
//   threats  Added here: why it isn't doing well, for those that aren't (threats.js).
//   life     How long it lives. Farm animals: how long they could live, and how long they get on a farm.
//   food     Animals: what they eat. Plants and trees: whom they feed. Fungi and lichens: what they grow on.
//   spot     A tip for finding it outside, with a word about keeping your distance where that matters. Farm animals: what to look for at a
//            sanctuary.
//   facts    One or two more true, friendly sentences. The catalogue's `fact` is the first; don't repeat it.
//
// Written in our own words, for families: no gore, nothing about eating the species, no shaky numbers. Drafted offline with AI, so a
// person has to check them (tools/species.html).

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

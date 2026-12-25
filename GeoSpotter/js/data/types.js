// The two types of a species (`role` and `approach` in the catalogue): a colour, an icon and a word you recognise anywhere, as
// in a card game. But nobody is strong against anybody here.
//   • ROLES: what it does for the rest of nature. Every role helps others along, so together they go round in a circle.
//   • APPROACHES: how you photograph it with respect. Each one is a mode on a real camera, with the setting that matters
//     most, so whoever learns the animals learns to photograph. What they change in the photo game: CONFIG.SNAP.APPROACH.
// Only constants: exported to the Unity app. The words are drafts, like the facts: a person has to check them.

/** `does` = one line about the role; `helps` = the roles that need it most. */
export const ROLES = {
  blossom: { label: 'Bee café', icon: 'art:flower', color: '#d6579b', does: 'Feeds bees, butterflies and other insects with its flowers.', helps: ['pollinator'] },
  feeder: { label: 'Feeder', icon: 'ui:acorn', color: '#2f9457', does: 'Feeds others: with berries, nuts and leaves, or below the ground.', helps: ['nibbler', 'sower', 'catcher'] },
  pollinator: { label: 'Pollinator', icon: 'art:bee', color: '#d18a00', does: 'Takes pollen from flower to flower, so they can make seeds.', helps: ['blossom', 'feeder'] },
  sower: { label: 'Seed carrier', icon: 'ui:seed', color: '#a2673a', does: 'Eats fruit or hides nuts, and so plants new ones far away.', helps: ['feeder'] },
  nibbler: { label: 'Nibbler', icon: 'ui:nibble', color: '#6b9a26', does: 'Eats leaves, grass or seeds, so no plant takes over.', helps: ['blossom', 'hunter'] },
  catcher: { label: 'Bug catcher', icon: 'ui:web', color: '#16939a', does: 'Keeps insects and other small animals in balance.', helps: ['feeder', 'blossom'] },
  hunter: { label: 'Hunter', icon: 'ui:claw', color: '#c94a36', does: 'Keeps other animals in balance, so none of them takes over.', helps: ['feeder'] },
  recycler: { label: 'Recycler', icon: 'ui:loop', color: '#7d57c2', does: 'Clears up what is left behind, and turns it into new soil.', helps: ['feeder', 'blossom'] },
  builder: { label: 'Home maker', icon: 'ui:house', color: '#4673b5', does: 'Makes a place where others can live: a hole, a burrow, a dune, a hiding place.', helps: ['catcher', 'hunter'] },
  free: { label: 'Free', icon: 'ui:free', color: '#d9466f', does: 'Owes nobody anything. Here it just gets to live.', helps: [] },
};

/**
 * `mode` = its name on a camera; `tip` = what to do, said before the shot; `why` = what the camera did, said with the photo.
 * The lens and the opening of each are in CONFIG.SNAP.APPROACH.
 */
export const APPROACHES = {
  wary: { label: 'Wary', mode: 'Long lens', icon: 'ui:tele', tip: 'Stay back: let the lens come closer, not you.', why: 'A long lens let you keep your distance.' },
  quick: { label: 'Quick', mode: 'Fast shutter', icon: 'ui:stopwatch', tip: 'It never sits still. A fast shutter freezes it.', why: 'A fast shutter froze it as it moved.' },
  tiny: { label: 'Tiny', mode: 'Macro', icon: 'ui:macro', tip: 'Get down low and come close: this one lets you.', why: 'A small opening keeps more of something tiny sharp.' },
  night: { label: 'Nocturnal', mode: 'Night', icon: 'ui:moon', tip: 'No flash: it dazzles them. Hold still and let the light in.', why: 'No flash: a wide opening and a slow shutter let the light in.' },
  calm: { label: 'Easy-going', mode: 'Portrait', icon: 'ui:eye', tip: 'Kneel to its eye level and wait for a moment.', why: 'A wide opening blurs what is behind it.' },
  scenic: { label: 'Scenic', mode: 'Landscape', icon: 'ui:mountain', tip: 'Step back and show where it lives.', why: 'A wide lens shows where it lives.' },
};

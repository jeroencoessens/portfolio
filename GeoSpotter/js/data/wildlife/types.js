// The two types of a species in the catalogue: its `role` in nature, and the `approach` to photograph it with respect.

/** helps: the roles that need it most. */
export const ROLES = {
  blossom: { label: 'Bee café', icon: 'art:flower', does: 'Feeds bees, butterflies and other insects with its flowers.', helps: ['pollinator'] },
  feeder: { label: 'Feeder', icon: 'ui:acorn', does: 'Feeds others: with berries, nuts and leaves, or below the ground.', helps: ['nibbler', 'sower', 'catcher'] },
  pollinator: { label: 'Pollinator', icon: 'art:bee', does: 'Takes pollen from flower to flower, so they can make seeds.', helps: ['blossom', 'feeder'] },
  sower: { label: 'Seed carrier', icon: 'ui:seed', does: 'Eats fruit or hides nuts, and so plants new ones far away.', helps: ['feeder'] },
  nibbler: { label: 'Nibbler', icon: 'ui:nibble', does: 'Eats leaves, grass or seeds, so no plant takes over.', helps: ['blossom', 'hunter'] },
  catcher: { label: 'Bug catcher', icon: 'ui:web', does: 'Keeps insects and other small animals in balance.', helps: ['feeder', 'blossom'] },
  hunter: { label: 'Hunter', icon: 'ui:claw', does: 'Keeps other animals in balance, so none of them takes over.', helps: ['feeder'] },
  recycler: { label: 'Recycler', icon: 'ui:loop', does: 'Clears up what is left behind, and turns it into new soil.', helps: ['feeder', 'blossom'] },
  builder: { label: 'Home maker', icon: 'ui:house', does: 'Makes a place where others can live: a hole, a burrow, a dune, a hiding place.', helps: ['catcher', 'hunter'] },
  free: { label: 'Free', icon: 'ui:free', does: 'Owes nobody anything. Here it just gets to live.', helps: [] },
};

/** mode: its name on a camera; tip: said before the shot; why: said with the photo. What each changes in the photo game: CONFIG.SNAP.APPROACH. */
export const APPROACHES = {
  wary: { label: 'Wary', mode: 'Long lens', icon: 'ui:tele', tip: 'Stay back: let the lens come closer, not you.', why: 'A long lens let you keep your distance.' },
  quick: { label: 'Quick', mode: 'Fast shutter', icon: 'ui:stopwatch', tip: 'It never sits still. A fast shutter freezes it.', why: 'A fast shutter froze it as it moved.' },
  tiny: { label: 'Tiny', mode: 'Macro', icon: 'ui:macro', tip: 'Get down low and come close: this one lets you.', why: 'A small opening keeps more of something tiny sharp.' },
  night: { label: 'Nocturnal', mode: 'Night', icon: 'ui:moon', tip: 'No flash: it dazzles them. Hold still and let the light in.', why: 'No flash: a wide opening and a slow shutter let the light in.' },
  calm: { label: 'Easy-going', mode: 'Portrait', icon: 'ui:eye', tip: 'Kneel to its eye level and wait for a moment.', why: 'A wide opening blurs what is behind it.' },
  scenic: { label: 'Scenic', mode: 'Landscape', icon: 'ui:mountain', tip: 'Step back and show where it lives.', why: 'A wide lens shows where it lives.' },
};

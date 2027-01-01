/** Everything the game says. Short: pictures do most of it. */
export const TITLE = { name: 'Animal Escape', play: 'Play', wait: 'One moment…', failed: 'The game could not load. The first time it needs an internet connection.' };

/** Small hints, each until you have done it once. */
export const HINTS = {
  roll: 'Tap to roll',
  shed: 'Open the hatches. At the second lamp you run.',
  build: 'People gave hearts. Build something.',
  choose: 'Choose what to build',
  times: 'Friends run along. Every roll counts double, and takes double.',
  truck: 'A truck! Overtake it before it gets to your home.',
  pen: 'They caught you. A double opens the gate for everybody.',
  leap: 'Once in every lap: one leap, exactly this far.',
  today: 'There are dice for you here.',
};

export const PLACES = {
  shelter: { name: 'Shelter', text: 'More hearts for everybody you free' },
  garden: { name: 'Garden', text: 'More hearts on every meadow' },
  pond: { name: 'Pond', text: 'More dice after a mud bath' },
  clinic: { name: 'Clinic', text: 'More friends find their way to you' },
  lookout: { name: 'Lookout', text: 'More neighbours who keep watch' },
};
export const LOOKOUT = {
  treehouse: 'Treehouse', windmill: 'Windmill', mill: 'Mill', belltower: 'Bell tower', observatory: 'Observatory', lighthouse: 'Lighthouse',
};

/** Who you meet. `who` is the animal in the picture, or an icon. */
export const SURPRISES = {
  path: { who: 'deer', title: 'A way through the wood', text: 'The deer knows one. Straight to the next shed.' },
  butterflies: { icon: 'butterfly', title: 'Butterflies', text: 'Where they have been, flowers grow.' },
  squirrel: { who: 'squirrel', title: 'A squirrel', text: 'It had some dice left from last winter.' },
  neighbour: { icon: 'person', title: 'A neighbour', text: '“I did not know. How can I help?”' },
  school: { icon: 'lantern', title: 'A school class', text: 'They want to keep watch tonight.', full: 'They came to say hello.' },
  bees: { icon: 'flower', title: 'The bees are back', text: 'More flowers, more bees, more hearts.' },
  well: { icon: 'well', title: 'A wishing well', text: 'What do you need?' },
  party: { icon: 'paw', title: 'Everybody is here', text: 'A party, for no reason at all.' },
  reporter: { icon: 'camera', title: 'A reporter', text: 'With people watching, there are fewer lamps in the next shed.' },
  rainbow: { icon: 'rainbow', title: 'A rainbow', text: 'The next roll brings twice the hearts.' },
};

/** Short texts that float over the world. */
export const NOTES = { nobody: 'We will be back', empty: 'No dice left', truck: 'The truck turns back' };

export const CARDS = {
  pip: { name: 'Pip', number: 4271, text: 'You got out. The others are still inside.', go: 'Go back for them' },
  friend: { was: 'Number', hello: 'Hello' },
  together: { title: 'Together again', text: 'The whole family is out.' },
  times: { title: 'More friends run along' },
  pen: { out: 'Everybody out!', stays: 'Somebody opens the gate for you.' },
  held: { title: 'Not today.', text: 'The neighbours stood in the way. The truck turns back.' },
  broken: { title: 'They broke something', text: 'Nobody was taken. We build it again.' },
  welcome: { title: 'You are back', visitors: 'Visitors left hearts', held: 'The neighbours sent a truck away', broken: 'A truck came by. Nobody was taken, but something broke.' },
  free: { title: 'The farm is closed.', text: 'Nobody stays behind.', next: 'To the next planet', all: 'everybody' },
  ended: { title: 'Six farms. All closed.', text: 'Everybody you met has a name and a home now. And there are more planets, if you want to go on.', next: 'Go on' },
  empty: { title: 'Time for a nap', text: 'The dice come back by themselves. See you in a while.' },
};

export const SHEETS = {
  friends: { title: 'Free', lead: 'You run in front', leads: 'Runs in front', hidden: 'Still inside', gift: 'Next gift' },
  today: { title: 'Today', gift: 'Good morning', all: 'All three' },
  settings: {
    title: 'Settings', sound: 'Sound', buzz: 'Vibration', calm: 'Less movement', dice: '300 dice, to try things', finish: 'Finish this planet', again: 'Start over',
    sure: 'Everything starts again. Sure?', yes: 'Start over', no: 'Keep it', back: 'Back to the portfolio',
  },
};
export const TASKS = {
  roll: 'Roll', plant: 'Plant a meadow', lap: 'Come home', free: 'Free animals', build: 'Build', shed: 'Open a shed', surprise: 'Meet somebody', truck: 'Stop the truck',
};
/** What the buttons are called for who cannot see them. */
export const LABELS = {
  roll: 'Roll the dice', hearts: 'Hearts', dice: 'Dice', watch: 'Neighbours who keep watch', times: 'How many run along', leap: 'Leap', friends: 'Friends',
  build: 'Build', today: 'Today', settings: 'Settings', close: 'Close', hatch: 'Hatch', truck: 'The truck', ok: 'Go on', stop: 'Stop rolling',
};

/** Everything the game says. Short: pictures do most of it. */
export const TITLE = 'Animal Escape';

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
  sanctuary: 'Everybody you free lives together from now on. Go and see them.',
  treats: 'You found something they like. Bring it to them.',
  feed: 'Bring something. Every time a flower grows.',
  planets: 'You can always go back to a planet that is free.',
  walk: 'Tap the path to walk there',
  far: 'How far do you go? Whoever stands there walks along.',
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
export const NOTES = { again: 'Once more', nobody: 'We will be back', empty: 'No dice left', truck: 'The truck turns back' };

export const CARDS = {
  pip: { name: 'Pip', number: 4271, text: 'You got out. The others are still inside.', go: 'Go back for them' },
  friend: { was: 'Number', once: (number) => `Once just number ${number}.`, hello: 'Hello' },
  together: { title: 'Together again', text: 'The whole family is out.' },
  times: { title: 'More friends run along' },
  pen: { out: 'Everybody out!', stays: 'Somebody opens the gate for you.' },
  held: { title: 'Not today.', text: 'The neighbours stood in the way. The truck turns back.' },
  broken: { title: 'They broke something', text: 'Nobody was taken. We build it again.' },
  welcome: { title: 'You are back', visitors: 'Visitors left hearts', held: 'The neighbours sent a truck away', broken: 'A truck came by. Nobody was taken, but something broke.' },
  free: { title: 'The farm is closed.', text: 'Nobody stays behind.', next: 'Go on', all: 'everybody' },
  moved: { title: 'Sanctuary', first: 'Everybody you free comes to live here.', text: 'Twelve more friends have a home now.', visit: 'Visit them', next: 'To the next planet' },
  basket: { title: 'For your friends', text: 'You find more of it on the way. Everybody gets three flowers.' },
  wreath: { title: 'All three flowers', text: 'Who wears them leaps twice in every lap, when they run in front.' },
  happy: { title: 'They have all they want', text: 'One more die for you, every morning.' },
  everybody: { title: 'All of them are happy', text: 'Eighteen families, and not one number left.' },
  ended: { title: 'Six farms. All closed.', text: 'Everybody you met has a name and a home now. And there are more planets, if you want to go on.', next: 'Go on' },
  empty: { title: 'Time for a nap', text: 'The dice come back by themselves. See you in a while.', free: 'The dice come back by themselves. Meanwhile, a parade takes none.', walk: 'To the planets' },
};

/** All planets, and what you do where it is free already. */
export const PLANETS = { sanctuary: 'Sanctuary', play: 'Play', visit: 'Visit', back: 'Planets', stop: 'Finish' };
export const PARADE = { name: 'Parade', steps: (n) => `${n} steps together`, better: 'The most you ever had here.', best: (n) => `Your best here is ${n}.`, again: 'Again' };

export const SHEETS = {
  friends: { title: 'Free', lead: 'You run in front', leads: 'Runs in front', hidden: 'Still inside', gift: 'Next gift' },
  yard: { title: 'A home in the sanctuary', give: 'Something to eat', full: 'They have all they want.' },
  today: { title: 'Today', gift: 'Good morning', all: 'All three' },
  settings: {
    title: 'Settings', sound: 'Sound', buzz: 'Vibration', calm: 'Less movement', dice: '300 dice, to try things', finish: 'Finish this planet', again: 'Start over',
    sure: 'Everything starts again. Sure?', yes: 'Start over', no: 'Keep it', back: 'Back to the portfolio',
  },
};
export const TASKS = {
  feed: 'Bring something to eat', parade: 'Walk in a parade', roll: 'Roll', plant: 'Plant a meadow', lap: 'Come home', free: 'Free animals', build: 'Build', shed: 'Open a shed', surprise: 'Meet somebody', truck: 'Stop the truck',
};
/** What the buttons are called for who cannot see them. */
export const LABELS = {
  roll: 'Roll the dice', hearts: 'Hearts', dice: 'Dice', watch: 'Neighbours who keep watch', times: 'How many run along', leap: 'Leap', friends: 'Friends',
  treats: 'Something to eat, for the sanctuary', planets: 'All planets', steps: 'Steps together', throws: 'How many times you throw', previous: 'The home before', next: 'The next home',
  build: 'Build', today: 'Today', settings: 'Settings', close: 'Close', hatch: 'Hatch', truck: 'The truck', ok: 'Go on', stop: 'Stop rolling',
};

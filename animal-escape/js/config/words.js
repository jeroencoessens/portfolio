/** Everything the game says. Short: pictures do most of it. */
export const TITLE = 'Animal Escape';

/** Small hints, each until you have done it once. */
export const HINTS = {
  roll: 'Tap to roll',
  hold: 'Hold it to keep rolling',
  shed: 'Open the hatches. At the second lamp you run.',
  build: 'People gave hearts. Build something.',
  goal: 'All five places ready? Then the farm closes, and everybody is free.',
  more: 'Hold the button to build on.',
  times: 'Tap to take them along',
  truck: 'A truck! Overtake it before it gets to your home.',
  pen: 'They caught you. A double opens the gate for everybody.',
  leap: 'Once in every lap: one leap, exactly this far.',
  gift: 'Everybody you free fills the ring. When it is full, there is a gift.',
  today: 'There are dice for you here.',
  sanctuary: 'Everybody you free lives together from now on. Go and see them.',
  treats: 'You found something they like. Bring it to them.',
  feed: 'Bring something. Every time a flower grows.',
  planets: 'You can always go back to a planet that is free.',
  walk: 'Tap the path to walk there',
  far: 'How far do you go? Whoever stands there walks along.',
};

/** What lies on the route. You also read it when you touch a tile. */
export const TILES = {
  home: { name: 'Home', text: 'Hearts for every lap. Twice as many when you land here.' },
  meadow: { name: 'Meadow', text: 'Hearts, and it grows. More flowers, more hearts.' },
  shed: { name: 'Shed', text: 'Open the hatches. Everybody you let out is free.' },
  watch: { name: 'Neighbours', text: 'One more who keeps watch. Each of them sends a truck away.' },
  mud: { name: 'Mud', text: 'A bath, a rest, and some dice.' },
  pen: { name: 'Pen', text: 'They caught you. A double opens the gate for everybody.' },
  surprise: { name: 'Surprise', text: 'Somebody you meet. It is always something good.' },
};

/** The places you build. `sign`: what they bring more of. */
export const PLACES = {
  shelter: { name: 'Shelter', text: 'More hearts for everybody you free', sign: 'heart' },
  garden: { name: 'Garden', text: 'More hearts on every meadow', sign: 'heart' },
  pond: { name: 'Pond', text: 'More dice after a mud bath', sign: 'die' },
  clinic: { name: 'Clinic', text: 'More friends find their way to you', sign: 'paw' },
  lookout: { name: 'Lookout', text: 'More neighbours, more hearts a lap', sign: 'heart' },
};
export const LOOKOUT = {
  treehouse: 'Treehouse', windmill: 'Windmill', mill: 'Mill', belltower: 'Bell tower', observatory: 'Observatory', lighthouse: 'Lighthouse',
};

/**
 * What the game explains on a card, the first time you need it: a picture, a few words, and how many if that matters.
 * @type {Record<string, {title:string, go?:string, lines:(n?:number) => [string, string, string?][]}>}
 */
export const LESSONS = {
  along: {
    title: 'Friends run along',
    lines: (n) => [
      ['die', `A roll takes ${n} dice.`, `×${n}`],
      ['heart', `Everything you get counts ${n} times.`, `×${n}`],
      ['paw', 'The more friends, the more can run along.'],
    ],
  },
  sanctuary: {
    title: 'The sanctuary',
    lines: () => [
      ['apple', 'You find treats on the route. Bring them here.'],
      ['flower', 'Every time a flower grows: three for everybody.'],
      ['leap', 'With all three they leap twice in every lap, when they run in front.', '×2'],
      ['sun', 'A whole family in flower: one more die, every morning.', '+1'],
    ],
  },
  parade: {
    title: 'Parade', go: 'Start',
    lines: (n) => [
      ['die', `${n} throws. Go with one die, with the other, or with both.`],
      ['paw', 'Stop where a friend stands, and they walk along.'],
      ['star', 'Every tile counts for everybody who walks. So friends first!'],
    ],
  },
};

/** The pages of "How to play". The last two come when there is a planet that is free. */
export const GUIDE = {
  title: 'How to play',
  round: {
    title: 'How it goes', icon: 'die',
    lines: [
      ['die', 'Roll, and hop round the planet. Hold the button to keep rolling.'],
      ['paw', 'Free everybody you find.'],
      ['heart', 'People see it, and give hearts.'],
      ['build', 'Build five places with them. All ready? Then the farm closes, and everybody is free.'],
      ['leap', 'Once in every lap you can leap, exactly as far as it says.'],
      ['moon', 'No dice left? They come back by themselves.'],
    ],
  },
  tiles: {
    title: 'Where you land', icon: 'home', way: 'On the way',
    lines: [
      ['heart', 'Hop over hearts to take them.'],
      ['apple', 'Treats, for the sanctuary.'],
      ['truck', 'Overtake the truck, and everybody in it is free. Else it drives to your home, and may break something.'],
    ],
  },
  friends: {
    title: 'Friends', icon: 'paw', along: 'So many friends, so many times',
    lines: [
      ['paw', 'Every planet has three families of four. A whole family brings dice.', '4'],
      ['die', 'Friends can run along. A roll takes more dice, and everything you get counts as many times.', '×2'],
      ['leap', 'Tap a friend to let them run in front. Everybody leaps a different way.'],
      ['gift', 'Everybody you free fills the ring around the paw. When it is full, there is a gift.'],
    ],
  },
  build: {
    title: 'Building', icon: 'build', step: 'a step',
    lines: [['planet', 'All five ready? Then the farm closes, and you fly to the next planet.']],
  },
  sanctuary: { title: 'The sanctuary', icon: 'flower' },
  parade: { title: 'Parade', icon: 'star', lines: [['sun', 'It takes no dice, and you can walk as often as you like.']] },
};

/** What you read when you touch a counter, or change how many run along. */
export const ABOUT = {
  hearts: 'People give hearts for everybody you free. You build with them.',
  watch: 'Neighbours who keep watch. Each of them sends one truck away.',
  times: (n) => (n > 1 ? `A roll takes ${n} dice, and everything counts ${n} times.` : 'You run alone. A roll takes one die.'),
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
export const NOTES = { again: 'Once more', nobody: 'We will be back', empty: 'No dice left' };

export const CARDS = {
  pip: { name: 'Pip', number: 4271, text: 'You got out. The others are still inside.', go: 'Go back for them' },
  friend: { was: 'Number', once: (number) => `Once just number ${number}.`, hello: 'Hello', family: 'All four free' },
  together: { title: 'Together again' },
  times: { title: 'More friends run along', text: (n) => `You can take so many now that everything counts ${n} times.` },
  pen: { stays: 'Somebody opens the gate for you.' },
  held: { title: 'Not today.', text: 'The neighbours stood in the way. The truck turns back.' },
  broken: { title: 'They broke something', text: 'Nobody was taken. We build it again.' },
  welcome: {
    title: 'You are back', visitors: 'Visitors left hearts', held: 'The neighbours sent a truck away',
    broken: 'A truck came by. Nobody was taken, but something broke.',
  },
  free: { title: 'The farm is closed.', text: 'Nobody stays behind.', next: 'Go on' },
  moved: {
    title: 'Sanctuary', first: 'Everybody you free comes to live here.', text: 'Twelve more friends have a home now.',
    visit: 'Visit them', next: 'To the next planet',
  },
  wreath: { title: 'All three flowers', text: 'Who wears them leaps twice in every lap, when they run in front.' },
  happy: { title: 'They have all they want', text: 'One more die for you, every morning.' },
  everybody: { title: 'All of them are happy', text: 'Eighteen families, and not one number left.' },
  ended: { title: 'Six farms. All closed.', text: 'Everybody you met has a name and a home now. And there are more planets, if you want to go on.', next: 'Go on' },
  empty: {
    title: 'Time for a nap', text: 'The dice come back by themselves. See you in a while.',
    free: 'The dice come back by themselves. Meanwhile, a parade takes none.', walk: 'To the planets',
  },
};

/** All planets, and what you do where it is free already. */
export const PLANETS = { sanctuary: 'Sanctuary', play: 'Play', visit: 'Visit', back: 'Planets', stop: 'Finish' };
export const PARADE = {
  name: 'Parade', again: 'Again', better: 'The most you ever had here.', best: (n) => `Your best here is ${n}.`,
  steps: (n) => `${n} steps together`, least: (n) => `${n} steps`, next: (n) => `At ${n} steps:`,
};

export const SHEETS = {
  friends: { title: 'Free', lead: 'You run in front', leads: 'Runs in front', hidden: 'Still inside', gift: 'Until the next gift', times: 'Until more can run along' },
  yard: { title: 'A home in the sanctuary', give: 'Something to eat', full: 'They have all they want.', goal: 'Until there is one more die, every morning' },
  build: { repair: 'Repair', ready: 'Ready', part: 'Until everybody here is free' },
  today: { title: 'Today', gift: 'Good morning', all: 'All three' },
  settings: {
    title: 'Menu', guide: 'How to play', sound: 'Sound', buzz: 'Vibration', calm: 'Less movement',
    dice: 'More dice, to try things', finish: 'Finish this planet', again: 'Start over',
    sure: 'Everything starts again. Sure?', yes: 'Start over', no: 'Keep it', back: 'Back to the portfolio',
  },
};
export const TASKS = {
  roll: 'Roll', plant: 'Plant a meadow', lap: 'Come home', free: 'Free animals', build: 'Build', shed: 'Open a shed',
  surprise: 'Meet somebody', truck: 'Stop the truck', feed: 'Bring something to eat', parade: 'Walk in a parade',
};
/** What the buttons are called for who cannot see them. */
export const LABELS = {
  roll: 'Roll the dice', stop: 'Stop', times: 'How many run along', leap: 'Leap', hatch: 'Hatch', truck: 'The truck',
  hearts: 'Hearts', treats: 'Something to eat, for the sanctuary', watch: 'Neighbours who keep watch',
  friends: 'Friends', build: 'Build', today: 'Today', menu: 'Menu', guide: 'How to play', planets: 'All planets',
  steps: 'Steps together', throws: 'How many times you throw', previous: 'The home before', next: 'The next home', faster: 'Faster',
  close: 'Close', ok: 'Go on',
};

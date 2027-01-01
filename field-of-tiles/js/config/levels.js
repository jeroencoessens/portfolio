/**
 * What every level opens, from the second one on. Move a line, and it opens earlier or later: a planet from before
 * keeps what it has. First everything around your own home, then the whole planet.
 *
 * The rules and the menus ask for an `id`: game.levels.has('photos'). It stands on the level-up screen, with the
 * buildings in `also`. What is in `opens` comes along without a word. `lesson` has the first steps with it, see
 * js/sim/guide.js. {name} is somebody you go to. What is in none of these lines is there from the start.
 */
export const UNLOCKS = [
  {
    id: 'planet', icon: 'globe', name: 'Planet',
    text: 'See how much land we use for farmed animals, and how much of it you set free.',
  },
  {
    id: 'photos', icon: 'animals', name: 'Animals', also: ['CROPS'],
    text: 'When you build something, an animal may come out. <b>Take its photo</b> to collect it.',
    lesson: ['Take its <b>photo</b>', 'See it under :animals:Animals'],
  },
  {
    id: 'people', icon: 'talk', name: 'Farmers', also: ['PARTNER'],
    text: 'Few farmers chose it to be like this. <b>Ask what matters to them</b>, and listen. The right words free ' +
      'a farm at once.',
    lesson: [{ go: 'Walk to <b>{name}</b>', act: 'Talk with <b>{name}</b>' }],
  },
  {
    id: 'today', icon: 'today', name: 'Today', also: ['SANCTUARY'],
    text: 'Three small goals and a friend to visit, <b>new every day</b>. Skip a day, and you lose nothing.',
    lesson: ['Open :today:Today'],
  },
  {
    id: 'wild', icon: 'leaf', name: 'Wild places', opens: ['MEADOW', 'THICKET', 'WOODLAND'],
    text: 'Leave a tile to nature. It grows <b>while you are away</b>, and then an animal moves in.',
    lesson: [{ go: 'Walk to a <b>green tile</b>', act: 'Build a <b>Meadow</b> here' }],
  },
  {
    id: 'missions', icon: 'mission', name: 'Missions', opens: ['VOTES'],
    text: 'Help a Partner to become an <b>Advisor</b>, who can change industrial hubs too. Every mission brings ' +
      ':VOTES:votes.',
  },
  {
    id: 'walk', icon: 'walk', name: 'Auto-walk',
    text: 'It takes you from one red tile to the next, for :PITY:{pity.autoWalkPerSecond} per second.',
    lesson: ['Tap :walk:Auto-walk'],
  },
  {
    id: 'rolls', icon: 'film', name: 'Film rolls',
    text: 'Animals do more than say hello: they play, yawn and fall asleep. A film roll asks for <b>five of these ' +
      'moments</b>. Take your time.',
    lesson: ['Open your <b>film roll</b> under :animals:Animals', 'Take its photo when you see :film:'],
  },
  {
    id: 'looks', icon: 'unlock', name: 'New looks', opens: ['CREDITS'],
    text: ':VOTES:Votes unlock <b>other looks</b> for your buildings. The special ones take :CREDITS:credits, the ' +
      'rarest thing you collect.',
    lesson: [{ go: 'Walk to a <b>green tile</b>', act: 'Unlock a look under :build:Build' }],
  },
  {
    id: 'questions', icon: 'info', name: 'Questions',
    text: 'Curious why? <b>Tap a question</b> when it comes up. Under :globe:Planet you find all of them, and ' +
      'what could be.',
    lesson: ['Tap the <b>question</b>'],
  },
  {
    id: 'better', icon: 'up', name: 'Better buildings', also: ['TOWNSHIP'],
    text: 'With :PITY:insight you make <b>all buildings of a kind</b> better at once.',
    lesson: [{ go: 'Walk to a <b>green tile</b>', act: 'Tap :up: under :build:Build' }],
  },
  {
    id: 'travel', icon: 'travel', name: 'Travel',
    text: 'Fly to <b>any place on the planet</b>, for free. Talk with a farmer there, and what works in that ' +
      'region works everywhere.',
    lesson: ['Choose a place under :travel:Travel'],
  },
  {
    id: 'guardians', icon: 'gift', name: 'Guardians', opens: ['requests'],
    text: 'Free the farms around a guardian, and you get <b>a boat, a bus or a plane</b>.',
    lesson: ['Find one under :travel:Travel'],
  },
  {
    id: 'laws', icon: 'VOTES', name: 'Laws', also: ['ADVISOR'],
    text: 'With enough :VOTES:votes you pass a law. It works <b>in a whole region</b>, for good. Each of them exists ' +
      'somewhere already.',
    lesson: ['Tap your region under :travel:Travel'],
  },
  {
    id: 'stars', icon: 'star', name: 'Stars', also: ['RESERVE'],
    text: 'Every region has stars to earn, in any order. Each one brings :CREDITS:{stars.credits}.',
    lesson: ['Tap your region under :travel:Travel'],
  },
  {
    id: 'shop', icon: 'shop', name: 'Shop', also: ['NEW_TECH'],
    text: 'A <b>gift every day</b>, and you can trade what you have a lot of. Nothing costs real money.',
    lesson: ['Open the <b>Shop</b> under :menu:Menu'],
  },
  {
    id: 'real', icon: 'act', name: 'In real life',
    text: 'A plant-based meal, a letter, a good talk. What you do <b>outside the game</b> counts here too.',
    lesson: ['Open :today:Today'],
  },
];

/** The level at which everything is open. */
export const LAST = UNLOCKS.length + 1;
/** What you have at least when you open everything at once: enough to show each of them. */
export const PURSE = { SIGNUPS: 20000, VOTES: 5000, CREDITS: 20, PITY: 3000 };

const LEVELS = new Map(UNLOCKS.flatMap(({ id, also = [], opens = [] }, i) =>
  [id, ...also, ...opens].map((one) => [one, i + 2])));
/** The level that opens this. 1 is from the start. */
export const levelOf = (id) => LEVELS.get(id) ?? 1;

/** What brings XP: [entry under `xp` in economy.js, icon, name, what it takes]. */
export const EARNS = [
  ['free', 'liberate', 'Free a tile'],
  ['build', 'build', 'Build something'],
  ['partner', 'partner', 'Find a Partner'],
  ['grow', 'up', 'A Partner grows'],
  ['photo', 'photo', 'A new photo', 'photos'],
  ['roll', 'film', 'A film roll', 'rolls'],
  ['talk', 'talk', 'A good talk', 'people'],
  ['goal', 'today', 'A daily goal', 'today'],
  ['mission', 'mission', 'A mission', 'missions'],
  ['learn', 'book', 'Learn something', 'today'],
  ['vehicle', 'gift', 'A vehicle', 'guardians'],
  ['request', 'heart', 'Help somebody', 'requests'],
  ['law', 'VOTES', 'A law', 'laws'],
  ['star', 'star', 'A star', 'stars'],
  ['real', 'act', 'In real life', 'real'],
];

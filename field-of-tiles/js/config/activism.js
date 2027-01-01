/** What you can do in real life. */

/**
 * What you can do in real life. Each of them counts once a day. What is `long` takes an hour or more, and counts for
 * more. The rules are in sim/player/activism.js.
 */
export const ACTIONS = [
  { id: 'meal', icon: 'leaf', title: 'Ate plant-based', how: 'Breakfast, lunch or dinner.' },
  { id: 'talk', icon: 'talk', title: 'Had a good talk', how: 'About animals, food or farming.' },
  { id: 'fact', icon: 'share', title: 'Shared a fact', how: 'From this game, a film or a book.' },
  { id: 'menu', icon: 'dish', title: 'Asked for vegan food', how: 'In a restaurant, a shop or a canteen.' },
  { id: 'petition', icon: 'pen', title: 'Signed a petition', how: 'For animals, or for a fair change for farmers.' },
  { id: 'letter', icon: 'mail', title: 'Sent a letter', how: 'To a school, an office, a company or a politician.' },
  { id: 'cook', icon: 'pot', title: 'Cooked for others', how: 'Plant-based, for friends, family or neighbours.', long: true },
  { id: 'group', icon: 'group', title: 'Joined an action', how: 'A march, a stand in the street, or a local group.', long: true },
  { id: 'care', icon: 'heart', title: 'Helped at a sanctuary', how: 'Or at a shelter or a food bank.', long: true },
];

export const LETTER = `Hello,

I would like to ask you to offer more plant-based meals in our canteen.

Producing animal products uses about 80% of the world's farmland, yet provides only 17% of its calories and 38% of its protein (Our World in Data). Serving more plant-based food is one of the simplest ways for us to use less land and cause less harm.

Would you be open to a trial, for example two plant-based days a week?

Kind regards,
`;

export const DONATE_URL = 'https://www.farmkind.giving/';

/** The title, the tutorial and the hints. A text can show a number from economy.js: {income.interval}. */
import { RESOURCES } from './resources.js';

const insight = RESOURCES.PITY.name.toLowerCase();

export const GAME_TITLE = 'Field of Tiles';
export const GAME_QUESTION = 'How would you use the land on Earth?';

/** The goals of the tutorial. {n} is filled in by the game. */
export const TUTORIAL = {
  partner: {
    go: 'Walk to the <b>glowing tile</b>', act: 'Find your first <b>Partner</b>',
    done: 'Tiles nearby now listen to you', title: 'Find a Partner',
    text: 'The red tiles around it start to listen to you. That is your <b>influence</b>.',
  },
  gather: {
    go: 'Stand on a <b>red tile</b>', act: 'Stay while residents <b>sign up</b>', done: 'Purple means ready for change',
    title: 'Stand on red tiles',
    text: 'Residents sign up, until the tile turns <b>purple</b>.',
  },
  liberate: {
    go: 'Go back to the <b>purple tile</b>', act: '<b>Liberate</b> this tile!',
    done: 'The animals and the land are free', title: 'Liberate purple tiles',
    text: 'This frees the animals and the land. It costs :PITY:{liberation.pityCost} per tile. Or choose :act:Activism for something you did in real life, which costs nothing.',
  },
  grow: {
    go: 'Walk to the <b>freed tile</b>', act: 'Now grow a <b>Forest</b> here', need: 'Gather <b>{n} more signups</b>',
    done: 'It earns signups every {income.interval} seconds', title: 'Build something new',
    text: 'You can build on every green tile near a Partner, and for less on <b>land you freed</b>. Most buildings earn something every {income.interval} seconds. They also attract <b>wildlife</b>.',
  },
  invest: {
    go: 'Bring signups to your <b>Partner</b>', act: 'Stay here to <b>invest signups</b>',
    need: 'Gather <b>{n} more signups</b>', done: 'Your influence reaches further now',
    title: 'Bring signups to your Partner', text: 'With every level your influence reaches further.',
  },
};

/**
 * Shown once, the first time the situation comes up. The help menu keeps them all.
 * `needs` is what has to be open for it, see levels.js.
 */
export const HINTS = {
  noReach: {
    title: `You earn ${insight} here`,
    text: `Your influence does not reach this tile yet. Until it does, you learn how things are here. That <b>${insight}</b> pays for freeing tiles, and for a Partner here.`,
  },
  short: {
    title: `How to get ${insight}`,
    text: `Every tile costs :PITY:{liberation.pityCost}. You get it at peaceful places such as a forest, and at farms that do not listen yet. Tap :PITY: at the top to see every way. Or choose :act:Activism, which costs nothing.`,
  },
  act: {
    title: 'Real life counts too',
    text: 'Did you have a plant-based meal today, a good talk, or an afternoon at a sanctuary? Choose :act:Activism at a purple tile. It frees the land as well, and it <b>brings you something</b> instead of costing it.',
  },
  hub: {
    needs: 'missions', title: 'This is an industrial hub',
    text: 'Only an <b>Advisor</b> can change a dark factory. Finish a Partner\'s mission to promote it, and the factories around it turn bright red.',
  },
  water: {
    needs: 'guardians', title: 'You can only paddle here',
    text: 'With a <b>boat</b> you cross oceans fast. Several guardians have one for you. Or fly to another place with :travel:Travel.',
  },
  outside: {
    title: 'Nobody helps you here yet',
    text: 'So a Partner is all you can build here. Press :partner:Find a Partner on any green tile. Then you can build, and free the farms around it.',
  },
  between: {
    title: 'Try standing between farms',
    text: 'Where red tiles meet, you win over <b>several farms at once</b>.',
  },
  wave: {
    title: 'Word gets around',
    text: 'Every few levels a Partner gets another :partner:flag, and each step on its land brings more. From level {stages.3.from} on the farms <b>around the one you stand at</b> hear you too, and later even further away.',
  },
};

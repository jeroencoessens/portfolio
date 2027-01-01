/** What you collect, how you get it and what it is for. PITY is called Insight on screen. */

/** From what you use all the time to what you save. WAYS below says how you get and use them. */
export const RESOURCES = {
  SIGNUPS: {
    name: 'Signups',
    color: '#6db3ff',
    about: 'Support from residents. Builds places and grows your Partners.',
  },
  PITY: {
    name: 'Insight',
    color: '#ffdb4d',
    about: 'What you learn from people, animals and places. Frees tiles, finds Partners and makes buildings better.',
  },
  VOTES: {
    name: 'Votes',
    color: '#ff9a5c',
    about: 'Political support. Passes laws, unlocks other looks and grows your Advisors.',
  },
  CREDITS: {
    name: 'Mission credits',
    color: '#c4a5f5',
    about: 'Rare: from missions, stars and what you do in real life. For special looks, and a Partner anywhere.',
  },
};

/**
 * How you get each of them and what it is for, the most important first: [icon, name, reason, what has to be open].
 * The reason is the one in js/sim. The buildings that bring something come first by themselves.
 */
export const WAYS = {
  SIGNUPS: {
    from: [['tile', 'Red tiles', 'gather'], ['leaf', 'Wild places', 'wild'], ['today', 'Daily goals', 'goal']],
    to: [['build', 'Buildings', 'build'], ['partner', 'Partners', 'invest']],
  },
  PITY: {
    from: [
      ['talk', 'Talks', 'talk'], ['film', 'Film rolls', 'roll'], ['heart', 'Friends', 'visit'],
      ['today', 'Daily goals', 'goal'], ['act', 'Activism', 'action'], ['tile', 'Peaceful tiles', 'learn'],
    ],
    to: [
      ['liberate', 'Free tiles', 'liberate'], ['up', 'Better buildings', 'improve'],
      ['partner', 'New Partners', 'build'], ['walk', 'Auto-walk', 'walk'],
    ],
  },
  VOTES: {
    from: [
      ['partner', 'Partner levels', 'levelup'], ['mission', 'Missions', 'mission'],
      ['liberate', 'Freed tiles', 'liberate'], ['act', 'Activism', 'action'],
    ],
    to: [
      ['VOTES', 'Laws', 'law'], ['unlock', 'Other looks', 'look'], ['partner', 'New Partners', 'build'],
      ['partner', 'Advisor levels', 'invest', 'ADVISOR'],
    ],
  },
  CREDITS: {
    from: [
      ['mission', 'Missions', 'mission'], ['star', 'Stars', 'star'], ['today', 'All daily goals', 'goal'],
      ['act', 'Activism', 'action'],
      ['partner', 'Advisor levels', 'levelup', 'ADVISOR'], ['up', 'New levels', 'level'],
    ],
    to: [['unlock', 'Special looks', 'look'], ['partner', 'New Partners', 'build']],
  },
};

/** The models are in things.js. */
export const TRADES = { SAMPLE: 'Daily gift', CONVERT: 'Votes', CREDIT: 'Mission credit', BOX: 'Box', CRATE: 'Crates' };

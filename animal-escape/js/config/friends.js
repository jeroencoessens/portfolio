/**
 * Who you can free, by planet: three families of four. A friend is [name, who they are, young?].
 * In the sheds they only had a number. `kind` is their body in view/animals.js.
 */
export const FAMILIES = [
  [
    { kind: 'pig', friends: [
      ['Rosa', 'Builds a nest of straw every evening.'],
      ['Dot', 'First in the mud, last one out.', true],
      ['Milo', 'Knew his name after one day.', true],
      ['Fig', 'Sleeps with a hoof on her brother.', true],
    ] },
    { kind: 'spotted', friends: [
      ['Hugo', 'Opens every gate with his nose.'],
      ['Truffle', 'Remembers where the acorns fall.'],
      ['Bean', 'Runs in circles when it rains.', true],
      ['Olive', 'Falls over when you scratch her ear.', true],
    ] },
    { kind: 'rabbit', friends: [
      ['Hazel', 'Stamps twice when a hawk comes by.'],
      ['Juniper', 'Digs the best rooms.'],
      ['Thimble', 'Jumps and twists, just because.', true],
      ['Moss', 'Always hides in the same bush.', true],
    ] },
  ],
  [
    { kind: 'hen', friends: [
      ['Greta', 'Felt grass for the first time.'],
      ['Mimi', 'Likes to sit on a warm lap.'],
      ['Pearl', 'Takes her dust bath at noon.'],
      ['Ida', 'Has a lot to say about the weather.'],
    ] },
    { kind: 'rooster', young: 'chick', friends: [
      ['Otis', 'Calls the others when he finds food.'],
      ['Henna', 'Sleeps on the highest branch.'],
      ['Peep', 'Follows everything that moves.', true],
      ['Crumb', 'The smallest, and always the first.', true],
    ] },
    { kind: 'duck', young: 'duckling', friends: [
      ['Nell', 'Swam within a minute.'],
      ['Bo', 'Never far from Nell.'],
      ['Puddle', 'Dives for fun.', true],
      ['Tuft', 'Naps under a wing.', true],
    ] },
  ],
  [
    { kind: 'cow', friends: [
      ['Bella', 'Found her calf again by his voice.'],
      ['Jonah', 'Stays close to Bella now.', true],
      ['Flora', 'Has a best friend: Ada.'],
      ['Ada', 'Danced when the gate went open.'],
    ] },
    { kind: 'brown', friends: [
      ['Maple', 'Licks everyone she likes.'],
      ['Toffee', 'Plays tag with the goats.', true],
      ['Bruno', 'Big horns, soft heart.'],
      ['Wren', 'Dozes off in the sun.', true],
    ] },
    { kind: 'goat', friends: [
      ['Basil', 'Climbs on everything. Everything.'],
      ['Nutmeg', 'Keeps an eye on Basil.'],
      ['Pixie', 'Jumps before she looks.', true],
      ['Olly', 'Ate the sign, and the map.', true],
    ] },
  ],
  [
    { kind: 'sheep', friends: [
      ['Wilma', 'Remembers fifty faces.'],
      ['Posy', 'Checks where her mother is.', true],
      ['Button', 'Bounces on four legs at once.', true],
      ['Flint', 'Keeps his own wool now.'],
    ] },
    { kind: 'dark', friends: [
      ['Sage', 'Always knows the way home.'],
      ['Bramble', 'Comes when you hum.'],
      ['Soot', 'Invisible at night, and proud of it.', true],
      ['Ember', 'Sleeps in the leaves.', true],
    ] },
    { kind: 'goose', young: 'gosling', friends: [
      ['Agatha', 'Guards the gate better than a dog.'],
      ['Walter', 'With Agatha, for life.'],
      ['Plume', 'Every feather is still hers.', true],
      ['Pebble', 'Walks last, talks most.', true],
    ] },
  ],
  [
    { kind: 'fox', friends: [
      ['Ronja', 'Felt earth under her paws at last.'],
      ['Copper', 'Uses his tail as a blanket.', true],
      ['Spark', 'Pounces on snowflakes.', true],
      ['Finn', 'Hides his food and forgets where.'],
    ] },
    { kind: 'arctic', friends: [
      ['Luna', 'Sings when the moon is up.'],
      ['Nanuk', 'Walked all night because he could.'],
      ['Flurry', 'Always has snow on her nose.', true],
      ['Kit', 'Digs tunnels to nowhere.', true],
    ] },
    { kind: 'mink', friends: [
      ['Selma', 'Swims every morning, in winter too.'],
      ['Otto', 'Has to look into every hole.'],
      ['Ripple', 'Slides down the hill, and again.', true],
      ['Sable', 'Kept her coat. It was hers.', true],
    ] },
  ],
  [
    { kind: 'elephant', friends: [
      ['Amara', 'Forgets nothing. Forgives a lot.'],
      ['Tembo', 'No more tricks, only mud.'],
      ['Kito', 'Holds on to a tail when he walks.', true],
      ['Nia', 'Blows water at everybody.', true],
    ] },
    { kind: 'lion', friends: [
      ['Leona', 'Lies in the sun. Nobody claps.'],
      ['Asad', 'Roars at five, for himself.'],
      ['Zuri', 'Hunts her own tail.', true],
      ['Tau', 'Afraid of the waves, goes anyway.', true],
    ] },
    { kind: 'bear', friends: [
      ['Masha', 'Dances only when she feels like it.'],
      ['Mischa', 'Dug himself a bath on day one.'],
      ['Juno', 'Climbs the tallest tree.', true],
      ['Umi', 'Found out that the sea is salty.', true],
    ] },
  ],
];

/** You. */
export const HERO = { name: 'Pip', kind: 'pig', about: 'Got out, and goes back for the others.' };

/** After the last planet there are more, with other friends. */
export const MORE = [
  'Ari', 'Aster', 'Bibi', 'Birch', 'Blue', 'Cleo', 'Coco', 'Dahlia', 'Dune', 'Edda', 'Elm', 'Faye', 'Fern', 'Gus',
  'Hop', 'Iris', 'Ivy', 'Jip', 'Kai', 'Kiwi', 'Lark', 'Lotte', 'Loki', 'Mango', 'Maud', 'Nova', 'Nora', 'Oak', 'Odi',
  'Ozzy', 'Pablo', 'Paz', 'Pim', 'Poppy', 'Quinn', 'Remy', 'Rio', 'Roan', 'Saar', 'Sol', 'Stella', 'Sunny', 'Teun',
  'Tilly', 'Tove', 'Uma', 'Vera', 'Violet', 'Willow', 'Yara', 'Yuki', 'Ziggy',
];

/**
 * How far an animal leaps, once in every lap: its own way to get exactly where it wants to be.
 * It makes nobody stronger, only different.
 */
export const LEAP = {
  pig: 2, spotted: 2, rabbit: 4, hen: 3, rooster: 3, duck: 3, cow: 1, brown: 1, goat: 5, sheep: 2, dark: 2, goose: 3,
  fox: 5, arctic: 5, mink: 4, elephant: 1, lion: 5, bear: 2,
};

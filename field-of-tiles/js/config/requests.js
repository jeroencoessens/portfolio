/**
 * Small requests: from farmers you talked with, and from animals you spotted. All of them are made up.
 *
 * `who` is a farmer from farmers.js or an animal from REGIONS. They ask you to `build` something, near the farmer
 * or anywhere in the region of the animal, or to `free` some farms near them. `thanks` is what the farmer says then.
 * An animal comes by for a photo instead. The first one that fits is the next to ask.
 */
export const REQUESTS = [
  {
    who: 'anke', build: 'MARKET',
    ask: 'The old milking parlour is too small for all these carrots. A market would be nice.',
    thanks: 'Sold out by ten. I had to hide one pumpkin for myself.',
  },
  { who: 'hedgehog', build: 'AUTUMN', ask: 'A hedgehog looks for leaves to sleep in, and finds only stones.' },
  {
    who: 'moussa', build: 'THICKET',
    ask: 'The young trees bend in the wind. A hedge on this side would help them.',
    thanks: 'The wind goes around now. It sounds angry about it.',
  },
  { who: 'elephant', build: 'MUD_BATH', ask: 'An elephant throws dust on her back. Mud would be so much better.' },
  {
    who: 'sunita', build: 'SCHOOL',
    ask: 'My daughters walk two hours to school. They say they don’t mind. I do.',
    thanks: 'The first bell rang today. I could hear it from the lentils.',
  },
  { who: 'peacock', build: 'BLOSSOM', ask: 'A peacock calls from the roof of a barn. He would rather sit in a tree.' },
  {
    who: 'joaquim', build: 'FOREST',
    ask: 'The mud has become a puddle! With trees on the other side too, who knows.',
    thanks: 'It runs. Only a little, but it runs. I fell in.',
  },
  { who: 'capybara', build: 'DUCK_POND', ask: 'A family of capybaras walks from puddle to puddle.' },
  {
    who: 'mikkel', build: 'CROPS',
    ask: 'The food company wants more peas than I can grow. Is there room for a field near mine?',
    thanks: 'Two lorries today. Both full of peas.',
  },
  { who: 'lynx', build: 'RESERVE', ask: 'Someone saw a lynx at the edge of a field. She turned around again.' },
  {
    who: 'megan', build: 'WETLAND',
    ask: 'The rangers say the water stays where the reeds are. We have no reeds yet.',
    thanks: 'The rangers counted eleven kinds of birds. I saw a duck.',
  },
  { who: 'cockatoo', build: 'SUNFLOWERS', ask: 'The cockatoos found one sunflower. They are still fighting over it.' },
  {
    who: 'wei', free: 3,
    ask: 'Some farms down the road want to grow soybeans for me. They only need somebody to listen first.',
    thanks: 'Four families and one recipe. We argue about the salt.',
  },
  { who: 'crane', build: 'RICE', ask: 'Two cranes circle above, and they don’t land. They look for shallow water.' },
  {
    who: 'travis', build: 'BLOSSOM',
    ask: 'My nine hens found out that there is a world behind the barn. Right now it is only gravel.',
    thanks: 'They sit under the trees all day. They call it management.',
  },
  { who: 'beaver', build: 'WETLAND', ask: 'A beaver drags branches to a ditch with no water in it.' },
  {
    who: 'zofia', build: 'SANCTUARY',
    ask: 'More hens are coming, and the orchard is full. They need a place of their own.',
    thanks: 'Forty hens, and every one of them has a favourite corner.',
  },
  { who: 'reindeer', build: 'AUTUMN', ask: 'The reindeer walk around this place. A wood might change their minds.' },
  {
    who: 'marisol', build: 'OLD_TREE',
    ask: 'The toucans leave every evening, because my trees are still too young for them.',
    thanks: 'They stay the night now. I have never slept so badly, or so happily.',
  },
  { who: 'toucan', build: 'BLOSSOM', ask: 'A toucan looks at every tree on the hill. There are three.' },
  {
    who: 'faisal', build: 'TOWNSHIP',
    ask: 'The young people want to come back, now that the well rests. But where would they live?',
    thanks: 'There are lights behind the palms again. I counted seven.',
  },
  { who: 'oryx', build: 'RESERVE', ask: 'An oryx stands in the only shade there is. It is the shade of a truck.' },
  {
    who: 'owen', build: 'MEADOW',
    ask: 'Eight old ladies, one field, and they have eaten all the flowers.',
    thanks: 'They lie in it as if it were a beach.',
  },
  { who: 'gibbon', build: 'FOREST', ask: 'A gibbon sits in the last tree. The next one is too far to jump.' },
  {
    who: 'sari', build: 'RICE',
    ask: 'Tempe and rice belong together. My mother says the rice from the city tastes of nothing.',
    thanks: 'She took a second plate. She has never said anything nicer.',
  },
  { who: 'arcticfox', build: 'SANCTUARY', ask: 'A small white fox follows you at a distance. She looks tired.' },
  {
    who: 'aigerim', free: 3,
    ask: 'The saiga come through in spring. This year there are farms in their way.',
    thanks: 'They came at night. I heard them before I saw them.',
  },
  {
    who: 'pilar', build: 'SUNFLOWERS',
    ask: 'The almond trees bloom for two weeks. And then there is nothing left for the bees.',
    thanks: 'It hums here all summer. My neighbour asked where I got the seeds.',
  },
  {
    who: 'einar', build: 'AUTUMN',
    ask: 'The birches on the hill look lonely. They could use some company.',
    thanks: 'In autumn the whole hill is yellow. Somebody stopped the car to look.',
  },
];

/**
 * The farmers. They are made up, what stands under `fact` has a source from facts.js.
 *
 * `open` is what they say. `answers` are [what you say, what they reply]: the first one helps,
 * the others show what matters to them. The game mixes the order.
 */

const SKIN = ['#f7d6bb', '#efc19c', '#d8a274', '#b57a4e', '#8a5636', '#643d28'];
const HAIR = {
  black: '#2a211f', dark: '#4a3227', brown: '#7b5334', red: '#b8602e', blond: '#dab36c', grey: '#b6b1a8',
  white: '#e9e6df',
};

/** With a story. The first ones have a lot of red land around them. */
export const FARMERS = [
  {
    id: 'anke', name: 'Anke', region: 'europe', place: 'Germany', lat: 51.3, lon: 9.5, animal: 'cow',
    look: { skin: SKIN[1], hair: HAIR.blond, style: 'bun', top: '#d9584a', over: '#4a6fa0', boots: '#3f5b3a' },
    open: 'My grandfather milked here, and my mother after him. And honestly, what else can I do with all this grass?',
    answers: [
      [
        'What do you love about this work?',
        'The mornings. Being outside, and knowing all of them by name. The milk itself? No, I would not miss that.',
      ],
      ['Cows need far too much land.', 'I know the numbers. They don’t tell me what to do on Monday morning.'],
      ['You could just stop.', 'And then? That is the part everyone skips.'],
    ],
    change: 'The cows may grow old here. Anke grows vegetables on the best field, and sells them in the old milking parlour.',
    source: 'transfarm',
    fact: 'A researcher collected the stories of 27 farms, in four countries, that moved away from animal farming. For 19 of them, compassion was a reason.',
  },
  {
    id: 'moussa', name: 'Moussa', region: 'africa', place: 'Niger', lat: 13.6, lon: 7.5, animal: 'cow',
    look: {
      skin: SKIN[5], hair: HAIR.black, style: 'short', beard: true, top: '#e6ad35', legs: '#5d5a4a',
      hat: ['sun', '#e3cf9d'],
    },
    open: 'When the rain stays away and the millet fails, I sell a cow. She is my savings account. The only one with a name.',
    answers: [
      [
        'Did this land always look like this?',
        'No! When I was a boy there were trees. And look, here under the sand: the roots are still alive. You only have to let them grow.',
      ],
      ['Cows make the land even drier.', 'I walk on it every day, my friend. You can also ask me about it.'],
      [
        'Why don’t you save money instead?',
        'In a dry year everyone wants to buy millet, and nobody has any. Money doesn’t help you then.',
      ],
    ],
    change: 'Moussa lets the trees come back between the millet. They hold on to the soil and the water. You came to help him, and now he helps the whole planet.',
    source: 'niger',
    fact: 'In Niger, farmers have let trees grow back from old roots since the 1980s: about 200 million trees on 5 million hectares. In some areas the harvest doubled.',
  },
  {
    id: 'sunita', name: 'Sunita', region: 'southasia', place: 'India', lat: 23, lon: 77.5, animal: 'cow',
    look: {
      skin: SKIN[3], hair: HAIR.black, style: 'braid', top: '#1f9a8c', long: true, legs: '#f0c95a', scarf: '#f0c95a',
      boots: '#6b4a33',
    },
    open: 'Milk pays every week. Lentils pay once a year, and only if the price is good. My daughters’ school wants its money every month.',
    answers: [
      [
        'What would make lentils safe for you?',
        'A price I know before I sow. And someone who really comes to buy them. Then I would start this season.',
      ],
      ['Lentils feed far more people.', 'They fed me! But the school does not take lentils.'],
      ['Is milk worth all that to you?', 'My daughters are. The milk is only how I pay for it.'],
    ],
    change: 'With a fixed price, Sunita sows lentils and pigeon peas. The old cow stays. She has the best spot, under the neem tree.',
    source: 'lentils',
    fact: 'India promised to buy all pigeon peas, black gram and lentils at a minimum price, for four years. Nearly 20 million farmers should benefit.',
  },
  {
    id: 'joaquim', name: 'Joaquim', region: 'southamerica', place: 'Brazil', lat: -19.5, lon: -41.5, animal: 'cow',
    look: {
      skin: SKIN[2], hair: HAIR.grey, style: 'short', moustache: true, top: '#5b9156', legs: '#4c5a74',
      hat: ['sun', '#cfa76a'],
    },
    open: 'There was a spring behind this house. As a boy I fell into it every summer. Now a truck brings the water for the cows.',
    answers: [
      [
        'What was there when it still ran?',
        'Trees, all the way up the hill. My father cut them for grass. That was the year … oh. That was the year it stopped.',
      ],
      ['The cows did that.', 'We did that. The cows only did what we bought them for.'],
      ['Can’t you drill a well?', 'I drilled three. The water isn’t hiding down there. It is gone.'],
    ],
    change: 'Joaquim fences off the hill, plants young trees and sells fruit. The first mud has appeared behind the house. He is very proud of that mud.',
    source: 'springs',
    fact: 'In the same state, a family turned its worn-out cattle ranch back into forest. More than 3 million trees grow there now, and their project brought back more than 2,000 springs.',
  },
  {
    id: 'mikkel', name: 'Mikkel', region: 'europe', place: 'Denmark', lat: 56, lon: 9.3, animal: 'pig',
    look: {
      skin: SKIN[0], hair: HAIR.blond, style: 'short', beard: true, top: '#e8e2d2', over: '#2f6a5b', boots: '#2d3a34',
      hat: ['cap', '#2f4f7a'],
    },
    open: 'I owe the bank more than this farm is worth. Every pig here is sold before it is born. So, quit? With what money?',
    answers: [
      [
        'What would it take to switch?',
        'Someone who pays for the first years, and someone who buys what I grow. Give me those two and I start tomorrow.',
      ],
      [
        'Pigs are as clever as dogs.',
        'I know. One of them opens the gate at night. It is the bank you have to convince, not me.',
      ],
      ['There must be an easier job.', 'There is. But the loan comes with me to that job.'],
    ],
    change: 'A fund pays for the first years. Mikkel grows peas and broad beans, and a food company has already signed for the harvest.',
    source: 'plantfund',
    fact: 'Denmark has a fund for plant-based food, with 310 million kroner for 2027. It also pays for projects that turn from pigs to plants.',
  },
  {
    id: 'megan', name: 'Megan', region: 'oceania', place: 'Australia', lat: -23.5, lon: 145, animal: 'cow',
    look: {
      skin: SKIN[0], hair: HAIR.red, style: 'tail', top: '#4f7fbd', legs: '#c9b48c', boots: '#7a4f33',
      hat: ['sun', '#a9814f'],
    },
    open: 'Drought, sell the herd. Rain, buy a new one. Drought again. I have done that four times now, and I am fifty-one.',
    answers: [
      [
        'Who knows this land best?',
        'Not me, if I’m honest. The Traditional Owners. Their rangers work next door, and they find water where I only see dust.',
      ],
      ['Cattle don’t belong here.', 'The map I inherited said “pasture”. Nobody asked who drew it.'],
      ['Why don’t you move to the city?', 'And who looks after it then?'],
    ],
    change: 'The fences come down. Megan works with the rangers next door, and is paid to look after the land instead of using it up.',
    source: 'rangers',
    fact: 'Australia has 95 Indigenous Protected Areas. They cover more than 108 million hectares of land, more than half of all its reserves.',
  },
  {
    id: 'wei', name: 'Wei', region: 'eastasia', place: 'China', lat: 32.6, lon: 116.8, animal: 'pig',
    look: {
      skin: SKIN[1], hair: HAIR.black, style: 'short', glasses: true, top: '#b9463f', vest: '#3f4654', legs: '#5a6070',
    },
    open: 'The big companies decide what a pig costs. I have sixty. They have sixty thousand. Guess who wins.',
    answers: [
      [
        'What do you make better than they do?',
        'Better? My grandmother’s tofu! People came from three villages for it. We stopped, because pigs paid more. Back then.',
      ],
      ['Soybeans could feed people directly.', 'They could. My pigs eat them all day, and I eat noodles.'],
      ['Then you should get bigger too.', 'With what? And then I am like them. I don’t want to be like them.'],
    ],
    change: 'The soybeans stay in the village now. Wei makes tofu the old way, and a restaurant in the city puts his name on the menu.',
    source: 'tofu',
    fact: 'Tofu making from Huainan has been on China’s national heritage list since 2014. Ten years later, everything the city made from soybeans was worth 4.52 billion yuan.',
  },
  {
    id: 'travis', name: 'Travis', region: 'northamerica', place: 'United States', lat: 35.2, lon: -79,
    animal: 'chicken',
    look: {
      skin: SKIN[4], hair: HAIR.black, style: 'short', top: '#7d93ad', over: '#3d5272', boots: '#6a4a30',
      hat: ['cap', '#a63a33'],
    },
    open: 'The company owns the birds. I own two barns, a three-hundred-thousand-dollar loan, and the smell.',
    answers: [
      [
        'What else could those barns do?',
        'They are dark and warm, with good fans. Huh. You know who would like that? Mushrooms.',
      ],
      [
        'Those birds never see the sun.',
        'I carry the dead ones out every morning. You can’t tell me anything I don’t know.',
      ],
      ['Tear up the contract.', 'They would pick up the birds tomorrow. The loan they would leave with me.'],
    ],
    change: 'The barns are full of mushrooms, and Travis sets his own price. He kept nine hens, who think they run the place.',
    source: 'mushrooms',
    fact: 'A man in the United States who raised chickens for a big company is learning to grow mushrooms in his old barns. A couple there went $300,000 into debt for two barns like that.',
  },
  {
    id: 'zofia', name: 'Zofia', region: 'europe', place: 'Poland', lat: 52.6, lon: 20, animal: 'chicken',
    look: {
      skin: SKIN[0], hair: HAIR.brown, style: 'long', glasses: true, top: '#8b62b4', apron: '#ece4d0', legs: '#4f5a4a',
    },
    open: 'Shops want eggs for almost nothing, so they get eggs from cages. I don’t like it either. But whoever goes first, pays.',
    answers: [
      [
        'And if everyone had to change?',
        'The same rule for all of us? With enough time? Then I would carry those cages out myself.',
      ],
      [
        'A hen can’t open her wings in there.',
        'I see that every morning at five. It is not the hens who set the price.',
      ],
      ['How can you do this to them?', 'Badly. I sleep badly, too. What would you do in my place?'],
    ],
    change: 'The cages go to the scrapyard, and the hens to the orchard. Zofia grows peas now, for bakers who no longer need eggs.',
    source: 'cages',
    fact: '1.4 million people asked the EU to end cages. In December 2026 the European Commission proposed to forbid them for laying hens, with 12 years to change.',
  },
  {
    id: 'marisol', name: 'Marisol', region: 'centralamerica', place: 'Costa Rica', lat: 10.3, lon: -84.3, animal: 'cow',
    look: { skin: SKIN[2], hair: HAIR.dark, style: 'curls', top: '#e57a3c', legs: '#4b6a94', boots: '#4d6b3f' },
    open: 'My father cleared this hill with his own hands. Land with cows is worth something. A forest is worth nothing, they told him.',
    answers: [
      [
        'What if you were paid for the forest?',
        'For trees that just stand there? For water, and birds? My father would have laughed. And then he would have signed.',
      ],
      ['Forests are good for the climate.', 'That is beautiful. It doesn’t buy shoes.'],
      ['Your father made a mistake.', 'My father did what the bank and the government asked him to do.'],
    ],
    change: 'Marisol lets the hill grow wild, and is paid for every hectare. The toucans moved in before the papers were signed.',
    source: 'costarica',
    fact: 'Costa Rica pays landowners who look after forest, partly with a tax on fuel. More than 18,000 families took part between 1997 and 2019.',
  },
  {
    id: 'faisal', name: 'Faisal', region: 'mena', place: 'Saudi Arabia', lat: 26.3, lon: 44, animal: 'cow',
    look: {
      skin: SKIN[2], hair: HAIR.black, style: 'short', beard: true, top: '#f1ecdd', long: true, vest: '#8a7454',
      legs: '#f1ecdd', boots: '#6b4a33',
    },
    open: 'I grow green feed in a desert, for cows who live under a roof. And every few years I have to drill deeper for water.',
    answers: [
      [
        'What grew here before?',
        'Dates, with vegetables in their shade. My grandfather’s palms still stand behind the barn. They never asked for much.',
      ],
      ['That is a lot of water for cow feed.', 'I pay for the pump. So I know exactly how much it is.'],
      ['Someone should forbid it.', 'They have started to. But I can’t sow a “no”.'],
    ],
    change: 'The sprinklers stop. Faisal plants new date palms with vegetables in their shade, and gives the well a rest.',
    source: 'alfalfa',
    fact: 'Since November 2026, farmers in parts of six Saudi regions may no longer grow alfalfa and similar feed. One hectare of it uses about 32,000 m³ of water a year, nearly 13 Olympic pools.',
  },
  {
    id: 'owen', name: 'Owen', region: 'europe', place: 'England', lat: 53, lon: -1.6, animal: 'cow',
    look: {
      skin: SKIN[0], hair: HAIR.white, style: 'short', beard: true, top: '#7c8f52', legs: '#6b5c48', boots: '#3c5a3b',
      hat: ['flat', '#7a7060'],
    },
    open: 'I walked them to the lorry one time too many. I can’t do it any more. But sixty cows … who has room for sixty cows?',
    answers: [
      [
        'Shall we look for a place together?',
        'Together? Everyone tells me what to stop. Nobody ever asked what I need to start.',
      ],
      ['They feel everything, you know.', 'I do know. That is why they are all still standing here.'],
      ['Can’t you sell them to a neighbour?', 'He would put them on the same lorry.'],
    ],
    change: 'Most of the herd moves to a sanctuary, and eight old ladies stay. The drink Owen sells is made from oats now.',
    source: 'herdaway',
    fact: 'This really happened: dairy farmers in Derbyshire gave a large part of their herd to a sanctuary. By 2021 they were making organic oat milk.',
  },
  {
    id: 'sari', name: 'Sari', region: 'seasia', place: 'Indonesia', lat: -7.3, lon: 110.4, animal: 'chicken',
    look: {
      skin: SKIN[2], hair: HAIR.black, style: 'covered', cover: '#2f8f7c', top: '#f0b49c', long: true, legs: '#5a5f7a',
      boots: '#6b4a33',
    },
    open: 'The company sends the chicks, the feed and the price. When the birds get sick, the loss is mine. Last month I lost half of them.',
    answers: [
      [
        'What do people here love to eat?',
        'Tempe! My mother makes it every night. By seven in the morning there is nothing left.',
      ],
      ['So many birds together always get sick.', 'I know. How many I keep is in the contract. I didn’t write it.'],
      ['Can’t you find a better company?', 'There are three of them. They all know each other.'],
    ],
    change: 'The chicken house is a tempe kitchen now. Her mother is the boss, and eleven neighbours work there.',
    source: ['tempelist', 'tempe'],
    fact: 'In December 2026 the culture of tempe joined UNESCO’s list of the heritage of humanity. About 160,000 small and medium businesses make it, with at least 1.5 million workers.',
  },
  {
    id: 'aigerim', name: 'Aigerim', region: 'siberia', place: 'Kazakhstan', lat: 48.5, lon: 67, animal: 'cow',
    look: {
      skin: SKIN[1], hair: HAIR.black, style: 'braid', top: '#3a70b4', vest: '#c9a34a', legs: '#4a4f5e',
      boots: '#5b4030',
    },
    open: 'The steppe needs animals. My grandmother always said: an empty steppe is a sick steppe. So I keep cows.',
    answers: [
      [
        'Who grazed here before the cows?',
        'The saiga! Antelopes with a nose like a little elephant. She said you could feel them coming through your feet.',
      ],
      ['Cows are bad for the grass.', 'Too many are. But none at all is bad too. Something has to eat it.'],
      ['Nature doesn’t need any of us.', 'This grass does need someone. Ask me who used to live on it.'],
    ],
    change: 'The cows make room, and Aigerim is a ranger now. Every spring she counts the saiga, and every spring she loses count.',
    source: 'saiga',
    fact: 'In 2005, fewer than 40,000 saiga antelopes were left. In 2024 there were over 2.8 million. A project led from Kazakhstan, with more than 250 rangers from the area, helped.',
  },
  {
    id: 'pilar', name: 'Pilar', region: 'europe', place: 'Spain', lat: 41.6, lon: -0.6, animal: 'pig',
    look: {
      skin: SKIN[1], hair: HAIR.dark, style: 'curls', top: '#e3c04b', over: '#7a4a3a', boots: '#4d5b3f',
      scarf: '#c5473f',
    },
    open: 'The subsidy comes with the animals. Fewer pigs, less money. Who thought of that? Nobody asked me.',
    answers: [
      [
        'What would you grow if you could choose?',
        'Chickpeas and almonds. My grandmother lived from that. I still have her list of what to sow, and when.',
      ],
      ['But that is everybody’s money.', 'Exactly! So why does nobody ask everybody?'],
      ['Then don’t take the money.', 'Then my neighbour takes it, and my land too. It is the rule that has to change.'],
    ],
    change: 'Pilar plants chickpeas between the almond trees. With eleven other farms she writes to Brussels, until somebody writes back.',
    source: 'subsidies',
    fact: 'About 80% of the EU’s farm money goes to animal products and their feed, says a study from Leiden: 46 of 57 billion euros. The numbers are from 2013.',
  },
  {
    id: 'einar', name: 'Einar', region: 'polar', place: 'Iceland', lat: 64.6, lon: -18.5, animal: 'cow',
    look: {
      skin: SKIN[0], hair: HAIR.red, style: 'short', beard: true, top: '#5d7189', band: '#eef0ec', legs: '#4a463f',
      boots: '#3a3f3a', hat: ['beanie', '#c9543f'],
    },
    open: 'Milk got my family through the winter for a thousand years. Nothing else grows here, people say.',
    answers: [
      [
        'Was it always this bare?',
        'The old stories say there was forest from the mountains to the sea. Then we came, with our animals and our axes.',
      ],
      ['Grazing destroyed this soil.', 'That is true. And now? Don’t leave me alone with it.'],
      ['Then live somewhere warmer.', 'Warmer? Put your hand on the ground. We have more heat than we can use.'],
    ],
    change: 'Birches climb the hill again. In the valley Einar grows tomatoes all winter, in a greenhouse that the earth keeps warm.',
    source: 'birches',
    fact: 'When people came to Iceland, birch and willow covered up to 40% of the land. Today it is about 2%. Grazing was the biggest cause. The forest is growing again.',
  },
];

/** Farmers who come up to you. {animals} is what they keep, `animals` for whom it fits. */
export const WORRIES = [
  { id: 'habit', open: 'We have always done it like this. My father, his father, everybody here.', answers: [
    ['What would your father do today?', 'He changed everything when he was young. They called him crazy too.'],
    ['That doesn’t make it right.', 'No. But it makes it hard.'],
    ['Times change.', 'They always tell that to the people who have to pay for it.']] },
  {
    id: 'alone',
    open: 'If I stop, I’m the only one in the village. I know exactly what they will say in the shop.',
    answers: [
      [
        'You’re not the only one. I know a few.',
        'Really? Would they talk with me? Not about changing the world. Just about how they did it.',
      ],
      ['Who cares what they say?', 'I do. I live here.'],
      ['Someone has to go first.', 'Funny. It is never the one who says that.']],
  },
  { id: 'age', open: 'I am sixty-three. Who starts something new at sixty-three?', answers: [
    [
      'What would you do with ten good years?',
      'Ten? An orchard. I always wanted an orchard. Apples take a while, so I had better start.',
    ],
    ['It’s never too late.', 'That is what people say when it is late.'],
    ['Then let your children decide.', 'They moved to the city. They said exactly the same.']] },
  {
    id: 'daughter',
    open: 'My daughter wants to take over. “But not like this,” she says. What is wrong with this?',
    answers: [
      ['What does she want to do?', 'I never asked. I only heard the “not”. I will ask her tonight.'],
      ['I think she is right.', 'Easy for you. You don’t have dinner with both of us.'],
      ['Young people always say that.', 'That is what I told her. She didn’t laugh.']],
  },
  { id: 'soil', animals: ['cow'], open: 'This ground is poor and full of stones. Only grass will grow here.', answers: [
    [
      'And if nobody had to harvest it?',
      'Just let it go? Flowers, thorns, birds … There was a letter about that. They would pay me. I threw it away.',
    ],
    ['Then buy better land.', 'With what this land earns?'],
    ['People can’t eat grass.', 'No. That is why there are cows on it.']] },
  {
    id: 'night',
    animals: ['cow', 'pig'],
    open: 'I was up all night with a sick one. She is going to make it. And in spring she goes on the lorry.',
    answers: [
      ['That must be hard.', 'Nobody ever says that. They ask what she weighs.'],
      ['Then don’t send her.', 'And the one after her? And the one after that?'],
      ['You get used to it, I guess.', 'No. You get quiet.']],
  },
  {
    id: 'cheap',
    open: 'People in the city tell me how to farm. And then they buy the cheapest thing on the shelf.',
    answers: [
      [
        'You’re right. What would be fair?',
        'That the good thing is also the easy thing. And that I can live from it. Is that so strange?',
      ],
      ['Not everyone does that.', 'Enough of them do. I can see it in my bank account.'],
      ['You could ask a higher price.', 'I can ask. They have a hundred others like me.']],
  },
  { id: 'proud', open: 'I feed people. I am proud of that, and nobody is going to take it away from me.', answers: [
    ['What would you love to feed them?', 'Bread. From my own wheat. I have never told anyone that.'],
    ['With animals you feed fewer people.', 'So now I’m bad at it, too?'],
    ['Nobody wants to take it away.', 'Read the comments. Then say that again.']] },
  { id: 'paper', open: 'I spend more time on forms than outside. One more rule and I’m done.', answers: [
    [
      'Which rule would you drop first?',
      'The one that makes a new barn easier than a new tree. Without it, that field would be a forest by now.',
    ],
    ['Rules are there for a reason.', 'Then come in, and fill out form 14 with me.'],
    ['Just ignore them.', 'That costs more than the {animals} bring in.']] },
  {
    id: 'price',
    open: 'Feed gets dearer, and what I get stays the same. Every year I work more to earn less.',
    answers: [
      [
        'When did you last enjoy it?',
        'When I had the vegetable stall with my brother. We made nothing, and we laughed a lot. Today I would earn more there, too.',
      ],
      ['Then keep more {animals}.', 'That is what they told me last time.'],
      ['That’s how the market works.', 'For whom?']],
  },
  { id: 'soup', open: 'Soup without meat? My father would turn over in his grave.', answers: [
    [
      'What did he cook in a bad year?',
      'Beans, with cabbage and far too much garlic. … That was the best soup of all, actually.',
    ],
    ['It’s healthier, too.', 'He lived to ninety-one. On garlic, I think.'],
    ['He would get over it.', 'You didn’t know my father.']] },
  { id: 'names', open: 'I don’t give them names. It is easier that way.', answers: [
    [
      'Is there one you notice anyway?',
      'That one. She waits for me at the gate. … Fine. She is called Button. Don’t tell anyone.',
    ],
    ['That says enough.', 'It says that I have to do this again tomorrow.'],
    ['What number is that one, then?', '0417. She likes to be scratched. See, now you know too much.']] },
];

/** Names and looks per region. Numbers are places in SKIN. */
const local = (women, men, skin, hair) => ({
  women,
  men,
  skin: skin.map((n) => SKIN[n]),
  hair: hair.map((name) => HAIR[name]),
});
export const LOCALS = {
  africa: local(['Amina', 'Wanjiru', 'Thandi'], ['Kofi', 'Tesfaye', 'Sipho'], [4, 5, 5, 3], ['black', 'black', 'grey']),
  mena: local(['Layla', 'Nour', 'Salma'], ['Karim', 'Yusuf', 'Hamid'], [1, 2, 2, 3], ['black', 'dark', 'grey']),
  europe: local(
    ['Marta', 'Elin', 'Giulia'], ['Luuk', 'Tomás', 'Andrei'], [0, 0, 1, 2, 4],
    ['blond', 'brown', 'dark', 'red', 'grey'],
  ),
  siberia: local(
    ['Nadia', 'Sardana', 'Aliya'], ['Anton', 'Timur', 'Bolat'], [0, 1, 1, 2], ['black', 'brown', 'blond', 'grey'],
  ),
  eastasia: local(['Mei', 'Haruka', 'Soyeon'], ['Jun', 'Kenji', 'Minho'], [0, 1, 1, 2], ['black', 'black', 'grey']),
  southasia: local(
    ['Lakshmi', 'Anjali', 'Nasreen'], ['Ramesh', 'Imran', 'Dinesh'], [2, 3, 3, 4], ['black', 'black', 'grey'],
  ),
  seasia: local(['Linh', 'Dewi', 'Malee'], ['Budi', 'Somchai', 'Jomar'], [1, 2, 2, 3], ['black', 'black', 'grey']),
  oceania: local(
    ['Kiri', 'Grace', 'Tess'], ['Jack', 'Tāne', 'Mosese'], [0, 1, 2, 3, 4], ['brown', 'dark', 'blond', 'grey'],
  ),
  northamerica: local(
    ['Dana', 'Rosa', 'Joyce'], ['Earl', 'Luis', 'Wyatt'], [0, 1, 2, 4, 5], ['brown', 'black', 'blond', 'grey'],
  ),
  centralamerica: local(
    ['Ximena', 'Carmen', 'Nadège'], ['Mateo', 'Rafael', 'Junior'], [2, 2, 3, 5], ['black', 'dark', 'grey'],
  ),
  southamerica: local(
    ['Luciana', 'Camila', 'Inés'], ['Thiago', 'Diego', 'Rodrigo'], [1, 2, 3, 4], ['black', 'dark', 'brown', 'grey'],
  ),
  polar: local(['Ingrid', 'Sigrún', 'Nive'], ['Aslak', 'Jón', 'Malik'], [0, 1, 2], ['blond', 'black', 'brown', 'grey']),
};

/** Work clothes, the same everywhere. */
export const WARDROBE = {
  women: ['bun', 'tail', 'long', 'curls', 'braid'],
  men: ['short', 'short', 'curls', 'bald'],
  tops: ['#d9584a', '#4f7fbd', '#5b9156', '#e6ad35', '#8b62b4', '#e8e2d2', '#c46a3c', '#3f9a94'],
  legs: ['#4c5a74', '#5d5a4a', '#6b5c48', '#4f5a4a'],
  overalls: ['#4a6fa0', '#3d5272', '#2f6a5b', '#7a4a3a'],
  boots: ['#3f5b3a', '#6a4a30', '#3a3f3a'],
  hats: [
    ['cap', '#a63a33'], ['cap', '#2f4f7a'], ['sun', '#e3cf9d'], ['sun', '#cfa76a'], ['beanie', '#4a7f6a'],
    ['flat', '#7a7060'],
  ],
};

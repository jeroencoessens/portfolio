/**
 * "What if": the player guesses how much of today's farmland we would still need, in percent.
 * `answer` is that share in the study itself, because not every study counts all farmland in the same way.
 */
export const WHAT_IFS = [
  {
    id: 'plants', ask: 'What if everybody ate only plants?', answer: 24, source: 'diets',
    text: 'Most farmland is grass and feed for animals. If we eat plants ourselves, about a quarter is enough.',
    but: 'It is a calculation with the harvests of today, not a forecast. The study behind it says 20% to 32%.',
  },
  {
    id: 'beef', ask: 'What if nobody ate beef or lamb?', answer: 54, source: 'diets',
    text: 'Cows and sheep need so much grass that only these two foods take almost half of all farmland.',
    but: 'Milk, pork, chicken and eggs are still eaten here, and so is the meat of dairy cows.',
  },
  {
    id: 'half', ask: 'What if we halved meat, milk and eggs, worst farms first?', answer: 49, source: 'halving',
    text: 'Half as much is already two thirds of the way, because the farms with the highest emissions stop first.',
    but: 'This is our own sum from the study. If every farm simply halved, we would still need about 62%.',
  },
  {
    id: 'waste', ask: 'What if no food was wasted?', answer: 80, source: 'waste',
    text: 'One in five fields grows food that nobody eats. It gets lost on the way, or we throw it away.',
    but: 'Some of it can never be saved, such as peels and bones. The UN counted 28% in 2007.',
  },
  {
    id: 'usa', ask: 'What if everybody ate like people in the USA?', answer: 278, most: 300, source: 'countryDiets',
    text: 'That would take almost all land on Earth, deserts too. With the food of India it would be 45%.',
    but: 'A thought experiment with the diets of 2011. In India not everybody gets enough to eat.',
  },
];

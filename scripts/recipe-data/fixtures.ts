/** A minimal valid recipe file, for tests. */
export const validRecipe = {
  slug: 'fluffy-pancakes',
  name: 'Fluffy Pancakes',
  servings: 4,
  prepTime: '10 minutes',
  cookTime: '30 minutes',
  category: 'Breakfast',
  description: 'Weekend pancakes',
  origin: { type: 'family', by: 'Nana', notes: 'Card in the tin' },
  ingredients: [{ item: 'self raising flour', amount: 2, unit: 'cups' }],
  instructions: [{ instruction: 'Mix.', type: 'mix' }],
};

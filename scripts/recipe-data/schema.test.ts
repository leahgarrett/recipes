// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { recipeFileSchema } from './schema';
import { validRecipe } from './fixtures';

const parse = (overrides: Record<string, unknown>) =>
  recipeFileSchema.safeParse({ ...validRecipe, ...overrides });

describe('recipeFileSchema', () => {
  it('accepts a valid recipe', () => {
    expect(recipeFileSchema.parse(validRecipe)).toEqual(validRecipe);
  });

  it('accepts variations, related, and optional/noted ingredients', () => {
    const result = parse({
      variations: [{ name: 'As patties', notes: 'Bake 20 min.' }],
      related: ['banana-bread'],
      ingredients: [{ item: 'cinnamon', amount: 1, unit: 'tsp', optional: true, note: 'or mixed spice' }],
      origin: { type: 'website', by: 'Some Blog', url: 'https://example.com/pancakes' },
    });
    expect(result.success).toBe(true);
  });

  it('requires an origin', () => {
    const noOrigin: Record<string, unknown> = { ...validRecipe };
    delete noOrigin.origin;
    expect(recipeFileSchema.safeParse(noOrigin).success).toBe(false);
  });

  it.each(['nana', 'AI', ''])('rejects origin type %j', (type) => {
    expect(parse({ origin: { type, by: 'Nana' } }).success).toBe(false);
  });

  it('rejects an origin url that is not a URL', () => {
    expect(parse({ origin: { type: 'website', by: 'Blog', url: 'not a url' } }).success).toBe(false);
  });

  it('rejects unknown keys so typos are caught', () => {
    expect(parse({ orgin: { type: 'own', by: 'Me' } }).success).toBe(false);
  });

  it('rejects the reserved slug "from"', () => {
    const result = parse({ slug: 'from' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toMatch(/reserved/);
  });

  it.each(['Fluffy-Pancakes', 'fluffy pancakes', '-x', 'x-', 'a--b'])('rejects slug %j', (slug) => {
    expect(parse({ slug }).success).toBe(false);
  });

  it('requires at least one ingredient and one step', () => {
    expect(parse({ ingredients: [] }).success).toBe(false);
    expect(parse({ instructions: [] }).success).toBe(false);
  });
});

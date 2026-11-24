// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildRecipes, loadRecipeFiles, recipeJsonSchema, RecipeDataError } from './build';
import { validRecipe } from './fixtures';

const file = (overrides: Record<string, unknown> = {}, name?: string) => {
  const recipe = { ...validRecipe, ...overrides };
  return { name: name ?? `${recipe.slug}.json`, text: JSON.stringify(recipe) };
};

const problemsOf = (fn: () => unknown): string[] => {
  try {
    fn();
  } catch (err) {
    if (err instanceof RecipeDataError) return err.problems;
    throw err;
  }
  throw new Error('expected a RecipeDataError');
};

describe('buildRecipes', () => {
  it('publishes each recipe with id = slug, sorted by name', () => {
    const recipes = buildRecipes([
      file({ slug: 'waffles', name: 'Waffles' }),
      file({ slug: 'apple-cake', name: 'Apple Cake' }),
    ]);
    expect(recipes.map((r) => r.id)).toEqual(['apple-cake', 'waffles']);
    expect(recipes[0].slug).toBe('apple-cake');
  });

  it('makes related links two-way', () => {
    const recipes = buildRecipes([
      file({ slug: 'a', name: 'A', related: ['b'] }),
      file({ slug: 'b', name: 'B' }),
    ]);
    expect(recipes.find((r) => r.slug === 'a')!.related).toEqual(['b']);
    expect(recipes.find((r) => r.slug === 'b')!.related).toEqual(['a']);
  });

  it('gives every recipe a related list, empty if none', () => {
    expect(buildRecipes([file()])[0].related).toEqual([]);
  });

  it('does not duplicate a link listed on both sides', () => {
    const recipes = buildRecipes([
      file({ slug: 'a', name: 'A', related: ['b'] }),
      file({ slug: 'b', name: 'B', related: ['a'] }),
    ]);
    expect(recipes.find((r) => r.slug === 'a')!.related).toEqual(['b']);
  });

  it('reports every problem at once, naming the file', () => {
    const problems = problemsOf(() =>
      buildRecipes([
        { name: 'broken.json', text: '{ not json' },
        file({ servings: 0 }),
        file({ slug: 'waffles' }, 'pancakes.json'),
      ]),
    );
    expect(problems).toHaveLength(3);
    expect(problems[0]).toMatch(/^broken\.json: not valid JSON/);
    expect(problems[1]).toMatch(/^fluffy-pancakes\.json: servings/);
    expect(problems[2]).toBe('pancakes.json: filename must match slug — rename it to waffles.json');
  });

  it('rejects a related recipe that does not exist', () => {
    expect(problemsOf(() => buildRecipes([file({ related: ['nope'] })]))).toEqual([
      'fluffy-pancakes.json: related recipe "nope" does not exist',
    ]);
  });

  it('rejects a recipe that lists itself as related', () => {
    expect(problemsOf(() => buildRecipes([file({ related: ['fluffy-pancakes'] })]))).toEqual([
      'fluffy-pancakes.json: related lists the recipe itself',
    ]);
  });
});

describe('loadRecipeFiles', () => {
  let dir: string;
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('reads only .json files, in name order', async () => {
    dir = await mkdtemp(join(tmpdir(), 'recipe-data-'));
    await writeFile(join(dir, 'b.json'), '{}');
    await writeFile(join(dir, 'a.json'), '{"x":1}');
    await writeFile(join(dir, '.DS_Store'), 'junk');
    expect(await loadRecipeFiles(dir)).toEqual([
      { name: 'a.json', text: '{"x":1}' },
      { name: 'b.json', text: '{}' },
    ]);
  });
});

describe('recipeJsonSchema', () => {
  it('describes the required fields for AI tools', () => {
    const schema = recipeJsonSchema() as { required: string[]; properties: Record<string, unknown> };
    expect(schema.required).toEqual(expect.arrayContaining(['slug', 'name', 'origin', 'ingredients']));
    expect(schema.properties).toHaveProperty('variations');
  });
});

// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { fileURLToPath } from 'node:url';
import { buildRecipes, loadRecipeFiles } from './build';

// The committed recipes must always build; otherwise the deploy would fail.
describe('data/recipes', () => {
  it('builds without problems', async () => {
    const files = await loadRecipeFiles(fileURLToPath(new URL('../../data/recipes', import.meta.url)));
    expect(files.length).toBeGreaterThan(0);
    expect(() => buildRecipes(files)).not.toThrow();
  });
});

# Recipe Data Folder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `data/recipes/<slug>.json` (one file per recipe) the source of truth, with `origin`, `variations` and `related` fields, a validating build step that generates `public/recipes.json`, and the real recipes migrated in.

**Architecture:** A Zod schema in `scripts/recipe-data/schema.ts` defines one recipe file. `scripts/recipe-data/build.ts` reads every file, reports *all* problems at once (bad JSON, schema errors, filename ≠ slug, unknown related recipe), makes `related` links two-way, and writes `public/recipes.json` (now generated and git-ignored) plus `data/recipe.schema.json` (a JSON Schema any AI can follow). `npm run dev` and `npm run build` run it first, so the GitHub Pages deploy fails rather than publish bad data.

**Tech Stack:** Node 20, TypeScript, Zod 3 (same major as `backend/`), zod-to-json-schema, tsx, Vitest.

---

## Decisions (agreed with Leah, 2026-11-24)

- **One file per recipe** in `data/recipes/`, filename = slug. Files have no `id`; the build sets `id = slug` in the published output so the site keeps working unchanged.
- **`origin` is required:** `{ type, by, notes?, url? }`, `type` ∈ `family | friend | own | book | website | ai`. It replaces the "availability" idea: the site will filter by it (family page, AI page) in Plan 2.
- **`variations`** (optional): small tweaks within one recipe, `[{ name, notes }]`.
- **`related`** (optional): slugs of separate-but-similar recipes. Listing it on one side is enough; the build adds the reverse link.
- **Ingredients gain `optional?: boolean` and `note?: string`** in the schema now; the data clean-up that uses them is Plan 2 (the site must display them first).
- **Unknown keys are rejected** (`.strict()`), so a typo such as `orgin` fails the build instead of silently vanishing.
- **`from` is a reserved slug**: Plan 2 uses `#/from/<type>` for origin pages.
- **Data migration:** delete sample recipes 2–10 (Claude-invented examples). Keep pancakes (`origin.type: own`) and recipes 11–17 (`origin.type: ai`). Remove `via.placeholder.com` photos (none are real). Link the two meatloafs, the two banana muffins and the two chocolate muffins via `related`.
- **Backend:** `npm run export` would now overwrite generated data with a lossy copy, so its CLI is paused with a clear message until Plan 4. `npm run seed` keeps working (it reads the generated `public/recipes.json` and ignores fields it doesn't know).

## Follow-on plans (not in this plan)

- **Plan 2 — Site:** "From Nana" on each recipe; `#/from/<type>` and `#/from/<type>/<by>` pages; variations and "See also" sections; display `optional`/`note` on ingredients and move amounts embedded in item text (e.g. `"beef mince (700-800 g)"`) into proper fields so the servings slider scales them; derive the site's `Recipe` type from the schema.
- **Plan 3 — `/add-recipe`:** `data/inbox/` (text, photos of cards, links) → Claude Code project command writes `data/recipes/<slug>.json`, runs `npm run data:check`, moves the source to `data/inbox/done/`.
- **Plan 4 — Backend:** DB columns/tables for the new fields; `seed` from `data/recipes/`; `export` to per-recipe files; a small admin form.
- **Later:** family submissions, once Leah has asked family what they'd actually use.

## File structure

| Path | Status | Responsibility |
|---|---|---|
| `scripts/recipe-data/schema.ts` | Create | Zod schema for one recipe file; exported types |
| `scripts/recipe-data/fixtures.ts` | Create | A valid recipe for tests |
| `scripts/recipe-data/schema.test.ts` | Create | Schema accepts/rejects |
| `scripts/recipe-data/build.ts` | Create | Load files, validate, link, write outputs; CLI (`--check` = validate only) |
| `scripts/recipe-data/build.test.ts` | Create | `buildRecipes` / `loadRecipeFiles` behaviour |
| `scripts/recipe-data/data.test.ts` | Create | The committed `data/recipes/` builds cleanly |
| `data/recipes/*.json` | Create | The 8 real recipes |
| `data/recipe.schema.json` | Generated, committed | JSON Schema for AI tools and editors |
| `public/recipes.json` | Generated, **untracked** | What the site fetches |
| `src/data/recipes.data.test.ts` | Delete | Superseded by `data.test.ts` + the build check |
| `tsconfig.scripts.json` | Create | Typecheck `scripts/` with Node types |
| `eslint.config.js` | Modify | Node globals for `scripts/` |
| `package.json` | Modify | Dependencies; `data:build`, `data:check`, `typecheck`; `dev`/`build` run the data build |
| `.gitignore` | Modify | Ignore `public/recipes.json` |
| `backend/src/export/export.ts` | Modify | Pause the export CLI |
| `README.md` | Modify | Document the new data format and workflow |

---

### Task 1: Tooling

**Files:**
- Modify: `package.json`, `eslint.config.js`
- Create: `tsconfig.scripts.json`

- [ ] **Step 1: Install dependencies**

```bash
cd /Users/leahgarrett/Documents/code/recipes
npm install -D zod@^3.25.76 zod-to-json-schema@^3.25.2 tsx@^4.20.0 @types/node@^20.19.0
```

Expected: installs without peer-dependency errors.

- [ ] **Step 2: Create `tsconfig.scripts.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "types": ["node", "vitest/globals"]
  },
  "include": ["scripts"]
}
```

- [ ] **Step 3: Give `scripts/` Node globals in `eslint.config.js`**

Add this object as the last entry of the `tseslint.config(...)` call:

```js
  {
    // Build scripts run in Node, not the browser.
    files: ['scripts/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
```

- [ ] **Step 4: Add scripts to `package.json`**

Replace the `dev` and `build` entries and add three new ones:

```json
    "dev": "npm run data:build && vite",
    "build": "npm run data:build && npm run typecheck && vite build",
    "typecheck": "tsc && tsc -p tsconfig.scripts.json",
    "data:build": "tsx scripts/recipe-data/build.ts",
    "data:check": "tsx scripts/recipe-data/build.ts --check",
```

(`data:build` doesn't exist yet; `dev`/`build` will fail until Task 3. That's expected.)

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json tsconfig.scripts.json eslint.config.js
git commit -m "chore: add tooling for recipe data build scripts"
```

---

### Task 2: Recipe file schema

**Files:**
- Create: `scripts/recipe-data/schema.ts`
- Create: `scripts/recipe-data/fixtures.ts`
- Test: `scripts/recipe-data/schema.test.ts`

- [ ] **Step 1: Write the shared fixture and the failing test**

`scripts/recipe-data/fixtures.ts` (a plain module, so importing it doesn't re-run another file's tests):

```ts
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
```

`scripts/recipe-data/schema.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run scripts/recipe-data/schema.test.ts`
Expected: FAIL — `Failed to load url ./schema`.

- [ ] **Step 3: Write the schema**

`scripts/recipe-data/schema.ts`:

```ts
import { z } from 'zod';

/** Slugs the site uses for its own pages (e.g. #/from/family), so no recipe may take them. */
export const RESERVED_SLUGS: readonly string[] = ['from'];

export const slugSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'must be lowercase letters and numbers separated by single hyphens, e.g. "fluffy-pancakes"',
  )
  .refine((slug) => !RESERVED_SLUGS.includes(slug), {
    message: `is reserved for site pages (${RESERVED_SLUGS.join(', ')})`,
  });

export const ORIGIN_TYPES = ['family', 'friend', 'own', 'book', 'website', 'ai'] as const;

export const originSchema = z
  .object({
    type: z
      .enum(ORIGIN_TYPES)
      .describe('family, friend, own (made it up yourself), book, website, or ai (AI-generated)'),
    by: z
      .string()
      .min(1)
      .describe('Who or what supplied it, e.g. "Nana", "Mum", a book title, a website name, "AI assistant"'),
    notes: z.string().min(1).optional().describe('e.g. "Handwritten card in the biscuit tin"'),
    url: z.string().url().optional().describe('Link to the original, for website recipes'),
  })
  .strict();

export const photoSchema = z
  .object({
    url: z.string().min(1),
    alt: z.string().min(1).describe('Describes the photo for screen-reader users'),
    caption: z.string().optional(),
  })
  .strict();

export const ingredientSchema = z
  .object({
    item: z.string().min(1).describe('The ingredient only, e.g. "beef mince" — put amounts in amount/unit'),
    amount: z.number().nonnegative().describe('Scaled by the servings slider'),
    unit: z.string().describe('e.g. "cups", "grams", or "" for a count like 2 eggs'),
    optional: z.boolean().optional(),
    note: z.string().min(1).optional().describe('e.g. "finely diced", "or mixed spice"'),
  })
  .strict();

export const STEP_TYPES = ['prep', 'mix', 'cook', 'bake', 'rest', 'serve', 'other'] as const;

export const stepSchema = z
  .object({
    instruction: z.string().min(1),
    type: z.enum(STEP_TYPES),
    photos: z.array(photoSchema).optional(),
  })
  .strict();

export const variationSchema = z
  .object({
    name: z.string().min(1).describe('e.g. "As patties"'),
    notes: z.string().min(1).describe('What to change, e.g. "Shape into 8 patties; bake 20 min."'),
  })
  .strict();

/** One file in data/recipes/<slug>.json. */
export const recipeFileSchema = z
  .object({
    slug: slugSchema.describe('Used in the link (#/fluffy-pancakes) and as the filename. Never change it once shared.'),
    name: z.string().min(1),
    servings: z.number().int().positive(),
    prepTime: z.string().min(1),
    cookTime: z.string().min(1),
    category: z.string().min(1),
    description: z.string().min(1),
    origin: originSchema,
    photos: z.array(photoSchema).optional(),
    ingredients: z.array(ingredientSchema).min(1),
    instructions: z.array(stepSchema).min(1),
    variations: z.array(variationSchema).optional(),
    related: z
      .array(slugSchema)
      .optional()
      .describe('Slugs of similar recipes. One side is enough; the build adds the reverse link.'),
  })
  .strict();

export type RecipeFile = z.infer<typeof recipeFileSchema>;

/** A recipe as published in public/recipes.json. */
export type PublishedRecipe = Omit<RecipeFile, 'related'> & { id: string; related: string[] };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run scripts/recipe-data/schema.test.ts`
Expected: PASS (all cases).

- [ ] **Step 5: Commit**

```bash
git add scripts/recipe-data/schema.ts scripts/recipe-data/fixtures.ts scripts/recipe-data/schema.test.ts
git commit -m "feat(data): schema for one-file-per-recipe data with origin, variations, related"
```

---

### Task 3: Build step

**Files:**
- Create: `scripts/recipe-data/build.ts`
- Test: `scripts/recipe-data/build.test.ts`

- [ ] **Step 1: Write the failing test**

`scripts/recipe-data/build.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run scripts/recipe-data/build.test.ts`
Expected: FAIL — `Failed to load url ./build`.

- [ ] **Step 3: Write the build step**

`scripts/recipe-data/build.ts`:

```ts
import { readdir, readFile, writeFile, rename } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { recipeFileSchema, type PublishedRecipe, type RecipeFile } from './schema';

export interface SourceFile {
  name: string;
  text: string;
}

export class RecipeDataError extends Error {
  constructor(public readonly problems: string[]) {
    super(
      `Recipe data has ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`,
    );
    this.name = 'RecipeDataError';
  }
}

/** Validates every file, then links and sorts. Collects all problems before failing. */
export function buildRecipes(files: SourceFile[]): PublishedRecipe[] {
  const problems: string[] = [];
  const parsed: RecipeFile[] = [];

  for (const file of files) {
    let raw: unknown;
    try {
      raw = JSON.parse(file.text);
    } catch (err) {
      problems.push(`${file.name}: not valid JSON (${(err as Error).message})`);
      continue;
    }
    const result = recipeFileSchema.safeParse(raw);
    if (!result.success) {
      for (const issue of result.error.issues) {
        problems.push(`${file.name}: ${issue.path.join('.') || '(file)'} ${issue.message}`);
      }
      continue;
    }
    if (file.name !== `${result.data.slug}.json`) {
      problems.push(`${file.name}: filename must match slug — rename it to ${result.data.slug}.json`);
      continue;
    }
    parsed.push(result.data);
  }

  const slugs = new Set(parsed.map((r) => r.slug));
  const related = new Map<string, string[]>(parsed.map((r) => [r.slug, []]));
  const addLink = (from: string, to: string) => {
    const list = related.get(from)!;
    if (!list.includes(to)) list.push(to);
  };
  for (const recipe of parsed) {
    for (const other of recipe.related ?? []) {
      if (other === recipe.slug) {
        problems.push(`${recipe.slug}.json: related lists the recipe itself`);
      } else if (!slugs.has(other)) {
        problems.push(`${recipe.slug}.json: related recipe "${other}" does not exist`);
      } else {
        addLink(recipe.slug, other);
        addLink(other, recipe.slug);
      }
    }
  }

  if (problems.length) throw new RecipeDataError(problems);

  return parsed
    .map((recipe) => ({ ...recipe, id: recipe.slug, related: related.get(recipe.slug)! }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export async function loadRecipeFiles(dir: string): Promise<SourceFile[]> {
  const names = (await readdir(dir)).filter((name) => name.endsWith('.json')).sort();
  return Promise.all(
    names.map(async (name) => ({ name, text: await readFile(join(dir, name), 'utf-8') })),
  );
}

/** JSON Schema for one recipe file: hand this to an AI (or an editor) to get valid recipes. */
export function recipeJsonSchema(): object {
  return {
    title: 'Recipe',
    description: 'One recipe file: data/recipes/<slug>.json',
    ...zodToJsonSchema(recipeFileSchema, { $refStrategy: 'none' }),
  };
}

async function writeJsonAtomic(path: string, data: unknown): Promise<void> {
  const tmp = `${path}.tmp`;
  await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf-8');
  await rename(tmp, path);
}

async function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
  const checkOnly = process.argv.includes('--check');
  try {
    const recipes = buildRecipes(await loadRecipeFiles(join(root, 'data/recipes')));
    if (!checkOnly) {
      await writeJsonAtomic(join(root, 'public/recipes.json'), { recipes });
      await writeJsonAtomic(join(root, 'data/recipe.schema.json'), recipeJsonSchema());
    }
    console.log(`${checkOnly ? 'Checked' : 'Built'} ${recipes.length} recipes.`);
  } catch (err) {
    if (err instanceof RecipeDataError) {
      console.error(err.message);
      process.exit(1);
    }
    throw err;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  void main();
}
```

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run scripts/recipe-data && npx tsc -p tsconfig.scripts.json`
Expected: all PASS; no type errors.

- [ ] **Step 5: Commit**

```bash
git add scripts/recipe-data/build.ts scripts/recipe-data/build.test.ts
git commit -m "feat(data): build step that validates recipe files and generates recipes.json"
```

---

### Task 4: Migrate the real recipes

**Files:**
- Create: `data/recipes/*.json` (8 files), `data/recipe.schema.json` (generated)
- Create: `scripts/recipe-data/data.test.ts`
- Delete: `src/data/recipes.data.test.ts`
- Modify: `.gitignore`; untrack `public/recipes.json`

- [ ] **Step 1: Write the one-off migration script (scratchpad, not committed)**

Save as `$SCRATCH/migrate-recipes.ts`, where `$SCRATCH` is the session scratchpad directory:

```ts
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

type Photo = { url: string; alt: string; caption?: string };
const realPhotos = (photos?: Photo[]) => {
  const kept = (photos ?? []).filter((p) => !p.url.includes('via.placeholder.com'));
  return kept.length ? kept : undefined;
};

const ai = { type: 'ai', by: 'AI assistant', notes: 'Generated with an AI assistant.' };
const origins: Record<string, object> = {
  '1': { type: 'own', by: 'Leah', notes: 'From my handwritten notes (pancakes.txt).' },
  '11': ai, '12': ai, '13': ai, '14': ai, '15': ai, '16': ai, '17': ai,
};
const related: Record<string, string[]> = {
  'savoury-meatloaf-patties': ['veggie-packed-meatloaf'],
  'fluffy-banana-muffins': ['soft-banana-yoghurt-muffins'],
  'fluffy-chocolate-muffins': ['fluffy-chocolate-yoghurt-muffins'],
};

const { recipes } = JSON.parse(readFileSync('public/recipes.json', 'utf-8'));
mkdirSync('data/recipes', { recursive: true });
for (const r of recipes) {
  if (!(r.id in origins)) continue; // drops sample recipes 2–10
  const out = {
    slug: r.slug,
    name: r.name,
    servings: r.servings,
    prepTime: r.prepTime,
    cookTime: r.cookTime,
    category: r.category,
    description: r.description,
    origin: origins[r.id],
    photos: realPhotos(r.photos),
    ingredients: r.ingredients,
    instructions: r.instructions.map((s: { photos?: Photo[] }) => ({ ...s, photos: realPhotos(s.photos) })),
    related: related[r.slug],
  };
  writeFileSync(`data/recipes/${r.slug}.json`, `${JSON.stringify(out, null, 2)}\n`); // undefined keys are dropped
  console.log(r.slug);
}
```

- [ ] **Step 2: Run it from the repo root**

Run: `npx tsx "$SCRATCH/migrate-recipes.ts" && /bin/ls data/recipes`
Expected: 8 files — `fluffy-pancakes.json`, `soft-banana-yoghurt-muffins.json`, `savoury-meatloaf-patties.json`, `veggie-packed-meatloaf.json`, `savoury-cheese-and-corn-oat-muffins.json`, `fluffy-chocolate-yoghurt-muffins.json`, `fluffy-chocolate-muffins.json`, `fluffy-banana-muffins.json`.

- [ ] **Step 3: Write the real-data test**

`scripts/recipe-data/data.test.ts`:

```ts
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
```

- [ ] **Step 4: Build the data and run the test**

Run: `npm run data:build && npx vitest run scripts/recipe-data/data.test.ts`
Expected: `Built 8 recipes.` and PASS. If the build reports problems in the migrated data (e.g. an empty `prepTime`), fix that recipe file by hand and rerun — do not loosen the schema.

- [ ] **Step 5: Stop tracking the generated file; remove the old data test**

Append to `.gitignore`:

```
# Generated by `npm run data:build` from data/recipes/
public/recipes.json
```

Run:

```bash
git rm --cached public/recipes.json
git rm src/data/recipes.data.test.ts
```

- [ ] **Step 6: Run everything**

Run: `npm run typecheck && npx vitest run && npm run lint`
Expected: all PASS.

- [ ] **Step 7: Commit**

```bash
git add data .gitignore scripts/recipe-data/data.test.ts
git commit -m "feat(data): move recipes to data/recipes/, one file each

Keeps pancakes (origin: own) and recipes 11–17 (origin: ai); drops the
nine sample recipes and the placeholder photos. Links the meatloafs,
banana muffins and chocolate muffins as related. public/recipes.json is
now generated by npm run data:build and no longer tracked."
```

---

### Task 5: Pause the backend export

**Files:**
- Modify: `backend/src/export/export.ts` (the `main` function only)

`exportToFile()` and its tests stay; only the CLI changes, because running it now would overwrite the generated file with a copy that has lost `origin`, `variations` and `related`.

- [ ] **Step 1: Replace `main` in `backend/src/export/export.ts`**

```ts
async function main() {
  // Paused: recipes now live in data/recipes/<slug>.json, and the database doesn't yet store
  // origin, variations or related, so an export would lose them. See
  // docs/superpowers/plans/2026-11-24-recipe-data-folder.md (Plan 4).
  await pool.end();
  throw new Error(
    'npm run export is paused: edit data/recipes/<slug>.json instead (the backend will write there in a later change).',
  );
}
```

Remove the now-unused `outPath`/`count` lines; keep the `fileURLToPath` import (the CLI guard uses it).

- [ ] **Step 2: Verify**

Run: `cd backend && npx tsc --noEmit && npm run export; echo "exit $?"`
Expected: typecheck passes; export prints the "paused" error and `exit 1`.

- [ ] **Step 3: Commit**

```bash
git add backend/src/export/export.ts
git commit -m "chore(backend): pause export CLI until it supports data/recipes/"
```

---

### Task 6: Documentation and end-to-end check

**Files:**
- Modify: `README.md` (the "Recipe Data Format", "Photo Structure", "Step Types" and "Recipe Links (slugs)" sections, and the `public/` line of "Project Structure")

- [ ] **Step 1: Replace the "Recipe Data Format" section** (keep "Photo Structure" and "Step Types" beneath it) with:

````markdown
## Recipe Data Format

Each recipe is its own file in `data/recipes/`, named after its slug: `data/recipes/fluffy-pancakes.json`.
`npm run dev` and `npm run build` combine them into `public/recipes.json` (generated — don't edit it).

```json
{
  "slug": "fluffy-pancakes",
  "name": "Fluffy Pancakes",
  "servings": 4,
  "prepTime": "10 minutes",
  "cookTime": "30 minutes",
  "category": "Breakfast",
  "description": "Weekend pancakes",
  "origin": { "type": "family", "by": "Nana", "notes": "Card in the biscuit tin" },
  "ingredients": [
    { "item": "self raising flour", "amount": 2, "unit": "cups" },
    { "item": "cinnamon", "amount": 1, "unit": "tsp", "optional": true, "note": "or mixed spice" }
  ],
  "instructions": [{ "instruction": "Mix the dry ingredients", "type": "mix" }],
  "variations": [{ "name": "Banana", "notes": "Fold in 1 mashed banana." }],
  "related": ["banana-bread"]
}
```

- **origin** (required): `type` is `family`, `friend`, `own`, `book`, `website` or `ai`; `by` is who or what supplied it; `notes` and `url` are optional.
- **variations** (optional): small changes to this recipe.
- **related** (optional): slugs of similar recipes. One side is enough — the build adds the link back.
- Unknown fields are rejected, so typos fail the build rather than vanish.

**Adding a recipe:** create `data/recipes/<slug>.json`, then run `npm run data:check`. It lists every problem with the file name.
**Using an AI:** give it `data/recipe.schema.json` (generated) and ask for one recipe file that matches it.
````

- [ ] **Step 2: Update the other README spots**

- In "Recipe Links (slugs)": change "A test (`src/data/recipes.data.test.ts`) fails the build if they do" to "The build (`npm run data:check`) fails if they do — the filename must equal the slug", and add the bullet: "**Reserved:** `from` is used for site pages and can't be a slug."
- In "Project Structure": replace the `public/` / `recipes.json` lines with:

```
data/
├── recipes/                    # One JSON file per recipe (source of truth)
└── recipe.schema.json          # Generated JSON Schema for one recipe file
scripts/recipe-data/            # Schema + build step that generates public/recipes.json
```

- [ ] **Step 3: End-to-end check**

Run:

```bash
rm -f public/recipes.json
npm run build
git status --short
```

Expected: build prints `Built 8 recipes.`, passes typecheck and builds `dist/`; `git status` shows only `README.md` (`public/recipes.json` is regenerated but ignored).

Then `npm run preview`, open `http://localhost:4173/recipes/#/fluffy-pancakes`, and confirm the recipe shows; `#/classic-margherita-pizza` shows "Recipe not found".

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: document data/recipes/ format, origin, variations and related"
```

---

## Self-review

- **Coverage:** folder + filename = slug (Tasks 3–4); `origin`/`variations`/`related` and ingredient `optional`/`note` (Task 2); two-way related (Task 3); build check gating dev and deploy (Tasks 1, 3); migration decisions (Task 4); backend safety (Task 5); docs (Task 6). Site display, `/add-recipe` and backend storage are explicitly Plans 2–4.
- **Deploy:** `.github/workflows/deploy.yml` already runs `npm install` then `npm run build`, which now runs `data:build` first (tsx is a devDependency, so it's installed in CI). No workflow change needed.
- **Names used consistently:** `recipeFileSchema`, `RecipeFile`, `PublishedRecipe`, `buildRecipes`, `loadRecipeFiles`, `recipeJsonSchema`, `RecipeDataError`, `data:build`, `data:check`.

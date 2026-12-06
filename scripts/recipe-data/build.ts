import { mkdir, readdir, readFile, writeFile, rename } from 'node:fs/promises';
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
  await mkdir(dirname(path), { recursive: true });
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

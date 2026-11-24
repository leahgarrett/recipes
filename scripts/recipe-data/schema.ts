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

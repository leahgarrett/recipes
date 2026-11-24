# Recipe Browser

An accessible recipe browsing application built with React, TypeScript, and Mantine UI. This app allows users to browse recipes, view detailed instructions, and scale ingredient quantities based on desired servings.

## Features

- 📖 Browse a collection of family recipes
- 🔗 Every recipe has its own link to share, e.g. `…/recipes/#/fluffy-pancakes`
- 🔍 Search recipes by name or description
- 🏷️ Filter recipes by category
- 📊 Scale ingredient quantities with an interactive slider
- 📸 Optional recipe photos and step-by-step images
- 🏷️ Structured steps with types (prep, mix, cook, bake, rest, serve) for detailed searching
- ♿ WCAG AA compliant for accessibility
- 📱 Responsive design for mobile and desktop

## Technology Stack & Design Decisions

### Core Technologies

- **React 18.3** - Latest stable version with improved performance and features
- **TypeScript 5.7** - For type safety and better developer experience
- **Vite 6.0** - Modern build tool chosen for:
  - Faster development server with Hot Module Replacement (HMR)
  - Optimized production builds
  - Better TypeScript support out of the box
  - Smaller bundle sizes compared to Create React App

### UI Framework

- **Mantine 7.14** - Modern React component library chosen for:
  - Built-in accessibility features (ARIA labels, keyboard navigation)
  - Comprehensive component library with consistent design
  - Excellent TypeScript support
  - Built-in dark mode support (future enhancement)
  - Active maintenance and great documentation

### Testing

- **Vitest 2.1** - Testing framework chosen for:
  - Native Vite integration
  - Jest-compatible API
  - Fast execution with ESM support
  - Built-in TypeScript support
- **React Testing Library 16.1** - For component testing with accessibility-first approach
- **@testing-library/jest-dom 6.6** - Custom matchers for better assertions

### Linting

- **ESLint 9** with a flat config (`eslint.config.js`): `@eslint/js` recommended rules, **typescript-eslint**, **eslint-plugin-react-hooks** and **eslint-plugin-react-refresh**. Run `npm run lint`; any warning fails it. `backend/` is not linted by this config.

### Recipe data build

- **Zod 3** - Schema for one recipe file (`scripts/recipe-data/schema.ts`), the same major version the backend uses
- **zod-to-json-schema** - Generates `data/recipe.schema.json` from that schema
- **tsx** - Runs the TypeScript build script (`npm run data:build`) without a compile step

### Icons

- **@tabler/icons-react** - Comprehensive icon set with React components

## Accessibility Features (WCAG AA Compliance)

This application has been designed with accessibility as a core requirement:

### Keyboard Navigation
- All interactive elements are keyboard accessible
- Tab navigation works throughout the app
- Enter/Space keys activate recipe cards
- Visible focus indicators on all interactive elements

### Screen Reader Support
- Semantic HTML structure (main, nav, article, lists)
- Proper ARIA labels on all interactive elements
- ARIA live regions for dynamic content updates
- Descriptive alt text and labels

### Visual Accessibility
- High contrast color scheme (4.5:1 ratio minimum)
- Clear focus indicators
- Responsive text sizing
- No reliance on color alone for information

### Component-Specific Accessibility
- **Recipe List**: Each recipe card is keyboard accessible with proper ARIA labels
- **Search**: Labeled input with placeholder text
- **Category Filter**: Accessible select dropdown
- **Servings Slider**: Full ARIA attributes including aria-valuemin, aria-valuemax, aria-valuenow, and descriptive labels

## Project Structure

```
src/
├── components/
│   ├── RecipeList.tsx          # Recipe browsing component with search/filter
│   ├── RecipeList.test.tsx     # Unit tests for RecipeList
│   ├── RecipeDetail.tsx        # Recipe detail view with scaling
│   └── RecipeDetail.test.tsx   # Unit tests for RecipeDetail
├── types/
│   └── Recipe.ts               # TypeScript interfaces for recipe data
├── utils/
│   ├── recipeScaling.ts        # Utility functions for scaling ingredients
│   └── recipeScaling.test.ts   # Unit tests for scaling utilities
├── test/
│   └── setup.ts                # Test configuration
├── App.tsx                     # Main application component
├── main.tsx                    # Application entry point
└── index.css                   # Global styles with accessibility enhancements
data/
├── recipes/                    # One JSON file per recipe (source of truth)
└── recipe.schema.json          # Generated JSON Schema for one recipe file
scripts/recipe-data/            # Schema + build step that generates public/recipes.json
```

## Getting Started

### Prerequisites

- Node.js 20.x or higher
- npm 10.x or higher

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Testing

Run tests:

```bash
npm test
```

Run tests with UI:

```bash
npm run test:ui
```

Run tests with coverage:

```bash
npm run test:coverage
```

#### Screen reader testing

Automated tests verify DOM structure and keyboard flow, but they cannot tell you if the experience is coherent when read aloud. Walk through these scenarios with a screen reader before each release, and after any change to `aria-*` attributes, focus handling, dynamic content (slider, filters), or page structure.

**Tool:** VoiceOver on macOS — `Cmd+F5` to toggle, `Ctrl+Option+→/←` to navigate, `Ctrl+Option+U` to open the rotor.

**Walkthrough scenarios:**

1. **Open the app.** The header should announce as a banner; the recipe list and detail panel should announce as distinct regions.
2. **Navigate the recipe list.** Each card should read as `[name], [category], prep [time], cook [time], serves [N], button, [pressed | not pressed]`.
3. **Activate a card** with Enter or Space. Confirm focus management is sensible (focus stays on the card; the detail panel update is perceptible via region or live announcement).
4. **Change servings.** With focus on the slider, press arrows. The slider should announce `[N] servings` after each press. Then navigate down to the ingredient list and confirm amounts have updated.
5. **Search.** Type into the search input. The result count line (`Showing N of M recipes`) is in an `aria-live="polite"` region and should be announced. Empty results should announce the empty-state message.
6. **Filter by category.** Same expectations as search.

**Known limitations:**
- The `color-contrast` axe rule is disabled in unit tests because jsdom does not apply external CSS. Contrast is verified manually; see `docs/superpowers/specs/2026-05-08-cookbook-palette-design.md` for the verified ratios (espresso on cream ≈ 14:1, brown on cream = 5.35:1).
- The `region` axe rule does not produce violations in jsdom regardless of landmark structure, so landmark/region accessibility is verified through this manual walkthrough (scenario 1) rather than automated tests.

### Build

Create a production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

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

### Photo Structure

Both recipes and individual steps can include optional photos:
- **url**: The image URL (can be local or remote)
- **alt**: Required alt text for accessibility
- **caption**: Optional caption displayed below the image

### Step Types

Instructions are structured with types for better organization and searchability:
- **prep**: Preparation steps (chopping, measuring, preheating)
- **mix**: Mixing and combining ingredients
- **cook**: Cooking on stovetop or in pan
- **bake**: Baking in oven
- **rest**: Resting, rising, or cooling periods
- **serve**: Final plating and serving
- **other**: Any other step type

### Recipe Links (slugs)

Each recipe's `slug` is the name used in its link: `https://leahgarrett.github.io/recipes/#/fluffy-pancakes`.

- **Format:** lowercase letters and numbers separated by single hyphens.
- **Unique:** two recipes can't share a slug. The build (`npm run data:check`) fails if they do — the filename must equal the slug.
- **Reserved:** `from` is used for site pages and can't be a slug.
- **Stable:** renaming a recipe does **not** change its slug, so links already shared keep working. Change a slug only on purpose, knowing old links will show "Recipe not found".
- **Generated for you:** the admin backend creates the slug from the name when a recipe is added (adding `-2`, `-3` if it's taken). If you add a file to `data/recipes/` by hand, add one yourself.
- **Why `#/`:** GitHub Pages returns a 404 for paths it has no file for, so `/recipes/fluffy-pancakes` would break on refresh. Hash links always work.

## Ingredient Scaling

The app includes intelligent ingredient scaling that:
- Maintains proper ratios when adjusting servings
- Formats decimal amounts as common fractions (½, ¼, ⅓, etc.)
- Allows scaling from 1 to 3x the original servings

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Future Enhancements

- Dark mode support
- Recipe categories for easier organization
- User favorites/bookmarks
- Print-friendly recipe view
- Recipe sharing functionality
- Metric/Imperial unit conversion
- Dietary restriction filters (vegetarian, gluten-free, etc.)

## Contributing

When contributing to this project, please:
1. Maintain WCAG AA accessibility standards
2. Write tests for new features
3. Update documentation as needed
4. Follow the existing code style

## License

MIT License - feel free to use this project for learning or personal use.

---

## App Creation Prompts

This application was built using Claude Code with the following prompts:

### Initial Prompt
> i want to make front end for a recipe progam. It will read recipes from a json file and display and browse them. It will allow adjusting the recipes servings quantities up and down by scaling the ingredients. it should use the latest react and use the mantine component library. There is one recipe in the folder now. Can you make ten more as examples. Make a claude.md file with preferences. write unit tests. run autonomously. Let me know if you need clarification before you start.

### Follow-up Requirements
> yes, make a new react project with vite etc. current best practices. describe choices in the readme.md file. one json file to make search easier (maybe we could make recipes in categories if we have too many later on). Slider. Can you make the site be WCAG AA so my blind friend can use it too

### Photo Feature Enhancement
> I want to add optional photos. Can we allow for multiple photos at the recipe level? Also lets extend the intructions to include a steps structure that includes one or more photos and a type for the steps to allow for more detailed searching

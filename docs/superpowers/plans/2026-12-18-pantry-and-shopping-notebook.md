# Caderno da casa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the recipe finder into a phone notebook: free-text "em casa" and "compras" lists, 60 recipes, own recipes, backup and install, all stored on the device.

**Architecture:** Pure, tested functions in `src/lib` (text readers, matching, shopping list, storage, reducer) with a thin React layer on top. One `AppData` object (versioned) lives in `localStorage` through a reducer hook; the UI has three bottom tabs. No backend, no AI.

**Tech Stack:** Vite 8, React 18, TypeScript, Tailwind 3, Vitest 5 (already installed). No new dependencies: the service worker, manifest and icons are written by hand.

**Spec:** `docs/superpowers/specs/2026-12-18-pantry-and-shopping-notebook-design.md`

## Global Constraints

- All user-facing text in pt-BR; code, commits and comments in English.
- Data only on the device (`localStorage`); no network calls, no accounts, no AI.
- Stock states are `ok` (default, no badge), `pronto`, `geladeira`, `congelado`, `pouco`.
- "pouco" counts as having the ingredient (recipe shows a "pouco" warning); "acabou" / "não tem" removes it.
- "Surpreenda-me" skips recipes cooked in the last 7 days.
- Built-in recipes are read-only ("duplicar e editar"); user recipes are fully editable. Quantity and unit are optional in the recipe form.
- Shopping quantities only add up when the unit is the same; unknown items go to section `outros`.
- Built-in recipes: 60 in total; every ingredient name in them must exist in the dictionary.
- Existing data (`livro-receita:pantry`, `livro-receita:list`) migrates without loss.
- Mobile first: three bottom tabs (Em casa, Compras, Receitas), touch targets at least 44px, light and dark theme, keyboard and screen-reader accessible.
- Tests first for everything in `src/lib`. Run `npm test`, `npm run lint`, `npm run build` before each commit that touches code. Commits: Conventional Commits, ending with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Empty or whitespace-only text in either box: no items, no crash (Tasks 2, 3).
- Capitals, accents, plurals and no accents ("Ovos", "FEIJAO", "limao"): same item as the canonical one (Tasks 1, 2).
- Same ingredient said twice with different states: one item, the last state wins (Task 2).
- Broken storage or the wrong file imported: app opens, existing data is not overwritten (Task 6).
- Decimal comma and odd quantities ("2,5 kg de frango", "meia dúzia de ovos"): parsed or kept as text, never dropped (Task 3).

---

## File Structure

| File | Responsibility |
|---|---|
| `src/types.ts` | `Recipe`, `Ingredient`, `StockState`, `PantryItem`, `ShoppingItem`, `Section`, `AppData` |
| `src/lib/normalize.ts` | `normalize` (lowercase, no accents, collapsed spaces) |
| `src/data/ingredients.ts` | Dictionary of known ingredients: sections, aliases, groups |
| `src/lib/parsePantry.ts` | Free text to pantry items, removals, unrecognized |
| `src/lib/parseShopping.ts` | Free text to shopping items |
| `src/lib/match.ts` | Recipe ranking with groups and states |
| `src/lib/suggest.ts` | "Surpreenda-me" pick |
| `src/lib/shopping.ts` | Merge, check off, complete, share text |
| `src/lib/storage.ts` | Load, save, migrate, export, import |
| `src/lib/state.ts` | Pure reducer over `AppData` |
| `src/useAppData.ts` | Hook: reducer + persistence |
| `src/data/recipes.json` | 60 built-in recipes |
| `src/components/*` | `TabBar`, `PantryTab`, `ShoppingTab`, `RecipesTab`, `RecipeCard`, `RecipeForm`, `BackupPanel` |
| `public/manifest.webmanifest`, `public/sw.js`, `scripts/make-icons.mjs` | Install and offline |

---

### Task 1: Normalizer and ingredient dictionary

**Files:**
- Create: `src/lib/normalize.ts`, `src/data/ingredients.ts`
- Modify: `src/types.ts`
- Test: `src/lib/normalize.test.ts`, `src/data/ingredients.test.ts`

**Interfaces:**
- Produces: `normalize(text: string): string`; in `types.ts`: `type Section = 'hortifruti'|'acougue'|'laticinios'|'mercearia'|'limpeza'|'outros'`, `type StockState = 'ok'|'pronto'|'geladeira'|'congelado'|'pouco'`; in `ingredients.ts`: `interface IngredientEntry { name: string; section: Section; aliases: string[]; group?: string }`, `INGREDIENTS: IngredientEntry[]`, `GROUPS: IngredientEntry[]` (entries standing for a whole group, e.g. `carne` with aliases `carnes`, `carne`), `findIngredient(text: string): IngredientEntry | undefined` (exact normalized match on name or alias, singular and plural), `canonicalName(text: string): string | undefined`, `groupOf(name: string): string | undefined`.

- [ ] **Step 1: Write failing tests.** `normalize.test.ts`: `normalize('  FEIJÃO   Preto ')` equals `'feijao preto'`; empty string stays empty. `ingredients.test.ts`: `findIngredient('Ovos')?.name` is `'ovo'`; `findIngredient('limao')?.name` is `'limão'`; `findIngredient('FEIJAO preto')?.name` is `'feijão preto'`; `findIngredient('carnes')?.name` is `'carne'` (a group entry); `groupOf('frango')` is `'carne'`; `findIngredient('xyz')` is `undefined`; every entry's `name` and aliases are unique across the dictionary (no two entries claim the same normalized text).
- [ ] **Step 2: Run** `npx vitest run src/lib/normalize.test.ts src/data/ingredients.test.ts`; expect FAIL (modules missing).
- [ ] **Step 3: Implement** `normalize` with `String.prototype.normalize('NFD')`, stripping `\p{Diacritic}`, lowercase, trim, collapse whitespace. Write about 150 dictionary entries covering everyday Brazilian cooking, including every ingredient name used by the current 12 recipes (`feijão preto`, `carne seca`, `leite condensado`, `chocolate em pó`, `farinha de mandioca`, `suco de maracujá`, `creme de leite`, `farinha de trigo`, etc.). Groups: `carne` (frango, carne moída, bife, linguiça, bacon, carne seca, peixe), `legume`, `fruta`, `laticinio`. Plural handled by listing aliases plus a generic trailing-`s`/`es` fallback in `findIngredient`.
- [ ] **Step 4: Run** the same command; expect PASS.
- [ ] **Step 5: Commit** `feat: add text normalizer and ingredient dictionary`.

### Task 2: Pantry text reader

**Files:**
- Create: `src/lib/parsePantry.ts`
- Test: `src/lib/parsePantry.test.ts`

**Interfaces:**
- Consumes: `normalize`, `findIngredient`, `StockState`.
- Produces: `interface ParseResult { items: { name: string; state: StockState }[]; removed: string[]; unrecognized: { text: string; asIngredient: boolean }[] }` and `parsePantry(text: string): ParseResult`.

- [ ] **Step 1: Write failing tests** (each with its expectation):
  - the mother's sentence `'tenho arroz pronto, tem bacon na geladeira, as carnes estão congeladas, tem alguns ovos. Mas queria comer algo diferente sei la.'` gives items `arroz/pronto`, `bacon/geladeira`, `carne/congelado`, `ovo/pouco`, no removals, and one unrecognized entry with `asIngredient: false` containing `diferente`;
  - `'acabou o leite'` gives `removed: ['leite']` and no items;
  - `'cebola, alho e tomate'` gives three items with state `ok`;
  - `'tem bacon na geladeira. bacon pouco'` gives one `bacon` item with state `pouco` (last wins);
  - `'tenho jabuticaba'` gives unrecognized `{ text: 'jabuticaba', asIngredient: true }`;
  - `''` and `'   '` give empty results; `'OVOS, Feijão'` gives `ovo` and `feijão`.
- [ ] **Step 2: Run** `npx vitest run src/lib/parsePantry.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** `parsePantry`. Split on commas, `;`, `.`, newlines and the word ` e `; per clause, find every dictionary ingredient by longest-alias-first match on word boundaries; apply the clause's state word (`geladeira`; `freezer`/`congelad*`; `pronto`/`cozid*`; `pouco`/`pouca`/`alguns`/`algumas`/`restinho`; else `ok`); clauses with `acabou|acabaram|não tem|sem|falta` go to `removed`; drop stop words (`tenho tem temos estão está as os na no de uns umas ainda la em casa`) and an unmatched clause of at most 3 remaining words becomes `asIngredient: true`, longer ones `false`. De-duplicate by name, last wins.
- [ ] **Step 4: Run** the same command; expect PASS.
- [ ] **Step 5: Commit** `feat: read the pantry from free text`.

### Task 3: Shopping text reader

**Files:**
- Create: `src/lib/parseShopping.ts`
- Test: `src/lib/parseShopping.test.ts`

**Interfaces:**
- Consumes: `normalize`, `findIngredient`, `Section`.
- Produces: `interface ParsedShoppingItem { name: string; quantity?: number; unit?: string; section: Section }` and `parseShopping(text: string): ParsedShoppingItem[]`.

- [ ] **Step 1: Write failing tests:** `'leite, pão, 2 kg de frango'` gives `leite` (laticinios), `pão` (outros unless in dictionary), `frango` quantity 2 unit `kg` (acougue); `'2,5 kg de frango'` gives quantity 2.5; `'3 limões'` gives quantity 3, no unit, name `limão`; `'meia dúzia de ovos'` gives quantity 6, unit `un`, name `ovo`; `'um pacote de arroz'` gives quantity 1, unit `pacote`; `'detergente'` gives section `limpeza`; unknown `'ração do gato'` keeps text as typed in `outros`; `''` gives `[]`; items separated by newlines and `e` work.
- [ ] **Step 2: Run** `npx vitest run src/lib/parseShopping.test.ts`; expect FAIL.
- [ ] **Step 3: Implement.** Split like Task 2; extract leading quantity (digits with comma or dot, or words `um uma dois duas três meia`); units `kg g l ml un pacote caixa lata dúzia saco maço`; `meia dúzia` becomes 6 `un`, `dúzia` 12 `un`; known item takes dictionary name and section; unknown keeps the typed text trimmed.
- [ ] **Step 4: Run** the same command; expect PASS.
- [ ] **Step 5: Commit** `feat: read the shopping list from free text`.

### Task 4: Matching with groups and states, and "Surpreenda-me"

**Files:**
- Modify: `src/lib/match.ts`, `src/lib/match.test.ts`, `src/types.ts`
- Create: `src/lib/suggest.ts`
- Test: `src/lib/suggest.test.ts`

**Interfaces:**
- Consumes: `groupOf`, `PantryItem { name: string; state: StockState }` (add to `types.ts`).
- Produces: `matchRecipes(recipes: Recipe[], pantry: PantryItem[]): Match[]` where `Match` gains `low: string[]` (ingredients available only as `pouco`); `pickSurprise(matches: Match[], cooked: Record<string, string>, now: Date, random?: () => number): Match | undefined`.

- [ ] **Step 1: Write failing tests.** Update the three existing match tests to pass `PantryItem[]`. Add: pantry `carne` (group) satisfies a recipe needing `frango`; `ovo` with state `pouco` counts as available and appears in `low`; empty pantry still returns every recipe; `pickSurprise` never returns a recipe cooked 3 days ago but can return one cooked 8 days ago; picks among the top 5 by score using `random` (with `() => 0` returns the best); returns `undefined` for an empty list.
- [ ] **Step 2: Run** `npx vitest run src/lib/match.test.ts src/lib/suggest.test.ts`; expect FAIL.
- [ ] **Step 3: Implement.** An ingredient is available if its name is in the pantry or `groupOf(name)` is in the pantry. `cooked` maps recipe id to an ISO date.
- [ ] **Step 4: Run** the same command; expect PASS.
- [ ] **Step 5: Commit** `feat: rank recipes with ingredient groups and suggest one`.

### Task 5: Shopping list logic

**Files:**
- Create: `src/lib/shopping.ts`
- Modify: `src/types.ts` (add `ShoppingItem { id: string; name: string; quantity?: number; unit?: string; section: Section; done: boolean }`)
- Test: `src/lib/shopping.test.ts`

**Interfaces:**
- Consumes: `ParsedShoppingItem`, `Ingredient`, `PantryItem`.
- Produces: `addItems(list: ShoppingItem[], parsed: ParsedShoppingItem[]): ShoppingItem[]` (same name and unit adds quantities, never duplicates); `fromMissing(list: ShoppingItem[], missing: Ingredient[]): ShoppingItem[]`; `groupBySection(list: ShoppingItem[]): { section: Section; items: ShoppingItem[] }[]` (fixed order: hortifruti, acougue, laticinios, mercearia, limpeza, outros; empty sections omitted); `completePurchase(list: ShoppingItem[], pantry: PantryItem[]): { list: ShoppingItem[]; pantry: PantryItem[] }` (done items leave the list and join the pantry as `pronto`); `shareText(list: ShoppingItem[]): string`; `whatsappUrl(text: string): string`.

- [ ] **Step 1: Write failing tests:** adding `leite` twice keeps one item; `2 kg` plus `1 kg` of frango becomes 3 kg, while `1 kg` plus `500 g` stay two items; `groupBySection` order and omission; `completePurchase` moves only done items and uses state `pronto`; `shareText` for two sections equals `'*Hortifruti*\n- 3 limão\n\n*Laticínios*\n- leite'`; `whatsappUrl('a b')` equals `'https://wa.me/?text=a%20b'`; items already done are not shared.
- [ ] **Step 2: Run** `npx vitest run src/lib/shopping.test.ts`; expect FAIL.
- [ ] **Step 3: Implement.** Ids from `crypto.randomUUID()`.
- [ ] **Step 4: Run** the same command; expect PASS.
- [ ] **Step 5: Commit** `feat: add shopping list logic and sharing`.

### Task 6: Versioned storage, migration, backup

**Files:**
- Create: `src/lib/storage.ts`
- Modify: `src/types.ts` (add `AppData { version: 2; pantry: PantryItem[]; shopping: ShoppingItem[]; userRecipes: Recipe[]; customIngredients: string[]; cooked: Record<string, string> }`)
- Test: `src/lib/storage.test.ts`

**Interfaces:**
- Produces: `emptyData(): AppData`; `loadData(storage: Pick<Storage,'getItem'>, builtIn: Recipe[]): AppData`; `saveData(storage: Pick<Storage,'setItem'>, data: AppData): void` (key `livro-receita:data`; swallows quota errors); `exportData(data: AppData): string`; `importData(json: string): { ok: true; data: AppData } | { ok: false; error: string }`.

- [ ] **Step 1: Write failing tests:** nothing stored gives `emptyData()`; invalid JSON gives `emptyData()` without throwing; old keys migrate (`livro-receita:pantry` = `["ovo","sal"]` becomes two `ok` items; `livro-receita:list` = `["omelete"]` adds that recipe's missing ingredients to `shopping`); export then import returns equal data; `importData('not json')`, a JSON of another shape, and a `version` of 99 return `ok: false` with a Portuguese error and never throw; unknown extra fields are dropped.
- [ ] **Step 2: Run** `npx vitest run src/lib/storage.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** with a manual shape validator (no library).
- [ ] **Step 4: Run** the same command; expect PASS.
- [ ] **Step 5: Commit** `feat: add versioned storage with migration and backup`.

### Task 7: State reducer and hook

**Files:**
- Create: `src/lib/state.ts`, `src/useAppData.ts`
- Test: `src/lib/state.test.ts`

**Interfaces:**
- Consumes: Tasks 2, 3, 5, 6.
- Produces: `type Action` with: `pantry/apply` (`ParseResult`), `pantry/remove` (name), `pantry/setState` (name, state), `pantry/addCustom` (name; also stored in `customIngredients`), `shopping/add` (`ParsedShoppingItem[]`), `shopping/toggle` (id), `shopping/remove` (id), `shopping/addMissing` (`Ingredient[]`), `shopping/complete`, `recipe/save` (`Recipe`), `recipe/delete` (id), `recipe/cooked` (id, ISO date), `data/replace` (`AppData`); `reduce(data: AppData, action: Action): AppData`; `useAppData(builtIn: Recipe[]): { data: AppData; dispatch: (a: Action) => void }` persisting on every change.

- [ ] **Step 1: Write failing tests** for each action, including: `pantry/apply` adds items, removes `removed` names and ignores a removal for an absent name; `data/replace` swaps everything; `recipe/save` with an existing id replaces it.
- [ ] **Step 2: Run** `npx vitest run src/lib/state.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** the pure reducer and the hook (`useReducer` + `useEffect` calling `saveData`).
- [ ] **Step 4: Run** the same command; expect PASS.
- [ ] **Step 5: Commit** `feat: add app state reducer and persistence hook`.

### Task 8: Sixty built-in recipes

**Files:**
- Modify: `src/data/recipes.json`, `src/data/recipes.test.ts`, `src/types.ts` (optional fields on `Recipe`: `kind?: 'cafe'|'almoco'|'jantar'|'lanche'|'sobremesa'`, `oven?: boolean`)

- [ ] **Step 1: Extend the data test** to require exactly 60 recipes, unique ids, and that every ingredient name passes `findIngredient` with `name` equal to the written name; require `kind` on all.
- [ ] **Step 2: Run** `npx vitest run src/data/recipes.test.ts`; expect FAIL (12 recipes).
- [ ] **Step 3: Write 48 more** everyday Brazilian recipes in the existing shape (breakfast, lunch, dinner, snacks, desserts; short, clear steps in pt-BR), adding any missing ingredient to the dictionary in the same commit; add `kind` and `oven` to the existing 12.
- [ ] **Step 4: Run** the same command and `npm test`; expect PASS.
- [ ] **Step 5: Commit** `feat: grow the built-in recipes to sixty`.

### Task 9: App shell and "Em casa" tab

**Files:**
- Create: `src/components/TabBar.tsx`, `src/components/PantryTab.tsx`
- Modify: `src/App.tsx`, `src/index.css`
- Test: `src/components/PantryTab.test.tsx` (add `@testing-library/react`, `@testing-library/user-event` and `jsdom` as dev dependencies; set `test.environment` to `jsdom` in `vite.config.ts`)

**Interfaces:**
- Produces: `PantryTab({ data, dispatch })`: text box ("O que tem em casa?") plus an "Entendi" button; one chip per item with a state badge (tap to cycle `ok`, `pronto`, `geladeira`, `congelado`, `pouco`) and a remove button; below it, unrecognized entries, each with "Adicionar como ingrediente" (when `asIngredient`) and "Ignorar". `App` renders the active tab and `TabBar` (Em casa, Compras, Receitas).

- [ ] **Step 1: Write failing component tests:** typing the mother's sentence and pressing "Entendi" shows chips `arroz`, `bacon` with badge `geladeira`, `carne` with badge `congelado`, `ovo` with badge `pouco`; the unrecognized phrase is visible; "Adicionar como ingrediente" on `jabuticaba` creates a chip; the text box clears after reading.
- [ ] **Step 2: Run** `npx vitest run src/components/PantryTab.test.tsx`; expect FAIL.
- [ ] **Step 3: Implement** the shell and tab; keep a bottom bar with `aria-current` on the active tab and buttons of at least 44px.
- [ ] **Step 4: Run** `npm test && npm run lint && npm run build`; expect all green.
- [ ] **Step 5: Commit** `feat: add tabs and the em casa notebook`.

### Task 10: "Compras" tab

**Files:**
- Create: `src/components/ShoppingTab.tsx`
- Test: `src/components/ShoppingTab.test.tsx`

**Interfaces:**
- Consumes: Tasks 3, 5, 7, 9.
- Produces: `ShoppingTab({ data, dispatch })`: text box ("O que comprar?") plus "Anotar"; sections from `groupBySection`; each item has a checkbox (`shopping/toggle`) and remove; "Concluí as compras" (`shopping/complete`); "Enviar no WhatsApp" (link to `whatsappUrl(shareText(...))`, `target="_blank"`, `rel="noopener noreferrer"`) and "Copiar".

- [ ] **Step 1: Write failing tests:** noting `'leite, 2 kg de frango'` shows both under their sections; ticking leite and pressing "Concluí as compras" removes it from the list and leaves it in the pantry as `pronto` (check through `data`); the WhatsApp link `href` starts with `https://wa.me/?text=`; an empty list shows a short hint instead of buttons.
- [ ] **Step 2: Run** `npx vitest run src/components/ShoppingTab.test.tsx`; expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npm run lint && npm run build`; expect green.
- [ ] **Step 5: Commit** `feat: add the compras tab`.

### Task 11: "Receitas" tab, own recipes, surprise

**Files:**
- Create: `src/components/RecipesTab.tsx`, `src/components/RecipeForm.tsx`
- Modify: `src/components/RecipeCard.tsx`
- Test: `src/components/RecipesTab.test.tsx`

**Interfaces:**
- Consumes: `matchRecipes`, `pickSurprise`, `Action`, `data.userRecipes` merged with the built-in list.
- Produces: `RecipesTab({ data, dispatch, builtIn })`: ranked cards with "Falta: …" and "pouco: …"; per card: "Mandar o que falta para compras" (`shopping/addMissing`), "Cozinhei hoje" (`recipe/cooked`), "Duplicar e editar" (built-in) or "Editar"/"Apagar" (own); top buttons "Surpreenda-me" and "Nova receita". `RecipeForm({ initial?, onSave, onCancel })`: title, minutes, servings, ingredient rows (name with datalist from dictionary plus `customIngredients`, optional quantity and unit), steps (one per line); saving needs a title and at least one ingredient.

- [ ] **Step 1: Write failing tests:** with pantry `ovo`+`queijo` the omelete card ranks first; "Mandar o que falta para compras" adds the missing ingredients to the list; creating "Bolo da vovó" with one free-typed ingredient (not in the dictionary) saves, appears, and survives a reload of the same `data`; saving without a title shows an error and saves nothing; "Surpreenda-me" with a recipe cooked today never shows it.
- [ ] **Step 2: Run** `npx vitest run src/components/RecipesTab.test.tsx`; expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npm run lint && npm run build`; expect green.
- [ ] **Step 5: Commit** `feat: add recipes tab with own recipes and surprise me`.

### Task 12: Backup panel, install, offline

**Files:**
- Create: `src/components/BackupPanel.tsx`, `public/manifest.webmanifest`, `public/sw.js`, `scripts/make-icons.mjs`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`
- Modify: `index.html`, `src/main.tsx`, `src/App.tsx`
- Test: `src/components/BackupPanel.test.tsx`

**Interfaces:**
- Produces: `BackupPanel({ data, dispatch })`: "Salvar backup" downloads `livro-receita-backup.json` from `exportData`; "Restaurar backup" reads a file, calls `importData`, and only on `ok` asks for confirmation and dispatches `data/replace`; on error shows the message and changes nothing; a reminder line "Faça um backup de vez em quando" with the date of the last export kept in `localStorage`.

- [ ] **Step 1: Write failing tests:** a valid backup file triggers `data/replace` after confirming; an invalid file shows the error and dispatches nothing; cancelling the confirmation dispatches nothing.
- [ ] **Step 2: Run** `npx vitest run src/components/BackupPanel.test.tsx`; expect FAIL.
- [ ] **Step 3: Implement the panel**, then the install files: `scripts/make-icons.mjs` writes the three PNGs using only Node (`zlib`), a plate shape on the app's orange; manifest with name, `start_url: "/"`, `display: "standalone"`, theme color and the two icons; `sw.js` precaches `/`, then answers same-origin GET requests cache-first with network fallback and refreshes the cache; `main.tsx` registers it only when `import.meta.env.PROD`; `index.html` links the manifest and apple-touch-icon and sets `theme-color`.
- [ ] **Step 4: Run** `node scripts/make-icons.mjs && npm test && npm run lint && npm run build`; expect green and three PNG files created.
- [ ] **Step 5: Commit** `feat: add backup, installable app and offline cache`.

### Task 13: Verify, document, ship

**Files:**
- Modify: `README.md`, `docs/screenshot.jpg`

- [ ] **Step 1: Browser check** with `npm run build && npm run preview` at a phone viewport (390px wide): write the mother's sentence, note a shopping list, add a recipe, use "Surpreenda-me", export and import a backup, reload and confirm everything persists, check the console for errors, and confirm the service worker registers and the page loads offline.
- [ ] **Step 2: Update the README** (features, how to install on the phone, the backup advice, the iPhone storage note) and replace the screenshot with the new tela.
- [ ] **Step 3: Run** `npm test && npm run lint && npm run build`; expect green. Review `git diff master` once.
- [ ] **Step 4: Commit** `docs: describe the notebook and update the screenshot`, push `feat/pantry-notebook`, open the PR, merge it with a merge commit (not squash) and confirm the Vercel deploy at `https://livro-receita-kappa.vercel.app` is READY.

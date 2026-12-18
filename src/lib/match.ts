import { groupOf } from '../data/ingredients'
import type { Ingredient, PantryItem, Recipe, StockState } from '../types'

export interface Match {
  recipe: Recipe
  /** Percentage (0-100) of the recipe's ingredients that are at home. */
  score: number
  missing: Ingredient[]
  /** Ingredients that are at home but only as "pouco". */
  low: string[]
}

/**
 * The stock state that covers an ingredient, or undefined if nothing does.
 * An exact name wins over a group. A group entry (carne, fruta, ...) is named
 * after its own group, so it covers every ingredient of that group.
 * Known broadness: "fruta" also covers limao and coco, and "laticinio" covers
 * leite condensado and creme de leite.
 */
function coverage(name: string, pantry: Map<string, StockState>): StockState | undefined {
  const exact = pantry.get(name)
  if (exact) return exact
  const group = groupOf(name)
  return group ? pantry.get(group) : undefined
}

export function matchRecipes(recipes: Recipe[], pantry: PantryItem[]): Match[] {
  const stock = new Map(pantry.map((p) => [p.name, p.state]))
  return recipes
    .map((recipe) => {
      const missing: Ingredient[] = []
      const low: string[] = []
      for (const ingredient of recipe.ingredients) {
        const state = coverage(ingredient.name, stock)
        if (!state) missing.push(ingredient)
        else if (state === 'pouco') low.push(ingredient.name)
      }
      const total = recipe.ingredients.length
      const score = total === 0 ? 0 : Math.round(((total - missing.length) / total) * 100)
      return { recipe, missing, low, score }
    })
    .filter((m) => stock.size === 0 || m.score > 0)
    .sort((a, b) => b.score - a.score || a.missing.length - b.missing.length)
}

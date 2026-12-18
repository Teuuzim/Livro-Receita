import type { Ingredient, Recipe } from '../types'

export interface Match {
  recipe: Recipe
  /** Percentage (0-100) of the recipe's ingredients that are at home. */
  score: number
  missing: Ingredient[]
}

export function matchRecipes(recipes: Recipe[], have: string[]): Match[] {
  const pantry = new Set(have)
  return recipes
    .map((recipe) => {
      const missing = recipe.ingredients.filter((i) => !pantry.has(i.name))
      const total = recipe.ingredients.length
      return { recipe, missing, score: Math.round(((total - missing.length) / total) * 100) }
    })
    .filter((m) => pantry.size === 0 || m.score > 0)
    .sort((a, b) => b.score - a.score || a.missing.length - b.missing.length)
}

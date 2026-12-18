import type { Ingredient, Recipe } from '../types'

export function buildShoppingList(recipes: Recipe[], have: string[]): Ingredient[] {
  const pantry = new Set(have)
  const totals = new Map<string, Ingredient>()

  for (const item of recipes.flatMap((r) => r.ingredients)) {
    if (pantry.has(item.name)) continue
    const key = `${item.name}|${item.unit}`
    const current = totals.get(key)
    totals.set(key, { ...item, quantity: (current?.quantity ?? 0) + item.quantity })
  }

  return [...totals.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

export function parseStoredList(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(value) && value.every((v) => typeof v === 'string') ? value : []
  } catch {
    return []
  }
}

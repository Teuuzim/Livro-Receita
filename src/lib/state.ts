import type { AppData, Ingredient, PantryItem, Recipe, StockState } from '../types'
import { normalize } from './normalize'
import type { ParseResult } from './parsePantry'
import type { ParsedShoppingItem } from './parseShopping'
import { addItems, completePurchase, fromMissing } from './shopping'
import { emptyData, hasUnreadableCopy, loadData } from './storage'

export type Action =
  | { type: 'pantry/apply'; result: ParseResult }
  | { type: 'pantry/remove'; name: string }
  | { type: 'pantry/setState'; name: string; state: StockState }
  | { type: 'pantry/addCustom'; name: string }
  | { type: 'shopping/add'; items: ParsedShoppingItem[] }
  | { type: 'shopping/toggle'; id: string }
  | { type: 'shopping/remove'; id: string }
  | { type: 'shopping/addMissing'; ingredients: Ingredient[] }
  | { type: 'shopping/complete' }
  | { type: 'recipe/save'; recipe: Recipe }
  | { type: 'recipe/delete'; id: string }
  | { type: 'recipe/cooked'; id: string; date: string }
  | { type: 'data/replace'; data: AppData }

/** Same name ignoring case and accents, so "Ovos" updates the "ovos" already in the list. */
function sameName(a: string, b: string): boolean {
  return normalize(a) === normalize(b)
}

/** Insert or update by name: an existing item keeps its place and name, only the state changes. */
function upsert(pantry: PantryItem[], name: string, state: StockState): PantryItem[] {
  const index = pantry.findIndex((item) => sameName(item.name, name))
  if (index === -1) return [...pantry, { name, state }]
  return pantry.map((item, i) => (i === index ? { ...item, state } : item))
}

/** A free-text ingredient: in the pantry as "ok" (unless already there) and remembered by name. */
function addCustom(data: AppData, rawName: string): AppData {
  const name = rawName.trim()
  if (!name) return data
  const inPantry = data.pantry.some((item) => sameName(item.name, name))
  const known = data.customIngredients.some((custom) => sameName(custom, name))
  if (inPantry && known) return data
  return {
    ...data,
    pantry: inPantry ? data.pantry : [...data.pantry, { name, state: 'ok' }],
    customIngredients: known ? data.customIngredients : [...data.customIngredients, name],
  }
}

function applyPantry(data: AppData, result: ParseResult): AppData {
  let pantry = data.pantry.filter((item) => !result.removed.some((name) => sameName(name, item.name)))
  for (const { name, state } of result.items) pantry = upsert(pantry, name, state)
  let next: AppData = { ...data, pantry }
  for (const entry of result.unrecognized) {
    if (entry.asIngredient) next = addCustom(next, entry.text)
  }
  return next
}

export function reduce(data: AppData, action: Action): AppData {
  switch (action.type) {
    case 'pantry/apply':
      return applyPantry(data, action.result)
    case 'pantry/remove':
      return { ...data, pantry: data.pantry.filter((item) => !sameName(item.name, action.name)) }
    case 'pantry/setState':
      if (!data.pantry.some((item) => sameName(item.name, action.name))) return data
      return { ...data, pantry: upsert(data.pantry, action.name, action.state) }
    case 'pantry/addCustom':
      return addCustom(data, action.name)
    case 'shopping/add':
      return { ...data, shopping: addItems(data.shopping, action.items) }
    case 'shopping/toggle':
      return {
        ...data,
        shopping: data.shopping.map((item) =>
          item.id === action.id ? { ...item, done: !item.done } : item,
        ),
      }
    case 'shopping/remove':
      return { ...data, shopping: data.shopping.filter((item) => item.id !== action.id) }
    case 'shopping/addMissing':
      return { ...data, shopping: fromMissing(data.shopping, action.ingredients) }
    case 'shopping/complete': {
      if (!data.shopping.some((item) => item.done)) return data
      const { list, pantry } = completePurchase(data.shopping, data.pantry)
      return { ...data, shopping: list, pantry }
    }
    case 'recipe/save': {
      const exists = data.userRecipes.some((r) => r.id === action.recipe.id)
      return {
        ...data,
        userRecipes: exists
          ? data.userRecipes.map((r) => (r.id === action.recipe.id ? action.recipe : r))
          : [...data.userRecipes, action.recipe],
      }
    }
    case 'recipe/delete':
      return { ...data, userRecipes: data.userRecipes.filter((r) => r.id !== action.id) }
    case 'recipe/cooked':
      return { ...data, cooked: { ...data.cooked, [action.id]: action.date } }
    case 'data/replace':
      return action.data
    default: {
      const unreachable: never = action
      return unreachable
    }
  }
}

type LoadStorage = Pick<Storage, 'getItem' | 'setItem'>

/**
 * Initial state for the hook. Loading never throws; the unreadable copy is only
 * looked at here, never removed. Without storage the app starts empty.
 */
export function loadInitial(
  storage: LoadStorage | undefined,
  builtIn: Recipe[],
): { data: AppData; hasUnreadableCopy: boolean } {
  if (!storage) return { data: emptyData(), hasUnreadableCopy: false }
  const data = loadData(storage, builtIn)
  return { data, hasUnreadableCopy: hasUnreadableCopy(storage) }
}

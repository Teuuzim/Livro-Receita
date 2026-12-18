import type {
  AppData,
  Ingredient,
  PantryItem,
  Recipe,
  Section,
  ShoppingItem,
  StockState,
} from '../types'
import { fromMissing } from './shopping'
import { buildShoppingList, parseStoredList } from './shoppingList'

export const DATA_KEY = 'livro-receita:data'
/** Where an unreadable value is copied so it is never lost when the app saves new data. */
const UNREADABLE_KEY = 'livro-receita:data:unreadable'
const OLD_PANTRY_KEY = 'livro-receita:pantry'
const OLD_LIST_KEY = 'livro-receita:list'

const STATES: readonly StockState[] = ['ok', 'pronto', 'geladeira', 'congelado', 'pouco']
const SECTIONS: readonly Section[] = [
  'hortifruti',
  'acougue',
  'laticinios',
  'mercearia',
  'limpeza',
  'outros',
]

export function emptyData(): AppData {
  return { version: 2, pantry: [], shopping: [], userRecipes: [], customIngredients: [], cooked: {} }
}

// --- Shape validation (manual, no library). Each reader returns undefined when the
// --- value is not what we expect, and builds a fresh object so unknown fields are dropped.

type Reader<T> = (value: unknown) => T | undefined

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function readArray<T>(value: unknown, readItem: Reader<T>): T[] | undefined {
  if (!Array.isArray(value)) return undefined
  const result: T[] = []
  for (const entry of value) {
    const item = readItem(entry)
    if (item === undefined) return undefined
    result.push(item)
  }
  return result
}

const readString: Reader<string> = (value) => (typeof value === 'string' ? value : undefined)

const readPantryItem: Reader<PantryItem> = (value) => {
  if (!isRecord(value) || typeof value.name !== 'string') return undefined
  if (!STATES.includes(value.state as StockState)) return undefined
  return { name: value.name, state: value.state as StockState }
}

const readShoppingItem: Reader<ShoppingItem> = (value) => {
  if (!isRecord(value)) return undefined
  if (typeof value.id !== 'string' || typeof value.name !== 'string') return undefined
  if (!SECTIONS.includes(value.section as Section) || typeof value.done !== 'boolean') return undefined
  if (value.quantity !== undefined && !isNumber(value.quantity)) return undefined
  if (value.unit !== undefined && typeof value.unit !== 'string') return undefined
  const item: ShoppingItem = {
    id: value.id,
    name: value.name,
    section: value.section as Section,
    done: value.done,
  }
  if (value.quantity !== undefined) item.quantity = value.quantity as number
  if (value.unit !== undefined) item.unit = value.unit as string
  return item
}

const readIngredient: Reader<Ingredient> = (value) => {
  if (!isRecord(value) || typeof value.name !== 'string') return undefined
  // A form may save a missing or empty number/unit (JSON turns NaN into null): keep it as 0 and ''.
  const { quantity, unit } = value
  if (quantity !== undefined && quantity !== null && typeof quantity !== 'number') return undefined
  if (unit !== undefined && unit !== null && typeof unit !== 'string') return undefined
  return {
    name: value.name,
    quantity: typeof quantity === 'number' && Number.isFinite(quantity) ? quantity : 0,
    unit: unit ?? '',
  }
}

const readRecipe: Reader<Recipe> = (value) => {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    return undefined
  }
  if (!isNumber(value.minutes) || !isNumber(value.servings)) return undefined
  const ingredients = readArray(value.ingredients, readIngredient)
  const steps = readArray(value.steps, readString)
  if (!ingredients || !steps) return undefined
  return {
    id: value.id,
    title: value.title,
    minutes: value.minutes,
    servings: value.servings,
    ingredients,
    steps,
  }
}

function readCooked(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) return undefined
  const result: Record<string, string> = {}
  for (const [key, date] of Object.entries(value)) {
    if (typeof date !== 'string') return undefined
    if (key === '__proto__') continue
    result[key] = date
  }
  return result
}

/** A complete, version 2 AppData or undefined. Every field must be present and well formed. */
function readAppData(value: unknown): AppData | undefined {
  if (!isRecord(value) || value.version !== 2) return undefined
  const pantry = readArray(value.pantry, readPantryItem)
  const shopping = readArray(value.shopping, readShoppingItem)
  const userRecipes = readArray(value.userRecipes, readRecipe)
  const customIngredients = readArray(value.customIngredients, readString)
  const cooked = readCooked(value.cooked)
  if (!pantry || !shopping || !userRecipes || !customIngredients || !cooked) return undefined
  return { version: 2, pantry, shopping, userRecipes, customIngredients, cooked }
}

// --- Loading and saving

type ReadStorage = Pick<Storage, 'getItem'> & Partial<Pick<Storage, 'setItem'>>

function tryRead(storage: ReadStorage, key: string): string | null {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function tryWrite(storage: ReadStorage, key: string, value: string): void {
  try {
    storage.setItem?.(key, value)
  } catch {
    // Storage blocked or full: the app keeps working for this visit.
  }
}

/** The first version of the app kept names in one list and recipe ids in another. */
function migrateOld(storage: ReadStorage, builtIn: Recipe[]): AppData | undefined {
  const rawPantry = tryRead(storage, OLD_PANTRY_KEY)
  const rawList = tryRead(storage, OLD_LIST_KEY)
  if (rawPantry === null && rawList === null) return undefined

  const names = [...new Set(parseStoredList(rawPantry))]
  const ids = new Set(parseStoredList(rawList))
  const chosen = builtIn.filter((recipe) => ids.has(recipe.id))
  const data = emptyData()
  data.pantry = names.map((name) => ({ name, state: 'ok' as const }))
  data.shopping = fromMissing([], buildShoppingList(chosen, names))
  return data
}

/**
 * Never throws and never discards data. Old keys are only read, never deleted.
 * Migrated data is also written under the new key (when the storage can write).
 * An unreadable stored value is copied aside before the caller can overwrite it.
 */
export function loadData(storage: ReadStorage, builtIn: Recipe[]): AppData {
  const raw = tryRead(storage, DATA_KEY)

  if (raw === null) {
    const migrated = migrateOld(storage, builtIn)
    if (!migrated) return emptyData()
    tryWrite(storage, DATA_KEY, JSON.stringify(migrated))
    return migrated
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    const whole = readAppData(parsed)
    if (whole) return whole
    if (isRecord(parsed) && parsed.version === 2) {
      // Salvage: each top-level field stands on its own, a bad one falls back to its default.
      const data = emptyData()
      data.pantry = readArray(parsed.pantry, readPantryItem) ?? data.pantry
      data.shopping = readArray(parsed.shopping, readShoppingItem) ?? data.shopping
      data.userRecipes = readArray(parsed.userRecipes, readRecipe) ?? data.userRecipes
      data.customIngredients = readArray(parsed.customIngredients, readString) ?? data.customIngredients
      data.cooked = readCooked(parsed.cooked) ?? data.cooked
      keepUnreadableCopy(storage, raw)
      return data
    }
  } catch {
    // Falls through to the unreadable case below.
  }
  keepUnreadableCopy(storage, raw)
  return emptyData()
}

/** Write-once: the first original is the one worth keeping, a later failure must not replace it. */
function keepUnreadableCopy(storage: ReadStorage, raw: string): void {
  if (tryRead(storage, UNREADABLE_KEY) === null) tryWrite(storage, UNREADABLE_KEY, raw)
}

/** The raw value copied aside by a failed or partial load, or null. Never throws. */
export function readUnreadableCopy(storage: Pick<Storage, 'getItem'>): string | null {
  return tryRead(storage, UNREADABLE_KEY)
}

export function hasUnreadableCopy(storage: Pick<Storage, 'getItem'>): boolean {
  return readUnreadableCopy(storage) !== null
}

export function saveData(storage: Pick<Storage, 'setItem'>, data: AppData): void {
  try {
    storage.setItem(DATA_KEY, JSON.stringify(data))
  } catch {
    // Storage blocked or full: nothing else to do.
  }
}

// --- Backup

export function exportData(data: AppData): string {
  return JSON.stringify(data, null, 2)
}

export function importData(json: string): { ok: true; data: AppData } | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return { ok: false, error: 'Esse arquivo não parece ser um backup do caderno.' }
  }
  if (isRecord(parsed) && typeof parsed.version === 'number' && parsed.version !== 2) {
    return { ok: false, error: 'Esse backup é de uma versão que este app não conhece.' }
  }
  const data = readAppData(parsed)
  if (!data) return { ok: false, error: 'Esse arquivo não é um backup válido do caderno.' }
  return { ok: true, data }
}

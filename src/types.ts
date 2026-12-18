export interface Ingredient {
  name: string
  quantity: number
  unit: string
}

export interface Recipe {
  id: string
  title: string
  minutes: number
  servings: number
  ingredients: Ingredient[]
  steps: string[]
}

export type Section =
  | 'hortifruti'
  | 'acougue'
  | 'laticinios'
  | 'mercearia'
  | 'limpeza'
  | 'outros'

export type StockState = 'ok' | 'pronto' | 'geladeira' | 'congelado' | 'pouco'

export interface PantryItem {
  name: string
  state: StockState
}

export interface ShoppingItem {
  id: string
  name: string
  quantity?: number
  unit?: string
  section: Section
  done: boolean
}

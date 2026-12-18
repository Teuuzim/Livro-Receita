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

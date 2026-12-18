import { describe, expect, it } from 'vitest'
import type { Recipe } from '../types'
import { matchRecipes } from './match'

const recipe = (id: string, names: string[]): Recipe => ({
  id,
  title: id,
  minutes: 10,
  servings: 1,
  steps: [],
  ingredients: names.map((name) => ({ name, quantity: 1, unit: 'un' })),
})

const recipes = [recipe('omelete', ['ovo', 'sal']), recipe('bolo', ['ovo', 'farinha', 'leite']), recipe('suco', ['laranja'])]

describe('matchRecipes', () => {
  it('orders by the share of ingredients available', () => {
    const result = matchRecipes(recipes, ['ovo', 'sal'])
    expect(result.map((m) => [m.recipe.id, m.score])).toEqual([
      ['omelete', 100],
      ['bolo', 33],
    ])
  })

  it('lists what is missing', () => {
    expect(matchRecipes(recipes, ['ovo'])[0].missing.map((i) => i.name)).toEqual(['sal'])
  })

  it('returns every recipe when nothing is selected', () => {
    expect(matchRecipes(recipes, [])).toHaveLength(3)
  })
})

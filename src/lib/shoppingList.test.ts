import { describe, expect, it } from 'vitest'
import type { Recipe } from '../types'
import { buildShoppingList, parseStoredList } from './shoppingList'

const recipes: Recipe[] = [
  { id: 'a', title: 'A', minutes: 1, servings: 1, steps: [], ingredients: [{ name: 'ovo', quantity: 2, unit: 'un' }, { name: 'leite', quantity: 100, unit: 'ml' }] },
  { id: 'b', title: 'B', minutes: 1, servings: 1, steps: [], ingredients: [{ name: 'ovo', quantity: 3, unit: 'un' }, { name: 'leite', quantity: 1, unit: 'xícara' }] },
]

describe('buildShoppingList', () => {
  it('sums quantities of the same ingredient and unit', () => {
    expect(buildShoppingList(recipes, [])).toEqual([
      { name: 'leite', quantity: 100, unit: 'ml' },
      { name: 'leite', quantity: 1, unit: 'xícara' },
      { name: 'ovo', quantity: 5, unit: 'un' },
    ])
  })

  it('skips what is already at home', () => {
    expect(buildShoppingList(recipes, ['leite']).map((i) => i.name)).toEqual(['ovo'])
  })
})

describe('parseStoredList', () => {
  it('reads an array of strings', () => {
    expect(parseStoredList('["a","b"]')).toEqual(['a', 'b'])
  })

  it.each([null, 'not json', '{"a":1}', '[1,2]'])('falls back to empty for %s', (raw) => {
    expect(parseStoredList(raw)).toEqual([])
  })
})

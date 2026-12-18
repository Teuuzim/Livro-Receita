import { describe, expect, it } from 'vitest'
import type { PantryItem, Recipe } from '../types'
import { matchRecipes } from './match'

const recipe = (id: string, names: string[]): Recipe => ({
  id,
  title: id,
  minutes: 10,
  servings: 1,
  steps: [],
  ingredients: names.map((name) => ({ name, quantity: 1, unit: 'un' })),
})

const have = (...names: string[]): PantryItem[] => names.map((name) => ({ name, state: 'ok' }))

const recipes = [recipe('omelete', ['ovo', 'sal']), recipe('bolo', ['ovo', 'farinha', 'leite']), recipe('suco', ['laranja'])]

describe('matchRecipes', () => {
  it('orders by the share of ingredients available', () => {
    const result = matchRecipes(recipes, have('ovo', 'sal'))
    expect(result.map((m) => [m.recipe.id, m.score])).toEqual([
      ['omelete', 100],
      ['bolo', 33],
    ])
  })

  it('lists what is missing', () => {
    expect(matchRecipes(recipes, have('ovo'))[0].missing.map((i) => i.name)).toEqual(['sal'])
  })

  it('returns every recipe when nothing is selected', () => {
    expect(matchRecipes(recipes, [])).toHaveLength(3)
  })

  it('lets a group in the pantry satisfy a member of that group', () => {
    const [m] = matchRecipes([recipe('assado', ['frango'])], have('carne'))
    expect(m.score).toBe(100)
    expect(m.missing).toEqual([])
  })

  it('lets a specific item satisfy the same ingredient exactly', () => {
    expect(matchRecipes([recipe('assado', ['frango'])], have('frango'))[0].score).toBe(100)
  })

  it('does not let a group satisfy another group', () => {
    expect(matchRecipes([recipe('assado', ['frango']), recipe('salada', ['tomate'])], have('legume')).map((m) => m.recipe.id)).toEqual(['salada'])
  })

  it('counts "pouco" as available and reports it in low', () => {
    const [m] = matchRecipes(recipes.slice(0, 1), [
      { name: 'ovo', state: 'pouco' },
      { name: 'sal', state: 'ok' },
    ])
    expect(m.score).toBe(100)
    expect(m.missing).toEqual([])
    expect(m.low).toEqual(['ovo'])
  })

  it('reports low for a group that is running low', () => {
    const [m] = matchRecipes([recipe('assado', ['frango'])], [{ name: 'carne', state: 'pouco' }])
    expect(m.low).toEqual(['frango'])
  })

  it('has an empty low when everything is ok', () => {
    expect(matchRecipes(recipes, have('ovo', 'sal'))[0].low).toEqual([])
  })

  it('keeps a recipe with no ingredients out of a NaN score', () => {
    const [m] = matchRecipes([recipe('vazia', [])], have('ovo'))
    expect(Number.isNaN(m?.score)).toBe(false)
  })
})

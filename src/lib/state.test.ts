import { describe, expect, it } from 'vitest'
import type { AppData, Recipe } from '../types'
import type { ParseResult } from './parsePantry'
import { reduce, loadInitial } from './state'
import { DATA_KEY, emptyData } from './storage'

const recipe = (id: string, title = id): Recipe => ({
  id,
  title,
  minutes: 10,
  servings: 2,
  ingredients: [{ name: 'ovo', quantity: 2, unit: 'un' }],
  steps: ['Misture.'],
})

const parsed = (partial: Partial<ParseResult>): ParseResult => ({
  items: [],
  removed: [],
  unrecognized: [],
  ...partial,
})

const withPantry = (): AppData => ({
  ...emptyData(),
  pantry: [
    { name: 'ovo', state: 'ok' },
    { name: 'leite', state: 'geladeira' },
  ],
})

describe('reduce pantry', () => {
  it('apply adds new items and updates existing ones by name, last state wins', () => {
    const next = reduce(
      withPantry(),
      {
        type: 'pantry/apply',
        result: parsed({
          items: [
            { name: 'arroz', state: 'ok' },
            { name: 'Leite', state: 'pouco' },
            { name: 'leite', state: 'congelado' },
          ],
        }),
      },
    )
    expect(next.pantry).toEqual([
      { name: 'ovo', state: 'ok' },
      { name: 'leite', state: 'congelado' },
      { name: 'arroz', state: 'ok' },
    ])
  })

  it('apply removes the removed names and ignores a removal for an absent name', () => {
    const next = reduce(withPantry(), {
      type: 'pantry/apply',
      result: parsed({ removed: ['Ovo', 'feijao'] }),
    })
    expect(next.pantry).toEqual([{ name: 'leite', state: 'geladeira' }])
  })

  it('apply adds unrecognized entries marked as ingredient and ignores the others', () => {
    const next = reduce(emptyData(), {
      type: 'pantry/apply',
      result: parsed({
        unrecognized: [
          { text: 'molho da vovo', asIngredient: true },
          { text: 'ontem', asIngredient: false },
        ],
      }),
    })
    expect(next.pantry).toEqual([{ name: 'molho da vovo', state: 'ok' }])
  })

  it('apply with an empty result changes nothing', () => {
    const data = withPantry()
    expect(reduce(data, { type: 'pantry/apply', result: parsed({}) })).toEqual(data)
  })

  it('remove drops the item and leaves the state alone for a missing name', () => {
    const data = withPantry()
    expect(reduce(data, { type: 'pantry/remove', name: 'leite' }).pantry).toEqual([
      { name: 'ovo', state: 'ok' },
    ])
    expect(reduce(data, { type: 'pantry/remove', name: 'sal' })).toEqual(data)
  })

  it('setState changes one item and ignores an absent name', () => {
    const data = withPantry()
    expect(reduce(data, { type: 'pantry/setState', name: 'ovo', state: 'pouco' }).pantry[0]).toEqual({
      name: 'ovo',
      state: 'pouco',
    })
    expect(reduce(data, { type: 'pantry/setState', name: 'sal', state: 'pouco' })).toEqual(data)
  })

  it('addCustom stores the name in the pantry and in customIngredients, once', () => {
    let data = reduce(emptyData(), { type: 'pantry/addCustom', name: '  Molho caseiro ' })
    data = reduce(data, { type: 'pantry/addCustom', name: 'molho caseiro' })
    expect(data.pantry).toEqual([{ name: 'Molho caseiro', state: 'ok' }])
    expect(data.customIngredients).toEqual(['Molho caseiro'])
  })

  it('addCustom ignores a blank name', () => {
    expect(reduce(emptyData(), { type: 'pantry/addCustom', name: '   ' })).toEqual(emptyData())
  })
})

describe('reduce shopping', () => {
  it('add puts parsed items on the list and adds up the same item', () => {
    let data = reduce(emptyData(), {
      type: 'shopping/add',
      items: [{ name: 'arroz', section: 'mercearia', quantity: 1, unit: 'kg' }],
    })
    data = reduce(data, {
      type: 'shopping/add',
      items: [{ name: 'arroz', section: 'mercearia', quantity: 2, unit: 'kg' }],
    })
    expect(data.shopping).toHaveLength(1)
    expect(data.shopping[0]).toMatchObject({ name: 'arroz', quantity: 3, unit: 'kg', done: false })
  })

  it('addMissing adds recipe ingredients', () => {
    const data = reduce(emptyData(), {
      type: 'shopping/addMissing',
      ingredients: [{ name: 'ovo', quantity: 6, unit: 'un' }],
    })
    expect(data.shopping[0]).toMatchObject({ name: 'ovo', quantity: 6, unit: 'un', done: false })
  })

  it('toggle flips done for one item, remove drops it, unknown ids change nothing', () => {
    let data = reduce(emptyData(), {
      type: 'shopping/add',
      items: [
        { name: 'arroz', section: 'mercearia' },
        { name: 'sal', section: 'mercearia' },
      ],
    })
    const [first, second] = data.shopping
    const toggled = reduce(data, { type: 'shopping/toggle', id: first.id })
    expect(toggled.shopping.map((i) => i.done)).toEqual([true, false])
    expect(reduce(toggled, { type: 'shopping/toggle', id: first.id }).shopping[0].done).toBe(false)
    expect(reduce(data, { type: 'shopping/toggle', id: 'nope' })).toEqual(data)
    data = reduce(data, { type: 'shopping/remove', id: second.id })
    expect(data.shopping.map((i) => i.name)).toEqual(['arroz'])
    expect(reduce(data, { type: 'shopping/remove', id: 'nope' })).toEqual(data)
  })

  it('complete moves checked items to the pantry as pronto and keeps the rest', () => {
    let data = reduce(withPantry(), {
      type: 'shopping/add',
      items: [
        { name: 'ovo', section: 'laticinios' },
        { name: 'sal', section: 'mercearia' },
      ],
    })
    data = reduce(data, { type: 'shopping/toggle', id: data.shopping[0].id })
    const next = reduce(data, { type: 'shopping/complete' })
    expect(next.shopping.map((i) => i.name)).toEqual(['sal'])
    expect(next.pantry.find((p) => p.name === 'ovo')?.state).toBe('pronto')
  })

  it('complete with nothing checked changes nothing', () => {
    const data = reduce(withPantry(), {
      type: 'shopping/add',
      items: [{ name: 'sal', section: 'mercearia' }],
    })
    expect(reduce(data, { type: 'shopping/complete' })).toEqual(data)
  })
})

describe('reduce recipes and data', () => {
  it('save adds a recipe and replaces one with the same id', () => {
    let data = reduce(emptyData(), { type: 'recipe/save', recipe: recipe('a', 'Antes') })
    data = reduce(data, { type: 'recipe/save', recipe: recipe('b') })
    data = reduce(data, { type: 'recipe/save', recipe: recipe('a', 'Depois') })
    expect(data.userRecipes.map((r) => [r.id, r.title])).toEqual([
      ['a', 'Depois'],
      ['b', 'b'],
    ])
  })

  it('delete removes by id and ignores a missing id', () => {
    const data = reduce(emptyData(), { type: 'recipe/save', recipe: recipe('a') })
    expect(reduce(data, { type: 'recipe/delete', id: 'a' }).userRecipes).toEqual([])
    expect(reduce(data, { type: 'recipe/delete', id: 'z' })).toEqual(data)
  })

  it('cooked records the date, the latest one wins', () => {
    let data = reduce(emptyData(), { type: 'recipe/cooked', id: 'a', date: '2026-12-01' })
    data = reduce(data, { type: 'recipe/cooked', id: 'a', date: '2026-12-10' })
    expect(data.cooked).toEqual({ a: '2026-12-10' })
  })

  it('replace swaps everything', () => {
    const replacement: AppData = { ...withPantry(), userRecipes: [recipe('x')], cooked: { x: '2026-01-01' } }
    expect(reduce(withPantry(), { type: 'data/replace', data: replacement })).toEqual(replacement)
  })

  it('does not mutate the previous state', () => {
    const data = withPantry()
    const snapshot = structuredClone(data)
    reduce(data, { type: 'pantry/setState', name: 'ovo', state: 'pouco' })
    reduce(data, { type: 'pantry/remove', name: 'ovo' })
    expect(data).toEqual(snapshot)
  })
})

describe('loadInitial', () => {
  const memory = (initial: Record<string, string> = {}) => {
    const store = { ...initial }
    return {
      store,
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v
      },
    }
  }

  it('returns empty data without storage', () => {
    expect(loadInitial(undefined, [])).toEqual({ data: emptyData(), hasUnreadableCopy: false })
  })

  it('loads saved data and reports no unreadable copy', () => {
    const saved = withPantry()
    const storage = memory({ [DATA_KEY]: JSON.stringify(saved) })
    expect(loadInitial(storage, [])).toEqual({ data: saved, hasUnreadableCopy: false })
  })

  it('reports an unreadable copy and leaves it in place', () => {
    const storage = memory({ [DATA_KEY]: '{broken' })
    const result = loadInitial(storage, [])
    expect(result.hasUnreadableCopy).toBe(true)
    expect(result.data).toEqual(emptyData())
    expect(storage.store['livro-receita:data:unreadable']).toBe('{broken')
  })

  it('does not throw when storage throws', () => {
    const storage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadInitial(storage, []).data).toEqual(emptyData())
  })
})

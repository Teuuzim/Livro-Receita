import { describe, expect, it } from 'vitest'
import type { AppData, Recipe } from '../types'
import {
  emptyData,
  exportData,
  hasUnreadableCopy,
  importData,
  loadData,
  readUnreadableCopy,
  saveData,
} from './storage'

const builtIn: Recipe[] = [
  {
    id: 'omelete',
    title: 'Omelete de queijo',
    minutes: 10,
    servings: 1,
    ingredients: [
      { name: 'ovo', quantity: 3, unit: 'un' },
      { name: 'queijo', quantity: 50, unit: 'g' },
      { name: 'sal', quantity: 1, unit: 'pitada' },
    ],
    steps: ['Bata os ovos.'],
  },
]

/** In-memory stand-in for localStorage (the Storage subset the module uses). */
function fakeStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial))
  return {
    store,
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

const throwing = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('quota')
  },
}

const sample: AppData = {
  version: 2,
  pantry: [
    { name: 'ovo', state: 'ok' },
    { name: 'leite', state: 'pouco' },
  ],
  shopping: [{ id: 'a1', name: 'arroz', quantity: 2, unit: 'kg', section: 'mercearia', done: false }],
  userRecipes: [builtIn[0]],
  customIngredients: ['jaca'],
  cooked: { omelete: '2026-12-10' },
}

describe('loadData', () => {
  it('gives empty data when nothing is stored', () => {
    expect(loadData(fakeStorage(), builtIn)).toEqual(emptyData())
  })

  it('gives empty data, without throwing, when the storage throws', () => {
    expect(loadData(throwing, builtIn)).toEqual(emptyData())
  })

  it('gives empty data for invalid JSON and keeps the raw value', () => {
    const storage = fakeStorage({ 'livro-receita:data': '{oops' })
    expect(loadData(storage, builtIn)).toEqual(emptyData())
    expect(storage.store.get('livro-receita:data')).toBe('{oops')
    expect(storage.store.get('livro-receita:data:unreadable')).toBe('{oops')
  })

  it('gives empty data for null, a wrong shape and an unknown future version', () => {
    for (const raw of ['null', '[]', '{"version":99}', JSON.stringify({ ...sample, version: 3 })]) {
      const storage = fakeStorage({ 'livro-receita:data': raw })
      expect(loadData(storage, builtIn)).toEqual(emptyData())
      expect(storage.store.get('livro-receita:data')).toBe(raw)
      expect(storage.store.get('livro-receita:data:unreadable')).toBe(raw)
    }
  })

  it('survives a storage that reads but cannot write when the data is unreadable', () => {
    const storage = { getItem: () => 'garbage', setItem: throwing.setItem }
    expect(loadData(storage, builtIn)).toEqual(emptyData())
  })

  it('loads valid saved data', () => {
    const storage = fakeStorage()
    saveData(storage, sample)
    expect(loadData(storage, builtIn)).toEqual(sample)
  })

  it('migrates the old keys and keeps the old selections', () => {
    const storage = fakeStorage({
      'livro-receita:pantry': '["ovo","sal"]',
      'livro-receita:list': '["omelete"]',
    })
    const data = loadData(storage, builtIn)
    expect(data.pantry).toEqual([
      { name: 'ovo', state: 'ok' },
      { name: 'sal', state: 'ok' },
    ])
    expect(data.shopping).toHaveLength(1)
    expect(data.shopping[0]).toMatchObject({ name: 'queijo', quantity: 50, unit: 'g', done: false })
    expect(data.version).toBe(2)
  })

  it('writes migrated data under the new key and leaves the old keys alone', () => {
    const storage = fakeStorage({
      'livro-receita:pantry': '["ovo"]',
      'livro-receita:list': '["omelete"]',
    })
    const data = loadData(storage, builtIn)
    expect(JSON.parse(storage.store.get('livro-receita:data') ?? 'null')).toEqual(data)
    expect(storage.store.get('livro-receita:pantry')).toBe('["ovo"]')
    expect(storage.store.get('livro-receita:list')).toBe('["omelete"]')
  })

  it('ignores corrupt old keys and unknown recipe ids', () => {
    const storage = fakeStorage({
      'livro-receita:pantry': '{bad',
      'livro-receita:list': '["nao-existe"]',
    })
    expect(loadData(storage, builtIn)).toEqual(emptyData())
  })

  it('prefers the new key over the old ones', () => {
    const storage = fakeStorage({ 'livro-receita:pantry': '["ovo"]' })
    saveData(storage, sample)
    expect(loadData(storage, builtIn)).toEqual(sample)
  })
})

describe('recovery and salvage', () => {
  const badRecipe = { id: 'x', title: 5 }

  it('keeps the first unreadable copy when a second failure happens', () => {
    const storage = fakeStorage({ 'livro-receita:data': '{first' })
    loadData(storage, builtIn)
    storage.store.set('livro-receita:data', '{second')
    loadData(storage, builtIn)
    expect(readUnreadableCopy(storage)).toBe('{first')
    expect(hasUnreadableCopy(storage)).toBe(true)
  })

  it('reports no copy on empty storage and never throws on a broken storage', () => {
    expect(hasUnreadableCopy(fakeStorage())).toBe(false)
    expect(readUnreadableCopy(fakeStorage())).toBeNull()
    expect(hasUnreadableCopy(throwing)).toBe(false)
    expect(readUnreadableCopy(throwing)).toBeNull()
  })

  it('keeps pantry and shopping when a user recipe is bad, and copies the raw value', () => {
    const raw = JSON.stringify({ ...sample, userRecipes: [badRecipe] })
    const storage = fakeStorage({ 'livro-receita:data': raw })
    expect(loadData(storage, builtIn)).toEqual({ ...sample, userRecipes: [] })
    expect(readUnreadableCopy(storage)).toBe(raw)
  })

  it('keeps pantry when one shopping item is bad', () => {
    const raw = JSON.stringify({ ...sample, shopping: [sample.shopping[0], { id: 1 }] })
    const storage = fakeStorage({ 'livro-receita:data': raw })
    expect(loadData(storage, builtIn)).toEqual({ ...sample, shopping: [] })
    expect(readUnreadableCopy(storage)).toBe(raw)
  })

  it('salvages the other fields when one field is missing', () => {
    const rest = { ...sample, cooked: undefined }
    const storage = fakeStorage({ 'livro-receita:data': JSON.stringify(rest) })
    expect(loadData(storage, builtIn)).toEqual({ ...sample, cooked: {} })
    expect(hasUnreadableCopy(storage)).toBe(true)
  })

  it('does not write a copy when the data is fully valid', () => {
    const storage = fakeStorage()
    saveData(storage, sample)
    loadData(storage, builtIn)
    expect(hasUnreadableCopy(storage)).toBe(false)
  })

  it('round-trips an ingredient with quantity 0 and empty unit', () => {
    const recipe: Recipe = { ...builtIn[0], ingredients: [{ name: 'sal', quantity: 0, unit: '' }] }
    const data = { ...sample, userRecipes: [recipe] }
    expect(importData(exportData(data))).toEqual({ ok: true, data })
    const storage = fakeStorage()
    saveData(storage, data)
    expect(loadData(storage, builtIn)).toEqual(data)
    expect(hasUnreadableCopy(storage)).toBe(false)
  })

  it('loads an ingredient with null quantity and no unit as 0 and empty', () => {
    const raw = JSON.stringify({
      ...sample,
      userRecipes: [{ ...builtIn[0], ingredients: [{ name: 'sal', quantity: null }] }],
    })
    const expected = { name: 'sal', quantity: 0, unit: '' }
    const loaded = loadData(fakeStorage({ 'livro-receita:data': raw }), builtIn)
    expect(loaded.userRecipes[0].ingredients).toEqual([expected])
    const imported = importData(raw)
    expect(imported.ok && imported.data.userRecipes[0].ingredients).toEqual([expected])
  })

  it('still rejects an ingredient with a wrong type', () => {
    const raw = JSON.stringify({
      ...sample,
      userRecipes: [{ ...builtIn[0], ingredients: [{ name: 'sal', quantity: '2', unit: 'g' }] }],
    })
    expect(importData(raw).ok).toBe(false)
  })
})

describe('saveData', () => {
  it('swallows storage errors', () => {
    expect(() => saveData(throwing, sample)).not.toThrow()
  })
})

describe('export and import', () => {
  it('round-trips the data', () => {
    expect(importData(exportData(sample))).toEqual({ ok: true, data: sample })
  })

  it('rejects text that is not JSON', () => {
    const result = importData('not json')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/arquivo/i)
  })

  it('rejects another shape, an unknown version and bad fields', () => {
    const bad = [
      '{"foo":1}',
      'null',
      '[]',
      JSON.stringify({ ...sample, version: 99 }),
      JSON.stringify({ ...sample, pantry: 'x' }),
      JSON.stringify({ ...sample, pantry: [{ name: 'ovo', state: 'roxo' }] }),
      JSON.stringify({ ...sample, shopping: [{ id: 'a', name: 'x', section: 'nope', done: false }] }),
      JSON.stringify({ ...sample, cooked: { omelete: 5 } }),
      JSON.stringify({ version: 2 }),
    ]
    for (const json of bad) {
      const result = importData(json)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.length).toBeGreaterThan(10)
    }
  })

  it('drops unknown extra fields', () => {
    const noisy = {
      ...sample,
      extra: 'x',
      pantry: [{ name: 'ovo', state: 'ok', secret: 1 }],
    }
    const result = importData(JSON.stringify(noisy))
    expect(result).toEqual({
      ok: true,
      data: { ...sample, pantry: [{ name: 'ovo', state: 'ok' }] },
    })
    if (result.ok) expect('extra' in result.data).toBe(false)
  })

  it('does not let a __proto__ key pollute anything', () => {
    const json = JSON.stringify(sample).replace('"cooked":{', '"cooked":{"__proto__":"x",')
    const result = importData(json)
    expect(result.ok).toBe(true)
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    if (result.ok) expect(Object.keys(result.data.cooked)).toEqual(['omelete'])
  })
})

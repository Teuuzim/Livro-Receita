import { describe, expect, it } from 'vitest'
import type { AppData, Recipe } from '../types'
import { emptyData, exportData, importData, loadData, saveData } from './storage'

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

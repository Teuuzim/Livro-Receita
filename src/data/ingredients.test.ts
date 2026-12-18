import { describe, expect, it } from 'vitest'
import { normalize } from '../lib/normalize'
import {
  GROUPS,
  INGREDIENTS,
  canonicalName,
  findIngredient,
  groupOf,
} from './ingredients'
import recipes from './recipes.json'

describe('findIngredient', () => {
  it('matches plurals, capitals and missing accents', () => {
    expect(findIngredient('Ovos')?.name).toBe('ovo')
    expect(findIngredient('limao')?.name).toBe('limão')
    expect(findIngredient('limões')?.name).toBe('limão')
    expect(findIngredient('FEIJAO preto')?.name).toBe('feijão preto')
    expect(findIngredient('feijões')?.name).toBe('feijão')
    expect(findIngredient('pães')?.name).toBe('pão')
    expect(findIngredient('tomates')?.name).toBe('tomate')
  })

  it('finds group entries', () => {
    expect(findIngredient('carnes')?.name).toBe('carne')
    expect(findIngredient('legumes')?.name).toBe('legume')
    expect(findIngredient('frutas')?.name).toBe('fruta')
    expect(findIngredient('laticínios')?.name).toBe('laticinio')
  })

  it('returns undefined for unknown or empty text', () => {
    expect(findIngredient('xyz')).toBeUndefined()
    expect(findIngredient('')).toBeUndefined()
    expect(findIngredient('   ')).toBeUndefined()
  })
})

describe('canonicalName', () => {
  it('returns the canonical written name', () => {
    expect(canonicalName('OVOS')).toBe('ovo')
    expect(canonicalName('xyz')).toBeUndefined()
  })
})

describe('groupOf', () => {
  it('returns the group of an ingredient', () => {
    expect(groupOf('frango')).toBe('carne')
    expect(groupOf('bacon')).toBe('carne')
    expect(groupOf('cenoura')).toBe('legume')
    expect(groupOf('banana')).toBe('fruta')
    expect(groupOf('queijo')).toBe('laticinio')
    expect(groupOf('arroz')).toBeUndefined()
    expect(groupOf('xyz')).toBeUndefined()
  })
})

describe('dictionary integrity', () => {
  it('has no two entries claiming the same normalized text', () => {
    const seen = new Map<string, string>()
    for (const entry of [...INGREDIENTS, ...GROUPS]) {
      for (const text of [entry.name, ...entry.aliases]) {
        const key = normalize(text)
        expect(seen.has(key), `"${text}" also claimed by ${seen.get(key)}`).toBe(false)
        seen.set(key, entry.name)
      }
    }
  })

  it('is sorted by section then name', () => {
    const keys = INGREDIENTS.map((e) => `${e.section}|${e.name}`)
    const sorted = [...keys].sort((a, b) => a.localeCompare(b, 'pt-BR'))
    expect(keys).toEqual(sorted)
  })

  it('knows every ingredient of the built-in recipes by its written name', () => {
    for (const recipe of recipes) {
      for (const ingredient of recipe.ingredients) {
        expect(canonicalName(ingredient.name), ingredient.name).toBe(ingredient.name)
      }
    }
  })
})

describe('over-broad words', () => {
  it('stay as free text instead of becoming a specific product', () => {
    for (const word of ['farinha', 'suco', 'polpa de fruta', 'massa', 'filé']) {
      expect(findIngredient(word), word).toBeUndefined()
    }
  })
})

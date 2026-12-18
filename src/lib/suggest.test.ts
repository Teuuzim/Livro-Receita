import { describe, expect, it } from 'vitest'
import type { Recipe } from '../types'
import type { Match } from './match'
import { pickSurprise } from './suggest'

const match = (id: string, score: number): Match => ({
  recipe: { id, title: id, minutes: 10, servings: 1, steps: [], ingredients: [] } as Recipe,
  score,
  missing: [],
  low: [],
})

const now = new Date('2026-12-18T12:00:00')
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString()

describe('pickSurprise', () => {
  it('returns undefined for an empty list', () => {
    expect(pickSurprise([], {}, now)).toBeUndefined()
  })

  it('returns the best match when random is 0', () => {
    const list = [match('a', 100), match('b', 80), match('c', 60)]
    expect(pickSurprise(list, {}, now, () => 0)?.recipe.id).toBe('a')
  })

  it('sorts by score before picking, whatever the input order', () => {
    const list = [match('c', 60), match('a', 100), match('b', 80)]
    expect(pickSurprise(list, {}, now, () => 0)?.recipe.id).toBe('a')
  })

  it('only picks among the top 5', () => {
    const list = [100, 90, 80, 70, 60, 50, 40].map((s) => match(`r${s}`, s))
    expect(pickSurprise(list, {}, now, () => 0.999)?.recipe.id).toBe('r60')
  })

  it('never returns a recipe cooked 3 days ago', () => {
    const list = [match('a', 100), match('b', 50)]
    expect(pickSurprise(list, { a: daysAgo(3) }, now, () => 0)?.recipe.id).toBe('b')
  })

  it('can return a recipe cooked 8 days ago', () => {
    const list = [match('a', 100), match('b', 50)]
    expect(pickSurprise(list, { a: daysAgo(8) }, now, () => 0)?.recipe.id).toBe('a')
  })

  it('returns undefined when every recipe was cooked recently', () => {
    expect(pickSurprise([match('a', 100)], { a: daysAgo(1) }, now)).toBeUndefined()
  })
})

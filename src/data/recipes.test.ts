import { describe, expect, it } from 'vitest'
import recipes from './recipes.json'

describe('recipes data', () => {
  it('has unique ids', () => {
    expect(new Set(recipes.map((r) => r.id)).size).toBe(recipes.length)
  })

  it('has ingredients with positive quantities and steps in every recipe', () => {
    for (const r of recipes) {
      expect(r.ingredients.length, r.id).toBeGreaterThan(0)
      expect(r.ingredients.every((i) => i.quantity > 0 && i.unit), r.id).toBe(true)
      expect(r.steps.length, r.id).toBeGreaterThan(0)
    }
  })
})

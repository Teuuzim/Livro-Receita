import { describe, expect, it } from 'vitest'
import { normalize } from './normalize'

describe('normalize', () => {
  it('lowercases, removes accents and collapses spaces', () => {
    expect(normalize('  FEIJÃO   Preto ')).toBe('feijao preto')
  })

  it('keeps an empty string empty', () => {
    expect(normalize('')).toBe('')
    expect(normalize('   ')).toBe('')
  })
})

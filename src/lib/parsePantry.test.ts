import { describe, expect, it } from 'vitest'
import { parsePantry } from './parsePantry'

describe('parsePantry', () => {
  it("reads the mother's real sentence", () => {
    const result = parsePantry(
      'tenho arroz pronto, tem bacon na geladeira, as carnes estão congeladas, tem alguns ovos. Mas queria comer algo diferente sei la.',
    )
    expect(result.items).toEqual([
      { name: 'arroz', state: 'pronto' },
      { name: 'bacon', state: 'geladeira' },
      { name: 'carne', state: 'congelado' },
      { name: 'ovo', state: 'pouco' },
    ])
    expect(result.removed).toEqual([])
    expect(result.unrecognized).toHaveLength(1)
    expect(result.unrecognized[0].asIngredient).toBe(false)
    expect(result.unrecognized[0].text).toContain('diferente')
  })

  it('moves "acabou" items to removed', () => {
    const result = parsePantry('acabou o leite')
    expect(result.removed).toEqual(['leite'])
    expect(result.items).toEqual([])
  })

  it('splits on commas and the word "e"', () => {
    expect(parsePantry('cebola, alho e tomate').items).toEqual([
      { name: 'cebola', state: 'ok' },
      { name: 'alho', state: 'ok' },
      { name: 'tomate', state: 'ok' },
    ])
  })

  it('keeps one item per ingredient and the last state wins', () => {
    expect(parsePantry('tem bacon na geladeira. bacon pouco').items).toEqual([
      { name: 'bacon', state: 'pouco' },
    ])
  })

  it('lets a later removal beat an earlier item and vice versa', () => {
    const gone = parsePantry('tenho leite, acabou o leite')
    expect(gone.items).toEqual([])
    expect(gone.removed).toEqual(['leite'])
    const back = parsePantry('acabou o leite. comprei leite')
    expect(back.items).toEqual([{ name: 'leite', state: 'ok' }])
    expect(back.removed).toEqual([])
  })

  it('keeps an unknown short word as a possible ingredient', () => {
    expect(parsePantry('tenho jabuticaba').unrecognized).toEqual([
      { text: 'jabuticaba', asIngredient: true },
    ])
  })

  it('returns nothing for empty or blank text', () => {
    const empty = { items: [], removed: [], unrecognized: [] }
    expect(parsePantry('')).toEqual(empty)
    expect(parsePantry('   ')).toEqual(empty)
    expect(parsePantry('\n\n')).toEqual(empty)
  })

  it('ignores capitals, accents and plurals', () => {
    expect(parsePantry('OVOS, Feijão').items).toEqual([
      { name: 'ovo', state: 'ok' },
      { name: 'feijão', state: 'ok' },
    ])
    expect(parsePantry('FEIJAO, limao').items.map((i) => i.name)).toEqual(['feijão', 'limão'])
  })

  it('treats "não tem" and "sem" as removals', () => {
    expect(parsePantry('não tem ovo').removed).toEqual(['ovo'])
    expect(parsePantry('sem leite').removed).toEqual(['leite'])
  })

  it('reads the freezer state and a multi-word ingredient after "a little of"', () => {
    expect(parsePantry('frango no freezer').items).toEqual([{ name: 'frango', state: 'congelado' }])
    expect(parsePantry('uma pouca de farinha de trigo').items).toEqual([
      { name: 'farinha de trigo', state: 'pouco' },
    ])
  })

  it('prefers the longest dictionary match', () => {
    expect(parsePantry('tenho leite condensado').items).toEqual([
      { name: 'leite condensado', state: 'ok' },
    ])
  })

  it('handles newlines and extra spaces', () => {
    expect(parsePantry('  arroz   pronto \n\n bacon na geladeira  ').items).toEqual([
      { name: 'arroz', state: 'pronto' },
      { name: 'bacon', state: 'geladeira' },
    ])
  })

  it('keeps long unknown clauses as free text, not ingredients', () => {
    const [entry] = parsePantry('queria fazer algo gostoso para o jantar').unrecognized
    expect(entry.asIngredient).toBe(false)
  })

  it('leaves words outside the dictionary as free text', () => {
    expect(parsePantry('tem farinha').unrecognized).toEqual([
      { text: 'farinha', asIngredient: true },
    ])
  })

  describe('negation across " e "', () => {
    const names = (r: ReturnType<typeof parsePantry>) => r.items.map((i) => i.name)

    it('carries a removal to the next part without its own verb', () => {
      for (const text of ['acabou o leite e o ovo', 'acabaram o leite e os ovos']) {
        const r = parsePantry(text)
        expect(r.removed).toEqual(['leite', 'ovo'])
        expect(r.items).toEqual([])
      }
    })

    it('does not carry it to a part with its own verb', () => {
      const r = parsePantry('acabou o leite e tem ovo')
      expect(r.removed).toEqual(['leite'])
      expect(r.items).toEqual([{ name: 'ovo', state: 'ok' }])
    })

    it('does not carry it across a comma', () => {
      const r = parsePantry('acabou o leite, o ovo')
      expect(r.removed).toEqual(['leite'])
      expect(names(r)).toEqual(['ovo'])
    })

    it('carries "sem" and keeps plain lists as items', () => {
      expect(parsePantry('sem cebola e alho').removed).toEqual(['cebola', 'alho'])
      expect(names(parsePantry('tem bacon e ovo'))).toEqual(['bacon', 'ovo'])
    })
  })

  it('does not split a decimal comma', () => {
    expect(parsePantry('tenho 1,5 kg de arroz').items).toEqual([{ name: 'arroz', state: 'ok' }])
  })
})

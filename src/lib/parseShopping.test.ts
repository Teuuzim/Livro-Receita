import { describe, expect, it } from 'vitest'
import { parseShopping } from './parseShopping'

describe('parseShopping', () => {
  it('reads a comma separated list with a quantity', () => {
    expect(parseShopping('leite, pão, 2 kg de frango')).toEqual([
      { name: 'leite', section: 'laticinios' },
      { name: 'pão', section: 'mercearia' },
      { name: 'frango', quantity: 2, unit: 'kg', section: 'acougue' },
    ])
  })

  it('reads a decimal comma', () => {
    expect(parseShopping('2,5 kg de frango')).toEqual([
      { name: 'frango', quantity: 2.5, unit: 'kg', section: 'acougue' },
    ])
  })

  it('reads a decimal point and a unit glued to the number', () => {
    expect(parseShopping('1.5 kg de arroz, 500g de frango')).toEqual([
      { name: 'arroz', quantity: 1.5, unit: 'kg', section: 'mercearia' },
      { name: 'frango', quantity: 500, unit: 'g', section: 'acougue' },
    ])
  })

  it('reads a plural without a unit', () => {
    expect(parseShopping('3 limões')).toEqual([
      { name: 'limão', quantity: 3, section: 'hortifruti' },
    ])
  })

  it('reads half a dozen and a dozen', () => {
    expect(parseShopping('meia dúzia de ovos')).toEqual([
      { name: 'ovo', quantity: 6, unit: 'un', section: 'laticinios' },
    ])
    expect(parseShopping('uma dúzia de ovos')).toEqual([
      { name: 'ovo', quantity: 12, unit: 'un', section: 'laticinios' },
    ])
    expect(parseShopping('dúzia de ovos')).toEqual([
      { name: 'ovo', quantity: 12, unit: 'un', section: 'laticinios' },
    ])
    expect(parseShopping('2 dúzias de ovos')).toEqual([
      { name: 'ovo', quantity: 24, unit: 'un', section: 'laticinios' },
    ])
  })

  it('reads number words and unit words', () => {
    expect(parseShopping('um pacote de arroz')).toEqual([
      { name: 'arroz', quantity: 1, unit: 'pacote', section: 'mercearia' },
    ])
    expect(parseShopping('duas latas de leite, três caixas de leite')).toEqual([
      { name: 'leite', quantity: 2, unit: 'lata', section: 'laticinios' },
      { name: 'leite', quantity: 3, unit: 'caixa', section: 'laticinios' },
    ])
    expect(parseShopping('meia caixa de leite')).toEqual([
      { name: 'leite', quantity: 0.5, unit: 'caixa', section: 'laticinios' },
    ])
  })

  it('puts cleaning products in limpeza', () => {
    expect(parseShopping('detergente')).toEqual([{ name: 'detergente', section: 'limpeza' }])
  })

  it('keeps unknown text as typed in outros', () => {
    expect(parseShopping('ração do gato')).toEqual([{ name: 'ração do gato', section: 'outros' }])
    expect(parseShopping('2 kg de farinha')).toEqual([
      { name: 'farinha', quantity: 2, unit: 'kg', section: 'outros' },
    ])
  })

  it('never drops a clause it cannot split into quantity and name', () => {
    expect(parseShopping('2 kg')).toEqual([{ name: '2 kg', section: 'outros' }])
  })

  it('returns nothing for empty or blank text', () => {
    expect(parseShopping('')).toEqual([])
    expect(parseShopping('  \n , ; ')).toEqual([])
  })

  it('splits on newlines and "e"', () => {
    expect(parseShopping('leite\n  arroz e 2 ovos\r\nsabonete.')).toEqual([
      { name: 'leite', section: 'laticinios' },
      { name: 'arroz', section: 'mercearia' },
      { name: 'ovo', quantity: 2, section: 'laticinios' },
      { name: 'sabonete', section: 'outros' },
    ])
  })

  it('ignores capitals, missing accents and trailing punctuation', () => {
    expect(parseShopping('FEIJAO!, 2 KG DE Frango')).toEqual([
      { name: 'feijão', section: 'mercearia' },
      { name: 'frango', quantity: 2, unit: 'kg', section: 'acougue' },
    ])
  })

  it('reads long unit names', () => {
    expect(parseShopping('1 litro de leite')).toEqual([
      { name: 'leite', quantity: 1, unit: 'l', section: 'laticinios' },
    ])
    expect(parseShopping('2 kg de frango e 1 litro de leite')).toEqual([
      { name: 'frango', quantity: 2, unit: 'kg', section: 'acougue' },
      { name: 'leite', quantity: 1, unit: 'l', section: 'laticinios' },
    ])
    expect(parseShopping('500 gramas de carne moída')).toEqual([
      { name: 'carne moída', quantity: 500, unit: 'g', section: 'acougue' },
    ])
  })

  it('reads a thousands separator but keeps decimals', () => {
    expect(parseShopping('1.000 g de farinha')).toEqual([
      { name: 'farinha', quantity: 1000, unit: 'g', section: 'outros' },
    ])
    expect(parseShopping('1.5 kg de frango')[0].quantity).toBe(1.5)
    expect(parseShopping('2,5 kg de frango')[0].quantity).toBe(2.5)
  })
})

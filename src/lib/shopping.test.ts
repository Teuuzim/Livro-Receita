import { describe, expect, it } from 'vitest'
import type { PantryItem, ShoppingItem } from '../types'
import {
  addItems,
  completePurchase,
  fromMissing,
  groupBySection,
  shareText,
  whatsappUrl,
} from './shopping'

function item(over: Partial<ShoppingItem> & { name: string }): ShoppingItem {
  return { id: over.name, section: 'outros', done: false, ...over }
}

describe('addItems', () => {
  it('keeps one item when leite is added twice', () => {
    const once = addItems([], [{ name: 'leite', section: 'laticinios' }])
    const twice = addItems(once, [{ name: 'leite', section: 'laticinios' }])
    expect(twice).toHaveLength(1)
    expect(twice[0]).toMatchObject({ name: 'leite', section: 'laticinios', done: false })
    expect(twice[0].id).toBeTruthy()
  })

  it('adds quantities when the unit is the same', () => {
    const list = addItems(
      [item({ name: 'frango', quantity: 2, unit: 'kg', section: 'acougue' })],
      [{ name: 'frango', quantity: 1, unit: 'kg', section: 'acougue' }],
    )
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ quantity: 3, unit: 'kg' })
  })

  it('keeps separate lines when the unit differs', () => {
    const list = addItems(
      [item({ name: 'frango', quantity: 1, unit: 'kg', section: 'acougue' })],
      [{ name: 'frango', quantity: 500, unit: 'g', section: 'acougue' }],
    )
    expect(list).toHaveLength(2)
  })

  it('ignores case and accents in names', () => {
    const list = addItems(
      [item({ name: 'limão', quantity: 2, section: 'hortifruti' })],
      [{ name: 'LIMAO', quantity: 1, section: 'hortifruti' }],
    )
    expect(list).toHaveLength(1)
    expect(list[0].quantity).toBe(3)
  })

  it('merges items without quantity by name', () => {
    const list = addItems([item({ name: 'pão' })], [{ name: 'pão', section: 'outros' }])
    expect(list).toHaveLength(1)
    expect(list[0].quantity).toBeUndefined()
  })

  it('does not merge into an item already checked off', () => {
    const list = addItems(
      [item({ name: 'leite', done: true })],
      [{ name: 'leite', section: 'laticinios' }],
    )
    expect(list).toHaveLength(2)
  })

  it('returns the list unchanged for nothing to add', () => {
    expect(addItems([], [])).toEqual([])
  })
})

describe('fromMissing', () => {
  it('adds missing ingredients with the dictionary section', () => {
    const list = fromMissing([], [{ name: 'frango', quantity: 2, unit: 'kg' }])
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ name: 'frango', quantity: 2, unit: 'kg', section: 'acougue' })
  })

  it('sends unknown ingredients to outros and drops empty unit and zero quantity', () => {
    const list = fromMissing([], [{ name: 'xyzzy', quantity: 0, unit: '' }])
    expect(list[0].section).toBe('outros')
    expect(list[0].quantity).toBeUndefined()
    expect(list[0].unit).toBeUndefined()
  })

  it('adds up with what is already on the list', () => {
    const base = [item({ name: 'frango', quantity: 1, unit: 'kg', section: 'acougue' })]
    const list = fromMissing(base, [{ name: 'frango', quantity: 1, unit: 'kg' }])
    expect(list).toHaveLength(1)
    expect(list[0].quantity).toBe(2)
  })
})

describe('groupBySection', () => {
  it('uses the fixed order and omits empty sections', () => {
    const groups = groupBySection([
      item({ name: 'sabão', section: 'limpeza' }),
      item({ name: 'leite', section: 'laticinios' }),
      item({ name: 'limão', section: 'hortifruti' }),
      item({ name: 'queijo', section: 'laticinios' }),
    ])
    expect(groups.map((g) => g.section)).toEqual(['hortifruti', 'laticinios', 'limpeza'])
    expect(groups[1].items.map((i) => i.name)).toEqual(['leite', 'queijo'])
  })

  it('returns nothing for an empty list', () => {
    expect(groupBySection([])).toEqual([])
  })
})

describe('completePurchase', () => {
  it('moves only done items into the pantry as pronto', () => {
    const list = [
      item({ name: 'leite', done: true }),
      item({ name: 'pão', done: false }),
    ]
    const pantry: PantryItem[] = [{ name: 'arroz', state: 'ok' }]
    const result = completePurchase(list, pantry)
    expect(result.list.map((i) => i.name)).toEqual(['pão'])
    expect(result.pantry).toEqual([
      { name: 'arroz', state: 'ok' },
      { name: 'leite', state: 'pronto' },
    ])
  })

  it('sets an item already in the pantry to pronto without duplicating', () => {
    const result = completePurchase(
      [item({ name: 'leite', done: true })],
      [{ name: 'Leite', state: 'pouco' }],
    )
    expect(result.pantry).toEqual([{ name: 'Leite', state: 'pronto' }])
  })
})

describe('shareText', () => {
  it('writes sections with headings and items', () => {
    const text = shareText([
      item({ name: 'leite', section: 'laticinios' }),
      item({ name: 'limão', quantity: 3, section: 'hortifruti' }),
    ])
    expect(text).toBe('*Hortifruti*\n- 3 limão\n\n*Laticínios*\n- leite')
  })

  it('writes quantity, unit and a decimal comma', () => {
    expect(
      shareText([item({ name: 'frango', quantity: 2.5, unit: 'kg', section: 'acougue' })]),
    ).toBe('*Açougue*\n- 2,5 kg de frango')
  })

  it('does not share items already done', () => {
    expect(
      shareText([
        item({ name: 'leite', section: 'laticinios', done: true }),
        item({ name: 'pão', section: 'mercearia' }),
      ]),
    ).toBe('*Mercearia*\n- pão')
  })

  it('is empty for an empty list', () => {
    expect(shareText([])).toBe('')
  })
})

describe('whatsappUrl', () => {
  it('encodes the text', () => {
    expect(whatsappUrl('a b')).toBe('https://wa.me/?text=a%20b')
  })

  it('encodes line breaks and accents', () => {
    expect(whatsappUrl('*Açougue*\n- x')).toBe(
      'https://wa.me/?text=' + encodeURIComponent('*Açougue*\n- x'),
    )
  })
})

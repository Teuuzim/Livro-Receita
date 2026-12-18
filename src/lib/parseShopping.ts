import { findIngredient } from '../data/ingredients'
import type { Section } from '../types'
import { normalize } from './normalize'
import { splitClauses } from './parsePantry'

export interface ParsedShoppingItem {
  name: string
  quantity?: number
  unit?: string
  section: Section
}

const NUMBER_WORDS: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, meia: 0.5,
}

/** Normalized spelling (with plurals) to the unit stored in the item. */
const UNITS: Record<string, string> = {
  kg: 'kg', kgs: 'kg', quilo: 'kg', quilos: 'kg', quilograma: 'kg', quilogramas: 'kg',
  g: 'g', grama: 'g', gramas: 'g', l: 'l', litro: 'l', litros: 'l',
  ml: 'ml', mililitro: 'ml', mililitros: 'ml',
  un: 'un', uns: 'un', unidade: 'un', unidades: 'un',
  pacote: 'pacote', pacotes: 'pacote', caixa: 'caixa', caixas: 'caixa',
  lata: 'lata', latas: 'lata', saco: 'saco', sacos: 'saco',
  maco: 'maço', macos: 'maço', duzia: 'duzia', duzias: 'duzia',
}

const LINKS = new Set(['de', 'do', 'da', 'dos', 'das'])
const THOUSANDS = /^\d{1,3}(\.\d{3})+$/
const NUMBER = /^(\d+(?:[.,]\d+)?)([a-z]*)$/

function toItem(text: string, quantity?: number, unit?: string): ParsedShoppingItem {
  const entry = findIngredient(text)
  const item: ParsedShoppingItem = entry
    ? { name: entry.name, section: entry.section }
    : { name: text, section: 'outros' }
  if (quantity !== undefined) item.quantity = quantity
  if (unit) item.unit = unit
  return item
}

function parseClause(clause: string): ParsedShoppingItem {
  const typed = clause.replace(/[!?:]+$/, '').trim()
  const words = typed.split(/\s+/)
  const keys = words.map(normalize)
  let i = 0
  let quantity: number | undefined
  let unit: string | undefined

  const glued = NUMBER.exec(keys[0])
  if (glued && (glued[2] === '' || UNITS[glued[2]])) {
    // "1.000" is a Brazilian thousands separator; "1.5" and "2,5" are decimals.
    quantity = Number(
      THOUSANDS.test(glued[1]) ? glued[1].replace(/\./g, '') : glued[1].replace(',', '.'),
    )
    if (glued[2]) unit = UNITS[glued[2]]
    i = 1
  } else if (keys[0] in NUMBER_WORDS) {
    quantity = NUMBER_WORDS[keys[0]]
    i = 1
  }

  if (!unit && i < keys.length && UNITS[keys[i]]) {
    unit = UNITS[keys[i]]
    i++
  } else if (!unit && quantity === undefined && UNITS[keys[0]] === 'duzia') {
    i = 1
    unit = 'duzia'
  }
  if (unit === 'duzia') {
    quantity = (quantity ?? 1) * 12
    unit = 'un'
  }
  if (i < keys.length && LINKS.has(keys[i]) && (unit || quantity !== undefined)) i++

  const rest = words.slice(i).join(' ').trim()
  // Nothing left after the quantity ("2 kg"): keep the whole text, never drop it.
  if (!rest) return toItem(typed)
  return toItem(rest, quantity, unit)
}

/**
 * Reads free text such as "leite, 2,5 kg de frango, meia dúzia de ovos" into
 * shopping items. Known items take the dictionary name and section; anything
 * else keeps the typed text in "outros".
 */
export function parseShopping(text: string): ParsedShoppingItem[] {
  return splitClauses(text)
    .map(({ clause }) => parseClause(clause))
    .filter((item) => item.name)
}

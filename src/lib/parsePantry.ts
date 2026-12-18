import { findIngredient } from '../data/ingredients'
import type { StockState } from '../types'
import { normalize } from './normalize'

export interface ParseResult {
  items: { name: string; state: StockState }[]
  removed: string[]
  unrecognized: { text: string; asIngredient: boolean }[]
}

/** Longest dictionary alias is four words ("carne de panela moida"). */
const MAX_WORDS = 5

const STOP_WORDS = new Set([
  'tenho', 'tem', 'temos', 'estao', 'esta', 'as', 'os', 'o', 'a', 'um', 'uma',
  'na', 'no', 'de', 'uns', 'umas', 'ainda', 'la', 'em', 'casa', 'mas',
])

const REMOVAL_WORDS = new Set(['acabou', 'acabaram', 'sem', 'falta'])
const HAVE_VERBS = new Set(['tem', 'temos', 'tenho', 'ha'])
/** Verbs that start a new statement, so "e" does not continue a negation. */
const OWN_VERBS = new Set(['tem', 'tenho', 'temos', 'tinha', 'tinhamos', 'ha'])
const LOW_WORDS = new Set(['pouco', 'pouca', 'alguns', 'algumas', 'restinho'])

function stateOf(word: string): StockState | undefined {
  if (word === 'geladeira') return 'geladeira'
  if (word === 'freezer' || word.startsWith('congelad')) return 'congelado'
  if (word === 'pronto' || word === 'pronta' || word.startsWith('cozid')) return 'pronto'
  if (LOW_WORDS.has(word)) return 'pouco'
  return undefined
}

/** Finds dictionary ingredients in a clause, longest match first, left to right. */
function findNames(words: string[]): string[] {
  const names: string[] = []
  let i = 0
  while (i < words.length) {
    let matched = 0
    for (let n = Math.min(MAX_WORDS, words.length - i); n >= 1; n--) {
      const entry = findIngredient(words.slice(i, i + n).join(' '))
      if (entry) {
        if (!names.includes(entry.name)) names.push(entry.name)
        matched = n
        break
      }
    }
    i += matched || 1
  }
  return names
}

function isNegated(words: string[]): boolean {
  return words.some(
    (w, i) => REMOVAL_WORDS.has(w) || (w === 'nao' && HAVE_VERBS.has(words[i + 1] ?? '')),
  )
}

/**
 * Splits free text into clauses on commas, semicolons, periods and newlines (but not a decimal comma or point),
 * then on " e ". `joined` is true for a clause that came from an " e " split.
 */
export function splitClauses(text: string): { clause: string; joined: boolean }[] {
  return text
    .split(/[;\n\r]+|(?<!\d)[,.]|[,.](?!\d)/)
    .flatMap((part) =>
      part.split(/\s+e\s+/i).map((clause, i) => ({ clause: clause.trim(), joined: i > 0 })),
    )
    .filter(({ clause }) => clause)
}

/**
 * Reads free text such as "tenho arroz pronto, acabou o leite" into pantry
 * items, removals and leftovers. A later mention of an ingredient replaces an
 * earlier one, whether it is an item or a removal.
 */
export function parsePantry(text: string): ParseResult {
  const latest = new Map<string, { removed: boolean; state: StockState }>()
  const unrecognized: ParseResult['unrecognized'] = []

  const clauses = splitClauses(text)

  let previousNegated = false
  for (const { clause, joined } of clauses) {
    const original = clause.split(/\s+/)
    const words = original.map(normalize)
    // "acabou o leite e o ovo": the second part has no verb, so it is negated too.
    const continues: boolean =
      joined && previousNegated && !words.some((w) => OWN_VERBS.has(w) || stateOf(w))
    const removed: boolean = isNegated(words) || continues
    previousNegated = removed
    const names = findNames(words)

    if (names.length > 0) {
      const state = words.map(stateOf).filter((s): s is StockState => !!s).pop() ?? 'ok'
      for (const name of names) latest.set(name, { removed, state })
      continue
    }

    const rest = original.filter((_, i) => {
      const w = words[i]
      return !STOP_WORDS.has(w) && !REMOVAL_WORDS.has(w) && w !== 'nao' && !stateOf(w)
    })
    if (rest.length === 0) continue
    // Something we do not know being gone is not a new thing to track.
    unrecognized.push({ text: rest.join(' '), asIngredient: !removed && rest.length <= 3 })
  }

  const items: ParseResult['items'] = []
  const removedNames: string[] = []
  for (const [name, entry] of latest) {
    if (entry.removed) removedNames.push(name)
    else items.push({ name, state: entry.state })
  }
  return { items, removed: removedNames, unrecognized }
}

import { findIngredient } from '../data/ingredients'
import type { Ingredient, PantryItem, Section, ShoppingItem } from '../types'
import { normalize } from './normalize'
import type { ParsedShoppingItem } from './parseShopping'

const SECTION_ORDER: Section[] = [
  'hortifruti',
  'acougue',
  'laticinios',
  'mercearia',
  'limpeza',
  'outros',
]

const SECTION_TITLES: Record<Section, string> = {
  hortifruti: 'Hortifruti',
  acougue: 'Açougue',
  laticinios: 'Laticínios',
  mercearia: 'Mercearia',
  limpeza: 'Limpeza',
  outros: 'Outros',
}

/** Same name (ignoring case and accents) and same unit, never a checked-off line. */
function sameLine(item: ShoppingItem, parsed: ParsedShoppingItem): boolean {
  return (
    !item.done &&
    normalize(item.name) === normalize(parsed.name) &&
    (item.unit ?? '') === (parsed.unit ?? '')
  )
}

export function addItems(list: ShoppingItem[], parsed: ParsedShoppingItem[]): ShoppingItem[] {
  const result = [...list]
  for (const add of parsed) {
    const index = result.findIndex((item) => sameLine(item, add))
    if (index === -1) {
      const created: ShoppingItem = {
        id: crypto.randomUUID(),
        name: add.name,
        section: add.section,
        done: false,
      }
      if (add.quantity !== undefined) created.quantity = add.quantity
      if (add.unit) created.unit = add.unit
      result.push(created)
    } else if (add.quantity !== undefined) {
      const current = result[index]
      result[index] = { ...current, quantity: (current.quantity ?? 0) + add.quantity }
    }
  }
  return result
}

export function fromMissing(list: ShoppingItem[], missing: Ingredient[]): ShoppingItem[] {
  return addItems(
    list,
    missing.map((ingredient) => {
      const parsed: ParsedShoppingItem = {
        name: ingredient.name,
        section: findIngredient(ingredient.name)?.section ?? 'outros',
      }
      if (ingredient.quantity > 0) parsed.quantity = ingredient.quantity
      if (ingredient.unit) parsed.unit = ingredient.unit
      return parsed
    }),
  )
}

export function groupBySection(
  list: ShoppingItem[],
): { section: Section; items: ShoppingItem[] }[] {
  return SECTION_ORDER.map((section) => ({
    section,
    items: list.filter((item) => item.section === section),
  })).filter((group) => group.items.length > 0)
}

export function completePurchase(
  list: ShoppingItem[],
  pantry: PantryItem[],
): { list: ShoppingItem[]; pantry: PantryItem[] } {
  const nextPantry = [...pantry]
  for (const bought of list.filter((item) => item.done)) {
    const index = nextPantry.findIndex((p) => normalize(p.name) === normalize(bought.name))
    if (index === -1) nextPantry.push({ name: bought.name, state: 'pronto' })
    else nextPantry[index] = { ...nextPantry[index], state: 'pronto' }
  }
  return { list: list.filter((item) => !item.done), pantry: nextPantry }
}

function line(item: ShoppingItem): string {
  if (item.quantity === undefined) return item.name
  const quantity = String(item.quantity).replace('.', ',')
  return item.unit ? `${quantity} ${item.unit} de ${item.name}` : `${quantity} ${item.name}`
}

export function shareText(list: ShoppingItem[]): string {
  return groupBySection(list.filter((item) => !item.done))
    .map(
      ({ section, items }) =>
        `*${SECTION_TITLES[section]}*\n${items.map((item) => `- ${line(item)}`).join('\n')}`,
    )
    .join('\n\n')
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

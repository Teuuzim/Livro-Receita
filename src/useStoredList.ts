import { useEffect, useState } from 'react'
import { parseStoredList } from './lib/shoppingList'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** A list of strings kept in localStorage, with a toggle for one item. */
export function useStoredList(key: string) {
  const [list, setList] = useState(() => parseStoredList(read(key)))

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(list))
    } catch {
      // Storage blocked or full: the list still works for this visit.
    }
  }, [key, list])

  const toggle = (item: string) =>
    setList((current) => (current.includes(item) ? current.filter((i) => i !== item) : [...current, item]))

  const clear = () => setList([])

  return [list, toggle, clear] as const
}

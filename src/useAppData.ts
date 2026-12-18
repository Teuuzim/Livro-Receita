import { useEffect, useReducer, useState } from 'react'
import { loadInitial, reduce, type Action } from './lib/state'
import { saveData } from './lib/storage'
import type { AppData, Recipe } from './types'

/** localStorage can throw just by being touched (blocked cookies) or be missing. */
function getStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

/** All app data in one reducer, loaded once and saved after every change. */
export function useAppData(builtIn: Recipe[]): {
  data: AppData
  dispatch: (action: Action) => void
  hasUnreadableCopy: boolean
} {
  // The loaded value is computed once; `builtIn` is only used for the old-format migration.
  const [initial] = useState(() => loadInitial(getStorage(), builtIn))
  const [data, dispatch] = useReducer(reduce, initial.data)

  useEffect(() => {
    const storage = getStorage()
    if (storage) saveData(storage, data)
  }, [data])

  return { data, dispatch, hasUnreadableCopy: initial.hasUnreadableCopy }
}

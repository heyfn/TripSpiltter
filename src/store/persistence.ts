import sampleData from '../data/sample-data.json'
import { parseAppState } from '../domain/parseState'
import type { AppState } from '../domain/parseState'
import type { AppStore } from './store'

export const STORAGE_KEY = 'trip-splitter:v1'

// Only the two methods we use, so tests can pass a tiny fake.
// The real localStorage fits this type.
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

// Reads saved data. On ANY problem it returns the sample data instead.
// Valid saved data with zero expenses is returned as is.
export function loadState(storage: StorageLike = localStorage): AppState {
  try {
    const saved = storage.getItem(STORAGE_KEY)
    if (saved !== null) {
      const parsed = parseAppState(JSON.parse(saved))
      if (parsed !== null) {
        return parsed
      }
    }
  } catch {
    // Bad JSON or storage not available: fall through to the sample data.
  }

  const sample = parseAppState(sampleData)
  if (sample === null) {
    throw new Error('Built-in sample data is invalid')
  }
  return sample
}

// Saves { members, expenses }. Never throws (quota errors, private mode).
export function saveState(
  state: AppState,
  storage: StorageLike = localStorage,
): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Saving is best-effort: the app keeps working without it.
  }
}

// Saves whenever the expenses slice changes. Returns the unsubscribe function.
export function subscribeToPersistence(
  store: AppStore,
  storage?: StorageLike,
): () => void {
  let lastSaved = store.getState().expenses
  return store.subscribe(() => {
    const current = store.getState().expenses
    if (current === lastSaved) {
      return // nothing changed, skip the write
    }
    lastSaved = current
    saveState(current, storage)
  })
}

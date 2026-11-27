import { configureStore } from '@reduxjs/toolkit'
import type { AppState } from '../domain/parseState'
import expensesReducer from './expensesSlice'

// Does NOT read localStorage: the caller passes loadState() in.
// This keeps tests isolated.
export function setupStore(preloadedState?: AppState) {
  return configureStore({
    reducer: { expenses: expensesReducer },
    preloadedState: preloadedState ? { expenses: preloadedState } : undefined,
  })
}

export type AppStore = ReturnType<typeof setupStore>
export type RootState = ReturnType<AppStore['getState']>
export type AppDispatch = AppStore['dispatch']

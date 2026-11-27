import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { AppState } from '../domain/parseState'
import type { Expense } from '../domain/types'

// The real starting data is passed in when the store is created
// (see setupStore), so the slice itself starts empty.
const initialState: AppState = { members: [], expenses: [] }

let idCounter = 0

// crypto.randomUUID() when the browser has it, otherwise time + a counter.
function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  idCounter += 1
  return `e-${Date.now()}-${idCounter}`
}

const expensesSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    addExpense: {
      // `prepare` runs before the reducer, so the random id is created here
      // and the reducer itself stays pure.
      prepare(expense: Omit<Expense, 'id'>) {
        return { payload: { ...expense, id: generateId() } }
      },
      reducer(state, action: PayloadAction<Expense>) {
        // Appended to the END: later-added expenses sit later in the array.
        state.expenses.push(action.payload)
      },
    },
    deleteExpense(state, action: PayloadAction<string>) {
      state.expenses = state.expenses.filter(
        (expense) => expense.id !== action.payload,
      )
    },
  },
})

export const { addExpense, deleteExpense } = expensesSlice.actions
export default expensesSlice.reducer

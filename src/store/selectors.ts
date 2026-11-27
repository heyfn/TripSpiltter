import type { RootState } from './store'

export const selectMembers = (state: RootState) => state.expenses.members
export const selectExpenses = (state: RootState) => state.expenses.expenses

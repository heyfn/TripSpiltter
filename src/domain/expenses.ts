import type { Category, Expense, Member } from './types'

// Newest date first. For the SAME date, the expense added later (higher
// array index) comes first. Returns a new array; the input is not changed
// (Redux state is frozen, and sort() changes the array it is called on).
export function sortExpenses(expenses: readonly Expense[]): Expense[] {
  return expenses
    .map((expense, index) => ({ expense, index }))
    .sort((a, b) => {
      if (a.expense.date !== b.expense.date) {
        // ISO dates sort correctly as plain strings.
        return a.expense.date < b.expense.date ? 1 : -1
      }
      return b.index - a.index
    })
    .map((item) => item.expense)
}

export function filterByCategory(
  expenses: Expense[],
  category: Category | 'all',
): Expense[] {
  if (category === 'all') {
    return expenses
  }
  return expenses.filter((expense) => expense.category === category)
}

// Sum in integer paise.
export function totalPaise(expenses: Expense[]): number {
  return expenses.reduce((total, expense) => total + expense.amount, 0)
}

function peopleText(count: number): string {
  return count === 1 ? '1 person' : `${count} people`
}

// A short description of how an expense was split.
export function describeSplit(expense: Expense): string {
  const { split } = expense
  if (split.type === 'equal') {
    return `Equally, ${peopleText(split.memberIds.length)}`
  }
  const count = Object.keys(split.shares).length
  if (split.type === 'exact') {
    return `Exact amounts, ${peopleText(count)}`
  }
  return `Percentages, ${peopleText(count)}`
}

// Builds a lookup: id -> name. An unknown id gives back the id itself.
export function memberNameById(members: Member[]): (id: string) => string {
  const names = new Map(members.map((member) => [member.id, member.name]))
  return (id) => names.get(id) ?? id
}

// react-router's location.state is typed `any`, so we check it ourselves.
// Returns the message from { flash: "..." }, or null.
export function readFlashMessage(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('flash' in state)) {
    return null
  }
  const { flash } = state
  return typeof flash === 'string' && flash !== '' ? flash : null
}

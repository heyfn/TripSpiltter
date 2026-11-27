// A person who is part of the trip.
export interface Member {
  id: string
  name: string
}

// The allowed expense categories. `as const` freezes the list so TypeScript
// knows the exact strings (it is not a type cast).
export const CATEGORIES = ['Food', 'Travel', 'Stay', 'Activities', 'Other'] as const

// One of the strings above: 'Food' | 'Travel' | 'Stay' | 'Activities' | 'Other'.
export type Category = (typeof CATEGORIES)[number]

// How an expense is divided. The `type` field tells TypeScript which shape
// the rest of the object has.
export type Split =
  // Shared equally between these members.
  | { type: 'equal'; memberIds: string[] }
  // Each member's share in integer paise (memberId -> paise).
  | { type: 'exact'; shares: Record<string, number> }
  // Each member's share in percent, e.g. 33.33 (memberId -> percent).
  | { type: 'percent'; shares: Record<string, number> }

// One thing somebody paid for on the trip.
export interface Expense {
  id: string
  description: string
  amount: number // total in integer paise
  paidBy: string // id of the member who paid
  date: string // YYYY-MM-DD
  category: Category
  split: Split
}

// Type guard: narrows a plain string to Category without using `as`.
export function isCategory(value: string): value is Category {
  return CATEGORIES.some((category) => category === value)
}

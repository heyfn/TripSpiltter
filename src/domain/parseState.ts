import { isValidIsoDate } from './dates'
import { parsePercentToBasisPoints } from './money'
import { isCategory } from './types'
import type { Expense, Member, Split } from './types'

// The data the app stores and persists.
export interface AppState {
  members: Member[]
  expenses: Expense[]
}

// Same cap as the expense form (Rs 10,00,000). split.ts relies on it:
// see the overflow note there (amount * basisPoints must stay below
// Number.MAX_SAFE_INTEGER).
const MAX_AMOUNT_PAISE = 100000000
const FULL_PERCENT_BP = 10000

// Small type guards. They let us look inside `unknown` data safely,
// without casting.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function parseMember(input: unknown): Member | null {
  if (!isRecord(input)) {
    return null
  }
  const { id, name } = input
  if (!isNonEmptyString(id) || !isNonEmptyString(name)) {
    return null
  }
  return { id, name }
}

// Turns a list of unknown items into typed items, or null if any item is bad.
function parseList<T>(
  input: unknown,
  parseItem: (item: unknown) => T | null,
): T[] | null {
  if (!Array.isArray(input)) {
    return null
  }
  const result: T[] = []
  for (const item of input) {
    const parsed = parseItem(item)
    if (parsed === null) {
      return null
    }
    result.push(parsed)
  }
  return result
}

function parseSplit(
  input: unknown,
  amount: number,
  memberIds: Set<string>,
): Split | null {
  if (!isRecord(input)) {
    return null
  }

  if (input['type'] === 'equal') {
    const ids = input['memberIds']
    if (!isStringArray(ids) || ids.length === 0) {
      return null
    }
    if (!ids.every((id) => memberIds.has(id))) {
      return null
    }
    return { type: 'equal', memberIds: ids }
  }

  if (input['type'] === 'exact') {
    const rawShares = input['shares']
    if (!isRecord(rawShares)) {
      return null
    }
    const shares: Record<string, number> = {}
    let total = 0
    for (const [id, value] of Object.entries(rawShares)) {
      if (!memberIds.has(id) || !isNonNegativeSafeInteger(value)) {
        return null
      }
      shares[id] = value
      total += value
    }
    if (total !== amount) {
      return null
    }
    return { type: 'exact', shares }
  }

  if (input['type'] === 'percent') {
    const rawShares = input['shares']
    if (!isRecord(rawShares)) {
      return null
    }
    const shares: Record<string, number> = {}
    let totalBasisPoints = 0
    for (const [id, value] of Object.entries(rawShares)) {
      if (
        !memberIds.has(id) ||
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 100
      ) {
        return null
      }
      // 33.33 -> 3333. A value like 33.333 cannot be converted, so it fails.
      const parsed = parsePercentToBasisPoints(String(value))
      if (!parsed.ok) {
        return null
      }
      shares[id] = value
      totalBasisPoints += parsed.value
    }
    if (totalBasisPoints !== FULL_PERCENT_BP) {
      return null
    }
    return { type: 'percent', shares }
  }

  return null
}

function parseExpense(
  input: unknown,
  memberIds: Set<string>,
): Expense | null {
  if (!isRecord(input)) {
    return null
  }
  const { id, description, amount, paidBy, date, category, split } = input

  if (!isNonEmptyString(id) || typeof description !== 'string') {
    return null
  }
  if (
    typeof amount !== 'number' ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > MAX_AMOUNT_PAISE
  ) {
    return null
  }
  if (typeof paidBy !== 'string' || !memberIds.has(paidBy)) {
    return null
  }
  if (typeof date !== 'string' || !isValidIsoDate(date)) {
    return null
  }
  if (typeof category !== 'string' || !isCategory(category)) {
    return null
  }

  const parsedSplit = parseSplit(split, amount, memberIds)
  if (parsedSplit === null) {
    return null
  }

  return { id, description, amount, paidBy, date, category, split: parsedSplit }
}

// Checks data of unknown shape (for example from localStorage) and returns
// it as AppState, or null if anything is wrong. An empty expenses list is
// valid: the user may have deleted everything.
export function parseAppState(input: unknown): AppState | null {
  if (!isRecord(input)) {
    return null
  }

  const members = parseList(input['members'], parseMember)
  if (members === null || members.length === 0) {
    return null
  }
  const memberIds = new Set(members.map((member) => member.id))
  if (memberIds.size !== members.length) {
    return null // duplicate member id
  }

  const expenses = parseList(input['expenses'], (item) =>
    parseExpense(item, memberIds),
  )
  if (expenses === null) {
    return null
  }
  const expenseIds = new Set(expenses.map((expense) => expense.id))
  if (expenseIds.size !== expenses.length) {
    return null // duplicate expense id
  }

  return { members, expenses }
}

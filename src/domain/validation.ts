import { isValidIsoDate } from './dates'
import {
  formatBasisPoints,
  formatPaise,
  parseAmountToPaise,
  parsePercentToBasisPoints,
} from './money'
import type { ParseFailure, ParseResult } from './money'
import { isCategory } from './types'
import type { Expense, Member, Split } from './types'

export type SplitType = 'equal' | 'exact' | 'percent'

// Everything is a string because that is what form inputs give us.
export interface ExpenseFormValues {
  description: string
  amount: string
  paidBy: string
  date: string
  category: string // "" when nothing is chosen
  splitType: SplitType
  equalMemberIds: string[]
  exactShares: Record<string, string> // memberId -> text
  percentShares: Record<string, string> // memberId -> text
}

// One optional message per field. `split` is one message for the whole split
// section; `shareErrors` holds per-member input errors keyed by member id.
export interface ExpenseFormErrors {
  description?: string
  amount?: string
  paidBy?: string
  date?: string
  category?: string
  split?: string
  shareErrors?: Record<string, string>
}

export type ValidationResult =
  | { ok: true; expense: Omit<Expense, 'id'> }
  | { ok: false; errors: ExpenseFormErrors }

const MAX_DESCRIPTION_LENGTH = 60
const MAX_AMOUNT_PAISE = 100000000 // Rs 10,00,000
const FULL_PERCENT_BP = 10000 // 100%

type AmountCheck = { ok: true; value: number } | { ok: false; message: string }

const AMOUNT_MESSAGES: Record<ParseFailure, string> = {
  empty: 'Amount is required',
  negative: 'Amount must be more than ₹0',
  invalid: 'Enter a valid amount',
  'too-many-decimals': 'Amount can have at most 2 decimals',
  'too-large': 'Amount must be ₹10,00,000 or less',
}

function checkAmount(input: string): AmountCheck {
  const parsed = parseAmountToPaise(input)
  if (!parsed.ok) {
    return { ok: false, message: AMOUNT_MESSAGES[parsed.reason] }
  }
  if (parsed.value === 0) {
    return { ok: false, message: 'Amount must be more than ₹0' }
  }
  if (parsed.value > MAX_AMOUNT_PAISE) {
    return { ok: false, message: AMOUNT_MESSAGES['too-large'] }
  }
  return { ok: true, value: parsed.value }
}

// Per-member messages. A blank input is not an error (it counts as 0), so
// 'empty' has no message.
type ShareMessages = Record<Exclude<ParseFailure, 'empty'>, string>

const EXACT_SHARE_MESSAGES: ShareMessages = {
  invalid: 'Enter a valid amount',
  negative: 'Must be ₹0 or more',
  'too-many-decimals': 'At most 2 decimals',
  'too-large': 'Enter a valid amount',
}

const PERCENT_SHARE_MESSAGES: ShareMessages = {
  invalid: 'Enter a valid percentage',
  negative: 'Must be between 0 and 100',
  'too-many-decimals': 'At most 2 decimals',
  'too-large': 'Must be between 0 and 100',
}

// Parses one text input per member (in member-list order).
// Blank inputs count as 0. `values` is only complete if `shareErrors` is empty.
function parseShares(
  members: Member[],
  inputs: Record<string, string>,
  parse: (input: string) => ParseResult,
  messages: ShareMessages,
  maxValue: number,
): { values: Record<string, number>; shareErrors: Record<string, string> } {
  const values: Record<string, number> = {}
  const shareErrors: Record<string, string> = {}

  for (const member of members) {
    const parsed = parse(inputs[member.id] ?? '')
    if (parsed.ok) {
      if (parsed.value > maxValue) {
        shareErrors[member.id] = messages['too-large']
      } else {
        values[member.id] = parsed.value
      }
    } else if (parsed.reason === 'empty') {
      values[member.id] = 0
    } else {
      shareErrors[member.id] = messages[parsed.reason]
    }
  }
  return { values, shareErrors }
}

function sumOf(values: Record<string, number>): number {
  return Object.values(values).reduce((total, value) => total + value, 0)
}

// Keeps only non-zero entries.
function withoutZeros(values: Record<string, number>): Record<string, number> {
  const result: Record<string, number> = {}
  for (const [id, value] of Object.entries(values)) {
    if (value !== 0) {
      result[id] = value
    }
  }
  return result
}

// Validates the split section. Writes any problems into `errors` and returns
// the Split to save, or undefined if it cannot be built.
// `amount` is undefined when the amount itself is invalid: then the sum
// check is skipped (the amount error is already shown).
function validateSplit(
  values: ExpenseFormValues,
  members: Member[],
  amount: number | undefined,
  errors: ExpenseFormErrors,
): Split | undefined {
  if (values.splitType === 'equal') {
    // Filtering `members` keeps the ids in member-list order.
    const memberIds = members
      .filter((member) => values.equalMemberIds.includes(member.id))
      .map((member) => member.id)
    if (memberIds.length === 0) {
      errors.split = 'Select at least one member'
      return undefined
    }
    return { type: 'equal', memberIds }
  }

  if (values.splitType === 'exact') {
    const { values: paise, shareErrors } = parseShares(
      members,
      values.exactShares,
      parseAmountToPaise,
      EXACT_SHARE_MESSAGES,
      Number.POSITIVE_INFINITY,
    )
    if (Object.keys(shareErrors).length > 0) {
      errors.shareErrors = shareErrors
      return undefined
    }
    if (amount === undefined) {
      return undefined
    }

    const total = sumOf(paise)
    if (total < amount) {
      errors.split = `${formatPaise(amount - total)} left to assign`
      return undefined
    }
    if (total > amount) {
      errors.split = `${formatPaise(total - amount)} over`
      return undefined
    }
    return { type: 'exact', shares: withoutZeros(paise) }
  }

  // splitType === 'percent'
  const { values: basisPoints, shareErrors } = parseShares(
    members,
    values.percentShares,
    parsePercentToBasisPoints,
    PERCENT_SHARE_MESSAGES,
    FULL_PERCENT_BP,
  )
  if (Object.keys(shareErrors).length > 0) {
    errors.shareErrors = shareErrors
    return undefined
  }

  const total = sumOf(basisPoints)
  if (total < FULL_PERCENT_BP) {
    errors.split = `${formatBasisPoints(FULL_PERCENT_BP - total)}% left to assign`
    return undefined
  }
  if (total > FULL_PERCENT_BP) {
    errors.split = `${formatBasisPoints(total - FULL_PERCENT_BP)}% over`
    return undefined
  }

  // The assignment data format stores percent as a number like 33.33, so we
  // convert basis points back with bp / 100. This gives exactly the same
  // number as typing the literal 33.33: both are the double closest to
  // 33.33 (IEEE division of two exact integers is correctly rounded).
  const percentShares: Record<string, number> = {}
  for (const [id, bp] of Object.entries(withoutZeros(basisPoints))) {
    percentShares[id] = bp / 100
  }
  return { type: 'percent', shares: percentShares }
}

// Checks the whole form in ONE pass and collects every error, so the user
// can fix everything at once. Returns the expense (without an id) if valid.
export function validateExpenseForm(
  values: ExpenseFormValues,
  members: Member[],
  today: string,
): ValidationResult {
  const errors: ExpenseFormErrors = {}

  const description = values.description.trim()
  if (description === '') {
    errors.description = 'Description is required'
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = 'Description must be 60 characters or fewer'
  }

  const amountCheck = checkAmount(values.amount)
  if (!amountCheck.ok) {
    errors.amount = amountCheck.message
  }

  if (!members.some((member) => member.id === values.paidBy)) {
    errors.paidBy = 'Select who paid'
  }

  if (values.date === '') {
    errors.date = 'Date is required'
  } else if (!isValidIsoDate(values.date)) {
    errors.date = 'Enter a valid date'
  } else if (values.date > today) {
    // ISO dates sort correctly as plain strings.
    errors.date = 'Date cannot be in the future'
  }

  const category = isCategory(values.category) ? values.category : undefined
  if (category === undefined) {
    errors.category = 'Select a category'
  }

  const split = validateSplit(
    values,
    members,
    amountCheck.ok ? amountCheck.value : undefined,
    errors,
  )

  if (
    Object.keys(errors).length > 0 ||
    !amountCheck.ok ||
    category === undefined ||
    split === undefined
  ) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    expense: {
      description,
      amount: amountCheck.value,
      paidBy: values.paidBy,
      date: values.date,
      category,
      split,
    },
  }
}

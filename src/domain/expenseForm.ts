import type { Member } from './types'
import type { ExpenseFormErrors, ExpenseFormValues } from './validation'

// The simple fields that have one error message each.
export type SimpleField =
  | 'description'
  | 'amount'
  | 'paidBy'
  | 'date'
  | 'category'

// Starting values for the Add expense form. All members are pre-checked
// for the equal split because that is the common case.
export function createInitialValues(
  members: Member[],
  today: string,
): ExpenseFormValues {
  return {
    description: '',
    amount: '',
    paidBy: '',
    date: today,
    category: '',
    splitType: 'equal',
    equalMemberIds: members.map((member) => member.id),
    exactShares: {},
    percentShares: {},
  }
}

// All the helpers below return NEW objects; the inputs are never changed
// (React state must not be mutated).

export function clearFieldError(
  errors: ExpenseFormErrors,
  field: SimpleField,
): ExpenseFormErrors {
  const next = { ...errors }
  delete next[field]
  return next
}

export function clearSplitErrors(errors: ExpenseFormErrors): ExpenseFormErrors {
  const next = { ...errors }
  delete next.split
  delete next.shareErrors
  return next
}

// Removes one member's share error AND the section-level message, because
// the sum has changed and the old message may no longer be true.
export function clearShareError(
  errors: ExpenseFormErrors,
  memberId: string,
): ExpenseFormErrors {
  const next = { ...errors }
  delete next.split
  if (next.shareErrors) {
    const remaining = { ...next.shareErrors }
    delete remaining[memberId]
    if (Object.keys(remaining).length === 0) {
      delete next.shareErrors
    } else {
      next.shareErrors = remaining
    }
  }
  return next
}

// Adds the id if it is missing, removes it if it is there.
export function toggleId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]
}

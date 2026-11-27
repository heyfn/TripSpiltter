import { formatPaise } from './money'
import { computeShares } from './split'
import type { Expense, Member } from './types'

// Net balance per member in integer paise.
// Positive = is owed money, negative = owes money.
// Every member appears in the result, even with 0.
export function computeBalances(
  members: Member[],
  expenses: Expense[],
): Record<string, number> {
  const balances: Record<string, number> = {}
  for (const member of members) {
    balances[member.id] = 0
  }

  for (const expense of expenses) {
    // The payer is credited the full amount (they need not be a participant).
    balances[expense.paidBy] = (balances[expense.paidBy] ?? 0) + expense.amount

    // Each participant is debited their share.
    const shares = computeShares(expense, members)
    for (const [memberId, share] of Object.entries(shares)) {
      balances[memberId] = (balances[memberId] ?? 0) - share
    }
  }
  return balances
}

// One balance as two pieces: the words and the formatted amount.
// "settled up" has no amount.
export interface BalanceParts {
  label: string
  amount: string | null
}

export function balanceParts(balance: number): BalanceParts {
  if (balance > 0) {
    return { label: 'gets back', amount: formatPaise(balance) }
  }
  if (balance < 0) {
    return { label: 'owes', amount: formatPaise(Math.abs(balance)) }
  }
  return { label: 'settled up', amount: null }
}

// Human-readable text for one balance.
export function balanceLabel(balance: number): string {
  const { label, amount } = balanceParts(balance)
  return amount === null ? label : `${label} ${amount}`
}

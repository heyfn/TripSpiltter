import type { Member } from './types'

// One suggested payment, in integer paise.
export interface Payment {
  from: string // member id of the payer
  to: string // member id of the person receiving
  amount: number
}

// How much a member still has to pay (debtor) or still gets back (creditor).
interface Entry {
  id: string
  remaining: number
}

// The entry with the most left. On a tie the EARLIER entry wins, and entries
// are added in member-list order, so ties follow member-list order.
function largest(entries: Entry[]): Entry | undefined {
  let best: Entry | undefined
  for (const entry of entries) {
    if (entry.remaining === 0) {
      continue
    }
    if (best === undefined || entry.remaining > best.remaining) {
      best = entry
    }
  }
  return best
}

// Suggests who pays whom so that everyone ends up settled.
// Repeatedly: the person who owes the most pays the person owed the most,
// the smaller of the two amounts. Balances add up to exactly 0 and all maths
// is in whole paise, so nothing is lost or invented, and there are never
// more payments than members minus one.
export function computeSettlements(
  members: Member[],
  balances: Record<string, number>,
): Payment[] {
  const debtors: Entry[] = []
  const creditors: Entry[] = []
  for (const member of members) {
    const balance = balances[member.id] ?? 0
    if (balance < 0) {
      debtors.push({ id: member.id, remaining: -balance })
    } else if (balance > 0) {
      creditors.push({ id: member.id, remaining: balance })
    }
  }

  const payments: Payment[] = []
  let debtor = largest(debtors)
  let creditor = largest(creditors)
  while (debtor && creditor) {
    const amount = Math.min(debtor.remaining, creditor.remaining)
    payments.push({ from: debtor.id, to: creditor.id, amount })
    // At least one of the two reaches 0 here, so the loop always ends.
    debtor.remaining -= amount
    creditor.remaining -= amount
    debtor = largest(debtors)
    creditor = largest(creditors)
  }
  return payments
}

import { parsePercentToBasisPoints } from './money'
import type { Expense, Member } from './types'

// Works out how much of an expense each participant owes, in integer paise.
//
// Preconditions (checked by form validation before an expense is saved):
// - exact:   the shares add up to exactly expense.amount.
// - percent: the shares add up to 100% (10000 basis points).
// - every participant id exists in `members`.
//
// The returned shares always add up to exactly expense.amount.
export function computeShares(
  expense: Expense,
  members: Member[],
): Record<string, number> {
  const { split, amount } = expense

  if (split.type === 'exact') {
    // Copy so callers cannot change the stored expense by accident.
    return { ...split.shares }
  }

  if (split.type === 'equal') {
    // Filtering `members` (not `memberIds`) puts participants in
    // MEMBER-LIST order, no matter what order they were clicked in.
    const participants = members.filter((m) => split.memberIds.includes(m.id))
    if (participants.length === 0) {
      throw new Error('Cannot split an expense between zero people')
    }

    const base = Math.floor(amount / participants.length)
    const leftover = amount - base * participants.length

    const shares: Record<string, number> = {}
    participants.forEach((member, index) => {
      // The first `leftover` people each get one extra paisa.
      shares[member.id] = base + (index < leftover ? 1 : 0)
    })
    return shares
  }

  // split.type === 'percent'
  const shares: Record<string, number> = {}
  const basisPointsById: Record<string, number> = {}
  let sumOfFloors = 0

  for (const member of members) {
    const percent = split.shares[member.id]
    if (percent === undefined) {
      continue
    }

    // 33.33 -> 3333. String parsing, never percent * 100 in floats.
    const parsed = parsePercentToBasisPoints(String(percent))
    if (!parsed.ok) {
      throw new Error(
        `Invalid percent "${percent}" for member ${member.id}: ${parsed.reason}`,
      )
    }

    // amount is at most 10^8 paise (Rs 10,00,000) and basis points at most
    // 10^4, so the product is at most about 10^12: far below
    // Number.MAX_SAFE_INTEGER (about 9 * 10^15), so it is exact.
    const floored = Math.floor((amount * parsed.value) / 10000)
    basisPointsById[member.id] = parsed.value
    shares[member.id] = floored
    sumOfFloors += floored
  }

  // Hand out the leftover paise one at a time in member-list order,
  // skipping anyone at 0%.
  let leftover = amount - sumOfFloors
  for (const member of members) {
    if (leftover <= 0) {
      break
    }
    const basisPoints = basisPointsById[member.id]
    const current = shares[member.id]
    if (basisPoints !== undefined && basisPoints > 0 && current !== undefined) {
      shares[member.id] = current + 1
      leftover -= 1
    }
  }
  return shares
}

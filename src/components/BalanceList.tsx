import { useId, useMemo, useState } from 'react'
import { balanceParts, computeBalances } from '../domain/balances'
import { memberNameById } from '../domain/expenses'
import { formatPaise } from '../domain/money'
import { computeSettlements } from '../domain/settlements'
import type { Expense, Member } from '../domain/types'
import styles from './BalanceList.module.css'

interface BalanceListProps {
  members: Member[]
  expenses: Expense[]
}

function BalanceList({ members, expenses }: BalanceListProps) {
  const headingId = useId()
  const idPrefix = useId()
  // Which member's card is open (only one at a time). Local UI state.
  const [openId, setOpenId] = useState<string | null>(null)

  // Everything below is derived from the expenses every time they change;
  // none of it is stored in Redux.
  const balances = useMemo(
    () => computeBalances(members, expenses),
    [members, expenses],
  )
  const settlements = useMemo(
    () => computeSettlements(members, balances),
    [members, balances],
  )
  const nameOf = useMemo(() => memberNameById(members), [members])

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.heading}>
        Balances
      </h2>
      <ul className={styles.list}>
        {members.map((member) => {
          const balance = balances[member.id] ?? 0
          const { label, amount } = balanceParts(balance)
          // The words carry the meaning; color only reinforces it.
          const tone =
            balance > 0
              ? styles.positive
              : balance < 0
                ? styles.negative
                : styles.neutral
          const cardTone =
            balance > 0
              ? styles.itemPositive
              : balance < 0
                ? styles.itemNegative
                : styles.itemNeutral

          const isOpen = openId === member.id
          const panelId = `${idPrefix}-${member.id}`
          const paysTo = settlements.filter((p) => p.from === member.id)
          const receivesFrom = settlements.filter((p) => p.to === member.id)

          return (
            <li
              key={member.id}
              className={[styles.item, cardTone].filter(Boolean).join(' ')}
            >
              {/* The whole card is one button. Its text is exactly what the
                  card showed before (the chevron has no text). */}
              <button
                type="button"
                className={styles.cardButton}
                aria-expanded={isOpen}
                // Only point at the panel while it exists.
                aria-controls={isOpen ? panelId : undefined}
                onClick={() => setOpenId(isOpen ? null : member.id)}
              >
                <span className={styles.name}>{member.name}</span>{' '}
                {/* The words on one line, the amount on the next. The spaces
                    between the spans keep the text reading "Aarav gets back
                    ₹18,554.20" for screen readers and tests. */}
                <span className={tone}>
                  <span className={styles.line}>{label}</span>
                  {amount !== null && (
                    <>
                      {' '}
                      <span className={styles.line}>{amount}</span>
                    </>
                  )}
                </span>
                <span aria-hidden="true" className={styles.chevron} />
              </button>

              {isOpen && (
                <div id={panelId} className={styles.details}>
                  {paysTo.length === 0 && receivesFrom.length === 0 ? (
                    <p className={styles.detailsTitle}>No payments needed</p>
                  ) : (
                    <>
                      <p className={styles.detailsTitle}>To settle up:</p>
                      <ul className={styles.payments}>
                        {paysTo.map((p) => (
                          <li key={`${p.from}-${p.to}`}>
                            {`Pays ${nameOf(p.to)} ${formatPaise(p.amount)}`}
                          </li>
                        ))}
                        {receivesFrom.map((p) => (
                          <li key={`${p.from}-${p.to}`}>
                            {`${nameOf(p.from)} pays ${formatPaise(p.amount)}`}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default BalanceList

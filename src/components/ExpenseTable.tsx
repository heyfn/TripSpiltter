import { formatDisplayDate } from '../domain/dates'
import { describeSplit } from '../domain/expenses'
import { formatPaise } from '../domain/money'
import type { Expense } from '../domain/types'
import styles from './ExpenseTable.module.css'

interface ExpenseTableProps {
  expenses: Expense[] // already sorted and filtered by the page
  nameOf: (memberId: string) => string
  // `trigger` is the button that was clicked, so focus can return to it.
  onDelete: (expense: Expense, trigger: HTMLElement) => void
}

function ExpenseTable({ expenses, nameOf, onDelete }: ExpenseTableProps) {
  return (
    // Scrolls sideways on narrow screens; tabIndex lets keyboard users scroll.
    <div
      className={styles.scroll}
      role="region"
      aria-label="Expenses table"
      tabIndex={0}
    >
      <table className={styles.table}>
        <caption className={styles.caption}>List of expenses</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Category</th>
            <th scope="col">Paid by</th>
            <th scope="col" className={styles.amount}>
              Amount
            </th>
            <th scope="col">Split</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => (
            <tr key={expense.id}>
              <td>{formatDisplayDate(expense.date)}</td>
              <td>{expense.description}</td>
              <td>{expense.category}</td>
              <td>{nameOf(expense.paidBy)}</td>
              <td className={styles.amount}>{formatPaise(expense.amount)}</td>
              <td>{describeSplit(expense)}</td>
              <td>
                <button
                  type="button"
                  className={styles.deleteButton}
                  aria-label={`Delete ${expense.description}`}
                  onClick={(event) => onDelete(expense, event.currentTarget)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default ExpenseTable

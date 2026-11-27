import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BalanceList from '../components/BalanceList'
import CategoryFilter from '../components/CategoryFilter'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import ExpenseTable from '../components/ExpenseTable'
import {
  filterByCategory,
  memberNameById,
  readFlashMessage,
  sortExpenses,
  totalPaise,
} from '../domain/expenses'
import { formatPaise } from '../domain/money'
import type { Category, Expense } from '../domain/types'
import { deleteExpense } from '../store/expensesSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectExpenses, selectMembers } from '../store/selectors'
import styles from './ExpensesPage.module.css'

function ExpensesPage() {
  const members = useAppSelector(selectMembers)
  const expenses = useAppSelector(selectExpenses)
  const dispatch = useAppDispatch()
  const location = useLocation()
  const navigate = useNavigate()

  // The category filter is local UI state, not Redux.
  const [category, setCategory] = useState<Category | 'all'>('all')
  // One status message: starts as the flash message (if any) and is
  // replaced by "Deleted ..." after a delete.
  const [message, setMessage] = useState<string | null>(() =>
    readFlashMessage(location.state),
  )
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  // The Delete button that opened the dialog, so Cancel can focus it again.
  const deleteTriggerRef = useRef<HTMLElement | null>(null)

  // Remember whether we arrived with a flash message (e.g. after Save),
  // as opposed to a normal visit.
  const [arrivedWithFlash] = useState(
    () => readFlashMessage(location.state) !== null,
  )

  // After Save, move focus to the heading so keyboard and screen reader
  // users land on the new page (and the message is read next to it).
  useEffect(() => {
    if (arrivedWithFlash) {
      headingRef.current?.focus()
    }
  }, [arrivedWithFlash])

  // We copied the flash message into state above; now clear it from the
  // router history so a page reload does not show it again.
  useEffect(() => {
    if (readFlashMessage(location.state) !== null) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location, navigate])

  // Everything below is derived from the stored expenses.
  const visibleExpenses = useMemo(
    () => sortExpenses(filterByCategory(expenses, category)),
    [expenses, category],
  )
  const nameOf = useMemo(() => memberNameById(members), [members])

  function handleDeleteClick(expense: Expense, trigger: HTMLElement) {
    deleteTriggerRef.current = trigger
    setPendingDelete(expense)
  }

  function handleCancelDelete() {
    setPendingDelete(null)
    deleteTriggerRef.current?.focus()
  }

  function handleConfirmDelete() {
    if (pendingDelete) {
      dispatch(deleteExpense(pendingDelete.id))
      setMessage(`Deleted “${pendingDelete.description}”.`)
    }
    setPendingDelete(null)
    // The Delete button is gone now, so move focus somewhere stable.
    headingRef.current?.focus()
  }

  return (
    <>
      <h1 ref={headingRef} tabIndex={-1}>
        Expenses
      </h1>
      <p role="status" className={styles.status}>
        {message}
      </p>

      <BalanceList members={members} expenses={expenses} />

      <div className={styles.toolbar}>
        <CategoryFilter value={category} onChange={setCategory} />
        <p className={styles.total}>
          Total shown: {formatPaise(totalPaise(visibleExpenses))}
        </p>
      </div>

      {expenses.length === 0 ? (
        <EmptyState message="No expenses yet">
          <Link to="/expenses/new">Add expense</Link>
        </EmptyState>
      ) : visibleExpenses.length === 0 ? (
        <EmptyState message={`No expenses in ${category}`}>
          <button type="button" onClick={() => setCategory('all')}>
            Show all categories
          </button>
        </EmptyState>
      ) : (
        <ExpenseTable
          expenses={visibleExpenses}
          nameOf={nameOf}
          onDelete={handleDeleteClick}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Delete expense?"
          message={`Delete “${pendingDelete.description}” (${formatPaise(pendingDelete.amount)})? This cannot be undone.`}
          confirmLabel="Delete"
          onConfirm={handleConfirmDelete}
          onCancel={handleCancelDelete}
        />
      )}
    </>
  )
}

export default ExpensesPage

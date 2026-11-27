import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DateField from '../components/DateField'
import FormField from '../components/FormField'
import SplitSection from '../components/SplitSection'
import { todayLocalIso } from '../domain/dates'
import {
  clearFieldError,
  clearShareError,
  clearSplitErrors,
  createInitialValues,
  toggleId,
} from '../domain/expenseForm'
import type { SimpleField } from '../domain/expenseForm'
import { CATEGORIES } from '../domain/types'
import { validateExpenseForm } from '../domain/validation'
import type {
  ExpenseFormErrors,
  ExpenseFormValues,
  SplitType,
} from '../domain/validation'
import { addExpense } from '../store/expensesSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { selectMembers } from '../store/selectors'
import styles from './AddExpensePage.module.css'

function AddExpensePage() {
  const members = useAppSelector(selectMembers)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const idPrefix = useId()
  const formRef = useRef<HTMLFormElement>(null)

  // Read once when the page opens (used for the default date and the
  // `max` hint). Validation on Save asks for today's date again.
  const [today] = useState(() => todayLocalIso())

  // The draft lives here, not in Redux: it is throwaway until Save.
  // Every value is a string because that is what inputs give us.
  const [values, setValues] = useState<ExpenseFormValues>(() =>
    createInitialValues(members, today),
  )
  const [errors, setErrors] = useState<ExpenseFormErrors>({})
  // Goes up by one on every failed Save, to trigger the focus effect.
  const [submitAttempt, setSubmitAttempt] = useState(0)

  // After a failed Save has rendered its errors, focus the first invalid
  // control (first in page order).
  useEffect(() => {
    if (submitAttempt === 0) {
      return
    }
    const firstInvalid =
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    firstInvalid?.focus()
  }, [submitAttempt])

  // Editing a field changes it and clears only that field's error.
  function updateField(field: SimpleField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => clearFieldError(previous, field))
  }

  function handleSplitTypeChange(splitType: SplitType) {
    setValues((previous) => ({ ...previous, splitType }))
    setErrors((previous) => clearSplitErrors(previous))
  }

  function handleToggleMember(memberId: string) {
    setValues((previous) => ({
      ...previous,
      equalMemberIds: toggleId(previous.equalMemberIds, memberId),
    }))
    setErrors((previous) => clearSplitErrors(previous))
  }

  // Exact and percent text are kept in separate maps, so switching split
  // type never wipes what was typed under the other type.
  function handleShareChange(
    type: 'exact' | 'percent',
    memberId: string,
    text: string,
  ) {
    setValues((previous) =>
      type === 'exact'
        ? {
            ...previous,
            exactShares: { ...previous.exactShares, [memberId]: text },
          }
        : {
            ...previous,
            percentShares: { ...previous.percentShares, [memberId]: text },
          },
    )
    setErrors((previous) => clearShareError(previous, memberId))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = validateExpenseForm(values, members, todayLocalIso())
    if (!result.ok) {
      setErrors(result.errors)
      setSubmitAttempt((count) => count + 1)
      return
    }
    dispatch(addExpense(result.expense))
    navigate('/', { state: { flash: 'Expense added' } })
  }

  return (
    <>
      <h1>Add expense</h1>
      {/* noValidate: show OUR messages, not the browser's. */}
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className={styles.form}
      >
        {/* Two columns on wide screens (fields | split), one column on narrow
            ones. The order here is also the keyboard order. */}
        <div className={styles.columns}>
          <div className={styles.fieldsColumn}>
            <FormField
              id={`${idPrefix}-description`}
              label="Description"
              error={errors.description}
            >
              {(control) => (
                <input
                  {...control}
                  type="text"
                  value={values.description}
                  onChange={(event) =>
                    updateField('description', event.target.value)
                  }
                />
              )}
            </FormField>

            <FormField
              id={`${idPrefix}-amount`}
              label="Amount (₹)"
              error={errors.amount}
            >
              {(control) => (
                <input
                  {...control}
                  type="text"
                  inputMode="decimal"
                  value={values.amount}
                  onChange={(event) =>
                    updateField('amount', event.target.value)
                  }
                />
              )}
            </FormField>

            <FormField
              id={`${idPrefix}-paidBy`}
              label="Paid by"
              error={errors.paidBy}
            >
              {(control) => (
                <select
                  {...control}
                  value={values.paidBy}
                  onChange={(event) =>
                    updateField('paidBy', event.target.value)
                  }
                >
                  <option value="">Select who paid</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id={`${idPrefix}-date`}
              label="Date"
              error={errors.date}
            >
              {(control) => (
                <DateField
                  control={control}
                  value={values.date}
                  today={today}
                  onChange={(iso) => updateField('date', iso)}
                />
              )}
            </FormField>

            <FormField
              id={`${idPrefix}-category`}
              label="Category"
              error={errors.category}
            >
              {(control) => (
                <select
                  {...control}
                  value={values.category}
                  onChange={(event) =>
                    updateField('category', event.target.value)
                  }
                >
                  <option value="">Select a category</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          </div>

          <div className={styles.splitColumn}>
            <SplitSection
              values={values}
              members={members}
              errors={errors}
              onSplitTypeChange={handleSplitTypeChange}
              onToggleMember={handleToggleMember}
              onShareChange={handleShareChange}
            />
          </div>
        </div>

        <div className={styles.actions}>
          <button type="submit" className={styles.save}>
            Save
          </button>
          {/* Cancel always goes back to the list and saves nothing. */}
          <Link to="/" className={styles.cancel}>
            Cancel
          </Link>
        </div>
      </form>
    </>
  )
}

export default AddExpensePage

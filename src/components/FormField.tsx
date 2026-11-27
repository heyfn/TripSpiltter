import type { ReactNode } from 'react'
import styles from './FormField.module.css'

// What the control (input, select...) must spread onto itself.
export interface ControlProps {
  id: string
  'aria-invalid': 'true' | undefined
  'aria-describedby': string | undefined
}

interface FormFieldProps {
  id: string
  label: string
  error?: string
  hint?: string
  children: (control: ControlProps) => ReactNode
}

// A visible label, the control, and the error message right under it.
function FormField({ id, label, error, hint, children }: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  // Only reference ids that exist in the DOM.
  const describedBy =
    [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {children({
        id,
        'aria-invalid': error ? 'true' : undefined,
        'aria-describedby': describedBy,
      })}
      {error && (
        <p id={errorId} className={styles.error}>
          {/* Not color alone: screen readers hear "Error:" first. */}
          <span className="visually-hidden">Error: </span>
          {error}
        </p>
      )}
    </div>
  )
}

export default FormField

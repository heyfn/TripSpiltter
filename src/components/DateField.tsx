import { useId, useRef, useState } from 'react'
import DateWheels from './DateWheels'
import type { ControlProps } from './FormField'
import styles from './DateField.module.css'

interface DateFieldProps {
  control: ControlProps // id and aria attributes from FormField
  value: string // YYYY-MM-DD, or "" while empty
  today: string // the latest date that can be chosen
  onChange: (iso: string) => void
}

// The real <input type="date"> (you can still type in it), plus a button that
// opens our own calendar pop-up so it matches the app.
function DateField({ control, value, today, onChange }: DateFieldProps) {
  const popupId = useId()
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  function closeAndReturnFocus() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  function handleSelect(iso: string) {
    onChange(iso)
    closeAndReturnFocus()
  }

  return (
    <div>
      <div className={styles.row}>
        <input
          {...control}
          type="date"
          max={today}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          ref={triggerRef}
          type="button"
          className={styles.trigger}
          aria-label="Choose date from calendar"
          aria-haspopup="dialog"
          aria-expanded={open}
          // Only point at the popup while it exists.
          aria-controls={open ? popupId : undefined}
          onClick={() => setOpen((isOpen) => !isOpen)}
        >
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
        </button>
      </div>

      {open && (
        <DateWheels
          id={popupId}
          selected={value}
          today={today}
          onSelect={handleSelect}
          onClose={closeAndReturnFocus}
        />
      )}
    </div>
  )
}

export default DateField

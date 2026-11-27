import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import {
  availableDays,
  availableMonths,
  availableYears,
  clampToToday,
  monthName,
  parseIso,
  toIso,
} from '../domain/calendar'
import type { DateParts } from '../domain/calendar'
import { isValidIsoDate } from '../domain/dates'
import styles from './DateWheels.module.css'
import Wheel from './Wheel'
import type { WheelOption } from './Wheel'

interface DateWheelsProps {
  id: string
  selected: string // the date in the field ("" or invalid is fine)
  today: string // ISO. Also the latest date that can be chosen.
  onSelect: (iso: string) => void // Done
  onClose: () => void // Escape or backdrop click (nothing changes)
}

// Only used if `today` is not a real date, which should never happen.
const FALLBACK_TODAY: DateParts = { year: 1970, month: 1, day: 1 }

// Three wheels (month, day, year) in a dark card centred on the screen, like
// the iOS date picker. Each wheel only offers dates up to today.
function DateWheels({ id, selected, today, onSelect, onClose }: DateWheelsProps) {
  const todayParts = parseIso(today) ?? FALLBACK_TODAY
  const rootRef = useRef<HTMLDivElement>(null)

  // Start on the field's date, or on today.
  const [parts, setParts] = useState<DateParts>(() => {
    const fromField = isValidIsoDate(selected) ? parseIso(selected) : null
    return clampToToday(fromField ?? todayParts, todayParts)
  })

  // Open with the first wheel focused so the keyboard works straight away.
  useEffect(() => {
    rootRef.current?.querySelector<HTMLElement>('[role="listbox"]')?.focus()
  }, [])

  // Changing one wheel can change what the others offer (31 January ->
  // February has only 28 days), so every change is clamped.
  function change(next: Partial<DateParts>) {
    setParts((previous) => clampToToday({ ...previous, ...next }, todayParts))
  }

  function commit() {
    onSelect(toIso(parts))
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab' || !rootRef.current) {
      return
    }

    // Keep Tab inside the dialog: wrap from the last control (Done) to the
    // first wheel and back.
    const controls = Array.from(
      rootRef.current.querySelectorAll<HTMLElement>('[role="listbox"], button'),
    )
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (!first || !last) {
      return
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  // Only a click on the dark backdrop itself closes, not clicks inside.
  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  const monthOptions: WheelOption[] = availableMonths(
    parts.year,
    todayParts,
  ).map((month) => ({ value: month, label: monthName(month) }))
  const dayOptions: WheelOption[] = availableDays(
    parts.year,
    parts.month,
    todayParts,
  ).map((day) => ({ value: day, label: String(day) }))
  const yearOptions: WheelOption[] = availableYears(todayParts).map((year) => ({
    value: year,
    label: String(year),
  }))

  return (
    <div className={styles.backdrop} onClick={handleBackdropClick}>
      <div
        ref={rootRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label="Choose date"
        className={styles.popup}
        onKeyDown={handleKeyDown}
      >
        <div className={styles.wheels}>
          <Wheel
            label="Month"
            options={monthOptions}
            value={parts.month}
            onChange={(month) => change({ month })}
            onEnter={commit}
          />
          <Wheel
            label="Day"
            options={dayOptions}
            value={parts.day}
            onChange={(day) => change({ day })}
            onEnter={commit}
          />
          <Wheel
            label="Year"
            options={yearOptions}
            value={parts.year}
            onChange={(year) => change({ year })}
            onEnter={commit}
          />
        </div>
        <button type="button" className={styles.done} onClick={commit}>
          Done
        </button>
      </div>
    </div>
  )
}

export default DateWheels

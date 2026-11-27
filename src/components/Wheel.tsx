import { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import styles from './Wheel.module.css'

export interface WheelOption {
  value: number
  label: string
}

interface WheelProps {
  label: string // the accessible name, e.g. "Month"
  options: WheelOption[]
  value: number // the selected option's value
  onChange: (value: number) => void
  onEnter: () => void // Enter pressed while the wheel has focus
}

// Used when the browser cannot measure a row (for example in tests).
const FALLBACK_ITEM_HEIGHT = 40
// How long the scrolling must stay still before we read the chosen row.
const SETTLE_MS = 120

function itemHeightOf(scroller: HTMLElement): number {
  const firstItem = scroller.querySelector<HTMLElement>('[role="option"]')
  return firstItem?.offsetHeight || FALLBACK_ITEM_HEIGHT
}

// One roller, like the iOS date picker. It is a plain scrolling list that
// snaps row by row (CSS scroll-snap). The row in the middle is the choice.
// For keyboards and screen readers it is a listbox: Up/Down move the choice.
function Wheel({ label, options, value, onChange, onEnter }: WheelProps) {
  const prefix = useId()
  const scrollerRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // The timer callback must see the newest props, not the ones from when the
  // scroll started.
  const latest = useRef({ options, value, onChange })
  useEffect(() => {
    latest.current = { options, value, onChange }
  })

  const foundIndex = options.findIndex((option) => option.value === value)
  const selectedIndex = foundIndex === -1 ? 0 : foundIndex

  // Whenever the choice changes (a click, a key, or another wheel adjusting
  // it), scroll so that row sits in the middle.
  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) {
      return
    }
    const target = selectedIndex * itemHeightOf(scroller)
    if (Math.abs(scroller.scrollTop - target) > 1) {
      scroller.scrollTop = target
    }
  }, [selectedIndex, options.length])

  useEffect(() => () => clearTimeout(timerRef.current), [])

  // The user scrolled: once it stops, read which row is in the middle.
  // (Reading on every scroll event would fight the scrolling.)
  function handleScroll() {
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      const scroller = scrollerRef.current
      if (!scroller) {
        return
      }
      const current = latest.current
      const index = Math.round(scroller.scrollTop / itemHeightOf(scroller))
      const option =
        current.options[Math.min(Math.max(index, 0), current.options.length - 1)]
      if (option && option.value !== current.value) {
        current.onChange(option.value)
      }
    }, SETTLE_MS)
  }

  function moveTo(index: number) {
    const option = options[Math.min(Math.max(index, 0), options.length - 1)]
    if (option) {
      onChange(option.value)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    switch (event.key) {
      case 'ArrowUp':
        moveTo(selectedIndex - 1)
        break
      case 'ArrowDown':
        moveTo(selectedIndex + 1)
        break
      case 'Home':
        moveTo(0)
        break
      case 'End':
        moveTo(options.length - 1)
        break
      case 'Enter':
        onEnter()
        break
      default:
        return
    }
    event.preventDefault()
  }

  const selectedOption = options[selectedIndex]

  return (
    <div className={styles.wheel}>
      {/* The band across the middle shows which row is chosen. */}
      <div aria-hidden="true" className={styles.band} />
      <div
        ref={scrollerRef}
        role="listbox"
        aria-label={label}
        aria-activedescendant={
          selectedOption ? `${prefix}-${selectedOption.value}` : undefined
        }
        tabIndex={0}
        className={styles.scroller}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
      >
        {options.map((option, index) => (
          <div
            key={option.value}
            id={`${prefix}-${option.value}`}
            role="option"
            aria-selected={index === selectedIndex}
            className={styles.item}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </div>
        ))}
      </div>
    </div>
  )
}

export default Wheel

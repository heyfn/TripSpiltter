import { isValidIsoDate } from './dates'

// A date split into numbers. month is 1-12.
export interface DateParts {
  year: number
  month: number
  day: number
}

// The earliest year the date wheels offer.
export const MIN_YEAR = 1900

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

// month is 1-12. -> "November"
export function monthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? ''
}

// "2026-03-12" -> { year: 2026, month: 3, day: 12 }. null if not a real date.
export function parseIso(iso: string): DateParts | null {
  if (!isValidIsoDate(iso)) {
    return null
  }
  const [year = '', month = '', day = ''] = iso.split('-')
  return { year: Number(year), month: Number(month), day: Number(day) }
}

// { year: 2026, month: 3, day: 5 } -> "2026-03-05"
export function toIso(parts: DateParts): string {
  const year = String(parts.year).padStart(4, '0')
  const month = String(parts.month).padStart(2, '0')
  const day = String(parts.day).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// month is 1-12. Uses Date.UTC so the user's timezone cannot matter.
export function daysInMonth(year: number, month: number): number {
  // Day 0 of the NEXT month is the last day of this month.
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function range(from: number, to: number): number[] {
  const numbers: number[] = []
  for (let value = from; value <= to; value++) {
    numbers.push(value)
  }
  return numbers
}

// The wheels only offer dates that are not after `today`, so a future date
// can never be chosen.

export function availableYears(today: DateParts): number[] {
  return range(MIN_YEAR, today.year)
}

export function availableMonths(year: number, today: DateParts): number[] {
  return range(1, year === today.year ? today.month : 12)
}

export function availableDays(
  year: number,
  month: number,
  today: DateParts,
): number[] {
  const last = daysInMonth(year, month)
  const isTodaysMonth = year === today.year && month === today.month
  return range(1, isTodaysMonth ? Math.min(last, today.day) : last)
}

// Pulls a date back into what the wheels offer: year first, then the month
// for that year, then the day for that month (31 January -> 28 February).
export function clampToToday(parts: DateParts, today: DateParts): DateParts {
  const year = Math.min(Math.max(parts.year, MIN_YEAR), today.year)
  const month = Math.min(
    Math.max(parts.month, 1),
    availableMonths(year, today).length,
  )
  const day = Math.min(
    Math.max(parts.day, 1),
    availableDays(year, month, today).length,
  )
  return { year, month, day }
}

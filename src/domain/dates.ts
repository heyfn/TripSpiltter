const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

// True only for real calendar dates written as YYYY-MM-DD.
// Date.UTC is used so the answer never depends on the user's timezone.
// (Years 0000-0099 fail the round trip because Date.UTC maps them to 19xx;
// that is fine for an expense tracker.)
export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) {
    return false
  }

  const [, yearText = '', monthText = '', dayText = ''] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)

  // Round trip: "2026-02-30" becomes 2 March, so the parts no longer match.
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

// Today's date in the user's LOCAL timezone as YYYY-MM-DD.
// toISOString() is not used because it converts to UTC, which can give
// yesterday's or tomorrow's date.
export function todayLocalIso(now: Date = new Date()): string {
  const year = String(now.getFullYear()).padStart(4, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

// "2026-03-12" -> "12 Mar 2026". Pure string work (no Date object), so the
// user's timezone can never shift the day. Invalid input is returned as is.
export function formatDisplayDate(iso: string): string {
  if (!isValidIsoDate(iso)) {
    return iso
  }
  const [year = '', month = '', day = ''] = iso.split('-')
  const monthName = MONTH_NAMES[Number(month) - 1]
  if (monthName === undefined) {
    return iso
  }
  return `${Number(day)} ${monthName} ${year}`
}

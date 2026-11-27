export type ParseFailure =
  | 'empty'
  | 'invalid'
  | 'negative'
  | 'too-many-decimals'
  | 'too-large'

export type ParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: ParseFailure }

// Digits with at most one dot, and at least one digit: "5", "5.5", ".5".
// "5." is rejected because the dot must be followed by a digit.
const DECIMAL_PATTERN = /^(\d+(\.\d+)?|\.\d+)$/

// Turns text like "12.50" into an integer scaled by 10^decimals (1250).
// Uses string logic only, never floating-point maths.
export function parseDecimal(input: string, decimals: number): ParseResult {
  const text = input.trim()
  if (text === '') {
    return { ok: false, reason: 'empty' }
  }

  const isNegative = text.startsWith('-')
  const unsigned = isNegative ? text.slice(1) : text
  if (!DECIMAL_PATTERN.test(unsigned)) {
    return { ok: false, reason: 'invalid' }
  }
  if (isNegative) {
    return { ok: false, reason: 'negative' }
  }

  const [whole = '', fraction = ''] = unsigned.split('.')
  if (fraction.length > decimals) {
    return { ok: false, reason: 'too-many-decimals' }
  }

  // "12" + "5".padEnd(2, "0") -> "1250"
  const digits = whole + fraction.padEnd(decimals, '0')
  const value = Number(digits)
  if (!Number.isSafeInteger(value)) {
    return { ok: false, reason: 'too-large' }
  }
  return { ok: true, value }
}

// "12.50" -> 1250 paise.
export function parseAmountToPaise(input: string): ParseResult {
  return parseDecimal(input, 2)
}

// "33.33" -> 3333 basis points.
export function parsePercentToBasisPoints(input: string): ParseResult {
  return parseDecimal(input, 2)
}

const rupeeGrouping = new Intl.NumberFormat('en-IN')

// 10000000 -> "₹1,00,000.00". Negative: "-₹1,250.50".
export function formatPaise(paise: number): string {
  const sign = paise < 0 ? '-' : ''
  const abs = Math.abs(paise)
  const rupees = Math.floor(abs / 100)
  const remainder = String(abs % 100).padStart(2, '0')
  return `${sign}₹${rupeeGrouping.format(rupees)}.${remainder}`
}

// 3333 -> "33.33", 1050 -> "10.5", 10000 -> "100". Integer maths only.
// Expects a non-negative integer number of basis points.
export function formatBasisPoints(bp: number): string {
  const whole = Math.floor(bp / 100)
  // Two digits, then drop trailing zeros: "50" -> "5", "00" -> "".
  const fraction = String(bp % 100)
    .padStart(2, '0')
    .replace(/0+$/, '')
  return fraction === '' ? String(whole) : `${whole}.${fraction}`
}

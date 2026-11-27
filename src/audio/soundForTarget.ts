// The two sounds: a soft tick for buttons and links, a slightly higher tick
// for choosing something (checkbox, radio, a row in a date wheel).
export type SoundKind = 'tap' | 'select'

// Which sound a click on `target` should make, or null for none.
// Clicks on plain text, text inputs and so on are silent.
export function soundForTarget(target: EventTarget | null): SoundKind | null {
  if (!(target instanceof Element)) {
    return null
  }

  // The click may land on an icon or text INSIDE the button, so look upwards.
  const control = target.closest('button, a[href], input, [role="option"]')
  if (!control) {
    return null
  }
  if (
    control.matches(':disabled') ||
    control.getAttribute('aria-disabled') === 'true'
  ) {
    return null
  }

  if (control instanceof HTMLInputElement) {
    return control.type === 'checkbox' || control.type === 'radio'
      ? 'select'
      : null
  }
  if (control.getAttribute('role') === 'option') {
    return 'select'
  }
  return 'tap'
}

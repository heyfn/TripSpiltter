import { playSound } from './sound'
import { soundForTarget } from './soundForTarget'

// Plays the right sound for a click, if it should have one.
// Only real clicks by the user count (isTrusted), so code that clicks things
// by itself, such as tests, stays silent.
export function handleClickSound(
  event: Pick<MouseEvent, 'isTrusted' | 'target'>,
): void {
  if (!event.isTrusted) {
    return
  }
  const kind = soundForTarget(event.target)
  if (kind) {
    playSound(kind)
  }
}

// One listener for the whole page, so no component needs to know about sound.
// Returns a function that removes it again.
export function installClickSounds(): () => void {
  document.addEventListener('click', handleClickSound)
  return () => document.removeEventListener('click', handleClickSound)
}

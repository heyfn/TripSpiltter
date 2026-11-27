import type { SoundKind } from './soundForTarget'

// Tune the sounds here. Frequency is in Hz, duration in seconds, volume is
// 0 (silent) to 1 (full). The volume is kept very low on purpose.
const VOLUME = 0.06
const TAP = { frequency: 520, duration: 0.06 }
const SELECT = { frequency: 780, duration: 0.07 }

let audioContext: AudioContext | undefined

// Browsers only allow audio after a click or key press, so the audio system is
// created lazily, on the first click that needs a sound.
function getContext(): AudioContext | undefined {
  if (audioContext) {
    return audioContext
  }
  if (typeof AudioContext === 'undefined') {
    return undefined // no audio support (for example in tests)
  }
  try {
    audioContext = new AudioContext()
  } catch {
    return undefined
  }
  return audioContext
}

// Plays one short tone. Never throws: sound is a bonus and must not be able to
// break the app.
export function playSound(kind: SoundKind): void {
  const context = getContext()
  if (!context) {
    return
  }

  try {
    if (context.state === 'suspended') {
      context.resume().catch(() => undefined)
    }
    const now = context.currentTime
    const { frequency, duration } = kind === 'select' ? SELECT : TAP

    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, now)

    // A very quick fade in and a fade out, so there is no pop at either end.
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(VOLUME, now + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(now)
    oscillator.stop(now + duration + 0.01)
  } catch {
    // Ignore: the click still works, it just is silent.
  }
}

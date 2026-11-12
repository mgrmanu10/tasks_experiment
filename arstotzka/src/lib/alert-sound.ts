/**
 * Audible warning played when a dossier's time budget runs out.
 *
 * Synthesised with the Web Audio API, so there is no asset to ship or to fail loading.
 * Browsers only let audio start after a user gesture: primeAlertSound() is called from
 * a click (confirming a dossier) so that the context is already running when the
 * deadline expires, which happens with no gesture of its own.
 */

let context: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (context) return context
  const Ctor = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  context = new Ctor()
  return context
}

/** Call from a user gesture so later, gesture-less playback is allowed. */
export function primeAlertSound() {
  try {
    const ctx = getContext()
    if (ctx && ctx.state === 'suspended') void ctx.resume()
  } catch {
    // Audio is a nicety: never let it break the experiment.
  }
}

/** Three short descending beeps. */
export function playAlertSound() {
  try {
    const ctx = getContext()
    if (!ctx) return
    if (ctx.state === 'suspended') void ctx.resume()

    const start = ctx.currentTime + 0.05
    const beeps = [880, 880, 660]
    beeps.forEach((frequency, i) => {
      const at = start + i * 0.28
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = 'square'
      oscillator.frequency.setValueAtTime(frequency, at)
      // Short attack and release, so the beeps do not click.
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.2, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2)
      oscillator.connect(gain).connect(ctx.destination)
      oscillator.start(at)
      oscillator.stop(at + 0.22)
    })
  } catch {
    // Audio is a nicety: never let it break the experiment.
  }
}

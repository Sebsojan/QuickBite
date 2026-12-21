let audioContext: AudioContext | null = null

export async function playOrderChime(
  unlockAudio = false,
): Promise<boolean> {
  try {
    if (typeof AudioContext === 'undefined') {
      return false
    }

    if (!audioContext || audioContext.state === 'closed') {
      if (!unlockAudio) return false

      audioContext = new AudioContext()
    }

    const context = audioContext

    if (context.state === 'suspended' && unlockAudio) {
      await context.resume()
    }

    if (context.state !== 'running') {
      return false
    }

    const start = context.currentTime

    const notes = [
      { frequency: 660, delay: 0 },
      { frequency: 880, delay: 0.18 },
    ]

    notes.forEach(({ frequency, delay }) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()

      oscillator.type = 'sine'
      oscillator.frequency.value = frequency

      oscillator.connect(gain)
      gain.connect(context.destination)

      const noteStart = start + delay

      gain.gain.setValueAtTime(0, noteStart)

      gain.gain.linearRampToValueAtTime(
        0.18,
        noteStart + 0.02,
      )

      gain.gain.exponentialRampToValueAtTime(
        0.001,
        noteStart + 0.32,
      )

      oscillator.start(noteStart)
      oscillator.stop(noteStart + 0.35)

      oscillator.onended = () => {
        oscillator.disconnect()
        gain.disconnect()
      }
    })

    return true
  } catch {
    return false
  }
}
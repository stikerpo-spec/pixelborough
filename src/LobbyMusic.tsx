import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'

const chords = [
  [164.81, 196, 246.94], [130.81, 164.81, 196], [146.83, 196, 246.94], [146.83, 185, 220],
]

export function LobbyMusic({ inLobby }: { inLobby: boolean }) {
  const [active, setActive] = useState(false)
  const context = useRef<AudioContext | null>(null)
  const master = useRef<GainNode | null>(null)
  const padOsc = useRef<OscillatorNode[]>([])
  const timer = useRef<number | null>(null)
  const step = useRef(0)
  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
    const ctx = context.current, volume = master.current
    if (ctx && volume) {
      volume.gain.cancelScheduledValues(ctx.currentTime)
      volume.gain.setTargetAtTime(0, ctx.currentTime, .14)
      window.setTimeout(() => { void ctx.close().catch(() => {}) }, 800)
    }
    context.current = null; master.current = null; padOsc.current = []
    setActive(false)
  }
  const start = () => {
    const Audio = window.AudioContext
    if (!Audio) return
    try {
      const ctx = new Audio()
      const volume = ctx.createGain()
      volume.gain.value = .58
      volume.connect(ctx.destination)
      context.current = ctx; master.current = volume; step.current = 0
      padOsc.current = [0, 1, 2].map(i => {
        const oscillator = ctx.createOscillator(), gain = ctx.createGain()
        oscillator.type = i === 1 ? 'triangle' : 'sine'
        gain.gain.value = [0.023, 0.015, 0.01][i]
        oscillator.frequency.value = chords[0][i] / 2
        oscillator.connect(gain); gain.connect(volume); oscillator.start()
        return oscillator
      })
      const melody = [0, 1, 2, 1, 0, 1, 2, 1, 2, 1, 0, 1, 2, 0, 1, 0]
      const beat = () => {
        const i = step.current++, chord = chords[Math.floor(i / 8) % chords.length]
        if (i % 8 === 0) padOsc.current.forEach((osc, n) => osc.frequency.setTargetAtTime(chord[n] / 2, ctx.currentTime, .7))
        const osc = ctx.createOscillator(), gain = ctx.createGain()
        osc.type = i % 4 === 0 ? 'sine' : 'triangle'
        osc.frequency.value = chord[melody[i % melody.length] % 3] * (i % 5 === 0 ? 2 : 1)
        gain.gain.setValueAtTime(.0001, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(.048, ctx.currentTime + .035)
        gain.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .36)
        osc.connect(gain); gain.connect(volume); osc.start(); osc.stop(ctx.currentTime + .38)
      }
      beat(); timer.current = window.setInterval(beat, 360)
      void ctx.resume().catch(() => {})
      setActive(true)
    } catch { setActive(false) }
  }
  useEffect(() => {
    if (!inLobby && context.current) stop()
  }, [inLobby])
  useEffect(() => () => {
      if (timer.current !== null) window.clearInterval(timer.current)
      const ctx = context.current
      context.current = null
      if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
    }, [])
  return <button className={'icon-button music-button' + (active ? ' music-on' : '')}
    onClick={() => context.current ? stop() : start()} aria-label={active ? 'Lobby-Musik ausschalten' : 'Lobby-Musik einschalten'}
    title={active ? 'Lobby-Musik ausschalten' : 'Lobby-Musik einschalten'} disabled={!inLobby}>
    {active ? <Volume2 size={19}/> : <VolumeX size={19}/>}
  </button>
}

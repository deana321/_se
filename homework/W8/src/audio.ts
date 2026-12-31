import { useCallback, useEffect, useRef, useState } from 'react'
import { isSilent, makePlan, quietId, type Settings, type Tone } from './rhythm'

let context: AudioContext | undefined
type Sound = Tone | 'guide'
type Pulse = { at: number; tone: Sound; accent: boolean }

function click(ctx: AudioContext, output: GainNode, at: number, tone: Sound, accent: boolean) {
  const [freq, length] = { wood: [760, .085], bell: [880, .23], tick: [1550, .038], guide: [330, .14] }[tone]
  const pitch = freq * (accent ? 1.5 : 1)
  const oscillator = ctx.createOscillator()
  const envelope = ctx.createGain()
  oscillator.type = tone === 'tick' || tone === 'guide' ? 'triangle' : 'sine'
  oscillator.frequency.setValueAtTime(pitch, at)
  if (tone === 'wood') oscillator.frequency.exponentialRampToValueAtTime(pitch * .68, at + .022)
  envelope.gain.setValueAtTime(0, at)
  envelope.gain.linearRampToValueAtTime(accent ? .55 : .34, at + .002)
  envelope.gain.exponentialRampToValueAtTime(.0001, at + length)
  oscillator.connect(envelope).connect(output)
  oscillator.start(at)
  oscillator.stop(at + length)
}

export function exercisePulses(id: number, bpm: number, demo: boolean, tone: Tone) {
  const { count, beat, targets } = makePlan(id, bpm, demo)
  const events: Pulse[] = []
  for (let i = -4; i < count * 4; i++) {
    if (id === quietId && isSilent(Math.floor(i / 4))) continue
    events.push({ at: i * beat, tone, accent: i % 4 === 0 })
  }
  if (demo) for (const t of targets) {
    if (!t.quiet) events.push({ at: t.time, tone: 'guide', accent: true })
  }
  return events.sort((a, b) => a.at - b.at)
}

export function timedSequence(events: Pulse[]) {
  let i = 0
  return () => events[i++] as Pulse | undefined
}

// 網頁計時器只負責把接下來 150 ms 的事件排入音訊時鐘；每個聲音有自己的絕對時間。
export function useTransport(settings: Settings, cancel: () => void) {
  const running = useRef<{ output: GainNode; origin: number; timer: number; frame: number } | null>(null)
  const [error, setError] = useState('')
  const onCancel = useRef(cancel)
  useEffect(() => { onCancel.current = cancel })
  useEffect(() => {
    if (running.current) running.current.output.gain.value = settings.volume / 100
  }, [settings.volume])
  const stop = useCallback(() => {
    const r = running.current
    if (!r) return
    running.current = null
    window.clearInterval(r.timer)
    cancelAnimationFrame(r.frame)
    r.output.disconnect()
  }, [])
  useEffect(() => {
    const hidden = () => {
      if (document.hidden && running.current) {
        stop()
        onCancel.current()
      }
    }
    document.addEventListener('visibilitychange', hidden)
    return () => { stop(); document.removeEventListener('visibilitychange', hidden) }
  }, [stop])

  function start(next: () => Pulse | undefined, countIn: number, draw: (time: number) => void) {
    stop()
    setError('')
    function fail() {
      stop()
      setError('無法啟動音訊，請確認瀏覽器允許播放聲音後再試一次。')
      onCancel.current()
    }
    try {
      const ctx = context ??= new AudioContext({ latencyHint: 'interactive' })
      const output = ctx.createGain()
      output.gain.value = settings.volume / 100
      output.connect(ctx.destination)
      const r = { output, origin: ctx.currentTime + .09 + countIn / 1000, timer: 0, frame: 0 }
      running.current = r
      void ctx.resume().catch(() => { if (running.current === r) fail() })
      let event = next()
      const schedule = () => {
        while (event && r.origin + event.at / 1000 <= ctx.currentTime + .15) {
          const time = r.origin + event.at / 1000
          if (time >= ctx.currentTime - .02) click(ctx, output, time, event.tone, event.accent)
          event = next()
        }
      }
      const tick = () => {
        if (running.current !== r) return
        draw((ctx.currentTime - r.origin) * 1000)
        if (running.current === r) r.frame = requestAnimationFrame(tick)
      }
      schedule()
      r.timer = window.setInterval(schedule, 25)
      r.frame = requestAnimationFrame(tick)
    } catch { fail() }
  }
  // 將鍵盤 / 指標事件發生時間換到同一個音訊時間軸，扣除主執行緒排隊時間。
  function elapsed(stamp: number) {
    if (!context || !running.current) return null
    const lag = performance.now() - stamp
    return (context.currentTime - running.current.origin) * 1000 - (lag >= 0 && lag < 1000 ? lag : 0)
  }
  return { start, stop, elapsed, error }
}

export function useSpace(active: boolean, tap: (stamp: number) => void) {
  useEffect(() => {
    if (!active) return
    function onKey(e: KeyboardEvent) {
      if (e.code !== 'Space' || e.altKey || e.ctrlKey || e.metaKey) return
      e.preventDefault()
      if (!e.repeat) tap(e.timeStamp)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, tap])
}

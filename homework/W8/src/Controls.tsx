import { useEffect, useRef, useState } from 'react'
import { AudioLines, Check, Hand, Minus, Plus, Square, Star, X } from 'lucide-react'
import { clampTempo, defaults, type Settings, type Tone } from './rhythm'
import { timedSequence, useSpace, useTransport } from './audio'

export function Tempo({ bpm, change }: { bpm: number; change: (value: number) => void }) {
  return <div className="tempo">
    <div className="flex items-center justify-center gap-5">
      <button className="circle" aria-label="減慢速度" onClick={() => change(clampTempo(bpm - 1))}><Minus /></button>
      <label><input aria-label="速度" type="number" min={30} max={240} key={bpm} defaultValue={bpm}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
        onBlur={e => {
          const value = clampTempo(Number(e.target.value) || bpm)
          e.target.value = String(value)
          change(value)
        }} /> BPM</label>
      <button className="circle" aria-label="加快速度" onClick={() => change(clampTempo(bpm + 1))}><Plus /></button>
    </div>
    <input type="range" min={30} max={240} value={bpm} aria-label="調整速度" onChange={e => change(Number(e.target.value))} />
  </div>
}

export function Stars({ count }: { count: number }) {
  return <span aria-label={`${count} 顆星`} className="stars">{[1, 2, 3].map(i => <Star key={i} fill="currentColor" size={18} color={count >= i ? '#efaa32' : '#dfe4da'} />)}</span>
}

export function Sounds({ value, change }: { value: Tone; change: (tone: Tone) => void }) {
  return <div className="options">{(['wood', 'bell', 'tick'] as const).map((tone, i) =>
    <button key={tone} aria-pressed={value === tone} onClick={() => change(tone)}>{['木魚', '鈴聲', '滴答'][i]}</button>)}</div>
}

function Calibration({ settings, update, active, setActive }: {
  settings: Settings; update: (value: number) => void; active: boolean; setActive: (v: boolean) => void
}) {
  const audio = useTransport(settings, () => setActive(false))
  const samples = useRef(new Map<number, number>())
  const [count, setCount] = useState(0)
  const [message, setMessage] = useState('')
  function end() { audio.stop(); setActive(false) }
  function start() {
    setActive(true); setCount(0); setMessage(''); samples.current.clear()
    const pulses = Array.from({ length: 12 }, (_, i) => ({ at: i * 700, tone: settings.tone, accent: false }))
    audio.start(timedSequence(pulses), 0, time => {
      if (time < 8250) return
      end()
      const values = [...samples.current.values()].sort((a, b) => a - b)
      if (values.length < 6) { setMessage('有效敲擊不足 6 次，請跟著節拍再試一次。'); return }
      const delay = Math.round(values[Math.floor(values.length / 2)])
      update(delay)
      setMessage(`測得偏移 ${delay} ms，儲存設定後生效。`)
    })
  }
  function tap(stamp: number) {
    const time = audio.elapsed(stamp)
    if (time === null) return
    const index = Math.round(time / 700)
    const offset = time - index * 700
    if (index >= 0 && index < 12 && Math.abs(offset) <= 300 && !samples.current.has(index)) {
      samples.current.set(index, offset)
      setCount(samples.current.size)
    }
  }
  useSpace(active, tap)
  return <section>
    <div className="between"><b>敲擊延遲校正</b><b>{settings.delay} ms</b></div>
    <p className="hint my-2">跟著 12 聲節拍按空白鍵或點擊按鈕，估算裝置和個人敲擊的合併偏移。</p>
    {active ? <div className="flex gap-2">
      <button className="btn primary flex-1 touch-none" onPointerDown={e => tap(e.timeStamp)}><Hand /> 跟拍 {count} / 12</button>
      <button className="btn" onClick={end}><Square /> 停止</button>
    </div> : <div className="between">
      <button className="btn soft" onClick={start} disabled={!settings.volume}><AudioLines /> {settings.volume ? '開始校正' : '請先開啟音量'}</button>
      <button className="link" onClick={() => { update(0); setMessage('') }}>重設為 0</button>
    </div>}
    {(message || audio.error) && <p role="status" className="hint mt-2">{message || audio.error}</p>}
  </section>
}

export function Preferences({ settings, save, close }: { settings: Settings; save: (s: Settings) => void; close: () => void }) {
  const [draft, set] = useState(settings)
  const [active, setActive] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} onCancel={close} aria-label="練習設定">
    <div className="between"><h2>練習設定</h2><button className="icon" aria-label="關閉" onClick={close}><X /></button></div>
    <fieldset disabled={active} className="grid gap-4">
      <label><b>暱稱</b><input className="name" maxLength={10} value={draft.name} placeholder="希望小松鼠怎麼稱呼你？" onChange={e => set({ ...draft, name: e.target.value })} /></label>
      <label><span className="between"><b>音量</b>{draft.volume}%</span><input className="w-full" type="range" value={draft.volume} onChange={e => set({ ...draft, volume: Number(e.target.value) })} /></label>
      <div><b>節拍音色</b><Sounds value={draft.tone} change={tone => set({ ...draft, tone })} /></div>
      <label className="flex items-center gap-2"><input type="checkbox" checked={draft.reduced} onChange={e => set({ ...draft, reduced: e.target.checked })} /> 減少動畫效果</label>
    </fieldset>
    <Calibration settings={draft} update={delay => set(d => ({ ...d, delay }))} active={active} setActive={setActive} />
    <div className="between gap-3"><button disabled={active} className="link" onClick={() => set(defaults)}>還原預設</button>
      <button className="btn primary" disabled={active} onClick={() => save({ ...draft, name: draft.name.trim() })}><Check /> 儲存設定</button></div>
  </dialog>
}

import { useRef, useState } from 'react'
import { Hand, Play, Square } from 'lucide-react'
import { Sounds, Tempo } from './Controls'
import { Conductor } from './Art'
import { clampTempo, tapTempo, type Settings } from './rhythm'
import { useSpace, useTransport } from './audio'
import { SongTempo } from './SongTempo'
import type { Song } from './songs'

const meters = { '2/4': [true, false], '3/4': [true, false, false], '4/4': [true, false, false, false], '6/8': [true, false, false, true, false, false] }
type Meter = keyof typeof meters

function Pendulum({ bpm, playing }: { bpm: number; playing: boolean }) {
  return <svg viewBox="0 0 470 238" className={`pendulum ${playing ? 'ticking' : ''}`} aria-hidden="true">
    <ellipse cx="140" cy="226" rx="108" ry="10" fill="#dae7c5"/>
    <g stroke="#78513a" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path fill="#885337" d="M61 207h24v19H61zM195 207h24v19h-24z"/>
      <path fill="#bf7c4d" d="M98 17h83l54 199H45z"/>
      <path fill="#edb374" d="M104 10h72l48 197H55z"/>
      <path fill="#6d4636" d="M116 26h48l25 138H91z" />
      <path fill="#f5d795" strokeWidth="2" d="M125 29h30v121h-30z" />
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M125 ${36 + i * 8}h${i % 2 ? 8 : 18}`} strokeWidth="2"/>)}
      <g style={{ transformOrigin: '140px 168px', animation: playing ? `swing ${120 / bpm}s ease-in-out infinite` : 'none' }}>
        <path d="M140 170V5" stroke="#364e43" strokeWidth="7" />
        <path transform={`translate(0 ${30 + (bpm - 30) * .43})`} fill="#ffe18a" d="M126 0h28l4 23h-36z"/>
      </g>
      <circle cx="140" cy="168" r="12" fill="#ffdc74" />
    </g>
    <text x="140" y="197" textAnchor="middle" fill="#75462c" fontSize="13" fontWeight="900">BeatBloom</text>
    <ellipse cx="349" cy="221" rx="87" ry="8" fill="#dae7c5"/>
    <g transform="translate(329 115) scale(.67)" style={{ animationDuration: `${60 / bpm}s` }}><Conductor /></g>
  </svg>
}

export function Metronome({ settings, save, busy, modal }: { settings: Settings; save: (s: Settings) => void; busy: (v: boolean) => void; modal: boolean }) {
  const [bpm, setBpm] = useState(80)
  const [song, setSong] = useState<Song>()
  const [meter, setMeter] = useState<Meter>('4/4')
  const [accents, setAccents] = useState(meters[meter])
  const [ramp, setRamp] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [beat, setBeat] = useState(-1)
  const [bar, setBar] = useState(1)
  const taps = useRef<number[]>([])
  const audio = useTransport(settings, stop)
  function stop() {
    audio.stop(); setPlaying(false); busy(false); setBeat(-1)
  }
  function start(speed: number) {
    let at = 0, i = 0, tempo = speed
    const queue: { at: number; index: number; measure: number; tempo: number }[] = []
    setPlaying(true); busy(true); setBar(1)
    audio.start(() => {
      const index = i % accents.length
      const measure = Math.floor(i / accents.length) + 1
      if (ramp && i && i % (accents.length * 4) === 0) tempo = clampTempo(tempo + 5)
      const event = { at, tone: settings.tone, accent: accents[index] }
      queue.push({ at, index, measure, tempo })
      i++; at += 60000 / tempo
      return event
    }, 0, t => {
      while (queue.length && t >= queue[0].at) {
        const event = queue.shift()!
        setBeat(event.index); setBar(event.measure); setBpm(event.tempo)
      }
    })
  }
  function change(n: number) {
    if (bpm === n) return
    setBpm(n)
    if (playing) start(n)
  }
  function tap(stamp: number) {
    if (playing) stop()
    if (stamp - (taps.current.at(-1) ?? 0) > 2200) taps.current = []
    taps.current = [...taps.current.slice(-7), stamp]
    const tempo = tapTempo(taps.current)
    if (tempo) setBpm(tempo)
  }
  useSpace(!modal, tap)
  return <>
    <div className="page-title"><h1>自由節拍器</h1><p>調整速度與強弱拍，陪你練習自己的曲子。</p></div>
    <div className="two-col metro">
      <article className="card pad text-center">
        <Pendulum bpm={bpm} playing={playing}/>
        <div className="dots my-5">{accents.map((strong, i) => <span key={i} className={`${strong ? 'strong' : ''} ${beat === i ? 'on' : ''}`}>{i + 1}</span>)}</div>
        <Tempo bpm={bpm} change={change} />
        <SongTempo song={song} bpm={bpm} pick={setSong} change={change} pause={stop} />
        <p className="hint my-3">{playing ? `第 ${bar} 小節 · ` : ''}{meter}　·　每分鐘 {bpm} 個{meter === '6/8' ? '八' : '四'}分音符</p>
        <button className="btn primary px-12" onClick={playing ? stop : () => start(bpm)}>{playing ? <><Square fill="currentColor"/> 停止</> : <><Play fill="currentColor"/> 開始播放</>}</button>
        {audio.error && <p role="alert">{audio.error}</p>}
        {!settings.volume && <p className="warning">目前為靜音，可從上方開啟音量。</p>}
      </article>
      <section className="card pad grid gap-5">
        <div><h3>拍號</h3><div className="options">{(Object.keys(meters) as Meter[]).map(m => <button key={m} onClick={() => { stop(); setMeter(m); setAccents(meters[m]) }} aria-pressed={meter === m}>{m}</button>)}</div></div>
        <div><h3>強拍設定</h3><div className="options">{accents.map((v, i) => <button key={i} onClick={() => { stop(); setAccents(accents.map((a, j) => i === j ? !a : a)) }} aria-pressed={v}>{i + 1}</button>)}</div>
          <p className="hint mt-2">點選拍子切換強弱，深綠色為強拍。</p></div>
        <div><h3>節拍音色</h3><Sounds value={settings.tone} change={tone => { stop(); save({ ...settings, tone }) }} /></div>
        <div><label className="flex items-center gap-2"><input type="checkbox" checked={ramp} onChange={e => { stop(); setRamp(e.target.checked) }}/><b>漸進加速</b></label><p className="hint mt-1">每 4 小節加快 5 BPM，最高 240 BPM。</p></div>
        <button className="btn soft touch-none" onPointerDown={e => tap(e.timeStamp)} onClick={e => { if (!e.detail) tap(e.timeStamp) }}><Hand /> 敲擊測速 · Tap Tempo</button>
        <p className="hint text-center">連按空白鍵或按鈕測速，修改拍型或音色時暫停播放。</p>
      </section>
    </div>
  </>
}

import { lazy, Suspense, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Flower2, Hand, Headphones, Leaf, Music2, Play, RotateCcw, Square, VolumeX } from 'lucide-react'
import { advice, clampTempo, isSilent, judge, lessons, makePlan, matchTap, nextSpeed, quietId, silentDrift, stats, type Session, type Settings } from './rhythm'
import { exercisePulses, timedSequence, useSpace, useTransport } from './audio'
import { Stars, Tempo } from './Controls'
import { SongTempo } from './SongTempo'
import type { Song } from './songs'

const Score = lazy(() => import('./Score'))
type Props = { id: number; settings: Settings; list: Session[]; record: (s: Session) => void; busy: (b: boolean) => void }
type Round = { offsets: (number | null)[]; extra: number }
const signed = (n: number) => `${n > 0 ? '+' : ''}${n} ms`

export function Report({ session }: { session: Session }) {
  const r = stats(session)
  const drift = silentDrift(session.offsets)
  return <div className="report">
    <div className="result-score"><strong>{r.score}</strong> 分 <Stars count={r.stars} /></div>
    <div className="result-grid">
      {[['準確率', `${r.accuracy}%`], ['平均絕對誤差', r.hits ? `${r.mae} ms` : '—'], ['平均偏移', r.hits ? signed(r.bias) : '—'], ['最長連擊', r.combo], ['搶拍', r.early], ['拖拍', r.late], ['漏拍', r.missed], ['多敲', r.extra]].map(([name, value]) => <div key={name}><small>{name}</small><b>{value}</b></div>)}
    </div>
    {session.id === quietId && <p className="hint">靜音段首尾平均偏移差：{drift === null ? '首尾拍資料不足' : signed(drift)}</p>}
    <p className="tip">{advice(session)}</p>
    <details><summary>逐拍時間差與評分說明</summary>
      <div className="offsets">{session.offsets.map((n, i) => <span key={i} className={n === null ? 'Miss' : judge(n)}><small>#{i + 1}</small> {n === null ? '漏拍' : signed(n)}</span>)}</div>
      <p className="hint">負數偏早，正數偏晚。誤差在 ±30 / 60 / 100 ms 內分別得 100 / 90 / 75 分，超過 100 ms 的搶拍或拖拍得 35 分。漏拍、多敲為 0 分。準確率為 ±100 ms 內拍數除以應敲與多敲總數。</p>
    </details>
  </div>
}

export function Practice({ id, settings, list, record, busy }: Props) {
  const lesson = lessons[id]
  const [bpm, setBpm] = useState(() => nextSpeed(list, id))
  const [song, setSong] = useState<Song>()
  const [mode, setMode] = useState<'ready' | 'demo' | 'play'>('ready')
  const [beatIndex, setBeat] = useState(-5)
  const [noteIndex, setNote] = useState(-1)
  const [feedback, setFeedback] = useState('')
  const [report, setReport] = useState<Session>()
  const [mark, setMark] = useState(0)
  const round = useRef<Round>({ offsets: [], extra: 0 })
  const audio = useTransport(settings, reset)
  const active = mode !== 'ready'
  const demo = mode === 'demo'
  const plan = makePlan(id, bpm, demo)
  const bar = Math.max(0, Math.floor(beatIndex / 4))
  const silent = id === quietId && isSilent(bar)
  const nextId = id === quietId ? 0 : id + 1

  function reset() {
    audio.stop(); busy(false); setMode('ready'); setBeat(-5); setNote(-1); setFeedback('')
  }
  function start(demonstrate: boolean) {
    const p = makePlan(id, bpm, demonstrate)
    const current: Round = { offsets: p.targets.map(() => null), extra: 0 }
    round.current = current
    setMode(demonstrate ? 'demo' : 'play'); busy(true); setReport(undefined)
    const events = exercisePulses(id, bpm, demonstrate, settings.tone)
    window.scrollTo(0, 0)
    let last = -5, lastNote = -1, expired = 0
    audio.start(timedSequence(events), p.beat * 4, t => {
      const index = Math.min(p.count * 4 - 1, Math.floor(t / p.beat))
      if (last !== index) {
        setBeat(index); last = index
        if (index % 4 === 0) setFeedback('')
      }
      const measure = Math.floor(index / 4)
      if (index >= 0 && t < p.duration) {
        const slot = (t / p.beat - measure * 4) * 12
        let end = 0
        const note = id === quietId && isSilent(measure) ? -1 : lesson.bars[measure % lesson.bars.length].findIndex(n => {
          end += Math.abs(n)
          return slot < end
        })
        if (note !== lastNote) { setNote(note); lastNote = note }
      }
      // 以相鄰拍點的中線或最大配對距離為準，避免把後一拍的敲擊誤判為上一拍。
      while (!demonstrate && expired < p.targets.length) {
        const target = p.targets[expired]
        const next = p.targets[expired + 1]?.time ?? Infinity
        const deadline = Math.min(target.time + 180, (target.time + next) / 2)
        if (t - settings.delay <= deadline) break
        if (current.offsets[expired] === null && !target.quiet) setFeedback('Miss 漏拍')
        expired++
      }
      if (t < p.duration + (demonstrate ? 0 : Math.max(0, 200 + settings.delay - p.beat / 4))) return
      reset()
      if (demonstrate) return
      const session = { date: Date.now(), id, bpm, seconds: p.duration / 1000, ...current,
        song: song && `${song.title} · ${song.artist}（原速 ${song.bpm} BPM）` }
      if (stats(session).hits) record(session)
      setReport(session)
      window.scrollTo(0, 0)
    })
  }
  function tap(stamp: number) {
    const elapsed = audio.elapsed(stamp)
    if (mode !== 'play' || elapsed === null) return
    const at = elapsed - settings.delay
    if (at < -180 || at >= plan.duration) return
    const r = round.current
    const match = matchTap(plan.targets, r.offsets, at)
    if (!match) {
      r.extra++
      setFeedback('多敲')
    } else {
      r.offsets[match.index] = match.offset
      setFeedback(`${judge(match.offset)}  ${signed(match.offset)}`)
    }
    setMark(n => n + 1)
  }
  useSpace(mode === 'play', tap)
  const title = <div className="between gap-3 mb-5"><a className="link" href="#courses"><ArrowLeft /> 節奏課程</a><span className="hint">{lesson.name} · {bpm} BPM</span></div>
  const suggested = nextSpeed(list, id)
  const onTime = !silent && /^(Perfect|Great|Good)/.test(feedback)
  if (report) return <div className="narrow">{title}<article className="card pad text-center">
    <h1 className="result-title">{stats(report).stars > 0 && <Flower2 />}本次練習成果</h1><Report session={report} />
    <p className="hint my-5">{stats(report).hits ? `下次建議速度：${suggested} BPM` : '沒有配對到拍點，本次未列入紀錄。'}</p>
    <div className="actions"><button className="btn soft" onClick={() => { setReport(undefined); setBpm(suggested) }}><RotateCcw /> 再練一次</button>
      <a className="btn primary" href={`#practice/${nextId}`}>{id === quietId ? '回第一關' : '下一關'} <ArrowRight /></a></div>
  </article></div>

  return <div className="narrow">{title}
    <article className={`card pad text-center practice ${active ? 'playing' : ''}`}>
      <span className="tag">{id === quietId ? '特別挑戰' : `Lv. ${id + 1}　${lesson.name}`}</span>
      <h1 className="my-2">{lesson.rhythm}</h1>
      {!active && <p className="hint mb-4">{lesson.tip}</p>}
      <div className="sheet">
        <Suspense fallback={<p>樂譜載入中…</p>}>{lesson.bars.map((notes, i) => <Score key={i} bar={notes} current={i === bar % lesson.bars.length ? noteIndex : -1}/>)}</Suspense>
      </div>
      {settings.volume === 0 && <p className="warning">目前為靜音，可從上方開啟音量。</p>}
      {!active ? <>
        <div className="my-4"><Tempo bpm={bpm} change={setBpm} /><SongTempo song={song} bpm={bpm} pick={setSong} change={setBpm} /></div>
        <div className="actions mb-5"><button className="link" onClick={() => setBpm(clampTempo((song?.bpm ?? lesson.bpm) * .75))}>慢速練習</button><button className="link" onClick={() => { setBpm(lesson.bpm); setSong(undefined) }}>課程原速 {lesson.bpm}</button><button className="link" onClick={() => setBpm(suggested)}>建議 {suggested}</button></div>
        <p className="hint">先預備 4 拍，再按空白鍵或點擊拍板，跟著樂譜敲 {plan.count} 小節。</p>
        <p className="hint mb-5">示範中的低音是你要敲的節奏，高音是節拍器。</p>
        <div className="actions"><button className="btn soft" onClick={() => start(true)}><Headphones /> 聽示範</button><button className="btn primary" onClick={() => start(false)}><Play fill="currentColor" /> 開始挑戰</button></div>
      </> : <>
        <div className="beat-panel">
          {silent ? <p className="flex items-center gap-2"><VolumeX /> 靜音中，保持拍子</p> : <>
            <p>{beatIndex < 0 ? `預備 ${Math.min(4, -beatIndex)}` : `${demo ? '示範' : '練習'} · 第 ${bar + 1} / ${plan.count} 小節`}</p>
            <div className="dots">{[0, 1, 2, 3].map(i => <span key={i} className={beatIndex >= -4 && (beatIndex + 4) % 4 === i ? 'on' : ''}>{i + 1}</span>)}</div>
          </>}
        </div>
        {!demo && <button className="tap-pad" onPointerDown={e => { if (e.button === 0) { e.preventDefault(); tap(e.timeStamp) } }} onClick={e => { if (e.detail === 0) tap(e.timeStamp) }}>
          {onTime && <span key={`hit-${mark}`} className="hit" aria-hidden="true"><Music2 /><Leaf /></span>}
          <Hand /><strong key={mark} className={silent ? '' : feedback.split(' ')[0]}>{silent || !feedback ? '點擊打拍子' : feedback}</strong><small>或按 SPACE 空白鍵</small>
        </button>}
        <button className="btn soft mt-5" onClick={reset}><Square /> 停止{demo ? '示範' : '練習'}</button>
      </>}
      {audio.error && <p role="alert">{audio.error}</p>}
    </article>
  </div>
}
